// Broken jet: the engine stops in the first seconds. New for the hands: a glider. Height is your fuel, warm air lifts you, and a stuck wheel wants to be shaken out.
import { clamp } from "../rng.js";
import { smooth, wrap } from "../world.js";
import { along } from "./common.js";

export const STALL = 80, WARM = 105, COLD = 80, LIFT = 60, SINK = 34, SHAKES = 5, STRIP = 23;            // too slow to fly, half width of a column of warm and of cold air, how fast they lift and push down, how many swings free the wheel, half width of the grass runway
const GEAR = 1.7, GLIDE = 0.12, NOSE = 300;            // height on the wheels, metres lost for every metre flown, where the wheels want to touch behind the start of the strip
export const broken = {
	id: "broken", plain: true, name: "Broken jet", place: "tea", theme: "tea", jet: "tejas", level: 3, where: "Tea hills, late afternoon", text: "The engine is dead. Glide home on warm air.", aim: "Bring the jet home without an engine",
	start(g) {
		const f = g.fly, p = g.land.way.at(80); f.x = p.x; f.z = p.z; f.y = 430; f.h = p.h; f.v = 128; g.s = 80; g.lat = 0; g.dead = 0; g.gulp = 0; g.wheel = 0; g.swing = { side: 0, t: 0 }; g.birds = 0; g.slow = 0; if (!g.easy) { g.full = g.hearts = 2; } g.colds = g.land.colds; g.lifts = g.land.lifts.map(q => ({ ...q, got: false })); g.reach = 1; g.sayText("engine", "Test flight number one, new engine! Listen: she purrs like a cat.");
	},
	need(g, s = g.s) { return (g.land.runway[0] + NOSE - s) * GLIDE; },
	spawn(g) {
		const f = g.fly, W = g.land.way, R0 = g.land.runway[0]; let s = Math.max(120, Math.min(g.s - 260, 5080)); for (const q of g.land.ridges) { if (s > q.s - 420 && s < q.s + 60) { s = q.s + 70; } } const p = W.at(s); f.x = p.x; f.z = p.z; f.h = p.h; f.v = 116; f.landed = null; g.s = s; g.lat = 0; g.stall = 0; g.slow = 0; f.home = false; f.wheels = 0; g.wheel = 0; g.swing.side = 0; g.cold = null; g.match = g.fence = 0; g.wet = null; g.points = Math.max(0, g.points - 500); g.gulp = 0; g.dead ||= g.t;
		f.y = clamp(this.need(g, s) * 0.66, 200, 520); for (const q of g.lifts) { q.got = q.got && q.s < s; }      // two columns of warm air are always left: never a try without a chance
	},
	step(g, dt, hit, input) {
		const f = g.fly, W = g.land.way, [ R0, R1 ] = g.land.runway, was = g.s; if (f.landed) { this.roll(g, dt, input); return; }
		if (!g.dead && g.t > 4.2) { g.dead = g.t; f.dry = true; g.emit("bang"); g.sayText("engine", "Oh. That was a spoon. MY spoon! I looked for it everywhere!"); }
		if (g.dead && !g.told && g.t > g.dead + 3.4) { g.told = true; g.sayText("tower", "No engine? Then you are a glider! Go where the big birds turn. There the air goes up."); }
		// The last spoon of fuel: the engine coughs once more, and only a quick hand can use it.
		if (!g.last && g.s > g.land.last) { g.last = g.t; g.emit("cough"); g.sayText("engine", "She coughs! There is one spoon of fuel left! Full power, NOW!"); } if (g.last && !g.used && g.t < g.last + 2.8 && hit.fast) { g.used = true; g.gulp = 3; g.points += 200; g.emit("gulp"); } g.gulp = Math.max(0, g.gulp - dt);
		// The wheels. One does not come.
		const home = g.s > R0 - 1350; if (!f.home && g.s > R0 - 2500) { f.home = true; g.emit("stuck"); g.sayText("engine", "Two green lamps, one red. The left wheel sleeps! Shake her: left, right, left, right!"); } const open = f.home ? 1 : 0; f.wheels += (open - f.wheels) * Math.min(1, 1.6 * dt);
		if (f.home && g.wheel < SHAKES) { const side = f.bank > 0.62 ? 1 : f.bank < -0.62 ? -1 : 0; g.swing.t -= dt; if (g.swing.t <= 0 && g.wheel > 0) { g.wheel = 0; g.swing.side = 0; } if (side && side !== g.swing.side) { g.swing.side = side; g.swing.t = 2.2; g.wheel++; g.points += 25; g.emit(g.wheel < SHAKES ? "shake" : "clunk"); if (g.wheel === SHAKES) { g.points += 300; g.sayText("engine", "KLONK! Three green lamps! That is my favourite sound."); } } }
		// Speed comes only from height now. The jet looks for a good glide by itself, the keys change it.
		const alt = f.y - g.land.ground(f.x, f.z), pull = g.gulp > 0 ? 8 : g.dead ? 0 : 3; let pitch = clamp((f.v - 112) * 0.006 - (g.dead ? 0.1 : 0), -0.3, 0.05); const over = g.s > R0 - 160, soft = over && alt < 14;
		if (home && !soft) { pitch = clamp(-(f.y - 6) / Math.max(120, R0 + NOSE - g.s), input.slow ? -0.36 : -0.22, f.v > 96 ? -0.03 : -0.09); } if (soft) { pitch = -0.055; }
		g.slow = f.v < STALL + 9 ? Math.min(1, g.slow + dt) : Math.max(0, g.slow - 2 * dt); if (f.v < STALL && !(g.stall > 0) && alt > 8) { g.stall = 1.5; g.stalls = (g.stalls || 0) + 1; g.emit("stall"); } g.stall = Math.max(0, (g.stall || 0) - dt); if (g.stall > 0) { pitch = -0.32; }
		const drag = 1.15 + 0.000068 * f.v * f.v + (input.slow ? 5.2 : 0) + (f.home ? 0.2 : 0), v = f.v + (pull - 14 * Math.sin(f.pitch) - drag) * dt, free = g.stall > 0 || soft;
		along(g, f, dt, { ...input, fast: false, slow: false, up: input.up && !free, down: input.down && !free }, hit, { pitch: soft && input.up ? alt > 6 ? -0.045 : -0.016 : pitch, low: home ? -60 : 8, cruise: v + Math.sin(f.pitch) * 40, lat: home ? g.lat * 0.55 : undefined, gust: Math.sin(g.t * 1.3) * 0.25 }); f.braking = !!input.slow; f.thrust = g.gulp > 0 ? 1 : g.dead ? 0 : f.thrust; f.cough = g.last && g.t < g.last + 1.2 && !g.gulp ? 1 : 0;
		// Side wind over the strip.
		if (g.s > R0 - 1000) { const b = W.at(g.s), k = Math.sin((g.s - R0) / 230 + (g.gale ??= g.rng.range(0, 6))) * 8 * dt; f.x -= b.dz * k; f.z += b.dx * k; }
		const p = W.follow(f.x, f.z, g.s); g.s = p.s; g.lat = p.lat; if (g.done) { return; } g.on = null;
		// Warm air. The middle is the best.
		for (const q of g.lifts) { const d = Math.hypot(f.x - q.x, f.z - q.z); if (d < WARM && f.y < 700) { g.on = q; f.y += LIFT * smooth(WARM, WARM * 0.35, d) * dt; if (!q.got) { q.got = true; g.birds += q.ever ? 0 : 1; q.ever = true; g.points += 100; g.emit("warm"); if (g.birds === 1) { g.sayText("tower", "Up you go! Stay in the middle, and say thank you to the birds."); } } } }
		g.cold = null; for (const q of g.colds) { const d = Math.hypot(f.x - q.x, f.z - q.z); if (d < COLD && alt > 30) { g.cold = q; f.y -= SINK * smooth(COLD, COLD * 0.4, d) * dt; if (g.wet !== q) { g.wet = q; g.emit("cold"); } } }
		for (const q of g.colds) { if (was < q.s + COLD && g.s >= q.s + COLD && g.wet !== q) { g.points += 60; g.emit("passed"); } }
		for (const q of g.land.ridges) { if (was < q.s && g.s >= q.s) { g.points += 100; g.emit("over2"); } } g.reach = (f.y - 6) / Math.max(20, this.need(g)); g.hope = (f.y - 6 + Math.max(0, f.v * f.v - 9216) / 28 + g.lifts.filter(q => q.s > g.s + 40).length * 88 + (g.last ? 0 : 50)) / Math.max(20, this.need(g)); g.edge = g.land.ridges.find(q => q.s > g.s && q.s - g.s < 900) || null;
		if (g.s > R0 - 1000 && !g.match) { g.match = g.t; g.emit("match"); g.sayText("tower", "There is a cricket match on the strip! RUN, boys! Leave the stumps!"); }
		if (!g.fence && g.s > R0 - 40) { g.fence = true; g.emit("fence"); }
		if (alt <= GEAR + 0.05 && g.s > R0 - 60 && g.s < R1) {
			const vy = -Math.sin(f.pitch) * f.v; if (vy > 14) { g.crash("hard"); return; } const grass = Math.abs(g.lat) > STRIP, q = grass || f.v > 142 ? 0 : vy < 3 ? 2 : vy < 8 ? 1 : 0; f.landed = { vy, q, grass }; f.bounce = q === 2 ? 0 : 1; f.roll = 0; g.touch = q; f.y = g.land.ground(f.x, f.z) + GEAR; g.spot = Math.round(Math.abs(g.s - R0 - NOSE)); g.points += 300 + q * 300 + Math.max(0, 500 - g.spot); g.emit("touch", { q }); if (g.wheel < SHAKES) { g.sayText("engine", "Only two wheels! Hold her, hold her... my poor paint!"); g.hurt("wheel"); } else if (q === 0) { g.hurt("bump"); }
		} else if (g.s > R1 - 240) { g.crash("long"); }
	},
	roll(g, dt, input) {
		const f = g.fly, W = g.land.way, R1 = g.land.runway[1], bad = g.wheel < SHAKES, turn = (input.right ? 1 : 0) - (input.left ? 1 : 0); f.roll += dt; f.t += dt; f.v = Math.max(0, f.v - (bad ? 24 : input.slow || input.down ? 22 : 11) * dt); f.pitch *= 1 - 3 * dt; f.bank += ((bad ? -0.16 : 0) - f.bank) * 5 * dt; f.thrust = 0; f.cough = 0; f.alt = 0; f.braking = !!input.slow;
		const p = W.at(g.s); f.h = wrap(f.h + (clamp(wrap(p.h - f.h) - g.lat * 0.004, -0.3, 0.3) * 1.6 + turn * 0.12 - (bad ? 0.07 : 0)) * Math.min(1, f.v / 20) * dt); f.x += Math.sin(f.h) * f.v * dt; f.z -= Math.cos(f.h) * f.v * dt; const q = W.follow(f.x, f.z, g.s); g.s = q.s; g.lat = q.lat; f.y = g.land.ground(f.x, f.z) + GEAR + Math.max(0, f.bounce * Math.sin(Math.min(Math.PI, f.roll * 3.4)));
		if (g.done) { return; } if (g.s > R1 - 20 && f.v > 12) { f.v = 12; g.emit("net"); g.hurt("net"); if (f.dead > 0) { return; } } if (f.v < 13) { g.sayText("engine", bad ? "She is home. She has two wheels and I have my spoon. Good day." : "Home! And here is my spoon! A little bent. Like me."); g.win(4.2); }
	},
	idle() {},
	result(g, home) { const q = g.touch ?? 0, w = g.wheel >= SHAKES, lost = g.full - g.hearts; return { best: g.points, unit: "points", medal: home && !lost && w && q === 2 ? 3 : w && lost < 2 ? 2 : 1, points: g.points, rows: [ [ "Landing", home && !g.lost ? [ "Bumpy", "Good", "Like butter" ][q] : "None" ], [ "Wheels", w ? "All three" : "Two of three" ], [ "Warm air", `${g.birds} of ${g.lifts.length}` ] ], next: "Gold: three wheels, a soft landing, no hit" }; },
	hud(g) {
		const f = g.fly, [ R0 ] = g.land.runway, k = g.hope ?? 1, o = { progress: clamp(g.s / R0, 0, 1) }; if (f.landed) { o.goal = [ "On the ground", 1, "good" ]; o.fig = f.v > 13 ? [ "Wheels are down", "[S] brake" ] : [ "Home", "Hello, cricket team" ]; return o; } if (!g.dead) { o.goal = [ "Test flight", 1, "good" ]; o.fig = [ "All is well", "What a nice engine" ]; o.keys = [ [ "[\u2191][\u2193] up, down", 1 ], [ "[\u2190][\u2192] turn", 1 ] ]; return o; }
		o.goal = [ k > 1.02 ? "Height: enough, with the birds" : k > 0.86 ? "Height: a little short" : "Height: too low! Find birds", clamp(k / 1.4, 0.04, 1), k > 1.02 ? "good" : k > 0.86 ? "warn" : "bad" ]; if (g.match) { o.goal = [ "Landing", clamp(g.s / R0, 0, 1), "good" ]; } const near = g.s > R0 - 160 && f.alt < 40;
		o.fig = f.home && g.wheel < SHAKES && !near ? [ `Wheel: ${"\u25cf".repeat(g.wheel)}${"\u25cb".repeat(SHAKES - g.wheel)}`, "Swing [\u2190] then [\u2192]" ] : near ? [ "Nearly down", "Hold [\u2191]: soft wheels" ] : f.home && k > 1.35 ? [ "Too high", "[S] air brakes" ] : g.on ? [ "Warm air!", "Up you go" ] : f.v > 130 ? [ "Fast", "Fast costs height: [\u2191]" ] : [ "Good glide", "[\u2191] slower  [\u2193] faster" ];
		if (g.stall > 0) { o.alarm = [ "Too slow! She falls", 1, "bad" ]; } else if (g.last && !g.used && g.t < g.last + 2.8) { o.alarm = [ "The engine coughs: [W] NOW!", 1 - (g.t - g.last) / 2.8, "bad" ]; } else if (g.slow > 0.25) { o.alarm = [ "Too slow! Nose down [\u2193]", (STALL + 9 - f.v) / 9, "bad" ]; } else if (g.cold || (g.ice = g.colds.find(q => q.s > g.s && q.s - g.s < 480 && Math.abs(q.lat - g.lat) < COLD))) { const q = g.cold || g.ice; o.alarm = [ `Cold air pulls down! ${q.lat > g.lat ? "[\u2190]" : "[\u2192]"}`, clamp(1 - (q.s - g.s) / 480, 0, 1), "warn" ]; } else if (g.edge && f.y < g.edge.top + 30 && Math.abs(g.lat - g.edge.lat) > 55) { o.alarm = [ `Hill! The gap is ${g.edge.lat > g.lat ? "right [\u2192]" : "left [\u2190]"}`, clamp(1 - (g.edge.s - g.s) / 900, 0, 1), "bad" ]; } else if (f.home && Math.abs(g.lat) > STRIP) { o.alarm = [ g.lat > 0 ? "[\u2190] to the strip" : "[\u2192] to the strip", 1 - Math.abs(g.lat) / 120, "warn" ]; }
		if (g.t < g.dead + 12) { o.keys = [ [ "[\u2190][\u2192] to the birds", 1 ], [ "[\u2191] slower", 1 ], [ "[\u2193] faster" ] ]; } return o;
	},
	shouts: { bang: [ "BANG!", "The engine is dead", true, 2.4 ], warm: [ "Warm air!", "+100", false, 1 ], cold: [ "Cold air!", "It pulls you down", true, 1 ], over2: [ "Over the hill!", "+100", false, 1 ], cough: [ "It coughs!", "[W] NOW!", true, 1.6 ], gulp: [ "One last push!", "+200", false, 1.4 ], stuck: [ "One wheel is stuck", "Shake it out", true, 2 ], shake: null, passed: null, fence: null, clunk: [ "KLONK!", "Three wheels +300", false, 1.6 ], match: [ "A cricket match!", "They run", false, 1.6 ], stall: [ "Too slow!", "She falls", true, 1.2 ], net: [ "Into the net!", "Brake earlier", true, 1.6 ], touch: null, won: [ "Home!", "", false, 3 ] },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, W = g.land.way, R0 = g.land.runway[0]; if (f.landed) { o.slow = f.roll > k.late * 2; return; } if (g.last && !g.used && plan.last === undefined) { plan.last = g.t + 0.4 + k.late * 5 * r.next(); } if (plan.last && g.t > plan.last && !plan.hit) { plan.hit = true; press("fast"); }
		if (f.home && g.wheel < SHAKES && f.alt > 60) { plan.side ??= 1; if (f.bank * plan.side > 0.7) { plan.side = -plan.side; } o[plan.side > 0 ? "right" : "left"] = true; return; }
		let lat = g.lat * 0.7; const see = l => plan[l.s] ??= r.chance(1 - k.slip * 0.8) ? 1 : 2, q = g.lifts.find(l => l.s > g.s - 30 && l.s - g.s < 900 && see(l) === 1), e = g.edge; if (q && !f.home) { lat = q.lat; } else if (e && f.y < e.top + 40) { lat = e.lat; } const c = g.colds.find(l => l.s > g.s - 20 && l.s - g.s < 520 * (1 - k.late * 1.6) && Math.abs(l.lat - lat) < COLD + 15 && see(l) === 1); if (c && !f.home) { lat = c.lat + (g.lat < c.lat ? -1 : 1) * (COLD + 25); } if (f.home) { lat = 0; }
		if (g.s > R0 - 160 && f.alt < 13) { plan.soft ??= r.chance(1 - k.slip * 1.4); o.up = plan.soft; } else if (f.v < 90 + plan.n * 16) { o.down = f.alt > 40; } else if (!f.home && f.v > 124 + plan.n * 20) { o.up = true; } if (f.home && (g.reach > 1.5 && f.v > 100 || g.s > R0 - 500 && f.v > 122)) { o.slow = true; }
		const to = W.beside(g.s + f.v * 1.2, clamp(lat, -200, 200)), a = wrap(Math.atan2(to.x - f.x, -(to.z - f.z)) - f.h) + plan.n * (f.home ? 0.2 : 0.6); if (Math.abs(a) > (f.home ? 0.025 : 0.05)) { o[a > 0 ? "right" : "left"] = true; }
	}
};
