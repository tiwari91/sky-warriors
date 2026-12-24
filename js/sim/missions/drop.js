// Air drop: food and medicine onto the roofs of a flooded valley. New for the hands: let a box go at the right moment, and count with the wind.
import { WIRE } from "../places.js";
import { clamp } from "../rng.js";
import { wrap } from "../world.js";
import { along } from "./common.js";

export const NICE = 12, GOOD = 33;                       // metres from the middle of the roof: perfect, good enough
const BOXES = 14, NEED = 6, FALL = 15, SLOW = 0.62, BROKEN = 5;      // boxes under the wings, roofs that must get one, speed on the parachute, how fast a box loses its speed, from this roof on the computer is off
// One step of a falling box. The parachute stops it, the wind takes it along.
const sink = (b, wind, dt) => { const k = Math.min(1, SLOW * dt); b.vx += (wind.x - b.vx) * k; b.vz += (wind.z - b.vz) * k; b.vy += (-FALL - b.vy) * Math.min(1, 1.6 * dt); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; };
export const drop = {
	id: "drop", name: "Air drop", place: "flood", theme: "flood", jet: "tejas", level: 1, where: "Flooded valley, morning", text: "Food and medicine for people on the roofs.", aim: "Drop the boxes onto the marked roofs", view: [ 10, 17 ],
	start(g) {
		const f = g.fly, W = g.land.way, r = g.rng; g.boxes = []; g.left = BOXES; g.roofs = g.land.roofs.map(q => ({ ...q, state: 0 })); g.poles = g.land.poles.map(s => ({ s })); g.next = g.roofs[0]; g.served = 0; g.nice = 0; g.wind = { x: 0, z: 0, side: 0 };
		// The wind turns on the way: from the right, from the left, and strong at the end.
		const one = r.chance(0.5) ? 1 : -1; g.winds = [ 4 * one, 7 * one, -8 * one, -11.5 * one, 11 * one ].map(v => 1.15 * v * r.range(0.85, 1.1)); g.side = g.winds[0];
		const p = W.at(90); f.x = p.x; f.z = p.z; f.y = 74; f.h = p.h; f.v = 118; g.s = 90; g.lat = 0; g.ring = { x: p.x, y: 0, z: p.z, s: 200, lat: 0 }; g.sayText("ops", "The river took the whole valley. Everybody is on the roofs, and nobody had breakfast.");
	},
	spawn(g) { const f = g.fly, W = g.land.way; let s = Math.max(90, g.s - 140); for (const q of g.poles) { if (s > q.s - 260 && s < q.s + 20) { s = q.s + 30; } } const p = W.at(s); f.x = p.x; f.z = p.z; f.y = 80; f.h = p.h; f.v = 118; g.s = s; g.lat = 0; },
	// A soft hand on the stick: without a key the jet drifts until the ring is in line with the roof.
	pull(g) { const n = g.next, R = g.ring; return n && n.s - R.s < 330 && n.s > R.s - 20 && Math.abs(n.lat - R.lat) < 70 && !g.off ? clamp(g.lat + (n.lat - R.lat) * 0.55, -110, 110) : g.lat * 0.97; },
	// Where a box would come down when you let it go now. wind: how much of the wind the computer knows.
	guess(g, wind, y) { const f = g.fly, b = { x: f.x, y: f.y - 3, z: f.z, vx: Math.sin(f.h) * f.v, vy: Math.sin(f.pitch) * f.v, vz: -Math.cos(f.h) * f.v }; for (let i = 0; i < 300 && b.y > y; i++) { sink(b, wind, 0.05); } const w = g.land.way.follow(b.x, b.z, g.s + 100); return { x: b.x, y, z: b.z, s: w.s, lat: w.lat }; },
	step(g, dt, hit, input) {
		const f = g.fly, W = g.land.way, was = g.s; along(g, f, dt, input, hit, { line: 66, cruise: 112, lat: this.pull(g), gust: Math.sin(g.t * 1.9) * 0.02 * g.side }); { const p = W.follow(f.x, f.z, g.s); g.s = p.s; g.lat = p.lat; }
		const part = Math.min(4, Math.floor(Math.max(0, g.next ? g.next.id : 9) / 2)), old = Math.round(g.side); g.side += clamp(g.winds[part] - g.side, -3 * dt, 3 * dt); if (Math.sign(Math.round(g.side)) !== Math.sign(old) && Math.round(g.side)) { g.emit("windturn"); } const b = W.at(g.s); g.wind = { x: -b.dz * g.side, z: b.dx * g.side };
		// The ring on the ground. Later it does not know the wind any more.
		if (!g.off && g.next && g.next.id >= BROKEN) { g.off = true; g.emit("computer"); g.sayText("wso", "The computer is wet! The ring forgets the wind now. Look at the smoke on the roofs!"); } const y = g.next ? g.next.y : 9; g.ring = this.guess(g, g.off ? { x: 0, z: 0 } : g.wind, y);
		if (hit.fire && g.left > 0 && !g.done && !(g.wait > 0)) { g.left--; g.wait = 0.35; g.boxes.push({ x: f.x, y: f.y - 3, z: f.z, vx: Math.sin(f.h) * f.v, vy: Math.sin(f.pitch) * f.v, vz: -Math.cos(f.h) * f.v, t: 0, state: 0, kind: g.left % 3 ? "food" : "medicine", h: f.h }); g.emit("drop"); if (g.left === 0) { g.emit("nobox"); } } g.wait = Math.max(0, (g.wait || 0) - dt);
		this.world(g, dt);
		for (const q of g.roofs) { if (!q.told && g.s > q.s - 560) { q.told = true; g.emit("roof", { n: q.id }); if (q.id === 3) { g.sayText("tower", "That roof has one grandmother and eleven goats. The goats look hungry."); } if (q.id === 9) { g.sayText("ops", "The last one is a raft! The school floats, with the teacher and the blackboard!"); } } }
		// The ring is over a roof and gone: look at the next one. A box needs some seconds, so the answer comes later.
		if (g.next && (g.ring.s > g.next.s + GOOD + 12 || g.next.state > 0)) { g.next = g.roofs.find(q => q.id > g.next.id && !q.state) || null; } for (const q of g.roofs) { if (!q.state && !q.gone && g.s > q.s + 430) { q.gone = true; g.emit("skip"); } }
		for (const q of g.poles) { if (!q.told && g.s > q.s - 360) { q.told = true; g.emit("wires"); } const mid = WIRE[0] + (WIRE[1] - WIRE[0]) * Math.min(1, (g.lat / 170) ** 2); if (Math.abs(g.s - q.s) < 4 && f.y > mid - 3 && f.y < WIRE[1] + 2) { g.crash("wires"); return; } if (was < q.s && g.s >= q.s) { const under = f.y < mid; g.points += under ? 100 : 0; g.emit(under ? "under" : "passed"); } }
		if (g.s > g.roofs.at(-1).s + 130 && !g.done && !g.boxes.some(o => !o.state)) { if (g.served >= NEED) { g.sayText("tower", g.roofs[3].state > 0 ? "The goats send their thanks. They already ate the box." : "Good work! They wave with everything they have."); g.win(3); } else { g.sayText("ops", "Too many empty roofs. The helicopters go now. Come home."); g.lose("Too many roofs got nothing"); } }
	},
	idle(g, dt) { this.world(g, dt); },
	world(g, dt) {
		const raft = g.roofs[9], W = g.land.way, b = W.beside(raft.s, raft.lat = -20 + Math.sin(g.t * 0.35) * 34); raft.x = b.x; raft.z = b.z;
		for (const o of g.boxes) {
			o.t += dt; if (o.state) { if (o.on) { o.x = o.on.x + o.dx; o.z = o.on.z + o.dz; } continue; } sink(o, g.wind, dt); const q = g.roofs.reduce((a, c) => Math.hypot(c.x - o.x, c.z - o.z) < Math.hypot(a.x - o.x, a.z - o.z) ? c : a), d = Math.hypot(q.x - o.x, q.z - o.z);
			if (d < GOOD && o.y <= q.y) { o.state = 1; o.end = o.t; o.on = q; const k = Math.min(1, 9 / Math.max(1, d)); o.dx = (o.x - q.x) * k; o.dz = (o.z - q.z) * k; o.y = q.y; if (q.state > 0) { g.points += 50; g.emit("more"); continue; } const nice = d < NICE; q.state = nice ? 2 : 1; g.served++; g.nice += nice ? 1 : 0; g.points += nice ? 400 : 200; g.emit("served", { nice, x: q.x, y: q.y, z: q.z, n: nice ? 400 : 200 }); } else if (o.y <= Math.max(0.4, g.land.ground(o.x, o.z))) { o.state = 2; o.end = o.t; g.emit("splash", { x: o.x, y: 1, z: o.z, d: Math.round(d) }); }
		}
	},
	limits: [ 9, 7 ],
	result(g, home) { const L = this.limits; return { best: g.points, unit: "points", medal: home && g.served >= L[0] && g.nice >= 5 && g.hearts === g.full ? 3 : g.served >= L[1] ? 2 : 1, points: g.points, rows: [ [ "Roofs", `${g.served} of 10` ], [ "Right in the middle", `${g.nice}` ], [ "Boxes left", `${g.left}` ] ], next: `Gold: ${L[0]} roofs, 5 in the middle, no hit` }; },
	hud(g) {
		const f = g.fly, n = g.next, o = { goal: [ `Roofs ${g.served} of 10 &nbsp; Boxes ${g.left}`, g.served / 10, g.served >= NEED ? "good" : "warn" ], progress: g.s / (g.roofs.at(-1).s + 170) }, w = Math.round(Math.abs(g.side)), pole = g.poles.find(q => q.s > g.s && q.s - g.s < 330), low = WIRE[0] - 5, high = WIRE[1] + 5;
		if (n && n.s - g.s < 620 && g.t > 2.6) { const R = g.ring, d = n.s - R.s, side = n.lat - R.lat; o.fig = [ n.id === 9 ? "The raft" : n.id === 3 ? "Granny and goats" : `Roof ${n.id + 1}`, `Wind ${g.side > 0 ? "\u2192".repeat(w > 6 ? 2 : 1) : "\u2190".repeat(w > 6 ? 2 : 1)}${g.off ? ` aim ${Math.round(Math.abs(g.side) * 2.1 / 5) * 5} m ${g.side > 0 ? "left" : "right"}` : ""}` ]; if (!g.boxes.some(b => !b.state && b.t < 5)) { if (Math.hypot(d, side) < GOOD * 0.8 && !g.off) { o.fig = [ "NOW!", "[SPACE] let it go" ]; } else if (d > 0 && d < 330 && Math.abs(side) > 14 && !g.off) { o.fig[1] = `Ring to the roof ${side > 0 ? "[\u2192]" : "[\u2190]"}`; } } }
		if (pole && f.y > low - 8 && f.y < high) { o.alarm = [ "Wires! [\u2191] over them", 1 - (pole.s - g.s) / 330, "bad" ]; }
		if (g.t < 9) { o.keys = [ [ "Ring on the roof, then [SPACE]", 1 ], [ "[S] slower" ], [ "[\u2193] lower is easier" ] ]; } return o;
	},
	shouts: { drop: null, roof: null, wires: null, passed: null, skip: [ "No box there", "The helicopter goes", true, 1 ], served: [ "Got it!", "", false, 1 ], more: [ "Second breakfast!", "+50", false, 0.9 ], splash: [ "Splash!", "Fish food", true, 0.9 ], nobox: [ "No boxes left", "", true, 1.4 ], computer: [ "Computer off!", "Watch the wind yourself", true, 2.2 ], windturn: [ "The wind turns!", "", true, 1.2 ], under: [ "Under the wires!", "+100", false, 1 ], won: [ "Breakfast is served!", "", false, 3 ] },
	bot(g, r, k, plan, o, press) {
		const f = g.fly, W = g.land.way, n = g.next, pole = g.poles.find(q => q.s > g.s - 5 && q.s - g.s < f.v * 3); let lat = 0, y = pole ? 66 : 54; if (n) {
			if (plan.id !== n.id) { plan.id = n.id; plan.err = r.gauss() * (3 + k.noise * 45); plan.at = r.gauss() * (4 + k.late * 26); plan.know = 1 - Math.abs(r.gauss()) * k.noise * 3; plan.slip = r.chance(k.slip * 0.25); } const R = g.off ? this.guess(g, { x: g.wind.x * plan.know, z: g.wind.z * plan.know }, n.y) : g.ring; lat = g.lat + n.lat + plan.err - R.lat; const d = n.s + plan.at - R.s; if (d < 3 && d > -20 && !plan.slip && plan.done !== n.id && Math.abs(n.lat - R.lat) < 40) { plan.done = n.id; press("fire"); } if (d > 0 && d < 200) { o.slow = k.look > 0.8; }
		} const to = W.beside(g.s + f.v * 1.2, clamp(lat + (lat - g.lat) * 0.9, -150, 150)), a = wrap(Math.atan2(to.x - f.x, -(to.z - f.z)) - f.h) + plan.n * 0.4; if (Math.abs(a) > 0.03) { o[a > 0 ? "right" : "left"] = true; } if (Math.abs(f.y - y) > 7) { o[f.y > y ? "down" : "up"] = true; }
	}
};
