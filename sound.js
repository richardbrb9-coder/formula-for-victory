// Formula for Victory: the sound desk. One volume knob that every sound in the game goes through, the little menu
// sounds, the crowd's cheer and the championship fanfare. All of it is made in code: nothing is downloaded.
//
//   getAudio()        the sound system (made on the first tap; null while the app is hidden)
//   audioOut()        where every sound must be sent (never straight to the speakers), so the volume and mute work
//   playSound(name, how)   'click', 'go', 'back', 'rev', 'win', 'lose', 'low', 'high' (countdown), 'cheer', 'bigcheer', 'fanfare',
//                     'flip' and 'deal' (the Driver Cards), 'whoosh' and 'drs' (the rush of air; DRS opening), 'trophy' (a trophy won),
//                     the start: 'light' (each red light coming on), 'lightsout'; 'chequer' (the chequered flag);
//                     the pit stop: 'pit', 'jackup', 'gun' (the wheel gun's rattle), 'jackdown', 'pitgo', 'pitdone';
//                     'radio' (the team radio opening: a click, a crackle and two short notes. Never a voice);
//                     bumps: 'thud' and 'scrape'. how: { vol: 0 to 1, how hard; pan: -1 left to 1 right } (both optional)
//   FFVSound.render(seconds, build)   testing: the same sounds made into a recording instead of the speakers
//   stopLongSounds()  cut off a cheer or fanfare that is still playing (leaving a screen, pausing)
//   FFVSound          { on, volume, setOn(bool), setVolume(1|2|3) }: remembered as ffv_raceSound and ffv_volume
//
// When the app is hidden (another app, the screen switched off) the whole sound system is put to sleep, so nothing can
// carry on playing in the background. It wakes again at the next tap, or when a race carries on.
'use strict';
(function () {
    const read = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem('ffv_' + key)); return v ?? fallback; } catch (e) { return fallback; } };
    const write = (key, v) => { try { localStorage.setItem('ffv_' + key, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };
    const LEVELS = { 1: 0.3, 2: 0.65, 3: 1 };            // quiet, medium, loud
    let on = read('raceSound', true) !== false, volume = LEVELS[read('volume', 2)] ? read('volume', 2) : 2;
    let ctx = null, master = null, bus = null, noise = null;
    const level = () => on ? LEVELS[volume] : 0;

    function getAudio() {
        if (document.hidden) return null;
        try {
            if (!ctx) {
                ctx = new (window.AudioContext || window.webkitAudioContext)();
                master = ctx.createGain(); master.gain.value = level();
                // The last thing before the speakers: a limiter. However many sounds pile up (a pack of cars, a bump, a
                // cheer and the radio all at once), the loudest moments are squashed down, so nothing is ever harsh.
                try { limiter(ctx, master); } catch (e) { master.connect(ctx.destination); }
            }
            if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }   // (asleep, or interrupted by a phone call)
            return ctx;
        } catch (e) { return null; }
    }
    // (The browser's compressor turns everything up a little to make up for what it squashes: about 3 dB at these
    // settings. The small gain after it takes that off again, so ordinary sounds are exactly as loud as they were and
    // the very loudest come out about 5 dB under the most the speakers can take.)
    function limiter(c, from) {
        const l = c.createDynamicsCompressor(), trim = c.createGain(); l.threshold.value = -6; l.knee.value = 4; l.ratio.value = 14; l.attack.value = 0.002; l.release.value = 0.18; trim.gain.value = 0.68;
        from.connect(l); l.connect(trim); trim.connect(c.destination);
    }
    const audioOut = () => (getAudio() ? master : null);
    function applyLevel() { if (ctx && master) { try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(level(), ctx.currentTime, 0.03); } catch (e) { master.gain.value = level(); } } }
    // long sounds (cheers, the fanfare) go through their own fader, so they can be cut off at once
    function longBus() { if (!bus) { bus = ctx.createGain(); bus.connect(master); } return bus; }
    function stopLongSounds() {
        if (!ctx || !bus) return;
        const old = bus; bus = null;
        try { old.gain.setTargetAtTime(0, ctx.currentTime, 0.04); } catch (e) { /* gone */ }
        setTimeout(() => { try { old.disconnect(); } catch (e) { /* gone */ } }, 400);
    }
    // When a short sound has finished, unplug it. (A listener that is used once and then taken away by the browser: the
    // old way, node.onended = ..., left one behind for every beep, pop and cheer ever played.)
    function whenEnded(node, ...unplug) { node.addEventListener('ended', () => { for (const n of unplug) { try { n.disconnect(); } catch (e) { /* gone */ } } }, { once: true }); }
    function noiseBuf() {
        if (noise) return noise;
        const len = ctx.sampleRate * 2; noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = noise.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        return noise;
    }
    function tone({ freq, to = freq, dur = .2, type = 'sine', vol = .2, delay = 0, attack = .005, dest = master }) {
        const t = ctx.currentTime + delay, osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type; osc.frequency.setValueAtTime(freq, t); if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
        gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(vol, t + attack); gain.gain.exponentialRampToValueAtTime(.0001, t + dur);
        osc.connect(gain); gain.connect(dest); osc.start(t); osc.stop(t + dur + .03);
        whenEnded(osc, gain);
    }
    // a soft swish of air (a card moving): a short burst of noise, sliding from one tone to another
    function swish(dur, from, to, vol, delay = 0, dest = master, q = 1.2, rise = 0.3) {
        const t = ctx.currentTime + delay, s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = noiseBuf(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * rise); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        s.connect(bp); bp.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5, dur + 0.05);
        whenEnded(s, g);
    }
    // a sound that comes from one side: everything sent to the node this gives goes left or right of the middle
    function side(pan, seconds = 1.5) {
        if (!pan || !ctx.createStereoPanner) return master;
        const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(master);
        if (ctx === live()) setTimeout(() => { try { p.disconnect(); } catch (e) { /* gone */ } }, seconds * 1000 + 300);
        return p;
    }
    // THE TEAM RADIO opening: the click of the button, a crackle of static, and two short notes through a small speaker.
    // There is never a voice: the words are on the screen.
    function radio(v = 1) {
        const bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 1.6; g.gain.value = v * 2.4; bp.connect(g); g.connect(master);   // (the small speaker)
        if (ctx === live()) setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, 900);
        tone({ freq: 2100, to: 1500, dur: .02, type: 'square', vol: .1, dest: bp });
        swish(0.16, 1500, 2300, 0.2, 0.015, bp, 0.6, 0.1);
        tone({ freq: 1245, dur: .06, type: 'triangle', vol: .13, delay: .1, dest: bp }); tone({ freq: 1661, dur: .09, type: 'triangle', vol: .13, delay: .17, dest: bp });
        swish(0.07, 1900, 1600, 0.12, 0.27, bp, 0.6, 0.1); tone({ freq: 1500, to: 1900, dur: .018, type: 'square', vol: .07, delay: .33, dest: bp });
    }
    // THE WHEEL GUN: a rattle of quick hammer blows (each a click and a puff of air), winding up as the nut spins
    function wheelGun() {
        const n = 10;
        for (let i = 0; i < n; i++) {
            const at = i * 0.027;
            tone({ freq: 210 + i * 14, to: 150 + i * 10, dur: .022, type: 'sawtooth', vol: .15, delay: at, attack: .002 });
            swish(0.02, 2600 + i * 120, 3400, 0.2, at, master, 1.5, 0.15);
        }
        tone({ freq: 380, to: 1150, dur: .3, type: 'sawtooth', vol: .04 }); swish(0.12, 3000, 5200, 0.12, 0.27);
    }
    // A BUMP between cars: a soft low thump (how hard: 0 to 1), with a crunch on top when it is a big one
    function thud(v, pan) {
        const d = side(pan), k = Math.max(0.15, Math.min(1, v));
        tone({ freq: 100 + 40 * k, to: 42, dur: .16 + .1 * k, type: 'sine', vol: .08 + .12 * k, attack: .004, dest: d });
        tone({ freq: 380 + 160 * k, to: 170, dur: .07 + .05 * k, type: 'triangle', vol: .12 + .22 * k, attack: .003, dest: d });   // (the knock a small speaker can play)
        swish(0.1 + 0.06 * k, 520, 200, 0.2 + 0.3 * k, 0, d, 0.7, 0.08);
        swish(0.07 + 0.05 * k, 1700, 800, 0.1 + 0.26 * k, 0.008, d, 0.9, 0.1);                                                     // (and the crunch)
    }
    // carbon fibre scraping along another car: a gritty hiss that slides down
    function scrape(v, pan) {
        const d = side(pan), k = Math.max(0.2, Math.min(1, v)), len = 0.22 + 0.25 * k;
        swish(len, 2900, 1500, 0.07 + 0.09 * k, 0, d, 2.6, 0.15); swish(len * 0.8, 5200, 3600, 0.035 + 0.04 * k, 0.02, d, 1.2, 0.2);
        tone({ freq: 260, to: 170, dur: len * 0.7, type: 'sawtooth', vol: .012 + .014 * k, dest: d });
    }
    // a crowd: a roar of filtered noise that swells and dies away, clapping, and a few whoops. size: 1 normal, 1.5 a big one
    function cheer(size = 1, delay = 0, seconds = 4.2) {
        const out = longBus(), t0 = ctx.currentTime + delay, len = seconds * (0.9 + size * 0.2);
        for (const [f, q, v] of [[520, 0.7, 0.16], [1150, 0.8, 0.13], [2500, 1.1, 0.07]]) {
            const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
            s.buffer = noiseBuf(); s.loop = true; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
            // (the roar wobbles, like thousands of voices that aren't quite together)
            const n = 24, curve = new Float32Array(n);
            for (let i = 0; i < n; i++) { const p = i / (n - 1), env = Math.min(1, p / 0.12) * Math.pow(1 - p, 1.3); curve[i] = v * size * env * (0.75 + Math.random() * 0.5); }
            curve[0] = 0; curve[n - 1] = 0;
            g.gain.value = 0; g.gain.setValueCurveAtTime(curve, t0, len);
            bp.frequency.setValueAtTime(f * 0.85, t0); bp.frequency.linearRampToValueAtTime(f * 1.2, t0 + len * 0.3); bp.frequency.linearRampToValueAtTime(f * 0.9, t0 + len);
            s.connect(bp); bp.connect(g); g.connect(out); s.start(t0, Math.random()); s.stop(t0 + len + 0.1);
            whenEnded(s, g);
        }
        // clapping: lots of tiny bursts
        const claps = Math.round(46 * size);
        for (let i = 0; i < claps; i++) {
            const at = t0 + 0.15 + Math.random() * len * 0.8, s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
            s.buffer = noiseBuf(); hp.type = 'bandpass'; hp.frequency.value = 1400 + Math.random() * 1600; hp.Q.value = 1.4;
            g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.05 * (1 - (at - t0) / len * 0.6), at + 0.002); g.gain.setTargetAtTime(0, at + 0.004, 0.012);
            s.connect(hp); hp.connect(g); g.connect(out); s.start(at, Math.random() * 1.8, 0.09);
            whenEnded(s, g);
        }
        // whoops: a few voices sliding up
        for (let i = 0; i < Math.round(4 * size); i++) {
            const f = 520 + Math.random() * 380;
            tone({ freq: f, to: f * (1.35 + Math.random() * 0.3), dur: 0.35 + Math.random() * 0.3, type: 'triangle', vol: 0.018, delay: delay + 0.2 + Math.random() * len * 0.6, attack: 0.08, dest: out });
        }
    }
    // a brass note: two bright waves through a filter that opens as the note starts
    function brass(freq, delay, dur, vol) {
        const out = longBus(), t = ctx.currentTime + delay, lp = ctx.createBiquadFilter(), g = ctx.createGain();
        lp.type = 'lowpass'; lp.Q.value = 1; lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(2600, t + 0.06); lp.frequency.exponentialRampToValueAtTime(1500, t + dur);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol, t + Math.max(0.04, dur - 0.08)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        for (const [type, detune, k] of [['sawtooth', -6, 1], ['sawtooth', 7, 1], ['square', 0, 0.5]]) {
            const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = freq; o.detune.value = detune; og.gain.value = 0.34 * k;
            o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.05);
        }
        lp.connect(g); g.connect(out);
        setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, (delay + dur + 0.5) * 1000);
    }
    // the championship fanfare: a rising call, an answer, and a big held chord, with a drum under the last note
    function fanfare() {
        const C4 = 261.63, E4 = 329.63, G4 = 392, C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, v = 0.11;
        [[G4, 0, .16], [C5, .18, .16], [E5, .36, .16], [G5, .54, .5], [E5, 1.08, .16], [G5, 1.26, .16], [C6, 1.44, 1.5]].forEach(([f, at, d]) => brass(f, at, d, v));
        [[C4, .54, .5], [E4, .54, .5], [C4, 1.44, 1.5], [E4, 1.44, 1.5], [G4, 1.44, 1.5], [C5, 1.44, 1.5]].forEach(([f, at, d]) => brass(f, at, d, v * 0.55));
        for (const at of [.54, 1.44]) tone({ freq: 110, to: 52, dur: .5, type: 'sine', vol: .3, delay: at, dest: longBus() });
        cheer(1.5, 1.5, 5);
    }
    // Sounds are only ever made while the sound system is running. While it is asleep (before the first tap, or just
    // back from another app or a phone call) nothing made would play, and every beep asked for would wait in a pile and
    // then all sound at once. So the newest one waits for the system to wake, and is dropped if that takes too long.
    let waking = null, wanted = null;
    function playSound(name, how) {
        if (!on || !getAudio()) return;
        if (ctx.state === 'running') { make(name, how); return; }
        wanted = { name, how, at: performance.now() };
        if (!waking) {
            try { waking = ctx.resume(); } catch (e) { waking = null; }
            if (waking && waking.then) waking.then(() => { waking = null; const w = wanted; wanted = null; if (w && on && ctx.state === 'running' && performance.now() - w.at < 500) make(w.name, w.how); }, () => { waking = null; });
            else waking = null;
        }
    }
    function make(name, how) {
        const vol = how && how.vol != null ? how.vol : 1, pan = how && how.pan || 0;
        switch (name) {
            case 'click': tone({ freq: 620, to: 930, dur: .06, type: 'triangle', vol: .09 }); break;                              // a menu tap
            case 'go':    tone({ freq: 523, dur: .09, type: 'triangle', vol: .1 }); tone({ freq: 784, dur: .14, type: 'triangle', vol: .1, delay: .07 }); break;   // a big button
            case 'back':  tone({ freq: 700, to: 470, dur: .08, type: 'triangle', vol: .08 }); break;
            case 'rev':   // a quick engine blip
                tone({ freq: 70, to: 210, dur: .35, type: 'sawtooth', vol: .09 });
                tone({ freq: 140, to: 420, dur: .35, type: 'square', vol: .03 });
                tone({ freq: 210, to: 90, dur: .4, type: 'sawtooth', vol: .06, delay: .33 }); break;
            case 'win':  [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: .22, type: 'triangle', vol: .16, delay: i * .08 })); break;
            case 'lose': tone({ freq: 220, to: 90, dur: .35, type: 'sawtooth', vol: .1 }); break;
            case 'low':  tone({ freq: 440, dur: .22, type: 'square', vol: .1, attack: .01 }); tone({ freq: 880, dur: .2, type: 'sine', vol: .05 }); break;       // countdown: 3, 2, 1
            case 'high': tone({ freq: 880, dur: .5, type: 'square', vol: .1, attack: .01 }); tone({ freq: 1760, dur: .45, type: 'sine', vol: .05 }); break;     // ... GO!
            case 'flip':  swish(0.16, 900, 3200, 0.16); tone({ freq: 300, to: 520, dur: .09, type: 'triangle', vol: .06, delay: .1 }); break;   // a card turning over
            case 'deal':  for (let i = 0; i < 3; i++) swish(0.07, 1800, 2600, 0.1, i * 0.09); break;                                           // cards sliding across the table
            // the overtake boost: a rush of air that rises, with a rising note under it
            case 'whoosh': swish(0.7, 500, 4200, 0.2); swish(0.5, 300, 1800, 0.12, 0.05); tone({ freq: 180, to: 760, dur: .55, type: 'sawtooth', vol: .035 }); break;
            // DRS: the flap snaps open (a quick click and clunk), then the rush of air as the car slips through it
            case 'drs': tone({ freq: 1500, to: 900, dur: .05, type: 'square', vol: .06 }); tone({ freq: 140, to: 70, dur: .09, type: 'triangle', vol: .12, delay: .03 });
                swish(0.9, 600, 4600, 0.2, 0.06); swish(0.6, 300, 2000, 0.12, 0.1); tone({ freq: 200, to: 820, dur: .7, type: 'sawtooth', vol: .035, delay: .06 }); break;
            // the pit stop: into the box, up on the jacks (a hiss of air and a clunk), the wheel gun's rattle, down off the
            // jacks with a thump, the green light to go, and a finished stop
            case 'gun':  wheelGun(); break;
            case 'pit':  tone({ freq: 392, dur: .1, type: 'square', vol: .07 }); tone({ freq: 523, dur: .16, type: 'square', vol: .07, delay: .1 }); break;
            case 'jackup': swish(0.22, 4200, 1800, 0.12, 0, master, 0.9, 0.1); tone({ freq: 150, to: 260, dur: .12, type: 'triangle', vol: .09, delay: .03 }); tone({ freq: 120, to: 70, dur: .08, type: 'sine', vol: .16, delay: .16 }); break;
            case 'jackdown': tone({ freq: 105, to: 44, dur: .2, type: 'sine', vol: .22, attack: .004 }); tone({ freq: 430, to: 190, dur: .08, type: 'triangle', vol: .12, attack: .003 }); swish(0.12, 600, 240, 0.26, 0, master, 0.7, 0.08); swish(0.25, 2200, 4600, 0.08, 0.03, master, 0.9, 0.1); break;
            case 'pitgo': tone({ freq: 988, dur: .09, type: 'triangle', vol: .12 }); tone({ freq: 1319, dur: .2, type: 'triangle', vol: .13, delay: .1 }); break;
            // the start: a beep as each of the five red lights comes on, and the lights going out
            case 'light': tone({ freq: 740, dur: .15, type: 'sine', vol: .11, attack: .008 }); tone({ freq: 1480, dur: .12, type: 'triangle', vol: .025, attack: .008 }); break;
            case 'lightsout': tone({ freq: 1109, dur: .5, type: 'sine', vol: .12, attack: .008 }); tone({ freq: 1661, dur: .42, type: 'triangle', vol: .05, attack: .008 }); tone({ freq: 554, dur: .3, type: 'triangle', vol: .05 }); swish(0.5, 700, 3600, 0.09, 0.02); break;
            // the chequered flag: the cloth snapping in the wind, and four bright rising notes
            case 'chequer': for (let i = 0; i < 4; i++) swish(0.11, 900 + (i % 2) * 500, 2200, 0.1, i * 0.12, master, 1, 0.2);
                [[784, 0], [988, .1], [1175, .2], [1568, .3]].forEach(([f, at], i) => tone({ freq: f, dur: i === 3 ? .4 : .11, type: 'triangle', vol: .1, delay: at })); break;
            case 'radio': radio(vol); break;
            case 'thud': thud(vol, pan); break;
            case 'scrape': scrape(vol, pan); break;
            case 'pitdone': [523, 784, 1047].forEach((f, i) => tone({ freq: f, dur: .16, type: 'triangle', vol: .14, delay: i * .07 })); break;
            // a trophy: a short bright fanfare (four quick notes and a held one)
            case 'trophy': [[659, 0, .1], [784, .1, .1], [988, .2, .1], [1319, .3, .45]].forEach(([f, at, d]) => { tone({ freq: f, dur: d, type: 'triangle', vol: .15, delay: at }); tone({ freq: f / 2, dur: d, type: 'square', vol: .04, delay: at }); }); break;
            case 'cheer': cheer(1); break;
            case 'bigcheer': cheer(1.5, 0, 5); break;
            case 'fanfare': fanfare(); break;
        }
    }
    // hidden: every sound stops at once, and stays stopped until the app is back and something asks for sound again
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden || !ctx) return;
        stopLongSounds();
        try { ctx.suspend(); } catch (e) { /* already asleep */ }
    });

    // Testing: make sounds into a recording instead of playing them. build(ctx, out) is called once with a silent,
    // faster-than-life sound system: whatever it plays (playSound, or anything sent to out) ends up in the recording,
    // through the same limiter as the speakers. Gives the recording (an AudioBuffer).
    const live = () => liveCtx || ctx; let liveCtx = null;
    async function render(seconds, build, rate = 44100) {
        const off = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate), keep = [ctx, master, bus, noise, on];
        liveCtx = ctx; ctx = off; master = off.createGain(); master.gain.value = 1; bus = null; noise = null; on = true;
        limiter(off, master);
        try { await build(off, master, (name, how) => make(name, how)); return await off.startRendering(); }
        finally { [ctx, master, bus, noise, on] = keep; liveCtx = null; }
    }

    const FFVSound = {
        render,
        get on() { return on; }, get volume() { return volume; }, get level() { return level(); },
        setOn(v) { on = !!v; write('raceSound', on); applyLevel(); if (!on) stopLongSounds(); document.dispatchEvent(new CustomEvent('ffv-sound')); },
        setVolume(v) { if (!LEVELS[v]) return; volume = v; write('volume', v); applyLevel(); document.dispatchEvent(new CustomEvent('ffv-sound')); },
        state() { return { on, volume, level: level(), ctx: ctx ? ctx.state : 'none', gain: master ? +master.gain.value.toFixed(3) : null, long: !!bus }; }   // (testing)
    };
    Object.assign(window, { getAudio, audioOut, playSound, stopLongSounds, FFVSound });
})();
