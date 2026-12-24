// How near do two jets come? Every flight with a partner, every jet, every pretend player, and one who steers into the partner on purpose.
// node tools/gaps.mjs [seeds]
import { DT, Game } from "../js/sim/game.js";
import { makeBot } from "../js/sim/bot.js";
import { newCareer, node } from "../js/sim/career.js";
import { eye, free } from "../js/sim/pair.js";
import { JETS } from "../js/sim/story.js";
import { ground, wrap } from "../js/sim/world.js";

export const PAIRS = [ "form", "wing", "guide", "last" ], PLAYERS = [ "careful", "average", "careless", "rammer" ];
// Full of bad ideas: flies at the other jet, whatever it does.
export function rammer(g) {
	const f = g.fly, o = f?.wing || f?.lead; if (!f || f.dead > 0) { return {}; } if (!f.air) { return { fast: true, up: f.v > g.jet.lift + 4 }; } if (!o || o.vx === undefined || o.mode === "gone") { return { fast: true }; }
	const aim = wrap(Math.atan2(o.x - f.x, -(o.z - f.z)) - f.h), ahead = (o.x - f.x) * Math.sin(f.h) - (o.z - f.z) * Math.cos(f.h), near = Math.hypot(o.x - f.x, o.z - f.z) < 90, side = (o.x - f.x) * Math.cos(f.h) + (o.z - f.z) * Math.sin(f.h);
	return { [ahead > 12 ? "fast" : ahead < -4 ? "slow" : "none"]: true, [(near ? side > 1 : aim > 0.03) ? "right" : (near ? side < -1 : aim < -0.03) ? "left" : "none"]: true, [o.y > f.y + 2 ? "up" : o.y < f.y - 2 ? "down" : "none"]: !f.home };
}
export function flight(id, jet, kind, seed) {
	const c = Object.assign(newCareer({ look: "aditya" }), { at: id, call: "Baaz", rank: 3, skill: 45 + seed * 7 % 40, trust: 60, age: 30 }); Object.assign(c.flags, { sent: "rookie", lastWith: true, tenzin: "saved" }); const n = node(c);
	return { g: new Game({ seed, jet, task: { ...n.task, obey: seed % 2 } }), bot: kind === "rammer" ? rammer : makeBot(kind, seed) };
}
export function measure(id, jet, kind, seed, watch = () => {}) {
	const { g, bot } = flight(id, jet, kind, seed), out = { gap: 1e9, land: 1e9, cam: 1e9, jump: 0, warned: 0, held: 0, steps: 0, t: 0 }; let last = null, k = 0, calm = 0;
	for (; out.t < 420 && !g.over; out.t += DT) {
		g.step(bot(g)); for (const e of g.events) { if (e.type === "close") { out.warned++; } } g.events.length = 0; const f = g.fly, o = f && (f.wing || f.lead); if (!o || o.vx === undefined || o.mode === "gone") { last = null; continue; }
		const hop = last && Math.hypot(f.x - last.fx, f.z - last.fz) > 40; if (hop || f.dead > 0) { calm = 3; } if (last && calm-- <= 0) { const u = Math.hypot(o.x - last.x - (f.x - last.fx), o.y - last.y - (f.y - last.fy), o.z - last.z - (f.z - last.fz)) / DT; if (u > out.jump) { out.jump = u; out.fast = { s: Math.round(f.s), t: +out.t.toFixed(2), mode: o.mode, y: +o.y.toFixed(0) }; } } last = { x: o.x, y: o.y, z: o.z, fx: f.x, fy: f.y, fz: f.z };
		if (f.dead > 0 || k++ % 3) { continue; } const d = free(g, o); if (d < out.gap) { out.gap = d; out.when = { s: Math.round(f.s), t: +out.t.toFixed(2), far: +Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z).toFixed(1) }; watch(g, o, d); }
		out.land = Math.min(out.land, o.y - ground(o.x, o.z)); const e = eye(g); out.cam = Math.min(out.cam, Math.hypot(o.x - e[0], o.y - e[1], o.z - e[2]) - Math.max(o.jet.size[0], o.jet.size[1]) / 2);
	}
	out.over = !!g.over; out.held = g.over?.held; return out;
}
if (globalThis.process?.argv[1]?.endsWith("gaps.mjs")) {
	const seeds = Number(process.argv[2] || 4);
	for (const id of PAIRS) { for (const jet of Object.keys(JETS)) { for (const kind of PLAYERS) { const all = Array.from({ length: seeds }, (_, i) => measure(id, jet, kind, i + 1)), m = k => Math.min(...all.map(a => a[k])), w = all.find(a => a.gap === m("gap")); console.log(`${id.padEnd(6)} ${jet.padEnd(7)} ${kind.padEnd(9)} gap ${m("gap").toFixed(1).padStart(6)} m  above ground ${m("land").toFixed(0)} m  from camera ${m("cam").toFixed(1)} m  fastest move ${Math.max(...all.map(a => a.jump)).toFixed(0)} m/s  warnings ${all.map(a => a.warned)}  held ${all.map(a => a.held?.toFixed(0))}  at ${JSON.stringify(w.when)}${all.every(a => a.over) ? "" : "  NOT FINISHED"}`); } } }
}
