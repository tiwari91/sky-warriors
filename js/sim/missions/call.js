// Urgent call: somebody flies along the border at night, without lamps. New for the hands: look first. Fly beside him, let your lamp show who it is, and only then decide.
// The other side of the river is Velmora, a country that does not exist.
import { flyOpen } from "../air.js";
import { safe } from "../pair.js";
import { clamp } from "../rng.js";
import { wrap } from "../world.js";
import { VELMORA } from "./fight.js";
import { aimAt, angleTo, cannon, keepAway } from "./common.js";

export const LINER = { id: "liner", size: [ 36, 34, 11 ], turn: 0.5 }, SPY = { id: "spy", size: [ 10, 17, 3.4 ], turn: 0.8 };
export const BESIDE = 175;                              // so near your lamp shows him
const LOOK = 2.4, NEAR = 88, NERVE = 8, KIND = { liner: { jet: LINER, v: 106 }, spy: { jet: SPY, v: 96 }, red: { jet: VELMORA, v: 126 } };       // seconds to see him well, seconds of flying straight
export const call = {
	id: "call", name: "Urgent call", place: "border", theme: "moon", jet: "tejas", level: 2, plain: true, view: [ 0, 0 ], where: "River at the border, 3 at night", text: "Unknown planes, no lamps. Look first, then decide.", aim: "Look first. Then decide",
	start(g) {
		const p = g.land.way.beside(120, 420), f = g.fly; f.x = p.x; f.z = p.z; f.y = 320; f.h = p.p.h; f.v = 165; g.s = 120; g.lat = 420; g.no = 0; g.right = 0; g.slips = 0; g.crossed = 0; g.over2 = 0; g.shotsAt = 0; g.wave = 0; g.foes = []; g.big = null; g.wait = 1.2; g.order = g.rng.chance(0.5) ? [ "liner", "spy", "red" ] : [ "spy", "liner", "red" ];
		g.sayText("tower", "Good morning! It is three o'clock. Somebody flies along the river. No lamps, no answer.");
	},
	spawn(g) { const W = g.land.way, f = g.fly, p = W.beside(Math.max(60, g.s - 200), 380); f.x = p.x; f.z = p.z; f.h = p.p.h; f.y = 320; f.v = 150; g.over2 = 0; },
	// The next one comes out of the dark.
	next(g) {
		const kind = g.order[g.no], K = KIND[kind], o = g.c = { kind, jet: K.jet, v: K.v, s: g.s + (g.no ? 800 : 1000), lat: 330, lat0: g.no === 1 ? 135 : g.no ? 200 : 300, a: g.rng.range(0, 6), y: 300, h: 0, bank: 0, pitch: 0, t: 0, look: 0, seen: false, dist: 900, gap: 900, mode: "fly", push: [ 0, 0, 0 ], alive: true, hp: 0.55, r: 11, who: "hot", sp: K.v, name: `Unknown ${g.no + 1}`, first: true }; g.no++; if (kind === "red") { g.foes = [ o ]; g.big = null; } else { g.big = o; g.foes = []; } this.move(g, o, 0); g.emit("blip"); g.say([ [ "wso", "One spot on the radar. It says nothing about itself." ], [ "tower", "There is another one. Slow and quiet. Go and look." ] ]);
	},
	move(g, o, dt) {
		const W = g.land.way, f = g.fly; o.t += dt; let want = o.lat0 + 90 * Math.sin(o.t * 0.33 + o.a), v = o.v, y = 300 + 40 * Math.sin(o.t * 0.21 + o.a), hard = 26;
		if (o.mode === "flee") { want = o.lat - 200; v = 124; y += 70 * Math.sin(o.t * 1.1); hard = 15; } else if (o.mode === "home") { want = o.kind === "red" ? -900 : 1100; v = 135; hard = 62; y = 380; } else if (o.mode === "lost") { want = -300; hard = 22; } else if (o.mode === "behind") { want = g.lat + 12; v = clamp(f.v + (g.s - 150 - o.s) * 0.8, 60, 260); y = f.y + 14; hard = 60; } else if (o.mode === "beside") { want = g.lat + (g.lat > 250 ? -78 : 78); v = clamp(f.v + (g.s + 26 - o.s) * 0.7, 60, 230); y = f.y; hard = 60; } else if (o.mode === "follow") { want = g.lat + 20; hard = 34; v = clamp(o.v + (g.s - 150 - o.s) * 0.3, 80, 150); y = f.y - 4; }
		o.sp += clamp(v - o.sp, -45 * dt, 45 * dt); o.s += o.sp * dt; o.side = (o.side || 0) + (clamp((want - o.lat) * 0.7, -hard, hard) - (o.side || 0)) * Math.min(1, 1.6 * dt); o.lat += o.side * dt; o.yy = (o.yy ?? 300) + clamp((y - (o.yy ?? 300)) * 0.9, -32, 32) * dt;
		const b = W.beside(o.s, o.lat); o.x = b.x + o.push[0]; o.z = b.z + o.push[2]; o.y = o.yy + o.push[1]; const yaw = b.p.h + Math.atan2(o.side, o.sp), turn = dt ? wrap(yaw - o.h) / dt : 0; if (!dt) { o.h = yaw; } else { o.h = wrap(o.h + wrap(yaw - o.h) * Math.min(1, 4 * dt)); o.bank += (clamp(turn * 1.4, -0.7, 0.7) - o.bank) * Math.min(1, 2.5 * dt); o.pitch = clamp((y - o.yy) / 400, -0.12, 0.12); }
		keepAway(g, f, o, safe(g.jet, o.jet) + 3, dt); const k = Math.max(0, 1 - 0.7 * dt); o.push = [ (o.x - b.x) * k, (o.y - o.yy) * k, (o.z - b.z) * k ];
	},
	slip(g, why, told) { g.slips++; g.points = Math.max(0, g.points - 300); if (g.hearts > 1) { g.hearts--; g.emit("slip", { why }); } else { g.hearts = 0; g.lose(told); } },
	step(g, dt, hit, input) {
		const f = g.fly, W = g.land.way, o = g.c; let help = 0, cruise = 172, y = 310; if (o && o.alive) { o.dist = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z); o.gap = o.s - g.s; const near = o.dist < 520 && [ "fly", "decide", "lost" ].includes(o.mode), slot = o.mode === "follow" ? null : W.beside(o.s + (near ? 120 : 0), o.lat + (g.lat > o.lat ? 1 : -1) * (near ? 74 : 40)), a = slot ? angleTo(f, slot.x, slot.z) : 0; y = o.y + 6; help = clamp(a * 1.2, -0.4, 0.4); if (near) { cruise = clamp(o.sp + (o.gap - 112) * 0.55, 88, 172); } else if (o.mode === "flee") { cruise = clamp(o.sp + (o.gap - 190) * 0.5, 100, 180); help = clamp(angleTo(f, o.x, o.z) * 1.3, -0.4, 0.4); } else if (o.gap < -80) { cruise = 100; } }
		const p0 = W.at(g.s + 130); if (!o || !o.alive || [ "behind", "beside", "follow", "home" ].includes(o.mode)) { const q = W.beside(g.s + 240, clamp(g.lat, 140, 520)); help = clamp(angleTo(f, q.x, q.z) * 1.1, -0.4, 0.4); cruise = o && o.mode === "follow" ? 118 : 130; if (!o || !o.alive) { cruise = 165; } } if (g.lat > 1000) { help = clamp(wrap(p0.h - 0.5 - f.h), -0.5, 0.5); }
		g.wave = Math.max(0, g.wave - dt); flyOpen(f, g.jet, g.land, input, { ...hit, nozzle: false }, dt, (e, m) => g.emit(e, m), { cruise, help, grip: 0.3, pitch: clamp((y - f.y) / 170, -0.2, 0.2), low: 14 }); f.spin = g.wave > 0 ? Math.sin((1.3 - g.wave) * 9.7) * 0.55 : 0;
		const p = W.follow(f.x, f.z, g.s); g.s = p.s; g.lat = p.lat; if (o) { this.move(g, o, dt); o.dist = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z); o.gap = o.s - g.s; Object.assign(o, { ...aimAt(f, o) }); } if (g.done) { g.firing = false; return; }
		// The river is the border.
		if (g.lat < 0) { g.over2 += dt; if (g.over2 > 0.6 && !g.toldB) { g.toldB = true; g.emit("border"); g.sayText("ops", "You are over the river! Come back, now!"); } if (g.over2 > 5) { g.over2 = 0; g.crossed++; this.slip(g, "border", "Too long over the river. Now two countries are awake"); if (g.done) { return; } } } else { g.over2 = Math.max(0, g.over2 - 2 * dt); if (g.lat > 40) { g.toldB = false; } }
		if (g.s > W.total - 900) { g.sayText("ops", "Your tank is empty. Somebody else must look."); g.lose("Out of fuel"); return; }
		if (!o || !o.alive) { g.firing = false; g.target = null; g.wait -= dt; if (g.wait <= 0 && g.no < 3) { this.next(g); } return; } g.target = o.mode === "home" || o.mode === "behind" ? null : o; g.peek = o.mode === "behind" ? o : null;
		// A finger on the trigger is only right for a machine that you have looked at.
		if (hit.fire && !(o.kind === "spy" && o.seen)) { g.shotsAt++; if (g.shotsAt === 1 && !(o.kind !== "spy" && o.seen)) { g.emit("safe"); g.sayText("ops", "FINGER OFF! You do not know who it is! Look first!"); g.points = Math.max(0, g.points - 200); } else if (o.kind === "red") { g.sayText("ops", "He did not shoot. You did. Come home. Now."); g.lose("You fired at a pilot who did nothing"); return; } else { g.sayText("ops", "There are people inside! Come home. Give me your gloves."); g.lose("You fired without looking"); return; } }
		this[o.mode]?.(g, o, dt, hit, input); if (!g.done && g.t - g.beat > 13) { g.emit("nag"); g.sayText("wso", { fly: "Come on, nearer. I cannot see a thing from here.", decide: "He does not know what we want. Rock the wings: E!", beside: "He waits for a sign. Rock the wings: E!", follow: "Stay in front of it. It is big, and it is shy.", flee: "It still runs! Nose on it, and hold the cannon!", behind: "Do nothing. That is an order from your own back seat." }[o.mode] || "Quiet night."); }
	},
	idle(g, dt) { if (g.c) { this.move(g, g.c, dt); } },
	// Fly beside him: the lamp shows him bit by bit.
	fly(g, o, dt) {
		const by = o.dist < BESIDE && o.gap < NEAR && o.gap > -12; o.lit = by; if (by && !o.shown) { o.shown = true; g.emit("shine"); } o.look = clamp(o.look + (by ? dt / LOOK : -dt * 0.12), 0, 1); if (o.dist > 1700) { this.slip(g, "lost", "The unknown plane got away"); this.away(g, o); return; }
		if (o.look >= 1) { o.seen = true; o.mode = "decide"; o.since = g.t; g.points += 300 + Math.max(0, Math.round((24 - o.t) * 20)); g.right++; g.emit("known", { kind: o.kind }); if (o.kind === "liner") { o.name = "Passenger plane"; g.sayText("tower", "Windows! That is a passenger plane, and everybody is asleep. No power, no compass. Rock your wings: \"follow me\"!"); } else if (o.kind === "spy") { o.name = "Spy drone"; o.mode = "flee"; g.sayText("ops", "Nobody inside, only a big camera. It runs to the river. Take it down before it gets there!"); } else { o.name = "Red jet"; o.mode = "behind"; g.nerve = 0; g.sayText("ops", "A fighter! He goes behind you. He wants you to lose your nerve. Do NOT shoot. Fly straight."); } }
	},
	// Done: he flies away. Some seconds later there is the next spot on the radar.
	home(g, o) { if (o.kind !== "red" && g.t > o.t0 + 4.5) { this.away(g, o); } },
	away(g, o) { o.alive = false; g.big = null; g.foes = []; g.peek = null; g.wait = 1.6; if (g.no >= 3 && !g.done) { this.over(g); } },
	over(g) { g.points += Math.max(0, 600 - 200 * g.slips); g.sayText("ops", g.slips ? "Quiet again on the river. We will talk about the rest." : "Quiet again on the river. Nobody fired at anybody. That is the best night there is."); g.win(4.5); },
	waves(g, o, hit) { if (hit.nozzle && g.wave === 0) { g.wave = 1.3; g.emit("wings"); if (o.dist < 330) { return true; } g.sayText("wso", "He cannot see that from here. Nearer!"); } return false; },
	decide(g, o, dt, hit) {
		o.lit = o.dist < BESIDE + 60; if (this.waves(g, o, hit)) { g.points += 300; if (o.kind === "red") { o.mode = "home"; o.t0 = g.t; g.emit("salute"); g.sayText("young", "Thank you. Your tea stall has a nice lamp. I steered by it all night."); this.over(g); return; } o.mode = "follow"; o.led = 0; g.emit("follows"); g.sayText("boat2", "This is flight one-one-two. We see you, little one! One hundred and forty people say hello. Lead us!"); return; }
		if (o.kind === "liner" && g.t > o.since + 15) { o.lat0 = -260; if (o.lat < -30) { g.sayText("ops", "It flew over the river. This will be a very long phone call."); this.slip(g, "gone", "The passenger plane flew over the border"); o.alive = false; this.away(g, o); } }
	},
	// Show the big plane the way: stay in front of it.
	follow(g, o, dt) { const ok = o.gap < -45 && o.dist < 420; o.led = clamp(o.led + (ok ? dt / 7 : -dt * 0.05), 0, 1); if (o.led >= 1) { g.points += 500; o.mode = "home"; o.t0 = g.t; g.emit("landed2"); g.sayText("boat2", "We see your runway lamps! The children wave. Good night, little one!"); } else if (g.t > o.since + 34) { g.sayText("ops", "The big plane found a runway by itself. In a field."); this.slip(g, "gone", "The passenger plane lost you"); this.away(g, o); } },
	flee(g, o, dt, hit, input) {
		cannon(g, g.fly, dt, input, [ o ], () => { g.points += 600; o.alive = false; g.emit("boom", { x: o.x, y: o.y, z: o.z, small: true }); g.sayText("ops", "The camera is in the river. The fish may look at the pictures."); this.away(g, o); }, 560); if (o.alive && o.lat < -25) { g.sayText("ops", "It is over the river, with all our pictures. Even the one of the kitchen."); this.slip(g, "gone", "The spy drone got away with the pictures"); this.away(g, o); }
	},
	// He sits behind you and aims. Nothing happens to a pilot who stays calm.
	behind(g, o, dt) {
		const f = g.fly, calm = Math.abs(f.bank) < 0.42 && g.lat > 0; o.t1 = (o.t1 || 0) + dt; g.calm = calm; if (o.t1 < 1.5) { return; } g.nerve = clamp(g.nerve + (calm ? dt / NERVE : -dt * 0.4), 0, 1); g.tick = (g.tick || 0) - dt; if (g.tick <= 0) { g.tick = 0.62 - 0.35 * g.nerve; g.emit("beep"); } if (g.nerve > 0.5 && !o.half) { o.half = true; g.emit("aims"); g.sayText("wso", "He aims at us. He only aims. Breathe. I count sheep. Eleven."); }
		if (g.nerve >= 1) { o.mode = "beside"; o.since = o.since2 = g.t; g.peek = null; g.points += 500; g.emit("calm"); g.sayText("young", "You did not shoot. Good. My compass is broken, I am twenty-two, and I want to go home."); } else if (o.t1 > 26) { g.sayText("ops", "He had enough of your dancing. He went home alone, and very nervous."); this.slip(g, "nerve", "You lost your nerve"); this.away(g, o); }
	},
	beside(g, o, dt, hit) { o.seen = true; if (g.t > o.since2 + 1.2) { o.mode2 = true; this.decide(g, o, dt, hit); if (g.t > o.since2 + 14 && o.mode === "beside") { this.over(g); o.mode = "home"; } } },
	limits: [ 0, 1 ],
	result(g, home) { return { best: Math.round(g.points), unit: "points", medal: !home ? 0 : g.slips === 0 && g.shotsAt === 0 ? 3 : g.slips < 2 ? 2 : 1, points: Math.round(g.points), rows: [ [ "Looked first", `${g.right} of 3` ], [ "River", g.crossed ? `crossed ${g.crossed === 1 ? "once" : `${g.crossed} times`}` : "never crossed" ], [ "Wrong shots", g.shotsAt ? `${g.shotsAt}` : "none" ] ], next: "Gold: no mistake, no wrong shot" }; },
	hud(g) {
		const o = g.c, f = g.fly, on = o && o.alive, h = { progress: clamp((g.no - (on ? 1 : 0) + (on ? o.look * 0.5 : 0)) / 3, 0, 1) }; h.goal = [ `Unknown planes: ${Math.min(3, g.no)} of 3`, g.no / 3, "good" ]; if (g.over2 > 0.3) { h.alarm = [ "Border! Back over the river [\u2192]", clamp(1 - g.over2 / 5, 0, 1), "bad" ]; }
		if (!on) { h.fig = [ g.no < 3 ? "Quiet..." : "Quiet", "Follow the river" ]; if (g.t < 9) { h.keys = [ [ "[W] faster", 1 ], [ "[\u2190][\u2192][\u2191][\u2193] fly" ] ]; } return h; }
		if (o.mode === "fly") { h.fig = o.lit ? [ "Look at him...", "Stay beside him" ] : o.dist < 430 ? [ `${Math.round(o.dist)} m`, o.gap > NEAR ? "[W] a little nearer" : o.gap < -12 ? "[S] you are too far in front" : "Nearer to him" ] : [ `${Math.round(o.dist)} m`, "[W] catch him" ]; if (o.look > 0.02) { h.goal = [ "Who is it?", o.look, "warn" ]; } if (g.no === 1) { h.keys = [ [ "[W] beside him", 1 ], [ "do NOT shoot", 1 ] ]; } } else if (o.mode === "decide" || o.mode2 && o.mode === "beside") { h.fig = [ o.name, "[E] rock your wings" ]; h.keys = [ [ "[E] \"follow me\"", 1 ], [ "[SPACE] shoot" ] ]; } else if (o.mode === "follow") { h.goal = [ "Show the way", o.led, "good" ]; h.fig = [ o.gap < -45 ? "Good, stay here" : "Fly in front of it", o.gap < -45 ? "It follows you" : "[W] faster" ]; } else if (o.mode === "flee") { h.goal = [ "Way to the river", clamp(o.lat / 300, 0, 1), o.lat > 150 ? "good" : o.lat > 70 ? "warn" : "bad" ]; h.fig = [ o.name, "Hold [SPACE]" ]; h.keys = [ [ "[SPACE] hold: cannon", 1 ], [ "Nose on the drone" ] ]; } else if (o.mode === "behind") { h.goal = [ "Your nerve", g.nerve || 0, g.calm ? "good" : "bad" ]; h.fig = [ g.calm ? "Calm. Straight" : "Too wild!", "Hands off [SPACE]" ]; h.keys = [ [ "Fly straight", 1 ], [ "do NOT shoot", 1 ] ]; }
		return h;
	},
	shouts: { boom: [ "Splash!", "+600", false, 1.4 ], blip: [ "A spot on the radar", "Who is it?", false, 1.4 ], shine: null, known: [ "Now you know!", "+300", false, 1.2 ], follows: [ "It follows you!", "+300", false, 1.4 ], landed2: [ "They are safe!", "+500", false, 1.6 ], wings: null, salute: null, aims: null, calm: [ "Nerves of steel!", "+500", false, 1.8 ], safe: [ "FINGER OFF!", "Look first", true, 1.8 ], border: [ "Over the border!", "Turn back", true, 1.4 ], slip: [ "A mistake", "One heart less", true, 1.4 ], nag: null, won: [ "Quiet night", "", false, 3 ] },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, c = g.c; if (f.alt < 60) { o.up = true; } if (g.lat < 30) { plan.b ??= r.chance(1 - k.slip) ? 0 : 3 * r.next(); if ((plan.b -= 0.1) <= 0) { o.right = true; } return; } plan.b = undefined; if (!c || !c.alive) { return; } if (plan.no !== g.no) { plan.no = g.no; plan.dumb = r.chance(k.slip * k.slip * 2.2); plan.at = undefined; plan.slow = 0.5 + k.late * 4 * r.next(); }
		if (c.mode === "fly") { if (plan.dumb && c.dist < 480 && c.look < 0.6) { if (r.chance(0.08)) { press("fire"); } } o.fast = c.gap > (c.dist < 430 ? 66 : 0) + plan.n * 60; o.slow = c.gap < 22 + plan.n * 40; if (c.dist > 200 && Math.abs(c.to) > 0.35) { o[c.to > 0 ? "right" : "left"] = true; } return; }
		if (c.mode === "decide" || c.mode === "beside" && c.mode2) { plan.at ??= g.t + plan.slow; if (g.t > plan.at) { if (plan.dumb && r.chance(0.4)) { press("fire"); } else { press("nozzle"); } plan.at = g.t + 1.6; } return; } if (c.mode === "follow") { o.fast = c.gap > -90 + plan.n * 60; return; }
		if (c.mode === "flee") { plan.at ??= g.t + plan.slow * 0.8; const a = c.to + plan.n * 0.35, u = c.up + plan.n * 0.15; if (Math.abs(a) > 0.05) { o[a > 0 ? "right" : "left"] = true; } if (Math.abs(u) > 0.05) { o[u > 0 ? "up" : "down"] = true; } o.fast = c.dist > 300; o.fire = g.t > plan.at && c.ang < 0.2 && c.dist < 540 && !g.stop; return; }
		if (c.mode === "behind") { if (Math.abs(plan.n) > 0.18) { o[plan.n > 0 ? "right" : "left"] = true; } if (plan.dumb && r.chance(0.02)) { press("fire"); } }
	}
};
