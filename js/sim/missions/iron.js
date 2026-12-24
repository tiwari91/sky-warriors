// The last big one: a flying machine as wide as a village. It was built to make rain, and now it listens to nobody. Three parts: its little helpers, its four red doors, and then through the middle of it.
// New for the hands: inside there is no wind. The jet slides left, right, up and down between the shutters. Nobody is on board.
import { flyOpen } from "../air.js";
import { safe } from "../pair.js";
import { clamp } from "../rng.js";
import { aimAt, angleTo, cannon, choose, keepAway } from "./common.js";
import { VELMORA } from "./fight.js";

// Everything on the machine is measured from its middle: l right, u up, b backwards.
export const IRON = { half: 150, wing: 210, wide: 24, high: 15, core: -40, speed: 120 };
export const DOORS = { left: { l: -128, u: 10, b: 72, fly: 24, text: "Left fan" }, right: { l: 128, u: 10, b: 72, fly: 24, text: "Right fan" }, top: { l: 0, u: 44, b: 84, fly: 82, text: "Chimney on top" }, belly: { l: 0, u: -40, b: 84, fly: -78, text: "Hatch below" } };
const HULL = [ [ 56, 38, 152, 2 ], [ 214, 14, 74, 2 ] ], GAP = 235, OPEN = 6.5, SHUT = 2.4, TANK = 170, SLOT = [ 108, 66, 22, -84, -126 ];
const LEAST = 11;                                     // so near its skin you may be
export const iron = {
	id: "iron", name: "The Iron Cloud", place: "high", theme: "high", jet: "mig21", level: 3, gun: true, view: [ 0, 0 ], where: "Above the storm, last light", text: "A machine as big as a village. Shoot its doors, then fly through it.", aim: "Stop the Iron Cloud",
	start(g) {
		const f = g.fly; f.x = 40; f.y = 420; f.z = 0; f.h = 0; f.v = 165; g.I = { x: 0, y: 400, z: -820, t: 0, h: 0, mouth: 0, gone: 0 }; g.part = "small"; g.small = []; g.balls = []; g.sent = 0; g.down = 0; g.wait = 1.6; g.ballT = 3; g.at = 0; g.list = g.rng.chance(0.5) ? [ "left", "top", "right", "belly" ] : [ "right", "top", "left", "belly" ]; g.hide = 0; g.veil = 0; g.doors = g.list.map(id => ({ id, ...DOORS[id], full: 2.8, hp: 2.8, r: 17, open: 0, on: false, t: 1.4, alive: true, big: true, label: "SHOOT!" }));
		let was = ""; g.gates = SLOT.map(b => { const l = was === "left" || was === "right" ? [ "up", "down" ] : was ? [ "left", "right" ] : [ "left", "right" ], side = g.rng.pick(l); was = side; return { b, side, state: 0 }; }); g.core = { hp: 1.7, full: 1.7, r: 9, alive: true, big: true, label: "THE HEART!" }; this.move(g, 0);
		g.sayText("engine", "There it is! It confuses every computer. My old lady has none. Go, go!");
	},
	spawn(g) { const f = g.fly, I = g.I; f.x = I.x; f.y = I.y + 70; f.z = I.z + IRON.half + 330; f.h = 0; f.v = 140; g.balls = []; if (g.part === "in") { g.part = "mouth"; } },
	// The machine flies on, heavy and slow. When its heart is broken it sinks into the clouds.
	move(g, dt) { const I = g.I; I.t += dt; I.z -= IRON.speed * (1 - 0.35 * Math.min(1, I.gone / 3)) * dt; I.x = 70 * Math.sin(I.t * 0.1); if (g.part === "out") { I.gone += dt; I.y -= 5 * I.gone * dt; } else { I.y = 400 + 14 * Math.sin(I.t * 0.23); } for (const d of g.doors) { d.x = I.x + d.l; d.y = I.y + d.u; d.z = I.z + d.b; } const c = g.core; c.x = I.x; c.y = I.y; c.z = I.z + IRON.core; },
	idle(g, dt) { this.move(g, dt); this.shells(g, dt); },
	fits(g, d) { const u = g.fly.y - g.I.y; return d.id === "top" ? u > 48 : d.id === "belly" ? u < -44 : true; },
	step(g, dt, hit, input) {
		const f = g.fly, I = g.I, x0 = I.x, y0 = I.y; this.move(g, dt); if (g.t > TANK && !g.done) { g.sayText("ops", "It is over the valley. Everybody, take your umbrella. And run."); g.lose("The Iron Cloud reached the valley"); } g.target = null; g.peek = null;
		if (g.part === "in") { this.inside(g, dt, input, I.x - x0, I.y - y0); } else {
			const P = this.want(g), b = f.z - I.z, way = P.x === undefined ? 0 : clamp(angleTo(f, P.x, f.z - 330) * 1.2, -P.k, P.k), up = clamp((P.y - f.y) / 130, -0.24, 0.24);
			flyOpen(f, g.jet, g.land, input, { ...hit, nozzle: false }, dt, (e, m) => g.emit(e, m), { cruise: P.v ?? clamp(IRON.speed + (b - IRON.half - GAP) * 0.35, 84, 205), help: way, grip: 0.35, pitch: up, low: 24 }); if (g.part !== "out") { this.skin(g, dt); } if (b < IRON.half + 60 && b > 0 && !P.v && Math.abs(f.x - I.x) < 230) { f.v = Math.max(IRON.speed - 6, f.v - 60 * dt); }
			if (Math.abs(f.h) > 1 && !input.left && !input.right) { f.h -= Math.sign(f.h) * 0.5 * dt; }
		}
		g.veil = clamp(g.veil + (g.hide > 0 ? dt : -dt) * 0.55, 0, 0.8); if (f.dead > 0) { return; } this.helpers(g, dt); this.shells(g, dt); if (g.done) { g.firing = false; if (g.part === "out") { this.after(g, dt); } return; } this[g.part]?.(g, dt, input);
		if (!g.done && g.t - g.beat > 12) { g.emit("nag"); g.sayText("engine", { small: "The little ones are only its umbrellas. Hold the cannon!", doors: "Wait for the red light. When a door glows, hold the cannon!", mouth: "In the middle of the hole, please. I polished those wings.", in: "Do not touch anything in there!" }[g.part] || "Go on!"); }
	},
	// Where the jet drifts to when you hold no key.
	want(g) {
		const f = g.fly, I = g.I; if (g.part === "out") { return { x: I.x, y: 470, v: 178, k: 0.3 }; } if (g.part === "mouth") { return g.back > 0 ? { x: I.x, y: I.y, v: 78, k: 0.4 } : { x: I.x, y: I.y, v: IRON.speed + 40, k: 0.5 }; } if (g.part === "doors") { const d = g.doors[g.at]; if (d) { return { x: d.x, y: I.y + d.fly, k: 0.36 }; } } const s = g.foe; return { x: s ? s.x : I.x, y: s ? clamp(s.y, 250, 560) : 430, k: 0.34, v: clamp(IRON.speed + (f.z - I.z - 480) * 0.3, 84, 175) };
	},
	// You cannot fly into its walls: the air around it pushes, and very near it scratches.
	skin(g, dt) {
		const f = g.fly, I = g.I, l = f.x - I.x, u = f.y - I.y, b = f.z - I.z; g.scr = Math.max(0, (g.scr || 0) - dt); if (g.part === "mouth" && !(g.back > 0) && b > 100 && b < 200 && Math.abs(l) < IRON.wide && Math.abs(u) < IRON.high) { return; }
		for (const [ w, h, d, m ] of HULL) { const q = [ clamp(l, -w, w), clamp(u, m - h, m + h), clamp(b, -d, d) ], v = [ l - q[0], u - q[1], b - q[2] ], r = Math.hypot(...v); if (r > LEAST + 26) { continue; } if (r < 0.01) { f.y = I.y + m + h + LEAST; continue; } const k = r < LEAST ? LEAST - r : ((LEAST + 26 - r) / 26) ** 2 * 34 * dt; f.x += v[0] / r * k; f.y += v[1] / r * k; f.z += v[2] / r * k; if (r < LEAST + 3 && !g.scr) { g.scr = 3; g.emit("near"); g.sayText("engine", "Not so near! That is paint you are leaving there!"); } }
	},
	// Part one: small round helpers with umbrellas. One after the other flies at you.
	send(g, n) { const I = g.I; for (let i = 0; i < n; i++) { const a = (i / n - 0.5) * 2; g.small.push({ x: I.x + a * 150, y: I.y + g.rng.range(-20, 50), z: I.z + 160, l: a * 120 + g.rng.range(-20, 20), u: g.rng.range(-30, 60), far: g.rng.range(210, 300), a: g.rng.range(0, 6), h: Math.PI, roll: 0, t: 0, go: 3.2 + i * 2.3 + g.rng.next(), alive: true, out: 0, hp: 0.62, r: 11, hurt: 0 }); } g.sent += n; g.emit("send"); },
	helpers(g, dt) {
		const f = g.fly; for (const o of g.small) { if (!o.alive) { continue; } o.t += dt; o.go -= dt; o.hurt = Math.max(0, o.hurt - dt); let x = f.x * 0.55 + g.I.x * 0.45 + o.l + 34 * Math.sin(o.t * 0.9 + o.a), y = 420 + o.u + 16 * Math.sin(o.t * 1.3 + o.a), z = f.z - o.far; if (o.go < 0) { if (!o.mad) { o.mad = true; g.emit("mad"); } x = f.x; y = f.y; z = f.z + 90; } const vx = clamp((x - o.x) * 1.2, -80, 80), vy = clamp((y - o.y) * 1.2, -50, 50), vz = -f.v + clamp((z - o.z) * 1.1, -90, o.mad ? 78 : 110); o.x += vx * dt; o.y += vy * dt; o.z += vz * dt; o.roll = clamp(vx / 80, -0.7, 0.7);
			const d = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z); if (d < 13 && f.dead <= 0 && !g.done) { o.alive = false; g.down++; g.emit("pop", { x: o.x, y: o.y, z: o.z, chain: 1, n: 0 }); g.hurt("umbrella"); } else if (o.z > f.z + 60) { o.mad = false; o.go = 4 + 2 * g.rng.next(); o.z = f.z - 520; o.x = g.I.x + o.l; } }
		g.small = g.small.filter(o => o.alive || !g.done);
	},
	small(g, dt, input) {
		const alive = g.small.filter(o => o.alive), f = g.fly; g.wait -= dt; if (g.wait <= 0 && !g.sent) { this.send(g, 4); g.wait = 9; g.sayText("engine", "It throws umbrellas! Real ones, with motors! Cannon!"); } else if ((g.sent === 4 || g.sent === 8) && (!alive.length || g.wait <= -4)) { this.send(g, 4); g.wait = g.sent === 12 ? 16 : 9; }
		const c = choose(f, alive.filter(o => o.z < f.z), 900); g.foe = c?.d || null; g.target = g.foe; cannon(g, f, dt, input, alive.map(o => Object.assign(o, aimAt(f, o))), o => { g.down++; g.points += 100; g.emit("pop", { x: o.x, y: o.y, z: o.z, chain: 1, n: 100 }); }, 400);
		if (g.sent >= 12 && (!g.small.some(o => o.alive) || g.wait <= 0)) { g.part = "doors"; g.foe = null; g.small.forEach(o => { if (o.alive) { o.alive = false; g.emit("pop", { x: o.x, y: o.y, z: o.z, chain: 1, n: 0 }); } }); g.emit("big"); g.sayText("ops", "Four red doors keep it cool. They open only for some seconds. Break them all."); }
	},
	// Part two: one door after the other glows and opens. It throws balls of lightning while you wait.
	doors(g, dt, input) {
		const f = g.fly, I = g.I, d = g.doors[g.at], some = g.small.filter(o => o.alive); if (!d) { return; } g.hide = Math.max(0, g.hide - dt);
		// In the cloud: its helpers come first, the door is closed.
		if (some.length) { const c = choose(f, some.filter(o => o.z < f.z), 700); g.foe = c?.d || null; g.target = g.foe; g.closed = true; d.t = Math.max(d.t, 1); cannon(g, f, dt, input, some.map(o => Object.assign(o, aimAt(f, o))), o => { g.down++; g.points += 100; g.emit("pop", { x: o.x, y: o.y, z: o.z, chain: 1, n: 100 }); }, 400); return; } g.foe = null; if (g.hide > 2 && d.t < 3) { g.hide = 2; } d.t -= dt; if (d.t <= 0) { d.on = !d.on; d.t = d.on ? OPEN : SHUT; if (d.on) { g.emit("open"); } else { g.emit("shut"); } } d.open = clamp(d.open + (d.on ? dt : -dt) * 2.5, 0, 1); Object.assign(d, aimAt(f, d)); const ok = this.fits(g, d); d.label = ok ? "SHOOT!" : d.id === "top" ? "Higher!" : "Lower!"; g.target = d.on ? d : null; g.closed = !d.on;
		cannon(g, f, dt, input, d.on && ok ? [ d ] : [], () => { g.points += 500; g.at++; g.emit("boom", { x: d.x, y: d.y, z: d.z, big: true }); g.emit("door"); d.open = 1; if (g.at < 4) { const n = g.doors[g.at]; n.t = 2.6; if (g.at === 2) { g.hide = 13; this.send(g, 4); g.emit("hide"); g.sayText("ops", "It hides in a thundercloud! Stay behind its red lamps, and shoot what comes out!"); n.t = 10.5; } else { g.sayText("engine", n.id === "top" ? "One! The next one is on its roof. Climb!" : "Three! The last one is under its belly. Dive!"); } } else { g.part = "mouth"; g.balls = []; g.emit("mouth"); g.sayText("engine", "It is hungry for air! The back door opens. The heart is INSIDE. I am not looking."); } });
		g.ballT -= dt; if (g.ballT <= 0 && g.at < 4) { g.ballT = 1.9; const l = clamp(f.x - I.x, -60, 60), z = I.z + 165, y = I.y + clamp(f.y - I.y, -34, 40), t = Math.max(1.5, (f.z - z) / 85), side = Math.sin(f.h) * f.v * t * 0.8, rise = Math.sin(f.pitch) * f.v * t * 0.5, miss = g.rng.chance(0.55) ? 0 : 34; g.balls.push({ x: I.x + l, y, z, t: 0, vx: (f.x + side - I.x - l + g.rng.range(-miss, miss)) / t, vy: (f.y + rise - y + g.rng.range(-miss, miss) * 0.6) / t, vz: -IRON.speed + 85 }); g.emit("ball"); }
	},
	shells(g, dt) { const f = g.fly; for (const o of g.balls) { o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z) < 12 && f.dead <= 0 && !g.done) { o.t = 99; g.emit("zap", { x: o.x, y: o.y, z: o.z }); g.hurt("spark"); } else if (o.z > f.z + 12 && !o.by) { o.by = true; g.emit("miss"); g.points += 30; } } g.balls = g.balls.filter(o => o.t < 9 && o.z < f.z + 70); },
	// It breathes in. Go into the middle of the hole.
	mouth(g, dt) {
		const f = g.fly, I = g.I, l = f.x - I.x, u = f.y - I.y, b = f.z - I.z; I.mouth = Math.min(1, I.mouth + dt * 0.6); g.back = Math.max(0, (g.back || 0) - dt); if (b < 158 && !g.back) { if (Math.abs(l) < IRON.wide - 3 && Math.abs(u) < IRON.high - 2 && I.mouth > 0.8) { g.part = "in"; g.slide = [ l, u, 0, 0 ]; g.vb = 38; g.points += 300; g.emit("inside"); g.sayText("engine", "You are in it. IN it! Do not press anything!"); } else { g.back = 3; g.emit("broke", { x: f.x, y: f.y, z: f.z - 4 }); g.emit("edge"); g.hurt("edge"); g.sayText("engine", "That was the wall. The hole is the dark thing in the middle!"); } }
	},
	// Part three: through the machine. No wind in here, the jet slides.
	inside(g, dt, input, dx, dy) {
		const f = g.fly, I = g.I, S = g.slide, c = g.core; S[2] += (((input.right ? 1 : 0) - (input.left ? 1 : 0)) * 30 - S[2]) * Math.min(1, 5 * dt); S[3] += (((input.up ? 1 : 0) - (input.down ? 1 : 0)) * 24 - S[3]) * Math.min(1, 5 * dt); S[0] = clamp(S[0] + S[2] * dt, -17, 17); S[1] = clamp(S[1] + S[3] * dt, -9, 8); if (Math.abs(S[0]) === 17) { S[2] = 0; }
		const b0 = f.z - I.z; g.vb += ((c.alive ? 21 : 38) - g.vb) * Math.min(1, 1.6 * dt); const b = b0 - (IRON.speed + g.vb) * dt; f.t += dt; f.z = I.z + b; f.x = I.x + S[0]; f.y = I.y + S[1]; f.h += (0 - f.h) * Math.min(1, 6 * dt); f.pitch += (S[3] / 110 - f.pitch) * Math.min(1, 6 * dt); f.bank += (S[2] / 34 - f.bank) * Math.min(1, 6 * dt); f.v = IRON.speed + g.vb; f.alt = f.y; f.thrust = 0.6;
		const now = f.z - I.z; for (const q of g.gates) { if (!q.state && now < q.b) { const ok = this.good(q, S); q.state = ok ? 1 : 2; if (ok) { g.points += 150; g.emit("gate", { ok: true, i: g.gates.indexOf(q) }); } else { g.emit("broke", { x: f.x, y: f.y, z: f.z - 4 }); g.hurt("shutter"); } } }
		if (c.alive && now < IRON.core + 14) { g.emit("ram"); g.hurt("heart"); this.stop(g, true); } if (now < -IRON.half - 12 && !g.done) { this.out(g); }
	},
	good: (q, S) => q.side === "left" ? S[0] < -4 : q.side === "right" ? S[0] > 4 : q.side === "up" ? S[1] > 1 : S[1] < -1,
	in(g, dt, input) { const c = g.core, f = g.fly; if (!c.alive) { g.firing = false; return; } Object.assign(c, aimAt(f, c)); g.target = c; cannon(g, f, dt, input, [ c ], () => { g.points += 1000; this.stop(g); }, 260); },
	stop(g, bump) { const c = g.core; c.alive = false; g.emit("boom", { x: c.x, y: c.y, z: c.z, small: true }); g.emit("heart"); g.sayText("engine", bump ? "You flew INTO the heart? ...It works, too. Now OUT!" : "The heart stands still! Now out of there, OUT!"); },
	out(g) { const f = g.fly; g.part = "out"; f.v = 175; f.pitch = 0.05; g.points += Math.max(0, Math.round(150 - g.t)) * 10; g.emit("free"); g.sayText("ops", "It goes down, soft as a pillow. Nobody was on board. Look behind you!"); g.win(8.5); g.boomT = 0; g.foes = [ { jet: VELMORA, who: "hot", x: f.x - 150, y: f.y + 55, z: f.z + 40, h: 0, bank: 0, pitch: 0, alive: true, mode: "friend", name: "Red pilot", t: 0 } ]; },
	// The last picture: it breaks and sinks, and somebody from the other side flies beside you.
	after(g, dt) {
		const f = g.fly, I = g.I, o = g.foes[0]; g.boomT -= dt; if (g.boomT <= 0 && I.gone < 7) { g.boomT = 0.3; const l = g.rng.range(-170, 170); g.emit("burn", { x: I.x + l, y: I.y + 14, z: I.z + g.rng.range(-50, 60) }); }
		if (o) { const x = f.x - 40, y = f.y + 9, z = f.z + 16, vx = clamp((x - o.x) * 0.9, -40, 40), vy = clamp((y - o.y) * 0.9, -24, 24), vz = -f.v + clamp((z - o.z) * 0.8, -40, 40); o.x += vx * dt; o.y += vy * dt; o.z += vz * dt; o.bank += (clamp(vx / 60, -0.6, 0.6) - o.bank) * Math.min(1, 3 * dt); keepAway(g, f, o, safe(g.jet, o.jet) + 2, dt); if (!g.thanks && I.gone > 3.6) { g.thanks = true; g.emit("thanks"); g.sayText("young", "That was our mistake, and you cleaned it up. Now it can rain on both sides."); } }
	},
	limits: [ 0, 1 ],
	result(g, home) { const n = g.full - g.hearts; return { best: Math.round(g.points), unit: "points", medal: !home ? 0 : n === 0 ? 3 : n === 1 ? 2 : 1, points: Math.round(g.points), rows: [ [ "Doors", `${g.at} of 4` ], [ "Its heart", g.core.alive ? "still beats" : "stands still" ], [ "Hits", `${n}` ] ], next: "Gold: without a hit" }; },
	hud(g) {
		const h = { progress: g.part === "small" ? g.down / 12 * 0.25 : g.part === "doors" ? 0.25 + g.at * 0.11 : g.part === "mouth" ? 0.72 : g.part === "in" ? 0.75 + 0.25 * clamp((150 - (g.fly.z - g.I.z)) / 300, 0, 1) : 1 }, d = g.doors[g.at]; if (g.done) { return h; }
		if (g.part === "small") { h.goal = [ `Umbrellas: ${Math.min(12, g.down)} of 12`, g.down / 12, "good" ]; if (g.t < 12) { h.keys = [ [ "[SPACE] hold: cannon", 1 ], [ "[\u2190][\u2192][\u2191][\u2193] steer" ] ]; } }
		if (g.part === "doors" && d) { const ok = this.fits(g, d); h.goal = [ `Red doors: ${g.at} of 4`, d.on ? 1 - d.hp / d.full : g.at / 4, "good" ]; h.fig = g.foe ? [ "It hides!", "Hold [SPACE]" ] : [ d.text, !ok ? d.id === "top" ? "[\u2191] fly above it" : "[\u2193] fly below it" : d.on ? "Hold [SPACE] now!" : "Closed. Wait..." ]; if (g.t - g.beat < 60 && g.at === 0) { h.keys = [ [ "Fly around the white balls", 1 ], [ "[SPACE] when it is red" ] ]; } }
		if (g.part === "mouth") { const b = g.fly.z - g.I.z - 150; h.goal = [ "It breathes in!", clamp(1 - b / 240, 0, 1), "warn" ]; h.fig = [ g.back ? "Again!" : "Into the hole", "Stay in the middle" ]; }
		if (g.part === "in") { const q = g.gates.find(o => !o.state), S = g.slide; h.goal = g.core.alive ? [ "Its heart", g.core.hp / g.core.full, "bad" ] : [ "Out!", clamp((150 - (g.fly.z - g.I.z)) / 300, 0, 1), "warn" ]; if (q) { const ok = this.good(q, S), A = { left: "\u2190", right: "\u2192", up: "\u2191", down: "\u2193" }[q.side]; h.fig = [ ok ? "Good, stay" : `Gap: ${q.side}`, ok ? g.core.alive ? "Hold [SPACE]" : "Go!" : `[${A}] slide ${q.side}` ]; } }
		return h;
	},
	shouts: { send: [ "Umbrellas!", "Hold the cannon", true, 1.4 ], mad: null, pop: [ "Pop!", "", false, 0.6 ], big: [ "Now the big one", "Four red doors", false, 2 ], open: [ "A door opens!", "", false, 0.9 ], shut: null, ball: null, miss: null, zap: null, door: [ "Door broken!", "+500", false, 1.4 ], hide: [ "Into the cloud!", "Where is it?", true, 1.8 ], mouth: [ "It breathes in!", "Fly into the hole", true, 2 ], inside: [ "Inside!", "Slide to the gaps", false, 1.6 ], gate: [ "Through!", "+150", false, 0.6 ], broke: null, edge: [ "The wall!", "Once more", true, 1.4 ], ram: null, heart: [ "Its heart stops!", "GET OUT", true, 1.6 ], free: [ "You are out!", "", false, 2 ], burn: null, thanks: null, boom: null, nag: null, struck: null, won: null },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, I = g.I; void press; if (g.part === "in") {
			const now = f.z - I.z, q = g.gates.find(e => !e.state), S = g.slide; if (q) { if (plan.q !== q) { plan.q = q; plan.see = 0.1 + k.late * 1.1 * r.next(); plan.wrong = r.chance(k.slip * 0.8); } plan.see -= 0.05 + k.late * 0.3; if (plan.see < 0) { const s = plan.wrong && now - q.b > 22 ? { left: "right", right: "left", up: "down", down: "up" }[q.side] : q.side, far = { left: S[0] < -9, right: S[0] > 9, up: S[1] > 5, down: S[1] < -5 }[s]; if (!far) { o[s] = true; } } } o.fire = g.core.alive && !g.stop && r.chance(1 - k.slip); return; }
		if (g.part === "mouth") { const l = f.x - I.x + plan.n * 20, u = f.y - I.y + plan.n * 8; if (Math.abs(l) > 9) { o[angleTo(f, I.x, f.z - 200) > 0 ? "right" : "left"] = true; } if (Math.abs(u) > 7) { o[u > 0 ? "down" : "up"] = true; } return; }
		if (g.part === "doors") { const e = g.balls.find(q => { const t = (f.z - q.z) / (f.v + q.vz); return t > 0 && t < 1.9 - k.late && Math.hypot(q.x + q.vx * t - f.x - Math.sin(f.h) * f.v * t, q.y + q.vy * t - f.y) < 27; }); if (e) { if (plan.e !== e) { plan.e = e; plan.blind = r.chance(k.slip * 1.1); plan.side = e.x + e.vx > f.x ? "left" : "right"; } if (!plan.blind) { o[plan.side] = true; o[e.y > f.y ? "down" : "up"] = true; return; } } }
		const d = g.target; if (!d) { if (g.part === "doors" && g.doors[g.at]) { const y = I.y + g.doors[g.at].fly; if (Math.abs(y - f.y) > 26) { o[y > f.y ? "up" : "down"] = true; } } return; } if (g.part === "doors" && !this.fits(g, d)) { o[d.id === "top" ? "up" : "down"] = true; return; } const a = angleTo(f, d.x, d.z) + plan.n * 0.35, u = aimAt(f, d).up + plan.n * 0.15; if (Math.abs(a) > 0.06) { o[a > 0 ? "right" : "left"] = true; } if (Math.abs(u) > 0.06 && (g.foe === d || Math.abs(u) > 0.14)) { o[u > 0 ? "up" : "down"] = true; } o.fire = !g.stop && d.dist < 600 && Math.abs(a) < 0.24;
	}
};
