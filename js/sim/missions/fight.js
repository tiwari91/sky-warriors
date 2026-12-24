// Air fight: one enemy, then two, then the ace. New for the hands: when somebody sits behind you, press E: a roll that lets him shoot past.
// The enemies come from Velmora, a country that does not exist. Their pilots always leave by parachute.
import { flyOpen, nose } from "../air.js";
import { clamp } from "../rng.js";
import { aimAt, angleTo, chased, keepAway, spinning } from "./common.js";
import { JETS } from "../story.js";
import { safe } from "../pair.js";
import { wrap } from "../world.js";

// The roll only works when he already aims at you: too early, and he simply waits.
export const RIPE = 0.35;
export const VELMORA = { id: "velmora", size: [ 15, 10, 4.6 ], turn: 0.9 };
// front: seconds he stays in front of you. aim: seconds until he can shoot. jink: how wild he turns.
const WHO = {
	careful: { name: "Careful", v: 166, w: 0.4, front: 9, aim: 2.2, jink: 0.55, beat: 2.4, flares: 2, hp: 1 },
	hot: { name: "Hot head", v: 172, w: 0.44, front: 6, aim: 1.9, jink: 0.8, beat: 1.7, flares: 1, hp: 1 },
	ace: { name: "The ace", v: 180, w: 0.5, front: 5, aim: 1.6, jink: 1, beat: 1.4, flares: 2, hp: 3 }
};
const FAR = 760, SURE = 400;                          // how far a rocket sees, and how near you must be so that flares do not help him
export const fight = {
	id: "fight", name: "Air fight", place: "peaks", theme: "peaks", jet: "su30", level: 3, fast: 210, where: "Above the clouds, morning", text: "One enemy jet, then two, then the ace.", aim: "Win the sky, stay in one piece", keys: [ [ "SPACE", "rocket" ], [ "E", "roll: he shoots past" ], [ "F", "flares" ] ],
	start(g) {
		const f = g.fly; f.x = -100; f.y = 330; f.z = 1500; f.h = 0.25; f.flares = Math.max(4, g.jet.flares + 1); g.foes = []; g.wave = 0; g.wait = 0; g.kills = 0; g.ammo = f.rockets + 3; f.rockets = g.ammo; g.rollT = 0; g.hitsAt = 0; this.add(g, "hot", 620, 0.12); g.sayText("ops", "Red jet, straight ahead. He came over the border alone.");
	},
	spawn(g) { const f = g.fly; f.x = clamp(f.x, -1500, 1500); f.z = clamp(f.z, -1500, 1500); f.y = Math.max(f.y, g.land.ground(f.x, f.z)) + 160; f.y = Math.min(f.y, 760); f.v = 130; for (const o of g.foes) { if (o.alive) { this.front(o); o.lock = 0; } } if (f.rockets < 3) { f.rockets = 3; } if (f.flares < 2) { f.flares = 2; } },
	add(g, who, dist, side, behind) { const f = g.fly, W = WHO[who], a = f.h + side + (behind ? Math.PI : 0), o = { ...W, who, jet: VELMORA, x: f.x + Math.sin(a) * dist, z: f.z - Math.cos(a) * dist, y: 0, h: f.h, pitch: 0, bank: 0, alive: true, t: 0, mode: "front", left: W.front, side: 1, turnT: 0, lock: 0, hp: W.hp, flaresLeft: W.flares, busy: false, seen: true, smoke: 0 }; o.y = clamp(Math.max(f.y + 30, g.land.ground(o.x, o.z) + 70), 60, 780); g.foes.push(o); g.emit("foe", { who }); return o; },
	front(o, calm = 0) { o.mode = "front"; o.left = o.front; o.calm = calm; o.lock = 0; },
	step(g, dt, hit, input) {
		const f = g.fly; g.wait = Math.max(0, g.wait - dt); g.rollT = Math.max(0, g.rollT - dt); const alive = g.foes.filter(o => o.alive); let best = null; for (const o of alive) { Object.assign(o, aimAt(f, o)); const v = o.ang * 900 + o.dist + (o.busy ? 1500 : 0) - (g.target === o ? 260 : 0); if (!best || v < best.v0) { o.v0 = v; best = o; } } if (g.target !== best) { f.lock = 0; f.locked = false; } g.target = best;
		// Help on this level: with no key held, the jet leans a little towards him.
		const o = { low: 14, help: 0, grip: 0.3 }; if (best && Math.abs(best.to) < 1 && !f.missile) { o.help = clamp(best.to * 1.3, -0.36, 0.36); } o.pitch = best && Math.abs(best.to) < 0.7 ? clamp(best.up + f.pitch, -0.3, 0.32) : clamp((320 - f.y) / 900, -0.12, 0.12);
		// The roll. With moving nozzles it is the same key: the big jet has both.
		const behind = alive.find(q => q.mode === "behind" && q.dist < 520); if (hit.nozzle && g.rollT === 0 && !f.trick) { g.rollT = 2.6; f.trick = { kind: "roll", t: 0, T: 1.05, dir: input.left ? -1 : 1 }; const ripe = behind && behind.lock > RIPE; g.emit("roll", { good: !!ripe, early: !!behind && !ripe }); if (ripe) { behind.mode = "past"; behind.left = 1.5; behind.lock = 0; g.points += 200; g.emit("past"); g.say([ [ "wso", "He shot past! Now you are behind him!" ], [ "kavya", "Ha! Where did you go? He has no idea!" ] ]); } } if (f.trick) { f.v = Math.max(84, f.v - 46 * dt); }
		flyOpen(f, g.jet, g.land, input, { ...hit, nozzle: false }, dt, (e, m) => g.emit(e, m), o); spinning(f, dt); if (chased(g, f, dt, hit) === "dodged") { g.say([ [ "wso", "It took the flare. Beautiful." ], [ "ops", "Rocket gone. Breathe." ] ]); } if (f.dead > 0) { return; }
		for (const q of alive) { this.foe(g, f, q, dt); } this.mate(g, f, dt); this.lock(g, f, dt, hit); this.shots(g, f, dt); if (g.done) { return; }
		const left = g.foes.filter(q => q.alive).length;
		if (!left && g.wait === 0) {
			if (g.wave === 0) { g.wave = 1; const a = this.add(g, "careful", 780, -0.4), b = this.add(g, "hot", 420, 0.2, true); b.mode = "behind"; b.left = 14; a.busy = true; g.mate = { jet: JETS.tejas, x: f.x + Math.cos(f.h) * 160, y: f.y + 60, z: f.z + Math.sin(f.h) * 160, h: f.h, bank: 0, pitch: 0, v: 150 }; g.emit("two"); g.sayText("kavya", "Two more, one behind you! I keep the other one busy."); } else if (g.wave === 1) { g.wave = 2; const q = this.add(g, "ace", 520, 0, true); q.y = Math.min(800, f.y + 220); q.mode = "behind"; q.left = 12; f.rockets = Math.max(f.rockets, 4); f.flares = Math.max(f.flares, 2); g.emit("ace"); g.sayText("ops", "Yellow stripe on the tail. That is their best pilot. Careful!"); }
		}
		const b2 = g.foes.find(q => q.busy && q.alive); if (b2 && left === 1 && g.wait === 0) { b2.busy = false; this.front(b2); g.emit("foe", { who: b2.who }); g.sayText("kavya", "He runs to you! I am right behind you."); }
		if (f.rockets === 0 && !f.shots.length && alive.length) { g.empty = (g.empty || 0) + dt; if (g.empty > 5) { g.empty = 0; f.rockets = 2; g.emit("ready"); g.sayText("wso", "Two spare rockets under the left wing. Do not tell anybody."); } } if (g.t > 230) { g.sayText("ops", "Fuel is low. Come home, they are leaving."); g.lose("Out of fuel"); }
	},
	// One enemy. In front he turns and hides; behind you he aims; he never flies into you.
	foe(g, f, o, dt) {
		o.t += dt; o.left -= dt; o.calm = Math.max(0, (o.calm || 0) - dt); o.turnT -= dt; if (o.turnT <= 0) { o.turnT = o.beat * g.rng.range(0.7, 1.4); o.side = -o.side; o.lift = g.rng.range(-1, 1); }
		const fx = Math.sin(f.h), fz = -Math.cos(f.h), rx = o.x - f.x, rz = o.z - f.z, ahead = rx * fx + rz * fz, side = rx * -fz + rz * fx, one = !g.foes.some(q => q !== o && q.alive && q.mode === "behind"); let yaw = o.h, v = o.v, y = f.y;
		if (o.busy) { const a = g.t * 0.32; yaw = Math.atan2(f.x + fx * 700 + Math.cos(a) * 420 - o.x, -(f.z + fz * 700 + Math.sin(a) * 420 - o.z)); v = 160; y = 460; } else if (o.mode === "front") {
			// Flying away from you with turns; if you lost him, he comes round to your front again.
			const away = Math.atan2(rx, -rz), wild = (f.lock > 0.35 ? 1 : 0.55) * o.jink * (o.calm > 0 ? 0.1 : 1); yaw = ahead > 60 && Math.abs(wrap(away - f.h)) < 0.8 ? away + o.side * wild : Math.atan2(f.x + fx * 640 + o.side * 90 - o.x, -(f.z + fz * 640 - o.z)); v = clamp(o.v + (430 - Math.max(0, ahead)) * 0.16, 105, o.v + 14); if (o.calm > 0) { v = Math.min(v, 138); } y = f.y + (380 - f.y) * 0.25 + (o.lift || 0) * 70 * (o.calm > 0 ? 0.2 : 1);
			if (o.left < 0 && one && !f.missile && !o.shot) { o.mode = "swing"; o.left = 6; g.emit("swing", { who: o.who }); }
		} else if (o.mode === "swing") {
			// He brakes and turns out, you fly past, and he is behind you.
			const s = side < 0 ? -1 : 1; yaw = Math.atan2(f.x - fx * 330 - fz * s * 150 - o.x, -(f.z - fz * 330 + fx * s * 150 - o.z)); v = ahead > -60 ? 84 : f.v + 30; y = f.y + 20; if (ahead < -140) { o.mode = "behind"; o.left = 10; o.left0 = g.t; g.emit("behind"); g.say([ [ "wso", "He is behind us! Roll with E!" ], [ "kavya", "Check your back! E, now!" ] ]); } else if (o.left < 0) { this.front(o); }
		} else if (o.mode === "behind") {
			yaw = Math.atan2(f.x - fx * 40 - o.x, -(f.z - fz * 40 - o.z)); v = clamp(f.v + (Math.hypot(rx, rz) - 300) * 0.35, 90, f.v + 60); y = f.y + 14; const ang = Math.abs(wrap(Math.atan2(-rx, rz) - o.h)), can = ang < 0.5 && ahead < -40 && Math.hypot(rx, rz) < 620; o.lock = clamp(o.lock + (can ? dt / o.aim * (Math.abs(f.bank) > 0.6 ? 0.6 : 1) : -dt * 0.15), 0, 1);
			if (o.lock >= 1 && !f.missile) { f.missile = { d: 1000, back: 0, t: 0, x: 0, y: 0, z: 0 }; this.front(o); g.emit("missile"); g.sayText("wso", "Rocket! Turn hard, then F when it is close!"); } else if (o.left < 0 || ahead > 60) { this.front(o); g.points += 80; g.emit("shaken"); }
		} else if (o.mode === "past") { yaw = f.h + clamp(-side / 300, -0.3, 0.3); v = f.v + 190; y = f.y + 12; if (ahead > 260 || o.left < 0) { this.front(o, 4.5); } }
		// Stay in the arena and over the rock.
		const out = Math.hypot(o.x, o.z); if (out > g.land.edge + 200) { yaw = Math.atan2(-o.x, o.z); } let floor = 60; for (const t of [ 0, 0.8, 1.8, 3 ]) { floor = Math.max(floor, g.land.ground(o.x + Math.sin(o.h) * o.sp * t || o.x, o.z - Math.cos(o.h) * o.sp * t || o.z) + 45); } y = clamp(y, floor, 900);
		const w = o.w * (o.mode === "swing" ? 3 : o.mode === "past" ? 2.2 : o.mode === "behind" ? 1.7 : 1), d = clamp(wrap(yaw - o.h) * 1.8, -w, w); o.rate = (o.rate || 0) + (d - (o.rate || 0)) * Math.min(1, 3.5 * dt); o.h = wrap(o.h + o.rate * dt); o.sp = (o.sp || o.v) + clamp(v - (o.sp || o.v), -90 * dt, 80 * dt); const vy = clamp((y - o.y) * 0.9, -65, 85); o.vy = (o.vy || 0) + (vy - (o.vy || 0)) * Math.min(1, 2.4 * dt);
		o.x += Math.sin(o.h) * o.sp * dt; o.z -= Math.cos(o.h) * o.sp * dt; o.y += o.vy * dt; o.bank += (clamp(o.rate * 2.4, -1.3, 1.3) - o.bank) * Math.min(1, 5 * dt); o.pitch += (Math.atan2(o.vy, o.sp) - o.pitch) * Math.min(1, 5 * dt); keepAway(g, f, o, safe(g.jet, o.jet), dt);
		const low = g.land.land(o.x, o.z) + 12; if (o.y < low) { o.y = low; }
	},
	// Kavya follows the busy one, later she stays high beside you.
	mate(g, f, dt) { const m = g.mate; if (!m) { return; } const b = g.foes.find(q => q.busy && q.alive), tx = b ? b.x - Math.sin(b.h) * 170 : f.x + Math.cos(f.h) * 210 - Math.sin(f.h) * 60, tz = b ? b.z + Math.cos(b.h) * 170 : f.z + Math.sin(f.h) * 210 + Math.cos(f.h) * 60, ty = Math.max(b ? b.y + 10 : f.y + 70, g.land.ground(m.x, m.z) + 60), yaw = Math.atan2(tx - m.x, -(tz - m.z)), d = Math.hypot(tx - m.x, tz - m.z), w = d < 60 ? wrap((b ? b.h : f.h) - m.h) : wrap(yaw - m.h), r = clamp(w * 1.6, -0.6, 0.6); m.rate = (m.rate || 0) + (r - (m.rate || 0)) * Math.min(1, 3 * dt); m.h = wrap(m.h + m.rate * dt); m.v += clamp(clamp((b ? b.sp || 160 : f.v) + d * 0.2, 90, 240) - m.v, -60 * dt, 60 * dt); m.vy = (m.vy || 0) + (clamp((ty - m.y) * 0.8, -50, 60) - (m.vy || 0)) * Math.min(1, 2 * dt); m.x += Math.sin(m.h) * m.v * dt; m.z -= Math.cos(m.h) * m.v * dt; m.y += m.vy * dt; m.bank += (clamp(m.rate * 2.2, -1.2, 1.2) - m.bank) * Math.min(1, 4 * dt); m.pitch = Math.atan2(m.vy, m.v); m.yaw = m.h; keepAway(g, f, m, safe(g.jet, m.jet), dt); for (const o of g.foes) { if (o.alive) { const R = safe(m.jet, o.jet), dx = m.x - o.x, dy = m.y - o.y, dz = m.z - o.z, e = Math.hypot(dx, dy, dz) || 1; if (e < R + 20) { const k = Math.min(R + 20 - e, 80 * dt + Math.max(0, R - e)); m.x += dx / e * k; m.y += dy / e * k + 0.01; m.z += dz / e * k; } } } },
	lock(g, f, dt, hit) {
		const o = g.target; f.cool = Math.max(0, (f.cool || 0) - dt); if (o && !o.shot && !o.busy || o && !o.shot && o.busy && g.foes.filter(q => q.alive).length === 1) {
			const cone = f.cone * 1.15, inside = o.ang < cone * (f.locked ? 1.5 : 1) && o.dist < FAR, was = f.lock; f.lock = clamp(f.lock + (inside ? dt / f.lockTime * (o.who === "ace" ? 0.75 : 1) * (o.calm > 0 ? 1.7 : 1) : -dt * 0.7), 0, 1); if (f.lock >= 1 && !f.locked) { f.locked = true; g.emit("locked"); } else if (f.locked && !inside) { f.locked = false; f.lock = 0.6; g.emit("lost"); } g.held = f.locked ? (g.held || 0) + dt : 0; if (g.held > 2.4 && o.calm <= 0) { g.held = 0; f.locked = false; f.lock = 0.15; o.turnT = 0; g.emit("lost"); } if (Math.floor(was * 5) < Math.floor(f.lock * 5) && !f.locked) { g.emit("beep"); }
		} else { f.locked = false; f.lock = Math.max(0, f.lock - dt); }
		if (hit.fire && f.cool === 0 && f.rockets > 0) { const on = f.locked && o ? o : null, n = nose(f), s = f.rockets % 2 ? 1 : -1; f.cool = on ? 0.7 : 1; f.rockets--; f.shots.push({ x: f.x + Math.cos(f.h) * s * 3.4, y: f.y - 1, z: f.z + Math.sin(f.h) * s * 3.4, dx: n.x, dy: n.y, dz: n.z, t: 0, target: on, from: on ? on.dist : 0 }); if (on) { on.shot = true; } g.emit("fire", { on: !!on }); }
	},
	shots(g, f, dt) {
		for (const m of f.shots) {
			m.t += dt; const t = m.target, step = (f.v + 230) * dt; if (t && t.alive) { const x = t.x - m.x, y = t.y - m.y, z = t.z - m.z, d = Math.hypot(x, y, z);
				if (d < 170 && !m.tried) { m.tried = true; if (t.flaresLeft > 0 && m.from > SURE && t.calm <= 0) { t.flaresLeft--; t.shot = false; m.target = null; g.emit("fooled", { x: t.x, y: t.y, z: t.z }); if (!g.toldNear) { g.toldNear = true; g.sayText("wso", "Flares! Go nearer first, then he has no time for tricks."); } continue; } }
				if (d < step + 7) { m.t = 9; t.shot = false; t.hp--; f.lock = 0; f.locked = false; if (t.hp > 0) { t.smoke = 1; t.flaresLeft = 0; this.front(t, 0); g.points += 400; g.emit("boom", { x: t.x, y: t.y, z: t.z, small: true }); g.sayText("ops", "He smokes, but he still flies. One more!"); } else { t.alive = false; g.kills++; g.wait = 2.2; g.points += t.who === "ace" ? 1200 : 700; g.emit("boom", { x: t.x, y: t.y, z: t.z }); g.emit("jump", { x: t.x, y: t.y, z: t.z }); if (t.who === "ace") { g.sayText("ace", "Good flying! I will tell everybody my engine was old."); g.win(4.2); } else { g.say([ [ "ops", "Parachute open. He is fine, only his pride hurts." ], [ "kavya", "One less! His pilot waves at us. Politely, I think." ] ]); } } } else { m.dx = x / d; m.dy = y / d; m.dz = z / d; } }
			m.x += m.dx * step; m.y += m.dy * step; m.z += m.dz * step; if (m.y < g.land.ground(m.x, m.z)) { m.t = 9; if (t) { t.shot = false; } g.emit("puff", { x: m.x, y: m.y, z: m.z }); }
		}
		for (const m of f.shots) { if (m.t >= 4 && m.target) { m.target.shot = false; } } f.shots = f.shots.filter(m => m.t < 4);
	},
	limits: [ 105, 150 ],
	result(g, home) { const L = this.limits, h = 3 - g.hearts; return { best: g.t, unit: "s", low: true, medal: home && g.t < L[0] && !h ? 3 : g.t < L[1] && h < 2 ? 2 : 1, points: g.points + (home ? Math.max(0, 200 - Math.round(g.t)) * 10 : 0), rows: [ [ "Enemy jets", `${g.kills} of 4` ], [ "Time", `${Math.round(g.t)} s` ], [ "Hits", `${h}` ] ], next: `Gold: under ${L[0]} s without a hit` }; },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, m = f.missile, b = g.foes.find(q => q.alive && q.mode === "behind"), d = g.target; if (m) { plan.lazy ??= r.chance(0.1 + k.slip * 1.9); if (plan.lazy) { return; } o[plan.side ||= r.chance(0.5) ? "left" : "right"] = true; if (m.d < 430 - k.late * 230 || r.chance(k.slip * 0.06)) { press("flare"); } if (f.alt < 60) { o.up = true; } return; } plan.side = ""; plan.lazy = undefined;
		if (b && plan.who !== b.left0) { plan.who = b.left0; plan.blind = r.chance(0.08 + k.slip * 1.9); } if (b && b.dist < 500 && !plan.blind) { plan.wait ??= 0.1; plan.see = (plan.see || 0) + 0.05 + k.late * 0.35; if ((b.lock > RIPE + 0.05 + plan.wait || r.chance(k.slip * 0.12)) && plan.see > 0.3 + k.late * 2) { press("nozzle"); plan.see = 0; plan.wait = r.next() * k.late; } } else { plan.see = 0; } if (!d) { return; }
		const a = angleTo(f, d.x, d.z) + plan.n * 0.6, up = d.up + plan.n * 0.2; if (Math.abs(a) > 0.07) { o[a > 0 ? "right" : "left"] = true; } if (Math.abs(up) > 0.07) { o[up > 0 ? "up" : "down"] = true; } if (f.alt < 50 || f.rock) { o.up = true; o.down = false; } o.fast = d.dist > 380 && Math.abs(a) < 0.6; o.slow = Math.abs(a) > 1.4; if (f.locked && (d.dist < SURE || k.look < 0.5 || r.chance(0.03)) && r.chance(0.6)) { press("fire"); }
	}
};
