// The five jobs on the ground. Each has one clear action. Places are in metres; the runway is x = 0.
import { clamp } from "./rng.js";
import { FAULTS, PILOTS } from "./story.js";

export const JET = { x: -92, z: 45, h: Math.PI / 2 };                 // parked, nose towards the runway
export const MARK = { x: -108, z: 47 };                               // where the tanker stops
export const ROAD = z => MARK.x - 26 * Math.pow(clamp((z - 58) / 72, 0, 1), 1.6);
export const TRUCK = { z: 132, reach: 4, need: 0.35, bandLo: 0.66, bandHi: 0.86, spill: 1 };
export const TIME = { ops: 14, engine: 20, scramble: 75 };
export const SIGNALS = { gap: 2.1, hit: 1.25, great: 0.17, ok: 0.5 };
const ROUTES = [ [ "up", "left", "right", "up" ], [ "up", "right", "left", "right" ], [ "left", "up", "right", "down" ], [ "right", "up", "left", "up" ], [ "up", "right", "down", "right" ], [ "right", "left", "up", "right" ] ];

// The loop of the baggage tractor: two straight sides and two half circles.
const X0 = -140, X1 = -92, R = 5, ZC = 90, LOOP = 2 * (X1 - X0) + 2 * Math.PI * R;
export function loopAt(d) {
	d = (d % LOOP + LOOP) % LOOP; const w = X1 - X0, c = Math.PI * R;
	if (d < w) { return { x: X0 + d, z: ZC + R, h: Math.PI / 2 }; } d -= w;
	if (d < c) { const a = d / R; return { x: X1 + Math.sin(a) * R, z: ZC + Math.cos(a) * R, h: Math.PI / 2 - a }; } d -= c;
	if (d < w) { return { x: X1 - d, z: ZC - R, h: -Math.PI / 2 }; } d -= w;
	const a = d / R; return { x: X0 - Math.sin(a) * R, z: ZC - Math.cos(a) * R, h: -Math.PI / 2 - a };
}

export function startOps(g) {
	const tiredOne = g.rng.next() < 0.6 ? PILOTS.findIndex(p => p.gift === g.day.need) : g.rng.pick([ 0, 1, 2 ]);
	g.energy = PILOTS.map((p, i) => i === tiredOne ? 0.25 : g.rng.pick([ 0.65, 1, 1 ]));
	g.sel = 1;
}
export function stepOps(g, dt, hit) {
	if (hit.left && g.sel > 0) { g.sel--; g.emit("move"); }
	if (hit.right && g.sel < 2) { g.sel++; g.emit("move"); }
	if (hit.fire || g.t > TIME.ops) {
		g.pilot = PILOTS[g.sel]; g.tired = 1 - g.energy[g.sel];
		g.emit("picked", { i: g.sel }); g.say(g.tired > 0.6 ? "tired" : "fresh"); g.next("fuel", 1.7);
	}
}

export function startFuel(g) {
	const z = TRUCK.z;
	g.truck = { x: ROAD(z), z, h: 0, v: 0, mode: "drive", fill: 0.2, rate: 0, idle: 0, spill: 0, bumps: 0, off: 0, wait: 0 };
	g.tug = { d: ROAD(ZC + R) - X0 - 5.2 * g.rng.range(1.5, 5), stop: 0, near: false, cars: [] }; g.tug.cars = [ 0, 4.6, 8.4 ].map(b => loopAt(g.tug.d - b));
}
export function stepFuel(g, dt, hit, input) {
	const k = g.truck, y = g.tug;
	// The baggage tractor pulls two trailers round a loop that crosses the tanker road twice.
	y.stop = Math.max(0, y.stop - dt); y.d += y.stop > 0 ? 0 : 5.2 * dt; y.cars = [ 0, 4.6, 8.4 ].map(b => loopAt(y.d - b));
	y.near = y.cars.some(c => Math.abs(c.x - ROAD(c.z)) < 7) || [ 4, 9, 14 ].some(a => { const c = loopAt(y.d + a); return Math.abs(c.x - ROAD(c.z)) < 4; });
	if (k.mode === "drive") {
		const go = (input.up ? 1 : 0) - (input.down ? 1 : 0);
		if (k.wait > 0) { k.wait -= dt; k.v = Math.min(k.v, 0) * (1 - 2 * dt); }
		else if (go > 0) { k.v += (k.v < 0 ? 16 : 9) * dt; } else if (go < 0) { k.v -= (k.v > 0 ? 19 : 6) * dt; } else { k.v -= Math.sign(k.v) * Math.min(Math.abs(k.v), 3.2 * dt); }
		k.v = clamp(k.v, -4, 15);
		const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0), want = Math.atan2(ROAD(k.z - 9) - k.x, 9);
		k.h += steer * 0.95 * dt * clamp(k.v / 6, -1, 1) + (steer ? 0 : (want - k.h) * Math.min(1, 1.5 * dt * Math.abs(k.v) / 6));
		k.h = clamp(k.h, -0.8, 0.8);
		k.x += Math.sin(k.h) * k.v * dt; k.z -= Math.cos(k.h) * k.v * dt;
		k.x = clamp(k.x, ROAD(k.z) - 9, Math.min(ROAD(k.z) + 9, -103.5)); k.z = Math.min(k.z, 138);
		if (k.z < 36) { k.z = 36; k.v = 0; }
		// Nose of the tanker against the train: a small bump, everybody stops, nobody is hurt.
		const nx = k.x + Math.sin(k.h) * 4.2, nz = k.z - Math.cos(k.h) * 4.2;
		if (k.v > 0.5 && y.cars.some(c => Math.abs(nx - c.x) < 2.9 && Math.abs(nz - c.z) < 1.9)) { k.v = -3; k.wait = 0.8; k.bumps++; y.stop = 1.2; g.emit("bump", { x: nx, z: nz }); g.say("bump1"); }
		const off = Math.hypot(k.x - MARK.x, k.z - MARK.z);
		if (off < TRUCK.reach && Math.abs(k.v) < 0.7 && !input.up) { k.mode = "fill"; k.v = 0; k.off = off; g.emit("parked", { off }); g.say("fill"); }
		// Nobody waits for ever.
		if (g.t > 32) { k.x = MARK.x; k.z = MARK.z; k.h = 0; k.v = 0; k.mode = "fill"; k.off = 4; g.say("fill"); g.emit("parked", { off: 4 }); }
	} else if (k.mode === "fill") {
		if (input.fire) {
			k.idle = 0; k.rate = Math.min(0.24, Math.max(0.09, k.rate + 0.07 * dt)); k.fill += k.rate * g.jet.pump * dt; k.pump = true;
			if (k.fill >= TRUCK.spill) { if (!k.spill) { g.emit("spill"); g.say("spill"); } k.spill += dt; k.fill = 1; }
		} else {
			k.rate = 0; if (k.pump) { k.pump = false; k.idle = 0; if (k.fill < TRUCK.need) { g.say("more"); } }
			if (k.fill >= TRUCK.need) { k.idle += dt; }
			if (g.t > 45) { k.fill = Math.max(k.fill, 0.5); k.idle = 1; }
		}
		if (k.idle > 0.6 || k.spill > 1.1) {
			g.fuel = k.fill; k.mode = "done"; k.pump = false;
			if (!k.spill) { g.say(k.fill < TRUCK.bandLo ? "light" : k.fill > TRUCK.bandHi ? "heavy" : "right"); }
			g.emit("filled", { fill: k.fill }); g.next("engine", 1.7);
		}
	}
}

export function startEngine(g) { g.eng = { at: 0, x: 0, wrong: 0, hold: 0, found: false, seen: 1, fix: 0 }; g.fault = g.rng.pick(FAULTS); if (g.jet.stations.length === 6) { const at = g.fault.at ? g.fault.at + 1 : g.talk.next() < 0.5 ? 0 : 1; g.fault = { ...g.fault, at }; } }
export function stepEngine(g, dt, hit) {
	const e = g.eng;
	e.x += clamp(e.at - e.x, -3.4 * dt, 3.4 * dt);
	if (e.hold > 0) { e.hold -= dt; return; }
	if (hit.left && e.at > 0) { e.at--; g.emit("move"); }
	if (hit.right && e.at < g.jet.stations.length - 1) { e.at++; g.emit("move"); }
	if (Math.abs(e.at - e.x) < 0.3) { e.seen |= 1 << e.at; }
	if (hit.fire && Math.abs(e.at - e.x) < 0.45) {
		if (g.fault.at === e.at) { e.found = true; g.took.engine = g.t; g.emit("fixed", { fault: g.fault.id }); g.sayText("engine", g.fault.fix); g.next("marshal", 2.1); } else { e.wrong++; e.hold = 1.5; g.emit("wrong"); g.say("wrong"); }
	} else if (g.t > TIME.engine) { g.took.engine = g.t; g.emit("missed"); g.say("missed"); g.next("marshal", 1.6); }
}

export function startMarshal(g) { g.sig = { list: g.rng.pick(ROUTES), i: 0, t: -1.3, marks: [], done: false }; g.taxi = { x: JET.x, z: JET.z, h: JET.h, v: 0, turn: 0 }; }
export function stepMarshal(g, dt, hit) {
	const m = g.sig, j = g.taxi;
	j.h -= j.turn * dt; j.x += Math.sin(j.h) * j.v * dt; j.z -= Math.cos(j.h) * j.v * dt; j.turn *= 1 - 1.6 * dt; j.v *= 1 - 0.6 * dt;
	if (m.done) { return; }
	m.t += dt;
	const want = m.list[m.i], key = [ "left", "right", "up", "down" ].find(k => hit[k]);
	const judge = q => {
		m.marks.push(q); m.last = { want, key, q, t: g.t }; g.emit("signal", { q, want, i: m.i });
		// The jet does what the hands say, also when the hands are wrong.
		const k = q ? want : key;
		if (k === "down") { j.v *= 0.35; } else if (k) { j.v = 4.6; j.turn = k === "right" ? 0.42 : k === "left" ? -0.42 : -(JET.h - j.h) * 0.35; }
		m.i++; m.t = 0;
		if (m.i === m.list.length) { m.done = true; const s = m.marks.reduce((a, b) => a + b, 0); g.say(s >= 7 ? "great" : s <= 4 ? "oops" : "great"); g.next("tower", 1.6); } else if (!q && g.rng.chance(0.7)) { g.say("oops"); }
	};
	if (key && m.t > 0.35) { const off = Math.abs(m.t - SIGNALS.hit); judge(key !== want ? 0 : off < SIGNALS.great ? 2 : off < SIGNALS.ok ? 1 : 1); } else if (m.t > SIGNALS.gap) { judge(0); }
}

// The tower: check the lists, then look outside. Launch in a green moment or wait for the next one.
export const LOOKS = [ "wind", "cloud", "plane" ];
export function startTower(g) {
	const r = g.rng, kind = r.pick(LOOKS); let open, auto;
	if (kind === "plane") { const c = r.chance(0.5) ? r.range(2.3, 2.7) : 0, e = Math.max(c, 1.3) + r.range(3.4, 4.2); open = [ [ 0, c ], [ e, 99 ] ]; auto = e + 2.2; } else { const a = r.range(3, 4.4), b = a + r.range(1.15, 1.5), c = b + r.range(1.7, 2.2); open = [ [ a, b ], [ c, c + 2 ], [ c + 3.6, 99 ] ]; auto = c + 1.4; }
	g.tow = { ticks: 0, early: 0, green: false, go: false, react: 0, kind, open, auto, bad: "", refused: 0 };
}
export const clearNow = (w, t) => w.open.some(([ a, b ]) => t >= a && t <= b);
export function stepTower(g, dt, hit) {
	const w = g.tow; if (w.go) { return; }
	const n = Math.min(4, Math.floor((g.t - 0.2) / 0.28));
	if (n > w.ticks) { w.ticks = n; g.emit("tick", { n }); if (n === 4) { w.green = true; w.greenAt = g.t; g.emit("look"); g.say(w.kind); } }
	const ok = clearNow(w, g.t); if (w.green && ok !== w.ok) { w.ok = ok; if (ok) { g.emit("green"); } }
	if (hit.fire && !w.green) { w.early++; if (w.early === 1) { g.say("early"); } g.emit("wrong"); return; }
	if (!w.green) { return; }
	// A transport plane on the runway: the tower stops you. Wind and cloud: you may go, but you will feel it.
	if (hit.fire && !ok && w.kind === "plane") { w.refused++; g.clock += 2; g.emit("wrong"); g.say("busy"); return; }
	if (hit.fire || g.t > w.auto) { w.go = true; w.waited = g.t - w.greenAt; w.slept = !hit.fire; if (hit.fire && !ok) { w.bad = w.kind; } g.say(w.bad ? "risky" : g.eng.found ? "clear" : "clearBut"); g.emit("cleared"); g.next("takeoff", 1.1); }
}
