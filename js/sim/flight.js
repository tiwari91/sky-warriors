// The flight. Arcade flying: bank to turn, let go and the jet levels itself.
import { clamp } from "./rng.js";
import { afterStep, flyOn, goHome, placeStep, taskHelp } from "./task.js";
import { AT, L, RUNWAY, at, beside, follow, ground, smooth, wrap } from "./world.js";

export const TANK = 215;                                              // seconds of normal flying in a full tank
export const SPEED = { cruise: 135, fast: 190, slow: 88, lift: 62, land: 82 };
export const LIVES = 3;
export const GATES = [ 1760, 1380, 1010, 660, 350 ].map(d => ({ s: L - d, y: 6 + (d + 60) * 0.075 }));   // height falls towards the runway
export const BRIDGE = 58;
const GEAR = 1.7;
export const ROCKETS = 7;
export const KINDS = { steady: "flies straight", weaver: "zigzags", diver: "hides behind rocks" };
// Can you see it? Looks along the line between two points.
export function sees(a, b) { for (let i = 1; i < 12; i++) { const u = i / 12; if (ground(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u) > a.y + (b.y - a.y) * u) { return false; } } return true; }

export function startFlight(g) {
	const p = g.pilot, J = g.jet, tired = g.tired, fault = g.eng.found ? "" : g.fault.id;
	g.fly = {
		x: 0, y: GEAR, z: RUNWAY.start, h: 0, bank: 0, pitch: 0, v: 0, thrust: 0, s: 0, lat: 0, air: false, wheels: 1, t: 0,
		fault, lamp: "", cough: 0, seconds: g.fuel * J.tank, vector: 0, vectorCool: 0, vectors: 0, calls: 6, flew: 0, dry: false,
		turn: (p.gift === "turns" ? 1.32 : 1) * (1 - 0.14 * tired) * J.turn, lag: (1 - 0.32 * tired) * J.lag, lockTime: (p.gift === "sharp" ? 0.75 : 1.5) * (1 + 0.3 * tired) * J.lock, cone: (p.gift === "sharp" ? 0.25 : 0.18) + J.cone,
		wind: (g.day.id === "wind" ? 1 : 0.18) * (p.gift === "steady" ? 0.25 : 1), nap: 0, napAt: tired > 0.6 ? 24 : 1e9,
		score: 0, low: 0, lowTime: 0, best: 0, crashes: 0, dead: 0, deadWhy: "",
		drones: [], drone: null, shots: [], wasted: 0, killed: 0, fled: 0, cool: 0, lock: 0, locked: false, dronesDone: false, wait: 1,
		rockets: J.rockets, order: [ "steady", ...(g.rng.chance(0.5) ? [ "weaver", "diver" ] : [ "diver", "weaver" ]) ], rough: g.tow && g.tow.bad === "wind", white: g.tow && g.tow.bad === "cloud" ? 5 : 0, slips: 0,
		missile: null, missileDone: false, flares: J.flares, flare: 0, hard: 0, dodged: null, hits: 0,
		most: 3, gates: GATES.map(() => 0), bridges: 0, home: false, landed: null, roll: 0, rounds: 0, mach: false, quiet: 0
	};
}

const nose = f => ({ x: Math.sin(f.h) * Math.cos(f.pitch), y: Math.sin(f.pitch), z: -Math.cos(f.h) * Math.cos(f.pitch) });

function crash(g, why) {
	const f = g.fly; if (f.dead > 0) { return; }
	f.crashes++; f.dead = 2; f.deadWhy = why; f.score = Math.max(0, f.score - 300); f.locked = false; f.lock = 0;
	g.emit("crash", { why, x: f.x, y: f.y, z: f.z });
	if (f.crashes > LIVES) { f.dead = 3.4; g.say("eject"); g.emit("eject"); } else { g.say("crash"); }
}
function respawn(g) {
	const f = g.fly;
	if (f.crashes > LIVES) { g.finish(false); return; }
	const s = f.home ? Math.min(f.s - 100, L - 1950) : Math.max(500, f.s - 140), p = at(s);
	f.x = p.x; f.z = p.z; f.y = f.home ? gatePath(s) + 6 : p.floor + 85; f.h = p.h; f.bank = 0; f.pitch = 0; f.v = f.home ? 100 : 125; f.s = s; f.lat = 0; f.quiet = 1.5;
	if (f.missile) { f.missile.d = Math.max(f.missile.d, 1000); f.missile.back = 0; f.flares = Math.max(1, f.flares); }
	g.emit("again");
}
export const gatePath = s => 6 + Math.max(0, L - s + 60) * 0.075;

function drones(g, f, dt) {
	if (!f.drone && !f.dronesDone && f.s > AT.drones) {
		f.wait -= dt;
		if (f.wait <= 0) {
			const n = f.drones.length, easy = g.quick && n === 0, w = g.day.id === "quick" ? 1.35 : 1;
			f.drone = { n, kind: f.order[n], juke: 0, side: 1, hold: 0, hide: 0, seen: true, gap: 640, s: f.s + 640, a: easy ? 12 : (46 + 14 * n) * w, w: (0.62 + 0.13 * n) * w, ph: g.rng.range(0, 6), up: 62 + g.rng.range(0, 30), t: 0, x: 0, y: 0, z: 0, alive: true, easy };
			f.drones.push(f.drone); f.lock = 0; f.locked = false; g.emit("drone", { n }); g.say(f.drone.kind);
		}
	}
	const d = f.drone;
	if (d) {
		d.t += dt; d.gap += (235 - d.gap) * Math.min(1, 0.55 * dt);
		// Steady: slow curves. Weaver: jumps to the other side as soon as you aim. Diver: goes low behind the rock ribs and comes back.
		const s = f.s + d.gap; let lat = d.a * 0.55 * Math.sin(d.t * d.w * 0.8 + d.ph), up = d.up + 20 * Math.sin(d.t * 0.8 + d.ph), over = 28;
		if (d.kind === "weaver") { d.juke -= dt; if (d.juke <= 0 && (f.lock > 0.3 || d.t < 0.1)) { d.side = -d.side; d.juke = 1.25; } lat = lat * 0.5 + d.side * 50; }
		if (d.kind === "diver") { const c = (d.t + 2.6) % 6.4; if (c < 3.2 && d.hide) { d.hide = 0; } if (c >= 3.2 && !d.hide && d.t > 1) { d.hide = at(s).river > 0 ? -1 : 1; } if (d.hide) { lat = d.hide * 118; up = 24; over = 7; } }
		d.lat = d.lat === undefined ? lat : d.lat + clamp((lat - d.lat) * 2.6, -78, 78) * dt; const b = beside(s, d.lat), y = Math.max(ground(b.x, b.z) + over, b.p.floor + up), was = d.x;
		d.s = s; d.x = b.x; d.z = b.z; d.y += (y - d.y) * (d.t < dt * 1.5 ? 1 : Math.min(1, 2.5 * dt)); d.h = b.p.h; d.roll = was ? clamp((d.lat - (d.lat0 ?? d.lat)) / dt * 0.011, -0.9, 0.9) * 0.12 + (d.roll || 0) * 0.88 : 0; d.lat0 = d.lat; d.look = (d.look || 0) - dt; if (d.look <= 0) { d.look = 0.08; d.seen = sees(f, d); }
		const n = nose(f), vx = d.x - f.x, vy = d.y - f.y, vz = d.z - f.z, dist = Math.hypot(vx, vy, vz), ang = Math.acos(clamp((n.x * vx + n.y * vy + n.z * vz) / dist, -1, 1));
		d.dist = dist; d.ang = ang;
		const inside = ang < f.cone * (f.locked ? 1.5 : 1) && dist < 560 * (1 - 0.35 * (f.veil || 0)) && d.seen;
		if (!d.shot) {
			const was = f.lock; f.lock = clamp(f.lock + (inside ? dt / f.lockTime : -dt * (d.seen ? 0.8 : 1.6)), 0, 1);
			if (f.lock >= 1 && !f.locked) { f.locked = true; g.emit("locked"); } else if (f.locked && !inside) { f.locked = false; f.lock = 0.6; f.slips++; g.emit("lost"); }
			// Wait too long and it shakes you off.
			d.hold = f.locked ? d.hold + dt : 0; if (d.hold > 2.2 && d.kind !== "steady") { f.locked = false; f.lock = 0.1; d.hold = 0; d.juke = 0; f.slips++; g.emit("lost"); }
			if (Math.floor(was * 5) < Math.floor(f.lock * 5) && !f.locked) { g.emit("beep"); }
			if (d.t > 17 || f.s > AT.missile - 150) { f.fled++; d.alive = false; f.drone = null; f.wait = 1.4; f.lock = 0; f.locked = false; g.emit("fled", { x: d.x, y: d.y, z: d.z }); g.say("fled"); if (f.drones.length >= f.most || f.s > AT.missile - 150) { f.dronesDone = true; } }
		}
	}
	for (const m of f.shots) {
		m.t += dt; const t = m.target;
		if (t && t.alive) {
			const vx = t.x - m.x, vy = t.y - m.y, vz = t.z - m.z, dist = Math.hypot(vx, vy, vz), step = (f.v + 230) * dt;
			if (dist < step + 6) {
				t.alive = false; m.t = 9; f.killed++; f.score += 500; f.drone = null; f.wait = 1.6; f.lock = 0; f.locked = false;
				g.emit("boom", { x: t.x, y: t.y, z: t.z }); g.say("hit"); if (f.drones.length >= f.most) { f.dronesDone = true; }
			} else if (m.t > 0.25 && m.y < ground(m.x, m.z)) { m.t = 9; t.shot = false; f.lock = 0; f.locked = false; g.emit("puff", { x: m.x, y: m.y, z: m.z }); g.say("rock"); } else { m.dx = vx / dist; m.dy = vy / dist; m.dz = vz / dist; m.x += m.dx * step; m.y += m.dy * step; m.z += m.dz * step; }
		} else { const step = (f.v + 230) * dt; m.x += m.dx * step; m.y += m.dy * step; m.z += m.dz * step; if (m.y < ground(m.x, m.z)) { m.t = 9; g.emit("puff", { x: m.x, y: m.y, z: m.z }); } }
	}
	f.shots = f.shots.filter(m => m.t < 3);
}

function missile(g, f, dt, hit) {
	if (!f.missile && !f.missileDone && ((f.dronesDone && f.s > AT.drones + 900) || f.s > AT.missile)) {
		f.quiet += dt;
		if (f.quiet > 2) { f.missile = { d: 1050, back: 0, t: 0, x: 0, y: 0, z: 0 }; f.dronesDone = true; g.emit("missile"); g.say(g.jet.back ? "six" : "missile"); }
	}
	const m = f.missile; if (!m) { return; }
	m.t += dt; f.flare = Math.max(0, f.flare - dt);
	f.hard = Math.abs(f.bank) > 0.6 ? Math.min(2, f.hard + dt) : Math.max(0, f.hard - 1.2 * dt);
	const rate = (g.day.id === "missile" ? 195 : 150) * (f.hard > 0.3 ? 0.6 : 1);
	m.d -= rate * dt; if (m.back > 0) { m.back -= dt; m.d += rate * 2.4 * dt; }
	const n = nose(f), sw = Math.sin(m.t * 5) * m.d * 0.02;
	m.x = f.x - n.x * m.d + Math.cos(f.h) * sw; m.z = f.z - n.z * m.d + Math.sin(f.h) * sw; m.y = Math.max(ground(m.x, m.z) + 8, f.y - n.y * m.d + m.d * 0.04);
	if (hit.flare && f.flares > 0 && f.flare <= 0.6) { f.flares--; f.flare = 1.5; g.emit("flare"); if (m.d > 480) { m.early = 1.2; } }
	m.early = Math.max(0, (m.early || 0) - dt);
	if (f.flare > 0 && m.d < 480 && m.back <= 0) {
		if (f.hard > 0.35) { f.missileDone = true; f.missile = null; f.dodged = true; f.score += 700; g.emit("dodged", { x: m.x, y: m.y, z: m.z }); g.say("safe"); return; }
		if (f.flare < 0.75) { m.back = 1.1; f.flare = 0; f.flares = Math.max(f.flares, 1); g.emit("back"); g.say("back"); }
	}
	if (m.d < 12) { f.missile = null; f.missileDone = true; f.dodged = false; f.hits++; g.emit("struck"); crash(g, "missile"); }
}

// The weapons officer in the back seat calls what the pilot cannot see yet.
function backSeat(g, f, dt) {
	f.calls -= dt; const d = f.drone, m = f.missile;
	if (!f.seated && f.flew > 5) { f.seated = true; g.say("seat"); f.calls = 5; }
	if (m && !f.saidNear && m.d < 520) { f.saidNear = true; g.say("near"); f.calls = 3; }
	if (f.calls > 0 || !d || d.shot) { return; }
	const to = wrap(Math.atan2(d.x - f.x, -(d.z - f.z)) - f.h), key = f.locked ? "locked" : d.hide && !d.seen ? "hidden" : to < -0.22 ? "seeL" : to > 0.22 ? "seeR" : d.dist < 560 && f.lock > 0.15 ? "seeC" : "";
	if (key && key !== d.said) { d.said = key; g.say(key); f.calls = key === "locked" ? 1.5 : 2.6; }
}

export function stepFlight(g, dt, hit, input) {
	const f = g.fly, J = g.jet; f.t += dt; f.braking = !!input.slow;
	if (f.dead > 0) { f.dead -= dt; if (g.task) { flyOn(g, f, dt); } if (f.dead <= 0) { f.dead = 0; respawn(g); } return; }
	const W = g.place ? placeStep(g, f, dt) : null;      // weather of a far base; quick play has none
	const heavy = 1.14 - 0.3 * f.seconds / J.tank;
	const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0), climb = (input.up ? 1 : 0) - (input.down ? 1 : 0);
	// Faults and an empty tank take power away. They never take the jet away.
	const flying = f.air ? f.flew : 0;
	let power = 1;
	if (f.fault === "tool") { f.cough = Math.max(0, f.cough - dt); if (flying > 6 && f.cough === 0 && g.rng.chance(dt * 0.22)) { f.cough = 0.9; g.emit("cough"); } power = f.cough > 0 ? 0.72 : 0.93; }
	if (f.fault === "oil") { power = 1 - 0.16 * smooth(15, 50, flying); }
	if (f.fault === "panel") { power = 0.94; }
	if (f.fault && !f.lamp && (flying > 7 || (f.fault === "tyre" && f.v > 25))) { f.lamp = g.fault.lamp; g.emit("lamp"); }
	if (f.dry) { power = 0.68; } if (W) { power *= W.power; }

	if (!f.air && !f.landed) {
		// On the runway: full power, then pull up.
		f.thrust += ((input.fast || f.t > 4 ? 1 : 0.12) - f.thrust) * Math.min(1, 3 * dt);
		f.v += f.thrust * 19 * J.push * (1.25 - 0.4 * g.fuel) * (f.fault === "tyre" ? 0.8 : 1) * (W ? W.push : 1) * power * dt; f.z -= f.v * dt; f.x = clamp(f.x + turn * f.v * 0.08 * dt, -16, 16);
		f.pitch += ((climb > 0 && f.v > J.lift - 8 ? 0.13 : 0) - f.pitch) * Math.min(1, 4 * dt);
		if (f.v > J.lift && !f.ready) { f.ready = true; g.emit("ready"); }
		if ((f.v > J.lift && climb > 0) || f.z < -640) { f.air = true; f.pitch = 0.16; g.emit("lift"); g.say("up"); }
		return;
	}
	if (f.landed) {
		if (g.task) { goHome(g, f, dt); }
		f.roll += dt; f.v = Math.max(0, f.v - (input.slow || input.down ? 34 : 24) * (W ? W.brake : 1) * dt); f.pitch *= 1 - 3 * dt; f.bank = f.fault === "tyre" ? 0.05 * Math.sin(f.roll * 13) * Math.min(1, f.v / 30) : f.bank * (1 - 6 * dt); f.h *= 1 - 2 * dt; f.x += (clamp(f.x, -14, 14) - f.x) * 1.4 * dt; f.x += Math.sin(f.h) * f.v * dt; f.z -= f.v * dt; f.y = GEAR + Math.max(0, f.bounce * Math.sin(Math.min(Math.PI, f.roll * 3.4)));
		if (f.v < 1 && f.roll > 2.4) { g.finish(true); }
		return;
	}

	f.flew += dt; f.quiet = f.quiet > 0 && f.missile ? f.quiet - dt : f.quiet;
	const near = follow(f.x, f.z, f.s); f.s = near.s; f.lat = near.lat;
	const p = at(f.s), here = ground(f.x, f.z), alt = f.y - here;
	if (!f.home && f.s > AT.land) { f.home = true; if (f.drone) { f.drone = null; } g.emit("home"); g.say("home"); }
	f.wheels += ((f.home || f.flew < 2.5 ? 1 : 0) - f.wheels) * Math.min(1, 2 * dt);

	// A tired pilot yawns once or twice, never near the ground on purpose.
	f.nap = Math.max(0, f.nap - dt); if (f.flew > f.napAt && !f.missile) { f.nap = 1.1; f.napAt += 38; g.emit("yawn"); }

	// Speed.
	const boost = input.fast && !f.dry && !f.home, burn = f.v / J.cruise * (boost ? 1.35 : 1);
	f.seconds -= burn * dt; if (f.seconds <= 0) { f.seconds = 0; if (!f.dry) { f.dry = true; g.emit("dry"); g.say("dry"); } }
	let want = boost ? J.fast : input.slow ? J.slow : J.cruise;
	if (f.home) { const k = smooth(L - 1500, L - 450, f.s); want = Math.min(want, ((input.slow ? 86 : 104) + (J.land || 0)) * k + (input.slow ? 100 : J.cruise) * (1 - k)); }
	if (f.lead && !input.fast && !input.slow) { want = taskHelp.speed(f, want); }
	want = want * power - Math.sin(f.pitch) * 40;
	f.v += clamp(want - f.v, -(input.slow ? 46 : 26) * dt, (boost ? 34 : 24) * dt); f.thrust += ((boost ? 1 : 0.55 * power) - f.thrust) * Math.min(1, 4 * dt);
	if (f.v > (J.nozzle ? 205 : 178) && !f.mach) { f.mach = true; g.emit("mach"); } else if (f.v < 150) { f.mach = false; }

	// Turning. Help towards the middle of the valley gets stronger near the walls.
	const agile = f.turn * heavy, bankWant = turn * 1.12 * Math.min(1.1, agile);
	const ahead = beside(f.s + f.v * 2, f.lat * 0.55), aim = wrap(Math.atan2(ahead.x - f.x, -(ahead.z - f.z)) - f.h), wall = smooth(0.55, 1.15, Math.abs(f.lat) / p.w);
	const runway = f.home && f.s > L - 1500, into = turn !== 0 && Math.sign(turn) !== Math.sign(aim) && wall > 0.2;
	let help = turn === 0 ? clamp(aim * (runway ? 1.5 : 0.85 + wall), -0.42, 0.42) : into ? clamp(aim * wall, -0.3, 0.3) : 0;
	const d = f.drone;
	if (d && !d.shot && !d.hide && d.dist < 620) { const to = wrap(Math.atan2(d.x - f.x, -(d.z - f.z)) - f.h); if (Math.abs(to) < f.cone * 2.4) { help += clamp(to * 1.1, -0.16, 0.16); } }
	if (f.lead && turn === 0) { help = taskHelp.turn(f, help); }
	if (f.nap > 0) { help *= 0.3; }
	f.white = Math.max(0, f.white - dt);
	const gust = (f.wind + (W ? W.wind : 0) + (f.rough && f.flew < 9 ? 1.3 : 0)) * (Math.sin(f.t * 0.9) + Math.sin(f.t * 2.3 + 1)) * (f.home ? 0.5 : 1), shake = f.fault === "panel" ? 0.05 : 0;
	const ease = 1 - Math.exp(-dt * (turn ? 4.4 : 3.4) * f.lag);
	f.bank += (bankWant + help * 1.3 + gust * 0.05 - f.bank) * ease;
	const quickSlow = Math.sqrt(135 / Math.max(70, f.v));
	f.h = wrap(f.h + (Math.sin(clamp(f.bank, -1.35, 1.35)) * 0.6 * agile * quickSlow * (turn && !into ? 1 + 0.5 * wall : 1) + help * 0.42 + shake * 0.35) * dt);

	// Su-30MKI only: the moving nozzles swing the nose round for a moment. It costs a lot of speed.
	if (J.nozzle) { f.vectorCool = Math.max(0, f.vectorCool - dt); if (hit.nozzle && turn && f.vectorCool === 0 && f.v > 105 && !f.home) { f.vector = 0.75; f.vectorDir = turn; f.vectorCool = 5; f.vectors++; g.emit("nozzle"); if (f.vectors < 3) { g.say("nozzle"); } } if (f.vector > 0) { f.vector -= dt; f.h = wrap(f.h + f.vectorDir * 1.05 * dt); f.v = Math.max(82, f.v - 72 * dt); f.bank += (f.vectorDir * 1.25 - f.bank) * Math.min(1, 6 * dt); } backSeat(g, f, dt); }

	// Up and down. Nose lifts by itself when the ground comes near.
	const look = Math.max(ground(f.x + Math.sin(f.h) * f.v * 0.7, f.z - Math.cos(f.h) * f.v * 0.7), ground(f.x + Math.sin(f.h) * f.v * 1.5, f.z - Math.cos(f.h) * f.v * 1.5) - 14, here), room = f.y - look;
	let pitchWant = climb * (climb > 0 ? 0.42 : 0.34);
	if (f.home) {
		const path = f.s < L + 40 ? gatePath(f.s) : GEAR - 3, slope = clamp((path - f.y) / Math.max(60, f.v * 1.6), -0.16, 0.14) - 0.055;
		if (climb === 0) { pitchWant = f.s < L - 1000 && room < 12 ? 0.05 : slope; } else { pitchWant = climb * 0.2; }
		if (f.s > L - 120 && climb >= 0) { pitchWant = Math.max(pitchWant, alt < 14 ? -0.078 : -0.1); if (climb > 0) { pitchWant = alt < 10 ? -0.012 : 0.05; } }
	} else {
		const floor = climb < 0 ? 13 : 24;
		if (room < floor) { pitchWant = Math.max(pitchWant, clamp((floor - room) / 32, 0, 0.42)); }
		if (climb === 0 && alt > 120) { pitchWant = Math.max(-0.12, -(alt - 120) / 900); }
		const roof = p.floor + 330 - f.y; if (roof < 60) { pitchWant = Math.min(pitchWant, roof / 200); }
		if (d && !d.shot && !d.hide && climb === 0 && d.dist < 620) { pitchWant += clamp((d.y - f.y) / d.dist - f.pitch, -0.12, 0.12) * 0.9; }
	}
	if (f.lead && climb === 0 && !f.home) { pitchWant = taskHelp.pitch(f, pitchWant, room); }
	f.pitch += (pitchWant - f.pitch) * (1 - Math.exp(-dt * 3.6 * f.lag));

	// Warning for the screen and the radio: rock in the way about two seconds ahead.
	f.look = (f.look || 0) - dt; if (f.look <= 0) { f.look = 0.1; let hit2 = false; if (!f.home) { for (const u of [ 0.9, 1.5, 2.1 ]) { const w = Math.sin(clamp(f.bank, -1.35, 1.35)) * 0.6 * f.turn * u / 2; if (ground(f.x + Math.sin(f.h + w) * f.v * u, f.z - Math.cos(f.h + w) * f.v * u) > f.y + Math.sin(f.pitch) * f.v * u + 2) { hit2 = true; } } } f.rockT = hit2 ? (f.rockT || 0) + 0.1 : 0; const on = f.rockT > 0.15; if (on && !f.rock) { g.emit("rock"); } f.rock = on; }
	const n = nose(f);
	f.x += (n.x * f.v + Math.cos(f.h) * gust * 3.2) * dt; f.z += (n.z * f.v + Math.sin(f.h) * gust * 3.2) * dt; f.y += (n.y * f.v + gust * Math.sin(f.t * 1.7) * 1.2) * dt;

	// Points for flying low.
	const h = f.y - ground(f.x, f.z); f.alt = h;
	f.low = f.home || f.flew < 4 ? 0 : h < 26 ? 3 : h < 52 ? 2 : h < 95 ? 1 : 0;
	f.score += f.low * f.low * f.v / 18 * dt; if (f.low >= 2) { f.lowTime += dt; }
	if (f.low === 3) { f.streak = (f.streak || 0) + dt; f.best = Math.max(f.best, f.streak); } else if (f.low < 2) { f.streak = 0; }
	if (!f.told && f.s > 1500) { f.told = true; g.say("low"); }
	for (const [ i, s ] of [ AT.bridge1, AT.bridge2 ].entries()) { if (!(f.bridges & 1 << i) && f.s > s && f.s < s + 60) { f.bridges |= 1 << i; if (f.y < p.floor + BRIDGE - 2) { f.under = (f.under || 0) + 1; f.score += 400; g.emit("bridge"); g.say("bridge"); } } }

	// Shooting.
	f.cool = Math.max(0, f.cool - dt);
	if (hit.fire && f.cool === 0 && f.rockets > 0 && !f.home && (f.drone || f.s > 1500)) {
		const on = f.locked && f.drone && !f.drone.shot, side = f.shots.length % 2 ? 1 : -1; f.cool = on ? 0.6 : 1.1; f.rockets--;
		f.shots.push({ x: f.x + Math.cos(f.h) * side * 3.4, y: f.y - 1, z: f.z + Math.sin(f.h) * side * 3.4, dx: n.x, dy: n.y, dz: n.z, t: 0, target: on ? f.drone : null });
		if (on) { f.drone.shot = true; } else { f.wasted++; } g.emit("fire", { on: !!on });
	}
	drones(g, f, dt); missile(g, f, dt, hit); if (f.dead > 0) { return; }

	// Landing gates and the runway.
	if (f.home) {
		GATES.forEach((q, i) => { if (!f.gates[i] && f.s > q.s) { const ok = Math.hypot(f.lat, f.y - q.y) < 30; f.gates[i] = ok ? 1 : -1; if (ok) { f.score += 100; } g.emit("gate", { ok, i }); } });
		// Grass beside the runway also counts, but it is bumpy.
		const over = Math.abs(f.x) < 95 && f.z < RUNWAY.z0 + 190 && f.z > RUNWAY.z1 && f.s > L - 500, grass = Math.abs(f.x) > RUNWAY.half + 2 || f.z > RUNWAY.z0;
		if (over && f.y <= ground(f.x, f.z) + GEAR) {
			const vy = -n.y * f.v, q = grass ? 0 : vy < 5.2 ? 2 : vy < 10.5 ? 1 : 0;
			f.landed = { vy, q, grass, off: Math.abs(f.x), left: f.seconds }; f.bounce = q === 2 ? 0 : q === 1 ? 0.5 : 2; f.y = GEAR; f.score += 200 + q * 200; f.locked = false;
			g.emit("touch", { q, vy }); g.say(grass ? "grass" : q === 2 ? "butter" : q ? "okland" : "bump"); return;
		}
		if (f.s > L + 720) { f.rounds++; f.s = f.s - L; g.say("around"); g.emit("around"); const s = L - 1950, a = at(s); f.x = a.x; f.z = a.z; f.y = gatePath(s) + 6; f.h = a.h; f.bank = 0; f.pitch = 0; f.v = 110; f.s = s; f.gates = GATES.map(() => 0); return; }
	}
	if (f.y < ground(f.x, f.z) + 1.4) { crash(g, "ground"); return; }
	if (g.task) { afterStep(g, f, dt); }
}
