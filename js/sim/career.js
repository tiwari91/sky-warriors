// The career: one pilot's life in the air force. Pure data and rules, no drawing, so bots can live it too.
import { CH1, CH2, CH3 } from "./chapters.js";
import { clamp } from "./rng.js";

export const VERSION = 1, SAVE = "sky.career";
export const STORY = [ ...CH1, ...CH2, ...CH3 ];
export const BARS = [ "skill", "health", "trust", "family" ], BARNAME = { skill: "Skill", health: "Health", trust: "Trust", family: "Family" };
export const RANKS = [
	{ name: "Trainee", age: 22 }, { name: "Flying Officer", age: 23, skill: 30, trust: 45 }, { name: "Flight Lieutenant", age: 25, skill: 42, trust: 50 }, { name: "Squadron Leader", age: 29, skill: 56, trust: 58 }
];
export const PEOPLE = {
	maa: "Maa", papa: "Papa", teacher: "Virk sir", doctor: "Dr Leela", naina: "Naina", rohan: "Rohan", arjun: "Arjun", kavya: "Kavya", tenzin: "Tenzin", ops: "Meera ma'am", fuel: "Balbir ji", engine: "Iqbal chacha", wso: "Ira", tower: "Lobo"
};
export const HEROES = { aditya: { first: "Aditya", last: "Rawal" }, tara: { first: "Tara", last: "Chauhan" } };
export const CALLS = {
	Baaz: { word: "hawk", why: "Nobody saw you come. Everybody saw you win." }, Bijli: { word: "lightning", why: "You were home before the sound was." }, Toofan: { word: "storm", why: "The trees in the valley still lie flat." }, Makkhan: { word: "butter", why: "The tyres did not notice the landing." }, Shaant: { word: "calm", why: "Your voice on the radio made us sleepy." }, Khatara: { word: "old rattling car", why: "More noise than aeroplane. But you came home!" }
};
export const cleanName = t => String(t || "").replace(/[^\p{L}\p{M} ]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16).trim();

export function newCareer({ look = "aditya", name = "", seed = 1 } = {}) {
	const own = cleanName(name), h = HEROES[look]; return { v: VERSION, seed, look, first: own ? own.split(" ")[0] : h.first, last: own ? own.split(" ").slice(1).join(" ") : h.last, call: "", rank: 0, age: 22, skill: 20, health: 85, trust: 40, family: 60, at: STORY[0].id, flags: {}, tries: {}, log: [], partner: "", place: "", flights: [], pics: {}, extra: "", done: false };
}
export function load(text) { try { const c = JSON.parse(text); return c && c.v === VERSION && HEROES[c.look] && STORY.some(n => n.id === c.at) && BARS.every(k => Number.isFinite(c[k])) ? c : null; } catch { return null; } }

const index = c => STORY.findIndex(n => n.id === c.at), val = (x, c) => typeof x === "function" ? x(c) : x;
export const fill = (t, c) => t.replaceAll("{me}", c.first).replaceAll("{age}", c.age).replaceAll("{call}", c.call || c.first).replaceAll("{p}", c.partner ? PEOPLE[c.partner] : "");
export function add(c, d) { for (const k of BARS) { if (d && d[k]) { c[k] = clamp(c[k] + d[k], 0, 100); } } }
// A happy home gives a quiet start, a neglected one costs focus.
export const calm = c => c.flags.heavy ? -1 : c.family >= 68 ? 1 : c.family < 30 ? -1 : 0;
export const hero = c => ({ id: "hero", name: `${c.first} ${c.last}`.trim(), call: c.call || c.first });

// What is on the screen now. Every text is ready to show.
export function node(c) {
	const n = c.extra === "doctor" ? DOCTOR : STORY[index(c)], lines = l => (val(l, c) || []).map(([ who, mood, text ]) => ({ who, mood, text: fill(text, c) })), text = t => t && fill(val(t, c), c);
	const o = { ...n, place: val(n.place, c), title: text(n.title), cast: val(n.cast, c), pic: text(n.pic), lines: lines(n.lines) };
	if (n.choices) { o.choices = n.choices.map(q => ({ ...q, text: fill(q.text, c), note: text(q.note), say: lines(q.say), hints: BARS.filter(k => q.do && q.do[k]).map(k => ({ bar: k, up: q.do[k] > 0, big: Math.abs(q.do[k]) >= 8 })) })); }
	if (n.kind === "flight") { o.task = { ...val(n.task, c), id: n.id, pilot: hero(c), look: c.look, skill: c.skill, calm: calm(c), tired: c.health < 40 ? 0.7 : c.health < 60 ? 0.35 : 0 }; o.jet = val(n.jet, c) || "cheel"; o.again = c.tries[n.id] || 0; }
	if (n.kind === "rank") { o.rank = RANKS[n.to]; o.needs = [ [ "Years", Math.max(c.age, o.rank.age), o.rank.age ], [ "Skill", Math.round(c.skill), o.rank.skill ], [ "Trust", Math.round(c.trust), o.rank.trust ] ]; o.late = c.skill < o.rank.skill || c.trust < o.rank.trust; }
	if (n.kind === "call") { o.word = CALLS[c.call].word; o.why = CALLS[c.call].why; }
	return o;
}
// The next promotion, for the small line next to the bars.
export const goal = c => { const r = RANKS[c.rank + 1]; return r && { name: r.name, skill: r.skill, trust: r.trust, ready: c.skill >= r.skill && c.trust >= r.trust }; };
function next(c) {
	let i = index(c) + 1; while (i < STORY.length && STORY[i].when && !STORY[i].when(c)) { i++; }
	if (i >= STORY.length) { c.done = true; return; } c.at = STORY[i].id;
	if (c.health < 25) { c.extra = "doctor"; }      // too weak to fly: the doctor keeps you on the ground for a while
}
const DOCTOR = { id: "doctor", kind: "scene", place: "clinic", title: "Grounded for a while", cast: [ "hero:sit:suit", "doctor:board" ], lines: [ [ "doctor", "sad", "{me}, your body is tired. No flying until it says yes." ], [ "hero", "sad", "How long, doctor?" ] ],
	choices: [ { text: "Rest properly, at home", do: { health: 40, family: 8, trust: -2 }, say: [ [ "doctor", "happy", "Good. Sleep, walk, eat. In that order, and again." ] ] }, { text: "Rest a little, help in the office", do: { health: 26, trust: 5 }, say: [ [ "doctor", "calm", "Sitting is allowed. Coffee after six is not." ] ] } ] };

// The player finished a scene (with choice number i), a breath test, a flight or a promotion card.
export function choose(c, i = 0) {
	const n = node(c), q = n.choices && n.choices[i]; if (q) { add(c, q.do); if (q.set) { q.set(c); } if (n.id !== "doctor") { c.log.push([ n.id, i ]); } }
	if (c.extra) { c.extra = ""; return n; } next(c); return n;
}
export function breathed(c, r) { const n = node(c); c.flags[n.id] = r.ok; add(c, r.ok ? { skill: 3, trust: 2 } : { health: -2 }); next(c); return r.ok; }
export function promoted(c) {
	const n = node(c); if (n.late) { c.age = Math.max(c.age, n.rank.age) + 1; c.flags.waited = (c.flags.waited || 0) + 1; c.skill = Math.max(c.skill, n.rank.skill); c.trust = Math.max(c.trust, n.rank.trust); } else { c.age = Math.max(c.age, n.rank.age); }
	c.rank = n.to; add(c, { health: 5, family: -6 }); next(c); return n;      // years away from home
}
// A flight changes the pilot. Returns what the card after it shows.
export function flown(c, r) {
	const n = node(c), t = c.tries[n.id] = (c.tries[n.id] || 0) + 1, test = n.pass ? n.pass(r) : { ok: true }, notes = [];
	const say = (text, k = {}) => { notes.push({ text, bars: Object.entries(k).map(([ b, v ]) => ({ bar: b, up: v > 0 })) }); add(c, k); };
	if (n.lesson) {
		say(test.text, test.ok ? t === 1 ? { skill: 5, trust: 3 } : { skill: 3 } : { skill: 1 }); if (r.eject) { say("The parachute worked. The jet did not", { health: -8 }); } else if (r.crashes) { say(`${r.crashes} repair${r.crashes > 1 ? "s" : ""} for Iqbal chacha`, { health: -2 }); }
	add(c, { health: -2 }); } else {
		add(c, { health: -6 }); say(`${r.killed} of ${r.of} drones stopped`, r.killed === r.of ? { skill: 7, trust: 7 } : r.killed ? { skill: 4, trust: 3 } : { trust: -4 }); if (r.dodged) { say("Fooled the missile", { skill: 3 }); }
		if (r.q >= 0) { say(r.grass ? "Landed on the grass" : [ "Bumpy landing", "Good landing", "Butter landing" ][r.q], r.q === 2 ? { skill: 3 } : r.q === 1 ? { skill: 2 } : { health: -2 }); }
		if (r.eject) { say("Ejected, and walked home with a parachute", { health: -16, trust: -4 }); } else if (r.crashes) { say(`${r.crashes} jet${r.crashes > 1 ? "s" : ""} to repair`, { health: -4 * r.crashes, trust: -2 * r.crashes }); }
		if (r.strain > 14) { say("Many hard turns. Your back complains", { health: -6 }); } if (r.under > 1) { say("Two bridges from below. The tower counted", { trust: -1, skill: 2 }); }
	}
	c.flights.push({ id: n.id, killed: r.killed, q: r.q, crashes: r.crashes, eject: r.eject, low: Math.round(r.low), quick: Math.round(r.quick), under: r.under, score: r.score });
	const ok = test.ok || t >= 3; if (ok) { c.flags.heavy = false; if (!test.ok) { say("Third time. Virk sir calls it a pass, and looks away"); } if (n.after) { n.after(c, r); } next(c); } return { ok, notes, r };
}
export function callFor(r) {
	if (r.eject || r.crashes >= 2 || r.killed === 0) { return "Khatara"; } if (r.killed === r.of && r.dodged && r.q === 2 && r.crashes === 0 && r.low >= 18) { return "Baaz"; }
	if (r.low > 35 || r.strain > 20) { return "Toofan"; } if (r.quick > 46) { return "Bijli"; } return r.q === 2 ? "Makkhan" : "Shaant";
}

// The medical test: breathe so that the ball stays between the lines.
export class Breath {
	constructor({ easy = false, tired = false } = {}) { this.y = 0.3; this.v = 0; this.t = -1.5; this.good = 0; this.len = 13; this.half = easy ? 0.17 : tired ? 0.105 : 0.13; this.over = null; }
	get mid() { const t = Math.max(0, this.t); return 0.5 + 0.2 * Math.sin(t * 0.75) + 0.07 * Math.sin(t * 1.9); }
	step(dt, hold) { if (this.over) { return; } this.t += dt; this.v += ((hold ? 1.25 : -1.05) - this.v * 1.6) * dt; this.y += this.v * dt; if (this.y < 0.03 || this.y > 0.97) { this.y = clamp(this.y, 0.03, 0.97); this.v = 0; } this.inside = Math.abs(this.y - this.mid) < this.half; if (this.t > 0 && this.inside) { this.good += dt; } if (this.t >= this.len) { this.over = { part: this.good / this.len, ok: this.good / this.len >= 0.55 }; } }
}
