// Night storm: a dark city, lightning, very little fuel. New for the hands: land by four height lamps, and pull softly before the wheels touch.
import { DECK } from "../places.js";
import { clamp } from "../rng.js";
import { smooth, wrap } from "../world.js";
import { along } from "./common.js";

export const COLUMN = 24, FUEL = 34;                    // width of a lightning column, percent in the tank at the start
const GEAR = 1.7, SLOPE = 0.062, LAMP = 0.35, LOOK = 1700, CUT = 1150;       // height of the jet on its wheels, the right way down, what a green lamp gives, metres before the runway: descent begins, power cut
const COLUMNS = [ [ 760 ], [ 1250 ], [ 1660, 1 ], [ 2430 ], [ 3310 ], [ 4030 ], [ 4800 ], [ 5560, 1 ] ];
export const storm = {
	id: "storm", name: "Night storm", place: "city", theme: "storm", jet: "rafale", level: 3, where: "City by the sea, night", text: "Lightning, little fuel, and only lamps to see.", aim: "Bring the jet home before the tank is empty",
	start(g) {
		const W = g.land.way, r = g.rng, f = g.fly; g.fuel = FUEL; g.took = 0; g.dodged = 0; g.lamps = []; g.columns = []; g.plan = COLUMNS.map(([ s, two ]) => ({ s, two })); g.towers = g.land.towers.map(q => ({ ...q })); g.shock = 0;
		// Green lamps on little balloons: there the wind is behind you.
		for (let s = 420, i = 0; s < g.land.runway[0] - LOOK - 100; s += 215, i++) { const q = g.land.towers.find(o => Math.abs(o.s - s) < 150), low = Math.abs(s - g.land.bridge) < 230, lat = q ? q.lat + (q.lat > 0 ? -40 : 40) : low ? r.range(-20, 20) : (i % 2 ? 1 : -1) * r.range(14, 40), b = W.beside(s, lat); g.lamps.push({ s, lat, x: b.x, z: b.z, y: low ? 34 : r.range(62, 100), got: 0 }); }
		const p = W.at(120); f.x = p.x; f.z = p.z; f.y = 84; f.h = p.h; f.v = g.jet.cruise; g.s = 120; g.lat = 0; g.sayText("tower", "Storm over the city. Everybody else went home. Follow the green lamps!");
	},
	spawn(g) {
		const f = g.fly, W = g.land.way, [ R0 ] = g.land.runway; let s = Math.max(120, Math.min(g.s - 160, R0 - 1500)); for (const q of [ ...g.towers, { s: g.land.bridge } ]) { if (s > q.s - 260 && s < q.s + 30) { s = q.s + 40; } } const p = W.at(s); f.x = p.x; f.z = p.z; f.y = 84; f.h = p.h; f.v = 125; f.landed = null; g.s = s; g.lat = 0; g.columns = []; g.sink = 0; g.sunk = false;
		g.fuel = Math.max(g.fuel, (R0 - s) / R0 * FUEL * 0.97 + 1.5);      // never a try without a chance
	},
	// How high the lamps beside the runway see you: 0 much too low, 2 right, 4 much too high.
	lampsOf(g) { const d = g.land.runway[0] + 160 - g.s, a = (g.fly.y - 6) / Math.max(40, d); return a < SLOPE * 0.62 ? 0 : a < SLOPE * 0.84 ? 1 : a < SLOPE * 1.18 ? 2 : a < SLOPE * 1.45 ? 3 : 4; },
	step(g, dt, hit, input) {
		const f = g.fly, W = g.land.way, [ R0, R1 ] = g.land.runway, was = g.s; if (f.landed) { this.roll(g, dt, input); return; }
		const home = g.s > R0 - LOOK, dry = g.fuel <= 0, near = g.s > R0 - 200, alt = f.y - g.land.ground(f.x, f.z); if (home && !f.home) { f.home = true; g.emit("approach"); g.sayText("tower", "Runway ahead! Two white, two red: that is the right height."); } f.wheels += ((home ? 1 : 0) - f.wheels) * Math.min(1, 1.6 * dt);
		// Down on the slope. Near the ground the up key only lifts the nose a little: that is the soft landing.
		const soft = near && alt < 15, path = 6 + (R0 + 160 - g.s) * SLOPE, i = { ...input, fast: input.fast && !dry && !home, up: input.up && !dry && !soft }; let pitch; if (home) { pitch = soft ? input.up ? -0.016 : -0.062 : f.y < path - 8 && !near ? 0 : -SLOPE; } if (dry) { pitch = Math.min(pitch ?? 0, -0.045); }
		along(g, f, dt, i, hit, { line: 80, pitch, low: home ? -60 : 9, cruise: home ? 92 : dry ? 100 : undefined, lat: home ? g.lat * 0.5 : undefined, gust: Math.sin(g.t * 1.7) * 0.4 + Math.sin(g.t * 0.63) * 0.5 });
		// Side wind on the last part, and one hole in the air.
		if (home) { const b = W.at(g.s), k = Math.sin((g.s - R0) / 210 + (g.gale ??= g.rng.range(0, 6))) * 8 * smooth(R0 - LOOK, R0 - LOOK + 300, g.s) * dt; f.x -= b.dz * k; f.z += b.dx * k; if (g.sink > 0) { g.sink -= dt; f.y -= 9 * dt; } else if (!g.sunk && g.s > R0 - 760) { g.sunk = true; g.sink = 1.5; g.emit("sink"); } }
		const p = W.follow(f.x, f.z, g.s); g.s = p.s; g.lat = p.lat; this.world(g, dt, was); if (f.dead > 0) { return; }
		// Fuel: a little for every metre, much more with full power.
		if (!dry && !g.done) { g.fuel = Math.max(0, g.fuel - Math.max(0, g.s - was) * FUEL * 0.95 / R0 * (i.fast ? 1.9 : i.slow ? 1.3 : 1)); if (g.fuel <= 0) { g.emit("dry"); g.sayText("wso", "The engine sleeps. We are now a very expensive kite."); } else if (g.fuel < 5 && !g.told) { g.told = true; g.emit("lowfuel"); } } f.cough = dry ? 1 : 0; if (dry) { f.thrust = 0; }
		for (const q of g.lamps) { if (!q.got && Math.abs(q.s - g.s) < 30 && Math.hypot(f.x - q.x, f.y - q.y, f.z - q.z) < 21) { q.got = g.t; g.took++; g.fuel += dry ? 0 : LAMP; g.points += 50; g.emit("kite", { n: g.took, x: q.x, y: q.y, z: q.z }); } }
		// The lamps go out. The whole town sees it, too.
		if (!g.cut && g.s > R0 - CUT) { g.cut = g.t; const b = W.beside(R0 - 200, 900); g.emit("cut", { x: b.x, z: b.z }); g.sayText("tower", "No power! The whole city is dark! Keep her straight, I am calling my aunt!"); }
		if (g.cut && !g.cars && g.t > g.cut + 2.6) { g.cars = g.t; g.emit("cars"); g.sayText("tower", "Look! Taxis, milk vans, my aunt! They light the runway for you!"); } if (g.done) { return; }
		// The wheels.
		if (f.y <= g.land.ground(f.x, f.z) + GEAR + 0.05 && g.s > R0 - 40 && g.s < R1) {
			const vy = -Math.sin(f.pitch) * f.v; if (vy > 12) { g.crash("hard"); return; } const grass = Math.abs(g.lat) > 23, q = grass ? 0 : vy < 3 ? 2 : vy < 7.5 ? 1 : 0; f.landed = { vy, q, grass }; f.bounce = q === 2 ? 0 : 1; f.roll = 0; f.y = g.land.ground(f.x, f.z) + GEAR; g.touch = q; g.points += 300 + q * 300; g.emit("touch", { q }); if (q === 0) { g.hurt("bump"); }
		} else if (g.s > R1 - 380) { g.crash("long"); }
	},
	// On the wet runway: brakes.
	roll(g, dt, input) {
		const f = g.fly, W = g.land.way, R1 = g.land.runway[1], turn = (input.right ? 1 : 0) - (input.left ? 1 : 0); f.roll += dt; f.t += dt; f.v = Math.max(0, f.v - (input.slow || input.down ? 19 : 6.5) * dt); f.pitch *= 1 - 3 * dt; f.bank *= 1 - 5 * dt; f.thrust = Math.max(0, f.thrust - dt); f.cough = 0; f.alt = 0;
		const p = W.at(g.s); f.h = wrap(f.h + (clamp(wrap(p.h - f.h) - g.lat * 0.004, -0.3, 0.3) * 1.6 + turn * 0.12) * Math.min(1, f.v / 20) * dt); f.x += Math.sin(f.h) * f.v * dt; f.z -= Math.cos(f.h) * f.v * dt; const q = W.follow(f.x, f.z, g.s); g.s = q.s; g.lat = q.lat; f.y = g.land.ground(f.x, f.z) + GEAR + Math.max(0, f.bounce * Math.sin(Math.min(Math.PI, f.roll * 3.4))); this.world(g, dt, g.s);
		if (g.done) { return; } if (g.s > R1 - 20 && f.v > 12) { f.v = 12; g.emit("net"); g.hurt("net"); if (f.dead > 0) { return; } }
		if (f.v < 13) { g.light = g.t; g.points += Math.round(g.fuel * 60); g.sayText("tower", g.touch === 2 ? "Like butter! My aunt is crying. She never cries." : "You are down! My aunt says: too thin. She brings food."); g.win(4.2); }
	},
	idle(g, dt) { for (const c of g.columns) { c.t += dt; } },
	world(g, dt, was) {
		const f = g.fly, W = g.land.way, top = smooth(128, 172, f.y); g.veil = top * 0.95; g.shock = Math.max(0, g.shock - dt); if (top > 0.5 && !g.high) { g.high = true; g.emit("cloud"); } else if (top < 0.1) { g.high = false; }
		// Lightning: the air glows where it will strike. It comes down when you are nearly there.
		while (g.plan.length && g.s > g.plan[0].s - f.v * 3.7 && !g.towers.some(q => q.s > g.s - 15 && q.s < g.plan[0].s)) { const p = g.plan.shift(); if (g.s > p.s) { continue; } const w = g.land.wide(p.s) - 34, room = p.two ? 14 : 0, one = clamp(g.lat, -w + room, w - room), side = p.two && (Math.abs(one) > 12 ? -Math.sign(one) : p.two); for (const lat of side ? [ one, clamp(one + side * 60, -w - 20, w + 20) ] : [ one ]) { const b = W.beside(p.s, lat); g.columns.push({ s: p.s, lat, x: b.x, z: b.z, t: 0, hit: -1, seed: Math.floor(g.rng.next() * 1e6) }); } g.emit("charge", { two: !!side }); if (!g.said) { g.said = true; g.sayText("wso", "The air glows! Lightning comes down there. Go around it!"); } }
		for (const c of g.columns) { c.t += dt; if (c.hit < 0 && (g.s > c.s - 34 || c.t > 4.5)) { c.hit = c.t; const d = Math.abs(g.lat - c.lat); g.emit("bolt", { x: c.x, z: c.z }); if (d < COLUMN && f.y < 178 && !f.landed) { g.shock = 2.2; g.hurt("lightning"); if (f.dead > 0) { return; } } else { g.dodged++; g.points += 80; g.emit("passed"); } } } g.columns = g.columns.filter(c => c.hit < 0 || c.t < c.hit + 1.2);
		if (f.landed) { return; }
		for (const q of g.towers) { if (!q.warned && g.s > q.s - 480) { q.warned = true; g.emit("tower"); } const d = Math.hypot(f.x - q.x, f.z - q.z); if (d < q.r + 4 && f.y < q.top) { g.crash("tower"); return; } if (was < q.s && g.s >= q.s) { g.points += 60; g.emit(d < 40 ? "past" : "passed"); } }
		const b = g.land.bridge; if (Math.abs(g.s - b) < 9 && f.y > DECK[0] - 2 && f.y < DECK[1] + 3) { g.crash("bridge"); return; } if (was < b && g.s >= b) { const under = f.y < DECK[0]; g.points += under ? 200 : 0; g.emit(under ? "under" : "overbridge"); }
	},
	limits: [ 5, 2 ],
	result(g, home) { const L = this.limits, left = Math.round(g.fuel * 10) / 10, q = g.touch ?? 0; return { best: g.points, unit: "points", medal: home && left >= L[0] && g.hearts === g.full && q === 2 ? 3 : left >= L[1] && g.full - g.hearts < 2 ? 2 : 1, points: g.points, rows: [ [ "Fuel left", `${left}%` ], [ "Landing", home ? [ "Bumpy", "Good", "Like butter" ][q] : "None" ], [ "Lightning", `${g.dodged} missed you` ] ], next: `Gold: ${L[0]}% fuel, a soft landing, no hit` }; },
	hud(g) {
		const f = g.fly, R0 = g.land.runway[0], d = R0 - g.s, c = g.columns.find(q => q.hit < 0 && Math.abs(q.lat - g.lat) < COLUMN + 8), t = g.towers.find(q => q.s > g.s && q.s - g.s < 520 && Math.abs(q.lat - g.lat) < q.r + 16), o = { goal: [ g.fuel <= 0 ? "Tank empty: you glide" : `Fuel ${Math.ceil(g.fuel)}%`, g.fuel / FUEL, g.fuel > 12 ? "good" : g.fuel > 5 ? "warn" : "bad" ], progress: g.s / R0 };
		if (f.landed) { o.fig = [ "On the ground", f.v > 13 ? "[S] brake" : "Home" ]; return o; }
		if (f.home) { const n = this.lampsOf(g), dark = g.cut && !g.cars, near = d < 200 && f.alt < 34, lamps = [ 3, 2, 1, 0 ].map(i => `<i class="lamp1" style="background:${dark ? "#444a58" : i < n ? "#ffffff" : "#ff3b2a"};box-shadow:none"></i>`).join(""); o.fig = near ? [ "Nearly down", "Hold [\u2191]: soft wheels" ] : [ lamps, dark ? "Lamps out! Hold it so" : n < 2 ? "Too low: [\u2191]" : n > 2 ? "Too high: [\u2193]" : "Right height. Stay so" ]; if (Math.abs(g.lat) > 16) { o.alarm = [ g.lat > 0 ? "[\u2190] to the runway" : "[\u2192] to the runway", 1 - Math.abs(g.lat) / 60, "warn" ]; } }
		if (c) { o.alarm = [ `Lightning! Go ${c.lat >= g.lat && c.lat > -40 || c.lat > 40 ? "[\u2190]" : "[\u2192]"}`, clamp((c.s - g.s) / 420, 0, 1), "bad" ]; } else if (t && !f.home) { o.alarm = [ `Tower! Go ${t.lat > g.lat ? "[\u2190]" : "[\u2192]"}`, clamp((t.s - g.s) / 520, 0, 1), "bad" ]; } else if (g.high && !f.home) { o.alarm = [ "In the cloud! Go down [\u2193]", 1, "warn" ]; }
		if (g.t < 9) { o.keys = [ [ "[\u2190][\u2192] around the glow", 1 ], [ "green lamps save fuel", 1 ], [ "[W] burns fuel" ] ]; } return o;
	},
	shouts: { charge: null, bolt: null, passed: null, past: [ "Close!", "", false, 0.7 ], tower: null, overbridge: null, kite: [ "", "+ fuel", false, 0.4 ], under: [ "Under the bridge!", "+200", false, 1.2 ], approach: [ "Wheels are out", "Follow the four lamps down", false, 1.8 ], cut: [ "LAMPS OUT!", "The whole city is dark", true, 2.2 ], cars: [ "Car lamps!", "Land between them", false, 2 ], sink: [ "A hole in the air!", "Pull up", true, 1.2 ], cloud: [ "You are in the cloud", "Go down", true, 1.2 ], lowfuel: [ "Last drops!", "", true, 1.4 ], dry: [ "Tank empty", "", true, 2 ], net: [ "Into the net!", "Brake earlier", true, 1.6 ], touch: null, won: [ "Home!", "", false, 3 ] },
	bot(g, r, k, plan, o) {
		const f = g.fly, W = g.land.way, R0 = g.land.runway[0]; if (f.landed) { o.slow = f.roll > k.late * 3; return; } let lat = g.lat * 0.8, y = 82; const q = g.lamps.find(l => !l.got && l.s > g.s + 40 && l.s < g.s + 460); if (q && !f.home) { lat = q.lat; y = q.y; } const b = g.land.bridge - g.s; if (b > -10 && b < 420) { y = y > 46 ? 80 : 34; }
		const c = g.columns.filter(l => l.hit < 0); if (c.length) { const n = c[0]; if (plan.c !== n.seed) { plan.c = n.seed; plan.slow = k.late * 2.6 * r.next(); plan.miss = r.chance(k.slip * 0.3); } if (c[0].t > plan.slow && !plan.miss) { const w = g.land.wide(n.s) - 8, lo = Math.min(...c.map(l => l.lat)) - COLUMN - 10, hi = Math.max(...c.map(l => l.lat)) + COLUMN + 10; lat = hi > w || lo > -w && Math.abs(lo - g.lat) < Math.abs(hi - g.lat) ? lo : hi; } }
		const t = g.towers.find(l => l.s > g.s - 10 && l.s - g.s < f.v * (3 - k.late * 2)); if (t && !c.length && Math.abs(lat - t.lat) < t.r + 18) { lat = t.lat + (g.lat < t.lat ? -1 : 1) * (t.r + 22); }
		if (f.home) { lat = 0; y = 6 + (R0 + 160 - g.s) * SLOPE; if (g.s > R0 - 200 && f.alt < 13) { plan.soft ??= r.chance(1 - k.slip * 1.4); o.up = plan.soft; return; } }
		const to = W.beside(g.s + f.v * 1.2, clamp(f.home ? lat : lat + (lat - g.lat) * 0.7, -150, 150)), a = wrap(Math.atan2(to.x - f.x, -(to.z - f.z)) - f.h) + plan.n * (f.home ? 0.2 : 0.6); if (Math.abs(a) > (f.home ? 0.025 : 0.05)) { o[a > 0 ? "right" : "left"] = true; } const off = f.y - y + plan.n * 20; if (Math.abs(off) > (f.home ? 5 : 9)) { o[off > 0 ? "down" : "up"] = true; }
	}
};
