// Escort: keep a slow transport plane alive through a snowy pass. New for the hands: throw your flares for somebody else, and lead a blind friend.
import { clamp } from "../rng.js";
import { safe } from "../pair.js";
import { smooth, wrap } from "../world.js";
import { along, aimAt, cannon, choose, keepAway } from "./common.js";

export const BIG = { id: "transport", size: [ 34, 36, 11 ] };
// white: where the snow is. A commander who chose the right hour for the big plane meets only half of it.
const V = 105, SEE = 430, NEAR = 190, WHITE = [ 4250, 5750 ];      // speed of the big plane, when a flare works, how near you must be, the snow
const PLAN = [ [ 640, "front", 4 ], [ 1500, "rocket", -1 ], [ 2050, "pass", 5 ], [ 3000, "rocket", 1 ], [ 3650, "rocket", -1 ], [ 6000, "front", 5 ], [ 6700, "rocket", 1 ], [ 7000, "pass", 5 ], [ 7900, "rocket", -1 ], [ 8080, "rocket", 1 ] ];
export const escort = {
	id: "escort", name: "Escort", place: "pass", theme: "pass", jet: "tejas", gun: true, level: 2, where: "High pass, snow", text: "Bring a big slow plane through a narrow pass.", aim: "Keep the big plane in the air",
	start(g) {
		const f = g.fly, W = g.land.way; g.white = g.life?.plan?.clear ? [ 4250, 5000 ] : WHITE; g.small = []; g.darts = []; g.plan = PLAN.map(([ s, kind, n ]) => ({ s, kind, n })); g.kills = 0; g.saved = 0; g.lead = 0; g.veil = 0; g.big = { jet: BIG, s: 330, lat: 0, health: 1, x: 0, y: 125, z: 0, h: 0, bank: 0, pitch: 0, push: [ 0, 0, 0 ], hurt: 0 }; this.plane(g, f, 0);
		const b = W.beside(150, 40); f.x = b.x; f.z = b.z; f.y = 135; f.h = b.p.h; f.v = 112; g.s = 150; g.lat = 40; g.sayText("big", "Hello, little one. I carry medicine and forty boxes of tea. Please be nice to us.");
	},
	spawn(g) { const f = g.fly, T = g.big, b = g.land.way.beside(Math.max(60, T.s - 190), T.lat > 0 ? T.lat - 55 : T.lat + 55); f.x = b.x; f.z = b.z; f.y = T.y + 10; f.h = b.p.h; f.v = 115; g.s = T.s - 190; g.heat = 0; },
	step(g, dt, hit, input) {
		const f = g.fly, T = g.big, W = g.land.way, blind = T.s > g.white[0] && T.s < g.white[1], want = blind ? T.s + 150 : T.s - 130;
		const { w } = along(g, f, dt, input, hit, { line: T.y + 6, cruise: clamp(V + (want - g.s) * 0.16, 92, 150), gust: g.veil * Math.sin(g.t * 2.1) * 0.5 }); void w;
		// The snow wind pushes you out of the middle, now to one side, now to the other.
		if (T.blind) { const b = W.at(g.s), k = Math.sin((T.s - g.white[0]) / 230 + (T.gale ??= g.rng.range(0, 6))) * 34 * dt; f.x -= b.dz * k; f.z += b.dx * k; }
		const alive = g.small.filter(d => d.alive), best = choose(f, alive); g.target = best ? best.d : null; cannon(g, f, dt, input, alive, d => { g.kills++; g.points += 150; g.emit("pop", { x: d.x, y: d.y, z: d.z, n: 150 }); });
		// Your flares: they help the big plane, when you are near it and the rocket is near, too.
		f.flare = Math.max(0, f.flare - dt); T.far = Math.hypot(T.x - f.x, T.y - f.y, T.z - f.z); if (hit.flare && f.flare === 0) { f.flare = 1.1; g.emit("flare"); const d = g.darts.find(q => !q.free); if (d) { if (T.far > NEAR) { g.emit("faraway"); } else if (d.d > SEE) { g.emit("early"); } else { d.free = 1.6; g.saved++; g.points += 250; g.emit("saved"); g.say([ [ "big", "It went for your flares! I owe you a tea." ], [ "big", "Beautiful! My boxes say thank you." ] ]); } } }
		this.world(g, dt); g.points = Math.max(0, g.points); if (g.done) { return; }
		if (T.s > W.total - 620) { g.points += Math.round(T.health * 100) * 30; g.sayText("big", "I see the runway! You are my favourite small plane."); g.win(3.2); } else if (T.health <= 0) { g.sayText("big", "Too many holes. I turn back and land on the road. We are all fine."); g.lose("The big plane had to turn back"); }
	},
	idle(g, dt) { this.world(g, dt); },
	world(g, dt) { const T = g.big; while (g.plan.length && T.s > g.plan[0].s) { this.send(g, g.plan.shift()); } this.plane(g, g.fly, dt); this.drones(g, dt); this.rockets(g, dt); },
	send(g, p) {
		const T = g.big, W = g.land.way; if (p.kind === "rocket") { const s = T.s + 760, l = p.n * (g.land.wide(s) + 95), b = W.beside(s, l); g.darts.push({ x: b.x, z: b.z, y: g.land.ground(b.x, b.z) + 6, dx: 0, dy: 1, dz: 0, t: 0, d: 900, side: p.n }); g.emit("missile"); g.sayText("ops", `Rocket at the big plane, from the ${p.n < 0 ? "left" : "right"}! Stay near it and press F!`); return; }
		for (let i = 0; i < p.n; i++) { const side = i % 2 ? 1 : -1; g.small.push({ id: g.small.length, kind: p.kind, ds: p.kind === "front" ? 880 + i * 130 : -330 - i * 70, lat: side * (p.kind === "front" ? 40 + i * 22 : 105), base: T.y + 10 + (i * 5 % 3) * 16, side, ph: i * 1.9, t: 0, hp: 0.46, alive: true, x: 0, z: 0, h: 0, roll: 0, out: 0 }); }
		g.emit("group", { n: p.n }); g.sayText("ops", p.kind === "front" ? "Drones ahead! They want the big plane." : "Drones from behind! They overtake on both sides.");
	},
	// The big plane keeps to the middle. In the snow it is blind and follows only your lights.
	plane(g, f, dt) {
		const T = g.big, W = g.land.way, blind = T.s > g.white[0] && T.s < g.white[1]; T.s += V * dt * (T.health < 0.35 ? 0.94 : 1); T.hurt = Math.max(0, T.hurt - dt); g.peek = blind && !g.done && T.far > 60 ? T : null; g.veil = 0.95 * smooth(g.white[0], g.white[0] + 260, T.s) * smooth(g.white[1] + 60, g.white[1] - 140, T.s);
		if (blind) {
			if (!T.blind) { T.blind = true; const card = g.life?.plan?.card, wing = card === "master"; T.wait = wing ? 10 : card === "green" ? 7.5 : 5.5; T.drift = Math.sign(T.lat) || 1; g.emit("whiteout"); g.sayText("big", wing ? "All white! But you wear the silver wing. I follow your lights!" : "All white! I see nothing. Fly in front of me, I follow your lights!"); } const ds = g.s - T.s, wide = g.land.wide(T.s) - 38; T.led = f.dead <= 0 && ds > 35 && ds < 300 && Math.abs(g.lat - T.lat) < 60 && Math.abs(g.lat) < wide * 0.5;
			if (T.led) { g.lead += dt; T.lat += clamp(g.lat - T.lat, -15, 15) * dt; } else if ((T.wait -= dt) < 0) { T.lost = (T.lost || 0) + dt; T.drift = Math.sign(T.lat) || T.drift; T.lat += T.drift * (Math.abs(g.lat) > wide * 0.5 ? 32 : 20) * dt; } if (Math.abs(T.lat) > wide) { T.lat = Math.sign(T.lat) * wide; T.drift = -Math.sign(T.lat); T.lat -= Math.sign(T.lat) * 50; T.wait = 1.5; this.hit(g, 0.16, "scrape"); g.sayText("big", "That was a wall! Where are you?"); }
		} else { if (T.blind) { T.blind = false; T.led = false; if (!g.done) { g.emit("clear"); g.sayText("big", g.lead > 7 ? "I can see again! You are a good lamp." : "I can see again. That was a long minute."); } } T.lat += (Math.sin(T.s / 520) * 16 - T.lat) * Math.min(1, 0.35 * dt); }
		const p = W.beside(T.s, T.lat), q = W.at(T.s + 70), y = 122 + Math.sin(T.s / 330) * 8 + (T.hurt > 0 ? Math.sin(T.hurt * 14) * 2 : 0); T.push = T.push.map(v => v * Math.max(0, 1 - 0.7 * dt)); T.x = p.x + T.push[0]; T.y = y + T.push[1]; T.z = p.z + T.push[2]; T.h = p.p.h; T.bank += (clamp(wrap(q.h - p.p.h) * 1.7, -0.5, 0.5) - T.bank) * Math.min(1, 1.5 * dt); T.pitch = Math.cos(T.s / 330) * 0.03;
		if (f.dead <= 0) { const o = { x: T.x, y: T.y, z: T.z, told: T.told }; keepAway(g, f, o, safe(g.jet, BIG) + 4, dt); T.told = o.told; T.push = [ T.push[0] + o.x - T.x, T.push[1] + o.y - T.y, T.push[2] + o.z - T.z ]; T.x = o.x; T.y = o.y; T.z = o.z; }
	},
	hit(g, n, why) { const T = g.big; if (g.done) { return; } T.health = Math.max(0, T.health - n); T.hurt = 1.2; g.emit("bighit", { x: T.x, y: T.y, z: T.z, why }); },
	drones(g, dt) {
		const T = g.big, f = g.fly, W = g.land.way; for (const d of g.small) {
			if (!d.alive) { continue; } d.t += dt; d.hurt = Math.max(0, (d.hurt || 0) - dt); if (d.kind === "pass") { d.ds += (d.ds < 330 ? 95 : 25) * dt; if (d.ds > 420) { d.kind = "front"; } } else { d.ds -= 62 * dt; }
			const k = d.kind === "front" ? smooth(620, 60, d.ds) : 0, lat = d.kind === "front" ? (d.lat + Math.sin(d.t * 1.5 + d.ph) * 26) * (1 - k) + T.lat * k : d.side * Math.min(105, g.land.wide(T.s + d.ds) - 22), b = W.beside(T.s + d.ds, d.now = d.now === undefined ? lat : d.now + (lat - d.now) * Math.min(1, 3 * dt)), y = d.base + Math.sin(d.t * 1.2 + d.ph) * 8 + (T.y + 1 - d.base) * k, front = d.kind === "front"; d.roll = clamp((lat - d.now) * 0.02, -0.7, 0.7); d.x = b.x; d.z = b.z; d.y = d.y === undefined ? y : d.y + (y - d.y) * Math.min(1, 3 * dt); d.h = front ? b.p.h + Math.PI : b.p.h;
			if (d.ds < 16 && d.kind === "front") { d.alive = false; g.emit("pop", { x: d.x, y: d.y, z: d.z, bad: true }); this.hit(g, 0.14, "drone"); } else if (f.dead <= 0 && Math.hypot(d.x - f.x, d.y - f.y, d.z - f.z) < 6.5) { d.alive = false; g.emit("pop", { x: d.x, y: d.y, z: d.z, bad: true }); g.hurt("bump"); }
		}
	},
	rockets(g, dt) {
		const T = g.big; for (const d of g.darts) {
			d.t += dt; if (d.free) { d.free -= dt; d.dy += 1.2 * dt; } const x = T.x - d.x, y = T.y - d.y, z = T.z - d.z, l = Math.hypot(x, y, z) || 1, v = 90 + Math.min(1, d.t / 1.2) * 130, k = d.free ? 0 : Math.min(1, (0.6 + d.t * 2.2) * dt * 2); d.d = l; d.dx += (x / l - d.dx) * k; d.dy += (y / l - d.dy) * k; d.dz += (z / l - d.dz) * k; const n = Math.hypot(d.dx, d.dy, d.dz) || 1; d.x += d.dx / n * v * dt; d.y += d.dy / n * v * dt; d.z += d.dz / n * v * dt;
			if (d.free !== undefined && d.free <= 0) { d.gone = true; g.emit("puff", { x: d.x, y: d.y, z: d.z }); } else if (!d.free && l < 16) { d.gone = true; g.emit("boom", { x: T.x, y: T.y, z: T.z, small: true, big2: true }); this.hit(g, 0.26, "rocket"); g.sayText("big", "Ow! That was my good wing!"); }
		} g.darts = g.darts.filter(d => !d.gone);
	},
	limits: [ 0.8, 0.45 ],
	result(g, home) { const T = g.big, h = Math.round(Math.max(0, T.health) * 100), L = this.limits; return { best: g.points, unit: "points", medal: home && T.health >= L[0] && g.hearts === 3 ? 3 : T.health >= L[1] && g.hearts > 1 ? 2 : 1, points: g.points, rows: [ [ "Big plane", `${h}% whole` ], [ "Drones", `${g.kills} of ${g.small.length}` ], [ "Rockets fooled", `${g.saved} of 6` ] ], next: "Gold: 80% whole, no hit on you" }; },
	hud(g) {
		const T = g.big, d = g.darts.find(q => !q.free), o = { goal: [ `Big plane ${Math.round(T.health * 100)}%`, T.health, T.health > 0.6 ? "good" : T.health > 0.3 ? "warn" : "bad" ], progress: T.s / (g.land.way.total - 620) };
		if (d) { o.alarm = T.far > NEAR ? [ "ROCKET! Go to the big plane", 1 - d.d / 1000, "warn" ] : d.d > SEE ? [ "Rocket! Wait...", 1 - d.d / 1000, "warn", 1 - SEE / 1000 ] : [ "NOW! [F] flares", 1 - d.d / 1000, "bad", 1 - SEE / 1000 ]; } else if (T.blind) { o.alarm = T.led ? [ "Good! It follows your lights", clamp(g.lead / 9, 0, 1), "good" ] : [ g.s < T.s + 35 ? "Fly in front of it: [W] faster" : g.s > T.s + 300 ? "Too far ahead: [S] slower" : g.lat < T.lat - 60 || g.lat < 0 && Math.abs(g.lat - T.lat) < 60 ? "The wind! Back to the middle [\u2192]" : "The wind! Back to the middle [\u2190]", clamp(g.lead / 9, 0, 1), "warn" ]; }
		if (g.t < 10) { o.keys = [ [ "Hold [SPACE] cannon", 1 ], [ "[W][S] speed" ], [ "[F] flares", 1 ] ]; } return o;
	},
	shouts: { group: [ "Drones!", "They want the big plane", true, 1.2 ], missile: null, saved: [ "Saved it!", "+250", false, 1.4 ], early: [ "Too early!", "Wait for the line", true, 0.9 ], faraway: [ "Too far away!", "Go to the big plane", true, 1 ], whiteout: [ "ALL WHITE!", "Fly in front, be the lamp", true, 2.4 ], clear: [ "Clear sky!", "", false, 1.4 ], bighit: [ "The big plane is hit!", "", true, 1 ], won: [ "Tea for everybody!", "", false, 3 ] },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, T = g.big, W = g.land.way, d = g.darts.find(q => !q.free); let lat = T.lat > 0 ? T.lat - 52 : T.lat + 52, y = T.y + 8, s = T.s - 130; if (T.blind) { s = T.s + 170; lat = T.lat * 0.5; } if (d) { if (plan.dart !== d.t0x) { plan.dart = d.t0x; } d.t0x ??= r.next(); if (plan.for !== d.t0x) { plan.for = d.t0x; plan.miss = r.chance(k.slip * 0.8); plan.at = SEE - 40 - k.late * 500 * r.next(); } if (!plan.miss && d.d < Math.max(90, plan.at) && T.far < NEAR) { press("flare"); } s = T.s - 90; }
		const t = !T.blind && g.target && g.target.dist < 900 && !d ? g.target : null; if (t) { const a = aimAt(f, t), to = a.to + plan.n * 0.45, up = a.up + plan.n * 0.15; if (Math.abs(to) > 0.04 && Math.abs(to) < 1.1) { o[to > 0 ? "right" : "left"] = true; } if (Math.abs(up) > 0.05) { o[up > 0 ? "up" : "down"] = true; } o.fire = a.dist < 600 - k.late * 150 && a.ang < 0.12 + k.noise * 0.3 && g.heat < 0.93; if (Math.abs(to) < 1.1) { return; } }
		const q = W.beside(g.s + f.v * 1.2, clamp(lat, -110, 110)), a = wrap(Math.atan2(q.x - f.x, -(q.z - f.z)) - f.h) + plan.n * 0.5; if (Math.abs(a) > 0.07) { o[a > 0 ? "right" : "left"] = true; } if (Math.abs(f.y - y) > 12) { o[f.y > y ? "down" : "up"] = true; } if (r.chance(k.look)) { o.fast = g.s < s - 40; o.slow = g.s > s + 60; }
	}
};
