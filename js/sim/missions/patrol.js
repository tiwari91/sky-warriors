// Sea patrol: find a fishing boat in the fog by the sound of its radio, then draw a road of light for the rescue ship. New for the hands: fly by ear, and show somebody else the way.
import { flyOpen } from "../air.js";
import { BUOY, LOST, PORT, REEF } from "../places.js";
import { clamp } from "../rng.js";
import { angleTo } from "./common.js";

export const SEEN = 215, GLOW = 640;                    // so near you must be to see something in the fog; so far a sailor sees a light
const LIGHTS = 14, BURN = 100, SPEED = 46, AHEAD = 1.8, SINK = 118;      // lights under the wings, seconds they burn, speed of the ship, how far in front of you a light comes down (seconds), how long the boat floats
const D = Math.hypot(LOST.x - PORT.x, LOST.z - PORT.z), ux = (LOST.x - PORT.x) / D, uz = (LOST.z - PORT.z) / D;
export const along = p => (p.x - PORT.x) * ux + (p.z - PORT.z) * uz;
export const patrol = {
	id: "patrol", name: "Sea patrol", place: "mist", theme: "fog", jet: "tejas", level: 2, where: "Open sea, morning fog", text: "Find a lost boat by ear. Then light the way for the ship.", aim: "Follow the radio to the lost boat", view: [ 6, 6 ], plain: true,
	start(g) {
		const f = g.fly; g.part = "hear"; g.seek = { ...BUOY, id: "buoy" }; g.lights = []; g.left = LIGHTS + (g.life?.plan?.friends ? 4 : 0); g.used = 0; g.ping = 1; g.ear = 0; g.hull = 3; g.sink = 0; g.boat = { x: LOST.x, z: LOST.z, seen: false, name: "Boat" }; g.ship = { x: PORT.x, z: PORT.z, h: Math.atan2(ux, -uz), v: 0, wait: 0, name: "Ship", seen: false }; g.whale = null; f.x = 0; f.z = 1950; f.y = 80; f.h = -0.05; f.v = 125; g.veil = 0; g.spot = null;
		g.sayText("tower", "A fishing boat is lost in the fog. Its radio still sings. Fly to where it is loudest.");
	},
	spawn(g) { const f = g.fly, t = g.part === "hear" ? g.seek : g.part === "back" ? g.ship : g.boat, a = Math.atan2(t.x - 0, -(t.z - 300)); f.x = clamp(f.x, -1500, 1500); f.z = clamp(f.z, -1500, 1700); let n = 0; while (n++ < 40 && g.land.land(f.x, f.z) > -4) { f.x += 40; f.z += 25; } f.y = 120; f.h = Math.atan2(t.x - f.x, -(t.z - f.z)) || a; f.v = 120; },
	step(g, dt, hit, input) {
		const f = g.fly, goal = g.part === "hear" ? null : g.target, to = goal ? angleTo(f, goal.x, goal.z) : 0; flyOpen(f, g.jet, g.land, input, hit, dt, (e, m) => g.emit(e, m), { cruise: 122, low: 9, help: Math.abs(to) < 0.6 ? clamp(to * 0.8, -0.2, 0.2) : 0, grip: 0.2, pitch: clamp((72 - f.y) / 160, -0.16, 0.16) });
		const k = f.v * AHEAD; g.spot = { x: f.x + Math.sin(f.h) * k, z: f.z - Math.cos(f.h) * k }; this[g.part](g, dt); this.world(g, dt); if (!g.done && g.t - g.beat > 15) { this.call(g); }
		if (hit.fire && g.part !== "hear" && g.left > 0 && !(g.wait > 0) && !g.done) { g.left--; g.used++; g.wait = 0.3; g.lights.push({ x: g.spot.x, z: g.spot.z, x0: f.x, y0: f.y - 2, z0: f.z, t: 0, u: along(g.spot) }); g.emit("light2"); if (g.left === 0) { g.emit("nolight"); } else if (g.left === 4) { g.sayText("wso", "Four lights left. Only near the rocks now."); } } g.wait = Math.max(0, (g.wait || 0) - dt);
	},
	// Nothing happened for a while: somebody calls, and it helps.
	call(g) {
		g.emit("horn"); if (g.part !== "hear") { g.say(g.part === "back" ? [ [ "ship", "I blow my horn, pilot. West of the boat. Can you hear it?" ] ] : [ [ "boat", "We hear the horn! We bang on the soup pot!" ], [ "ship", "I blow my horn, so that nobody drives into me." ] ]); return; }
		const a = angleTo(g.fly, g.seek.x, g.seek.z); g.sayText("wso", Math.abs(a) > 2.4 ? "The song is behind us. Turn around." : a > 0.35 ? "I think the song comes from the right." : a < -0.35 ? "I think the song comes from the left." : "Straight on. My left ear says yes, my right ear too.");
	},
	// Part one: louder means straight ahead, and near.
	hear(g, dt) {
		const f = g.fly, q = g.seek, d = Math.hypot(q.x - f.x, q.z - f.z), a = Math.abs(angleTo(f, q.x, q.z)), face = Math.max(0, 1 - a / 1.7), loud = clamp(face ** 1.6 * (0.42 + 0.58 * clamp(1 - d / 2200, 0, 1)), 0, 1); g.loud = loud; g.ear += (loud - g.ear) * Math.min(1, 7 * dt); g.ping -= dt * (0.7 + 6 * loud); if (g.ping <= 0) { g.ping = 1; g.emit("beep2", { k: loud }); }
		if (g.t > 150) { g.sayText("tower", "The radio is silent now. A fishing friend found the boat. Come home."); g.lose("The radio battery is empty"); return; } if (g.t > 110 && !g.told2) { g.told2 = true; g.emit("bail2"); g.sayText("boat", "The radio gets tired! Forty seconds, then no more songs!"); }
		if (d < SEEN) {
			if (q.id === "buoy") { g.points += 300; g.seek = { ...LOST, id: "boat" }; g.emit("crow"); g.sayText("wso", "That is a buoy. With a crow. The crow has a radio! Listen again, there is a second song."); } else {
				g.part = "back"; g.boat.seen = true; g.points += 500; g.emit("found"); g.sayText("boat", "Here! Six people and one dog! Water comes in, we use the soup pot!"); g.target = g.ship; g.sayText("ship", "I come from the west! But I see no rocks. Drop lights on your way to me, beside them!"); } }
	},
	// Part two: to the ship. On the way you already see the rocks.
	back(g) { const f = g.fly; g.target = g.ship; g.ship.dist = Math.hypot(g.ship.x - f.x, g.ship.z - f.z); if (g.ship.dist < SEEN + 60) { g.part = "lead"; g.ship.seen = true; g.emit("ready"); g.sayText("ship", g.used > 1 ? "I see your belly, pilot! And your lights! Full speed!" : "I see your belly, pilot! But no lights. Turn around and draw me a road!"); } },
	// Part three: the ship goes from light to light.
	lead(g) { const f = g.fly, S = g.ship, far = Math.hypot(S.x - f.x, S.z - f.z); g.target = S.wait > 1.5 && !g.whale || far > 1300 ? S : g.boat; g.target.dist = Math.hypot(g.target.x - f.x, g.target.z - f.z); if (g.target.dist < 60) { g.target = null; } },
	idle(g, dt) { this.world(g, dt); },
	world(g, dt) {
		const f = g.fly, S = g.ship; for (const q of g.lights) { q.t += dt; } if (g.done) { S.v *= 1 - 0.8 * dt; return; }
		if (g.boat.seen) { g.sink = Math.min(1, g.sink + dt / SINK); if (g.sink > 0.62 && !g.told) { g.told = true; g.emit("bail"); g.sayText("boat", "The water is faster than the soup pot! Hurry!"); } if (g.sink >= 1) { g.sayText("boat", "We sit on a rock now, all of us, dog too. The boat is gone."); g.lose("The boat sank. Everybody sits on a rock"); return; } }
		if (g.part !== "lead") { return; }
		// The whale: it sleeps in the way. Fly low over it and it dives.
		const u = along(S), W = g.whale; if (!W && u > D * 0.5) { g.whale = { x: S.x + Math.sin(S.h) * 105, z: S.z - Math.cos(S.h) * 105, h: S.h + 1.4, t: 0, up: 0 }; g.emit("whale"); g.sayText("ship", "Stop! A whale! It sleeps in front of my nose! Wake it up, pilot: fly low over it!"); } else if (W && !W.gone) { W.t += dt; W.up = Math.min(1, W.up + dt * 0.6); g.target = W; W.name = "Whale"; W.dist = Math.hypot(W.x - f.x, W.z - f.z); if (W.dist < 120 && f.y < 55 || W.t > 24) { W.gone = true; W.kind = W.t <= 24; if (W.kind) { g.points += 300; } g.emit("dive", { x: W.x, y: 0, z: W.z }); g.sayText("ship", W.kind ? "It waved with its tail! I drive on!" : "It woke up by itself. At last."); } } else if (W) { W.up = Math.max(0, W.up - dt * 0.8); }
		// Which light does the captain follow? The nearest one that brings him forward.
		let goal = null, best = 1e9; const near = D - u < 410; for (const q of g.lights) { if (q.t < 1.1 || q.t > BURN || q.off) { continue; } const d = Math.hypot(q.x - S.x, q.z - S.z); if (d < 36) { q.off = true; g.points += 50; g.emit("follow", { x: q.x, y: 4, z: q.z }); continue; } if (d > GLOW || q.u < u - 40 || Math.hypot(q.x - LOST.x, q.z - LOST.z) > Math.hypot(S.x - LOST.x, S.z - LOST.z) + 20) { continue; } if (d < best) { best = d; goal = q; } } if (near) { goal = g.boat; } if (S.around && (S.around.t -= dt) > 0) { goal = S.around.p; } g.next = goal;
		const stop = W && !W.gone || S.stop > 0; S.stop = Math.max(0, (S.stop || 0) - dt); const want = goal && !stop ? SPEED : 0; S.v += clamp(want - S.v, -26 * dt, 15 * dt); S.wait = goal || stop ? 0 : S.wait + dt; if (S.wait > 6 && !(S.nag > g.t)) { S.nag = g.t + 13; g.emit("dark"); g.say([ [ "ship", "No light here, pilot. I wait. I sing." ], [ "ship", "I see only soup. Where is the next light?" ] ]); }
		if (goal) { const a = Math.atan2(goal.x - S.x, -(goal.z - S.z)) - S.h, t = Math.atan2(Math.sin(a), Math.cos(a)); S.h += clamp(t, -1.1 * dt, 1.1 * dt); S.lean = clamp(t, -0.4, 0.4); } S.x += Math.sin(S.h) * S.v * dt; S.z -= Math.cos(S.h) * S.v * dt;
		for (const r of REEF) { const x = S.x - r.x, z = S.z - r.z, d = Math.hypot(x, z) || 1; if (d < r.r + 7) { S.x += x / d * (r.r + 11 - d); S.z += z / d * (r.r + 11 - d); if (!(S.safe > g.t)) { S.safe = g.t + 4; S.stop = 1.6; S.v = 0; g.hull--; g.emit("scratch", { x: S.x, y: 2, z: S.z }); if (g.hull <= 0) { g.sayText("ship", "Three holes. Now I am the one who needs a ship."); g.lose("The ship hit too many rocks"); return; } g.sayText("ship", [ "", "One more and I swim!", "Ouch! A rock! Put the lights beside them, not on them!" ][g.hull]); } S.around = { p: r.road, t: 6 }; } }
		if (Math.hypot(S.x - LOST.x, S.z - LOST.z) < 42) { g.points += Math.round((1 - g.sink) * 1500) + g.hull * 300 + g.left * 40; g.emit("saved2", { x: LOST.x, y: 6, z: LOST.z }); g.sayText("boat", "Six people, one dog, and the soup pot. All dry! Come for dinner!"); g.win(3.6); }
	},
	limits: [ 0.72 ],
	result(g, home) { return { best: Math.round(g.points), unit: "points", medal: home && g.hull === 3 && g.sink < this.limits[0] && g.hearts === g.full ? 3 : g.hull >= 2 && g.sink < 0.88 ? 2 : 1, points: Math.round(g.points), rows: [ [ "Water in the boat", `${Math.round(g.sink * 100)}%` ], [ "Ship", [ "sinking", "two scratches", "one scratch", "not a scratch" ][Math.max(0, g.hull)] ], [ "Lights used", `${g.used} of ${LIGHTS}` ] ], next: "Gold: no scratch, no hit, less than 72% water" }; },
	hud(g) {
		const f = g.fly, o = { progress: g.part === "hear" ? g.seek.id === "buoy" ? 0.1 : 0.25 : g.part === "back" ? 0.4 : 0.5 + 0.5 * clamp(along(g.ship) / D, 0, 1) };
		if (g.part === "hear") { const a = angleTo(f, g.seek.x, g.seek.z); o.goal = [ g.ear > 0.75 ? "Radio: very loud!" : g.ear > 0.45 ? "Radio: louder" : g.ear > 0.15 ? "Radio: quiet" : "Radio: only noise", g.ear, g.ear > 0.6 ? "good" : g.ear > 0.3 ? "warn" : "bad" ]; if (g.t > 4) { o.fig = [ "Listen", Math.abs(a) < 0.16 ? "Straight ahead!" : g.ear < 0.3 ? `Turn until it is loud ${a > 0 ? "[\u2192]" : "[\u2190]"}` : `A little ${a > 0 ? "[\u2192]" : "[\u2190]"}` ]; } if (g.t < 8) { o.keys = [ [ "[\u2190][\u2192] turn to the sound", 1 ], [ "[W] faster" ] ]; } return o; }
		o.goal = [ `Water in the boat ${Math.round(g.sink * 100)}%${g.hull < 3 ? ` &nbsp; Ship ${"\u25cf".repeat(g.hull)}${"\u25cb".repeat(3 - g.hull)}` : ""}`, g.sink, g.sink < 0.5 ? "good" : g.sink < 0.72 ? "warn" : "bad" ]; if (g.part === "back") { o.fig = [ `Lights: ${g.left}`, "[SPACE] beside the rocks" ]; if (g.used < 3) { o.keys = [ [ "[SPACE] light into the ring", 1 ], [ "Fly to the ship, one light at every rock" ] ]; } return o; } const W = g.whale;
		if (W && !W.gone) { o.alarm = [ f.y > 55 ? "Whale! Low over it [\u2193]" : "Low enough! Go on", clamp(1 - W.dist / 900, 0, 1), "warn" ]; } else if (g.ship.wait > 1.5) { o.alarm = [ "The ship sees no light: [SPACE]", clamp(g.ship.wait / 10, 0, 1), "warn" ]; }
		o.fig = [ `Lights: ${g.left}`, g.used < 1 ? "[SPACE] drop a light" : "Around the rocks" ]; if (g.used < 3) { o.keys = [ [ "[SPACE] light into the ring", 1 ], [ "One every few seconds, beside the rocks" ] ]; } return o;
	},
	shouts: { crow: [ "A crow with a radio!", "+300", false, 2 ], found: [ "The boat!", "+500", false, 1.8 ], ready: [ "The ship!", "It follows your lights", false, 2 ], light2: null, follow: [ "The ship follows!", "+50", false, 0.9 ], beep2: null, horn: null, bail2: [ "The radio gets weak!", "", true, 1.6 ], nolight: [ "No lights left", "", true, 1.4 ], bail: [ "The boat sinks!", "", true, 1.6 ], whale: [ "A WHALE!", "Wake it: fly low", true, 2.2 ], dive: [ "It dives!", "", false, 1.4 ], dark: null, scratch: [ "The ship hit a rock!", "", true, 1.4 ], saved2: null, won: [ "Everybody is dry!", "", false, 3 ] },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, S = g.ship, sg = v => { const a = angleTo(f, v.x, v.z) + plan.n * 0.5; if (Math.abs(a) > 0.06) { o[a > 0 ? "right" : "left"] = true; } return a; }; if (f.rock || f.alt < 20) { o.up = true; }
		if (g.part === "hear") { sg(g.seek); return; } const W = g.whale; if (W && !W.gone) { const a = sg(W); if (Math.abs(a) < 0.5 && W.dist < 600 && !f.rock) { o.down = f.y > 38; } return; }
		// The road: beside every rock on the free side. The bot draws it bit by bit, and starts again where the ship sees nothing.
		plan.road ??= REEF.map(q => ({ x: q.road.x + r.gauss() * (6 + k.noise * 190), z: q.road.z + r.gauss() * (6 + k.noise * 190) })); const u = along(S), dark = p => along(p) > u + 25 && !g.lights.some(q => !q.off && q.t < BURN - 25 && Math.hypot(q.x - p.x, q.z - p.z) < 110), ahead = plan.road.filter(q => dark(q) && Math.abs(angleTo(f, q.x, q.z)) < 1 && Math.hypot(q.x - f.x, q.z - f.z) > 50).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0], p = g.part === "back" ? ahead : ahead || plan.road.find(dark); if (!p && g.part === "back") { sg(S); return; }
		if (!p) { const a = sg(g.boat); if (Math.abs(a) > 1.5 && Math.hypot(g.boat.x - f.x, g.boat.z - f.z) < 500) { o.left = o.right = false; } return; } const d = Math.hypot(p.x - g.spot.x, p.z - g.spot.z), a = angleTo(f, p.x, p.z), far = Math.hypot(p.x - f.x, p.z - f.z);
		if (far > 520) { plan.run = false; } if (Math.abs(a) > 0.9 && far < 420) { plan.run = true; } if (plan.run) { if (Math.abs(a) < 0.3) { plan.run = false; } } else { sg(p); } if (d < 70 + k.late * 60 && d > (plan.near ?? 1e9) || d < 14) { press("fire"); plan.near = 1e9; } else { plan.near = d; }
	}
};
