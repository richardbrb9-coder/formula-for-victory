// Formula for Victory: everything one driver hears from the car and the track while racing. All of it is made in code
// from tones and noise (plus the engine recordings the race already has, when they have loaded): nothing new to download.
//
//   THE ENGINE   a hybrid-era single-seater: one rich tone built from many harmonics (a "periodic wave": one oscillator
//                does the work of a dozen), layered with the recordings; a turbo whistle that spools up; the electric
//                motor's whine, which follows the car's speed and sings on the brakes as it harvests; crisp cuts on
//                each upshift, a blip and a bark on each downshift, pops and crackles when you lift off.
//   THE TYRES    a squeal that grows with how hard they are sliding or locking; the buzz of the kerbs' ridges at the
//                rate the wheels cross them; grass rumbling and gravel crunching off the road.
//   THE AIR      wind that rises with speed; the breath of the engine's air intake (loud in the cockpit).
//   THE RIVALS   the few nearest cars, each from its own side, quieter and duller with distance, higher in pitch coming
//                towards you and lower going away, and a "whoosh" as one goes by (or you go by it).
//   THE CROWD    a murmur as you pass the grandstands.
//   THE VIEW     in the cockpit the engine and intake are loud and the world outside is muffled; from behind the car it
//                is the other way about. In a tunnel, and between a street circuit's walls, there is an echo.
//
// Each driver has one RaceSound. They all play into one shared race mix (raceBus), which is squeezed gently so a pack of
// cars never drowns your own engine, and then goes to the game's volume knob and limiter (sound.js). With two players
// side by side, each driver's sounds lean towards that driver's half of the screen.
// Nothing here knows about the game's rules, and nothing here can change how a car drives.

const cache = new WeakMap();   // (made once per sound system and kept, so pausing and carrying on doesn't redo the work)
function cached(ctx, key, make) { let c = cache.get(ctx); if (!c) cache.set(ctx, c = {}); return c[key] || (c[key] = make()); }
function noiseBuffer(ctx, seconds = 2) {
    const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
}
// a short, soft "room" echo: smoothed noise fading away (for the buildings in the city)
function echoImpulse(ctx, seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { last = last * 0.82 + (Math.random() * 2 - 1) * 0.18; d[i] = last * 2.5 * Math.pow(1 - i / len, decay) * (i < ctx.sampleRate * 0.012 ? 0 : 1); }
    return b;
}
// The engine's tone: how strong each harmonic is. The oscillator plays at half the rate the cylinders fire (a V6 fires
// three times a turn), so harmonic 2 is the firing note itself, and the odd ones between give the growl underneath.
// An electric car is nearly a pure tone.
const ENGINE_HARMONICS = [0, 0.5, 1, 0.3, 0.62, 0.2, 0.44, 0.12, 0.27, 0.08, 0.17, 0.05, 0.11, 0.03, 0.07, 0, 0.045, 0, 0.03];
const EV_HARMONICS = [0, 1, 0.22, 0.07];
function wave(ctx, list) { const re = new Float32Array(list.length), im = Float32Array.from(list); return ctx.createPeriodicWave(re, im); }
// The race mix every driver's sounds go into: one gentle compressor, kept for as long as the sound system lives.
export function raceBus(ctx, dest) {
    return cached(ctx, 'bus', () => { const c = ctx.createDynamicsCompressor(); c.threshold.value = -18; c.knee.value = 10; c.ratio.value = 3; c.attack.value = 0.004; c.release.value = 0.2; c.connect(dest); return c; });
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class RaceSound {
    // dest: where it all goes (the game's volume knob). ev: an electric car. city: a street circuit (echo off the walls).
    // pan: -1 to 1, which side this driver's sounds lean to (two players side by side). voices: how many rivals can be
    // heard at once. level: how loud this driver's whole mix is.
    constructor(ctx, dest, { ev = false, kind = 'v6h', city = false, pan = 0, voices = 3, level = 1.05 } = {}) {
        this.ctx = ctx; this.ev = ev; this.kind = kind; this.level = level; this.nodes = []; this.sources = [];
        this.offline = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
        this.noise = cached(ctx, 'noise', () => noiseBuffer(ctx));
        const t = ctx.currentTime, N = n => { this.nodes.push(n); return n; };
        const gain = (v, to) => { const g = N(ctx.createGain()); g.gain.value = v; if (to) g.connect(to); return g; };
        const filter = (type, f, q, to) => { const b = N(ctx.createBiquadFilter()); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (to) b.connect(to); return b; };
        const osc = (type, f, to) => { const o = N(ctx.createOscillator()); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.connect(to); o.start(t); this.sources.push(o); return o; };
        const engWave = () => cached(ctx, 'engWave', () => wave(ctx, ENGINE_HARMONICS));
        const bus = raceBus(ctx, dest);
        // this driver's mix: everything -> master (-> left or right) -> the race mix
        this.master = gain(0); this.master.gain.setTargetAtTime(level, t, 0.06);
        if (pan && ctx.createStereoPanner) { const p = N(ctx.createStereoPanner()); p.pan.value = clamp(pan, -1, 1); this.master.connect(p); p.connect(bus); } else this.master.connect(bus);
        this.inside = gain(1, this.master);                                    // the car itself: engine, intake, the electric whine
        this.muffle = filter('lowpass', 20000, 0.5, this.master);              // the world outside: muffled in the cockpit
        this.outside = gain(1, this.muffle);
        // THE ENGINE. Small speakers (tablets, laptops) cannot play its deep notes, so everything above them is lifted.
        const lift = filter('highshelf', 380, null, this.inside); lift.gain.value = 8;
        this.eng = gain(0, lift);
        this.toneG = gain(ev ? 0.05 : 0.1, this.eng); this.toneLP = filter('lowpass', ev ? 3000 : 900, 0.8, this.toneG);
        this.tone = osc(ev ? cached(ctx, 'evWave', () => wave(ctx, EV_HARMONICS)) : engWave(), 80, this.toneLP);
        if (!ev) {
            this.whistleG = gain(0, this.inside); this.whistle = osc('sine', 2100, this.whistleG);                 // the turbo
            this.ersG = gain(0, filter('lowpass', 3200, 0.5, this.inside)); this.ers = osc('triangle', 800, this.ersG);   // the electric motor
        }
        // ONE loop of noise, shared by everything that is made of it
        const ns = N(ctx.createBufferSource()); ns.buffer = this.noise; ns.loop = true; ns.start(t, Math.random()); this.sources.push(ns);
        const fromNoise = (type, f, q, to) => { const g = gain(0, to), fl = filter(type, f, q, g); ns.connect(fl); return { f: fl, g }; };
        this.wind = fromNoise('lowpass', 400, 0.7, this.outside);
        this.ground = fromNoise('bandpass', 650, 0.8, this.outside);          // grass, gravel, and a little of the kerbs
        this.squeal = fromNoise('bandpass', 1700, 7, this.outside);           // the tyres
        this.intake = fromNoise('bandpass', 600, 1.3, this.inside);           // air rushing into the engine
        this.crowd = fromNoise('bandpass', 950, 0.45, this.outside);          // the grandstands
        // kerbs: a buzz at the rate the tyres cross the ridges
        this.kerbG = gain(0, this.outside); this.kerb = osc('sawtooth', 60, filter('lowpass', 420, 0.7, this.kerbG));
        // THE RIVALS: a few engine voices, each placed left or right
        const far = filter('highshelf', 500, null, this.outside); far.gain.value = 5;
        this.voices = [];
        for (let i = 0; i < voices; i++) {
            const pn = ctx.createStereoPanner ? N(ctx.createStereoPanner()) : null, g = gain(0, pn || far); if (pn) pn.connect(far);
            const lp = filter('lowpass', 1400, 0.7, g), og = gain(0.5, lp), o = osc(engWave(), 80, og);
            this.voices.push({ g, pan: pn, lp, o, og, loop: null, key: null });
        }
        // a street circuit: a short echo off the buildings (much stronger in a tunnel)
        if (city && ctx.createConvolver) {
            const conv = N(ctx.createConvolver()); conv.buffer = cached(ctx, 'echo', () => echoImpulse(ctx, 0.7, 2.6)); const wet = gain(0.18, bus);
            this.master.connect(conv); conv.connect(wet); this.echo = { conv, wet };
        }
        this.seen = new WeakMap();   // (each rival: was it in front or behind a moment ago? For the whoosh as it goes by)
        this.lastGear = null; this.lastGas = false; this.cutUntil = 0; this.blipUntil = 0; this.nextCrackle = 0; this.nextPop = 0; this.nextCrunch = 0; this.nextWhoosh = 0; this.nextChirp = 0; this.lastLock = 0; this.lastT = -1; this.crowdK = 1; this.crowdAt = 0;
    }
    // the engine recordings have loaded: your own engine gains its two loops, and each rival's voice becomes a recording
    useRecordings(bufs) {
        if (!bufs || this.ev || this.low || !bufs.v8 || !bufs.high || this.stopped) return;
        const ctx = this.ctx, loop = (buf, to, vol) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(to); s.start(0, Math.random() * buf.duration); this.nodes.push(s, g); this.sources.push(s); return { s, g }; };
        this.low = loop(this.kind === 'v8' || this.kind === 'hybrid' ? bufs.v8 : bufs.v12 || bufs.v8, this.eng, 0);
        this.high = loop(bufs.high, this.eng, 0);
        // (a rival's recording takes over from its made-up tone, which is switched off: one sound each, to keep the work light)
        for (const v of this.voices) { v.loop = loop(bufs.v8, v.lp, 0.6).s; v.og.gain.value = 0; try { v.o.stop(); } catch (e) { /* already stopped */ } v.o = null; }
    }
    // a short burst of filtered noise: a pop, a crackle, a crunch, a bark
    burst(at, { freq = 900, to = 0, q = 1.2, type = 'bandpass', len = 0.03, vol = 0.2, decay = 0.02, rise = 0.003, dest = this.outside, pan = 0 }) {
        if (this.stopped || (!this.offline && this.ctx.state !== 'running')) return;   // (asleep: it would never play, only wait in a pile)
        const ctx = this.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, at); if (to) f.frequency.exponentialRampToValueAtTime(to, at + len + decay * 3); f.Q.value = q;
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + rise); g.gain.setTargetAtTime(0, at + Math.max(rise, len), decay);
        let last = g; if (pan && ctx.createStereoPanner) { last = ctx.createStereoPanner(); last.pan.value = clamp(pan, -1, 1); g.connect(last); }
        s.connect(f); f.connect(g); last.connect(dest); s.start(at, Math.random() * 1.2, len + decay * 6 + rise);
        s.addEventListener('ended', () => { s.disconnect(); g.disconnect(); if (last !== g) last.disconnect(); }, { once: true });   // (once: the browser takes the listener away again, so they never pile up)
    }
    // pops and crackles from the exhaust as the engine lifts off at high revs
    crackle(amount) {
        const t = this.ctx.currentTime, n = Math.round(3 + amount * 7);
        for (let i = 0; i < n; i++) {
            const at = t + 0.03 + Math.random() * (0.35 + amount * 0.5), big = Math.random() < 0.3;
            this.burst(at, { freq: big ? 380 + Math.random() * 200 : 900 + Math.random() * 1400, q: big ? 0.9 : 2, vol: (big ? 0.42 : 0.2) * (0.5 + amount * 0.5), decay: big ? 0.035 : 0.012, dest: this.inside });
        }
    }
    // a car going by: a rush of air from its side that falls in pitch (how: 0 to 1, how fast it went by and how close)
    whoosh(side, how) {
        const t = this.ctx.currentTime;
        this.burst(t, { freq: 2300, to: 520, q: 0.9, len: 0.16, rise: 0.11, decay: 0.11, vol: 0.2 + 0.4 * how, pan: side * 0.85 });
        this.burst(t + 0.02, { type: 'lowpass', freq: 500, to: 180, q: 0.7, len: 0.14, rise: 0.1, decay: 0.12, vol: 0.2 + 0.35 * how, pan: side * 0.6 });
    }
    // is it time to be told the news again? (about thirty times a second is plenty for the ear, and half the work)
    due() { return !this.stopped && (this.offline || this.ctx.currentTime - this.lastT >= 0.028); }
    // s: { v, vmax, gear, rpm (0 to 1), gas (GO is down), gasK (how far, 0 to 1), brake (0 to 1), slip and lock (the tyres:
    //      0 to 1), onKerb, kerbHit (0 to 1, the moment a wheel climbs a kerb), surface ('road', 'grass' or 'gravel'), cockpit, engineOn, soundOn, crowd (0 to 1: how near a
    //      grandstand), tunnel (0 to 1), rivals: [{ key, dist, side (-1 to 1), ahead (metres in front), closing, v, vmax }] }
    update(s) {
        const ctx = this.ctx, t = ctx.currentTime;
        if (!this.due()) return;
        const dt = this.lastT < 0 ? 0.03 : Math.min(0.2, t - this.lastT); this.lastT = t;
        const k = (p, v, tc = 0.06) => { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tc); };   // (each call replaces the last, so they never pile up)
        const v = Math.abs(s.v), sp = Math.min(1, v / s.vmax), loud = s.soundOn ? 1 : 0, eng = s.soundOn && s.engineOn ? 1 : 0, foot = s.gas ? Math.max(0.3, s.gasK ?? 1) : 0, rpm = s.rpm, ck = s.cockpit;
        if (!Number.isFinite(v) || !Number.isFinite(rpm) || !(s.vmax > 0)) return;   // (never a sum that went wrong into the sound system)
        // gear changes: up a gear with your foot down = a crisp cut and a pop; down a gear = a blip of revs and a bark;
        // lifting off from high revs = crackles (not too often: at most one pop a gear change, crackles every 1.5 seconds)
        if (this.lastGear == null) this.lastGear = s.gear;
        if (!this.ev && eng) {
            if (s.gear > this.lastGear && s.gas && t > this.nextPop) { this.nextPop = t + 0.3; this.cutUntil = t + 0.085; this.burst(t + 0.07, { freq: 480, q: 1, vol: 0.26, decay: 0.03, dest: this.inside }); }
            if (s.gear < this.lastGear && v > 8) { this.blipUntil = t + 0.13; this.burst(t + 0.01, { freq: 300 + rpm * 260, q: 1.4, len: 0.05, vol: 0.2, decay: 0.035, dest: this.inside }); }
            if (this.lastGas && !s.gas && v > 20 && rpm > 0.45 && t > this.nextCrackle) {
                this.nextCrackle = t + 1.5;
                this.crackle(Math.min(1, (rpm - 0.45) / 0.5));
                this.burst(t + 0.02, { type: 'highpass', freq: 1800, q: 0.5, len: 0.2, vol: 0.09, decay: 0.1, dest: this.inside });   // the turbo letting go
            }
        }
        this.lastGear = s.gear; this.lastGas = s.gas;
        const cut = t < this.cutUntil ? 0.15 : 1, blip = t < this.blipUntil ? 1.3 : 1, on = eng * (0.5 + 0.5 * foot) * cut * blip;
        // THE VIEW: in the cockpit the car is louder and the world outside is muffled
        k(this.muffle.frequency, ck ? 1500 : 20000, 0.1); k(this.outside.gain, ck ? 0.8 : 1, 0.1); k(this.inside.gain, ck ? 1.18 : 1, 0.1);
        // THE ENGINE
        k(this.eng.gain, on, cut < 1 ? 0.008 : 0.035);
        if (this.ev) k(this.tone.frequency, 200 + sp * 1600, 0.05);
        else {
            // (half the firing rate: 75 Hz ticking over in a low gear, about 200 Hz flat out; each gear starts a touch higher)
            k(this.tone.frequency, (50 + rpm * 148 + (s.gear - 1) * 3) * (blip > 1 ? 1.1 : 1), 0.035);
            k(this.toneLP.frequency, 420 + rpm * (900 + 2300 * foot), 0.05);          // (foot down: the tone opens up and gets its rasp)
            k(this.toneG.gain, this.low ? 0.055 : 0.11, 0.1);
            if (this.low) {
                // a higher-pitched recording for the V10, V12 and V6, and each gear starts a touch higher than the last
                const base = { v8: 0.82, hybrid: 0.86, v10: 1.0, v12: 1.08, v6h: 1.0 }[this.kind] || 0.9, hi = Math.max(0, (rpm - 0.45) / 0.55);
                k(this.low.s.playbackRate, base * (0.72 + rpm * 1.15 + (s.gear - 1) * 0.03) * (blip > 1 ? 1.08 : 1), 0.04); k(this.high.s.playbackRate, 0.55 + rpm * 0.75 + (s.gear - 1) * 0.02, 0.04);
                k(this.low.g.gain, 0.22 - hi * 0.09, 0.08); k(this.high.g.gain, hi * 0.18, 0.08);
            }
            // the turbo spools up with your foot down (it takes a moment), and lets go when you lift
            k(this.whistleG.gain, eng * (s.gas ? 0.004 + rpm * 0.009 : 0), s.gas ? 0.22 : 0.06); k(this.whistle.frequency, 2100 + rpm * 1300, 0.15);   // (kept below 3.5 kHz, and it glides, so it's never piercing)
            // the electric motor: its whine follows the car's speed, and is strongest on the brakes (harvesting)
            const braking = s.brake > 0.1 && sp > 0.15;
            k(this.ersG.gain, eng * (braking ? 0.011 * Math.min(1, s.brake) : s.gas ? 0.003 + 0.005 * sp : 0.002 * sp), 0.09); k(this.ers.frequency, 650 + sp * 1750, 0.1);
        }
        k(this.intake.g.gain, eng * foot * (0.35 + 0.65 * rpm) * (ck ? 0.05 : 0.011) * (this.ev ? 0 : 1), 0.06); k(this.intake.f.frequency, 430 + rpm * 950, 0.06);
        // THE AIR: wind rises with speed (quieter inside the car)
        k(this.wind.g.gain, loud * sp * sp * (ck ? 0.035 : 0.075)); k(this.wind.f.frequency, 250 + sp * 1400, 0.2);   // (soft: a rush, never a hiss)
        // THE TYRES AND THE GROUND
        const gravel = s.surface === 'gravel', offRoad = gravel || s.surface === 'grass', roll = Math.min(1, v / 25);
        k(this.kerbG.gain, loud * (s.onKerb && v > 5 ? 0.05 : 0), 0.02); k(this.kerb.frequency, clamp(v / 0.375, 20, 400), 0.03);
        k(this.ground.g.gain, loud * ((offRoad ? (gravel ? 0.12 : 0.09) : 0) + (s.onKerb ? 0.04 : 0)) * roll, 0.05); k(this.ground.f.frequency, gravel ? 1350 : 650, 0.08);
        // (a wheel has just climbed a kerb: a soft low thump under the buzz. kerbHit: 0 to 1, how fast the car met it)
        if (s.kerbHit > 0 && loud && t > (this.nextThump || 0)) { this.nextThump = t + 0.12; this.burst(t, { type: 'lowpass', freq: 170, to: 70, q: 0.9, len: 0.03, rise: 0.004, decay: 0.035, vol: 0.16 + 0.22 * Math.min(1, s.kerbHit), dest: ck ? this.inside : this.outside }); }
        if (gravel && loud && v > 6 && t > this.nextCrunch) {   // gravel: stones crunching and pinging under the car
            this.nextCrunch = t + 0.05 + Math.random() * 0.08;
            this.burst(t + Math.random() * 0.03, { freq: 1100 + Math.random() * 2400, q: 2.2, vol: (0.07 + Math.random() * 0.09) * roll, decay: 0.012 });
        }
        // (slip: asking the tyres for more than they have in a corner. lock: braking hard at speed. Both only sounds.)
        const slip = clamp(s.slip || 0, 0, 1), lock = clamp(s.lock || 0, 0, 1), amt = v > 8 && !offRoad ? Math.max(slip, lock) : 0;
        k(this.squeal.g.gain, loud * Math.pow(amt, 1.4) * 0.4, 0.05); k(this.squeal.f.frequency, (lock > slip ? 1250 : 1600 + sp * 500) * (0.97 + Math.random() * 0.06), 0.07);
        if (lock > 0.5 && this.lastLock <= 0.5 && loud && v > 25 && !offRoad && t > this.nextChirp) { this.nextChirp = t + 1.2; this.burst(t, { freq: 1300, to: 950, q: 6, len: 0.07, rise: 0.01, decay: 0.05, vol: 0.12 }); }   // (the first bite of the brakes: a chirp)
        this.lastLock = lock;
        // THE CROWD: a murmur near the grandstands, wobbling like thousands of voices
        if (t > this.crowdAt) { this.crowdAt = t + 0.35; this.crowdK = 0.75 + Math.random() * 0.5; }
        k(this.crowd.g.gain, loud * clamp(s.crowd || 0, 0, 1) * 0.085 * this.crowdK, 0.3);
        if (this.echo) k(this.echo.wet.gain, 0.16 + 0.42 * (s.tunnel || 0), 0.2);   // the echo is much stronger in the tunnel
        // THE RIVALS: the nearest few. Each car keeps its own voice while it is near (so no voice jumps from car to car).
        const near = (s.rivals || []).filter(r => r.dist < 80).sort((a, b) => a.dist - b.dist).slice(0, this.voices.length);
        for (const vo of this.voices) if (vo.key && !near.some(r => r.key === vo.key)) vo.key = null;
        for (const r of near) if (!this.voices.some(vo => vo.key === r.key)) { const free = this.voices.find(vo => !vo.key); if (free) free.key = r.key; }
        this.voices.forEach(vo => {
            const r = vo.key && near.find(c => c.key === vo.key), rank = r ? near.indexOf(r) : 0;
            if (!r || !eng) { k(vo.g.gain, 0, 0.12); return; }
            const doppler = clamp(343 / Math.max(200, 343 - r.closing * 2.2), 0.72, 1.4), inGear = (r.v / r.vmax * 6) % 1, revs = 0.18 + 0.78 * inGear + r.v / r.vmax * 0.12;
            k(vo.g.gain, 0.4 / (1 + r.dist / 8) / (1 + rank * 0.4) * (ck ? 0.6 : 1), 0.08);   // (the nearest loudest; a pack never drowns your own engine)
            if (vo.pan) k(vo.pan.pan, clamp(r.side, -0.9, 0.9), 0.08);
            if (vo.o) k(vo.o.frequency, (50 + revs * 148) * doppler, 0.05);
            if (vo.loop) k(vo.loop.playbackRate, Math.max(0.4, (0.66 + revs * 1.05) * doppler), 0.05);
            k(vo.lp.frequency, 800 + 2000 / (1 + r.dist / 15), 0.1);                              // (duller from far away)
        });
        // a car going by, close: whoosh. (Either way round: it passing you, or you passing it.)
        for (const r of s.rivals || []) {
            const was = this.seen.get(r.key); this.seen.set(r.key, r.ahead);
            if (was == null || !loud || (was > 0) === (r.ahead > 0) || r.dist > 9 || t < this.nextWhoosh) continue;
            const rel = Math.abs(r.ahead - was) / Math.max(0.02, dt); if (rel < 2.5 || rel > 120) continue;   // (nose to nose at the same speed is not a pass; a car put somewhere else is not either)
            this.nextWhoosh = t + 0.3; this.whoosh(r.side, clamp(rel / 22, 0.15, 1) / (1 + r.dist / 12));
        }
    }
    // the end of the race, a pause, the sound switched off: fade away, then take every part of it apart
    stop() {
        if (this.stopped) return; this.stopped = true;
        const ctx = this.ctx, t = ctx.currentTime;
        try { this.master.gain.cancelScheduledValues(t); this.master.gain.setTargetAtTime(0, t, 0.05); if (this.echo) this.echo.wet.gain.setTargetAtTime(0, t, 0.1); } catch (e) { /* gone */ }
        const tidy = () => {
            for (const n of this.sources) { try { n.stop(); } catch (e) { /* already stopped */ } }
            for (const n of this.nodes) { try { n.disconnect(); } catch (e) { /* gone */ } }
            this.nodes.length = this.sources.length = 0; this.voices.length = 0; this.low = this.high = null;
        };
        if (this.offline) tidy(); else setTimeout(tidy, 450);
    }
}
