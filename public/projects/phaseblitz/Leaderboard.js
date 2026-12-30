/**
 * Leaderboard.js — Pluggable client for Neon Escape public leaderboards & WR ghosts.
 * Supports:
 *   1. Cloud AWS API Gateway / Lambda (via window.NEON_LEADERBOARD_CONFIG.API_BASE_URL)
 *   2. Built-in local dev server API (same-origin /api/leaderboard via server.mjs)
 *   3. Automatic browser localStorage fallback (when hosted statically without cloud URL)
 */
const NeonLeaderboard = {
    cache: {},
    maxEntries: 25,

    GetConfiguredBaseUrl() {
        const cfg = window.NEON_LEADERBOARD_CONFIG;
        const raw = (cfg && typeof cfg.API_BASE_URL === 'string') ? cfg.API_BASE_URL.trim() : '';
        return raw.replace(/\/+$/, '');
    },

    GetEndpointInfo() {
        const cloud = this.GetConfiguredBaseUrl();
        if (cloud) {
            return { url: `${cloud}/api/leaderboard`, source: 'cloud' };
        }
        if (window.location && /^https?:$/i.test(window.location.protocol)) {
            return { url: '/api/leaderboard', source: 'local-server' };
        }
        return { url: null, source: 'browser-local' };
    },

    SanitizeHandle(name) {
        const clean = String(name || '')
            .toUpperCase()
            .replace(/[^A-Z0-9_-]/g, '')
            .slice(0, 12);
        return clean || 'RUNNER';
    },

    GetPlayerHandle() {
        try {
            return this.SanitizeHandle(localStorage.getItem('neon_escape_handle'));
        } catch {
            return 'RUNNER';
        }
    },

    SetPlayerHandle(name) {
        const clean = this.SanitizeHandle(name);
        try {
            localStorage.setItem('neon_escape_handle', clean);
        } catch {}
        return clean;
    },

    GetBoardKey(stageNum, isFullRun) {
        return isFullRun ? 'full' : `stage${stageNum}`;
    },

    ReadLocalBoard(board) {
        try {
            const raw = localStorage.getItem(`neon_escape_lb_${board}`);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.entries)) {
                    return { entries: parsed.entries, wrGhost: parsed.wrGhost || null };
                }
            }
        } catch {}
        return { entries: [], wrGhost: null };
    },

    WriteLocalBoard(board, data) {
        try {
            localStorage.setItem(`neon_escape_lb_${board}`, JSON.stringify(data));
        } catch {}
    },

    async FetchWithTimeout(url, opts = {}, timeoutMs = 3500) {
        const ctrl = new AbortController();
        const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
        try {
            return await fetch(url, { ...opts, signal: ctrl.signal });
        } finally {
            window.clearTimeout(timer);
        }
    },

    async FetchBoard(board) {
        const info = this.GetEndpointInfo();
        if (info.url) {
            try {
                const res = await this.FetchWithTimeout(`${info.url}?board=${encodeURIComponent(board)}`, {
                    method: 'GET',
                    headers: { Accept: 'application/json' }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.ok) {
                        const out = {
                            ok: true,
                            source: info.source,
                            board,
                            entries: Array.isArray(data.entries) ? data.entries : [],
                            wrGhost: data.wrGhost || null
                        };
                        this.cache[board] = out;
                        return out;
                    }
                }
            } catch {}
        }

        const local = this.ReadLocalBoard(board);
        const fallback = {
            ok: true,
            source: 'browser-local',
            board,
            entries: local.entries,
            wrGhost: local.wrGhost
        };
        this.cache[board] = fallback;
        return fallback;
    },

    async SubmitRun(payload) {
        const board = payload.board;
        const cleanPayload = {
            board,
            player: this.SanitizeHandle(payload.player || this.GetPlayerHandle()),
            time: +(Number(payload.time || 0).toFixed(2)),
            score: Math.max(0, Math.round(Number(payload.score) || 0)),
            rank: String(payload.rank || 'C').slice(0, 1),
            deaths: Math.max(0, Math.round(Number(payload.deaths) || 0)),
            hits: Math.max(0, Math.round(Number(payload.hits) || 0)),
            shards: Math.max(0, Math.round(Number(payload.shards) || 0)),
            ghostSamples: payload.ghostSamples || null
        };

        const info = this.GetEndpointInfo();
        if (info.url) {
            try {
                const res = await this.FetchWithTimeout(info.url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(cleanPayload)
                }, 4500);
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.ok) {
                        const out = {
                            ok: true,
                            source: info.source,
                            board,
                            placement: data.placement || null,
                            isNewWR: Boolean(data.isNewWR),
                            entries: Array.isArray(data.entries) ? data.entries : [],
                            wrGhost: data.wrGhost || null
                        };
                        this.cache[board] = out;
                        return out;
                    }
                }
            } catch {}
        }

        // Local browser fallback
        const bucket = this.ReadLocalBoard(board);
        const entry = {
            id: `local-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            player: cleanPayload.player,
            time: cleanPayload.time,
            score: cleanPayload.score,
            rank: cleanPayload.rank,
            deaths: cleanPayload.deaths,
            hits: cleanPayload.hits,
            shards: cleanPayload.shards,
            createdAt: new Date().toISOString()
        };
        bucket.entries.push(entry);
        bucket.entries.sort((a, b) => (a.time - b.time) || (b.score - a.score));
        bucket.entries = bucket.entries.slice(0, this.maxEntries);

        const placement = bucket.entries.findIndex((e) => e.id === entry.id) + 1;
        const isNewWR = placement === 1;
        if (isNewWR && cleanPayload.ghostSamples) {
            bucket.wrGhost = {
                player: entry.player,
                time: entry.time,
                samples: cleanPayload.ghostSamples
            };
        }
        this.WriteLocalBoard(board, bucket);

        const out = {
            ok: true,
            source: 'browser-local',
            board,
            placement: placement || null,
            isNewWR,
            entries: bucket.entries,
            wrGhost: bucket.wrGhost
        };
        this.cache[board] = out;
        return out;
    }
};
