// Air show: figures at rings, smoke in three colours, a crowd that shouts. New for the hands: E with an arrow makes a figure.
import { flyOpen } from "../air.js";
import { route } from "../places.js";
import { clamp } from "../rng.js";
import { keepAway } from "./common.js";
import { JETS } from "../story.js";
import { safe } from "../pair.js";
import { wrap } from "../world.js";

export const SMOKE = [ { name: "orange", hex: "#ff8a24" }, { name: "white", hex: "#ffffff" }, { name: "green", hex: "#35b35a" } ];
// One lap runs along the beach, round the bay and back. Two laps and a bit.
const LAP = [ [ -470, 1500 ], [ -470, 950 ], [ -470, 420 ], [ -350, 60 ], [ -60, -70 ], [ 230, 60 ], [ 330, 420 ], [ 330, 950 ], [ 300, 1500 ], [ 180, 1860 ], [ -90, 1990 ], [ -370, 1850 ] ];
const WAY = route([ [ -470, 2150 ], ...LAP, ...LAP, ...LAP.slice(0, 5), [ 230, -100 ] ]);
export const STAND = { x: -800, z: 850 };            // where the crowd stands
export const FIGURES = {
	loop: { name: "Loop", keys: [ "E", "\u2191" ], need: "up", T: 4.6 }, rollR: { name: "Roll right", keys: [ "E", "\u2192" ], need: "right", T: 1.2 }, rollL: { name: "Roll left", keys: [ "E", "\u2190" ], need: "left", T: 1.2 },
	low: { name: "Low pass", keys: [ "\u2193" ] }, colour: { name: "Smoke", keys: [ "F", "SPACE" ] }, cross: { name: "Crossing", keys: [ "E", "\u2192" ], need: "right", T: 1.2 }, burst: { name: "Big finish", keys: [ "E", "\u2191" ], need: "up", T: 4.6 }
};
const PLAN = [ [ 760, "rollR" ], [ 1500, "loop" ], [ 2300, "colour" ], [ 3150, "rollL" ], [ 4350, "low" ], [ 5450, "loop" ], [ 6500, "colour" ], [ 7350, "cross" ], [ 8250, "rollL" ], [ 9150, "cross" ], [ 10050, "burst" ] ];
export const show = {
	id: "show", name: "Air show", place: "sea", theme: "gold", jet: "tejas", level: 1, where: "Harbour, golden evening", text: "Loops, rolls and coloured smoke for ten thousand people.", aim: "Make the crowd shout", keys: [ [ "E", "+ arrow: figure" ], [ "SPACE", "smoke" ], [ "F", "colour" ] ],
	start(g) { const f = g.fly, p = WAY.at(30); f.x = p.x; f.z = p.z; f.y = 90; f.h = p.h; g.s = 30; g.way = WAY; g.rings = PLAN.map(([ s, kind ], i) => { const q = WAY.at(s); return { i, s, kind, x: q.x, z: q.z, h: q.h, y: kind === "low" ? 24 : 88, state: 0, ask: 0 }; }); let c = 0; for (const r of g.rings) { if (r.kind === "colour") { c = (c + 1 + (g.rng.chance(0.5) ? 1 : 0)) % 3; r.ask = c; } } g.crowd = 0.3; g.colour = 0; g.smoke = false; g.tank = 1; g.perfect = 0; g.made = 0; g.combo = 0; g.sayText("tower", "Ladies and gentlemen, please hold on to your samosas!"); },
	spawn(g) { const f = g.fly, p = WAY.at(Math.max(30, g.s - 100)); f.x = p.x; f.z = p.z; f.y = 90; f.h = p.h; f.v = 125; },
	step(g, dt, hit, input) {
		const f = g.fly, T = f.trick, here = WAY.follow(f.x, f.z, g.s), old = g.s; g.s = here.s; g.lat = here.lat; const n = g.rings.find(r => !r.state); g.next = n;
		const p = WAY.at(g.s + f.v * 1.3), aim = wrap(Math.atan2(p.x - f.x, -(p.z - f.z)) - f.h), want = n && n.s - g.s < 420 ? n.y : 88; if (hit.flare) { g.colour = (g.colour + 1) % 3; g.emit("colour", { n: g.colour }); }
		if (hit.nozzle && !T) { g.arm = 0.5; } g.arm = Math.max(0, (g.arm || 0) - dt); const key = input.up ? "up" : input.left ? "left" : input.right ? "right" : ""; if ((g.arm > 0 || input.nozzle && hit[key]) && !T && key) { g.arm = 0; const up = key === "up"; f.trick = { kind: up ? "loop" : "roll", t: 0, T: up ? 4.6 : 1.2, dir: key === "left" ? -1 : 1, R: up ? 62 : 0, key }; g.emit("trick", { kind: f.trick.kind }); this.try(g, key); }
		const q = f.trick; if (q) { q.t += dt; const u = Math.min(1, q.t / q.T); if (q.kind === "loop") { const a = u * Math.PI * 2; f.flip = a; f.rise = q.R * (1 - Math.cos(a)); f.run = q.R * Math.sin(a); f.v += (62 - f.v) * Math.min(1, 1.6 * dt); } else { const e = u * u * (3 - 2 * u); f.spin = q.dir * e * Math.PI * 2; f.run = f.rise = 0; } if (u >= 1) { f.trick = null; f.spin = f.flip = f.rise = f.run = 0; } }
		const quiet = q || input.nozzle || g.arm > 0, keys = quiet ? { fast: input.fast } : input; flyOpen(f, g.jet, g.land, keys, { ...hit, nozzle: false }, q && q.kind === "loop" ? dt * 0.62 : dt, (e, m) => g.emit(e, m), { help: clamp(aim * 1.6, -0.75, 0.75), grip: 0.3, pitch: clamp((want - f.y) / 170, -0.22, 0.25), low: 6, cruise: 128 }); if (q && q.kind === "loop") { f.t += dt * 0.38; }
		g.smoke = !!input.fire && g.tank > 0; g.tank = clamp(g.tank + (g.smoke ? -dt / 26 : dt / 60), 0, 1); if (g.tank <= 0) { g.dry ||= g.emit("dryline") || 1; } g.crowd = clamp(g.crowd - dt * 0.0035, 0, 1);
		for (const r of g.rings) {
			if (r.state) { continue; } const d = g.s - r.s;
			if (old < r.s - 560 && g.s >= r.s - 560) { g.emit("ring", { kind: r.kind }); if (r.kind === "colour") { g.sayText("child", `${SMOKE[r.ask].name.toUpperCase()}! ${SMOKE[r.ask].name.toUpperCase()}! Please, ${SMOKE[r.ask].name}!`); } if (r.kind === "cross" && !g.mate) { const m = WAY.at(r.s + 1500); g.mate = { jet: JETS.tejas, x: m.x, y: 100, z: m.z, h: wrap(m.h + Math.PI), bank: 0, pitch: 0, v: 128, s: r.s + 1500, to: r.s, colour: 2, yaw: 0 }; g.emit("mate"); g.sayText("kavya", "Surprise! I come from the front. Roll when we meet!"); } }
			if (r.kind === "low") { if (d > -140 && d < 260) { r.sum = (r.sum || 0) + dt * (f.alt < 16 ? 1 : f.alt < 26 ? 0.6 : 0); if (f.alt < 26 && !r.on) { r.on = true; g.emit("under"); } } if (d >= 260) { this.mark(g, r, r.sum > 2.1 ? 2 : r.sum > 0.7 ? 1 : 0); } } else if (r.kind === "colour") { if (d > -100 && d < 260) { if (g.smoke && g.colour === r.ask) { r.sum = (r.sum || 0) + dt; } } if (d >= 260 || r.sum > 1.6) { this.mark(g, r, r.sum > 1.5 ? 2 : r.sum > 0.5 ? 1 : 0); } } else if (d > 175) { this.mark(g, r, 0); }
		}
		if (!g.done && g.crowd < 0.12 && !g.bored) { g.bored = true; g.emit("bored"); g.sayText("child", "Papa, can we go? My tea is cold."); } else if (g.crowd > 0.3) { g.bored = false; } if (!g.done && g.crowd <= 0) { g.sayText("tower", "Everybody goes home for tea. Even the samosa man."); g.lose("The crowd goes home for tea"); }
		this.partner(g, f, dt); if (!g.rings.some(r => !r.state) && !f.trick && !g.done) { g.sayText("tower", g.crowd > 0.8 ? "They shout, they cry, they throw their hats! Thank you!" : "Thank you, thank you. Mind the step on the way out."); g.win(3.4); }
	},
	idle(g, dt) { if (g.mate) { this.partner(g, g.fly, dt); } },
	// A figure counts when it starts near its ring.
	try(g, key) { const r = g.rings.find(q => !q.state && FIGURES[q.kind].need && Math.abs(g.s - q.s) < 175); if (!r) { g.points += 20; g.crowd = Math.min(1, g.crowd + 0.006); return; } const d = Math.abs(g.s - r.s), ok = FIGURES[r.kind].need === key; this.mark(g, r, ok ? d < 70 && Math.abs(g.lat) < 70 ? 2 : 1 : 0); },
	mark(g, r, q) { r.state = q + 1; if (q) { g.made++; g.combo++; if (q === 2) { g.perfect++; } } else { g.combo = 0; } const big = r.kind === "burst" ? 2 : 1, plus = g.smoke ? 1.5 : 1, n = Math.round([ 0, 200, 400 ][q] * big * plus / 10) * 10; g.points += n; g.crowd = clamp(g.crowd + [ -0.07, 0.05, 0.1 ][q] * plus, 0, 1); g.emit("figure", { q, n, kind: r.kind, i: r.i }); if (r.kind === "burst" && q) { g.emit("burst", { x: g.fly.x, y: g.fly.y + 90, z: g.fly.z }); } if (q === 0 && !g.oops) { g.oops = true; g.sayText("child", "Papa, was that the trick?"); } },
	// The second jet comes from the front, passes beside you, turns and comes again. For the end it flies beside you.
	partner(g, f, dt) {
		const m = g.mate; if (!m) { return; } const last = g.rings.find(r => r.kind === "burst"), near = last && g.s > last.s - 700, next = g.rings.find(r => r.kind === "cross" && !r.state), c = next || g.rings.filter(r => r.kind === "cross").at(-1);
		if (near) { const b = WAY.beside(g.s + 26, g.lat + 58); m.v = clamp(f.v + Math.hypot(b.x - m.x, b.z - m.z) * 0.5, 60, 260); this.go(m, b.x, b.z, f.y + 6, dt, b.p.h); m.trick = f.trick; m.flip = f.flip; m.rise = f.rise; m.run = f.run; m.spin = f.spin ? -f.spin : 0; } else {
			// He starts so that both of you are at the ring together.
			const meet = c.s - g.s; if (next && meet < 1150 && meet > 0) { const lead = clamp(meet, 0, 1150), b = WAY.beside(c.s + lead, 44); if (m.for !== c.s) { m.for = c.s; m.free = true; } m.s = c.s + lead; if (m.free) { const far = WAY.beside(c.s + 1150, 44); m.x = far.x; m.z = far.z; m.y = 108; m.free = false; m.h = wrap(far.p.h + Math.PI); } m.v = f.v; m.x += (b.x - m.x) * Math.min(1, 3 * dt); m.z += (b.z - m.z) * Math.min(1, 3 * dt); m.h = wrap(b.p.h + Math.PI); m.y += (98 - m.y) * dt; m.bank *= 1 - 2 * dt; m.pitch = 0; } else { m.v = 140; m.x += Math.sin(m.h) * m.v * dt; m.z -= Math.cos(m.h) * m.v * dt; m.y += (170 - m.y) * 0.5 * dt; const out = Math.hypot(m.x + 70, m.z - 900) > 2200; m.bank += ((out ? 1 : 0.35) - m.bank) * dt * 2; m.h = wrap(m.h + m.bank * 0.4 * dt); } m.flip = m.rise = m.run = m.spin = 0; if (next && Math.abs(meet) < 60 && f.trick) { m.spin = f.spin; }
		}
		m.yaw = m.h; keepAway(g, f, m, safe(g.jet, m.jet), dt);
	},
	go(m, x, z, y, dt, h) { const yaw = Math.hypot(x - m.x, z - m.z) < 40 ? h : Math.atan2(x - m.x, -(z - m.z)), r = clamp(wrap(yaw - m.h) * 2.2, -1.1, 1.1); m.h = wrap(m.h + r * dt); m.bank += (r - m.bank) * Math.min(1, 3 * dt); m.x += Math.sin(m.h) * m.v * dt; m.z -= Math.cos(m.h) * m.v * dt; m.y += clamp((y - m.y) * 1.2, -40, 40) * dt; },
	limits: [ 7000, 4600 ],
	result(g) { const L = this.limits, p = g.points + Math.round(g.crowd * 100) * 10; return { best: p, unit: "points", medal: p >= L[0] && g.hearts === 3 ? 3 : p >= L[1] ? 2 : 1, points: p, rows: [ [ "Figures", `${g.made} of ${g.rings.length}` ], [ "Perfect", `${g.perfect}` ], [ "Crowd", g.crowd > 0.8 ? "on the chairs" : g.crowd > 0.5 ? "clapping" : "polite" ] ], next: `Gold: ${L[0]} points without a hit` }; },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, n = g.next; if (!n || f.trick) { o.fire = k.look > 0.5; return; } const d = n.s - g.s, F = FIGURES[n.kind]; if (plan.ring !== n.i) { plan.ring = n.i; plan.off = r.gauss() * k.timing * 260 + k.late * 60; plan.miss = r.chance(k.slip * 0.7); plan.wrong = r.chance(k.slip * 0.4); } o.fire = k.look > 0.6 && d < 200 && g.tank > 0.12;
		if (F.need) { if (!plan.miss && d < -plan.off + 20) { o.nozzle = true; if (d < -plan.off) { o[plan.wrong ? "left" : F.need] = true; } } } else if (n.kind === "low") { o.down = d < 330 && f.alt > 12 + k.noise * 40; if (f.alt < 9) { o.up = true; o.down = false; } } else if (d < 480 && !plan.miss) { if (g.colour !== n.ask && (plan.tick = (plan.tick || 0) + 1) % 3 === 0) { press("flare"); } o.fire = d < 90; }
	}
};
