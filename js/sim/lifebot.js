// Pretend players for the career. Each one wants something else from life.
import { BARS, Breath, boarded, breathed, choose, did, flown, goOn, newCareer, node, promoted } from "./career.js";
import { makeBot } from "./bot.js";
import { DT, Game } from "./game.js";
import { Job, jobBot } from "./jobs.js";
import { Mission } from "./mission.js";
import { makeRng } from "./rng.js";
import { makeSkyBot } from "./skybot.js";

export const LIVES = {
	careful: { hand: "careful", want: { health: 3, trust: 2, skill: 1, family: 1 } }, ambitious: { hand: "careful", fast: true, want: { skill: 4, trust: 3, health: 0.4, family: 0.2 } }, family: { hand: "average", want: { family: 5, health: 1, trust: 0.5, skill: 0.5 } }, rebel: { hand: "careless", want: { skill: 1.5, trust: -3, health: -0.5, family: 0.3 } }, average: { hand: "average", want: { skill: 1, trust: 1, health: 1, family: 1 } }
};
const SKILL = { careful: 0.1, average: 0.22, careless: 0.42 };
export function breathe(c, kind, r) { const n = node(c), b = new Breath({ easy: n.easy, tired: c.flags.ran }); let hold = false, t = 0; while (!b.over) { t -= DT; if (t <= 0) { t = 0.05 + SKILL[kind] * 0.9; hold = b.y + b.v * 0.35 < b.mid + r.gauss() * SKILL[kind] * 0.3; } b.step(DT, hold); } return b.over; }
export function work(n, kind, seed) { const j = new Job(n.job), b = jobBot(kind, seed); while (!j.over && j.t < 200) { j.step(b(j)); j.events.length = 0; } return j.over; }
// fast: full power whenever it is not told to go slowly.
export function flight(n, kind, seed, fast = false) {
	if (n.mission) { const g = new Mission({ id: n.mission, seed, jet: n.jet, life: n }), bot = makeSkyBot(kind, seed); for (let t = 0; t < 400 && !g.over; t += DT) { g.step(bot(g)); g.events.length = 0; } return g.over; }
	const g = new Game({ seed, jet: n.jet, task: n.task }), bot = makeBot(kind, seed); for (let t = 0; t < 600 && !g.over; t += DT) { const k = bot(g); if (fast && !k.slow && g.fly && !g.task.lead && !n.lesson) { k.fast = true; } g.step(k); g.events.length = 0; } return g.over;
}
export function live(kind, seed, each = () => {}) {
	const me = LIVES[kind], r = makeRng(seed * 77 + 3), c = newCareer({ look: seed % 2 ? "aditya" : "tara", seed }); let time = 0, steps = 0;
	while (!c.done && steps++ < 200) {
		const n = node(c), read = n.lines.reduce((a, l) => a + 1.1 + l.text.split(" ").length * 0.32, 0) + 2; let out = null;
		if (n.kind === "scene") { const v = n.choices.map(q => BARS.reduce((a, k) => a + (q.do?.[k] || 0) * me.want[k], 0) + r.gauss() * 4), i = v.indexOf(Math.max(...v)); time += read + 6 + 3; choose(c, i); out = i; } else if (n.kind === "call") { time += read + 6; choose(c); } else if (n.kind === "board") { time += 8; boarded(c); } else if (n.kind === "rank") { time += 6; promoted(c); } else if (n.kind === "job") { out = work(n, me.hand, seed * 13 + steps); time += read + out.time + 5; did(c, out); } else if (n.kind === "breath") { time += read + 16; out = breathe(c, me.hand, r); breathed(c, out); } else { if (n.task) { n.task.obey = kind === "careful" || kind === "ambitious" || kind === "average" && seed % 2; } const o = flight(n, me.hand, seed * 13 + steps, me.fast); if (!o) { throw new Error(`stuck in ${n.id}`); } time += (c.tries[n.id] ? 2 : read) + o.time + 6; out = flown(c, o); if (out.choice && c.tries[n.id] > (me.hand === "careless" ? 0 : 1)) { goOn(c); } }
		each(n, out, c);
	}
	return { c, time };
}
