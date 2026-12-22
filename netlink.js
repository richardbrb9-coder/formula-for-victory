// Formula for Victory: the direct link between two devices racing each other over Wi-Fi. (With three or four in a race
// there is one of these links between the host and each joiner; joiners are not linked to each other.)
//
// Once the two devices have found each other at the meeting point (netsignal.js), they connect straight to one another
// with WebRTC, the technology video calls use. On the same Wi-Fi the messages go directly from one device to the other
// and never leave the house. A free public "STUN" address only helps each device work out its own address; there is no
// relay ("TURN") server, so if the two can't reach each other directly the game says so instead.
//
// Two channels:
//   fast   steering, pedals and where the cars are, many times a second. Not ordered and never sent again: a late
//          packet is worth nothing, the next one is already on its way. (Small blocks of numbers: see netrace.js.)
//   sure   the lobby, the start, pit stops, bumps to hear and the results. Always arrives, and in order. (Small objects
//          made by the game: never anything typed by a child.)
//
// makeLink({ host, signal(msg), open(), close(why), message(obj), data(ArrayBuffer) })
//   host: the host's side makes the offer. signal: connection details for the other device, to send through the
//   meeting point; what comes back is handed to link.signal(msg). why: 'failed' (never connected), 'lost', 'closed'.
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
const CONNECT_MS = 15000;   // how long the two may take to reach each other before we give up

export function makeLink(o) {
    let pc = null, fast = null, sure = null, up = false, done = false, lostTimer = null, patient = false, offered = false, answered = false;
    const pending = [];   // (the other side's addresses that arrived before its description did)
    const giveUp = setTimeout(() => end('failed'), CONNECT_MS);
    const stats = { sentFast: 0, sentBytes: 0, gotFast: 0, gotBytes: 0, dropped: 0 };
    function end(why) {
        if (done) return; done = true; clearTimeout(giveUp); clearTimeout(lostTimer);
        for (const c of [fast, sure]) { try { if (c) { c.onclose = c.onmessage = null; c.close(); } } catch (e) { /* already gone */ } }
        try { if (pc) { pc.onicecandidate = pc.onconnectionstatechange = pc.ondatachannel = null; pc.close(); } } catch (e) { /* already gone */ }
        const was = up; up = false;
        if (o.close) o.close(why === 'closed' ? 'closed' : was ? 'lost' : 'failed');
    }
    function check() { if (!up && !done && fast && sure && fast.readyState === 'open' && sure.readyState === 'open') { up = true; clearTimeout(giveUp); if (o.open) o.open(); } }
    // TESTING ONLY (window.__netLoss: the share of fast packets thrown away, 0 to 1; window.__netJitter: up to this many
    // milliseconds of random delay on each one): a poor connection, to check that the cars still move smoothly.
    function gotFast(buf) {
        const loss = window.__netLoss || 0, jit = window.__netJitter || 0;
        if (loss && Math.random() < loss) { stats.dropped++; return; }
        stats.gotFast++; stats.gotBytes += buf.byteLength;
        if (jit) setTimeout(() => { if (!done && o.data) o.data(buf); }, Math.random() * jit); else if (o.data) o.data(buf);
    }
    function wire(c) {
        c.binaryType = 'arraybuffer';
        c.onopen = check;
        c.onclose = () => end('lost');
        if (c.label === 'fast') { fast = c; c.onmessage = e => { if (e.data instanceof ArrayBuffer) gotFast(e.data); }; }
        else { sure = c; c.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } if (m && typeof m === 'object' && o.message) o.message(m); }; }
        check();
    }
    try {
        pc = new RTCPeerConnection({ iceServers: window.__netNoStun ? [] : ICE });   // (__netNoStun: testing only)
    } catch (e) { setTimeout(() => end('failed'), 0); return { signal() {}, send() {}, sendFast() {}, close() {}, stats, get up() { return false; } }; }
    pc.onicecandidate = e => { if (e.candidate && !up && !done && !window.__netNoIce) o.signal({ k: 'ice', c: e.candidate.toJSON() }); };   // (once linked, no more addresses are needed)   // (__netNoIce: testing only, two devices that can't reach each other)
    pc.onconnectionstatechange = () => {
        const s = pc.connectionState;
        if (s === 'failed' || s === 'closed') end('lost');
        // ("disconnected" can mend itself after a hiccup: only after three seconds of it is the other device taken to have
        // gone. During a race that is netrace.js's own business: it knows when the other device's screen has only been
        // switched off for a moment, and waits for it. So then only "failed" and "closed" count here.)
        else if (s === 'disconnected') { clearTimeout(lostTimer); lostTimer = setTimeout(() => { if (pc && pc.connectionState === 'disconnected' && !patient) end('lost'); }, 3000); }
        else clearTimeout(lostTimer);
    };
    pc.ondatachannel = e => wire(e.channel);
    const fail = () => end('failed');
    if (o.host) {
        wire(pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }));
        wire(pc.createDataChannel('sure', { ordered: true }));
        pc.createOffer().then(d => pc.setLocalDescription(d)).then(() => o.signal({ k: 'offer', sdp: pc.localDescription.sdp })).catch(fail);
    }
    return {
        // connection details from the other device (only ever an offer, an answer or an address)
        // (anyone at the meeting point can send anything: only the first offer, or the answer to our own offer, is taken,
        // a stray second one is ignored instead of spoiling a link that is already being made, and only so many addresses)
        signal(m) {
            if (done || up || !m || typeof m !== 'object') return;
            const addIce = c => { try { pc.addIceCandidate(c).catch(() => { /* an address we can't use: the others will do */ }); } catch (e) { /* not an address */ } };
            const sdpOk = typeof m.sdp === 'string' && m.sdp.length < 20000;
            if (m.k === 'offer' && !o.host && sdpOk && !offered) {
                offered = true;
                pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }).then(() => pc.createAnswer()).then(d => pc.setLocalDescription(d))
                    .then(() => { o.signal({ k: 'answer', sdp: pc.localDescription.sdp }); pending.splice(0).forEach(addIce); }).catch(fail);
            } else if (m.k === 'answer' && o.host && sdpOk && pc.signalingState === 'have-local-offer' && !answered) {
                answered = true;
                pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).then(() => pending.splice(0).forEach(addIce)).catch(fail);
            } else if (m.k === 'ice' && m.c && typeof m.c === 'object' && !Array.isArray(m.c)) { if (pc.remoteDescription) addIce(m.c); else if (pending.length < 40) pending.push(m.c); }
        },
        send(obj) { if (up && sure.readyState === 'open') { try { sure.send(JSON.stringify(obj)); } catch (e) { /* closing */ } } },
        sendFast(buf) {
            if (!up || fast.readyState !== 'open' || fast.bufferedAmount > 16384) return;   // (never queue up old news)
            try { fast.send(buf); stats.sentFast++; stats.sentBytes += buf.byteLength; } catch (e) { /* closing */ }
        },
        close() { end('closed'); },
        set patient(v) { patient = !!v; },
        stats,
        get up() { return up; }
    };
}
