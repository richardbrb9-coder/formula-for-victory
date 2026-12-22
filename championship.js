// Formula for Victory: the championship's screens. Starting a season, the season so far, what happened after each race
// (the result, the points and the tables, with arrows for who moved up and down), and the champion's celebration.
// The rules and the saving are in season.js; the teams and drivers are in teams.js. This file uses app.js's helpers.
//
// There are two championships, each saved on its own (see season.js): the normal one, and the EXTREME one (every
// circuit in the game, ten laps a race). The first screen shows both, with "Carry on" for a season in progress and
// "Start again" behind a yes-or-no question. champKind says which of the two the other screens are showing; they are
// the same screens for both, with an EXTREME badge and colour on the extreme one's.
'use strict';

const S = FFV.season;
const ordinalWord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th');
const WEATHER_ICON = { sunny: '☀️', cloudy: '☁️', rain: '🌧️' };
// what a new season starts with: the choices made last time, or your quick-race team on Easy
const champDraft = (() => {
    const d = store('champSetup', {}) || {};
    return { team: Number.isInteger(d.team) && TEAMS[d.team] ? d.team : opts.team, laps: S.LAPS.includes(d.laps) ? d.laps : 3, difficulty: S.DIFFICULTIES.includes(d.difficulty) ? d.difficulty : 'easy', quali: d.quali === true, cars: FFV.gridSize(d.cars) };   // (cars: on the grid all season, 11 or 22)
})();
let champTab = 'drivers', champFresh = false, champSure = false;   // which table is showing; "start a new season" was asked for; the "are you sure?" question is up
let champKind = null;                                              // which championship is open: 'normal' or 'extreme' (null: the first screen, which shows both)
let champAsk = null;                                               // on the first screen: which championship's "Start again?" question is up
const isX = () => champKind === 'extreme', champLoad = () => S.load(champKind || 'normal');
const X_BADGE = '<span class="x-badge">🔥 EXTREME</span>', champKicker = () => isX() ? 'Extreme championship' : 'Championship';
// "Start again?": asked plainly, with the safe answer the big one (children tap things by accident)
const sureBox = (yes, no) => `<div class="champ-sure" role="alertdialog" aria-label="Start again?"><p><b>Start again?</b> Your season so far will be wiped.</p><div class="rr-actions"><button class="big-btn" data-champ="${no}">No, keep my season</button><button class="act-btn ghost" data-champ="${yes}">Yes, start again</button></div></div>`;
let champCircuits = null;                                          // the list of circuits (for their names and flags)
let champShown = '';                                               // which of the screens is up: 'pick', 'setup', 'hub', 'after' or 'final'

// every driver by name; yours carries a small YOU tag (youOf gives the tag's HTML, or nothing)
const nameOf = (s, id) => FFV.entryById(id).driver;   // (id: a car's. A team's first car has the team's own id; its second, in a 22-car season, that id with '~2')
const teamOf = id => FFV.teamById(FFV.teamIdOf(id));
const youOf = (s, id) => id === s.team ? FFV.youTag : '';
const dot = id => FFV.badge(FFV.teamIdOf(id));   // (the team's colour dot, or a family's own logo for it: see myteams.js)
const circuitOf = id => (champCircuits || []).find(c => c.id === id) || { id, name: id, flag: '', country: '' };
const placeClass = p => p <= 3 ? 'pl' + p : '';
// (a night race shows the moon, whatever the weather: 'time' is in the list of circuits)
const NUM_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], numWord = n => NUM_WORDS[n] || String(n), cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const weatherFor = (s, i) => { const info = S.roundInfo(s, i), c = circuitOf(s.rounds[i]); return c.time === 'night' ? '🌙' : WEATHER_ICON[(info && info.weather) || 'sunny']; };

// ---------- the tables ----------
function moveCell(r, show) {
    if (!show || !r.move) return `<td class="mv">${show ? '<span class="same" aria-label="no change">–</span>' : ''}</td>`;
    return r.move > 0 ? `<td class="mv"><span class="up" aria-label="up ${r.move}">▲${r.move}</span></td>` : `<td class="mv"><span class="down" aria-label="down ${-r.move}">▼${-r.move}</span></td>`;
}
// a season of more than eight races has a wide table (a column for every race): its screens make more room for it (see 'long' in style.css)
const longSeason = s => s.rounds.length > 8 ? ' long' : '';
function standingsTable(s, kind, { moves = false } = {}) {
    // (a twenty-two car season: the teams' table adds up each team's two cars, and shows the points it scored in each race)
    const both = s.cars === 22 && kind === 'teams';
    const rows = both ? S.teamStandingsWithMoves(s) : S.standingsWithMoves(s), n = s.results.length, showMoves = moves && n > 1;
    const head = kind === 'teams' ? 'Team' : 'Driver';
    const body = rows.map(r => {
        const t = teamOf(r.id), who = both ? `${escapeHtml(t.team)}${youOf(s, r.id)} <small>${escapeHtml(t.driver)} · ${escapeHtml(FFV.entryById(r.id + '~2').driver)}</small>`
            : kind === 'teams' ? `${escapeHtml(t.team)}${youOf(s, r.id)} <small>${escapeHtml(nameOf(s, r.id))}</small>`
            : `${escapeHtml(nameOf(s, r.id))}${youOf(s, r.id)} <small>${escapeHtml(t.team)}</small>`;
        const places = s.rounds.map((_, i) => both ? `<td class="rd">${i < n ? r.scored[i] : '·'}</td>` : `<td class="rd ${r.places[i] ? placeClass(r.places[i]) : ''}">${r.places[i] || '·'}</td>`).join('');
        return `<tr class="${r.you ? 'me' : s.cars === 22 && !both && FFV.teamIdOf(r.id) === s.team ? 'mate' : ''}"><td class="ps">${r.pos}</td>${moveCell(r, showMoves)}<td class="nm">${dot(r.id)}${who}</td>${places}<td class="gn">${moves && n ? (r.gained ? '+' + r.gained : '') : ''}</td><td class="pt">${r.pts}</td></tr>`;
    }).join('');
    return `<table class="champ-table season-table${s.cars === 22 && !both ? ' many' : ''}"><thead><tr><th></th><th></th><th>${head}</th>${s.rounds.map((c, i) => `<th class="rd" title="${escapeHtml(circuitOf(c).name)}">R${i + 1}</th>`).join('')}<th class="gn"></th><th class="pt">Points</th></tr></thead><tbody>${body}</tbody></table>`;
}
function tablesPanel(s, opt) {
    const tab = (k, text) => `<button class="opt ${champTab === k ? 'active' : ''}" data-champ="tab" data-val="${k}" aria-pressed="${champTab === k}">${text}</button>`;
    return `<div class="panel champ-tables"><div class="tabs"><h2>${champTab === 'teams' ? "Teams' table" : "Drivers' table"}</h2><div class="opts">${tab('drivers', 'Drivers')}${tab('teams', 'Teams')}</div></div>
        ${standingsTable(s, champTab, opt)}
        <p class="small table-note">${s.cars === 22 && champTab === 'teams' ? `R1 to R${s.rounds.length} show the points each team's two cars scored in each race.` : `R1 to R${s.rounds.length} show where each ${champTab === 'teams' ? 'team' : 'driver'} finished in each race.`}${opt && opt.moves && s.results.length > 1 ? ' <b class="up">▲</b> up and <b class="down">▼</b> down since the race before.' : ''}</p></div>`;
}
// the races: what happened in the ones that are done, and which is next
function calendar(s) {
    const next = s.results.length;
    return `<ol class="cal">${s.rounds.map((id, i) => {
        const c = circuitOf(id), r = s.results[i];
        let right = `<span class="cal-wx">${weatherFor(s, i)}</span>`, sub = escapeHtml(c.country);
        if (r) {
            const mine = r.order.indexOf(s.team) + 1, pts = S.pointsFor(mine - 1);
            right = `<span class="cal-res ${placeClass(mine)}"><b>${ordinalWord(mine)}</b><small>${pts ? '+' + pts : '0'} pts</small></span>`;
            sub = mine === 1 ? 'You won!' : `Won by ${escapeHtml(nameOf(s, r.order[0]))}`;
        } else if (i === next) right = `<span class="cal-next">NEXT</span>` + right;
        return `<li class="${r ? 'done' : i === next ? 'next' : ''}"><span class="cal-n">${i + 1}</span><span class="cal-name"><b>${c.flag} ${escapeHtml(c.name)}</b><small>${sub}</small></span>${right}</li>`;
    }).join('')}</ol>`;
}
// the season as a road: a stop for each race, with your finishing place on the ones done, the next one lit up, and the rest still to come
function seasonPath(s) {
    const next = s.results.length;
    return `<ol class="season-path${s.rounds.length > 8 ? ' long' : ''}" aria-label="The season so far">${s.rounds.map((id, i) => {
        const c = circuitOf(id), r = s.results[i], mine = r ? r.order.indexOf(s.team) + 1 : 0;
        const dot = r ? `<b class="${placeClass(mine)}">${mine === 1 ? '🏆' : mine}</b>` : i === next ? '<b>🏁</b>' : `<b>${i + 1}</b>`;
        const tip = r ? `Race ${i + 1}, ${c.name}: you finished ${ordinalWord(mine)}` : i === next ? `Race ${i + 1}, ${c.name}: next` : `Race ${i + 1}, ${c.name}`;
        return `<li class="${r ? 'done' : i === next ? 'next' : ''}" title="${escapeHtml(tip)}">${dot}<span>${c.flag}</span></li>`;
    }).join('')}</ol>`;
}
// the season as a trip round the world (see worldmap.js): the races joined up in order. Red lines are the trips made,
// the moving white one is the next, grey dashes are still to come; each stop shows where you finished; and the
// kilometres travelled are added up.
function seasonMap(s) {
    const W = FFV.worldMap; if (!W) return '';
    const ids = s.rounds.filter(id => W.has(id)); if (ids.length < 2 || ids.length !== s.rounds.length) return '';
    const next = s.results.length, long = s.rounds.length > 8, r = long ? 5 : 8;
    const col = p => ({ 1: '#ffd75e', 2: '#C9CED6', 3: '#D9955A' }[p] || '#fff');
    let routes = '', stops = '', done = 0, total = 0;
    for (let i = 1; i < ids.length; i++) {
        const [x1, y1] = W.at(ids[i - 1]), [x2, y2] = W.at(ids[i]), d = Math.hypot(x2 - x1, y2 - y1), bow = Math.min(60, d * 0.25), k = W.km(ids[i - 1], ids[i]);
        total += k; if (i < next) done += k;
        routes += `<path class="sm-route ${i < next ? 'done' : i === next ? 'nextleg' : 'todo'}" d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${((x1 + x2) / 2).toFixed(1)},${(Math.min(y1, y2) - bow).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}"/>`;
    }
    // stops that would sit on top of each other are moved a little way off, with a thin line back to the real place
    const placed = [];
    ids.forEach((id, i) => {
        const [x, y] = W.at(id); let sx = x, sy = y;
        for (let tries = 0; tries < 12 && placed.some(p => Math.hypot(p[0] - sx, p[1] - sy) < r * 2.1); tries++) {
            const a = -Math.PI / 2 + tries * Math.PI / 3, dist = r * 2.3 * (1 + Math.floor(tries / 6));
            sx = x + Math.cos(a) * dist; sy = y + Math.sin(a) * dist;
        }
        placed.push([sx, sy]);
        const res = s.results[i], mine = res ? res.order.indexOf(s.team) + 1 : 0, isNext = i === next;
        const ring = mine ? col(mine) : isNext ? '#fff' : '#4b5260', fill = isNext ? 'var(--red)' : '#1a1d23';
        const txt = mine === 1 ? '🏆' : mine || (isNext ? '🏁' : i + 1);
        if (sx !== x || sy !== y) stops += `<line class="sm-leader" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.2" fill="#fff"/>`;
        stops += `<g class="sm-stop${isNext ? ' next' : ''}">${isNext ? `<circle class="wm-ring" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${r * 1.3}"/>` : ''}<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${r}" fill="${fill}" stroke="${ring}" stroke-width="${long ? 1.1 : 1.6}"/>`
            + `<text x="${sx.toFixed(1)}" y="${(sy + 0.5).toFixed(1)}" font-size="${long ? 5 : 8}" fill="${mine ? col(mine) : isNext ? '#fff' : '#8a919c'}"><title>${escapeHtml(circuitOf(id).name)}</title>${txt}</text></g>`;
    });
    const f = n => (Math.round(n / 10) * 10).toLocaleString('en-GB');
    return `<div class="panel season-map"><div class="sm-head"><h2>Season map</h2><p class="sm-trip"><b>${f(done)} km</b> travelled so far, out of ${f(total)} km this season</p></div>
        <div class="sm-box">${W.svg([0, 100, 800, 345], routes + stops)}</div>
        <p class="small sm-key"><span><i style="background:#ffd75e"></i>1st</span><span><i style="background:#C9CED6"></i>2nd</span><span><i style="background:#D9955A"></i>3rd</span><span><i style="background:var(--red)"></i>Next race</span><span class="sm-line"></span>Trips made</p></div>`;
}
const pointsKey = () => `<div class="points-row">${S.POINTS.map((p, i) => `<span class="pt ${i < 3 ? 'p' + (i + 1) : ''}"><small>${ordinalWord(i + 1)}</small><b>${p}</b></span>`).join('')}</div>`;
// one line about where you stand
function standingLine(s) {
    const rows = S.standings(s), me = rows.find(r => r.you), lead = rows[0], second = rows[1];
    if (!s.results.length) return 'Nobody has any points yet.';
    if (me.pos === 1) { const gap = me.pts - second.pts; return gap ? `You lead the championship by ${gap} point${gap === 1 ? '' : 's'}.` : `You lead the championship, level on points with ${escapeHtml(nameOf(s, second.id))}.`; }
    const gap = lead.pts - me.pts;
    return `You are ${ordinalWord(me.pos)} with ${me.pts} point${me.pts === 1 ? '' : 's'}, ${gap ? `${gap} behind` : 'level with'} ${escapeHtml(nameOf(s, lead.id))}.`;
}

// ---------- the screens ----------
// view: 'pick' (the first screen: both championships), 'after' (straight after a race), 'final' (the celebration), or
// nothing (or 'hub'): wherever the open championship's season has got to
function renderChamp(view) {
    const el = document.getElementById('champ');
    if (view === 'pick') { champKind = null; champFresh = false; champAsk = null; }
    el.classList.toggle('extreme', isX());
    // (the Back button: from the first screen to the menu; from a season's own screens to the first screen)
    { const back = document.querySelector('#screen-champ .back-btn'); if (back) { back.dataset.screen = champKind ? 'champ' : 'title'; back.textContent = champKind ? '‹ Championships' : '‹ Menu'; } }
    if (!champCircuits) { el.innerHTML = '<p class="small">Getting the season ready…</p>'; loadCircuits().then(list => { champCircuits = list; if (current === 'champ') renderChamp(view); }).catch(() => { el.innerHTML = '<p class="small">The season could not load. Check your connection and try again.</p>'; }); return; }
    if (!champKind) { stopParty(); champShown = 'pick'; return renderChampPick(el); }
    const s = champLoad();
    if (view !== 'keep') champSure = false;
    if (!s || champFresh) { stopParty(); champShown = 'setup'; return renderChampSetup(el, s); }
    if (view === 'after' && s.results.length) { stopParty(); champShown = 'after'; return renderChampAfter(el, s); }
    // (a finished season that has never had its party gets it now, however you arrive here)
    if (S.finished(s)) { const again = champShown === 'final'; champShown = 'final'; return renderChampFinal(el, s, view === 'final' || (!s.celebrated && !again)); }
    stopParty(); champShown = 'hub'; renderChampHub(el, s);
}
// the first screen: both championships side by side, each with where its season has got to
function renderChampPick(el) {
    const best = kind => { const b = store(kind === 'extreme' ? 'champXBest' : 'champBest', {}) || {}, got = S.DIFFICULTIES.filter(d => Number.isInteger(b[d]) && b[d] > 0); return got.length ? `<p class="small pick-best">Your best: ${got.map(d => `<b>${ordinalWord(b[d])}</b> on ${cap(d)}`).join(', ')}.</p>` : ''; };
    const card = kind => {
        const x = kind === 'extreme', s = S.load(kind), n = x ? S.extremeRounds().length : S.ROUNDS.length;
        const what = x ? `<b>Every circuit in the game:</b> ${numWord(n)} races of ${S.X_LAPS} laps each, with ${FFV.pitLaps(S.X_LAPS).length === 2 ? 'two pit stops' : 'pit stops'} in every race. The longest, toughest season there is.` : `${cap(numWord(n))} races on ${numWord(n)} circuits. You choose 2, 3 or 5 laps a race.`;
        let body;
        if (!s) body = `<p class="pick-status">Not started yet.</p><div class="rr-actions"><button class="big-btn" data-champ="open" data-val="${kind}">🏁 Start ${x ? 'an extreme' : 'a'} season</button></div>`;
        else {
            const rows = S.standings(s), me = rows.find(r => r.you), who = `${s.laps} laps a race, ${s.difficulty} rivals, driving for ${escapeHtml(FFV.teamById(s.team).team)}.`;
            if (S.finished(s)) body = `<p class="pick-status"><b>Season finished.</b> ${me.pos === 1 ? 'You were the champion!' : `You finished ${ordinalWord(me.pos)} with ${me.pts} point${me.pts === 1 ? '' : 's'}.`} <small>${who}</small></p>
                <div class="rr-actions"><button class="big-btn gold" data-champ="open" data-val="${kind}">🏆 See the final table</button><button class="act-btn ghost" data-champ="again-yes" data-val="${kind}">Start a new season</button></div>`;
            else {
                const k = s.results.length, c = circuitOf(s.rounds[k]);
                body = `<p class="pick-status"><b>Season in progress.</b> Race ${k + 1} of ${s.rounds.length} is next: ${c.flag} ${escapeHtml(c.name)}. ${k ? `You are ${ordinalWord(me.pos)} with ${me.pts} point${me.pts === 1 ? '' : 's'}.` : 'Nobody has any points yet.'} <small>${who}</small></p>
                    ${champAsk === kind ? sureBox('again-yes" data-val="' + kind, 'again-no') : `<div class="rr-actions"><button class="big-btn" data-champ="open" data-val="${kind}">▶ Carry on</button><button class="link-btn" data-champ="again" data-val="${kind}">Start again</button></div>`}`;
            }
        }
        return `<div class="panel pick-card ${x ? 'extreme' : ''}"><h2>${x ? `${X_BADGE} Extreme championship` : '🏆 Championship'}</h2><p class="pick-what">${what}</p>${body}${best(kind)}</div>`;
    };
    el.innerHTML = `
        <div class="champ-head"><div><h1><span class="kicker">Championship</span>Choose your season</h1>
            <p class="subtitle">Two championships, each saved on its own after every race. You can have one of each on the go, stop whenever you like, and carry on another day.</p></div></div>
        <div class="champ-pick">${card('normal')}${card('extreme')}</div>`;
}
function renderChampSetup(el, old) {
    const d = champDraft, t = TEAMS[d.team], x = isX();
    const row = (key, list) => `<div class="opts">${list.map(([v, text]) => `<button class="opt ${d[key] === v ? 'active' : ''}" data-draft="${key}" data-val="${v}" aria-pressed="${d[key] === v}">${text}</button>`).join('')}</div>`;
    const tmp = S.newSeason({ team: t.id, laps: d.laps, difficulty: d.difficulty, quali: d.quali, extreme: x, cars: d.cars }), others = d.cars === 22 ? 'twenty-one' : 'ten';
    el.innerHTML = `
        <div class="champ-head"><div><h1><span class="kicker">${x ? X_BADGE + ' ' : ''}${champKicker()}</span>A new ${x ? 'extreme ' : ''}season</h1>
            <p class="subtitle">${x ? `${cap(numWord(tmp.rounds.length))} races, one on every circuit in the game, and every race is ${S.X_LAPS} laps long. The same ${others} drivers all season: most points wins the Extreme trophy.` : `${cap(numWord(tmp.rounds.length))} races, one on each circuit, against the same ${others} drivers all season. Score points in every race: most points wins the trophy.`}</p></div></div>
        <div class="champ-grid">
            <div class="panel">
                <p class="b-label" style="margin-top:0">Your team for the season</p>
                <div class="team-dots">${teamDots(d.team, 'draft')}</div>
                <p class="team-name">${teamLine(d.team)}</p>
                <p class="b-label">Laps in each race</p>
                ${x ? `<div class="opts"><span class="opt active x-laps">${S.X_LAPS} laps 🔧</span></div><p class="small opt-note">Always ${S.X_LAPS} laps in an extreme season, and <b>pit stops are always on</b>: ${FFV.pitWords(S.X_LAPS)}, for you and for every rival (new tyres bring your three goes of DRS back). Miss one and your tyres wear out. A race takes 15 to 20 minutes.</p>`
                    : `${row('laps', [[2, '2 laps'], [3, '3 laps'], [5, '5 laps']])}
                <p class="b-label">Pit stops</p>
                <div class="opts">${[[true, '🔧 On'], [false, 'Off']].map(([v, text]) => `<button class="opt ${opts.pits === v ? 'active' : ''}" data-pits="${v}" aria-pressed="${opts.pits === v}">${text}</button>`).join('')}</div>
                <p class="small opt-note">${pitNote(d.laps, opts.pits)}</p>`}
                <p class="b-label">Rivals</p>
                ${row('difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']])}
                ${d.difficulty === 'hard' ? `<p class="small opt-note">${FFV.HARD_NOTE}</p>` : ''}
                <p class="b-label">Cars on the grid</p>
                ${row('cars', [[11, '11 cars'], [22, '22 cars']])}
                <p class="small opt-note">${d.cars === 22 ? '22: every team has two cars all season. Your team-mate scores points for your team too. Still only the first ten home score.' : '11: one car for each team.'} This is set for the whole season.</p>
                <p class="b-label">Qualifying before each race</p>
                ${row('quali', [[false, 'Off'], [true, '⏱ On']])}
                <p class="small opt-note">${d.quali ? 'On: before every race you drive one flying lap on your own. The quicker your lap, the nearer the front you start.' : 'Off: you start every race at the back of the grid.'}</p>
                <div class="mode-btns"><button class="big-btn" data-champ="start">🏁 Start the ${x ? 'extreme ' : ''}season</button>${old ? '<button class="act-btn ghost" data-champ="keep">Keep my old season</button>' : ''}</div>
                <p class="small" style="margin-top:10px">${old ? `Starting a new ${x ? 'extreme ' : ''}season wipes the old ${x ? 'extreme ' : ''}one${x ? ' (your normal championship is not touched)' : ''}.` : 'Your season is saved after every race, so you can stop and carry on another day.'}</p>
            </div>
            <div class="panel">
                <h2>The ${numWord(tmp.rounds.length)} races</h2>
                ${calendar(tmp)}
                <h2 class="gap">Points for each race</h2>
                ${pointsKey()}
            </div>
        </div>`;
}
function renderChampHub(el, s) {
    const n = s.results.length, c = circuitOf(s.rounds[n]), g = s.grid, gp = g ? g.order.indexOf(s.team) + 1 : 0;
    // with qualifying: either it is still to do, or its grid is saved and the race starts from it
    const go = !s.quali ? `🏁 Race at ${escapeHtml(c.name)}` : g ? `🏁 Race at ${escapeHtml(c.name)}: you start ${ordinalWord(gp)}` : `⏱ Qualifying at ${escapeHtml(c.name)}`;
    const qnote = !s.quali ? '' : g ? ` Qualifying is done: you start ${gp === 1 ? 'on pole position' : ordinalWord(gp)}${g.skipped ? ' (you skipped it)' : g.time != null ? ` with a lap of ${fmtTime(g.time)}` : ''}.` : ' Qualifying comes first: one flying lap for your place on the grid.';
    el.innerHTML = `
        <div class="champ-head"><div><h1><span class="kicker">${isX() ? X_BADGE + ' ' : ''}${champKicker()} · the season so far</span>Race ${n + 1} of ${s.rounds.length}: ${c.flag} ${escapeHtml(c.name)}</h1>
            <p class="subtitle">${standingLine(s)} ${s.laps} laps a race, ${s.difficulty} rivals, driving for ${escapeHtml(FFV.teamById(s.team).team)}.${qnote}</p></div>
            <div class="champ-go"><button class="big-btn" data-champ="race">${go}</button></div></div>
        ${seasonPath(s)}
        <div class="champ-grid${longSeason(s)}">
            <div class="panel"><h2>The ${numWord(s.rounds.length)} races</h2>${calendar(s)}<h2 class="gap">Points for each race</h2>${pointsKey()}</div>
            ${tablesPanel(s, { moves: false })}
        </div>
        ${seasonMap(s)}
        <div class="champ-foot">${champSure ? sureBox('new-yes', 'new-no') : '<button class="link-btn" data-champ="new">Start again with a new season</button>'}</div>`;
}
function renderChampAfter(el, s) {
    const n = s.results.length, r = s.results[n - 1], c = circuitOf(r.circuit), mine = r.order.indexOf(s.team) + 1, pts = S.pointsFor(mine - 1), done = S.finished(s);
    const nextC = done ? null : circuitOf(s.rounds[n]);
    const result = r.order.map((id, i) => `<tr class="${id === s.team ? 'me' : ''}"><td class="ps">${i + 1}</td><td class="nm">${dot(id)}${escapeHtml(nameOf(s, id))}${youOf(s, id)} <small>${escapeHtml(teamOf(id).team)}</small></td><td class="pt gain">${S.pointsFor(i) ? '+' + S.pointsFor(i) : ''}</td></tr>`).join('');
    el.innerHTML = `
        <div class="champ-head"><div><h1><span class="kicker">${isX() ? X_BADGE + ' ' : ''}Race ${n} of ${s.rounds.length} · ${c.flag} ${escapeHtml(c.name)}</span>${mine === 1 ? 'You won the race!' : `You finished ${ordinalWord(mine)}`} <span class="gain-badge">${pts ? '+' + pts : '0'} point${pts === 1 ? '' : 's'}</span></h1>
            <p class="subtitle">${standingLine(s)}</p></div>
            <div class="champ-go">${done ? '<button class="big-btn gold" data-champ="final">🏆 See the champion</button>' : `<button class="big-btn" data-champ="race">${s.quali ? 'Next: qualifying at' : 'Next race:'} ${escapeHtml(nextC.name)} ›</button><button class="act-btn ghost" data-champ="hub">Season so far</button>`}</div></div>
        ${seasonPath(s)}
        <div class="champ-grid${longSeason(s)}">
            <div class="panel"><h2>Race result</h2><table class="champ-table season-table"><thead><tr><th></th><th>Driver</th><th class="pt">Points</th></tr></thead><tbody>${result}</tbody></table></div>
            ${tablesPanel(s, { moves: true })}
        </div>`;
}
function renderChampFinal(el, s, celebrate) {
    const rows = S.standings(s), me = rows.find(r => r.you), champ = rows[0], won = me.pos === 1, t = teamOf(champ.id);
    el.innerHTML = `
        <div class="champ-final ${won ? 'won' : ''}">
            <div class="trophy-wrap">${trophy(t.paint, t.stripe, isX())}</div>
            <div class="final-text"><span class="kicker">${isX() ? X_BADGE + ' The extreme season is over' : 'The season is over'}</span>
                <h1>${won ? (isX() ? 'You are the Extreme champion!' : 'You are the champion!') : `${escapeHtml(nameOf(s, champ.id))} is the ${isX() ? 'Extreme ' : ''}champion`}</h1>
                <p class="final-pos">${won ? `${me.pts} points, ${me.wins} win${me.wins === 1 ? '' : 's'}, driving for ${escapeHtml(t.team)}. What a season!` : `You finished <b>${ordinalWord(me.pos)}</b> in the championship with <b>${me.pts}</b> point${me.pts === 1 ? '' : 's'}${me.pos <= 3 ? ': on the season’s podium!' : '.'} ${escapeHtml(t.team)} take the trophy.`}</p>
                <div class="rr-actions"><button class="big-btn" data-champ="new-now">🏁 Start a new season</button><button class="act-btn ghost" data-champ="party">🎉 Celebrate again</button></div>
            </div>
        </div>
        <div class="champ-grid${longSeason(s)}">
            <div class="panel"><h2>Your season</h2>${calendar(s)}</div>
            ${tablesPanel(s, { moves: false })}
        </div>`;
    if (celebrate) celebrateSeason(s, me.pos);
}
// the champion's party: the fanfare (or a cheer, if someone else won) and confetti
function celebrateSeason(s, pos) {
    playSound(pos === 1 ? 'fanfare' : pos <= 3 ? 'bigcheer' : 'cheer');
    startParty(pos === 1 ? 9 : pos <= 3 ? 5 : 3, pos === 1 ? 170 : 90);
    if (!s.celebrated) { s.celebrated = true; S.save(s); if (pos === 1) FFV.myStats.add('titles'); }   // (a title for your own Driver Card, counted once)
    if (pos === 1) { FFV.trophies.award('champion'); if (s.extreme) FFV.trophies.award('extreme_champion'); }   // (given once: see trophies.js. An extreme champion is a champion too)
    // remember the best you have ever done at each level (the extreme championship has a list of its own)
    const key = s.extreme ? 'champXBest' : 'champBest', best = store(key, {}) || {}, old = best[s.difficulty];
    if (!Number.isInteger(old) || pos < old) { best[s.difficulty] = pos; storeSet(key, best); }
}

// a gold cup, drawn in code, with a ribbon in the champion team's colours
function trophy(paint, stripe, extreme = false) {
    return `<svg class="trophy" viewBox="0 0 200 220" role="img" aria-label="The ${extreme ? 'Extreme ' : ''}championship trophy">
        <defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#b8860b"/><stop offset=".3" stop-color="#ffd75e"/><stop offset=".5" stop-color="#fff3b0"/><stop offset=".72" stop-color="#f0b90b"/><stop offset="1" stop-color="#9a6b00"/></linearGradient>
        <linearGradient id="tb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3f4a"/><stop offset="1" stop-color="#15171b"/></linearGradient></defs>
        <path d="M84 118 L102 124 L60 210 L55 195 L40 200 Z" fill="${paint}" stroke="#15171b" stroke-width="1.5"/><path d="M116 118 L98 124 L140 210 L145 195 L160 200 Z" fill="${stripe}" stroke="#15171b" stroke-width="1.5"/>
        <path d="M52 34 C20 30 14 74 50 92 L56 82 C34 70 36 46 54 46 Z M148 34 C180 30 186 74 150 92 L144 82 C166 70 164 46 146 46 Z" fill="url(#tg)"/>
        <path d="M46 22 H154 C154 78 138 112 108 122 V150 H92 V122 C62 112 46 78 46 22 Z" fill="url(#tg)"/>
        <ellipse cx="100" cy="22" rx="54" ry="8" fill="#fff3b0"/><ellipse cx="100" cy="23" rx="46" ry="5" fill="#b8860b"/>
        <path d="M72 150 H128 L136 168 H64 Z" fill="url(#tg)"/>
        <rect x="52" y="168" width="96" height="34" rx="3" fill="url(#tb)"/><rect x="62" y="177" width="76" height="16" rx="2" fill="#ffd75e"/>
        <text x="100" y="189" text-anchor="middle" font-family="Orbitron, Arial Black, sans-serif" font-weight="900" font-size="${extreme ? 6.4 : 9}" fill="#15171b">${extreme ? 'EXTREME CHAMPION' : 'CHAMPION'}</text>
        <path d="M100 44 l8.5 17.5 19 2.6 -13.8 13.2 3.4 19 -17.1 -9.2 -17.1 9.2 3.4 -19 -13.8 -13.2 19 -2.6 Z" fill="#fff8d6" opacity=".9"/>
    </svg>`;
}

// ---------- confetti (a see-through layer over the page; never during a race) ----------
let partyNow = null;
function startParty(seconds, bits) {
    stopParty();
    const cv = document.getElementById('party'); if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = window.innerWidth, h = window.innerHeight, x = cv.getContext('2d');
    cv.width = w * dpr; cv.height = h * dpr; cv.hidden = false;
    const colours = ['#E10600', '#FFB300', '#00E5FF', '#C6FF00', '#F4F6F8', '#D81B60', '#7E57C2'];
    const P = Array.from({ length: bits }, (_, i) => ({ x: Math.random() * w, y: -Math.random() * h * 1.2, vx: (Math.random() - 0.5) * 70, vy: 110 + Math.random() * 170, a: Math.random() * 6, s: 6 + Math.random() * 7, c: colours[i % colours.length] }));
    partyNow = { t: 0, last: performance.now(), raf: 0 };
    const tick = now => {
        if (!partyNow) return;
        const dt = Math.min(0.05, (now - partyNow.last) / 1000); partyNow.last = now; partyNow.t += dt;
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
        if (partyNow.t > seconds) { stopParty(); return; }
        x.globalAlpha = Math.min(1, (seconds - partyNow.t) / 1.5);
        for (const p of P) {
            p.x += (p.vx + Math.sin(partyNow.t * 3 + p.a) * 40) * dt; p.y += p.vy * dt; p.a += dt * 7;
            if (p.y > h + 20 && partyNow.t < seconds - 3) { p.y = -20; p.x = Math.random() * w; }
            x.fillStyle = p.c; x.fillRect(p.x, p.y, p.s, p.s * 0.55 * Math.abs(Math.cos(p.a)) + 2);
        }
        partyNow.raf = requestAnimationFrame(tick);
    };
    partyNow.raf = requestAnimationFrame(tick);
}
function stopParty() {
    if (partyNow) { cancelAnimationFrame(partyNow.raf); partyNow = null; }
    const cv = document.getElementById('party'); if (cv && !cv.hidden) { cv.hidden = true; cv.width = cv.height = 1; }
}
// leaving the championship's screens: the party stops, and so does the fanfare
window.leaveChamp = () => { stopParty(); stopLongSounds(); champFresh = false; champSure = false; champAsk = null; champShown = ''; };   // (champKind stays: a race comes back to the season it belongs to)
document.addEventListener('visibilitychange', () => { if (document.hidden) stopParty(); });

// ---------- starting a race in the season ----------
function champRace() {
    const kind = champKind || 'normal', s = S.load(kind); if (!s || S.finished(s)) { renderChamp(); return; }
    const round = s.results.length, info = S.roundInfo(s, round), entry = circuitOf(s.rounds[round]);
    if (!entry.load) { toast('That circuit could not be found.', 4000); return; }
    loadCircuit(entry).then(data => {
        const mine = FFV.teamIndex(s.team);
        startRace('race', {
            // qualifying, if this season has it: unless its grid for this race is already saved (you left after qualifying,
            // or part-way through the race), in which case the race starts straight from that grid
            quali: s.quali && !s.grid, grid: s.quali && s.grid ? s.grid.order.map(FFV.entryIndex) : null, cars: s.cars === 22 ? 22 : 11,   // (cars: the season's own, whatever the quick race's set-up says)
            onGrid: (order, info) => { const now = S.load(kind); if (now && S.setGrid(now, round, order.map(i => FFV.entryId(i)), info || {})) S.save(now); },
            circuit: data, laps: s.laps, difficulty: s.difficulty, weather: (info && info.weather) || 'sunny', team: mine,
            pits: kind === 'extreme' ? true : opts.pits,   // (the Extreme championship always has its pit stops; a normal season follows "Pit stops: On / Off", the same choice as a quick race)
            champ: {
                round: round + 1, of: s.rounds.length, points: S.POINTS, field: S.grid(s).map(FFV.entryIndex), extreme: kind === 'extreme',
                // at the chequered flag: write the finishing order into the season and save it, there and then
                onFinish: rows => {
                    const now = S.load(kind); if (!now) return;
                    const me = rows.find(r => r.team === mine);
                    if (S.record(now, round, rows.map(r => FFV.entryId(r.team)), { time: me && me.total, best: me && me.best })) S.save(now);
                }
            },
            // back from the race: after the flag, to the result and the tables; given up part-way, to the season so far
            onExit: finished => { champKind = kind; show('champ', finished ? 'after' : 'hub'); }
        });
    }).catch(err => { console.error(err); toast('The race could not load. Check your connection and try again.', 5000); });
}
document.getElementById('champ').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pits) { opts.pits = b.dataset.pits === 'true'; storeSet('pits', opts.pits); renderChamp(); return; }   // (the same "Pit stops: On / Off" as the quick race's and the Settings screen's)
    if (b.dataset.draft) {
        const k = b.dataset.draft; champDraft[k] = k === 'difficulty' ? b.dataset.val : k === 'quali' ? b.dataset.val === 'true' : +b.dataset.val;
        storeSet('champSetup', champDraft); renderChamp(); return;
    }
    switch (b.dataset.champ) {
        case 'tab': champTab = b.dataset.val === 'teams' ? 'teams' : 'drivers'; { const y = window.scrollY; renderChamp(champShown === 'after' ? 'after' : undefined); window.scrollTo(0, y); } break;
        case 'start': { const s = S.newSeason({ team: TEAMS[champDraft.team].id, laps: champDraft.laps, difficulty: champDraft.difficulty, quali: champDraft.quali, extreme: isX(), cars: champDraft.cars }); S.save(s); champFresh = false; champTab = 'drivers'; renderChamp(); window.scrollTo(0, 0); break; }
        case 'keep': champFresh = false; renderChamp(); break;
        // the first screen: open a championship (carry on, or set up a first season); "Start again" asks first
        case 'open': champKind = b.dataset.val === 'extreme' ? 'extreme' : 'normal'; champAsk = null; champFresh = false; champTab = 'drivers'; renderChamp(); window.scrollTo(0, 0); break;
        case 'again': champAsk = b.dataset.val === 'extreme' ? 'extreme' : 'normal'; renderChamp(); break;
        case 'again-no': champAsk = null; renderChamp(); break;
        case 'again-yes': champKind = b.dataset.val === 'extreme' ? 'extreme' : 'normal'; champAsk = null; champFresh = true; renderChamp(); window.scrollTo(0, 0); break;   // (to the set-up screen: the old season is only wiped when the new one is started there)
        case 'new': champSure = true; renderChamp('keep'); break;
        case 'new-no': champSure = false; renderChamp(); break;
        case 'new-yes': champFresh = true; champSure = false; renderChamp(); window.scrollTo(0, 0); break;
        case 'new-now': champFresh = true; renderChamp(); window.scrollTo(0, 0); break;
        case 'hub': renderChamp(); window.scrollTo(0, 0); break;
        case 'final': renderChamp('final'); window.scrollTo(0, 0); break;
        case 'party': { const s = champLoad(); if (s && S.finished(s)) { stopLongSounds(); celebrateSeason(s, S.standings(s).find(r => r.you).pos); } break; }
        case 'race': champRace(); break;
    }
});
