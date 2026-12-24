// Refuel: drink fuel behind a flying tanker, then race through a gate of dust. New for the hands: small, soft moves instead of big ones.
import { safe } from "../pair.js";
import { clamp } from "../rng.js";
import { smooth } from "../world.js";
import { along, keepAway } from "./common.js";
import { BIG } from "./escort.js";

const V = 118, HOSE = 46, PROBE = 9, REST = HOSE + PROBE, WAIT = REST + 15, SIDE = 12, DEEP = -7;      // speed of the tanker, length of the hose, how far the pipe is in front of you, where you drink, where you wait, the two hoses, how low the basket hangs
const FLOW = 6.4, TEAR = 48, LAST = 7900, SHUT = 25, ROCKS = [ [ 420, 26 ], [ 980, -30 ], [ 1500, 8 ], [ 2050, 32 ], [ 2560, -24 ], [ 3060, 14 ] ];      // percent a second, when the first hose breaks, how far the tanker goes, seconds until the gate is shut, rocks in the gate
export const ROCK = 9, LONG = 3500;
export const refuel = {
	id: "refuel", name: "Refuel", place: "dunes", theme: "dusk", jet: "su30", level: 3, where: "Desert, sunset", text: "Drink from a flying tanker. Then beat the sand home.", aim: "Fill your tank behind the tanker", view: [ 3, 0 ],
	start(g) {
		const f = g.fly, W = g.land.way, one = g.rng.chance(0.5) ? 1 : -1; g.fuel = 12; g.mode = "join"; g.miss = g.pops = g.hooks = 0; g.grit = 0; g.veil = 0; g.hose = { side: 1, out: 1, on: false, t: 0, n: 1 }; g.torn = null; g.dev = 0; g.pull = [ 0, 0, 0 ]; g.wind = [ g.rng.range(0, 6), g.rng.range(0, 6), g.rng.range(0, 6) ];
		g.twists = [ [ 800, 24 ], [ 1110, -30 ], [ 1420, 20 ] ].map(([ s, l ], i) => ({ s, base: l * one, ph: i * 2, r: 11 })); g.big = { jet: BIG, s: 760, lat: 0, health: 1, x: 0, y: 170, z: 0, h: 0, bank: 0, pitch: 0, hurt: 0 }; const p = W.at(100); f.x = p.x; f.z = p.z; f.y = 150; f.h = p.h; f.v = 160; g.s = 100; g.lat = 0; this.world(g, 0);
		g.sayText("big", "Flying petrol pump here. You are nearly empty. Come, but come gently.");
	},
	spawn(g) { const f = g.fly, s = g.mode === "race" ? g.s : g.big.s - 200, p = g.land.way.at(s); f.x = p.x; f.z = p.z; f.y = g.mode === "race" ? 90 : 160; f.h = p.h; f.v = 150; g.s = s; g.lat = 0; if (g.mode !== "race") { g.mode = "join"; g.hose.on = false; } g.fuel = Math.max(g.fuel, 12); g.grit = 0; },
	// Half of the free way between the two walls of dust, at one place and now.
	half(g, s) { const q = g.gate; return q ? 165 * (1 - q.t / SHUT) + 14 * Math.sin(s / 210 + q.t * 0.4) + 110 * smooth(q.s + 500, q.s, s) : 400; },
	basket(g) { const o = g.hose, k = g.hose.n > 1 ? 1.5 : 1, t = g.t; return { lat: o.side * SIDE + Math.sin(t * 0.8 + g.wind[0]) * 1.1 * k, y: DEEP + Math.sin(t * 1.15 + g.wind[1]) * 0.9 * k, b: HOSE * o.out }; },
	step(g, dt, hit, input) {
		const f = g.fly, T = g.big; this.world(g, dt); const fast = !!input.fast; g.fuel = Math.max(0, g.fuel - dt * (g.mode !== "race" ? 0.3 : fast ? 4.4 : 1.4)); g.dry = g.fuel <= 0; if (g.dry && !g.told0) { g.told0 = true; g.emit("empty"); }
		if (g.mode === "race") { this.race(g, dt, hit, input); return; }
		if (g.dry) { g.told0 = false; g.crash("dry"); return; }
		if (g.mode === "join") {
			along(g, f, dt, input, hit, { line: T.y + DEEP, cruise: clamp(V + (T.s - 90 - g.s) * 0.36, V, 190), gust: Math.sin(g.t * 2) * 0.12 }); for (const q of g.twists) { if (!q.hit && Math.hypot(q.x - f.x, q.z - f.z) < q.r + 4) { q.hit = true; g.hurt("twister"); } else if (!q.past && g.s > q.s) { q.past = true; if (!q.hit) { g.points += 50; g.emit("past2"); } } }
			if (T.s - g.s < 135 && Math.abs(g.lat - T.lat) < 90) { g.mode = "fine"; g.rel = { b: T.s - g.s, l: g.lat - T.lat, y: f.y - T.y, vb: V - f.v, vl: 0, vy: 0 }; g.emit("fine"); g.sayText("big", "Good. Now soft hands. Put your pipe into my basket."); }
		} else { this.fine(g, dt, input); }
		if (g.mode !== "race" && (g.fuel >= 99.5 || T.s > LAST)) { this.leave(g); }
	},
	// Close behind the tanker the keys move the jet only a little: left, right, up, down, nearer, back.
	fine(g, dt, input) {
		const f = g.fly, T = g.big, W = g.land.way, q = g.rel, o = g.hose, K = this.basket(g), turn = (input.right ? 1 : 0) - (input.left ? 1 : 0), climb = (input.up ? 1 : 0) - (input.down ? 1 : 0); q.back = Math.max(0, (q.back || 0) - dt);
		const rough = o.n > 1 ? 1.45 : 1, w = [ Math.sin(g.t * 0.9 + g.wind[0]) + 0.5 * Math.sin(g.t * 2.3 + g.wind[2]), Math.sin(g.t * 0.7 + g.wind[1]) + 0.4 * Math.sin(g.t * 1.9), Math.sin(g.t * 0.55 + g.wind[2]) ].map((v, i) => v * [ 1.7, 1.2, 1.1 ][i] * rough);
		const pl = q.l - K.lat, py = q.y + 1 - K.y, pb = q.b - PROBE - K.b, near = !o.on && pb < 26 && o.out > 0.95, pull = near ? 0.55 : 0; let vb = input.slow ? 7 : input.fast ? -7.5 : 0; if (q.back > 0) { vb = 9; } else if (!vb && !o.on && q.b > WAIT) { vb = -Math.min(14, (q.b - WAIT) * 0.8 + 1); }
		const go = (v, to, k) => v + (to - v) * Math.min(1, k * dt); q.vl = go(q.vl, turn ? turn * 8 : clamp(-pl, -5, 5) * pull, 3.2); q.vy = go(q.vy, climb ? climb * 6 : clamp(-py, -4, 4) * pull, 3.2); q.vb = go(q.vb, vb, 2.6);
		q.l += (q.vl + w[0] * (o.on ? 1 : 0.35)) * dt; q.y += (q.vy + w[1] * (o.on ? 1 : 0.35)) * dt; q.b += (q.vb + (o.on ? w[2] : 0)) * dt; q.l = clamp(q.l, -60, 60); q.y = clamp(q.y, -45, 16); if (q.b < 45) { q.b = 45; q.vb = Math.max(0, q.vb); if (!(g.nag > g.t)) { g.nag = g.t + 4; g.emit("near"); } } q.b = Math.min(q.b, 190);
		if (o.on) {
			// Stay in the box: near the middle the fuel runs, at the edge the hose comes loose.
			o.t += dt; g.pull = [ q.l - o.side * SIDE, q.y + 1 - DEEP, q.b - REST ]; g.dev = Math.hypot(g.pull[0] / 7.5, g.pull[1] / 6.5, g.pull[2] / 7.5); g.flow = g.dev < 0.62; if (g.flow) { g.fuel = Math.min(100, g.fuel + (FLOW + 0.3) * dt);  g.sip = (g.sip || 0) + dt; if (g.sip > 2) { g.sip = 0; g.emit("sip"); } }
			if (o.n === 1 && g.fuel >= TEAR) { o.on = false; g.torn = { t: 0, side: 1 }; g.hose = { side: -1, out: 0, on: false, t: 0, n: 2 }; q.back = 1.3; g.emit("tear"); g.sayText("big", "The hose is broken! Take the other one, on my left wing. And stay away from the wild one!"); } else if (g.dev > 1) { o.on = false; q.back = 1; g.pops++; g.emit("loose"); }
		} else {
			g.flow = false; if (Math.abs(pb) < 1.6 && q.back <= 0 && o.out > 0.95) { if (Math.hypot(pl, py) < 2.9) { o.on = true; o.t = 0; g.hooks++; g.points += 300; q.vb *= 0.2; g.emit("hook"); if (o.n === 2) { g.sayText("wso", "In! I did not breathe. Did you breathe?"); } } else if (pb < 0) { g.miss++; q.back = 1.5; g.emit("beside"); } }
			g.off = { l: pl, y: py, b: pb };
		}
		if (g.torn) { if (g.torn.t > 3 && q.b < 74 && q.l > 5) { g.hurt("whip"); } }
		const s = T.s - q.b, b = W.beside(s, T.lat + q.l); f.t += dt; f.flew += dt; f.x = b.x; f.z = b.z; f.y = T.y + q.y; f.h = b.p.h + q.vl * 0.006; f.bank += (clamp(q.vl * 0.035 + T.bank * 0.7, -0.4, 0.4) - f.bank) * Math.min(1, 5 * dt); f.pitch += (q.vy * 0.012 - f.pitch) * Math.min(1, 5 * dt); f.v = V - q.vb; f.alt = f.y - g.land.ground(f.x, f.z); g.s = s; g.lat = T.lat + q.l;
	},
	leave(g) { const s = g.s + 700; g.mode = "race"; g.hose.on = false; g.flow = false; g.got = Math.round(g.fuel); g.gate = { s, end: s + LONG, t: 0 }; g.rocks = ROCKS.map(([ d, l ], i) => { const q = g.land.way.beside(s + d, l * (g.rng.chance(0.5) ? 1 : -1)); return { s: s + d, lat: 0, x: q.x, z: q.z, y: g.land.ground(q.x, q.z), h: i * 1.7 }; }); for (const q of g.rocks) { q.lat = g.land.way.follow(q.x, q.z, q.s).lat; } g.points += g.got * 10; g.emit("go"); g.sayText("ops", g.got > 90 ? "Tank full! The sand closes the way home. Hold W and fly through the gate!" : "No more time! The sand closes the way home. Hold W and go!"); },
	race(g, dt, hit, input) {
		const f = g.fly, q = g.gate; q.t += dt; along(g, f, dt, g.dry ? { ...input, fast: false } : input, hit, { line: 82, cruise: g.dry ? 105 : undefined, low: 12 }); const h = this.half(g, g.s), inside = g.s > q.s - 60 && g.s < q.end, out = inside ? Math.abs(g.lat) - h : -99;
		// In the dust the engine eats sand. Rocks do not move.
		g.grit = clamp(g.grit + (out > 0 ? dt : -dt * 0.8), 0, 2); f.white = clamp(f.white + (out > 0 ? 1.6 : -2.2) * dt, 0, 0.85); if (out > 0) { f.v -= 26 * dt; if (!g.sandy) { g.emit("sand"); } if (g.grit > 1.5) { g.grit = 0; g.hurt("sand"); } } g.sandy = out > 0;
		for (const r of g.rocks) { if (Math.hypot(r.x - f.x, r.z - f.z) < ROCK + 3 && f.y < r.y + 128) { g.crash("rock"); return; } if (!r.past && g.s > r.s) { r.past = true; if (Math.abs(g.lat - r.lat) < 34) { g.points += 80; g.emit("past"); } } }
		if (g.done) { return; } if (g.s > q.end) { g.left = Math.max(0, SHUT - q.t); g.points += Math.round(g.left * 60); g.sayText("tower", "I see you! Out of the sand like a camel with wings!"); g.emit("light"); g.win(4); } else if (q.t > SHUT - 1) { g.sayText("tower", "The gate is shut. Land on the old road, there is a tea stall."); g.lose("The sand was faster"); }
	},
	idle(g, dt) { this.world(g, dt); if (g.gate) { g.gate.t += dt * 0.4; } },
	world(g, dt) {
		const T = g.big, f = g.fly, W = g.land.way, race = g.mode === "race"; for (const q of g.twists) { const b = W.beside(q.s, q.base + Math.sin(g.t * 0.5 + q.ph) * 34); q.x = b.x; q.z = b.z; } if (!T) { return; }
		if (race) { T.away = (T.away || 0) + dt; } const u = Math.min(1, (T.away || 0) / 3); T.s += (V + 30 * u) * dt; if (T.away > 14) { g.big = null; return; } T.lat += race ? 26 * u * dt : 0; T.high = (T.high || 0) + 17 * u * dt; const b = W.beside(T.s, T.lat), k = g.hose.n > 1 ? 1.6 : 1; T.x = b.x; T.z = b.z; T.y = 170 + Math.sin(T.s / 300) * 3 * k + T.high; T.h = b.p.h + 0.2 * u; T.bank = 0.03 * k * Math.sin(T.s / 260) + 0.25 * u; T.pitch = 0.12 * u; const p = T.push ||= [ 0, 0, 0 ]; T.x += p[0]; T.y += p[1]; T.z += p[2]; if (race && f.dead <= 0) { const x = T.x, y = T.y, z = T.z; keepAway(g, f, T, safe(g.jet, BIG) + 3, dt); p[0] += T.x - x; p[1] += T.y - y; p[2] += T.z - z; }
		g.hose.out = Math.min(1, g.hose.out + (g.hose.n > 1 && !race ? dt / 2.6 : 0)); if (race) { g.hose.out = Math.max(0, g.hose.out - dt); } if (g.torn) { g.torn.t += dt; }
	},
	limits: [ 95, 65 ],
	result(g, home) { const L = this.limits, n = g.got ?? Math.round(g.fuel), clean = g.miss + g.pops; return { best: g.points = Math.round(g.points), unit: "points", medal: home && n >= L[0] && clean <= 1 && g.hearts === g.full ? 3 : n >= L[1] && g.hearts > 1 ? 2 : 1, points: g.points, rows: [ [ "Tank", `${n}% full` ], [ "Missed the basket", `${clean} times` ], [ "Before the gate shut", home ? `${g.left.toFixed(1)} s` : "too late" ] ], next: `Gold: ${L[0]}% full, one miss at most, no hit` }; },
	hud(g) {
		const o = { goal: [ `Fuel ${Math.round(g.fuel)}%`, g.fuel / 100, g.fuel > 50 ? "good" : g.fuel > 20 ? "warn" : "bad" ], progress: g.gate ? 0.6 + 0.4 * (g.s - g.gate.s + 700) / (LONG + 700) : 0.6 * (g.fuel - 10) / 90 }, arrows = (l, y) => [ Math.abs(l) > 1.6 ? l > 0 ? "[\u2190]" : "[\u2192]" : "", Math.abs(y) > 1.6 ? y > 0 ? "[\u2193]" : "[\u2191]" : "" ].join(" ").trim();
		if (g.mode === "race") { const left = Math.max(0, SHUT - g.gate.t), h = this.half(g, g.s); o.alarm = g.sandy ? [ `Sand! Out of it ${g.lat > 0 ? "[\u2190]" : "[\u2192]"}`, g.grit / 1.5, "bad" ] : [ g.s < g.gate.end ? `The gate shuts in ${Math.ceil(left)} s` : "Home!", left / SHUT, left > 9 ? "good" : "warn" ]; void h; if (g.gate.t < 7) { o.keys = [ [ "Hold [W] full burner", 1 ], [ "[\u2190][\u2192] around the rocks" ] ]; } return o; }
		if (g.mode === "join") { o.fig = [ "The tanker", `${Math.max(0, Math.round((g.big.s - g.s) / 50) * 50)} m ahead` ]; if (g.t < 9) { o.keys = [ [ "[\u2190][\u2192] around the sand towers", 1 ], [ "[W] faster" ] ]; } return o; }
		if (g.hose.on) { const [ x, y, z ] = g.pull, big = [ Math.abs(x) / 7.5, Math.abs(y) / 6.5, Math.abs(z) / 7.5 ], m = big.indexOf(Math.max(...big)), key = m === 0 ? x > 0 ? "[\u2190]" : "[\u2192]" : m === 1 ? y > 0 ? "[\u2193]" : "[\u2191]" : z > 0 ? "[W]" : "[S]"; o.fig = [ g.flow ? "Glug, glug" : "Too far out!", g.dev > 0.35 ? `Back to the middle ${key}` : "Hold it here" ]; o.alarm = g.dev > 0.62 ? [ `Hose is tight! ${key}`, g.dev, "bad" ] : null; if (!o.alarm) { delete o.alarm; } return o; }
		const d = g.off; if (g.hose.out < 0.95) { o.fig = [ "The other hose", "Go left [\u2190]" ]; } else if (d) { const a = arrows(d.l, d.y); o.fig = [ g.rel.back > 0 ? "Back a little" : "The basket", g.rel.back > 0 ? "Then try again" : a ? `Line up ${a}` : "Good! [W] nearer" ]; } if (!g.hooks) { o.keys = [ [ "[\u2190][\u2192][\u2191][\u2193] a little", 1 ], [ "[W] nearer", 1 ], [ "[S] back" ] ]; } return o;
	},
	shouts: { fine: [ "Soft hands!", "Small moves now", false, 1.6 ], hook: [ "Click!", "+300", false, 1 ], sip: null, tear: [ "The hose breaks!", "Go to the left one", true, 2 ], loose: [ "Pop! Hose is off", "Stay in the middle", true, 1.2 ], beside: [ "Past the basket", "Back, then again", true, 1.1 ], go: [ "GO!", "Hold W", false, 1.8 ], sand: [ "Sand in the engine!", "", true, 0.9 ], empty: [ "Tank is empty", "", true, 1.4 ], light: null, past: [ "Around it!", "+80", false, 0.6 ], past2: null, near: [ "Too near!", "Press S", true, 1 ], won: [ "Out of the sand!", "", false, 3 ] },
	bot(g, r, k, plan, o) {
		const f = g.fly, W = g.land.way; if (g.mode === "fine") {
			const q = g.rel, on = g.hose.on, K = this.basket(g), key = `${g.hose.n}${g.miss}${on}`; if (plan.key2 !== key) { plan.key2 = key; plan.e = [ r.gauss(), r.gauss() ].map(v => v * (0.3 + k.noise * 11)); plan.wait = 0.4 + k.late * 3; } const l = on ? g.pull[0] : q.l - K.lat + plan.e[0], y = on ? g.pull[1] : q.y + 1 - K.y + plan.e[1], dead = on ? 1 + k.late * 5 : 0.6; if (Math.abs(l) > dead) { o[l > 0 ? "left" : "right"] = true; } if (Math.abs(y) > dead) { o[y > 0 ? "down" : "up"] = true; }
			if (on) { if (Math.abs(g.pull[2]) > dead) { o[g.pull[2] > 0 ? "fast" : "slow"] = true; } } else if (Math.hypot(l, y) < 1.8 && g.hose.out > 0.95) { o.fast = (plan.wait -= 0.1) < 0; } else if (q.b < WAIT - 5 && Math.hypot(l, y) > 4) { o.slow = true; } return;
		}
		let lat = 0; const see = (g.mode === "race" ? g.rocks : g.twists).find(q => q.s > g.s - 10 && q.s - g.s < 620 - k.late * 500); if (see) { const c = g.mode === "race" ? see.lat : see.base; lat = c + (g.lat > c === Math.abs(g.lat - c) > 4 || c < 0 ? 1 : -1) * (g.mode === "race" ? 30 : 58); if (g.mode === "race") { lat = c > 0 ? c - 32 : c + 32; } } else if (g.mode === "join") { lat = 0; } if (g.mode === "race") { o.fast = !g.dry && r.chance(1 - k.slip * 0.6); }
		const to = W.beside(g.s + f.v * 1.1, lat), a = Math.atan2(to.x - f.x, -(to.z - f.z)) - f.h, d = Math.atan2(Math.sin(a), Math.cos(a)) + plan.n * 0.5; if (Math.abs(d) > 0.05) { o[d > 0 ? "right" : "left"] = true; }
	}
};
