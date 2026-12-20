"""
OVIA Search Engine — Standalone SQL + RAG + LLM AI Agent Module
Tagline: Simple Search. Seamless Operations.

Drop this folder into any FastAPI + SQLite (or DB-API 2.0) app:
    from ovia_engine import OviaSearchEngine, TableSpec
    engine = OviaSearchEngine(get_conn=get_conn, tables=[...])
    app.include_router(engine.build_router(prefix="/api/ovia"))
"""

from dataclasses import dataclass, field
import difflib
import json
import os
import re
import urllib.request
from typing import Any, Callable, Dict, List, Optional

from fastapi import APIRouter
from pydantic import BaseModel


STOP_WORDS = {
    "the", "and", "for", "are", "but", "not", "you", "all", "can", "has", "was",
    "who", "what", "when", "where", "which", "how", "show", "find", "list",
    "give", "tell", "me", "my", "this", "that", "with", "from", "any", "did",
    "have", "get", "see", "please", "about", "there", "their", "them", "last",
    "many", "much", "does", "make", "made",
}

INTENT_KEYWORDS: Dict[str, List[str]] = {
    "users": ["user", "users", "customer", "customers", "client", "clients", "buyer", "buyers", "supplier", "suppliers", "party", "people", "member"],
    "sales": ["sale", "sales", "sold", "invoice", "invoices", "invose", "bill", "bills", "order", "orders", "revenue", "income", "today", "recent", "latest"],
    "products": ["product", "products", "item", "items", "inventory", "stock", "sku", "goods", "catalog", "low", "empty", "out"],
    "expenses": ["expense", "expenses", "spend", "spent", "spending", "cost", "costs", "rent", "salary", "utilities"],
    "history": ["history", "movement", "ledger", "restock", "purchase", "purchased", "bought", "log", "audit"],
    "credit": ["credit", "due", "dues", "owe", "owes", "pending", "balance", "unpaid", "udhar"],
    "summary": ["summary", "report", "profit", "overview", "status", "total", "totals", "business", "kpi"],
}


@dataclass
class TableSpec:
    key: str
    label: str
    table: str
    columns: List[str]
    id_col: str = "id"
    order_by: str = "rowid DESC"
    limit: int = 15
    map_row: Optional[Callable[[Any], Dict[str, Any]]] = None
    action_label: str = ""


class AgentRequest(BaseModel):
    query: str
    geminiApiKey: Optional[str] = None


class OviaSearchEngine:
    """Reusable SQL + RAG + LLM Agent engine decoupled from any single app."""

    def __init__(
        self,
        get_conn: Callable[[], Any],
        tables: List[TableSpec],
        app_name: str = "OVIA App",
        summary_fn: Optional[Callable[[Any], Dict[str, Any]]] = None,
        local_answer_fn: Optional[Callable[[str, Dict[str, List[Dict[str, Any]]], Dict[str, Any]], str]] = None,
        gemini_model: str = "gemini-2.0-flash",
    ) -> None:
        self.get_conn = get_conn
        self.tables = tables
        self.app_name = app_name
        self.summary_fn = summary_fn
        self.local_answer_fn = local_answer_fn
        self.gemini_model = gemini_model

    def _row_to_dict(self, spec: TableSpec, row: Any, columns: Optional[List[str]] = None) -> Dict[str, Any]:
        if spec.map_row is not None:
            return spec.map_row(row)
        try:
            return dict(row)
        except Exception:
            if columns:
                return dict(zip(columns, row))
            return {"value": str(row)}

    def _search_table(self, conn: Any, spec: TableSpec, query: str) -> List[Dict[str, Any]]:
        like = f"%{query.strip()}%"
        where_clause = " OR ".join(f"COALESCE(CAST({col} AS TEXT), '') LIKE ?" for col in spec.columns)
        params = tuple(like for _ in spec.columns)
        sql = f"SELECT * FROM {spec.table} WHERE {where_clause} ORDER BY {spec.order_by} LIMIT ?"
        try:
            cur = conn.execute(sql, (*params, spec.limit))
            col_names = [d[0] for d in cur.description] if cur.description else None
            rows = cur.fetchall()
            return [self._row_to_dict(spec, r, col_names) for r in rows]
        except Exception:
            # Fallback if table has no rowid or custom order_by column missing
            fallback_sql = f"SELECT * FROM {spec.table} WHERE {where_clause} LIMIT ?"
            try:
                cur = conn.execute(fallback_sql, (*params, spec.limit))
                col_names = [d[0] for d in cur.description] if cur.description else None
                rows = cur.fetchall()
                return [self._row_to_dict(spec, r, col_names) for r in rows]
            except Exception as exc:
                return [{"_error": f"Table '{spec.table}' query error: {exc}"}]

    def _list_recent(self, conn: Any, spec: TableSpec, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        lim = limit or spec.limit
        sql = f"SELECT * FROM {spec.table} ORDER BY {spec.order_by} LIMIT ?"
        try:
            cur = conn.execute(sql, (lim,))
            col_names = [d[0] for d in cur.description] if cur.description else None
            return [self._row_to_dict(spec, r, col_names) for r in cur.fetchall()]
        except Exception:
            try:
                cur = conn.execute(f"SELECT * FROM {spec.table} LIMIT ?", (lim,))
                col_names = [d[0] for d in cur.description] if cur.description else None
                return [self._row_to_dict(spec, r, col_names) for r in cur.fetchall()]
            except Exception:
                return []

    def _fuzzy_match_table(self, conn: Any, spec: TableSpec, query: str) -> List[Dict[str, Any]]:
        """Typo-tolerant fallback using difflib over recent rows (e.g. 'rajes' -> 'Rajesh')."""
        q = query.strip().lower()
        if len(q) < 3:
            return []
        candidates = self._list_recent(conn, spec, limit=250)
        scored: List[tuple] = []
        for item in candidates:
            best = 0.0
            for val in item.values():
                if not isinstance(val, (str, int, float)):
                    continue
                text = str(val).lower()
                if not text or len(text) > 120:
                    continue
                # Compare against individual words and full short text
                tokens = re.findall(r"[a-z0-9]+", text)
                if tokens:
                    close = difflib.get_close_matches(q, tokens, n=1, cutoff=0.72)
                    if close:
                        ratio = difflib.SequenceMatcher(None, q, close[0]).ratio()
                        if ratio > best:
                            best = ratio
                if len(text) <= 40:
                    ratio = difflib.SequenceMatcher(None, q, text).ratio()
                    if ratio >= 0.65 and ratio > best:
                        best = ratio
            if best >= 0.65:
                scored.append((best, item))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [item for _, item in scored[: spec.limit]]

    def _detect_intents(self, query: str) -> List[str]:
        tokens = set(re.findall(r"[a-z0-9]+", query.lower()))
        found = []
        for intent, kws in INTENT_KEYWORDS.items():
            if tokens.intersection(kws):
                found.append(intent)
        return found

    def search(self, query: str) -> Dict[str, List[Dict[str, Any]]]:
        q = (query or "").strip()
        if not q:
            return {spec.key: [] for spec in self.tables}
        conn = self.get_conn()
        try:
            res = {spec.key: self._search_table(conn, spec, q) for spec in self.tables}
            # If exact SQL returned nothing, run typo-tolerant fuzzy fallback!
            if not any(res.values()):
                for spec in self.tables:
                    fuzzy = self._fuzzy_match_table(conn, spec, q)
                    if fuzzy:
                        res[spec.key] = fuzzy
            return res
        finally:
            conn.close()

    def _extract_keywords(self, query: str) -> List[str]:
        tokens = re.findall(r"[A-Za-z0-9\-_.]+", query.lower())
        keywords = [t for t in tokens if len(t) > 2 and t not in STOP_WORDS]
        return keywords[:6]

    def _retrieve_rag(self, conn: Any, query: str) -> Dict[str, List[Dict[str, Any]]]:
        merged: Dict[str, List[Dict[str, Any]]] = {spec.key: [] for spec in self.tables}
        seen: Dict[str, set] = {spec.key: set() for spec in self.tables}

        def add_items(key: str, items: List[Dict[str, Any]], id_col: str) -> None:
            for item in items:
                raw_id = item.get(id_col) or item.get("id") or json.dumps(item, sort_keys=True)
                item_key = str(raw_id)
                if item_key not in seen[key]:
                    seen[key].add(item_key)
                    merged[key].append(item)

        # 1. Exact SQL keyword matches
        keywords = self._extract_keywords(query)
        for kw in keywords:
            for spec in self.tables:
                add_items(spec.key, self._search_table(conn, spec, kw), spec.id_col)

        # 2. Intent-aware broad retrieval (prevents "Not found" on natural questions!)
        intents = self._detect_intents(query)
        for spec in self.tables:
            sk = spec.key.lower()
            if sk in intents or (sk == "users" and "credit" in intents) or (sk == "products" and "low" in query.lower()):
                if not merged[spec.key]:
                    add_items(spec.key, self._list_recent(conn, spec, limit=min(12, spec.limit)), spec.id_col)

        # 3. Fuzzy typo-tolerant fallback if still empty
        if not any(merged.values()):
            for kw in (keywords or [query.strip()]):
                for spec in self.tables:
                    add_items(spec.key, self._fuzzy_match_table(conn, spec, kw), spec.id_col)

        # 4. Ultimate fallback for broad summary/overview questions: include recent rows
        if not any(merged.values()) and ("summary" in intents or len(query.split()) >= 2):
            for spec in self.tables:
                add_items(spec.key, self._list_recent(conn, spec, limit=5), spec.id_col)

        return merged

    def _compact_context(
        self,
        results: Dict[str, List[Dict[str, Any]]],
        summary: Dict[str, Any],
    ) -> Dict[str, Any]:
        compact: Dict[str, Any] = {"summary": summary}
        for spec in self.tables:
            # Strip heavy image data URLs before sending to an LLM API
            cleaned = []
            for row in results.get(spec.key, [])[:10]:
                cleaned.append({k: v for k, v in row.items() if k != "image"})
            compact[spec.key] = cleaned
        return compact

    def _call_gemini(self, api_key: str, query: str, context: Dict[str, Any]) -> Optional[str]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.gemini_model}:generateContent?key={api_key}"
        prompt = (
            f"You are the OVIA Search Engine AI Agent connected to {self.app_name}. "
            "Answer the user's question clearly and concisely using ONLY the live SQL/RAG context JSON below. "
            "Cite exact IDs, names, dates, and numbers when relevant.\n\n"
            f"SQL + RAG CONTEXT:\n{json.dumps(context, default=str)}\n\n"
            f"USER QUESTION: {query}"
        )
        payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data["candidates"][0]["content"]["parts"][0]["text"]

    def ask_agent(self, query: str, gemini_api_key: Optional[str] = None) -> Dict[str, Any]:
        q = (query or "").strip()
        if not q:
            return {
                "answer": "Enter a keyword or ask a question across your connected data.",
                "results": {spec.key: [] for spec in self.tables},
                "mode": "local-rag",
                "tables": [spec.key for spec in self.tables],
            }

        conn = self.get_conn()
        try:
            results = self._retrieve_rag(conn, q)
            summary = self.summary_fn(conn) if self.summary_fn else {}
            context = self._compact_context(results, summary)

            api_key = (gemini_api_key or os.environ.get("GEMINI_API_KEY") or "").strip()
            if api_key:
                try:
                    ai_text = self._call_gemini(api_key, q, context)
                    if ai_text:
                        return {
                            "answer": ai_text,
                            "results": results,
                            "mode": "gemini-rag",
                            "tables": [spec.key for spec in self.tables],
                        }
                except Exception:
                    pass

            if self.local_answer_fn is not None:
                answer = self.local_answer_fn(q, results, summary)
            else:
                counts = [f"{len(results[s.key])} {s.label.lower()}" for s in self.tables if results[s.key]]
                answer = (
                    "Found " + ", ".join(counts) + "."
                    if counts
                    else "No matching records found across connected tables."
                )

            return {
                "answer": answer,
                "results": results,
                "mode": "local-rag",
                "tables": [spec.key for spec in self.tables],
            }
        finally:
            conn.close()

    def build_router(self, prefix: str = "/api/ovia") -> APIRouter:
        router = APIRouter(prefix=prefix, tags=["OVIA Search Engine"])

        @router.get("/health")
        def ovia_health():
            return {"status": "ok", "engine": "OVIA Search Engine", "tables": [s.key for s in self.tables]}

        @router.get("/meta")
        def ovia_meta():
            return {
                "engine": "OVIA Search Engine",
                "tagline": "Simple Search. Seamless Operations.",
                "version": "1.0.0",
                "appName": self.app_name,
                "capabilities": ["sql", "rag", "ai-agent", "llm-api"],
                "tables": [
                    {"key": s.key, "label": s.label, "actionLabel": s.action_label}
                    for s in self.tables
                ],
            }

        @router.get("/search")
        def ovia_search(q: str = ""):
            return self.search(q)

        @router.post("/agent")
        def ovia_agent(req: AgentRequest):
            return self.ask_agent(req.query, req.geminiApiKey)

        return router
