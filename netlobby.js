// Formula for Victory: "Race a friend (Wi-Fi)". The screens where one device hosts a race and up to three others join it.
//
// The HOST gets a room code, a friendly animal and a three-figure number such as TIGER-427, and chooses the circuit, the
// laps, the weather and how quick the rivals are. Each JOINER picks the same animal and number on their own device.
// A joiner's device and the host's then meet for a few seconds at an online "meeting point" (netsignal.js) to swap
// connection details, connect straight to each other (netlink.js), and race (netrace.js). A joiner leaves the meeting
// point as soon as it is linked to the host; the host stays there until the race starts, to let the next one in, and
// so that anyone who tries the code once four are in is told "That room is full" instead of "We couldn't find that room".
// Every joiner is linked only to the host (a star): the host passes on what each needs to know about the others.
//
// CHILD SAFETY (see the read-me): there is no chat and nothing can be typed to the other device. A code is chosen
// from buttons. A driver is only ever shown by the team they picked in the game: one small number (the team's place
// in the list) is all that is sent, and each device shows that team by its own name for it. Up to four devices.
// Nobody is let in until the host presses Yes: until then nothing about the direct link to them has started.
'use strict';
(function () {
    const PROTO = 4;                       // (the same number as in netrace.js: every device must have the same version of the game)
    const MAX_PLAYERS = 4;                 // the host and up to three who join
    // The words a room can be called. Animals a child knows, each with its own picture, none that look or sound alike.
    const WORDS = [['TIGER', '🐯'], ['PANDA', '🐼'], ['ZEBRA', '🦓'], ['KOALA', '🐨'], ['EAGLE', '🦅'], ['WHALE', '🐳'], ['HORSE', '🐴'], ['PUPPY', '🐶'],
        ['KITTEN', '🐱'], ['BUNNY', '🐰'], ['PENGUIN', '🐧'], ['DOLPHIN', '🐬'], ['TURTLE', '🐢'], ['MONKEY', '🐵'], ['GIRAFFE', '🦒'], ['RHINO', '🦏'],
        ['LION', '🦁'], ['BEAR', '🐻'], ['FOX', '🦊'], ['OWL', '🦉'], ['FROG', '🐸'], ['DUCK', '🦆'], ['CAMEL', '🐫'], ['ELEPHANT', '🐘']];
    const iconOf = w => (WORDS.find(x => x[0] === w) || ['', ''])[1];
    const el = () => document.getElementById('net');
    const WEATHER = { sunny: '☀️ Sunny', cloudy: '☁️ Grey skies', rain: '🌧️ Rain' }, LEVELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
    const MESSAGES = {
        offline: ['📡', 'No internet just now', 'Starting or joining a Wi-Fi race needs the internet for a moment, so the devices can find each other. Check the Wi-Fi and try again. Everything else in the game works without it.'],
        nowebrtc: ['📡', "This device can't do Wi-Fi races", 'Its browser has no way to connect straight to another device. The rest of the game works as usual.'],
        notfound: ['🔎', "We couldn't find that room", 'Check the animal and the number with your friend. Their game must be on the "Host a race" screen, showing the code and waiting for you. (A room holds four, and closes when the race starts.)'],
        full: ['🚗', 'That room is full', 'Four drivers are already in that race. Ask your friend to host a new one.'],
        old: ['⬆️', 'One game needs updating', 'This device and the host\'s have different versions of the game. Open the game on each one while online, so it can fetch the newest version, then try again.'],
        direct: ['🔌', "The two devices couldn't connect", 'This device and the host\'s found each other, but could not link up directly. Make sure both are on the same Wi-Fi (not one on mobile data), then try again.'],
        closed: ['🚪', 'The host closed the room', 'Ask your friend to host again, then join with the new code.'],
        'host-left': ['🏁', 'The host left the race', 'The link to the host\'s game was lost, so the race has ended. You can host a race yourself, or join again when they are ready.'],
        'friend-left': ['🏁', 'Your friend left', 'They left before the race began. You can host again when they are ready.'],
        'friends-left': ['🏁', 'Your friends left', 'They left before the race began. You can host again when they are ready.'],
        'friend-slow': ['⏳', "Your friend's game took too long", 'It did not finish getting the circuit ready. Try again, perhaps with Graphics set to Low on that device.'],
        'friends-slow': ['⏳', "Your friends' games took too long", 'They did not finish getting the circuit ready. Try again, perhaps with Graphics set to Low on those devices.'],
        'too-slow': ['⏳', 'This game took too long', 'It did not finish getting the circuit ready in time, so the race began without you. Try again, perhaps with Graphics set to Low on this device.'],
        nocircuit: ['🗺️', "That circuit isn't on this device yet", 'Open the game while online so it can fetch the newest version, then try again.'],
        busy: ['🎲', "Couldn't get a room", 'Try again in a moment.'],
        declined: ['🚦', 'The host said not this time', 'That is all right. Check with your friend that it is their room, then try joining again.'],
        roombusy: ['⏳', 'That room is busy', 'Several others are asking to join just now. Try again in a moment.'],
        noanswer: ['⏳', "The host didn't answer", 'They may have stepped away from their screen. Ask them to look out for your request, then try again.']
    };
    const RETRY = ['declined', 'roombusy', 'noanswer'];   // (these messages go back to the Join screen with the code still in)
    let view = 'home', mods = null, room = null, link = null, on = null, session = null, timers = [], after = null;
    let code = '', word = '', digits = '', typed = '', typedAt = 0, joinMsg = '';
    let cfg = null;                        // the host's choices: { circuit (its id), laps, weather, difficulty }
    let teams = [0];                       // every driver's team, the host's first (places in the list of teams)
    let me = 0;                            // which of those is this device's own driver (0 on the host's device)
    let myId = '', circuits = [];
    // THE HOST'S FRIENDS, in the order they were let in: { id, team, link, on (its link's listeners), up (linked), dead }
    // (link and on above are the JOINER's one link, to the host)
    let guests = [], reopens = 0;
    let gen = 0;
    // ASKING TO JOIN: nobody is let in until the host says Yes. asks: the requests waiting, oldest first; the host is
    // shown one at a time ({ from, team, armed }: armed once its buttons wake up); refused: who the host has said No
    // to in this lobby; knocking: this device (joining) is waiting for the host's answer.
    let asks = [], refused = new Set(), knocking = false;
    const inCount = () => guests.filter(g => g.up).length;                 // how many friends are in and linked
    const hostTeams = () => [teams[0], ...guests.map(g => g.team)];
    // a team nobody else has: the one asked for, or the next one along that is free
    const freeTeam = (want, taken) => { let t = want; for (let i = 0; i < TEAMS.length && taken.includes(t); i++) t = (t + 1) % TEAMS.length; return t; };
    const shuffled = list => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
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
        if (room) for (const a of asks) room.send('gone', { to: a.from });
        if (room && knocking) room.send('cancel', { from: myId });
        asks = []; knocking = false;
        clearTimers();
        if (room) { const r = room; room = null; r.close(); }
        if (link) { const l = link; link = null; on = null; l.close(); }
        for (const g of guests.splice(0)) { g.dead = true; g.link.close(); }
        code = ''; reopens = 0;
    }
    function fail(kind) { hangUp(); view = 'msg:' + kind; render(); }
    function go(v) { if (view === 'host' || view === 'wait' || view === 'joining') hangUp(); view = v; render(); }

    // =====================================================================
    //  THE SCREENS
    // =====================================================================
    const driverCard = (t, tag, host) => `<div class="net-driver" style="--c:${TEAMS[t].paint}"><span class="team-dot ${FFV.logoUrl(TEAMS[t].id) ? 'has-logo' : ''}" style="background:${TEAMS[t].paint};--stripe:${TEAMS[t].stripe}" aria-hidden="true">${FFV.logoUrl(TEAMS[t].id) ? `<img src="${FFV.logoUrl(TEAMS[t].id)}" alt="">` : ''}</span><span class="net-who"><b>${escapeHtml(TEAMS[t].driver)}${tag}</b><small>${escapeHtml(TEAMS[t].team)} · car ${TEAMS[t].number}${host ? ' · host' : ''}</small></span></div>`;
    const YOU = '<span class="you-tag">YOU</span>', FRIEND = '<span class="you-tag friend">FRIEND</span>';
    const empty = first => `<div class="net-driver empty"><span class="team-dot" aria-hidden="true"></span><span class="net-who"><b>${first ? 'Waiting for a friend…' : 'Room for more friends…'}</b><small>They choose "Join a race" and put in your code</small></span></div>`;
    const linking = '<div class="net-driver empty"><span class="team-dot" aria-hidden="true"></span><span class="net-who"><b>Connecting to a friend…</b><small>Their device is linking up with yours</small></span></div>';
    // someone has put in the code: who they would be (by the team they picked, as this device names it; the next free
    // one if somebody here has it already, as it will be on the grid), and Yes or No
    const askCard = a => { const T = TEAMS[freeTeam(a.team, hostTeams())], off = a.armed ? '' : 'disabled aria-disabled="true"';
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
                <div class="screen-head"><h1><span class="kicker">Race a friend</span>Up to four devices, one race</h1>
                    <p class="subtitle">Two, three or four of you race each other, each on your own tablet, phone, laptop or TV, all on the same Wi-Fi. One of you hosts the race and gets a room code. The others join with that code.</p></div>
                <div class="net-choice">
                    <button class="menu-card" data-net="host"><span class="mc-icon" aria-hidden="true">🏠</span><span class="mc-text"><b>Host a race</b><small>Get a room code and choose the circuit.</small></span></button>
                    <button class="menu-card" data-net="join"><span class="mc-icon" aria-hidden="true">🔑</span><span class="mc-text"><b>Join a race</b><small>Put in your friend's room code.</small></span></button>
                </div>
                <div class="panel net-about"><p><b>How it works.</b> The devices need the internet for a few seconds to find each other. After that they talk straight to each other over your Wi-Fi.</p>
                    <p class="small">There is no chat and nothing to type: you are shown to each other only by the driver and car you picked. The computer's drivers fill the rest of the grid. Wi-Fi races are just for fun: no records or trophies.</p></div>`;
        } else if (view === 'host') {
            const info = circuits.find(c => c.id === cfg.circuit), night = info && info.night, asking = asks[0] || null;
            const n = inCount(), busy = guests.some(g => !g.up), room4 = guests.length >= MAX_PLAYERS - 1, left = MAX_PLAYERS - 1 - n;
            const status = n ? `✅ ${n === 1 ? 'Your friend is in' : n === 2 ? 'Two friends are in' : 'Three friends are in'}. ${busy ? 'Another is connecting…' : asking ? 'Somebody else has put in your code.' : `Start when you are ${n === 1 ? 'both' : 'all'} ready!${room4 ? '' : ` (Room for ${NUMBER[left]} more.)`}`}`
                : busy ? 'Connecting to your friend…' : asking ? 'Somebody has put in your code.' : code ? 'On the other devices: <b>Race a friend</b>, then <b>Join a race</b>.' : 'Finding the meeting point…';
            box.innerHTML = `
                <div class="screen-head"><h1><span class="kicker">Host a race</span>${code ? `Tell your friend${n ? 's' : ''} this code` : 'Getting a room…'}</h1></div>
                <div class="setup-grid net-grid">
                    <div class="panel ${guests.length >= 2 ? 'net-many' : ''}">
                        ${code ? codeBig(code) : '<div class="net-code busy"><b>…</b></div>'}
                        <p class="small net-status" id="net-status">${status}</p>
                        <p class="b-label">On the grid</p>
                        <div class="net-drivers">${driverCard(teams[0], YOU, true)}${guests.map(g => g.up ? driverCard(g.team, FRIEND) : linking).join('')}${asking ? askCard(asking) : room4 ? '' : empty(!guests.length)}</div>
                        <div class="mode-btns"><button class="big-btn" data-net="start" ${n && !busy ? '' : 'disabled aria-disabled="true"'}>🏁 Start the race</button></div>
                        <p class="small" style="margin-top:10px">${n ? `${n === 1 ? 'Both' : `All ${NUMBER[n + 1]}`} of you start at the back, with ${NUMBER[TEAMS.length - n - 1]} computer drivers ahead.` : 'The Start button wakes up when a friend has joined. Up to three friends can join.'}</p>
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
                        <p class="small opt-note">A Wi-Fi race always has 11 cars: 22 would be too much for the devices to keep in step.</p>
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
                    <div class="panel ${teams.length >= 3 ? 'net-many' : ''}">
                        ${codeBig(code)}
                        <p class="net-status big" id="net-status">⏳ Waiting for the host to start…</p>
                        <p class="b-label">On the grid</p>
                        <div class="net-drivers">${teams.map((t, k) => driverCard(t, k === me ? YOU : FRIEND, k === 0)).join('')}</div>
                    </div>
                    <div class="panel">
                        <p class="b-label" style="margin-top:0">The host has chosen</p>
                        <p class="net-picked">${cfg ? picked(cfg) : '…'}</p>
                        <div class="setup-map net-map"><canvas id="net-map"></canvas></div>
                        <p class="b-label">Your team</p>
                        <div class="team-dots">${teamDots(teams[me], 'net', 'team', teams.filter((_, k) => k !== me))}</div>
                        <p class="small" style="margin-top:10px">You ${teams.length > 2 ? 'all' : 'both'} start at the back, with ${NUMBER[TEAMS.length - teams.length]} computer drivers ahead. ${teams.length > 2 ? "Your friends' cars are" : "Your friend's car is"} greyed out: two drivers can't have the same team.${teams.length < MAX_PLAYERS ? ' More friends can still join.' : ''}</p>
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
        hangUp(); myId = newId(); view = 'host'; teams = [okTeam(opts.team) ? opts.team : 0]; me = 0; const my = ++gen; refused = new Set();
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
                else if (ev === 'cancel' && asks.some(a => a.from === p.from)) { asks = asks.filter(a => a.from !== p.from); showNext(); render(); }   // (they stopped asking)
                else if (ev === 'sig') { const g = guests.find(x => x.id === p.from); if (g && !g.up) g.link.signal(p.m); }
            },
            // (the meeting point has dropped out: with nobody in yet that is the end of this room; with friends in, they
            // stay, and the room is opened again, a few times at most, so that the others can still get in)
            close(why) {
                if (room !== mine) return; room = null; asks = [];
                if (why === 'closed' || view !== 'host' || session) return;
                if (!guests.length) { fail('offline'); return; }
                render(); if (code && reopens++ < 3) later(() => { if (view === 'host' && !room && !session && code && mods) openHostRoom(0, code); }, 3000);
            }
        });
    }
    // somebody has put in our code
    // (nothing about the link starts here: only once the host has said Yes, in admit)
    function hello(p) {
        const say = (ev, more = {}) => room && room.send(ev, { to: p.from, ...more });
        if (p.v !== PROTO) { say('old'); return; }
        const g = guests.find(x => x.id === p.from);
        if (g) { if (!g.up) say('welcome', { v: PROTO }); return; }       // (they asked twice: our answer was still on its way)
        if (guests.length >= MAX_PLAYERS - 1) { say('full'); return; }     // (four drivers are in, or on their way in)
        if (refused.has(p.from)) { say('no'); return; }                    // (the host has said No to this device already)
        if (!okTeam(p.team)) { say('old'); return; }
        if (asks.some(a => a.from === p.from)) { say('wait'); return; }
        if (asks.length >= MAX_PLAYERS - 1) { say('busy'); return; }       // (only so many can wait their turn)
        // (several friends may put in the code at once: each waits, and the host is shown them one at a time)
        const a = { from: p.from, team: p.team, armed: false };
        asks.push(a); say('wait');
        later(() => { if (asks.includes(a)) { asks = asks.filter(x => x !== a); say('late'); showNext(); render(); } }, ASK_MS);
        if (asks[0] === a) showNext();
        render();
    }
    // the request at the front of the queue comes up on the host's screen: its buttons wake up after a moment
    function showNext() {
        const a = asks[0]; if (!a || a.shown) return; a.shown = true;
        if (window.playSound) playSound('radio');
        later(() => { if (asks[0] === a) { a.armed = true; render(); } }, ARM_MS);
    }
    // the host's answer to the request on the screen
    function answer(yes) {
        const a = asks[0]; if (!a || !a.armed || !room || guests.length >= MAX_PLAYERS - 1) return;
        asks.shift();
        if (!yes) { refused.add(a.from); room.send('no', { to: a.from }); }
        else {
            admit(a);
            // (that was the last place: anyone still waiting is told the room is full)
            if (guests.length >= MAX_PLAYERS - 1) { for (const x of asks) room.send('full', { to: x.from }); asks = []; }
        }
        showNext(); render();
    }
    // the host said Yes: now, and only now, that device and this one start to link up
    function admit(a) {
        const g = { id: a.from, team: freeTeam(a.team, hostTeams()), link: null, on: { message: null, data: null, close: null }, up: false, dead: false };
        guests.push(g);
        if (room) room.send('welcome', { to: g.id, v: PROTO });
        g.link = mods.makeLink({
            host: true, signal: m => room && !g.dead && room.send('sig', { to: g.id, m }),
            open() {
                if (g.dead) return;
                g.up = true;   // (the host stays at the meeting point until Start, to let the next one in, or say the room is full)
                g.on.message = m => hostHears(g, m);
                tell(); render(); if (window.playSound) playSound('go');
            },
            // (in a race netrace.js has this link's listeners, and decides for itself what a lost link means)
            close(why) { if (g.dead) return; if (session) { if (g.on.close) g.on.close(why); } else lostGuest(g); },
            message: m => g.on.message && g.on.message(m), data: b => g.on.data && g.on.data(b)
        });
    }
    // a friend has gone from the lobby (or never quite got here): their place is free for them, or anyone, again
    function lostGuest(g) {
        if (g.dead) return; g.dead = true;
        const had = g.up, only = guests.length === 1; guests = guests.filter(x => x !== g);
        if (view !== 'host') return;
        if (had) toast(only ? 'Your friend has left the room.' : 'A friend has left the room.', 3000);
        tell(); render(); if (!room && mods && code) openHostRoom(0, code);
    }
    function hostHears(g, m) {
        if (session || g.dead) return;
        if (m.t === 'me' && okTeam(m.team)) { g.team = freeTeam(m.team, hostTeams().filter((_, k) => k !== guests.indexOf(g) + 1)); tell(); render(); }
    }
    // everyone who is in is told the host's choices and who is on the grid (you: which of the drivers they are)
    const tell = () => { const ups = guests.filter(g => g.up), list = [teams[0], ...ups.map(g => g.team)]; ups.forEach((g, i) => g.link.send({ t: 'lobby', c: cfg.circuit, laps: cfg.laps, p: cfg.pits, w: cfg.weather, d: cfg.difficulty, teams: list, you: i + 1 })); };
    function start() {
        if (!guests.length || guests.some(g => !g.up || !g.link.up) || session) return;
        const info = circuits.find(c => c.id === cfg.circuit); if (!info) return;
        if (room) { const r = room; room = null; for (const a of asks) r.send('gone', { to: a.from }); asks = []; r.close(); }   // (the race is starting: the meeting point is left, and the code means nothing now)
        // the grid: the computer's drivers in any order, and all of you in the last boxes (who has which is the luck of the draw)
        const tm = hostTeams(), rivals = shuffled(TEAMS.map((_, i) => i).filter(i => !tm.includes(i))), n = rivals.length, grid = shuffled(tm.map((_, k) => n + k));
        guests.forEach((g, i) => g.link.send({ t: 'start', c: cfg.circuit, laps: cfg.laps, p: cfg.pits, w: cfg.weather, d: cfg.difficulty, teams: tm, rivals, grid, you: i + 1 }));
        race(true, info.info, { ...cfg }, tm, rivals, grid, 0);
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
                        welcomed = true; knocking = false; note('Found them! Connecting to the host’s device…');
                        const mineOn = { message: null, data: null, close: null }; on = mineOn;
                        link = mods.makeLink({
                            host: false, signal: m => room && room.send('sig', { from: myId, m }),
                            open() {
                                if (on !== mineOn) return;
                                if (room) { const r = room; room = null; r.close(); }   // (connected: the meeting point is left)
                                teams = [0, opts.team]; me = 1; mineOn.message = joinerHears; mineOn.close = () => { if (on === mineOn && !session) fail('closed'); };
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
    // (the host's word on the race: two to four drivers, each with a team of their own, and which of them this device is)
    const okCfg = m => circuits.some(c => c.id === m.c) && [3, 5, 10].includes(m.laps) && typeof m.p === 'boolean' && WEATHER[m.w] && LEVELS[m.d] && Array.isArray(m.teams) && m.teams.length >= 2 && m.teams.length <= MAX_PLAYERS
        && m.teams.every(okTeam) && new Set(m.teams).size === m.teams.length && Number.isInteger(m.you) && m.you >= 1 && m.you < m.teams.length;
    function joinerHears(m) {
        if (m.t === 'lobby' && Array.isArray(m.teams) && m.teams.every(okTeam)) {
            if (!circuits.some(c => c.id === m.c)) { fail('nocircuit'); return; }
            if (!okCfg(m)) return;
            cfg = { circuit: m.c, laps: m.laps, pits: m.p, weather: m.w, difficulty: m.d }; teams = m.teams.slice(); me = m.you; if (view === 'wait') render();
        } else if (m.t === 'start' && !session) {
            const all = Array.isArray(m.rivals) && Array.isArray(m.grid) && Array.isArray(m.teams) ? [...m.rivals, ...m.teams] : [], n = Array.isArray(m.rivals) ? m.rivals.length : -1;
            // (every team once; and the drivers share out the last boxes of the grid, one each)
            if (!okCfg(m) || n !== TEAMS.length - m.teams.length || !all.every(okTeam) || new Set(all).size !== TEAMS.length || m.grid.length !== m.teams.length
                || !m.grid.every(g => Number.isInteger(g) && g >= n && g < TEAMS.length) || new Set(m.grid).size !== m.grid.length) { fail('old'); return; }
            const info = circuits.find(c => c.id === m.c);
            race(false, info.info, { circuit: m.c, laps: m.laps, pits: m.p, weather: m.w, difficulty: m.d }, m.teams.slice(), m.rivals.slice(), m.grid.slice(), m.you);
        }
    }

    // =====================================================================
    //  THE RACE (every device), and coming back from it
    // =====================================================================
    // (who: which of the drivers this device's own is, 0 for the host. The host hands over every friend's link.)
    function race(hosting, info, c, tm, rivals, grid, who) {
        clearTimers(); after = null; teams = tm.slice(); me = who;
        const mine = session = mods.makeRace({ host: hosting, link, on, peers: hosting ? guests.map(g => ({ link: g.link, on: g.on })) : null, me: who, teams: tm, rivals, grid, end(why) { after = why; if (!document.body.classList.contains('racing')) back(); } });
        window.__net = mine;   // (for testing)
        // (this race's own session, not whatever "session" is by the time the circuit is ready: if the race was called off
        // meanwhile, that is null, and race.js would have started an ordinary race on its own. A closed one starts nothing.)
        loadCircuit(info).then(data => { if (!mine.closed) startRace('race', { circuit: data, laps: c.laps, pits: c.pits === true, difficulty: c.difficulty, weather: c.weather, team: tm[who], quali: false, net: mine, onExit: back }); })
            .catch(() => { if (session === mine) { session = null; mine.left(false); } fail('nocircuit'); });
    }
    // the race is over, or was left: the link has been closed (netrace.js), and this screen says why if it needs saying
    function back() {
        const why = after; after = null; session = null; link = null; on = null; for (const g of guests.splice(0)) g.dead = true; hangUp(); window.__net = null;   // (netrace.js closes the links itself, a moment after its goodbye)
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
            // (the host may take any team: a friend who had it moves along to the next free one. A friend may take any that is free.)
            if (view === 'host') { teams[0] = t; for (const g of guests) if (g.team === t) g.team = freeTeam(t, hostTeams()); tell(); render(); }
            else if (view === 'wait' && !teams.some((x, k) => k !== me && x === t)) { teams[me] = t; if (link) link.send({ t: 'me', team: t, v: PROTO }); render(); }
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
        debug: () => ({ view, code, friend: inCount() > 0, friends: inCount(), asking: asks.length, me, teams: view === 'host' && !session ? [teams[0], ...guests.filter(g => g.up).map(g => g.team)] : teams.slice(), cfg: cfg && { ...cfg }, room: !!room, roomReady: !!(room && room.ready), link: !!(link && link.up) || guests.some(g => g.link.up), session: !!session })   // testing only
    };
})();
