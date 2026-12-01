// Formula for Victory: game controllers, and getting round the menus without touch or a mouse (a TV).
// - Controllers: any pad the browser describes with the "standard" layout (the Gamepad API). Written against a
//   DualSense-style standard mapping: 0 cross, 1 circle, 2 square, 3 triangle, 4/5 the shoulder buttons, 6/7 the
//   triggers (which say how far they are pressed), 9 options, 12 to 15 the D-pad, axes 0 and 1 the left stick.
//   The first pad to be used is controller 1 and the next is controller 2; a pad that is unplugged frees its number.
// - Inside the TV app the controllers come from the app itself, not from the browser (see THE TV APP'S OWN CONTROLLERS).
// - Menus: the D-pad or left stick (or the arrow keys, or a TV remote's arrows) moves a big yellow ring from button to
//   button, to whichever is nearest in that direction; cross (or Enter) presses it; circle (or Escape) goes back.
// - The racing itself is in race.js: it reads the sticks and triggers from here every frame (FFVPad.read) and is told
//   about button presses first (FFVPad.onRace). Anything it does not want is used for the menus.
// Nothing here is loaded from anywhere else, and no maker's name or logo is shown: the buttons are drawn as plain shapes.
(function () {
    'use strict';
    const root = document.documentElement;
    const store = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem('ffv_' + key)); return v ?? fallback; } catch (e) { return fallback; } };
    const storeSet = (key, v) => { try { localStorage.setItem('ffv_' + key, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };
    const say = (msg, ms) => { if (typeof toast === 'function') toast(msg, ms); };   // (toast: the little message at the bottom, in app.js)

    // =====================================================================
    //  THE CONTROLLERS
    // =====================================================================
    const DEAD = 0.12, TRIGGER_DEAD = 0.06;     // how far a stick or a trigger must move before it counts
    const BUTTONS = { 0: 'ok', 1: 'back', 2: 'square', 3: 'camera', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
    const REPEAT_FIRST = 380, REPEAT_NEXT = 130;  // holding a direction: the wait before it repeats, and between repeats (ms)
    const slots = [null, null];                  // which of the browser's pads is controller 1 and controller 2 (its index)
    const was = [{}, {}];                        // each controller's buttons and directions a moment ago, and when a held direction next repeats
    let api = null, looping = false, lastPoll = 0, rumbleOn = store('rumble', true) !== false;
    // THE TV APP'S OWN CONTROLLERS. Inside the TV app (an Android WebView) the browser's own reading of some pads is
    // scrambled: a PlayStation-style pad arrived with circle where cross should be and no triggers at all. So the app
    // reads the controllers itself and hands them over already in the standard order:
    //   window.__nativePadBridge = true              "I am doing the controllers" (set by the app, as early as it can)
    //   __nativePads.set(i, name, buttons, axes)     pad i (0 for the first, 1 for the second) as it is now: 17 numbers
    //                                                from 0 to 1 in the standard order, and the 4 stick numbers
    //   __nativePads.drop(i)                         pad i has gone
    // Each one is kept in the same shape as a browser's pad, so nothing else here can tell the difference. While the
    // flag is set the browser's own pads are not looked at AT ALL. An ordinary browser never sets it, and carries on
    // exactly as before. (__nativePadQ: pads the app sent before this file had loaded.) The app also adds
    // "FFVPadBridge/" to the browser's name, so the flag is there from the very start, before the app has said anything.
    // A press that the app says began and ended before the game last looked (a very quick tap, or a busy moment) is
    // kept down until the game has seen it once (unseen / late), so that no press is lost.
    if (/\bFFVPadBridge\//.test(navigator.userAgent || '')) window.__nativePadBridge = true;
    const nat = [];
    let fromApp = false;
    function natSet(i, name, b, a) {
        i = +i; if (!(i >= 0 && i < 4)) return;
        let g = nat[i];
        if (!g) g = nat[i] = { index: i, id: '', connected: true, mapping: 'standard', native: true, timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0, unseen: false, late: false })) };
        if (name) g.id = String(name);
        for (let j = 0; j < 17; j++) {
            const v = Math.max(0, Math.min(1, +(b && b[j]) || 0)), x = g.buttons[j], on = v > 0.5;
            if (on) { if (!x.pressed) x.unseen = true; x.late = false; }
            else if (x.unseen) { x.late = true; continue; }        // (let go before the game saw it: stays down until it has)
            x.value = v; x.pressed = x.touched = on;
        }
        for (let j = 0; j < 4; j++) g.axes[j] = Math.max(-1, Math.min(1, +(a && a[j]) || 0));
        g.timestamp = performance.now();
        window.__nativePadBridge = true;
        pads(); adopt(g);
        if (!slots.includes(i)) seenAll(g);                       // (not a player's controller: nothing waits to be seen)
    }
    // the game has looked at this pad of the app's: its presses have been seen, and any that ended meanwhile end now
    function seenAll(g) { for (const x of g.buttons) { x.unseen = false; if (x.late) { x.late = false; x.value = 0; x.pressed = x.touched = false; } } }
    function natDrop(i) { i = +i; if (!nat[i]) return; delete nat[i]; if (fromApp) drop(i); }
    window.__nativePads = { set: natSet, drop: natDrop, list: nat };
    const pads = () => {
        const app = !!window.__nativePadBridge;
        if (app !== fromApp) {                                  // (the app has just said so: any pad taken from the browser a moment ago is let go, quietly)
            fromApp = app;
            for (let k = 0; k < 2; k++) if (slots[k] != null) { slots[k] = null; was[k] = {}; if (api && api.onLost) { try { api.onLost(k); } catch (e) { console.error(e); } } document.dispatchEvent(new CustomEvent('ffv-pad', { detail: { controller: k, connected: false } })); }
        }
        if (app) return nat;
        try { return navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return []; }
    };
    const padOf = k => { const i = slots[k]; if (i == null) return null; const g = pads()[i]; return g && g.connected ? g : null; };
    // a stick: nothing inside the dead zone, then gently at first (so a small push is a small turn) up to full
    const curve = (v, dead = DEAD) => { const a = Math.abs(v); if (a <= dead) return 0; const u = Math.min(1, (a - dead) / (1 - dead)); return Math.sign(v) * (0.55 * u + 0.45 * u * u * u); };
    const pressed = (g, i) => { const b = g.buttons[i]; return !!b && (b.pressed || b.value > 0.5); };
    const amount = (g, i) => { const b = g.buttons[i]; if (!b) return 0; const v = b.value || (b.pressed ? 1 : 0); return v <= TRIGGER_DEAD ? 0 : Math.min(1, (v - TRIGGER_DEAD) / (1 - TRIGGER_DEAD)); };

    function adopt(g) {
        if (!g || !g.connected || g.mapping !== 'standard' || !!g.native !== !!window.__nativePadBridge || slots.includes(g.index)) return;   // (inside the TV app: only the app's own pads)
        const k = slots[0] == null ? 0 : slots[1] == null ? 1 : -1; if (k < 0) return;
        slots[k] = g.index; was[k] = {};
        say(`🎮 Controller ${k + 1} connected`, 2600);
        document.dispatchEvent(new CustomEvent('ffv-pad', { detail: { controller: k, connected: true } }));
        if (!looping) { looping = true; requestAnimationFrame(loop); }
    }
    function drop(index) {
        const k = slots.indexOf(index); if (k < 0) return;
        slots[k] = null; was[k] = {};
        say(`🎮 Controller ${k + 1} disconnected`, 3200);
        if (api.onLost) { try { api.onLost(k); } catch (e) { console.error(e); } }
        document.dispatchEvent(new CustomEvent('ffv-pad', { detail: { controller: k, connected: false } }));
    }
    window.addEventListener('gamepadconnected', e => adopt(e.gamepad));
    window.addEventListener('gamepaddisconnected', e => { if (e.gamepad) drop(e.gamepad.index); });
    // (a browser that never says "connected", which some WebViews don't: a look once a second, while nothing else is looking)
    setInterval(() => { if (looping || document.hidden) return; for (const g of pads()) if (g && g.connected && g.mapping === 'standard' && !slots.includes(g.index)) adopt(g); }, 1000);

    // what a controller's driving controls say right now (race.js asks every frame): steer is 1 for fully left,
    // gas and brake say how far the trigger is pressed (a shoulder button is all or nothing)
    function read(k) {
        const g = padOf(k); if (!g) return null;
        const x = curve(g.axes[0] || 0), dpad = (pressed(g, 14) ? 1 : 0) - (pressed(g, 15) ? 1 : 0);
        return { steer: Math.max(-1, Math.min(1, dpad - x)), gas: Math.max(amount(g, 7), pressed(g, 5) ? 1 : 0), brake: Math.max(amount(g, 6), pressed(g, 4) ? 1 : 0) };
    }
    // a short, gentle shake (a wall, a kerb): only if the pad can, and only if it is switched on in Settings
    const shook = [0, 0];
    function rumble(k, strong, weak, ms) {
        if (!rumbleOn) return; const g = padOf(k), now = performance.now(); if (!g || now < shook[k]) return;
        const act = g.vibrationActuator; if (!act || typeof act.playEffect !== 'function') return;
        shook[k] = now + ms * 0.8;
        try { const p = act.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* this pad can't */ }
    }

    // one press of a button or a direction, from controller k: the race is asked first, then the menus
    function press(k, name) {
        used(true);
        if (api.onRace && document.body.classList.contains('racing')) { let took = false; try { took = api.onRace(k, name); } catch (e) { console.error(e); } if (took) return; }
        if (name === 'up' || name === 'down' || name === 'left' || name === 'right') move(name, 'pad');
        else if (name === 'ok') activate('pad');
        else if (name === 'back') back();
    }
    function poll() {
        const now = performance.now(); if (now - lastPoll < 3) return; lastPoll = now;
        const list = pads();
        for (const g of list) if (g && g.connected && g.mapping === 'standard' && !slots.includes(g.index)) adopt(g);   // (a browser that never said "connected")
        for (let k = 0; k < 2; k++) {
            if (slots[k] == null) continue;
            const g = list[slots[k]]; if (!g || !g.connected) { drop(slots[k]); continue; }
            const W = was[k];
            for (const i in BUTTONS) { const on = pressed(g, +i), name = BUTTONS[i]; if (on && !W[name]) press(k, name); W[name] = on; }
            if (g.native) seenAll(g);
            // the left stick is a second D-pad for the menus (the D-pad's own presses are above); a held direction repeats
            const ax = g.axes[0] || 0, ay = g.axes[1] || 0, lim = W.stick ? 0.35 : 0.6;
            const stick = Math.abs(ax) > Math.abs(ay) ? (ax > lim ? 'right' : ax < -lim ? 'left' : '') : (ay > lim ? 'down' : ay < -lim ? 'up' : '');
            if (stick && stick !== W.stick) press(k, stick);
            W.stick = stick;
            const held = stick || ['up', 'down', 'left', 'right'].find(d => W[d]) || '';
            if (held !== W.held) { W.held = held; W.next = now + REPEAT_FIRST; }
            else if (held && now >= W.next) { W.next = now + REPEAT_NEXT; press(k, held); }
            // the right stick scrolls a long page (How to play, the credits)
            const ry = g.axes[3] || 0; if (Math.abs(ry) > 0.3 && !document.body.classList.contains('racing')) window.scrollBy(0, ry * 18);
        }
    }
    function loop() {
        if (slots[0] == null && slots[1] == null && !nav.el && !root.classList.contains('pad-on')) { looping = false; return; }
        requestAnimationFrame(loop);
        poll(); ring();
    }

    // =====================================================================
    //  IS A CONTROLLER BEING USED? IS THIS A TV?
    //  'pad-on' (on <html>): a controller was the last thing used, so the touch buttons step aside and the button
    //  hints show. A finger on the screen takes it off again and brings the touch buttons back.
    //  'tv' (on <html>): a big screen on its side with no touch: bigger words, and nothing within 5% of the edges
    //  (a TV can cut the edges of the picture off). Settings can force it on or off (ffv_tv: 'auto', 'on', 'off').
    // =====================================================================
    function used(on) {
        if (root.classList.contains('pad-on') === on) return;
        root.classList.toggle('pad-on', on); tvCheck();
        document.dispatchEvent(new CustomEvent('ffv-pad', { detail: { inUse: on } }));
    }
    const noPointer = window.matchMedia ? matchMedia('(hover: none) and (pointer: none)') : null;
    function tvCheck() {
        // (touch: how many fingers the screen can feel. An Android TV box says none, though its browser still knows about touch events.)
        const want = store('tv', 'auto'), touch = navigator.maxTouchPoints != null ? navigator.maxTouchPoints > 0 : 'ontouchstart' in window, wide = innerWidth >= 900 && innerWidth > innerHeight * 1.2;
        const ua = navigator.userAgent, tvBox = /\b(Android TV|GoogleTV|BRAVIA|AFT[A-Z])/i.test(ua) || (/\bSHIELD\b/.test(ua) && !/Tablet/i.test(ua));   // (the device says it is a TV; not the old SHIELD tablet)
        // (Auto: only a device that is a TV, or a big screen with no touch and no mouse at all. Not a laptop that has a
        // controller plugged in: its screen is close by, and a laptop's mouse means it isn't a TV. A TV box is always on
        // its side, and some report a picture a little under 900 wide, so for one that says it is a TV the size doesn't matter.)
        const tv = /[?&]tv\b/.test(location.search) || want === 'on' || (want !== 'off' && (tvBox || (wide && !touch && noPointer && noPointer.matches)));
        if (root.classList.contains('tv') !== tv) { root.classList.toggle('tv', tv); window.dispatchEvent(new Event('resize')); }
    }
    window.addEventListener('resize', tvCheck); if (noPointer && noPointer.addEventListener) noPointer.addEventListener('change', tvCheck);
    // THE TV APP'S HELPING TAP. Browsers only start sound after a tap, a click or a key, and a controller's buttons may
    // not count. So the TV app (an Android WebView wrapped round this game) sends ONE unseen tap at the very top left
    // corner, (2, 2), on the first controller button, and sets window.__nativeTap = true just before. That tap wakes
    // the sound and must do nothing else: it is stopped here, before any button, the ring or the touch buttons hear of it.
    const helpingTap = e => {
        if (!window.__nativeTap) return;
        const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
        if (!(t.clientX <= 8 && t.clientY <= 8)) return;
        if (window.getAudio) { try { window.getAudio(); } catch (err) { /* no sound on this device */ } }
        e.stopImmediatePropagation(); if (e.type === 'click' || e.type === 'mousedown' || e.type === 'mouseup') e.preventDefault();
        clearTimeout(helpingTap.t); helpingTap.t = setTimeout(() => { window.__nativeTap = false; }, e.type === 'click' ? 0 : 700);   // (the whole tap: down, up and the click that follows)
    };
    for (const type of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click']) window.addEventListener(type, helpingTap, true);
    document.addEventListener('pointerdown', e => {
        focusOn(null);                                          // (a finger or the mouse has taken over: the ring goes)
        if (e.pointerType === 'touch') used(false);
    }, true);

    // =====================================================================
    //  MOVING ROUND THE MENUS
    // =====================================================================
    const nav = { el: null, key: '', at: null, where: '', moved: 0, dir: '', pressed: 0, auto: 0, looked: 0 };   // (auto: the ring was put on a screen's first button for you, and when)
    const typing = el => !!(el && el.matches && el.matches('input:not([type=color]):not([type=file]):not([type=checkbox]), textarea, [contenteditable="true"]'));
    const seen = el => { if (el.disabled || el.hidden || el.getAttribute('aria-hidden') === 'true') return false; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; const st = getComputedStyle(el); return st.visibility !== 'hidden' && st.pointerEvents !== 'none' && +st.opacity > 0.05; };
    // where the ring may go just now: a pop-up if one is open; in a race the panel that is up (paused, results, a
    // replay's bar); otherwise the screen being shown, and the bar along the top
    function roots() {
        const modal = document.querySelector('.modal.open'); if (modal) return [modal];
        if (document.body.classList.contains('racing')) {
            const stage = document.getElementById('race-stage'); if (!stage) return [];
            for (const sel of ['#race-pause-panel', '#race-result', '#race-replay']) { const p = stage.querySelector(sel); if (p && !p.hidden) return [p]; }
            return [];
        }
        return [document.querySelector('.screen.active'), document.querySelector('.topbar')].filter(Boolean);
    }
    function targets() {
        const out = [];
        for (const r of roots()) for (const el of r.querySelectorAll('button, input:not([type=hidden]):not([type=file]), select, textarea, [tabindex]:not([tabindex="-1"])')) if (seen(el)) out.push(el);
        return out;
    }
    // something to know a button by, so that when a screen is drawn again the ring can find "the same" button
    const keyOf = el => el.tagName + '|' + (el.id || '') + '|' + [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + '=' + a.value).join(',') + '|' + (el.getAttribute('aria-label') || '');
    function focusOn(el, scroll = true) {
        if (nav.el && nav.el !== el) nav.el.classList.remove('pad-focus');
        nav.el = el;
        if (!el) { ring(); return; }
        nav.key = keyOf(el); el.classList.add('pad-focus');
        if (typing(document.activeElement) && document.activeElement !== el) document.activeElement.blur();
        if (!typing(el)) { try { el.focus({ preventScroll: true }); } catch (e) { /* not focusable */ } }
        if (scroll && !document.body.classList.contains('racing')) {
            // (kept clear of the bar along the top, and of the bottom edge; on the first row the page goes right to its top)
            const r = el.getBoundingClientRect(), bar = document.querySelector('.topbar'), top = (bar ? bar.getBoundingClientRect().bottom : 0) + 28, bottom = innerHeight - Math.max(40, innerHeight * 0.11);   // (the hints sit in the bottom corner)
            if (r.top < top) { const to = window.scrollY + r.top - top; window.scrollTo({ top: to < 220 ? 0 : to, behavior: 'smooth' }); }
            else if (r.bottom > bottom) window.scrollBy({ top: Math.min(r.bottom - bottom + 10, r.top - top), behavior: 'smooth' });
        }
        if (!looping) { looping = true; requestAnimationFrame(loop); }
        ring();
    }
    // the first button to ring on a screen: its big button if it has one, else the first that is not "back" or in the
    // top bar. Only buttons already in view count at first, so opening a long page (How to play) does not jump to its end.
    function first(list = targets()) {
        const pick = l => l.find(el => el.matches('.big-btn')) || l.find(el => el.matches('.menu-card, .circuit-card, .pick-card .big-btn')) || l.find(el => el.matches('.opt, .act-btn') && !el.closest('.topbar')) || l.find(el => !el.closest('.topbar') && !el.matches('.back-btn, .link-btn')) || l.find(el => !el.closest('.topbar'));
        const racing = document.body.classList.contains('racing');
        return pick(racing ? list : list.filter(el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.bottom < innerHeight - 30; })) || pick(list) || list[0] || null;
    }
    // is the ring still on a real button? If its screen was drawn again, find the same button (or the nearest one)
    function settle() {
        const list = targets(), where = roots().map(r => r.id || r.className).join('+');
        if (where !== nav.where) {
            nav.where = where;
            if (nav.el || root.classList.contains('pad-on')) { nav.at = null; focusOn(list.length ? first(list) : null); nav.auto = performance.now(); nav.looked = 0; }
            // (a panel that has only just come up in a race, the results say, can't be pressed for a moment: the thumb
            // that was on the boost button a second ago must not choose "Race again" by accident)
            if (document.body.classList.contains('racing') && list.length) nav.pressed = performance.now() + 500;
            return list;
        }
        if (nav.el && nav.el.isConnected && list.includes(nav.el)) return list;
        if (!nav.el) return list;
        let el = list.find(c => keyOf(c) === nav.key) || null;
        // (a yes-or-no question has just come up, "Start again?" say: the ring goes to its big, safe answer)
        if (!el) el = list.find(c => c.matches('.big-btn') && c.closest('[role="alertdialog"]')) || null;
        if (!el && nav.at) { let best = Infinity; for (const c of list) { const r = c.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - nav.at[0], r.top + r.height / 2 - nav.at[1]); if (d < best) { best = d; el = c; } } }
        focusOn(el || first(list), false);
        return list;
    }
    // Move to the nearest button in a direction. Buttons straight ahead win over ones off to the side; if there is
    // none that way, a long page is scrolled instead. (from: 'pad' or 'key'; some TVs send both for one press, so a
    // second move the same way within a moment is ignored.)
    function move(dir, from) {
        const now = performance.now();
        if (nav.dir === dir && nav.from !== from && now - nav.moved < 90) return true;
        const fresh = nav.auto && now - nav.auto < 80;         // (the ring was put up by this very press)
        nav.dir = dir; nav.from = from; nav.moved = now; nav.auto = 0;
        const before = nav.el, list = settle(); if (!list.length) return false;
        if (!nav.el) { focusOn(first(list)); return true; }
        if (fresh || nav.el !== before) return true;                     // (the ring has only just appeared, or its screen changed: this press shows it, the next moves it)
        const a = nav.el.getBoundingClientRect(), horiz = dir === 'left' || dir === 'right', sign = dir === 'left' || dir === 'up' ? -1 : 1;
        let best = null, bestScore = Infinity;
        for (const el of list) {
            if (el === nav.el) continue;
            const b = el.getBoundingClientRect();
            const a0 = horiz ? a.left : a.top, a1 = horiz ? a.right : a.bottom, b0 = horiz ? b.left : b.top, b1 = horiz ? b.right : b.bottom;
            const ahead = sign > 0 ? b0 - a1 : a0 - b1;                                 // the gap between them, in the direction asked for
            if ((sign > 0 ? (b0 + b1) / 2 <= (a0 + a1) / 2 + 2 : (b0 + b1) / 2 >= (a0 + a1) / 2 - 2) || ahead < -Math.min(a1 - a0, b1 - b0) * 0.6) continue;
            const p0 = horiz ? a.top : a.left, p1 = horiz ? a.bottom : a.right, q0 = horiz ? b.top : b.left, q1 = horiz ? b.bottom : b.right;
            const aside = Math.max(0, q0 - p1, p0 - q1), mid = Math.abs((q0 + q1) / 2 - (p0 + p1) / 2);   // how far off to the side
            const score = Math.max(0, ahead) + aside * 3 + mid * 0.25 + (aside > 0 ? 40 : 0);
            if (score < bestScore) { bestScore = score; best = el; }
        }
        if (best) { focusOn(best); return true; }
        if (!horiz && !document.body.classList.contains('racing')) { window.scrollBy({ top: sign * innerHeight * 0.4, behavior: 'smooth' }); return true; }
        return false;
    }
    // press the button the ring is on (a drop-down list steps to its next choice; a box for words gets the keyboard)
    function activate(from) {
        const now = performance.now(); if (now - nav.pressed < 140) return; nav.pressed = now; nav.auto = 0;
        settle(); const el = nav.el; if (!el) { const f = first(); if (f) focusOn(f); return; }
        const r = el.getBoundingClientRect(); nav.at = [r.left + r.width / 2, r.top + r.height / 2];
        if (el.tagName === 'SELECT') { el.selectedIndex = (el.selectedIndex + 1) % el.options.length; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (typing(el)) el.focus();
        else if (el.matches('input[type=color]')) { try { el.showPicker(); } catch (e) { el.click(); } }
        else el.click();
        requestAnimationFrame(settle);
    }
    // back: out of a pop-up, or the screen's own Back button (during a race, race.js decides: see onRace)
    function back() {
        if (document.querySelector('.modal.open')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); return true; }
        if (document.body.classList.contains('racing')) return false;
        const b = document.querySelector('.screen.active .back-btn'); if (b && seen(b)) { b.click(); return true; }
        return false;
    }
    // The ring itself: one box drawn over the page, moved to wherever the chosen button is (many of this game's
    // buttons have cut-off corners, which would clip an ordinary outline away)
    let ringEl = null, ringAt = '';
    function ring() {
        let el = nav.el;
        if ((el || root.classList.contains('pad-on')) && (roots().map(r => r.id || r.className).join('+') !== nav.where || (el && (!el.isConnected || !seen(el))))) { settle(); el = nav.el; }
        // (a screen that fills in a moment after it opens, the circuits say: until the ring has been moved, it goes
        // to the screen's main button as soon as that button is there)
        if (el && nav.auto) { const now = performance.now(); if (now - nav.auto > 4000) nav.auto = 0; else if (now - nav.looked > 180) { nav.looked = now; const f = first(); if (f && f !== el) { const keep = nav.auto; focusOn(f); nav.auto = keep; el = f; } } }
        if (!el || !seen(el)) { if (ringEl && ringAt) { ringEl.hidden = true; ringAt = ''; } return; }
        if (!ringEl) { ringEl = document.createElement('div'); ringEl.id = 'pad-ring'; ringEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(ringEl); }
        const r = el.getBoundingClientRect(), at = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
        if (at === ringAt) return; ringAt = at; ringEl.hidden = false;
        ringEl.style.transform = `translate(${Math.round(r.left)}px, ${Math.round(r.top)}px)`; ringEl.style.width = Math.round(r.width) + 'px'; ringEl.style.height = Math.round(r.height) + 'px';
    }
    window.addEventListener('scroll', ring, { passive: true }); window.addEventListener('resize', () => { ringAt = ''; ring(); });

    // The arrow keys (and a TV remote's arrows) move the ring too; Enter presses; Escape or Backspace goes back.
    // Not while racing with no panel up (the arrows drive the car), and not while typing in a box.
    window.addEventListener('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
        const inBox = typing(e.target) || (e.target && e.target.tagName === 'SELECT');
        if (document.body.classList.contains('racing') && !roots().length) return;
        if (dir) {
            if (inBox && (dir === 'left' || dir === 'right' || e.target.tagName === 'SELECT' || e.target.type === 'number')) return;
            if (move(dir, 'key')) e.preventDefault();
        } else if (e.key === 'Enter' && nav.el && !inBox) { if (!e.repeat) activate('key'); e.preventDefault(); }   // (the ring's button, not whatever the browser last had)
        // (GoBack: the TV remote's Back button, as the TV app passes it on. In a race it pauses: race.js sees to that.)
        else if ((e.key === 'BrowserBack' || e.key === 'GoBack') && inBox) e.target.blur();
        else if ((e.key === 'Backspace' || e.key === 'BrowserBack' || e.key === 'GoBack') && !inBox && !document.body.classList.contains('racing')) { if (back()) e.preventDefault(); }
        else if (e.key === 'Escape' && !document.body.classList.contains('racing') && !document.querySelector('.modal.open')) { if (inBox) e.target.blur(); else if (back()) e.preventDefault(); }
    }, true);

    // =====================================================================
    //  BUTTON HINTS: the controller's buttons drawn as plain shapes (no maker's name or logo anywhere)
    // =====================================================================
    const GLYPHS = { ok: ['✕', 'cross'], back: ['○', 'circle'], camera: ['△', 'triangle'], square: ['□', 'square'], pause: ['☰', 'options'], gas: ['R2', 'right trigger'], brake: ['L2', 'left trigger'], gas1: ['R1', 'right shoulder button'], brake1: ['L1', 'left shoulder button'], stick: ['◉', 'left stick'], dpad: ['✚', 'D-pad'] };
    const glyph = name => { const g = GLYPHS[name] || [name, name]; return `<kbd class="pb pb-${name}" aria-label="${g[1]}">${g[0]}</kbd>`; };
    // a little bar at the bottom of the menus, while a controller is in use: what cross and circle do
    const bar = document.createElement('div'); bar.id = 'pad-bar'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = `<span>${glyph('dpad')} Move</span><span>${glyph('ok')} Choose</span><span>${glyph('back')} Back</span>`;
    document.body.appendChild(bar);

    api = window.FFVPad = {
        poll, read, rumble, glyph, move, activate, back, use: () => used(true),
        connected: k => !!padOf(k), count: () => (padOf(0) ? 1 : 0) + (padOf(1) ? 1 : 0),
        get inUse() { return root.classList.contains('pad-on'); },
        get tv() { return root.classList.contains('tv'); },
        get shakes() { pads(); return !fromApp; },             // (inside the TV app the controllers come from the app, which has no shake)
        get rumbleOn() { return rumbleOn; }, setRumble(on) { rumbleOn = !!on; storeSet('rumble', rumbleOn); if (rumbleOn) { shook[0] = shook[1] = 0; rumble(0, 0.5, 0.4, 180); rumble(1, 0.5, 0.4, 180); } },
        tvSetting: () => store('tv', 'auto'), setTv(v) { storeSet('tv', ['on', 'off'].includes(v) ? v : 'auto'); tvCheck(); },
        targets,                                                // (every button the ring can be on just now: for testing)
        focus: sel => { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (el) { nav.auto = 0; focusOn(el); } },   // (put the ring on a button)
        refocus: () => { nav.where = ''; settle(); },
        onRace: null,      // race.js: (controller, name) => true if the race used that press
        onLost: null       // race.js: (controller) => a controller was unplugged
    };
    tvCheck();
    if (window.__nativePadQ) { const q = window.__nativePadQ; window.__nativePadQ = null; for (const i in q) natSet(i, q[i][0], q[i][1], q[i][2]); }
    for (const g of pads()) adopt(g);
})();
