// Canyon run: fly below the radar line through a narrow gorge, against the clock, no weapons. New for the hands: hold E to fly on the wing's edge.
import { flyOpen } from "../air.js";
import { ARCH, SLIT, WALL } from "../places.js";
import { clamp } from "../rng.js";
import { smooth, wrap } from "../world.js";

const END = 420;                                     // metres before the end of the way: the line between the towers
export const archRoom = lat => ARCH * Math.sqrt(Math.max(0, 1 - (lat / 66) ** 2));
export const canyon = {
	id: "canyon", name: "Canyon run", place: "desert", theme: "desert", jet: "tejas", level: 2, where: "Dry gorge, noon", text: "Under the radar line, through the gaps, no weapons.", aim: "Reach the old fort before the clock", keys: [ [ "E", "hold: fly on the wing's edge" ] ],
	start(g) {
		const W = g.land.way, f = g.fly, r = g.rng; g.radar = 0; g.kites = []; g.took = 0; g.rocks = []; g.passed = 0; g.gone = new Set(); g.warned = 0;
		// Little kites show a good line and take half a second off the clock.
		for (let s = 620, side = 1; s < W.total - END - 200; s += 340) { if (g.land.gates.some(q => Math.abs(q.s - s) < 170)) { continue; } side = r.chance(0.7) ? -side : side; const lat = side * r.range(12, 40), b = W.beside(s, lat), y = r.range(20, 48); g.kites.push({ s, lat, x: b.x, y: g.land.ground(b.x, b.z) + y, z: b.z, h: b.p.h, got: 0 }); }
		const from = W.total * 0.475; for (let i = 0; i < 7; i++) { const s = from + i * 165, lat = [ -30, 26, -6, 36, -34, 12, -22 ][i] + r.range(-5, 5), b = W.beside(s, lat); g.rocks.push({ s, lat, x: b.x, z: b.z, y: 190, r: 15 + r.range(0, 5), v: 0, t: -1, top: 190 }); }
		g.s = 120; this.spawn(g); f.v = g.jet.cruise; g.sayText("tower", "Exercise! My radar against your jet. Loser buys samosas.");
	},
	spawn(g) { const f = g.fly, W = g.land.way; let s = Math.max(120, g.s - 120); for (const q of [ ...g.land.gates, ...g.rocks ]) { if (s > q.s - 260 && s < q.s + 40) { s = q.s + 45; } } const p = W.at(s); f.x = p.x; f.z = p.z; f.y = 36; f.h = p.h; f.v = 125; f.knife = 0; g.s = s; g.radar = 0; g.lat = 0; },
	time: g => g.t - g.took * 0.5,
	step(g, dt, hit, input) {
		const f = g.fly, W = g.land.way, was = g.s, here = W.follow(f.x, f.z, g.s); g.s = here.s; g.lat = here.lat; const w = g.land.wide(g.s), next = g.land.gates.find(q => q.s > g.s - 14); g.next = next;
		// Edge flying: the wings stand up. The jet slides a little by itself to the middle of the gap.
		const knife = !!input.nozzle; f.knife += ((knife ? 1 : 0) - f.knife) * (1 - Math.exp(-dt * 7)); if (hit.nozzle) { f.side = f.bank < -0.05 ? -1 : 1; g.emit("edge"); } f.spin = f.knife * (f.side || 1) * (Math.PI / 2 - Math.abs(f.bank) * f.knife) ;
		const p = W.beside(g.s + f.v * 1.15, g.lat * 0.62), aim = wrap(Math.atan2(p.x - f.x, -(p.z - f.z)) - f.h), wall = smooth(0.55, 1.05, Math.abs(g.lat) / w), turn = (input.right ? 1 : 0) - (input.left ? 1 : 0), into = turn !== 0 && Math.sign(turn) !== Math.sign(aim) && wall > 0.2;
		const line = 34, pitch = clamp((line - f.y) / 260, -0.12, 0.12);
		flyOpen(f, g.jet, g.land, { ...input, nozzle: false }, { ...hit, nozzle: false }, dt, (e, m) => g.emit(e, m), { help: clamp(aim * (1.25 + wall), -0.6, 0.6), grip: 0.45, pitch, path: m => { const b = W.beside(g.s + m, g.lat * 0.8); return g.land.ground(b.x, b.z); }, wall: wall * 0.7, into, low: 7, knife: true, ...(g.easy ? { cruise: g.jet.cruise * 0.86 } : {}) });
		if (next && next.kind === "slit" && f.knife > 0.4) { const d = next.lat - g.lat, far = next.s - g.s; if (Math.abs(d) < 46 && far < f.v * 2.6 && far > -20) { const q = W.at(g.s), k = clamp(d * 2.6, -34, 34) * f.knife * dt; f.x -= q.dz * k; f.z += q.dx * k; } }
		// Stone: arches and rock curtains.
		for (const q of g.land.gates) {
			const d = g.s - q.s; if (Math.abs(d) < 14) { const wing = g.jet.size[1] / 2, dl = Math.abs(g.lat - q.lat), hitIt = q.kind === "arch" ? f.y + 2 > archRoom(Math.abs(g.lat)) && f.y < ARCH + 34 : f.y < WALL && (f.knife > (g.easy ? 0.4 : 0.7) ? dl > SLIT / 2 + (g.easy ? 4 : 1.5) : dl + wing * 0.8 > SLIT / 2 + (g.easy ? 2 : 0)); if (hitIt) { g.crash(q.kind); return; } }
			if (was < q.s && g.s >= q.s && !g.gone.has(q)) { g.gone.add(q); g.passed++; const under = q.kind === "arch" ? f.y < ARCH : f.y < WALL; g.points += under ? 150 : 0; g.emit(under ? q.kind === "arch" ? "under" : "slit" : "over"); }
			if (was < q.s - 520 && g.s >= q.s - 520) { g.emit("next", { kind: q.kind }); if (g.warned++ < 2) { g.sayText("wso", q.kind === "arch" ? "Stone arch. Go under it, he cannot see through stone." : "Narrow gap! Hold E, put the wings on edge."); } }
		}
		// The surprise: half of the way is behind you and the wall comes down.
		for (const o of g.rocks) {
			const d = o.s - g.s; if (o.t < 0 && d < f.v * 2.7) { o.t = 0; if (!g.fell) { g.fell = true; g.emit("fall", { x: o.x, y: 150, z: o.z }); g.sayText("tower", "That was not me! Rocks! Fly around them!"); } else { g.emit("rockfall", { x: o.x, y: 150, z: o.z }); } }
			if (o.t >= 0) { o.t += dt; const bed = g.land.ground(o.x, o.z) + o.r * 0.55; if (o.y > bed) { o.v += 62 * dt; o.y -= o.v * dt; if (o.y <= bed) { o.y = bed; g.emit("thud", { x: o.x, y: bed, z: o.z, r: o.r }); } } if (Math.hypot(f.x - o.x, f.y - o.y, f.z - o.z) < o.r + 3.5) { g.crash("rock"); return; } if (!o.by && d < -6) { o.by = true; g.points += 60; g.emit("passed"); } }
		}
		for (const k of g.kites) { if (!k.got && Math.abs(k.s - g.s) < 30 && Math.hypot(f.x - k.x, f.y - k.y, f.z - k.z) < 19) { k.got = g.t; g.took++; g.points += 50; g.emit("kite", { n: g.took, x: k.x, y: k.y, z: k.z }); } }
		// The radar looks over the edge of the gorge. Above the line it finds you.
		const line2 = g.land.line, high = f.y > line2; g.high = high; const old = g.radar; g.radar = clamp(g.radar + (high ? dt / (f.y > line2 + 40 ? 1.1 : 2.1) : -dt * 0.4), 0, 1); if (high && old < 0.12 && g.radar >= 0.12) { g.emit("seen"); } if (g.radar >= 1) { g.radar = 0.2; g.emit("caught"); g.sayText("tower", "Beep! I see you. One samosa for me."); g.hurt("radar"); if (f.dead > 0) { return; } }
		f.low = f.y < 26 ? 3 : f.y < 44 ? 2 : high ? 0 : 1; if (g.s > W.total - END && !g.done) { g.took2 = this.time(g); g.points += Math.max(0, Math.round(110 - g.took2)) * 20; g.sayText("tower", "Where are you? ... Oh. Behind me. Fine. Samosas."); g.win(); }
	},
	limits: [ 60, 72 ],
	result(g, home) { const t = g.took2 ?? this.time(g), L = this.limits; return { best: t, unit: "s", low: true, medal: t <= L[0] && g.hearts === g.full ? 3 : t <= L[1] && g.full - g.hearts < 2 ? 2 : 1, points: g.points, rows: [ [ "Time", `${t.toFixed(1)} s` ], [ "Kites", `${g.took} of ${g.kites.length}` ], [ "Hits", `${g.full - g.hearts}` ] ], next: `Gold: ${L[0]} s without a hit` }; },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, W = g.land.way, n = g.next, far = n ? n.s - g.s : 1e9; let lat = 0, y = 32 + k.noise * 24; const kite = g.kites.find(q => !q.got && q.s > g.s + 40 && q.s < g.s + 420); if (kite) { lat = kite.lat; y = kite.y - 1; }
		for (const q of g.rocks) { const d = q.s - g.s; if (d > -10 && d < f.v * (1.9 - k.late) && Math.abs(q.lat - g.lat) < q.r + 12) { lat = q.lat + (q.lat > 0 ? -1 : 1) * (q.r + 18); } }
		if (n && n.kind === "slit" && far < 560) { lat = n.lat; if (plan.gate !== n.s) { plan.gate = n.s; plan.at = f.v * (1.5 - k.late * 0.7) + r.gauss() * k.noise * 170; plan.fail = r.chance(k.slip * 0.5); } o.nozzle = far < plan.at && far > -16 && !plan.fail; } if (n && n.kind === "arch" && far < 420) { lat = 0; y = 24; }
		if (Math.abs(lat - g.lat) > 5 + k.noise * 30 && !(o.nozzle && far < 60)) { const to = W.beside(g.s + f.v * 1.2, lat), a = wrap(Math.atan2(to.x - f.x, -(to.z - f.z)) - f.h) + plan.n * 0.7; if (Math.abs(a) > 0.05) { o[a > 0 ? "right" : "left"] = true; } }
		if (f.y - y > 7) { o.down = true; } else if (y - f.y > 7) { o.up = true; } o.fast = k.look > 0.8 || r.chance(k.look); void press;
	}
};
