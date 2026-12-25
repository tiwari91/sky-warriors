// Balloon and drone swarm: twelve small flying machines want to break the lighthouse. New for the hands: hold SPACE for the cannon, keep a chain going.
import { flyOpen } from "../air.js";
import { LIGHT } from "../places.js";
import { clamp } from "../rng.js";
import { aimAt } from "./common.js";

export const CHAIN = 5, REACH = 620;
const TOP = 30;                                      // the lamp of the lighthouse stands this high above its rock
export const swarm = {
	id: "swarm", name: "Drone swarm", place: "sea", theme: "sea", jet: "rafale", gun: true, level: 1, where: "Islands, clear day", text: "Twelve small drones want to break the lighthouse.", aim: "Keep the lamp burning", keys: [ [ "SPACE", "hold: cannon" ] ],
	start(g) {
		const f = g.fly; g.lamps = 5; g.small = []; g.kills = 0; g.chain = 0; g.most = 0; g.chainT = 0; g.heat = 0; g.group = 0; g.pause = 0; g.shotT = 0; f.x = 120; f.z = -350; f.y = 95; f.h = 0; this.send(g);
		g.sayText("ops", "Small drones! They hate our lighthouse. Hold SPACE!");
	},
	spawn(g) { const f = g.fly, t = g.small.find(d => d.alive) || g.balloon || { x: 0, z: -2600 }; f.x = LIGHT.x + 60; f.z = LIGHT.z + 330; f.y = 110; f.h = Math.atan2(t.x - f.x, -(t.z - f.z)); f.v = 130; g.heat = 0; },
	// Four at a time, each time from another side.
	send(g) {
		const n = g.group++, from = [ [ 60, -2700 ], [ 1500, -1500 ], null ][n], b = g.balloon; for (let i = 0; i < 4; i++) { const x = b ? b.x : from[0] + (i - 1.5) * 150, z = b ? b.z : from[1] + (i * 7 % 4) * 170; g.small.push({ id: g.small.length, x, z, y: b ? b.y - 40 : 75 + i * 7 % 4 * 26, h: 0, roll: 0, hp: g.easy ? 0.3 : 0.4, alive: true, v: (b ? 74 : 50 + n * 7) * (g.easy ? 0.84 : 1), ph: i * 1.7 + g.rng.range(0, 1), wild: n, t: 0, out: b ? i * 0.55 : 0 }); }
		g.emit("group", { n }); if (n === 1) { g.sayText("wso", "Four more from the right! Low, over the water."); }
	},
	step(g, dt, hit, input) {
		const f = g.fly, alive = g.small.filter(d => d.alive && d.out <= 0); let best = null, score = 1e9;
		for (const d of alive) { const a = aimAt(f, d); d.dist = a.dist; d.ang = a.ang; const v = a.ang + a.dist / 2600; if (v < score && a.dist < 2600) { score = v; best = { d, ...a }; } } const b = g.balloon; if (b && b.alive && !alive.length) { const a = aimAt(f, b); best = { d: b, ...a }; } g.target = best ? best.d : null;
		// A small pull towards what you look at. It never flies for you.
		const o = { low: 8, help: 0, grip: 0.35, cruise: Math.min(g.jet.cruise, 138) }; if (best && best.dist < 1500 && Math.abs(best.to) < 0.5) { o.help = clamp(best.to * 1.5, -0.34, 0.34); o.pitch = clamp(best.up + f.pitch, -0.3, 0.3); } else { o.pitch = clamp((90 - f.y) / 500, -0.15, 0.15); } flyOpen(f, g.jet, g.land, input, hit, dt, (e, m) => g.emit(e, m), o);
		// The cannon. Too long, and it needs a rest.
		g.shotT -= dt; g.stop = Math.max(0, (g.stop || 0) - dt); const on = !!input.fire && !g.stop && !g.done; g.heat = clamp(g.heat + (on ? dt / 3.2 : -dt / 1.5), 0, 1); if (g.heat >= 1 && !g.stop) { g.stop = 1.6; g.emit("hot"); } g.firing = on; if (on && g.shotT <= 0) { g.shotT = 0.075; g.emit("gun"); }
		if (on) { let t = null, m = 0.1 + g.jet.cone * 0.6; for (const d of alive) { const w = m + 9 / Math.max(60, d.dist); if (d.dist < REACH && d.ang < w && (!t || d.ang < t.ang)) { t = d; } } if (!t && b && b.alive && best.d === b && best.dist < REACH + 80 && best.ang < 0.1 + 42 / best.dist) { t = b; } g.on = t; if (t) { t.hp -= dt; t.hurt = 0.15; if (t.big && Math.ceil(t.hp / t.full * 4) < (t.bags ||= 4)) { t.bags--; g.points += 150; g.emit("bag", { x: t.x, y: t.y, z: t.z, n: t.bags }); } if (t.hp <= 0) { this.down(g, t); } } } else { g.on = null; }
		if (g.chainT > 0) { g.chainT -= dt; if (g.chainT <= 0) { if (g.chain > 2) { g.emit("chainend", { n: g.chain }); } g.chain = 0; } }
		this.fly(g, dt); if (f.dead > 0 || g.done) { return; }
		const left = g.small.filter(d => d.alive).length; if (g.group === 1 && (left === 0 || g.t > 22)) { this.send(g); } else if (g.group === 2 && !g.balloon && (left <= 1 || g.t > 46)) { g.balloon = { x: -1350, z: -1750, y: 250, alive: true, hp: 2.4, full: 2.4, t: 0, r: 46, big: true }; g.emit("balloon"); g.sayText("ops", "What is that? A flying wedding tent?"); }
		if (b && b.alive && b.opened && !left && g.small.length < 15 && (b.next = (b.next ?? 11) - dt) < 0) { b.next = 11; g.small.push({ id: g.small.length, x: b.x, y: b.y - 40, z: b.z, h: 0, roll: 0, hp: 0.4, alive: true, v: 66, ph: g.t, wild: 2, t: 0, out: 0 }); g.emit("stray"); }
		if (b && b.alive && !b.opened && (b.t > 5 || f.dead > 0)) { b.opened = true; this.send(g); g.sayText("wso", "It opens! Four fast ones come out!"); }
		if (g.balloon && !g.balloon.alive && !left) { g.sayText("tower", "The lamp still burns. The fishermen bring you dinner!"); g.win(3); } else if (g.lamps <= 0) { g.sayText("tower", "It is dark here now. Come back and try again."); g.lose("The lamp went out"); }
	},
	fly(g, dt) {
		const f = g.fly, b = g.balloon; if (b && b.alive) { b.t += dt; b.hurt = Math.max(0, (b.hurt || 0) - dt); const d = Math.hypot(b.x, b.z - LIGHT.z); if (d > 420) { b.x -= b.x / d * 17 * dt; b.z -= (b.z - LIGHT.z) / d * 17 * dt; } else { b.sit = (b.sit || 0) + dt; if (b.sit > 6) { b.sit = 0; g.lamps--; g.emit("lamphit"); } } if (Math.hypot(f.x - b.x, f.y - b.y, f.z - b.z) < b.r + 12 && !f.dead) { g.crash("balloon"); } }
		for (const d of g.small) {
			if (!d.alive) { continue; } if (d.out > 0) { d.out -= dt; if (b) { d.x = b.x; d.z = b.z; d.y = b.y - 45; } continue; } d.t += dt; d.hurt = Math.max(0, (d.hurt || 0) - dt); const rx = LIGHT.x - d.x, rz = LIGHT.z - d.z, far = Math.hypot(rx, rz), side = Math.sin(d.t * (0.9 + d.wild * 0.35) + d.ph) * (18 + d.wild * 16), ux = rx / far, uz = rz / far, y = Math.max(g.land.ground(d.x, d.z) + 26, g.land.ground(LIGHT.x, LIGHT.z) + TOP + clamp(far / 12, 0, 40) + Math.sin(d.t * 1.3 + d.ph) * 14 + d.id % 4 * 8);
			d.x += (ux * d.v - uz * side) * dt; d.z += (uz * d.v + ux * side) * dt; d.y += (y - d.y) * Math.min(1, 1.4 * dt); d.h = Math.atan2(ux * d.v - uz * side, -(uz * d.v + ux * side)); d.roll = side * 0.014;
			if (far < 26) { d.alive = false; g.lamps--; g.emit("lamphit", { x: d.x, y: d.y, z: d.z }); g.sayText("tower", [ "One lamp left! Hurry!", "Two lamps left!", "Ow! It hit the lighthouse!" ][clamp(g.lamps - 1, 0, 2)]); } else if (!f.dead && Math.hypot(d.x - f.x, d.y - f.y, d.z - f.z) < 6) { d.alive = false; g.emit("pop", { x: d.x, y: d.y, z: d.z }); g.hurt("bump"); }
		}
	},
	idle(g, dt) { this.fly(g, dt); },
	down(g, t) { t.alive = false; g.on = null; g.chain++; g.most = Math.max(g.most, g.chain); g.chainT = CHAIN; if (t.big) { g.points += 1000; g.emit("boom", { x: t.x, y: t.y, z: t.z, big: true }); g.emit("burst", { x: t.x, y: t.y, z: t.z }); return; } g.kills++; const n = Math.min(8, g.chain) * 100; g.points += n; g.emit("pop", { x: t.x, y: t.y, z: t.z, n, chain: g.chain }); },
	limits: [ 5400, 4300 ],
	result(g) { const p = g.points + Math.max(0, g.lamps) * 200 + (g.hearts - 1) * 150, L = this.limits; return { best: p, unit: "points", medal: p >= L[0] && g.lamps === 5 ? 3 : p >= L[1] ? 2 : 1, points: p, rows: [ [ "Drones", `${g.kills} of ${g.small.length}` ], [ "Longest chain", `${g.most}` ], [ "Lamps", `${Math.max(0, g.lamps)} of 5` ] ], next: `Gold: ${L[0]} points and all lamps` }; },
	bot(g, r, k, plan, o) {
		const f = g.fly, d = g.target; if (!d) { o.fast = true; return; } const a = aimAt(f, d); if (d.big && a.dist < 230 + k.noise * 200) { plan.away = 2.4; } if ((plan.away = (plan.away || 0) - 0.12) > 0) { o[a.to > 0 ? "left" : "right"] = true; o.up = f.y < 200 || f.rock; return; } const to = a.to + plan.n * 0.45; if (Math.abs(to) > 0.05) { o[to > 0 ? "right" : "left"] = true; } if (Math.abs(a.up) > 0.06) { o[a.up > 0 ? "up" : "down"] = true; } if (Math.abs(a.to) > 1.2) { o.slow = true; } else { o.fast = a.dist > 900; } if (f.alt < 22 || f.rock) { o.up = true; o.down = false; } o.fire = a.dist < REACH - k.late * 160 && a.ang < (d.big ? 0.08 + 34 / a.dist : 0.12 + k.noise * 0.3) && g.heat < 0.93;
	}
};
