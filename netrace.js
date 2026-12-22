// Formula for Victory: a race between two, three or four devices over Wi-Fi (the lobby is netlobby.js, the link is
// netlink.js).
//
// THE HOST RUNS THE RACE. Its device does the real driving, the rivals, the bumps, the pit stops, DRS and the timing,
// exactly as in any other race. Each friend's car is one more driver's seat on the host's device (see race.js), driven
// by the steering and pedals that friend's device sends.
//
// A STAR, WITH THE HOST IN THE MIDDLE. Every joiner is linked to the host and to nobody else. What a joiner needs to
// know about the other joiners (where their cars are, their pit stops, marks on their cars, that one has left, the
// results) comes from the host, in the same packets and messages that tell it about the host's car and the rivals:
// on a joiner's device every car but its own is a puppet, another person's or the computer's alike. What follows is
// said of one joiner; it is the same for each of them.
//
// THE JOINER'S DEVICE sends what its driver is asking for about sixty times a second, each with a number and with how
// long that frame lasted. The host drives the friend's car through the very same frames, with the very same driving
// code, so the two devices work out the same car. That is what lets the joiner's device move its own car AT ONCE
// (it does not wait to be told): when the host's answer comes back a moment later it nearly always agrees, and any
// difference (a bump only the host knew about, say) is eased away over a fraction of a second instead of jumping.
//
// THE HOST sends back where every car is about thirty times a second. The joiner's device keeps the last few of these
// and draws the other cars a tenth of a second behind the newest (so there are always two to glide between), then
// moves each one on along its own heading by its own speed for that tenth of a second: the cars glide instead of
// jumping, and the gaps to them are still the true ones, which matters when you are tucked in behind one.
//
// Packets are small blocks of numbers (about 215 bytes for the whole field, to each joiner, however many there are;
// 10 to 22 for the controls). The lobby,
// the start, pit stops, bumps to hear and the results go by the "sure" channel as small objects. Nothing typed by a
// child is ever sent: a driver is only ever a team's number in the list.
export const PROTO = 4;                  // (every device must speak the same version: see netlobby.js)
const SNAP_MS = 31;                      // the host sends where the cars are about 30 times a second
const BEHIND = 0.1;                      // seconds behind the newest news that the joiner draws the other cars
const CAR = 17, HEAD = 28;               // bytes for each car, and at the front of each block
const STARVED = 0.25;                    // seconds without a friend's controls before the computer drives their car
const GONE_MS = 3000;                    // no word at all from another device for this long: it has gone
const AWAY_MS = 60000;                   // a friend whose screen has turned off is given this long to come back
const LOAD_MS = 45000;                   // how long the devices may take to build the circuit
const EASE = 0.12;                       // seconds over which a difference with the host is eased away
const SNAP_AT = 6;                       // metres: further out than this and the car is simply put where the host has it
const newer = (a, b) => ((a - b) & 0xffff) > 0 && ((a - b) & 0xffff) < 0x8000;   // (packet numbers go round after 65,535)
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PHASES = ['wait', 'lights', 'go', 'done'];
const num = x => typeof x === 'number' && isFinite(x) ? x : 0;
// a mark on a car, as the host's damage.js recorded it, made again from only the numbers it should have (see damage.js)
const markOf = e => e.fresh ? { fresh: true } : { lx: clamp(num(e.lx), -1, 1), lz: clamp(num(e.lz), -1, 1), sev: clamp(num(e.sev), 0, 1), seed: num(e.seed) >>> 0,
    scuff: !!e.scuff, dent: !!e.dent, part: Number.isInteger(e.part) && e.part >= -2 && e.part < 64 ? e.part : -1 };

// o: { host, teams: [every driver's team, the host's first], rivals: [the computer's drivers' teams, front of the grid
//      first], grid: [each driver's grid box, in the same order as teams], me: which of the drivers this device's own
//      is (0 on the host's device), end(why),
//      and, joining: link, on (the link to the host, and its listeners, set here);
//           hosting: peers: [{ link, on }], one for each friend, in the order of teams from the second on }
// why: 'done' (left after the flag), 'quit' (you left), 'host-left', 'friend-left' or 'friends-left', 'friend-slow' or
//      'friends-slow', 'too-slow', 'lost'.
export function makeRace(o) {
    const host = !!o.host, P = o.teams.length, me = host ? 0 : o.me, link = host ? null : o.link, on = host ? null : o.on;
    // THE HOST'S FRIENDS: one for each, with everything the host keeps about that friend's link and their car.
    //   k: their car's place among the drivers (1, 2 or 3: the host's own is 0); q: their controls, waiting to be driven
    //   ({ seq, dt, inp, drs, flags }); ready: their device has built the circuit; gone: they have left
    const peers = host ? o.peers.map((p, i) => ({ link: p.link, on: p.on, k: i + 1, q: [], lastQ: -1, ack: 0, debt: 0, need: 0, resync: 0, drs: 0, lastInp: null, starved: false,
        ready: false, lastIn: 0, awayUntil: 0, gone: false, lag: 0 })) : [];
    for (const l of host ? peers.map(p => p.link) : [link]) l.patient = true;   // (from here this file decides when another device has gone: see netlink.js)
    let api = null, closed = false, over = false, why = null;
    const now = () => performance.now();
    const stats = { snaps: 0, snapBytes: 0, t0: 0, inputs: 0, inputBytes: 0, err: [], hard: 0, rtt: 0, lead: 0, late: 0, debt: 0, starved: 0, gap: [] };
    const all = m => { for (const p of peers) if (!p.gone) p.link.send(m); };   // (the host, to every friend still in the race)
    const net = {
        host, me, players: P, teams: o.teams.slice(), rivals: o.rivals.slice(), grid: o.grid.slice(), mine: host ? o.grid.slice() : [o.grid[me]],
        // (joining: the other drivers, in the order this device lists them after its own: the host's first)
        others: host ? [] : o.teams.map((_, k) => k).filter(k => k !== me),
        attach(a) { api = a; stats.t0 = now(); },
        get closed() { return closed; },
        left(finished) { if (!over && !closed) { if (host) all({ t: 'bye' }); else link.send({ t: 'bye' }); } shut(); if (o.end) o.end(why || (finished ? 'done' : 'quit')); },
        stats
    };
    // one link is finished with (a moment for the goodbye to go)
    const hang = (l, n) => { n.message = n.data = n.close = null; setTimeout(() => l.close(), 200); };
    function shut() { if (closed) return; closed = true; if (host) { for (const p of peers) if (!p.hung) { p.hung = true; hang(p.link, p.on); } } else hang(link, on); }
    // the other device has gone, or cannot go on: back to the menus, with a kind word (see netlobby.js)
    function stop(reason) { if (closed) return; why = reason; if (api) api.leave(); else { shut(); if (o.end) o.end(reason); } }

    // =====================================================================
    //  THE HOST'S SIDE
    // =====================================================================
    if (host) {
        let selfReady = false, begun = false, readyAt = 0, snapSeq = 0, lastSnap = 0;
        const seat = p => api.seats[p.k];
        for (const p of peers) {
            p.lastIn = now();
            p.on.data = buf => {
                if (!api || p.gone || buf.byteLength < 4) return;
                const v = new DataView(buf); if (v.getUint8(0) !== 2) return;
                p.lastIn = now(); stats.inputs++; stats.inputBytes += buf.byteLength;
                const flags = v.getUint8(1), d = v.getUint8(2), n = Math.min(v.getUint8(3), (buf.byteLength - 4) / 6 | 0), q = p.q;
                for (let i = n - 1; i >= 0; i--) {          // (each packet repeats the last few frames, oldest last, in case one was lost)
                    const at = 4 + i * 6, seq = v.getUint16(at, true); if (p.lastQ >= 0 && !newer(seq, p.lastQ)) continue;
                    const one = { seq, dt: clamp(v.getUint8(at + 2), 1, 200) / 4000, inp: api.controls(v.getInt8(at + 3) / 127, v.getUint8(at + 4) / 255, v.getUint8(at + 5) / 255), drs: d, flags };
                    // (frames lost for good: the car has been driven through that time already, on what it was doing before)
                    if (p.lastQ >= 0) for (let lost = ((seq - p.lastQ) & 0xffff) - 1; lost > 0 && lost < 30; lost--) q.push({ ...one, seq: (seq - lost) & 0xffff });
                    q.push(one); p.lastQ = seq;
                }
                if (q.length > 240) q.splice(0, q.length - 240);   // (nothing is driving the car just now, on the podium say: only the newest few seconds are kept)
            };
            p.on.message = m => {
                if (p.gone) return;
                if (m.t === 'bye') { friendLeft(p); return; }
                if (m.t === 'ready') { p.ready = true; return; }
                if (!api) return;
                if (m.t === 'pit' && Number.isInteger(m.i)) api.pitTap(seat(p), m.i);
                else if (m.t === 'away') { p.awayUntil = m.on ? now() + AWAY_MS : 0; p.lastIn = now(); }   // (back again: their controls have three seconds to start arriving)
            };
            p.on.close = () => friendLeft(p);
        }
        // A friend has left (they said goodbye, their link closed, or nothing has been heard from them). The computer
        // drives their car from here (see friendGone in race.js), the race goes on for everyone else, and the others
        // are told. Only when the LAST friend has gone before the lights is the race called off.
        function friendLeft(p) {
            if (p.gone || closed) return; p.gone = true;
            if (!p.hung) { p.hung = true; hang(p.link, p.on); }
            const last = peers.every(x => x.gone);
            if (over || !api || !api.race) { if (last) shut(); return; }
            if (!begun && last) { stop(P > 2 ? 'friends-left' : 'friend-left'); return; }
            api.friendGone(p.k); all({ t: 'left', k: p.k });
            if (begun) api.say(P > 2 ? 'A friend has left the race' : 'Your friend has left the race', 3200);
            if (last) shut();
        }
        const meta = (p, f) => { const s = seat(p); s.help = !!(f.flags & 1); if (!p.starved) s.auto = f.flags & 2 ? (f.flags & 4 ? 'steer' : true) : false; if (f.drs !== p.drs) { const k = (f.drs - p.drs) & 255; p.drs = f.drs; if (k < 8) api.boost(s); } };
        // one friend's car, driven through the frames their device has sent. Each frame of ours it is driven on by
        // about one frame's worth; if their next frame has not arrived yet it carries on with what it was doing,
        // and that time is taken off when the frame does come (debt), so the two devices never drift apart.
        function driveOne(p, dt) {
            const s = seat(p), q = p.q; p.lag = 0; if (p.gone) { api.drive(s, dt, p.lastInp || api.controls(0, 0, 0)); return; }
            if (!p.lastInp) p.lastInp = api.controls(0, 0, 0);
            let waiting = 0; for (const f of q) waiting += f.dt;
            if (p.starved) {
                if (!q.length) { api.drive(s, dt, p.lastInp); return; }
                // (they are back: start again from their newest frame, and tell their device to take our word for where the car is)
                const f = q[q.length - 1]; q.length = 0; p.drs = f.drs; p.ack = f.seq; p.lastInp = f.inp; p.debt = p.need = 0; p.starved = false; s.away = false; p.resync = (p.resync + 1) & 255;
                meta(p, f); return;
            }
            if (waiting > 0.3) { const f = q[q.length - 1]; q.length = 0; q.push(f); p.debt = 0; p.resync = (p.resync + 1) & 255; }   // (a burst after a hold-up: only the newest matters)
            // (kept in step with their clock, gently: a little slower after running out, until a frame is in hand again;
            // a little quicker if several are waiting)
            p.need += dt * (p.debt > 0.002 ? 0.95 : waiting > 0.05 ? 1.05 : 1);
            while (p.need > 0) {
                if (!q.length) {
                    if (p.need < 0.002) break;
                    if (p.debt > STARVED) { p.starved = true; stats.starved++; s.away = true; s.auto = true; p.need = 0; break; }
                    api.drive(s, p.need, p.lastInp); p.debt += p.need; p.need = 0; break;
                }
                const f = q.shift(); meta(p, f); p.lastInp = f.inp; p.ack = f.seq;
                if (p.debt >= f.dt - 1e-6) { p.debt -= f.dt; continue; }
                const d = f.dt - p.debt; p.debt = 0; api.drive(s, d, f.inp); p.need -= d;
            }
            if (p.k === 1) stats.debt = p.debt;
            p.lag = p.need;   // (how far this car is behind the host's own clock; ahead of it, if less than nothing: see send)
        }
        Object.assign(net, {
            ready() {
                selfReady = true; readyAt = now(); api.note(`<b>Get ready!</b><span>Waiting for your friend${P > 2 ? 's’ games' : '’s game'}…</span>`);
                for (const p of peers) if (p.gone) api.friendGone(p.k);   // (a friend who left while this device was building the circuit)
            },
            tick() {
                const t = now(), race = api.race; if (!race || closed) return;
                if (!begun) {
                    const here = peers.filter(p => !p.gone);
                    if (selfReady && here.every(p => p.ready)) {
                        begun = true; for (const p of here) p.lastIn = t; api.begin();
                        // (a friend who left while the circuits were being built: the others are told now, when every device still here is listening)
                        for (const p of peers) if (p.gone) all({ t: 'left', k: p.k });
                    }
                    else if (selfReady && t - readyAt > LOAD_MS) {
                        // (nobody else is ready: the race is called off. Somebody is: it begins without the ones who are not,
                        // and they are told why)
                        if (!here.some(p => p.ready)) { stop(P > 2 ? 'friends-slow' : 'friend-slow'); return; }
                        for (const p of here) if (!p.ready) { p.link.send({ t: 'slow' }); friendLeft(p); }
                    }
                } else if (!over && !race.paused) { for (const p of peers) if (!p.gone && t - p.lastIn > GONE_MS && t > p.awayUntil) friendLeft(p); }
                if (closed) return;
                if (t - lastSnap > 200) send();   // (while nothing is moving: paused, or waiting for the lights. So the other devices know we are still here)
            },
            // (and where the host DRAWS each friend's car: at the host's own moment, as the other friends are told of it in
            // send, so that it does not seem to hop on this screen either. Only the picture moves: the car stays where it is.)
            driveFriend(dt) { for (const p of peers) { driveOne(p, dt); const c = api.field[p.k]; if (c) c.netDraw = p.gone || c.pit ? 0 : clamp(p.lag, -0.05, 0.05) * c.v; } },
            afterStep() { if (now() - lastSnap >= SNAP_MS) send(); },
            paused(on) { all({ t: 'pause', on: !!on }); },
            away() {}, boost() {}, pitTap() {}, driveOwn() {}, placeOthers() {},
            // a mark on a car (damage.js's own record of it), for every friend's device to make too
            hit(ev) { const f = api.field; all({ t: 'hit', k: ev.k, by: ev.colour ? f.findIndex(c => c.design.paint === ev.colour) : -1, e: ev.fresh ? { fresh: true } : { lx: ev.lx, lz: ev.lz, sev: ev.sev, seed: ev.seed, scuff: ev.scuff, dent: ev.dent, part: ev.part } }); },
            // a bump a friend's car was in, for that friend to hear and feel (c: their car; other: what it touched)
            bump(closing, nose, c, other) {
                const p = peers[api.field.indexOf(c) - 1]; if (!p || p.gone) return;
                const fx = Math.cos(c.heading), fz = -Math.sin(c.heading), tx = other.x - c.x, tz = other.z - c.z;
                p.link.send({ t: 'bump', c: +closing.toFixed(1), n: nose ? 1 : 0, p: +clamp((tz * fx - tx * fz) / Math.max(1.5, Math.hypot(tx, tz)), -0.8, 0.8).toFixed(2) });
            },
            results(rows) { over = true; all({ t: 'results', rows: rows.map(r => ({ k: r.k, total: r.total, best: r.best, laps: r.laps, m: r.missed ? 1 : 0 })) }); }   // (m: finished with a pit stop never made)
        });
        // where every car is, in one small block of numbers. The cars are the same for everyone; the front of the block
        // is each friend's own (the last of their frames that was driven, and what only the host decides about their car),
        // so it is filled in again for each of them. Whatever the number of friends, each is sent 215 bytes.
        // A FRIEND'S CAR, AS THE OTHER FRIENDS ARE TOLD OF IT. A friend's car is driven through that friend's own frames,
        // whole ones, so at any moment it is up to a frame ahead of the host's clock or a little behind it (lag), and
        // which changes from one frame to the next: looked at 30 times a second it would seem to hop, by as much as a
        // metre at speed. So the others are told where it is at the host's own moment: moved along its heading by its
        // speed for that fraction of a frame. Its own driver is told where it really is, to set against their own driving.
        let out = null, outV = null;
        function send() {
            const race = api.race, f = api.field; if (!race || closed || !f.length) return;
            if (!out || out.byteLength !== HEAD + CAR * f.length) { out = new ArrayBuffer(HEAD + CAR * f.length); outV = new DataView(out); }   // (one block, filled again each time: sending copies it)
            const buf = out, v = outV, t = now();
            lastSnap = t; snapSeq = (snapSeq + 1) & 0xffff;
            v.setUint8(0, 1);
            v.setUint16(2, snapSeq, true); v.setFloat32(4, race.t, true); v.setFloat32(8, race.raceTime, true);
            v.setUint8(16, race.limit == null ? 255 : clamp(Math.ceil(race.limit - race.raceTime), 0, 254));
            v.setUint8(19, f.length);
            for (let k = 0, at = HEAD; k < f.length; k++, at += CAR) {
                const c = f[k], p = k > 0 && k < P ? peers[k - 1] : null, on = p && !p.gone && !c.pit ? clamp(p.lag, -0.05, 0.05) * c.v : 0;
                v.setFloat32(at, c.x + Math.cos(c.heading) * on, true); v.setFloat32(at + 4, c.z - Math.sin(c.heading) * on, true);
                v.setInt16(at + 8, Math.round(wrap(c.heading) / Math.PI * 32767), true); v.setInt16(at + 10, clamp(Math.round(c.v * 100), -32768, 32767), true);
                v.setInt8(at + 12, clamp(Math.round(c.steer * 200), -127, 127));
                v.setUint8(at + 13, ((c.brakeLamp || 0) & 3) | (c.boostOn ? 4 : 0) | (c.finished != null ? 8 : 0) | (c.pit ? 16 : 0));
                v.setInt8(at + 14, clamp(c.lap, -1, 120)); v.setUint16(at + 15, c.idx, true);
            }
            const phase = Math.max(0, PHASES.indexOf(race.phase)) | (race.paused ? 4 : 0);
            for (const p of peers) {
                if (p.gone) continue;
                const c = f[p.k], at = HEAD + CAR * p.k, sx = v.getFloat32(at, true), sz = v.getFloat32(at + 4, true);
                v.setFloat32(at, c.x, true); v.setFloat32(at + 4, c.z, true);   // (their own car: where it really is)
                v.setUint8(1, phase | (p.starved ? 8 : 0));
                v.setUint16(12, p.ack, true); v.setUint8(14, clamp(Math.round(p.debt * 1000), 0, 255)); v.setUint8(15, p.resync);
                v.setUint8(17, clamp(c.boosts | 0, 0, 15) | (clamp(c.pitDone | 0, 0, 3) << 4) | (c.pit ? 128 : 0));   // (bits 4 and 5: how many of its pit stops this friend's car has made, as the host counts them)
                v.setUint8(18, clamp(Math.round((c.boostT || 0) * 20), 0, 255));
                v.setFloat32(20, c.heading, true); v.setFloat32(24, c.v, true);
                p.link.sendFast(buf); stats.snaps++; stats.snapBytes += buf.byteLength;
                v.setFloat32(at, sx, true); v.setFloat32(at + 4, sz, true);
            }
        }
        net.links = () => peers.map(p => ({ k: p.k, gone: p.gone, ready: p.ready, starved: p.starved, debt: p.debt, ...p.link.stats }));   // testing only
        return net;
    }

    // =====================================================================
    //  THE JOINER'S SIDE
    // =====================================================================
    // (the host lists its own car first, then each friend's in turn, then the rivals; this device lists yours first, then
    // the others in the host's order)
    const toMine = k => k === me ? 0 : k < me ? k + 1 : k;
    const snaps = [];                                    // the last few blocks from the host, oldest first
    const spare = [];                                    // (blocks finished with, kept to be filled again: no new ones thirty times a second)
    const blank = n => { const o = spare.pop(); if (o && o.x.length >= n) return o;
        return { x: new Float32Array(n), z: new Float32Array(n), h: new Float32Array(n), v: new Float32Array(n), steer: new Float32Array(n), flags: new Uint8Array(n), lap: new Int8Array(n), idx: new Uint16Array(n) }; };
    const hist = [];                                     // where this device had its own car after each frame it sent
    const sentAt = new Float64Array(256), offs = [], rtts = []; let estOk = false, slow = 0;
    let seq = 0, drs = 0, cum = 0, pend = null, lastAck = -1, lastResync = -1, lastSnapSeq = -1, lastSnapAt = 0, firstAt = 0, lastSent = 0, readyAt = 0;
    let clockOk = false, est = 0, lead = 0, leadOk = false, awayNow = false, begun = false, odd = { pit: 0, boosts: 0, lap: 0, done: 0 };
    const recent = [];                                   // (the last three frames, sent again with each packet in case one is lost)
    const inBufs = [0, 1, 2, 3].map(n => new ArrayBuffer(4 + n * 6)), inViews = inBufs.map(b => new DataView(b));   // (filled again each frame: sending copies them)
    let frameAt = 0;                                     // when this frame began (the screen's own clock: steadier than asking the time part-way through a frame)
    const hostNow = () => ((frameAt || now()) + est) / 1000;   // the host's race clock, as near as this device can tell
    on.data = buf => {
        const v = new DataView(buf); if (buf.byteLength < HEAD || v.getUint8(0) !== 1 || !api) return;
        const sn = v.getUint16(2, true), t = now();
        if (stats.snaps) stats.gap.push(t - lastSnapAt); if (stats.gap.length > 600) stats.gap.shift();
        lastSnapAt = t; if (!firstAt) firstAt = t; stats.snaps++; stats.snapBytes += buf.byteLength;
        // (a block that was overtaken on the way still fills a gap between the two either side of it, unless it is too old to matter)
        const stale = lastSnapSeq >= 0 && !newer(sn, lastSnapSeq); if (stale) { stats.late++; if (snaps.some(o => o.sn === sn) || ((lastSnapSeq - sn) & 0xffff) > 6) return; } else lastSnapSeq = sn;
        const fl = v.getUint8(1), n = Math.min(v.getUint8(19), (buf.byteLength - HEAD) / CAR | 0, api.field.length);
        // (a block with a number in it that is not a number at all is thrown away whole: it would put a car nowhere)
        const T = v.getFloat32(4, true), RT = v.getFloat32(8, true), MH = v.getFloat32(20, true), MV = v.getFloat32(24, true);
        if (!isFinite(T) || !isFinite(RT) || !isFinite(MH) || !isFinite(MV)) return;
        for (let k = 0, at = HEAD; k < n; k++, at += CAR) if (!isFinite(v.getFloat32(at, true)) || !isFinite(v.getFloat32(at + 4, true))) return;
        const s = blank(n);
        Object.assign(s, { sn, phase: fl & 3, paused: !!(fl & 4), away: !!(fl & 8), t: T, raceTime: RT, ack: v.getUint16(12, true), debt: v.getUint8(14) / 1000, resync: v.getUint8(15),
            limit: v.getUint8(16), boosts: v.getUint8(17) & 15, done: (v.getUint8(17) >> 4) & 3, pit: !!(v.getUint8(17) & 128), boostT: v.getUint8(18) / 20, myH: MH, myV: MV, n });
        for (let k = 0, at = HEAD; k < n; k++, at += CAR) {
            s.x[k] = v.getFloat32(at, true); s.z[k] = v.getFloat32(at + 4, true); s.h[k] = v.getInt16(at + 8, true) / 32767 * Math.PI; s.v[k] = v.getInt16(at + 10, true) / 100;
            s.steer[k] = v.getInt8(at + 12) / 200; s.flags[k] = v.getUint8(at + 13); s.lap[k] = v.getInt8(at + 14); s.idx[k] = v.getUint16(at + 15, true);
        }
        // the host's clock: the block that got here quickest of the last few tells us most truly what time it is there
        if (s.phase === 0 || s.paused) clockOk = false;
        // (and it is moved to gently, so the other cars never twitch when the quickest block changes)
        // (The host's race clock is not a wall clock: a long frame there, as the circuit's pictures are first drawn, say,
        // loses it some time. Twelve blocks in a row that all look very late mean exactly that, and the reckoning starts afresh.)
        else {
            const off = s.t * 1000 - t; if (!clockOk) { offs.length = 0; clockOk = true; estOk = false; slow = 0; }
            slow = estOk && off < est - 35 ? slow + 1 : 0; if (slow >= 12) { offs.length = 0; slow = 0; }
            offs.push(off); if (offs.length > 45) offs.shift();
            const best = Math.max(...offs); est = estOk && Math.abs(best - est) < 60 ? est + (best - est) * 0.08 : best; estOk = true;
        }
        if (stale) { let at = snaps.length; while (at > 0 && newer(snaps[at - 1].sn, sn)) at--; snaps.splice(at, 0, s); if (snaps.length > 16) spare.push(snaps.shift()); return; }
        snaps.push(s); if (snaps.length > 16) spare.push(snaps.shift());
        if (s.phase >= 1 && n > me) agree(s, t);
    };
    // The host's word on this device's own car, set against where this device had it after the same frame.
    function agree(s, t) {
        const car = api.humans[0]; if (!car) return;
        if (lastAck >= 0 && !newer(s.ack, lastAck) && s.resync === lastResync) return;
        const first = lastResync < 0, jump = !first && s.resync !== lastResync; lastAck = s.ack; lastResync = s.resync;
        const i = hist.findIndex(e => e.seq === s.ack); if (i < 0) return;
        // How far behind this device's own car the host's copy of it runs (the time a packet takes to get there, and the
        // frame the host keeps in hand). The other cars are drawn that much AHEAD of the host's clock, and this device's
        // clocks run that much ahead too: so what is on this screen is the race as the host will have it when this
        // driver's steering gets there, and the gaps between the cars are the true ones.
        if (sentAt[s.ack & 255] && clockOk && !s.away) {
            rtts.push(t - sentAt[s.ack & 255]); if (rtts.length > 60) rtts.shift(); stats.rtt = Math.min(...rtts);
            const lag = clamp(s.t - (sentAt[s.ack & 255] + est) / 1000 - s.debt, 0, 0.25); lead = stats.lead = leadOk ? lead + (lag - lead) * 0.05 : lag; leadOk = true;
        }
        // (the host may have driven the car a little past that frame while it waited for the next: s.debt seconds)
        let a = hist[i], b = a, u = 0; const at = a.ts + s.debt;
        for (let k = i; k < hist.length - 1 && hist[k].ts < at; k++) { a = hist[k]; b = hist[k + 1]; u = clamp((at - a.ts) / Math.max(1e-6, b.ts - a.ts), 0, 1); }
        const e = { x: s.x[me] - (a.x + (b.x - a.x) * u), z: s.z[me] - (a.z + (b.z - a.z) * u), h: wrap(s.myH - (a.h + wrap(b.h - a.h) * u)), v: s.myV - (a.v + (b.v - a.v) * u) };
        const far = Math.hypot(e.x, e.z);
        stats.err.push(far); if (stats.err.length > 900) stats.err.shift();
        if (jump || far > SNAP_AT) { move(car, e); pend = null; stats.hard++; api.locate(car, true); }
        else pend = far < 0.02 && Math.abs(e.h) < 0.002 && Math.abs(e.v) < 0.05 ? null : e;
        // what only the host decides: how much DRS is left, a pit stop, the lap, the flag
        const mine = s.flags[me];
        odd.boosts = car.boosts === s.boosts ? 0 : odd.boosts + 1; if (odd.boosts > 15) { car.boosts = s.boosts; odd.boosts = 0; }
        if (car.boostT > 0.3 && s.boostT === 0 && odd.boosts > 6) car.boostT = 0;
        odd.pit = !!car.pit === s.pit ? 0 : odd.pit + 1;
        if (odd.pit > 25) { odd.pit = 0; if (s.pit) { move(car, e); pend = null; api.locate(car, true); api.pitNow(); } else api.pitOff(); }
        odd.lap = car.lap === s.lap[me] ? 0 : odd.lap + 1; if (odd.lap > 30) { car.lap = s.lap[me]; odd.lap = 0; }
        // (how many pit stops this car has made decides whether its tyres are worn: the host's count is the one that stands)
        odd.done = car.pitDone === s.done ? 0 : odd.done + 1; if (odd.done > 20) { api.pitDone(s.done); odd.done = 0; }
        if ((mine & 8) && car.finished == null) api.home();
    }
    // move the car (and this device's memory of where it has been) by a difference
    function move(c, e, k = 1) {
        const dx = e.x * k, dz = e.z * k, dh = e.h * k, dv = e.v * k;
        c.x += dx; c.z += dz; c.heading += dh; c.v += dv;
        for (const p of hist) { p.x += dx; p.z += dz; p.h += dh; p.v += dv; }
    }
    on.message = m => {
        if (m.t === 'slow') { if (!over) stop('too-slow'); return; }   // (the race began without this device: it took too long to build the circuit)
        if (!api) return;
        if (m.t === 'pause') api.hostPaused(!!m.on);
        else if (m.t === 'bump') api.felt(clamp(num(m.c), 0, 40), !!m.n, clamp(num(m.p), -1, 1));
        else if (m.t === 'hit' && Number.isInteger(m.k) && api.field[m.k] && m.e && typeof m.e === 'object') { const e = markOf(m.e); if (e) api.mark(toMine(m.k), e, Number.isInteger(m.by) && api.field[m.by] ? toMine(m.by) : -1); }
        else if (m.t === 'results' && !over && Array.isArray(m.rows)) {
            // (every car once, and nothing else: otherwise it is not the host's results, and is not used)
            const rows = m.rows.filter(r => r && typeof r === 'object' && Number.isInteger(r.k) && api.field[r.k]), seen = new Set(rows.map(r => r.k));
            if (rows.length !== api.field.length || seen.size !== rows.length) return;
            const time = x => typeof x === 'number' && isFinite(x) && x >= 0 ? x : null;
            over = true; api.results(rows.map(r => ({ k: toMine(r.k), total: time(r.total), best: time(r.best), laps: Array.isArray(r.laps) ? r.laps.slice(0, 20).map(time).filter(x => x != null) : [], missed: r.m === 1 })));
        }
        else if (m.t === 'left' && Number.isInteger(m.k) && m.k > 0 && m.k < P && m.k !== me) api.friendLeft(toMine(m.k));   // (another friend has gone: the computer has their car)
        else if (m.t === 'bye') { if (!over) stop('host-left'); }
    };
    on.close = () => { if (!over) stop('host-left'); };
    // this frame's controls (and the two before it, in case a packet is lost), in one very small block
    function sendInput(frame) {
        if (frame) { recent.unshift(frame); if (recent.length > 3) recent.pop(); }
        const n = frame ? recent.length : 0, buf = inBufs[n], v = inViews[n], ap = window.__autopilot;
        v.setUint8(0, 2); v.setUint8(1, (api.help() ? 1 : 0) | (ap ? 2 : 0) | (ap === 'steer' ? 4 : 0)); v.setUint8(2, drs); v.setUint8(3, n);
        for (let i = 0; i < n; i++) { const f = recent[i], at = 4 + i * 6; v.setUint16(at, f.seq, true); v.setUint8(at + 2, f.q); v.setInt8(at + 3, f.st); v.setUint8(at + 4, f.g); v.setUint8(at + 5, f.b); }
        link.sendFast(buf); lastSent = now(); stats.inputs++; stats.inputBytes += buf.byteLength;
    }
    Object.assign(net, {
        ready() { readyAt = now(); link.send({ t: 'ready' }); api.note('<b>Get ready!</b><span>Waiting for the host’s game…</span>'); },
        tick(dt, at) {
            const t = now(), race = api.race; if (!race || closed) return;
            frameAt = at || t;
            if (!over) {
                if (firstAt ? !race.hostPaused && !document.hidden && t - lastSnapAt > GONE_MS : readyAt && t - readyAt > LOAD_MS) { stop('host-left'); return; }
            }
            const s = snaps[snaps.length - 1];
            if (s && !over) {
                if (!begun && s.phase >= 1) { begun = true; api.begin(); race.t = Math.max(0, hostNow() + lead); }
                // this device's clocks are kept to the host's (and a touch ahead of them, by the time a message takes to get
                // there: so the lights go out for both drivers together, and "your" GO reaches the host as its own lights go out)
                if (begun && clockOk && !race.paused) {
                    const ht = hostNow() + lead, e = ht - race.t;
                    if (race.phase === 'lights') race.t = Math.abs(e) > 0.25 ? ht : race.t + e * 0.1;
                    if ((race.phase === 'go' || race.phase === 'done') && s.phase >= 2) { const rt = s.raceTime + (ht - s.t), d = rt - race.raceTime; race.raceTime = Math.abs(d) > 0.25 ? rt : race.raceTime + d * 0.05; }
                }
                if (race.phase === 'go') { const lim = s.limit === 255 ? null : race.raceTime + s.limit; if ((lim == null) !== (race.limit == null) || (lim != null && Math.abs(lim - race.limit) > 1.2)) race.limit = lim; }
            }
            if (t - lastSent > 200) sendInput(null);   // (nothing to drive just now: a word to say this device is still here)
        },
        // This device's own car: driven here and now by what the driver is asking for, rounded to the very numbers
        // that are sent, through a frame of the very length that is sent. The host then works out the same car.
        driveOwn(dt) {
            const s = api.seats[0], car = api.humans[0];
            if (pend) { const k = 1 - Math.exp(-dt / EASE); move(car, pend, k); pend.x *= 1 - k; pend.z *= 1 - k; pend.h *= 1 - k; pend.v *= 1 - k; if (Math.hypot(pend.x, pend.z) < 0.005 && Math.abs(pend.h) < 0.0005 && Math.abs(pend.v) < 0.02) pend = null; }
            const [st, g, b] = api.asked(s), f = { seq: seq = (seq + 1) & 0xffff, q: clamp(Math.round(dt * 4000), 1, 200), st: Math.round(clamp(st, -1, 1) * 127), g: Math.round(clamp(g, 0, 1) * 255), b: Math.round(clamp(b, 0, 1) * 255) };
            api.drive(s, f.q / 4000, api.controls(f.st / 127, f.g / 255, f.b / 255));
            cum += f.q / 4000; const e = hist.length >= 160 ? hist.shift() : {}; e.seq = f.seq; e.ts = cum; e.x = car.x; e.z = car.z; e.h = car.heading; e.v = car.v; hist.push(e);
            sentAt[f.seq & 255] = now(); sendInput(f);
        },
        // The other cars: a tenth of a second behind the newest news, gliding between the two blocks either side of
        // that moment, then moved on along each car's own heading by its own speed to where it is now.
        placeOthers(dt) {
            if (snaps.length < 2 || !clockOk) return;
            const soft = 1 - Math.exp(-dt / 0.1);   // (each car's turning and speeding up are eased from block to block, so a change of mind between two blocks never shows as a twitch)
            const f = api.field, tr = hostNow() - BEHIND; let i = snaps.length - 2;
            while (i > 0 && snaps[i].t > tr) i--;
            const A = snaps[i], B = snaps[i + 1], span = Math.max(1e-3, B.t - A.t), u = clamp((tr - A.t) / span, 0, 1), on2 = clamp(tr - B.t, 0, 0.25) + BEHIND + lead;   // (later than the newest: carried on, for a quarter of a second at most)
            for (let k = 0; k < Math.min(A.n, B.n); k++) {
                if (k === me) continue;
                const r = f[toMine(k)]; if (!r) continue;
                const turn = wrap(B.h[k] - A.h[k]), h0 = A.h[k] + turn * u, v0 = A.v[k] + (B.v[k] - A.v[k]) * u;
                const w = r.netW = (r.netW || 0) + (clamp(turn / span, -2, 2) - (r.netW || 0)) * soft, acc = r.netAcc = (r.netAcc || 0) + (clamp((B.v[k] - A.v[k]) / span, -30, 30) - (r.netAcc || 0)) * soft;
                const go = v0 * on2 + 0.5 * acc * on2 * on2, hm = h0 + w * on2 / 2;
                r.x = A.x[k] + (B.x[k] - A.x[k]) * u + Math.cos(hm) * go; r.z = A.z[k] + (B.z[k] - A.z[k]) * u - Math.sin(hm) * go;
                r.heading = h0 + w * on2; r.v = Math.max(-6, v0 + acc * on2); r.steer = A.steer[k] + (B.steer[k] - A.steer[k]) * u;
                const fl = B.flags[k]; r.brakeLamp = fl & 3; r.boostOn = !!(fl & 4); r.pit = fl & 16 ? true : null;
                r.idx = B.idx[k] % api.N; api.locate(r, false);
                if (B.lap[k] !== r.lap) { const up = B.lap[k] > r.lap; r.lap = B.lap[k]; r.half = false; if (up) api.lapped(r); }
                if ((fl & 8) && r.finished == null) r.finished = api.race.raceTime;
            }
        },
        driveFriend() {}, afterStep() {}, hit() {}, bump() {}, results() {}, paused() {},
        away(on) { if (awayNow === !!on) return; awayNow = !!on; link.send({ t: 'away', on: awayNow }); if (!on) { lastSnapAt = now(); } },
        boost() { drs = (drs + 1) & 255; },
        pitTap(i) { link.send({ t: 'pit', i }); }   // (wheel i is changed: one tap is the whole wheel, since version 3)
    });
    return net;
}
