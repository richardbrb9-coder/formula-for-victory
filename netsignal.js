// Formula for Victory: the "meeting point" for racing a friend over Wi-Fi.
//
// Two devices that want to race each other first have to find each other. Each opens the same short-lived channel,
// named after the room code (TIGER-42 becomes "ffv-room-TIGER-42"), on an online service (Supabase Realtime), and
// through it they swap the few lines of connection details that WebRTC needs (see netlink.js). That is ALL that ever
// goes through it: no names, no accounts, no game data. The channel is left as soon as the two are connected.
//
// RULES (see the read-me, "Racing a friend over Wi-Fi"):
//   - Only Realtime "broadcast" messages. No database tables, no functions, no REST calls, no sign-in, no storage.
//   - Nothing is loaded from another website: this file speaks the service's own (Phoenix) message format straight over
//     a WebSocket, so the game needs no library and still works with no internet (only this one feature needs it).
//   - The key below is the project's PUBLIC ("publishable") key, the same one its own website gives every visitor.
//   - Nothing typed by a child is ever sent: a message is a small object made by the game itself.
const REF = 'lhcmapmdozmopdnzicis', KEY = 'sb_publishable_NW8DwVGwTTMlWdUhBfi5Vg_rqPYw36y';
const URL_WS = `wss://${REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(KEY)}&vsn=1.0.0`;
const BEAT_MS = 25000, OPEN_MS = 8000;

// Open the room's channel. on: { open(), message(event, payload), close(why) }
//   why: 'offline' (no internet, or the service can't be reached), 'refused' (the service said no), 'lost' (it dropped
//   later), 'closed' (we left). Returns { send(event, payload), close(), get ready() }.
// Everyone in the room hears what the others send (never their own messages).
export function openRoom(code, on = {}) {
    const topic = `realtime:ffv-room-${code}`;
    let ws = null, ref = 0, beat = null, ready = false, done = false, timer = null;
    const push = (event, payload, t = topic) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref) })); };
    const end = why => {
        if (done) return; done = true; ready = false;
        clearInterval(beat); clearTimeout(timer);
        try { if (ws && ws.readyState === 1) push('phx_leave', {}); } catch (e) { /* already gone */ }
        try { if (ws) ws.close(); } catch (e) { /* already gone */ }
        ws = null;
        if (on.close) on.close(why);
    };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setTimeout(() => end('offline'), 0); return { send() {}, close() { end('closed'); }, get ready() { return false; } }; }
    try { ws = new WebSocket((typeof window !== "undefined" && window.__netSignalUrl) || URL_WS); } catch (e) { setTimeout(() => end('offline'), 0); }   // (__netSignalUrl: testing only)
    timer = setTimeout(() => end('offline'), OPEN_MS);   // (no answer at all: treated as no internet)
    if (ws) {
        ws.onopen = () => {
            // broadcast only: we don't hear our own messages, we don't ask for receipts, and the room is not a private one
            push('phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } });
            beat = setInterval(() => push('heartbeat', {}, 'phoenix'), BEAT_MS);
        };
        ws.onmessage = e => {
            let m; try { m = JSON.parse(e.data); } catch (err) { return; }
            if (!m || m.topic !== topic) return;
            if (m.event === 'phx_reply' && !ready) {
                if (m.payload && m.payload.status === 'ok') { ready = true; clearTimeout(timer); if (on.open) on.open(); }
                else if (m.payload && m.payload.status === 'error') end('refused');
            } else if (m.event === 'broadcast' && m.payload && typeof m.payload.event === 'string') { if (on.message) on.message(m.payload.event, m.payload.payload || {}); }
            else if (m.event === 'phx_error' || m.event === 'phx_close') end(ready ? 'lost' : 'refused');
        };
        ws.onerror = () => end(ready ? 'lost' : 'offline');
        ws.onclose = () => end(ready ? 'lost' : 'offline');
    }
    return {
        send(event, payload) { if (ready) push('broadcast', { type: 'broadcast', event, payload }); },
        close() { end('closed'); },
        get ready() { return ready; }
    };
}
