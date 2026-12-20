# OVIA Search Engine

**Simple Search. Seamless Operations.** — Standalone, plug-and-play **SQL + RAG + AI Agent + LLM API** search engine.

Copy the `ovia-search/` folder into **any** old or new app.

## Files
- `ovia_engine.py` — Reusable FastAPI + SQL/SQLite search, RAG retrieval, Gemini LLM API, and local fallback engine.
- `ovia-search.js` + `ovia-search.css` — Drop-in zero-framework `Ctrl + K` popup widget.
- `ovia-search-icon.png` / `ovia-search-logo.jpg` — Dedicated OVIA Search Engine branding.

## 1. Connect Backend (FastAPI)
```python
from ovia_search.ovia_engine import OviaSearchEngine, TableSpec

ovia_search = OviaSearchEngine(
    get_conn=get_conn,
    app_name="My App",
    tables=[
        TableSpec(key="users", label="Users", table="users", columns=["id", "name", "mobile"]),
        TableSpec(key="orders", label="Orders", table="orders", columns=["id", "customer", "status"]),
    ],
)
app.include_router(ovia_search.build_router(prefix="/api/ovia"))
```

## 2. Connect Frontend (Any HTML / React / Vue App)
```html
<link rel="stylesheet" href="ovia-search/ovia-search.css">
<script src="ovia-search/ovia-search.js"></script>
<script>
  OviaSearch.init({
    trigger: '#my-search-btn',
    apiUrl: '/api/ovia',
    logo: 'ovia-search/ovia-search-icon.png',
    chips: ['Pending orders?', 'Top customers'],
    onSelect: (group, item) => console.log('Selected:', group, item)
  });
</script>
```
