// How every jet flies: speed, turning, climbing. The valley and all missions use the same formulas, so the feel is the same everywhere.
// tests/flightlock.mjs guards the numbers.
import { clamp } from "./rng.js";

export const nose = f => ({ x: Math.sin(f.h) * Math.cos(f.pitch), y: Math.sin(f.pitch), z: -Math.cos(f.h) * Math.cos(f.pitch) });
const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };

export function speedUp(f, want, { boost, slow, power }, dt) { f.v += clamp(want - f.v, -(slow ? 46 : 26) * dt, (boost ? 34 : 24) * dt); f.thrust += ((boost ? 1 : 0.55 * power) - f.thrust) * Math.min(1, 4 * dt); }
// turn: the keys. help: a small push from the game. wall: how near the rock is, into: you steer into it.
export function swing(f, { turn, help, agile, gust = 0, shake = 0, wall = 0, into = false }, dt) {
	const bankWant = turn * 1.12 * Math.min(1.1, agile), ease = 1 - Math.exp(-dt * (turn ? 4.4 : 3.4) * f.lag);
	f.bank += (bankWant + help * 1.3 + gust * 0.05 - f.bank) * ease;
	const quickSlow = Math.sqrt(135 / Math.max(70, f.v));
	f.h = wrap(f.h + (Math.sin(clamp(f.bank, -1.35, 1.35)) * 0.6 * agile * quickSlow * (turn && !into ? 1 + 0.5 * wall : 1) + help * 0.42 + shake * 0.35) * dt);
}
export const tilt = (f, want, dt) => { f.pitch += (want - f.pitch) * (1 - Math.exp(-dt * 3.6 * f.lag)); };
export function vector(f, J, hit, turn, dt, emit) {
	if (!J.nozzle) { return false; } f.vectorCool = Math.max(0, f.vectorCool - dt); let first = false; if (hit.nozzle && turn && f.vectorCool === 0 && f.v > 105 && !f.home) { f.vector = 0.75; f.vectorDir = turn; f.vectorCool = 5; f.vectors++; emit("nozzle"); first = true; }
	if (f.vector > 0) { f.vector -= dt; f.h = wrap(f.h + f.vectorDir * 1.05 * dt); f.v = Math.max(82, f.v - 72 * dt); f.bank += (f.vectorDir * 1.25 - f.bank) * Math.min(1, 6 * dt); } return first;
}

// Flying in the open: no valley that leads you. land.ground(x, z) is the height below, land.roof the highest you may go, land.edge how far from the middle.
// o.help: the small push for the turn when no key is held. o.pitch: where the nose goes by itself. o.path(metres ahead): the ground there, for a canyon.
export function flyOpen(f, J, land, input, hit, dt, emit, o = {}) {
	const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0), climb = (input.up ? 1 : 0) - (input.down ? 1 : 0), boost = !!input.fast, slow = !!input.slow; f.t += dt; f.flew += dt; f.braking = slow;
	speedUp(f, (boost ? J.fast : slow ? J.slow : o.cruise || J.cruise) - Math.sin(f.pitch) * 40, { boost, slow, power: 1 }, dt);
	if (f.v > (J.nozzle ? 205 : 178) && !f.mach) { f.mach = true; emit("mach"); } else if (f.v < 150) { f.mach = false; }
	// At the edge of the place the jet turns back to the middle by itself.
	const far = Math.hypot(f.x, f.z), out = clamp((far - land.edge) / 500, 0, 1), home = wrap(Math.atan2(-f.x, f.z) - f.h); f.out = out; let help = turn === 0 ? o.help || 0 : (o.help || 0) * (o.grip || 0);
	if (out > 0) { help += clamp(home * 1.4, -0.7, 0.7) * out; }
	swing(f, { turn, help, agile: f.turn * 0.96, gust: o.gust || 0, wall: o.wall || 0, into: !!o.into }, dt); if (!o.knife && vector(f, J, hit, turn, dt, emit) && f.vectors < 2) { emit("tip"); }
	const here = land.ground(f.x, f.z), ahead = k => o.path ? o.path(f.v * k) : land.ground(f.x + Math.sin(f.h) * f.v * k, f.z - Math.cos(f.h) * f.v * k), look = Math.max(ahead(0.7), ahead(1.5) - 14, o.path ? here - 40 : here), room = f.y - look, low = climb < 0 ? o.low || 13 : (o.low || 13) + 11;
	let want = climb * (climb > 0 ? 0.42 : 0.34); if (climb === 0 && o.pitch !== undefined) { want = o.pitch; } if (room < low) { want = Math.max(want, clamp((low - room) / 32, 0, 0.42)); } const roof = land.roof - f.y; if (roof < 60) { want = Math.min(want, roof / 200); }
	tilt(f, want, dt); const n = nose(f), g = (o.gust || 0) * 3.2; f.x += (n.x * f.v + Math.cos(f.h) * g) * dt; f.z += (n.z * f.v + Math.sin(f.h) * g) * dt; f.y += n.y * f.v * dt;
	f.alt = f.y - land.ground(f.x, f.z);
	f.look = (f.look || 0) - dt; if (f.look <= 0) { f.look = 0.1; let rock = false; if (!o.path) { for (const u of [ 0.9, 1.5, 2.1 ]) { const w = Math.sin(clamp(f.bank, -1.35, 1.35)) * 0.6 * f.turn * u / 2; if (land.ground(f.x + Math.sin(f.h + w) * f.v * u, f.z - Math.cos(f.h + w) * f.v * u) > f.y + Math.sin(f.pitch) * f.v * u + 2) { rock = true; } } } f.rockT = rock ? (f.rockT || 0) + 0.1 : 0; const on = f.rockT > 0.15; if (on && !f.rock) { emit("rock"); } f.rock = on; }
	return { turn, climb };
}
