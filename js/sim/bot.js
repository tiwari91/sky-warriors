// A pretend player for tests and balance. It sees the game a little late and makes mistakes.
import { AT, L, at, beside, ground, wrap } from "./world.js";
import { ROAD, MARK, SIGNALS, TRUCK, clearNow } from "./base.js";
import { PILOTS } from "./story.js";
import { clamp, makeRng } from "./rng.js";

export const SKILLS = {
	careful: { late: 0.18, slip: 0.02, noise: 0.05, low: 45, timing: 0.1, look: 0.9 },
	average: { late: 0.32, slip: 0.12, noise: 0.14, low: 60, timing: 0.22, look: 0.7 },
	careless: { late: 0.55, slip: 0.34, noise: 0.32, low: 30, timing: 0.4, look: 0.3 }
};
export function makeBot(kind = "average", seed = 1) {
	const k = SKILLS[kind], r = makeRng(seed * 31 + 5), tap = {}; let think = 0, out = {}, plan = {}, phase = "";
	const press = (key, on = true) => { if (on && !tap[key]) { tap[key] = 0.09; } };
	return g => {
		const dt = 1 / 120;
		if (g.phase !== phase) { phase = g.phase; plan = { wait: 0.5 + k.late * 2 }; out = {}; }
		for (const q in tap) { tap[q] -= dt; if (tap[q] < -0.1) { delete tap[q]; } }
		think -= dt; plan.wait -= dt;
		if (think <= 0) { think = 0.05 + k.late * 0.35; if (!g.queue) { out = decide(g, r, k, plan, press) || {}; } }
		const res = { ...out }; for (const q in tap) { if (tap[q] > 0) { res[q] = true; } } return res;
	};
}
function decide(g, r, k, plan, press) {
	if (g.phase === "ops") {
		plan.want ??= r.chance(k.slip * 1.5) ? r.pick([ 0, 1, 2 ]) : [ 0, 1, 2 ].sort((a, b) => value(g, b) - value(g, a))[0];
		if (plan.wait > 0) { return; } plan.wait = 0.35; press(g.sel < plan.want ? "right" : g.sel > plan.want ? "left" : "fire");
	} else if (g.phase === "fuel") {
		const t = g.truck, y = g.tug; plan.fill ??= clamp(0.77 + r.gauss() * k.noise * 0.8, 0.36, 1.05); plan.over ??= r.gauss() * k.noise * 4;
		if (t.mode === "drive") {
			const left = t.z - (MARK.z + plan.over), busy = y.near && t.z > 98 && t.z - 101 < 3 + t.v * t.v / 30 + t.v * k.late && !r.chance(k.slip), stop = t.v * t.v / 34 + t.v * k.late;
			const o = {}; if (busy) { o.down = t.v > 0.3; return o; } if (left < -2) { o.down = t.v > -2; } else if (left < stop) { o.down = t.v > 0.6; } else { o.up = t.v < 12; }
			const e = ROAD(t.z - 6) - t.x; if (Math.abs(e) > 2.5) { o[e > 0 ? "right" : "left"] = true; } return o;
		}
		return { fire: t.fill < plan.fill };
	} else if (g.phase === "engine") {
		if (plan.wait > 0) { return; } plan.wait = 0.55 + k.late; const e = g.eng; if (Math.abs(e.x - e.at) > 0.3) { plan.wait = 0.1; return; }
		plan.dir ??= 1; if (g.fault.at === e.at ? r.chance(k.look) : r.chance(k.slip * 0.4)) { press("fire"); return; }
		if (e.at === g.jet.stations.length - 1) { plan.dir = -1; } if (e.at === 0) { plan.dir = 1; } press(plan.dir > 0 ? "right" : "left");
	} else if (g.phase === "marshal") {
		const m = g.sig; if (m.done) { return; } if (plan.i !== m.i) { plan.i = m.i; plan.at = SIGNALS.hit + r.gauss() * k.timing; plan.key = r.chance(k.slip * 0.7) ? r.pick([ "left", "right", "up", "down" ]) : m.list[m.i]; }
		if (m.t >= plan.at) { press(plan.key); }
	} else if (g.phase === "tower") { const w = g.tow; if (!w.green) { if (r.chance(k.slip * 0.1)) { press("fire"); } return; } if (clearNow(w, g.t) && (plan.seen = (plan.seen || 0) + 1) > 1 + k.late * 3 || r.chance(k.slip * 0.14)) { press("fire"); } if (!clearNow(w, g.t)) { plan.seen = 0; } } else if (g.phase === "takeoff") { return fly(g, r, k, plan, press); }
}
function value(g, i) { return (PILOTS[i].gift === g.day.need ? 1 : 0) + g.energy[i] * 0.9; }
function fly(g, r, k, plan, press) {
	const f = g.fly, o = {}; if (f.dead > 0 || f.landed) { return { slow: true }; }
	if (!f.air) { return { fast: true, up: f.v > g.jet.lift + 4 }; }
	plan.n = (plan.n || 0) * 0.9 + r.gauss() * k.noise * 0.35; if (r.chance(k.slip * 0.03)) { plan.lapse = 0.5 + k.slip * 3; plan.key = r.pick([ "left", "right", "down", "none" ]); }
	if ((plan.lapse = (plan.lapse || 0) - 0.1) > 0) { return { [plan.key]: true, fast: true }; }
	const p = at(f.s), to = beside(f.s + f.v * 1.8, 0); let aim = wrap(Math.atan2(to.x - f.x, -(to.z - f.z)) - f.h) + plan.n, y = p.floor + k.low + 12;
	if (g.task && g.task.id === "lowfly") { y = p.floor + 24 + k.noise * 40; }
	const w = f.lead; if (w) { if (w.off < 90) { if (Math.abs(w.ahead) > 14 + k.late * 40) { o[w.ahead > 0 ? "fast" : "slow"] = true; } return o; } aim = wrap(Math.atan2(w.sx + Math.sin(w.h) * 60 - f.x, -(w.sz - Math.cos(w.h) * 60 - f.z)) - f.h) + plan.n * 0.5; if (Math.abs(aim) > 0.09) { o[aim > 0 ? "right" : "left"] = true; } if (f.y - w.sy > 14) { o.down = true; } else if (w.sy - f.y > 14) { o.up = true; } o[w.ahead > 30 ? "fast" : w.ahead < -20 ? "slow" : "none"] = true; return o; }
	const q = f.find; if (q && !q.found && q.s - f.s < 900 && q.s - f.s > -60) { aim = wrap(Math.atan2(q.x - f.x, -(q.z - f.z)) - f.h) + plan.n * 0.5; y = q.y + 45; }
	const d = f.drone && !(f.drone.chase && g.task.obey) ? f.drone : null; if (d) { aim = wrap(Math.atan2(d.x - f.x, -(d.z - f.z)) - f.h) + plan.n * 0.6; y = d.y; if (d.hide && k.look > 0.5) { y = Math.max(y, p.floor + 70); aim = wrap(Math.atan2(to.x - f.x, -(to.z - f.z)) - f.h) + plan.n; } if (f.locked && r.chance(0.5) || r.chance(k.slip * 0.03)) { press("fire"); } }
	if (Math.abs(aim) > 0.09) { o[aim > 0 ? "right" : "left"] = true; }
	if (f.home) { o.slow = f.s > L - 1900; if (f.s > L - 60 && f.alt < 9 && r.chance(k.look)) { o.up = true; } if (Math.abs(aim) < 0.12) { o.left = o.right = false; } return o; }
	const m = f.missile; if (m && m.d < 640) { plan.side ??= f.lat > 0 ? "left" : "right"; if (Math.abs(f.lat) > p.w * 0.6) { plan.side = f.lat > 0 ? "left" : "right"; } o.left = o.right = false; if (!r.chance(k.slip * 0.6)) { o[plan.side] = true; } if (m.d < 430 - k.late * 200 || r.chance(k.slip * 0.05)) { press("flare"); } }
	const u = f.hoop; if (u) { aim = wrap(Math.atan2(u.x - f.x, -(u.z - f.z)) - f.h) + plan.n * 0.5; y = u.y; if (Math.abs(aim) > 0.06) { o[aim > 0 ? "right" : "left"] = true; } }
	const danger = ground(f.x + Math.sin(f.h) * f.v * 1.2, f.z - Math.cos(f.h) * f.v * 1.2) + 16 > f.y;
	if (danger) { o.up = true; } else if (y - f.y > 14) { o.up = true; } else if (f.y - y > 14) { o.down = true; }
	if (f.wing && g.task.hold && !f.wing.done) { o.slow = f.v > 118; return o; }
	o.fast = !d && !m && f.s < AT.missile; return o;
}
