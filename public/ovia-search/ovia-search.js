/**
 * OVIA Search Engine — Standalone Drop-In Widget (SQL + RAG + AI Agent + LLM API)
 * Tagline: Simple Search. Seamless Operations.
 *
 * Usage in ANY web app:
 *   OviaSearch.init({
 *     trigger: '#global-search-trigger',
 *     apiUrl: '/api/ovia',
 *     logo: 'ovia-search/ovia-search-icon.png',
 *     chips: ['Low stock?', 'Credit due?'],
 *     getApiKey: () => '',
 *     isOnline: () => true,
 *     localSearch: (query) => ({ ... }),
 *     localAgent: (query) => ({ answer: '...', results: {}, mode: 'local-rag' }),
 *     groups: [{ key: 'users', label: 'Users', format: (item) => ({ title, sub, badge }) }],
 *     onSelect: (groupKey, item) => {}
 *   });
 */
(function (global) {
    'use strict';

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    const DEFAULT_OVIA_LOGO = 'data:image/png;base64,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';
    const DEFAULT_OVIA_TITLE = 'OVIA Search Engine';
    const DEFAULT_OVIA_SUBTITLE = 'Simple Search. Seamless Operations. · AI Agent · RAG · SQL';

    const OviaSearch = {
        config: null,
        els: {},
        searchTimer: null,

        init(userConfig) {
            this.config = Object.assign(
                {
                    trigger: null,
                    apiUrl: '/api/ovia',
                    logo: DEFAULT_OVIA_LOGO,
                    title: DEFAULT_OVIA_TITLE,
                    subtitle: DEFAULT_OVIA_SUBTITLE,
                    lockBrand: true, // Always display OVIA Search Engine logo & name in host apps
                    placeholder: 'Search any record, ID, name, or ask AI Agent...',
                    chips: [],
                    shortcut: true,
                    getApiKey: () => '',
                    isOnline: () => window.location.protocol.startsWith('http'),
                    localSearch: null,
                    localAgent: null,
                    groups: [],
                    onSelect: null
                },
                userConfig || {}
            );

            if (this.config.lockBrand) {
                this.config.logo = DEFAULT_OVIA_LOGO;
                this.config.title = DEFAULT_OVIA_TITLE;
            }

            this._mount();
            this._bind();
            return this;
        },

        _mount() {
            const existing = document.getElementById('ovia-se-backdrop');
            if (existing) existing.remove();

            const cfg = this.config;
            const chipsHtml = (cfg.chips || [])
                .map(
                    (c) =>
                        `<button type="button" class="ovia-se-chip" data-ovia-q="${escapeHtml(c)}">${escapeHtml(c)}</button>`
                )
                .join('');

            const wrap = document.createElement('div');
            wrap.id = 'ovia-se-backdrop';
            wrap.className = 'ovia-se-backdrop';
            wrap.innerHTML = `
                <div class="ovia-se-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(cfg.title)}">
                    <div class="ovia-se-header">
                        <div class="ovia-se-brand">
                            <img src="${escapeHtml(cfg.logo)}" alt="OVIA" class="ovia-se-logo" id="ovia-se-logo">
                            <div>
                                <div class="ovia-se-title">${escapeHtml(cfg.title)}</div>
                                <div class="ovia-se-subtitle">${escapeHtml(cfg.subtitle)}</div>
                            </div>
                        </div>
                        <button type="button" class="ovia-se-close" id="ovia-se-close" aria-label="Close">&times;</button>
                    </div>
                    <div class="ovia-se-body">
                        <div class="ovia-se-bar">
                            <div class="ovia-se-input-wrap">
                                <span class="ovia-se-search-icon">&#128269;</span>
                                <input type="text" id="ovia-se-input" class="ovia-se-input" placeholder="${escapeHtml(cfg.placeholder)}" autocomplete="off">
                            </div>
                            <button type="button" id="ovia-se-ask-btn" class="ovia-se-ask-btn">&#10024; Ask AI Agent</button>
                        </div>
                        ${chipsHtml ? `<div class="ovia-se-chips">${chipsHtml}</div>` : ''}
                        <div id="ovia-se-answer" class="ovia-se-answer"></div>
                        <div id="ovia-se-results" class="ovia-se-results">
                            <div class="ovia-se-empty">Type to search live SQL data, or ask the AI Agent a question.</div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(wrap);

            this.els = {
                backdrop: wrap,
                input: wrap.querySelector('#ovia-se-input'),
                askBtn: wrap.querySelector('#ovia-se-ask-btn'),
                closeBtn: wrap.querySelector('#ovia-se-close'),
                answer: wrap.querySelector('#ovia-se-answer'),
                results: wrap.querySelector('#ovia-se-results')
            };
        },

        _bind() {
            const cfg = this.config;
            if (cfg.trigger) {
                const triggerEl =
                    typeof cfg.trigger === 'string'
                        ? document.querySelector(cfg.trigger)
                        : cfg.trigger;
                if (triggerEl) {
                    triggerEl.addEventListener('click', () => this.open());
                }
            }

            this.els.closeBtn.addEventListener('click', () => this.close());
            this.els.backdrop.addEventListener('click', (e) => {
                if (e.target === this.els.backdrop) this.close();
            });

            if (cfg.shortcut) {
                document.addEventListener('keydown', (e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                        e.preventDefault();
                        this.open();
                    }
                    if (e.key === 'Escape' && this.els.backdrop.classList.contains('open')) {
                        this.close();
                    }
                });
            }

            this.els.input.addEventListener('input', () => {
                clearTimeout(this.searchTimer);
                const q = this.els.input.value;
                this.searchTimer = setTimeout(() => this.runSearch(q), 120);
            });

            this.els.input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.runAgent(this.els.input.value);
                }
            });

            this.els.askBtn.addEventListener('click', () => this.runAgent(this.els.input.value));

            this.els.backdrop.querySelectorAll('.ovia-se-chip').forEach((chip) => {
                chip.addEventListener('click', () => {
                    const q = chip.getAttribute('data-ovia-q') || '';
                    this.els.input.value = q;
                    this.runAgent(q);
                });
            });
        },

        open(initialQuery) {
            this.els.backdrop.classList.add('open');
            if (typeof initialQuery === 'string') {
                this.els.input.value = initialQuery;
                this.runSearch(initialQuery);
            }
            setTimeout(() => this.els.input.focus(), 40);
        },

        close() {
            this.els.backdrop.classList.remove('open');
        },

        async runSearch(query) {
            this.els.answer.classList.remove('visible');
            const q = (query || '').trim();
            if (!q) {
                this.els.results.innerHTML =
                    '<div class="ovia-se-empty">Type to search live SQL data, or ask the AI Agent a question.</div>';
                return;
            }

            let data = null;
            let fetchError = '';
            const apiBase = (this.config.apiUrl || '/api/ovia').replace(/\/+$/, '');
            if (this.config.isOnline()) {
                try {
                    const res = await fetch(
                        `${apiBase}/search?q=${encodeURIComponent(q)}`
                    );
                    if (res.ok) {
                        data = await res.json();
                    } else {
                        fetchError = `API error HTTP ${res.status} at ${apiBase}/search`;
                    }
                } catch (err) {
                    fetchError = `Cannot reach ${apiBase}/search (${err && err.message ? err.message : 'network/CORS error'})`;
                }
            }

            if (!data && typeof this.config.localSearch === 'function') {
                data = this.config.localSearch(q);
            }
            if (!data && fetchError) {
                this.els.results.innerHTML =
                    `<div class="ovia-se-empty" style="color:#b83b32;"><strong>Connection issue:</strong> ${escapeHtml(fetchError)}<br><small>Check that the backend is running and <code>apiUrl</code> matches your server.</small></div>`;
                return;
            }
            this._renderResults(data || {});
        },

        async runAgent(query) {
            const q = (query || '').trim();
            if (!q) return;

            this.els.answer.classList.add('visible');
            this.els.answer.innerHTML = 'Analyzing SQL &amp; RAG context...';

            let payload = null;
            let fetchError = '';
            const apiBase = (this.config.apiUrl || '/api/ovia').replace(/\/+$/, '');
            if (this.config.isOnline()) {
                try {
                    const res = await fetch(`${apiBase}/agent`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            query: q,
                            geminiApiKey: this.config.getApiKey() || ''
                        })
                    });
                    if (res.ok) {
                        payload = await res.json();
                    } else {
                        fetchError = `API error HTTP ${res.status} at ${apiBase}/agent`;
                    }
                } catch (err) {
                    fetchError = `Cannot reach ${apiBase}/agent (${err && err.message ? err.message : 'network/CORS error'})`;
                }
            }

            if (!payload && typeof this.config.localAgent === 'function') {
                payload = this.config.localAgent(q);
            }

            if (payload && payload.answer) {
                this.els.answer.innerHTML =
                    `<span class="ovia-se-mode-badge">${escapeHtml(payload.mode || 'rag')}</span>` +
                    escapeHtml(payload.answer);
                this._renderResults(payload.results || {});
            } else {
                this.els.answer.innerHTML = fetchError
                    ? `<strong>Connection issue:</strong> ${escapeHtml(fetchError)}`
                    : 'Unable to retrieve results right now.';
            }
        },

        _renderResults(data) {
            const groups = this.config.groups.length
                ? this.config.groups
                : Object.keys(data).map((k) => ({ key: k, label: k }));

            this._lastData = data;
            const chunks = [];

            groups.forEach((g) => {
                const rows = Array.isArray(data[g.key]) ? data[g.key] : [];
                if (!rows.length) return;

                const itemsHtml = rows
                    .slice(0, g.limit || 8)
                    .map((item, idx) => {
                        const fmt =
                            typeof g.format === 'function'
                                ? g.format(item)
                                : {
                                      title: item.name || item.title || item.id || 'Record',
                                      sub: item.subtitle || item.date || '',
                                      badge: g.actionLabel || 'Open'
                                  };
                        return `
                            <div class="ovia-se-row" data-group="${escapeHtml(g.key)}" data-idx="${idx}">
                                <div>
                                    <div class="ovia-se-row-main"><strong>${escapeHtml(fmt.title)}</strong></div>
                                    ${fmt.sub ? `<div class="ovia-se-row-sub">${escapeHtml(fmt.sub)}</div>` : ''}
                                </div>
                                ${fmt.badge ? `<span class="ovia-se-row-badge">${escapeHtml(fmt.badge)}</span>` : ''}
                            </div>
                        `;
                    })
                    .join('');

                chunks.push(
                    `<div><div class="ovia-se-group-title">${escapeHtml(g.label)} (${rows.length})</div>${itemsHtml}</div>`
                );
            });

            this.els.results.innerHTML = chunks.length
                ? chunks.join('')
                : '<div class="ovia-se-empty">No matching records found.</div>';

            this.els.results.querySelectorAll('.ovia-se-row').forEach((rowEl) => {
                rowEl.addEventListener('click', () => {
                    const key = rowEl.getAttribute('data-group');
                    const idx = parseInt(rowEl.getAttribute('data-idx'), 10);
                    const item = (this._lastData[key] || [])[idx];
                    if (item && typeof this.config.onSelect === 'function') {
                        this.close();
                        this.config.onSelect(key, item);
                    }
                });
            });
        }
    };

    global.OviaSearch = OviaSearch;
})(window);
