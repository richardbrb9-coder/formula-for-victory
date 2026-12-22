// Formula for Victory: the "meeting point" for racing a friend over Wi-Fi.
//
// Devices that want to race each other (two, three or four) first have to find each other. Each opens the same short-lived channel,
// named after the room code (TIGER-427 becomes "ffv-room-TIGER-427"), on an online service (Supabase Realtime), and
// through it they swap the few lines of connection details that WebRTC needs (see netlink.js). That is ALL that ever
// goes through it: no names, no accounts, no game data. A joiner leaves the channel as soon as it is connected to
// the host; the host stays until the race starts (to let the next friend in, and to tell anyone who tries the code once
// four are in that the room is full).
//
// RULES (see the read-me, "Racing a friend over Wi-Fi"):
//   - Only Realtime "broadcast" messages. No database tables, no functions, no REST calls, no sign-in, no storage.
//   - Nothing is loaded from another website: this file speaks the service's own (Phoenix) message format straight over
//     a WebSocket, so the game needs no library and still works with no internet (only this one feature needs it).
//   - The key below is the project's PUBLIC ("publishable") key, the same one its own website gives every visitor.
//   - Nothing typed by a child is ever sent: a message is a small object made by the game itself.
const REF = 'lhcmapmdozmopdnzicis', KEY = 'sb_publishable_NW8DwVGwTTMlWdUhBfi5Vg_rqPYw36y';
const URL_WS = `wss://${REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(KEY)}&vsn=1.0.0`;
const BEAT_MS = 25000, OPEN_MS = 8000, QUIET_MS = 65000, MAX_FRAME = 32768;   // (QUIET_MS: nothing at all heard for this long, not even
// the answer to a heartbeat, and the service has gone; MAX_FRAME: a message bigger than this is not one of ours)
const CODE = /^[A-Z]{3,10}-[0-9]{3}$/;   // (a room code is only ever an animal from netlobby.js's list and three figures)

// Open the room's channel. on: { open(), message(event, payload), close(why) }
//   why: 'offline' (no internet, or the service can't be reached), 'refused' (the service said no), 'lost' (it dropped
//   later), 'closed' (we left). Returns { send(event, payload), close(), get ready() }.
// Everyone in the room hears what the others send (never their own messages).
export function openRoom(code, on = {}) {
    const topic = `realtime:ffv-room-${code}`;
    let ws = null, ref = 0, beat = null, ready = false, done = false, timer = null, heard = 0;
    const push = (event, payload, t = topic) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref) })); };
    const end = why => {
        if (done) return; done = true; ready = false;
        clearInterval(beat); clearTimeout(timer);
        try { if (ws && ws.readyState === 1) push('phx_leave', {}); } catch (e) { /* already gone */ }
        try { if (ws) { ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null; ws.close(); } } catch (e) { /* already gone */ }
        ws = null;
        if (on.close) on.close(why);
    };
    if (typeof code !== 'string' || !CODE.test(code)) { setTimeout(() => end('refused'), 0); return { send() {}, close() { end('closed'); }, get ready() { return false; } }; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setTimeout(() => end('offline'), 0); return { send() {}, close() { end('closed'); }, get ready() { return false; } }; }
    try { ws = new WebSocket((typeof window !== "undefined" && window.__netSignalUrl) || URL_WS); } catch (e) { setTimeout(() => end('offline'), 0); }   // (__netSignalUrl: testing only)
    timer = setTimeout(() => end('offline'), OPEN_MS);   // (no answer at all: treated as no internet)
    if (ws) {
        ws.onopen = () => {
            // broadcast only: we don't hear our own messages, we don't ask for receipts, and the room is not a private one
            push('phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } });
            heard = Date.now();
            beat = setInterval(() => { if (Date.now() - heard > QUIET_MS) { end(ready ? 'lost' : 'offline'); return; } push('heartbeat', {}, 'phoenix'); }, BEAT_MS);
        };
        ws.onmessage = e => {
            if (done || typeof e.data !== 'string' || e.data.length > MAX_FRAME) return;   // (anyone with the key can send into a room: only small text is read)
            heard = Date.now();
            let m; try { m = JSON.parse(e.data); } catch (err) { return; }
            if (!m || typeof m !== 'object' || m.topic !== topic) return;
            if (m.event === 'phx_reply' && !ready) {
                if (m.payload && m.payload.status === 'ok') { ready = true; clearTimeout(timer); if (on.open) on.open(); }
                else if (m.payload && m.payload.status === 'error') end('refused');
            } else if (m.event === 'broadcast' && m.payload && typeof m.payload.event === 'string' && m.payload.event.length < 20) {
                // (only a plain object is handed on: what is in it is checked by whoever reads it, see netlobby.js)
                const p = m.payload.payload;
                if (ready && on.message && p && typeof p === 'object' && !Array.isArray(p)) on.message(m.payload.event, p);
            }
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
