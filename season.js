// Formula for Victory: the championship's rules and record-keeping (no screens here: see championship.js for those).
//
// A season is one race on each of six circuits (ROUNDS). Points go to the top ten in each race (nothing for 11th). The same eleven teams and drivers
// (teams.js) race all season; you drive for one of them. The season is saved on the device after every race under
// 'ffv_champ', so you can stop and carry on another day.
//
// TWENTY-TWO CARS: a season can be begun with two cars a team ("Cars on the grid: 22" on its set-up screen). It then
// has cars: 22 in its record, and every list of cars in it (a race's order, a grid) has 22 ids: a team's first car goes
// by the team's id, as always, and its second car by that id with '~2' on the end (see teams.js). You always drive your
// team's first car, so 'team' is still your own id. A season with no 'cars' line is an eleven-car one: every season
// saved before this was added, and every eleven-car season since, is read and written exactly as before. The drivers'
// table then has 22 rows, and the teams' table adds up each team's two cars (teamStandings).
//
// What is saved: { v, team, laps, difficulty, rounds: [circuit ids], results: [{ circuit, order: [team ids, winner
// first], time, best }], started, celebrated, quali, grid }. quali: true if the season has qualifying before each race.
// grid: { round, order: [team ids, pole first] }, the grid that qualifying set for the NEXT race (kept so that leaving
// after qualifying, or part-way through that race, does not lose your place; it is dropped once the race is recorded). The points and the tables are never saved: they are always worked out again from the
// finishing orders, so they cannot get out of step. A race only counts once its finishing order has been recorded (at
// the chequered flag); a race you leave part-way was never recorded, so it simply starts again.
//
// THE EXTREME CHAMPIONSHIP is a second, longer season with rules of its own: a race on EVERY circuit in the game (the
// list in circuits/index.js, handed over by app.js with setCircuits: add a circuit there and every NEW extreme season
// has it, as Singapore, Spa, São Paulo, Australia, Austria, Bahrain, Qatar, Hungary, Canada, Barcelona, China, Austin, Mexico City, Miami, Abu Dhabi, Baku, the Netherlands and Madrid were: the normal season stays the six below) and ten laps in every race. It is saved apart, under 'ffv_champX', as the same kind of record with
// extreme: true, so a normal season and an extreme one can both be in progress. Like a normal season it keeps the
// races it was begun with. load(), clear() and so on take the kind, 'normal' (if left out) or 'extreme'; save(s) puts
// a season back where it belongs. A normal season's record, and its key, are exactly as they always were.
'use strict';
(function () {
    const FFV = window.FFV, VERSION = 1, KEY = 'ffv_champ', KEY_X = 'ffv_champX', X_LAPS = 10;
    const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
    // The order of the season: the fastest, simplest circuit first, a night race by the sea in the middle, the tight
    // streets later, and the night race through the city of lights to finish.
    // The weather is only for looks (the car grips just the same): a grey day in England, a wet one in Japan.
    // A season that was begun before a circuit was added keeps the races it began with (see check): it is never
    // made longer part-way through, so a finished season stays finished and its champion stays champion.
    const ROUNDS = [
        { circuit: 'monza', weather: 'sunny' }, { circuit: 'silverstone', weather: 'cloudy' }, { circuit: 'suzuka', weather: 'rain' },
        { circuit: 'jeddah', weather: 'sunny' }, { circuit: 'monaco', weather: 'sunny' }, { circuit: 'lasvegas', weather: 'sunny' }
    ];
    const LAPS = [2, 3, 5], DIFFICULTIES = ['easy', 'medium', 'hard'];
    // PIT STOPS YOU MUST MAKE (Stage 14; every kind of race uses this one table: see PIT STOPS in race.js). The laps on
    // which a race of this many laps has a pit stop: 5 laps, one stop on lap 3; 10 laps, stops on laps 3 and 7; under 5
    // laps, none. (Any other length: one stop half-way from 5 laps, two from 8, about a third and two thirds of the way.)
    const PIT_LAPS = { 5: [3], 10: [3, 7] };
    const pitLaps = laps => PIT_LAPS[laps] || (!(laps >= 5) ? [] : laps < 8 ? [Math.ceil(laps / 2)] : [Math.round(laps * 0.3), Math.round(laps * 0.7)]);
    // what that means in words, for the set-up screens ('' for a race too short to have any)
    const pitWords = laps => { const p = pitLaps(laps); return !p.length ? '' : p.length === 1 ? `one pit stop, on lap ${p[0]}` : `${['', 'one', 'two', 'three', 'four'][p.length] || p.length} pit stops, on laps ${p.slice(0, -1).join(', ')} and ${p[p.length - 1]}`; };
    const ids = s => FFV.entryIds(s && s.cars);   // (every car in this season: 11 ids, or 22)
    // every circuit in the game (ids), once app.js has loaded the list; until then, only the ones named above are known
    let allCircuits = null;
    const okId = id => typeof id === 'string' && /^[a-z0-9_-]{1,24}$/.test(id);
    function setCircuits(list) { const got = (Array.isArray(list) ? list : []).filter(c => c && !c.soon && okId(c.id)).map(c => c.id); if (got.length) allCircuits = got; }
    // an extreme season's races: the normal season's, in its order, then every other circuit in the game, in the list's order
    const extremeRounds = () => { const usual = ROUNDS.map(r => r.circuit), all = allCircuits || usual; return [...usual.filter(c => all.includes(c)), ...all.filter(c => !usual.includes(c))]; };
    const kindOf = s => s && s.extreme === true ? 'extreme' : 'normal', keyOf = kind => kind === 'extreme' ? KEY_X : KEY;

    function newSeason({ team, laps, difficulty, quali, extreme, cars }) {
        const s = { v: VERSION, team: ids().includes(team) ? team : ids()[0], laps: extreme ? X_LAPS : LAPS.includes(laps) ? laps : 3, difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : 'easy',
            quali: quali === true,   // (a season saved before qualifying existed has none: every race starts from the back, as it always did)
            rounds: extreme ? extremeRounds() : ROUNDS.map(r => r.circuit), results: [], started: Date.now() };
        if (extreme) s.extreme = true;   // (a normal season's record has no such line: it is saved exactly as before)
        if (FFV.gridSize(cars) === 22) s.cars = 22;   // (nor has an eleven-car season this one)
        return s;
    }
    // Check a saved season, and mend it if it can be mended. Anything that is not a season at all gives null; a season
    // from an older version, or with a damaged race in it, keeps every good race up to the first bad one.
    function check(s, kind = 'normal') {
        if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
        const extreme = kind === 'extreme';
        const all = ids(s), team = Number.isInteger(s.team) && FFV.TEAMS[s.team] ? FFV.TEAMS[s.team].id : s.team;   // (a number: the team's place in the list)
        if (!ids().includes(team)) return null;
        const out = newSeason({ team, laps: +s.laps, difficulty: s.difficulty, quali: s.quali, extreme, cars: s.cars });
        if (Number.isFinite(s.started)) out.started = s.started;
        // (an extreme season may race on any circuit in the game; before the list of circuits has loaded, its own races
        // are taken on trust, so that a circuit the list would have named is never dropped from a saved season)
        const usual = ROUNDS.map(r => r.circuit), circuits = !extreme ? usual : allCircuits ? [...new Set([...usual, ...allCircuits])] : Array.isArray(s.rounds) ? s.rounds.filter(okId) : usual;
        // (a saved season keeps its own list of races, in its own order: one begun when there were five circuits is still
        // five races long. Only circuits we still have count; a save with no list at all gets today's full season.)
        // (a race already run stays in the list even if its circuit has since left the game, so its result and its points,
        // and everything after it, stay where they were: the results are matched to the races by their place in the list)
        const ran = Array.isArray(s.results) ? s.results.length : 0;
        if (Array.isArray(s.rounds)) { const kept = s.rounds.filter((c, i) => okId(c) && (circuits.includes(c) || i < ran) && s.rounds.indexOf(c) === i); if (kept.length) out.rounds = kept; }
        if (Array.isArray(s.results)) {
            for (let i = 0; i < s.results.length && i < out.rounds.length; i++) {
                const r = s.results[i], order = r && Array.isArray(r.order) ? r.order.filter((id, k) => all.includes(id) && r.order.indexOf(id) === k) : null;
                if (!order || !order.length) break;
                for (const id of all) if (!order.includes(id)) order.push(id);   // (anyone missing from the list is put at the back)
                out.results.push({ circuit: out.rounds[i], order, time: Number.isFinite(r.time) ? r.time : null, best: Number.isFinite(r.best) ? r.best : null });
            }
        }
        if (s.celebrated === true && out.results.length >= out.rounds.length) out.celebrated = true;   // (the champion's party has been seen)
        // a saved grid only counts if it is for the very next race and lists every team exactly once
        const g = s.grid;
        if (out.quali && g && typeof g === 'object' && g.round === out.results.length && out.results.length < out.rounds.length && Array.isArray(g.order) && g.order.length === all.length && all.every(id => g.order.includes(id)))
            out.grid = { round: g.round, order: g.order.slice(), time: Number.isFinite(g.time) ? g.time : null, skipped: g.skipped === true };
        return out;
    }
    function load(kind = 'normal') { try { return check(JSON.parse(localStorage.getItem(keyOf(kind))), kind); } catch (e) { return null; } }
    function save(s) { try { localStorage.setItem(keyOf(kindOf(s)), JSON.stringify(s)); return true; } catch (e) { return false; } }
    function clear(kind = 'normal') { try { localStorage.removeItem(keyOf(kind)); } catch (e) { /* storage unavailable */ } }

    const finished = s => s.results.length >= s.rounds.length;
    const roundInfo = (s, i) => ROUNDS.find(r => r.circuit === s.rounds[i]) || null;
    const pointsFor = place => POINTS[place] || 0;   // place: 0 for the winner

    // Write down a race's finishing order (team ids, winner first). It only ever fills in the NEXT race of the season:
    // asked twice for the same race, or for the wrong one, it changes nothing. Returns true if it was recorded.
    function record(s, round, order, extra = {}) {
        if (round !== s.results.length || finished(s)) return false;
        const all = ids(s), clean = (order || []).filter((id, k) => all.includes(id) && order.indexOf(id) === k);
        if (!clean.length) return false;
        for (const id of all) if (!clean.includes(id)) clean.push(id);
        s.results.push({ circuit: s.rounds[round], order: clean, time: Number.isFinite(extra.time) ? extra.time : null, best: Number.isFinite(extra.best) ? extra.best : null });
        delete s.grid;   // (that race's grid has done its job)
        return true;
    }
    // The table after 'upto' races (all of them, if not given). Level on points? Whoever has more wins is ahead, then more
    // second places, and so on; still level, whoever did better in the latest race.
    function standings(s, upto = s.results.length) {
        const list = ids(s), rows = list.map(id => ({ id, pts: 0, places: [], count: new Array(list.length).fill(0), last: 99 }));
        const by = Object.fromEntries(rows.map(r => [r.id, r]));
        s.results.slice(0, upto).forEach(res => res.order.forEach((id, place) => { const r = by[id]; if (!r) return; r.pts += pointsFor(place); r.places.push(place + 1); r.count[place]++; r.last = place; }));
        rows.sort((a, b) => {
            if (b.pts !== a.pts) return b.pts - a.pts;
            for (let k = 0; k < a.count.length; k++) if (a.count[k] !== b.count[k]) return b.count[k] - a.count[k];
            return a.last - b.last || list.indexOf(a.id) - list.indexOf(b.id);
        });
        rows.forEach((r, i) => { r.pos = i + 1; r.wins = r.count[0]; r.you = r.id === s.team; });
        return rows;
    }
    // ... and the same table with how many places each driver has gone up (move > 0) or down since the race before, and
    // the points they scored in the latest race
    function standingsWithMoves(s) {
        const now = standings(s), n = s.results.length;
        const before = n > 1 ? Object.fromEntries(standings(s, n - 1).map(r => [r.id, r.pos])) : null, latest = n ? s.results[n - 1].order : [];
        now.forEach(r => { r.move = before ? before[r.id] - r.pos : 0; r.gained = n ? pointsFor(latest.indexOf(r.id)) : 0; });
        return now;
    }
    // The teams' table of a twenty-two car season: each team's two cars added together. Each row: id (the team's),
    // pts, scored (its points in each race run), wins, pos, you, and move and gained as in the drivers' table. Level on
    // points: more wins, then the better best finish, then the list's order. (An eleven-car season has no need of it:
    // its teams' table is its drivers' table.)
    function teamStandings(s, upto = s.results.length) {
        const rows = FFV.TEAMS.map((t, i) => ({ id: t.id, i, pts: 0, scored: [], wins: 0, best: 99 })), by = Object.fromEntries(rows.map(r => [r.id, r]));
        s.results.slice(0, upto).forEach((res, k) => { for (const r of rows) r.scored[k] = 0; res.order.forEach((id, place) => { const r = by[FFV.teamIdOf(id)]; if (!r) return; const p = pointsFor(place); r.pts += p; r.scored[k] += p; if (place === 0) r.wins++; if (place < r.best) r.best = place; }); });
        rows.sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.best - b.best || a.i - b.i);
        rows.forEach((r, i) => { r.pos = i + 1; r.you = r.id === s.team; });
        return rows;
    }
    function teamStandingsWithMoves(s) {
        const now = teamStandings(s), n = s.results.length, before = n > 1 ? Object.fromEntries(teamStandings(s, n - 1).map(r => [r.id, r.pos])) : null;
        now.forEach(r => { r.move = before ? before[r.id] - r.pos : 0; r.gained = n ? r.scored[n - 1] : 0; });
        return now;
    }
    // The starting grid for the rivals in a championship race (team ids, front of the grid first): the drivers with more
    // 'pace' usually start nearer the front, with enough luck mixed in that every race, and every season, is different.
    // You always start at the back, as in a single race.
    function grid(s, rand = Math.random) {
        return ids(s).map(FFV.entryById).filter(t => t.id !== s.team).map(t => ({ id: t.id, score: t.pace + (rand() - 0.5) * 0.9 })).sort((a, b) => b.score - a.score).map(t => t.id);
    }

    // Qualifying has set the grid for race 'round' (team ids, pole first): remembered, for that race only.
    function setGrid(s, round, order, extra = {}) {
        const all = ids(s);
        if (!s.quali || round !== s.results.length || finished(s) || !Array.isArray(order) || order.length !== all.length || !all.every(id => order.includes(id))) return false;
        s.grid = { round, order: order.slice(), time: Number.isFinite(extra.time) ? extra.time : null, skipped: extra.skipped === true };
        return true;
    }
    FFV.pitLaps = pitLaps; FFV.pitWords = pitWords;
    FFV.season = { VERSION, KEY, KEY_X, X_LAPS, POINTS, ROUNDS, LAPS, DIFFICULTIES, setCircuits, extremeRounds, kindOf, newSeason, check, load, save, clear, finished, roundInfo, pointsFor, record, standings, standingsWithMoves, teamStandings, teamStandingsWithMoves, grid, setGrid };
})();
