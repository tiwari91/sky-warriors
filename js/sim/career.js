// The career: one pilot's life in the air force. Pure data and rules, no drawing, so bots can live it too.
import { CH1, CH2, CH3 } from "./chapters.js";
import { CH4, CH5, CH6, CH7 } from "./later.js";
import { JOBS } from "./jobs.js";
import { MISSIONS } from "./mission.js";
import { RINGS } from "./jobs/map.js";
import { clamp } from "./rng.js";

export const VERSION = 1, SAVE = "sky.career";
export const STORY = [ ...CH1, ...CH2, ...CH3, ...CH4, ...CH5, ...CH6, ...CH7 ];
export const BARS = [ "skill", "health", "trust", "family" ], BARNAME = { skill: "Skill", health: "Health", trust: "Trust", family: "Family" };
export const RANKS = [
	{ name: "Trainee", age: 22 }, { name: "Flying Officer", age: 23, skill: 30, trust: 45 }, { name: "Flight Lieutenant", age: 25, skill: 42, trust: 50 }, { name: "Squadron Leader", age: 29, skill: 52, trust: 55 }, { name: "Wing Commander", age: 35, skill: 60, trust: 60 }, { name: "Group Captain", age: 41, skill: 80, trust: 74, health: 40 }
];
export const PEOPLE = {
	maa: "Maa", papa: "Papa", teacher: "Virk sir", doctor: "Dr Leela", naina: "Naina", rohan: "Rohan", arjun: "Arjun", kavya: "Kavya", tenzin: "Tenzin", ops: "Meera ma'am", fuel: "Balbir ji", engine: "Iqbal chacha", wso: "Ira", tower: "Lobo", rookie: "Mannu", child: "Chiku"
};
export const HEROES = { aditya: { first: "Aditya", last: "Rawal" }, tara: { first: "Tara", last: "Chauhan" } };
export const CALLS = {
	Baaz: { word: "hawk", why: "Nobody saw you come. Everybody saw you win." }, Bijli: { word: "lightning", why: "You were home before the sound was." }, Toofan: { word: "storm", why: "The trees in the valley still lie flat." }, Makkhan: { word: "butter", why: "The tyres did not notice the landing." }, Shaant: { word: "calm", why: "Your voice on the radio made us sleepy." }, Khatara: { word: "old rattling car", why: "More noise than aeroplane. But you came home!" }
};
export const cleanName = t => String(t || "").replace(/[^\p{L}\p{M} ]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16).trim();

export const other = c => HEROES[c.look === "aditya" ? "tara" : "aditya"].first;
// after: what the last pilot gives to the next one, { bar, plus, from }.
export function newCareer({ look = "aditya", name = "", seed = 1, after = null } = {}) {
	const own = cleanName(name), h = HEROES[look]; const c = { v: VERSION, seed, look, first: own ? own.split(" ")[0] : h.first, last: own ? own.split(" ").slice(1).join(" ") : h.last, call: "", rank: 0, age: 22, skill: 20, health: 85, trust: 40, family: 60, at: STORY[0].id, flags: {}, tries: {}, log: [], partner: "", place: "", flights: [], pics: {}, medals: {}, extra: "", path: "", gift: "", from: "", done: false }; if (after && BARS.includes(after.bar)) { c[after.bar] += Math.min(10, after.plus); c.from = after.from; } return c;
}
// Steps that left the story. A life that was saved there goes on with the step after it.
const GONE = { lowfly: "form", wings: "r1", night: "breath", before: "board", eyes: "call7", work: c => ({ teacher: "teach", captain: "flood" })[c.path] || "work" };
// A life that was saved at the end of an older, shorter story goes on with the next chapter.
export function load(text) {
	try {
		const c = JSON.parse(text); if (c && GONE[c.at]) { c.at = val(GONE[c.at], c); } if (!c || c.v !== VERSION || !HEROES[c.look] || !STORY.some(n => n.id === c.at) || !BARS.every(k => Number.isFinite(c[k]))) { return null; }
		for (const [ k, v ] of [ [ "path", "" ], [ "gift", "" ], [ "from", "" ], [ "flags", {} ], [ "tries", {} ], [ "log", [] ], [ "flights", [] ], [ "pics", {} ], [ "medals", {} ] ]) { c[k] ??= v; }
		if (c.done && c.at !== STORY[STORY.length - 1].id) { c.done = false; next(c); } return c;
	} catch { return null; }
}

const index = c => STORY.findIndex(n => n.id === c.at), val = (x, c) => typeof x === "function" ? x(c) : x;
export const fill = (t, c) => t.replaceAll("{me}", c.first).replaceAll("{age}", c.age).replaceAll("{call}", c.call || c.first).replaceAll("{p}", c.partner ? PEOPLE[c.partner] : "").replaceAll("{t}", other(c));
export const nameOf = (c, who) => who === "hero" ? c.call || c.first : who === "trainee" ? other(c) : PEOPLE[who] || who;
export function add(c, d) { for (const k of BARS) { if (d && d[k]) { c[k] = clamp(c[k] + d[k] * (d[k] > 0 ? clamp((112 - c[k]) / 62, 0.2, 1) : 1), 0, 100); } } }
// The better you are, the harder it is to become even better.
// A happy home gives a quiet start, a neglected one costs focus.
export const calm = c => c.flags.heavy ? -1 : c.family >= 68 ? 1 : c.family < 30 ? -1 : 0;
export const hero = c => ({ id: "hero", name: `${c.first} ${c.last}`.trim(), call: c.call || c.first });

// What is on the screen now. Every text is ready to show.
export function node(c) {
	const n = c.extra === "doctor" ? DOCTOR : STORY[index(c)], lines = l => (val(l, c) || []).map(([ who, mood, text ]) => ({ who, mood, text: fill(text, c) })), text = t => t && fill(val(t, c), c);
	const o = { ...n, place: val(n.place, c), title: text(n.title), cast: val(n.cast, c), pic: text(n.pic), lines: lines(n.lines) };
	if (n.choices) { o.choices = val(n.choices, c).map(q => ({ ...q, text: fill(q.text, c), note: text(q.note), say: lines(q.say), hints: BARS.filter(k => q.do && q.do[k]).map(k => ({ bar: k, up: q.do[k] > 0, big: Math.abs(q.do[k]) >= 8 })) })); }
	if (n.mission) { const M = MISSIONS[n.mission]; o.jet = n.jet || M.jet; o.theme = M.theme; o.again = c.tries[n.id] || 0; o.pilot = hero(c); o.plan = val(n.plan, c); } else if (n.kind === "flight") { o.task = { ...val(n.task, c), id: n.id, pilot: hero(c), look: c.look, skill: c.skill, calm: calm(c), tired: c.health < 40 ? 0.7 : c.health < 60 ? 0.35 : 0 }; o.jet = val(n.jet, c) || "tejas"; o.again = c.tries[n.id] || 0; }
	if (n.kind === "job") { o.again = c.tries[n.id] || 0; o.job = { ...val(n.setup, c), id: n.job, seed: c.seed + n.job.length + o.again * 11 }; o.aim = JOBS[n.job].aim; }
	const D = DUTIES[c.flags.duty]; if (D && D.at.includes(n.id) && o.lines.length < 4) { o.lines.push({ who: D.line[0], mood: D.line[1], text: fill(D.line[2], c) }); }
	if (n.kind === "rank") { o.rank = RANKS[n.to]; o.needs = [ [ "Years", Math.max(c.age, o.rank.age), o.rank.age ], [ "Skill", Math.round(c.skill), o.rank.skill ], [ "Trust", Math.round(c.trust), o.rank.trust ] ]; o.late = c.skill < o.rank.skill || c.trust < o.rank.trust; }
	if (n.kind === "board") { const R = RANKS[5]; o.rank = R; o.needs = [ [ "Skill", Math.round(c.skill), R.skill ], [ "Trust", Math.round(c.trust), R.trust ], [ "Health", Math.round(c.health), R.health ] ]; o.chosen = o.needs.every(([ , a, b ]) => a >= b); }
	if (n.kind === "call") { o.word = CALLS[c.call].word; o.why = CALLS[c.call].why; }
	return o;
}
// The next promotion, for the small line next to the bars.
export const goal = c => { const r = c.path || c.flags.chosen !== undefined ? null : RANKS[c.rank + 1]; return r && { name: r.name, skill: r.skill, trust: r.trust, health: r.health || 0, ready: c.skill >= r.skill && c.trust >= r.trust }; };
// Chapter 3 is lived far from home. Everything else happens at Kite Hill.
export const away = c => c.place && c.rank < 3 ? c.place : "";
function next(c) {
	let i = index(c) + 1; while (i < STORY.length && (STORY[i].when && !STORY[i].when(c) || STORY[i].skip && STORY[i].skip(c))) { i++; }
	if (i >= STORY.length) { c.done = true; return; } c.at = STORY[i].id; const n = STORY[i]; c.age = Math.max(c.age + (n.years || 0), val(n.age, c) || 0);
	if (c.health < 35) { c.extra = "doctor"; }      // too weak to fly: the doctor keeps you on the ground for a while
}
const DOCTOR = { id: "doctor", kind: "scene", place: "clinic", title: "Grounded for a while", cast: [ "hero:sit:suit", "doctor:board" ], lines: [ [ "doctor", "sad", "{me}, your body is tired. No flying until it says yes." ], [ "hero", "sad", "How long, doctor?" ] ],
	choices: [ { text: "Rest properly, at home", do: { health: 40, family: 8, trust: -2 }, say: [ [ "doctor", "happy", "Good. Sleep, walk, eat. In that order, and again." ] ] }, { text: "Rest a little, help in the office", do: { health: 26, trust: 5 }, say: [ [ "doctor", "calm", "Sitting is allowed. Coffee after six is not." ] ] } ] };

// The player finished a scene (with choice number i), a breath test, a flight or a promotion card.
export function choose(c, i = 0) {
	const n = node(c), q = n.choices && n.choices[i]; if (q) { add(c, q.do); duty(c, n, (t, k) => add(c, k)); if (q.set) { q.set(c); } if (n.id !== "doctor") { c.log.push([ n.id, i ]); } }
	if (c.extra) { c.extra = ""; return n; } next(c); return n;
}
export function breathed(c, r) { const n = node(c); c.flags[n.id] = r.ok; add(c, r.ok ? { skill: 3, trust: 2 } : { health: -2 }); next(c); return r.ok; }
export function boarded(c) { const n = node(c); c.flags.chosen = n.chosen; next(c); return n; }
export function promoted(c) {
	const n = node(c); if (n.late) { c.age = Math.max(c.age, n.rank.age) + 1; c.flags.waited = (c.flags.waited || 0) + 1; c.skill = Math.max(c.skill, n.rank.skill); c.trust = Math.max(c.trust, n.rank.trust); } else { c.age = Math.max(c.age, n.rank.age); }
	c.rank = n.to; add(c, { health: 5, family: -5 }); next(c); return n;      // years away from home
}
// The second job of every young pilot. It comes back later: a line in the briefing and something good after it.
export const DUTIES = {
	tea: { at: [ "drop", "storm", "refuel" ], line: [ "fuel", "happy", "The tea club sent a thermos, {call}. Forty cups. One has your name." ], after: [ "The thermos of your tea club kept you awake", { health: 5, trust: 2 } ] },
	garden: { at: [ "wedding" ], line: [ "naina", "happy", "The flowers are from YOUR garden? At an air base? Now I am curious." ], after: [ "", { family: 5 } ] },
	maps: { at: [ "drop", "storm", "refuel" ], line: [ "ops", "happy", "Your old map room sent the best chart of this place, {call}." ], after: [ "You knew the way before you saw it", { skill: 4 } ] },
	tools: { at: [ "drop", "storm", "refuel" ], line: [ "engine", "happy", "My boys remember who did their papers. They checked your jet twice." ], after: [ "Your old technicians had looked at every screw", { trust: 4 } ] }
};
const duty = (c, n, say) => { const D = DUTIES[c.flags.duty]; if (D && D.at.includes(n.id) && !c.flags.paid) { c.flags.paid = true; say(...D.after); } };
// A job on the ground is over, or skipped: then somebody else did it, and nothing changes.
export function did(c, r) {
	const n = node(c), notes = [], say = (text, k = {}) => { notes.push({ text: fill(text, c), bars: Object.entries(k).map(([ b, v ]) => ({ bar: b, up: v > 0 })) }); add(c, k); };
	// An exam can go wrong once. The second time the story goes on in any case.
	if (n.pass && r.grade < n.pass && !r.skip) { const t = c.tries[n.id] = (c.tries[n.id] || 0) + 1; say(...n.fail(r, t)); if (t < 2) { return { ok: false, job: true, notes, r }; } } else if (r.skip) { say(n.other); } else { say(...val(n.marks[r.grade], r)); } if (n.after) { n.after(c, r); } next(c); return { ok: true, job: true, notes, r };
}
// A flight changes the pilot. Returns what the card after it shows.
export function flown(c, r) {
	const n = node(c); if (n.mission) { return sortie(c, n, r); } const t = c.tries[n.id] = (c.tries[n.id] || 0) + 1, test = n.pass ? n.pass(r) : { ok: true }, notes = [];
	const say = (text, k = {}) => { notes.push({ text, bars: Object.entries(k).map(([ b, v ]) => ({ bar: b, up: v > 0 })) }); add(c, k); };
	if (n.lesson) {
		say(test.text, test.ok ? t === 1 ? { skill: 5, trust: 3 } : { skill: 3 } : { skill: 1 }); if (r.eject) { say("The parachute worked. The jet did not", { health: -8 }); } else if (r.crashes) { say(`${r.crashes} repair${r.crashes > 1 ? "s" : ""} for Iqbal chacha`, { health: -2 }); }
	add(c, { health: -2 }); } else {
		add(c, { health: -6 }); if (r.of) { const all = Math.min(r.killed, r.of); say(`${all} of ${r.of} drones stopped`, all === r.of ? { skill: 7, trust: 7 } : all ? { skill: 4, trust: 3 } : { trust: -4 }); }
		if (n.id === "wing") { if (r.saved) { say("Tenzin is alive. The order is broken", { family: 5, trust: -9 }); } else if (r.broke) { say("You broke the order, and Tenzin had to jump", { trust: -9 }); } else { say("You obeyed. Tenzin jumped into the storm", { trust: 4, family: -3 }); } }
		if (n.id === "search") { say(r.sight ? "Orange smoke, and a waving man" : "No smoke. The helicopter goes on", r.sight ? { trust: 9, family: 3 } : { health: -2 }); }
		if (c.flags.route && n.id === "first") { say(`Your own line: ${r.rings} of ${RINGS.length} rings`, r.rings >= 4 ? { skill: 3 } : {}); }
		if (r.dodged) { say("Fooled the missile", { skill: 3 }); }
		if (r.q >= 0) { say(r.grass ? "Landed on the grass" : [ "Bumpy landing", "Good landing", "Butter landing" ][r.q], r.q === 2 ? { skill: 3 } : r.q === 1 ? { skill: 2 } : { health: -2 }); }
		if (r.eject) { say("Ejected, and walked home with a parachute", { health: -16, trust: -4 }); } else if (r.crashes) { say(`${r.crashes} jet${r.crashes > 1 ? "s" : ""} to repair`, { health: -4 * r.crashes, trust: -2 * r.crashes }); }
		if (r.strain > 14) { say("Many hard turns. Your back complains", { health: -6 }); } if (r.under > 1) { say("Two bridges from below. The tower counted", { trust: -1, skill: 2 }); }
	}
	c.flights.push({ id: n.id, killed: r.killed, q: r.q, crashes: r.crashes, eject: r.eject, low: Math.round(r.low), quick: Math.round(r.quick), under: r.under, score: r.score });
	const ok = test.ok || t >= 3; if (ok) { c.flags.heavy = false; if (!test.ok) { say("Third time. Virk sir calls it a pass, and looks away"); } if (n.after) { n.after(c, r); } next(c); } return { ok, notes, r };
}
// The same missions as on the board. The medal is the report: it brings Skill and Trust, and those decide about promotions.
// A lost mission does not end anything. You may try again, or go on with a weaker report.
const REPORT = [ null, [ "Bronze. Done, and that counts", { skill: 3, trust: 3 } ], [ "Silver. Very neat flying", { skill: 5, trust: 5 } ], [ "Gold. Laddoos for everybody", { skill: 8, trust: 8 } ] ];
function sortie(c, n, r) {
	c.tries[n.id] = (c.tries[n.id] || 0) + 1; const M = MISSIONS[n.mission], notes = [], say = (text, k = {}) => { notes.push({ text, bars: Object.entries(k).map(([ b, v ]) => ({ bar: b, up: v > 0 })) }); add(c, k); }, hits = r.hits; add(c, { health: -3 });
	if (r.home) { say(...REPORT[r.medal]); c.medals[n.mission] = Math.max(c.medals[n.mission] || 0, r.medal); if (n.gain) { say(...n.gain); } duty(c, n, say); } else { say(r.why || "The jet did not come home. You did", {}); } if (hits > 0) { say(`${hits} hit${hits > 1 ? "s" : ""} to repair for Iqbal chacha`, { health: -2 * hits }); }
	c.flights.push({ id: n.id, mission: n.mission, medal: r.medal, best: r.best }); const line = r.home ? n.won : n.lost; if (r.home) { c.flags.heavy = false; if (n.after) { n.after(c, r); } next(c); } return { ok: r.home, mission: M.name, medal: r.medal, rows: r.rows, line: line && { who: line[0], text: fill(line[1], c) }, choice: !r.home, notes, r };
}
export function goOn(c) { const n = node(c); if (!n.mission || !c.tries[n.id]) { return false; } add(c, { trust: -5, skill: 1 }); c.flags.weak = (c.flags.weak || 0) + 1; c.flags.heavy = false; next(c); return true; }
export function callFor(r) {
	if (r.eject || r.crashes >= 2 || r.killed === 0) { return "Khatara"; } if (r.killed === r.of && r.dodged && r.q === 2 && r.crashes === 0 && r.low >= 18) { return "Baaz"; }
	if (r.low > 35 || r.strain > 20) { return "Toofan"; } if (r.quick > 45) { return "Bijli"; } return r.q === 2 ? "Makkhan" : "Shaant";
}

// The medical test: breathe so that the ball stays between the lines.
export class Breath {
	constructor({ easy = false, tired = false } = {}) { this.y = 0.3; this.v = 0; this.t = -1.5; this.good = 0; this.len = 13; this.half = easy ? 0.17 : tired ? 0.105 : 0.13; this.over = null; }
	get mid() { const t = Math.max(0, this.t); return 0.5 + 0.2 * Math.sin(t * 0.75) + 0.07 * Math.sin(t * 1.9); }
	step(dt, hold) { if (this.over) { return; } this.t += dt; this.v += ((hold ? 1.25 : -1.05) - this.v * 1.6) * dt; this.y += this.v * dt; if (this.y < 0.03 || this.y > 0.97) { this.y = clamp(this.y, 0.03, 0.97); this.v = 0; } this.inside = Math.abs(this.y - this.mid) < this.half; if (this.t > 0 && this.inside) { this.good += dt; } if (this.t >= this.len) { this.over = { part: this.good / this.len, ok: this.good / this.len >= 0.55 }; } }
}

// How it all ends. Four ways of work, and what home looks like.
export const ENDINGS = {
	captain: { title: "The Group Captain", text: "Six hundred people salute. You still ask each one if they ate." }, teacher: { title: "The Teacher", text: "Two hundred pilots learned the word DOWN from you. All of them came home." },
	rebel: { title: "The One Who Broke the Order", text: "The file has one bad page. Tenzin framed a copy of it for his tea stall." }, desk: { title: "The Guardian of the Tyres", text: "Nobody wrote a song about you. For twelve years, nobody had to jump." }
};
export function ending(c) {
	const id = c.path === "captain" ? "captain" : c.flags.broke && c.flags.tenzin === "saved" && (c.path === "teacher" || c.trust < 60) ? "rebel" : c.path === "desk" ? "desk" : "teacher", p = c.partner && c.flags.married ? PEOPLE[c.partner] : "";
	const home = c.family >= 60 ? p ? `At home ${p} has put the kettle on, and Chiku asks for the old story again.` : "On Sundays the whole family comes, and the roof still leaks in one place." : c.family >= 32 ? p ? `${p} says: now I will finally meet you.` : "The phone rings on Sundays. You pick it up before the second ring." : "The house is quiet. You learn the neighbours' names. It is not too late.";
	const best = BARS.reduce((a, b) => c[b] > c[a] ? b : a), plus = 4 + Math.round((c.skill + c.health + c.trust + c.family) / 80) + (c.flags.pupil === 3 ? 2 : 0); return { id, ...ENDINGS[id], home, best, after: { bar: c.gift || "skill", plus, from: c.call || c.first } };
}
