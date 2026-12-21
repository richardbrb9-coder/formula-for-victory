// Formula for Victory: "Race a friend (Wi-Fi)". The screens where one device hosts a race and another joins it.
//
// The HOST gets a room code, a friendly animal and a three-figure number such as TIGER-427, and chooses the circuit, the
// laps, the weather and how quick the rivals are. The JOINER picks the same animal and number on their own device.
// The two devices then meet for a few seconds at an online "meeting point" (netsignal.js) to swap connection details,
// connect straight to each other (netlink.js), and race (netrace.js). The joiner leaves the meeting point as soon as
// the two are linked; the host stays there until the race starts, so that anyone else who tries the code is told
// "That room is full" instead of "We couldn't find that room".
//
// CHILD SAFETY (see the read-me): there is no chat and nothing can be typed to the other device. A code is chosen
// from buttons. A driver is only ever shown by the team they picked in the game: one small number (the team's place
// in the list) is all that is sent, and each device shows that team by its own name for it. Step 1 is two devices.
// Nobody is let in until the host presses Yes: until then nothing about the direct link has started.
'use strict';
(function () {
    const PROTO = 3;                       // (the same number as in netrace.js: both devices must have the same version of the game)
    const MAX_PLAYERS = 2;                 // step 1: two devices (the rest of this file is written so that four is a small change)
    // The words a room can be called. Animals a child knows, each with its own picture, none that look or sound alike.
    const WORDS = [['TIGER', '🐯'], ['PANDA', '🐼'], ['ZEBRA', '🦓'], ['KOALA', '🐨'], ['EAGLE', '🦅'], ['WHALE', '🐳'], ['HORSE', '🐴'], ['PUPPY', '🐶'],
        ['KITTEN', '🐱'], ['BUNNY', '🐰'], ['PENGUIN', '🐧'], ['DOLPHIN', '🐬'], ['TURTLE', '🐢'], ['MONKEY', '🐵'], ['GIRAFFE', '🦒'], ['RHINO', '🦏'],
        ['LION', '🦁'], ['BEAR', '🐻'], ['FOX', '🦊'], ['OWL', '🦉'], ['FROG', '🐸'], ['DUCK', '🦆'], ['CAMEL', '🐫'], ['ELEPHANT', '🐘']];
    const iconOf = w => (WORDS.find(x => x[0] === w) || ['', ''])[1];
    const el = () => document.getElementById('net');
    const WEATHER = { sunny: '☀️ Sunny', cloudy: '☁️ Grey skies', rain: '🌧️ Rain' }, LEVELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
    const MESSAGES = {
        offline: ['📡', 'No internet just now', 'Starting or joining a Wi-Fi race needs the internet for a moment, so the two devices can find each other. Check the Wi-Fi and try again. Everything else in the game works without it.'],
        nowebrtc: ['📡', "This device can't do Wi-Fi races", 'Its browser has no way to connect straight to another device. The rest of the game works as usual.'],
        notfound: ['🔎', "We couldn't find that room", 'Check the animal and the number with your friend. Their game must be on the "Host a race" screen, showing the code and waiting for you. (A room holds two, and closes when the race starts.)'],
        full: ['🚗', 'That room is full', 'Somebody has already joined that race. Ask your friend to host a new one.'],
        old: ['⬆️', 'One game needs updating', 'The two devices have different versions of the game. Open the game on each one while online, so it can fetch the newest version, then try again.'],
        direct: ['🔌', "The two devices couldn't connect", 'They found each other, but could not link up directly. Make sure both are on the same Wi-Fi (not one on mobile data), then try again.'],
        closed: ['🚪', 'The host closed the room', 'Ask your friend to host again, then join with the new code.'],
        'host-left': ['🏁', 'The host left the race', 'The link to the host\'s game was lost, so the race has ended. You can host a race yourself, or join again when they are ready.'],
        'friend-left': ['🏁', 'Your friend left', 'They left before the race began. You can host again when they are ready.'],
        'friend-slow': ['⏳', "Your friend's game took too long", 'It did not finish getting the circuit ready. Try again, perhaps with Graphics set to Low on that device.'],
        nocircuit: ['🗺️', "That circuit isn't on this device yet", 'Open the game while online so it can fetch the newest version, then try again.'],
        busy: ['🎲', "Couldn't get a room", 'Try again in a moment.'],
        declined: ['🚦', 'The host said not this time', 'That is all right. Check with your friend that it is their room, then try joining again.'],
        roombusy: ['⏳', 'That room is busy', 'Somebody else is asking to join just now. Try again in a moment.'],
        noanswer: ['⏳', "The host didn't answer", 'They may have stepped away from their screen. Ask them to look out for your request, then try again.']
    };
    const RETRY = ['declined', 'roombusy', 'noanswer'];   // (these messages go back to the Join screen with the code still in)
    let view = 'home', mods = null, room = null, link = null, on = null, session = null, timers = [], after = null;
    let code = '', word = '', digits = '', typed = '', typedAt = 0, joinMsg = '';
    let cfg = null;                        // the host's choices: { circuit (its id), laps, weather, difficulty }
    let teams = [0, 1];                    // [the host's team, the joiner's team] (places in the list of teams)
    let friend = false, myId = '', guestId = '', circuits = [];
    let gen = 0;
    // ASKING TO JOIN: nobody is let in until the host says Yes. asking: the one request the host is being shown
    // ({ from, team, armed }: armed once its buttons wake up); refused: who the host has said No to in this lobby;
    // knocking: this device (joining) is waiting for the host's answer.
    let asking = null, refused = new Set(), knocking = false;
    const ARM_MS = 1500, ASK_MS = 60000;   // (the Yes and No buttons wake up after a moment, so a press meant for something else can't answer; a request lasts a minute)                           // (each Host or Join press: an older one still loading does nothing when it gets there)
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const rnd = n => Math.floor(Math.random() * n);
    const newId = () => Array.from({ length: 12 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)]).join('');
    const okTeam = t => Number.isInteger(t) && t >= 0 && t < TEAMS.length;
    const loadMods = () => mods ? Promise.resolve(mods) : Promise.all([import('./netsignal.js'), import('./netlink.js'), import('./netrace.js')]).then(([sig, lnk, rc]) => (mods = { openRoom: sig.openRoom, makeLink: lnk.makeLink, makeRace: rc.makeRace }));

    // everything to do with a room and a link is put away (leaving the screen, going back, or after an error)
    function hangUp() {
        // (whoever is waiting for an answer is told: the host's room is closing, or this device has stopped asking)
        if (room && asking) room.send('gone', { to: asking.from });
        if (room && knocking) room.send('cancel', { from: myId });
        asking = null; knocking = false;
        clearTimers();
        if (room) { const r = room; room = null; r.close(); }
        if (link) { const l = link; link = null; on = null; l.close(); }
        friend = false; guestId = ''; code = '';
    }
    function fail(kind) { hangUp(); view = 'msg:' + kind; render(); }
    function go(v) { if (view === 'host' || view === 'wait' || view === 'joining') hangUp(); view = v; render(); }

    // =====================================================================
    //  THE SCREENS
    // =====================================================================
    const driverCard = (t, tag, host) => `<div class="net-driver" style="--c:${TEAMS[t].paint}"><span class="team-dot ${FFV.logoUrl(TEAMS[t].id) ? 'has-logo' : ''}" style="background:${TEAMS[t].paint};--stripe:${TEAMS[t].stripe}" aria-hidden="true">${FFV.logoUrl(TEAMS[t].id) ? `<img src="${FFV.logoUrl(TEAMS[t].id)}" alt="">` : ''}</span><span class="net-who"><b>${escapeHtml(TEAMS[t].driver)}${tag}</b><small>${escapeHtml(TEAMS[t].team)} · car ${TEAMS[t].number}${host ? ' · host' : ''}</small></span></div>`;
    const YOU = '<span class="you-tag">YOU</span>', FRIEND = '<span class="you-tag friend">FRIEND</span>';
    const empty = '<div class="net-driver empty"><span class="team-dot" aria-hidden="true"></span><span class="net-who"><b>Waiting for a friend…</b><small>They choose "Join a race" and put in your code</small></span></div>';
    // someone has put in the code: who they would be (by the team they picked, as this device names it; the next one if
    // it is the host's own, as it will be on the grid), and Yes or No
    const askCard = a => { const T = TEAMS[a.team === teams[0] ? (a.team + 1) % TEAMS.length : a.team], off = a.armed ? '' : 'disabled aria-disabled="true"';
        return `<div class="net-ask" style="--c:${T.paint}" role="group" aria-label="A friend wants to join"><p><b>A friend wants to join</b>, driving for the <span class="net-ask-dot" style="background:${T.paint}" aria-hidden="true"></span><b>${escapeHtml(T.team)}</b> team. Let them in?</p>
            <div class="mode-btns"><button class="big-btn" data-net="yes" ${off}>✅ Yes, let them in</button><button class="act-btn" data-net="no" ${off}>No</button></div></div>`; };
    const row = (key, list, value) => `<div class="opts">${list.map(([v, text]) => `<button class="opt ${value === v ? 'active' : ''}" data-cfg="${key}" data-val="${v}" aria-pressed="${value === v}">${text}</button>`).join('')}</div>`;
    const codeBig = c => { const [w, n] = c.split('-'); return `<div class="net-code" aria-label="Room code ${w} ${n}"><span class="net-code-pic" aria-hidden="true">${iconOf(w)}</span><b>${w}</b><i>${n}</i></div>`; };
    const picked = c => { const info = circuits.find(x => x.id === c.circuit); return `${info ? `${info.flag} ${escapeHtml(info.name)}` : 'A circuit'} · ${c.laps} laps${FFV.pitLaps(c.laps).length ? (c.pits ? ' · 🔧 pit stops' : ' · no pit stops') : ''} · ${WEATHER[c.weather] || ''} · ${LEVELS[c.difficulty] || ''} rivals`; };

    function render() {
        const box = el(); if (!box) return;
        const back = document.getElementById('net-back'); if (back) back.textContent = view === 'home' ? '‹ Menu' : '‹ Back';
        if (view === 'home') {
            box.innerHTML = `
                <div class="screen-head"><h1><span class="kicker">Race a friend</span>Two devices, one race</h1>
                    <p class="subtitle">Race each other on two tablets, phones, laptops or TVs on the same Wi-Fi. One of you hosts the race and gets a room code. The other joins with that code.</p></div>
                <div class="net-choice">
                    <button class="menu-card" data-net="host"><span class="mc-icon" aria-hidden="true">🏠</span><span class="mc-text"><b>Host a race</b><small>Get a room code and choose the circuit.</small></span></button>
                    <button class="menu-card" data-net="join"><span class="mc-icon" aria-hidden="true">🔑</span><span class="mc-text"><b>Join a race</b><small>Put in your friend's room code.</small></span></button>
                </div>
                <div class="panel net-about"><p><b>How it works.</b> The two devices need the internet for a few seconds to find each other. After that they talk straight to each other over your Wi-Fi.</p>
                    <p class="small">There is no chat and nothing to type: you are shown to each other only by the driver and car you picked. The computer's drivers fill the rest of the grid. Wi-Fi races are just for fun: no records or trophies.</p></div>`;
        } else if (view === 'host') {
            const info = circuits.find(c => c.id === cfg.circuit), night = info && info.night;
            box.innerHTML = `
                <div class="screen-head"><h1><span class="kicker">Host a race</span>${code ? 'Tell your friend this code' : 'Getting a room…'}</h1></div>
                <div class="setup-grid net-grid">
                    <div class="panel">
                        ${code ? codeBig(code) : '<div class="net-code busy"><b>…</b></div>'}
                        <p class="small net-status" id="net-status">${friend ? '✅ Your friend is in. Start when you are both ready!' : asking ? 'Somebody has put in your code.' : code ? 'On the other device: <b>Race a friend</b>, then <b>Join a race</b>.' : 'Finding the meeting point…'}</p>
                        <p class="b-label">On the grid</p>
                        <div class="net-drivers">${driverCard(teams[0], YOU, true)}${friend ? driverCard(teams[1], FRIEND) : asking ? askCard(asking) : empty}</div>
                        <div class="mode-btns"><button class="big-btn" data-net="start" ${friend ? '' : 'disabled aria-disabled="true"'}>🏁 Start the race</button></div>
                        <p class="small" style="margin-top:10px">${friend ? 'Both of you start at the back, with nine computer drivers ahead.' : 'The Start button wakes up when your friend has joined.'}</p>
                    </div>
                    <div class="panel">
                        <p class="b-label" style="margin-top:0">Circuit</p>
                        <div class="opts net-circuits">${circuits.map(c => `<button class="opt ${cfg.circuit === c.id ? 'active' : ''}" data-cfg="circuit" data-val="${c.id}" aria-pressed="${cfg.circuit === c.id}">${c.flag} ${escapeHtml(c.name)}</button>`).join('')}</div>
                        <div class="setup-map net-map"><canvas id="net-map"></canvas></div>
                        <p class="b-label">Your team</p>
                        <div class="team-dots">${teamDots(teams[0], 'net', 'team')}</div>
                        <p class="b-label">Race length</p>
                        ${row('laps', [[3, '3 laps'], [5, '5 laps'], [10, '10 laps']], cfg.laps)}
                        <p class="b-label">Pit stops</p>
                        ${row('pits', [[true, '🔧 On'], [false, 'Off']], cfg.pits)}
                        <p class="small opt-note">${pitNote(cfg.laps, cfg.pits)}</p>
                        <p class="b-label">Rivals</p>
                        ${row('difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], cfg.difficulty)}
                        <p class="b-label">Cars on the grid</p>
                        <div class="opts"><button class="opt active locked" disabled aria-pressed="true">11 cars</button><button class="opt" disabled aria-disabled="true">22 cars</button></div>
                        <p class="small opt-note">A Wi-Fi race always has 11 cars: 22 would be too much for two devices to keep in step.</p>
                        <p class="b-label">Weather (looks only: the car grips just the same)</p>
                        ${row('weather', night ? [['sunny', '✨ Clear night'], ['cloudy', '☁️ Cloudy night'], ['rain', '🌧️ Rain']] : [['sunny', '☀️ Sunny'], ['cloudy', '☁️ Grey skies'], ['rain', '🌧️ Rain']], cfg.weather)}
                    </div>
                </div>`;
            if (info) loadCircuit(info.info).then(data => { const cv = document.getElementById('net-map'); if (cv && cfg && cfg.circuit === info.id) drawOutline(cv, data.geo, 170, 3, data.crossover); }).catch(() => { /* its little map is left blank */ });
        } else if (view === 'join') {
            const full = !!word && digits.length === 3;
            box.innerHTML = `
                <div class="screen-head"><h1><span class="kicker">Join a race</span>What is your friend's code?</h1></div>
                <div class="panel net-join">
                    <div class="net-code entry" aria-live="polite"><span class="net-code-pic" aria-hidden="true">${word ? iconOf(word) : '❔'}</span><b>${word || 'ANIMAL'}</b><i>${(digits + '___').slice(0, 3)}</i></div>
                    <p class="b-label">1 · The animal</p>
                    <div class="net-words">${WORDS.map(([w, pic]) => `<button class="opt net-word ${word === w ? 'active' : ''}" data-word="${w}" aria-pressed="${word === w}"><span aria-hidden="true">${pic}</span>${w}</button>`).join('')}</div>
                    <p class="b-label">2 · The number</p>
                    <div class="net-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button class="opt net-key" data-digit="${n}" aria-label="${n}">${n}</button>`).join('')}<button class="opt net-key del" data-digit="del" aria-label="Rub out">⌫</button></div>
                    <div class="mode-btns"><button class="big-btn" data-net="connect" ${full ? '' : 'disabled aria-disabled="true"'}>🔑 Join</button></div>
                </div>`;
        } else if (view === 'joining') {
            box.innerHTML = `
                <div class="screen-head"><h1><span class="kicker">Join a race</span>${knocking ? 'Asking the host to let you in…' : 'Looking for your friend…'}</h1></div>
                <div class="panel net-join">${codeBig(code)}<p class="net-status" id="net-status">${joinMsg}</p><div class="net-dots" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
        } else if (view === 'wait') {
            box.innerHTML = `
                <div class="screen-head"><h1><span class="kicker">Join a race</span>You're in!</h1></div>
                <div class="setup-grid net-grid">
                    <div class="panel">
                        ${codeBig(code)}
                        <p class="net-status big" id="net-status">⏳ Waiting for the host to start…</p>
                        <p class="b-label">On the grid</p>
                        <div class="net-drivers">${driverCard(teams[0], FRIEND, true)}${driverCard(teams[1], YOU)}</div>
                    </div>
                    <div class="panel">
                        <p class="b-label" style="margin-top:0">The host has chosen</p>
                        <p class="net-picked">${cfg ? picked(cfg) : '…'}</p>
                        <div class="setup-map net-map"><canvas id="net-map"></canvas></div>
                        <p class="b-label">Your team</p>
                        <div class="team-dots">${teamDots(teams[1], 'net', 'team', teams[0])}</div>
                        <p class="small" style="margin-top:10px">You both start at the back, with nine computer drivers ahead. Your friend's car is greyed out: two drivers can't have the same team.</p>
                    </div>
                </div>`;
            const info = cfg && circuits.find(c => c.id === cfg.circuit);
            if (info) loadCircuit(info.info).then(data => { const cv = document.getElementById('net-map'); if (cv && cfg && cfg.circuit === info.id) drawOutline(cv, data.geo, 170, 3, data.crossover); }).catch(() => { /* left blank */ });
        } else if (view.startsWith('msg:')) {
            const kind = view.slice(4), [pic, title, text] = MESSAGES[kind] || MESSAGES.direct;
            box.innerHTML = `<div class="panel net-msg" role="alert"><div class="net-msg-pic" aria-hidden="true">${pic}</div><h2>${title}</h2><p>${text}</p><div class="mode-btns"><button class="big-btn" data-net="${RETRY.includes(kind) ? 'rejoin' : 'home'}">Back</button></div></div>`;
        }
    }

    // =====================================================================
    //  HOSTING
    // =====================================================================
    function host() {
        if (!window.RTCPeerConnection || !window.WebSocket) { view = 'msg:nowebrtc'; render(); return; }
        if (navigator.onLine === false) { view = 'msg:offline'; render(); return; }
        hangUp(); myId = newId(); view = 'host'; friend = false; teams = [opts.team, (opts.team + 1) % TEAMS.length]; const my = ++gen; refused = new Set();
        cfg = cfg || { circuit: (chosen && chosen.info.id) || null, laps: opts.laps, pits: opts.pits, weather: 'sunny', difficulty: opts.difficulty };
        render();
        Promise.all([loadMods(), loadCircuits()]).then(([, list]) => {
            if (view !== 'host' || my !== gen || room) return;
            circuits = list.filter(c => !c.soon).map(c => ({ id: c.id, name: c.name, flag: c.flag, info: c, night: false }));
            if (!circuits.some(c => c.id === cfg.circuit)) cfg.circuit = circuits[0].id;
            // (which races are always at night, for the weather's words: known once each circuit's own file has been read)
            circuits.forEach(c => loadCircuit(c.info).then(d => { c.night = d.time === 'night'; if (view === 'host' && cfg.circuit === c.id && c.night) render(); }).catch(() => {}));
            render(); openHostRoom(0);
        }).catch(() => fail('offline'));
    }
    // A room of our own: pick a code, go to its channel and ask whether a host is already there. If one answers, pick another.
    function openHostRoom(tries, keep = '') {
        const c = keep || `${WORDS[rnd(WORDS.length)][0]}-${100 + rnd(900)}`; let taken = false, mine;
        mine = room = mods.openRoom(c, {
            open() {
                if (room !== mine) return;
                if (keep) { code = c; return; }
                mine.send('who', { from: myId });
                later(() => {
                    if (room !== mine || view !== 'host') return;
                    if (taken) { room = null; mine.close(); if (tries > 5) fail('busy'); else openHostRoom(tries + 1); return; }
                    code = c; render();
                }, 700);
            },
            message(ev, p) {
                if (room !== mine || !p || typeof p !== 'object') return;
                if (ev === 'here' && !code) taken = true;
                else if (ev === 'who' && code && p.from !== myId) mine.send('here', {});
                else if (ev === 'hello' && code && typeof p.from === 'string' && p.from.length < 40) hello(p);
                else if (ev === 'cancel' && asking && p.from === asking.from) { asking = null; render(); }   // (they stopped asking)
                else if (ev === 'sig' && p.from === guestId && link && !link.up) link.signal(p.m);
            },
            close(why) { if (room !== mine) return; room = null; asking = null; if (why !== 'closed' && view === 'host' && !friend) fail('offline'); }
        });
    }
    // somebody has put in our code
    // (nothing about the link starts here: only once the host has said Yes, in admit)
    function hello(p) {
        const say = (ev, more = {}) => room && room.send(ev, { to: p.from, ...more });
        if (p.v !== PROTO) { say('old'); return; }
        if (guestId) { if (guestId !== p.from) say('full'); else if (!friend) say('welcome', { v: PROTO }); return; }   // (step 1: one friend. They asked twice: our answer was still on its way)
        if (refused.has(p.from)) { say('no'); return; }                    // (the host has said No to this device already)
        if (!okTeam(p.team)) { say('old'); return; }
        if (asking) { say(asking.from === p.from ? 'wait' : 'busy'); return; }   // (one request at a time)
        const a = asking = { from: p.from, team: p.team, armed: false };
        say('wait'); render(); if (window.playSound) playSound('radio');
        later(() => { if (asking === a) { a.armed = true; render(); } }, ARM_MS);
        later(() => { if (asking === a) { asking = null; say('late'); render(); } }, ASK_MS);
    }
    // the host's answer to the request on the screen
    function answer(yes) {
        const a = asking; if (!a || !a.armed || !room || guestId) return;
        asking = null;
        if (!yes) { refused.add(a.from); room.send('no', { to: a.from }); render(); return; }
        admit(a);
    }
    // the host said Yes: now, and only now, the two devices start to link up
    function admit(a) {
        const say = (ev, more = {}) => room && room.send(ev, { to: a.from, ...more });
        guestId = a.from; teams[1] = a.team === teams[0] ? (a.team + 1) % TEAMS.length : a.team; say('welcome', { v: PROTO });
        const mine = { message: null, data: null, close: null }; on = mine;
        link = mods.makeLink({
            host: true, signal: m => room && room.send('sig', { to: guestId, m }),
            open() {
                if (on !== mine) return;
                friend = true;   // (the host stays at the meeting point until Start, to tell anyone else the room is full)
                mine.message = hostHears; mine.close = () => { if (on === mine && !session) lostFriend(); };
                tell(); render(); if (window.playSound) playSound('go');
            },
            close(why) { if (on !== mine) return; if (mine.close) mine.close(why); else lostFriend(); },
            message: m => mine.message && mine.message(m), data: b => mine.data && mine.data(b)
        });
    }
    // the friend has gone from the lobby (or never quite got here): the same room is open for them, or anyone, again
    function lostFriend() {
        const had = friend; friend = false; guestId = ''; link = null; on = null;
        if (view !== 'host') return;
        if (had) toast('Your friend has left the room.', 3000);
        render(); if (!room && mods) openHostRoom(0, code);
    }
    function hostHears(m) {
        if (m.t === 'me' && okTeam(m.team)) { teams[1] = m.team === teams[0] ? (m.team + 1) % TEAMS.length : m.team; tell(); render(); }
    }
    const tell = () => link && link.send({ t: 'lobby', c: cfg.circuit, laps: cfg.laps, p: cfg.pits, w: cfg.weather, d: cfg.difficulty, teams });
    function start() {
        if (!friend || !link || !link.up || session) return;
        const info = circuits.find(c => c.id === cfg.circuit); if (!info) return;
        if (room) { const r = room; room = null; r.close(); }   // (the race is starting: the meeting point is left, and the code means nothing now)
        // the grid: the nine computer drivers in any order, and the two of you in the last two boxes (who has the one in front is a toss of a coin)
        const rivals = TEAMS.map((_, i) => i).filter(i => !teams.includes(i)).sort(() => Math.random() - 0.5), n = rivals.length, grid = Math.random() < 0.5 ? [n, n + 1] : [n + 1, n];
        link.send({ t: 'start', c: cfg.circuit, laps: cfg.laps, p: cfg.pits, w: cfg.weather, d: cfg.difficulty, teams, rivals, grid });
        race(true, info.info, { ...cfg }, teams.slice(), rivals, grid);
    }

    // =====================================================================
    //  JOINING
    // =====================================================================
    function connect() {
        if (!word || digits.length !== 3) return;
        if (!window.RTCPeerConnection || !window.WebSocket) { view = 'msg:nowebrtc'; render(); return; }
        if (navigator.onLine === false) { view = 'msg:offline'; render(); return; }
        hangUp(); myId = newId(); code = `${word}-${digits}`; view = 'joining'; joinMsg = 'Going to the meeting point…'; cfg = null; render(); const my = ++gen;
        Promise.all([loadMods(), loadCircuits()]).then(([, list]) => {
            if (view !== 'joining' || my !== gen || room) return;
            circuits = list.filter(c => !c.soon).map(c => ({ id: c.id, name: c.name, flag: c.flag, info: c }));
            let mine, welcomed = false, tries = 0, waiting = false;
            const team = okTeam(opts.team) ? opts.team : 0;
            const note = text => { joinMsg = text; const s = document.getElementById('net-status'); if (s) s.textContent = text; };
            // (the one thing said about this player: the team they picked, as a number in the list)
            const ask = () => { if (room !== mine || welcomed || waiting) return; if (++tries > 6) { fail('notfound'); return; } mine.send('hello', { from: myId, v: PROTO, team }); later(ask, 1000); };
            mine = room = mods.openRoom(code, {
                open() { if (room !== mine) return; note('Knocking on the door…'); ask(); },
                message(ev, p) {
                    if (room !== mine || !p || p.to !== myId) return;
                    if (ev === 'full') fail('full');
                    else if (ev === 'old') fail('old');
                    else if (welcomed) { if (ev === 'sig' && link && !link.up) link.signal(p.m); }
                    else if (ev === 'wait' && !waiting) {   // (the host is being asked: this waits for Yes or No, a minute at most)
                        waiting = knocking = true; joinMsg = 'They need to press Yes on their screen.'; render();
                        later(() => { if (room === mine && !welcomed) fail('noanswer'); }, ASK_MS + 10000);
                    }
                    else if (ev === 'no') fail('declined');
                    else if (ev === 'busy') fail('roombusy');
                    else if (ev === 'late') fail('noanswer');
                    else if (ev === 'gone') fail('closed');
                    else if (ev === 'welcome' && !welcomed) {
                        if (p.v !== PROTO) { fail('old'); return; }
                        welcomed = true; knocking = false; note('Found them! Connecting the two devices…');
                        const mineOn = { message: null, data: null, close: null }; on = mineOn;
                        link = mods.makeLink({
                            host: false, signal: m => room && room.send('sig', { from: myId, m }),
                            open() {
                                if (on !== mineOn) return;
                                if (room) { const r = room; room = null; r.close(); }   // (connected: the meeting point is left)
                                teams = [0, opts.team]; mineOn.message = joinerHears; mineOn.close = () => { if (on === mineOn && !session) fail('closed'); };
                                link.send({ t: 'me', team: opts.team, v: PROTO });
                                view = 'wait'; render(); if (window.playSound) playSound('go');
                            },
                            close(why) { if (on !== mineOn) return; if (mineOn.close) mineOn.close(why); else fail(why === 'failed' ? 'direct' : 'closed'); },
                            message: m => mineOn.message && mineOn.message(m), data: b => mineOn.data && mineOn.data(b)
                        });
                    } else if (ev === 'sig' && link && !link.up) link.signal(p.m);
                },
                close(why) { if (room !== mine) return; room = null; if (why !== 'closed' && !(link && link.up)) fail('offline'); }
            });
        }).catch(() => fail('offline'));
    }
    const okCfg = m => circuits.some(c => c.id === m.c) && [3, 5, 10].includes(m.laps) && typeof m.p === 'boolean' && WEATHER[m.w] && LEVELS[m.d] && Array.isArray(m.teams) && m.teams.length === MAX_PLAYERS && m.teams.every(okTeam) && m.teams[0] !== m.teams[1];
    function joinerHears(m) {
        if (m.t === 'lobby' && Array.isArray(m.teams) && m.teams.every(okTeam)) {
            if (!circuits.some(c => c.id === m.c)) { fail('nocircuit'); return; }
            if (!okCfg(m)) return;
            cfg = { circuit: m.c, laps: m.laps, pits: m.p, weather: m.w, difficulty: m.d }; teams = m.teams.slice(0, 2); if (view === 'wait') render();
        } else if (m.t === 'start' && !session) {
            const n = TEAMS.length - 2, all = Array.isArray(m.rivals) && Array.isArray(m.grid) ? [...m.rivals, ...(m.teams || [])] : [];
            if (!okCfg(m) || m.rivals.length !== n || !all.every(okTeam) || new Set(all).size !== TEAMS.length || m.grid.length !== 2 || !m.grid.every(g => g === n || g === n + 1) || m.grid[0] === m.grid[1]) { fail('old'); return; }
            const info = circuits.find(c => c.id === m.c);
            race(false, info.info, { circuit: m.c, laps: m.laps, pits: m.p, weather: m.w, difficulty: m.d }, m.teams.slice(), m.rivals.slice(), m.grid.slice());
        }
    }

    // =====================================================================
    //  THE RACE (both devices), and coming back from it
    // =====================================================================
    function race(hosting, info, c, tm, rivals, grid) {
        clearTimers(); after = null;
        const mine = session = mods.makeRace({ host: hosting, link, on, teams: tm, rivals, grid, end(why) { after = why; if (!document.body.classList.contains('racing')) back(); } });
        window.__net = mine;   // (for testing)
        // (this race's own session, not whatever "session" is by the time the circuit is ready: if the race was called off
        // meanwhile, that is null, and race.js would have started an ordinary race on its own. A closed one starts nothing.)
        loadCircuit(info).then(data => { if (!mine.closed) startRace('race', { circuit: data, laps: c.laps, pits: c.pits === true, difficulty: c.difficulty, weather: c.weather, team: tm[hosting ? 0 : 1], quali: false, net: mine, onExit: back }); })
            .catch(() => { if (session === mine) { session = null; mine.left(false); } fail('nocircuit'); });
    }
    // the race is over, or was left: the link has been closed (netrace.js), and this screen says why if it needs saying
    function back() {
        const why = after; after = null; session = null; link = null; on = null; hangUp(); window.__net = null;
        view = MESSAGES[why] ? 'msg:' + why : 'home';
        show('net');
    }

    // =====================================================================
    //  BUTTONS AND KEYS
    // =====================================================================
    document.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || !b.closest('#screen-net')) return;
        if (b.id === 'net-back') {
            // (Back while the race is still being built, from a controller or the keys: the race is called off for both)
            if (session && !document.body.classList.contains('racing')) { const s = session; s.left(false); return; }
            if (view === 'home') show('title'); else go('home'); return;
        }
        if (b.dataset.net === 'home') go('home');
        else if (b.dataset.net === 'host') host();
        else if (b.dataset.net === 'join') { hangUp(); word = ''; digits = ''; view = 'join'; render(); }
        else if (b.dataset.net === 'connect') connect();
        else if (b.dataset.net === 'start') start();
        else if (b.dataset.net === 'yes' && view === 'host') answer(true);
        else if (b.dataset.net === 'no' && view === 'host') answer(false);
        else if (b.dataset.net === 'rejoin') { hangUp(); view = 'join'; render(); }   // (back to Join, with the code still in)
        else if (b.dataset.net === 'team') {   // (the row of team badges)
            const t = +b.dataset.val; if (!okTeam(t)) return;
            opts.team = t; storeSet('team', t);
            if (view === 'host') { teams[0] = t; if (teams[1] === t) teams[1] = (t + 1) % TEAMS.length; tell(); render(); }
            else if (view === 'wait' && t !== teams[0]) { teams[1] = t; if (link) link.send({ t: 'me', team: t, v: PROTO }); render(); }
        } else if (b.dataset.cfg && view === 'host') {
            const k = b.dataset.cfg, v = k === 'laps' ? +b.dataset.val : k === 'pits' ? b.dataset.val === 'true' : b.dataset.val; cfg[k] = v;
            if (k === 'laps' || k === 'difficulty' || k === 'pits') { opts[k] = v; storeSet(k, v); }
            tell(); render();
        } else if (b.dataset.word) { word = b.dataset.word; render(); }
        else if (b.dataset.digit) { digits = b.dataset.digit === 'del' ? digits.slice(0, -1) : (digits + b.dataset.digit).slice(0, 3); render(); }
    });
    // a keyboard: the figures go into the number, Delete rubs one out, and letters find the animal that starts with them
    // (Backspace is "go back" everywhere in this game, as on a TV remote: see gamepad.js)
    document.addEventListener('keydown', e => {
        if (view !== 'join' || !document.getElementById('screen-net').classList.contains('active') || document.body.classList.contains('racing') || e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^[0-9]$/.test(e.key)) { digits = (digits + e.key).slice(0, 3); render(); }
        else if (e.key === 'Delete') { digits = digits.slice(0, -1); render(); e.preventDefault(); }
        else if (/^[a-zA-Z]$/.test(e.key)) {
            const t = performance.now(); typed = (t - typedAt > 1500 ? '' : typed) + e.key.toUpperCase(); typedAt = t;
            const hit = WORDS.find(w => w[0].startsWith(typed)) || WORDS.find(w => w[0].startsWith(e.key.toUpperCase()));
            if (hit) { word = hit[0]; render(); }
        }
    });

    window.FFVNetLobby = {
        open() { if (view !== 'home' && !view.startsWith('msg:')) view = 'home'; render(); },   // (from the main menu, or back from a race)
        leave() { if (!session) { hangUp(); view = 'home'; } },                                 // (to another screen)
        debug: () => ({ view, code, friend, teams: teams.slice(), cfg: cfg && { ...cfg }, room: !!room, roomReady: !!(room && room.ready), link: !!(link && link.up), session: !!session })   // testing only
    };
})();
