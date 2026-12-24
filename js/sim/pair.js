// Two jets in the air together. The other pilot flies his own small, smooth flight towards the place he wants,
// and keeps a safe distance from you, from your camera, from the ground and from the bridges.
import { clamp } from "./rng.js";
import { AT, L, at, beside, follow, ground, wrap } from "./world.js";

const half = J => Math.max(J.size[0], J.size[1]) / 2, DECK = 58 + 8;
export const MARGIN = 10;
// Two balls around the two jets, with room in between: they never touch, however the jets are banked.
export const safe = (A, B) => half(A) + half(B) + MARGIN;

// A jet as a few thick lines: body, fin, both wings. pose: { x, y, z, h, pitch, bank }.
export function lines(J, { x, y, z, h = 0, pitch = 0, bank = 0 }) {
	const [ l, w, t ] = J.size, ch = Math.cos(h), sh = Math.sin(h), cp = Math.cos(pitch), sp = Math.sin(pitch), cb = Math.cos(bank), sb = Math.sin(bank);
	const P = (a, b, c) => { const r = a * cb + b * sb, u = -a * sb + b * cb, f = -c * cp - u * sp, v = -c * sp + u * cp; return [ x + r * ch + f * sh, y + v, z + r * sh - f * ch ]; };
	const k = t / 4.4, out = [ [ P(0, -0.1 * k, -l / 2), P(0, 0, l * 0.48), 1.1 * k ] ]; for (const q of J.fins ? [ -J.fins, J.fins ] : [ 0 ]) { out.push([ P(q, 0.2 * k, l * 0.34), P(q, 2.6 * k, l * 0.4), 0.8 * k ]); }
	for (const s of [ -1, 1 ]) { out.push([ P(0, 0, -l * 0.1), P(s * w / 2, 0, l * 0.3), 0.6 * k ], [ P(s * w / 2, 0, l * 0.3), P(0, 0, l * 0.38), 0.8 * k ], [ P(s * w * 0.49, 0, l * 0.14), P(s * w * 0.49, 0, l * 0.3), 0.55 * k ], [ P(s * w * 0.22, 0, l * 0.1), P(s * w * 0.22, 0, l * 0.36), 1.2 * k ]); } return out;
}
// Shortest way between two lines in space.
function apart([ p1, q1 ], [ p2, q2 ]) {
	const s = (a, b) => [ a[0] - b[0], a[1] - b[1], a[2] - b[2] ], o = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], d1 = s(q1, p1), d2 = s(q2, p2), r = s(p1, p2), a = o(d1, d1), e = o(d2, d2), f = o(d2, r), c = o(d1, r), b = o(d1, d2), n = a * e - b * b;
	let u = n > 1e-9 ? clamp((b * f - c * e) / n, 0, 1) : 0, v = (b * u + f) / e; if (v < 0) { v = 0; u = clamp(-c / a, 0, 1); } else if (v > 1) { v = 1; u = clamp((b - c) / a, 0, 1); } return Math.hypot(r[0] + d1[0] * u - d2[0] * v, r[1] + d1[1] * u - d2[1] * v, r[2] + d1[2] * u - d2[2] * v);
}
// Metres of free air between two jets.
export function gap(A, a, B, b) { const u = lines(A, a), v = lines(B, b); let best = 1e9; for (const p of u) { for (const q of v) { best = Math.min(best, apart(p, q) - p[2] - q[2]); } } return best; }
export const free = (g, o) => gap(g.jet, g.fly, o.jet, { x: o.x, y: o.y, z: o.z, h: o.yaw ?? o.h, pitch: o.pitch || 0, bank: o.bank });
// Where the camera is, a little behind and above you.
export const eye = (g, f = g.fly) => { const l = g.jet.size[0], d = l > 18 ? 34 : l > 15 ? 27 : 25; return [ f.x - Math.sin(f.h) * d, f.y + 7, f.z + Math.cos(f.h) * d ]; };

const bridge = s => { for (const b of [ AT.bridge1, AT.bridge2 ]) { if (Math.abs(((s - b) % L + L * 1.5) % L - L / 2) < 45) { return at(b).floor + DECK; } } return -1e9; };
// The lowest height that is still fine at a place: under the whole wing, and over a bridge.
function low(o, x, z, s) { const w = o.jet.size[1] / 2 + 3, c = Math.cos(o.yaw || 0) * w, d = Math.sin(o.yaw || 0) * w; return Math.max(ground(x, z), ground(x + c, z + d), ground(x - c, z - d), bridge(s)) + 7; }

// goal: where he wants to be: s along the valley, lat beside the middle, y the height, v his speed there, rush: how much faster he may go to get there.
// fresh: you were put somewhere else, so he starts again too.
export function escort(g, f, o, goal, dt, fresh) {
	const R = safe(g.jet, o.jet), soft = R + 13, small = half(o.jet) + 6, cam = eye(g, f), pv = o.me && !fresh ? [ (f.x - o.me[0]) / dt, (f.y - o.me[1]) / dt, (f.z - o.me[2]) / dt ] : [ Math.sin(f.h) * f.v, 0, -Math.cos(f.h) * f.v ]; o.me = [ f.x, f.y, f.z ];
	// The nearest point on the line from you to the camera, and the way out from there.
	const near = (x, y, z) => {
		const e = [ cam[0] - f.x, cam[1] - f.y, cam[2] - f.z ], u = clamp(((x - f.x) * e[0] + (y - f.y) * e[1] + (z - f.z) * e[2]) / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2), 0, 1), q = [ f.x + e[0] * u, f.y + e[1] * u, f.z + e[2] * u ], d = Math.hypot(x - q[0], y - q[1], z - q[2]), r = R + (small - R) * u;
		return { q, d, r, a: d > 0.5 ? [ (x - q[0]) / d, (y - q[1]) / d, (z - q[2]) / d ] : [ Math.cos(f.h), 0, Math.sin(f.h) ] };
	};
	const first = o.vx === undefined || fresh; if (first) { const b = beside(goal.s, goal.lat); o.x = b.x; o.y = goal.y; o.z = b.z; o.real = goal.s; o.yaw = at(goal.s).h; o.bank = 0; o.pitch = 0; o.vx = Math.sin(o.yaw) * f.v; o.vy = 0; o.vz = -Math.cos(o.yaw) * f.v; }
	const v = [ o.vx, o.vy, o.vz ], cut = (a, m) => { const l = Math.hypot(...a); return l > m ? a.map(k => k * m / l) : a; };
	// Along the valley at the speed of the goal, plus a little to close the distance. The look ahead takes the bends in time.
	const r = follow(o.x, o.z, o.real), go = goal.v + clamp((goal.s - r.s) * 0.7, -50, goal.rush || 55), c = at(r.s + go * 0.3), side = clamp((goal.lat - r.lat) * 1.3, -48, 48); o.real = r.s;
	let want = [ c.dx * go - c.dz * side, clamp((goal.y - o.y) * 1.5, -40, 40), c.dz * go + c.dx * side ], alarm = 0;
	// Too near now, or in less than a second: turn away early and gently.
	for (const t of [ 0.8, 0.4, 0 ]) { const n = near(o.x + (v[0] - pv[0]) * t, o.y + (v[1] - pv[1]) * t, o.z + (v[2] - pv[2]) * t), k = clamp((n.r + soft - R - n.d) / (soft - R), 0, 1.5); if (k > 0) { alarm = Math.max(alarm, k); const e = n.a.reduce((q, a, i) => q + a * (want[i] - pv[i]), 0), add = Math.max(0, 34 * k - e) * Math.min(1, k * 1.4); want = want.map((w, i) => w + n.a[i] * add); } }
	// Rock or a bridge ahead: climb in time.
	for (const t of [ 0.5, 1.1, 1.8, 2.6 ]) { const y = low(o, o.x + v[0] * t, o.z + v[2] * t, r.s + go * t); want[1] = Math.max(want[1], (y + 5 - o.y) / t); }
	const dv = cut(want.map((w, i) => w - v[i]), (80 + 60 * alarm) * dt); v.forEach((k, i) => { v[i] = k + dv[i]; }); o.x += v[0] * dt; o.y += v[1] * dt; o.z += v[2] * dt;
	// The last word: never nearer than the safe distance. He is pushed along exactly as fast as you come.
	const floor = low(o, o.x, o.z, 0), n = near(o.x, o.y, o.z); if (n.d < n.r) { o.x = n.q[0] + n.a[0] * n.r; o.y = n.q[1] + n.a[1] * n.r; o.z = n.q[2] + n.a[2] * n.r; const e = n.a.reduce((q, a, i) => q + a * (v[i] - pv[i]), 0); if (e < 0) { n.a.forEach((a, i) => { v[i] -= a * e; }); } }
	if (o.y < floor) { o.y = floor; v[1] = Math.max(0, v[1]); } for (let i = 0; i < 12; i++) { const m = near(o.x, o.y, o.z); if (m.d >= m.r - 0.01) { break; } o.y += m.r - m.d + 0.05; }
	[ o.vx, o.vy, o.vz ] = v; const yaw = Math.atan2(v[0], -v[2]), turn = first ? 0 : wrap(yaw - o.yaw) / dt; o.yaw = first ? yaw : wrap(o.yaw + wrap(yaw - o.yaw) * Math.min(1, 9 * dt)); o.bank += (clamp(turn * 2.2, -1.1, 1.1) - o.bank) * Math.min(1, 3.2 * dt); o.pitch += (clamp(Math.atan2(v[1], Math.hypot(v[0], v[2])), -0.35, 0.45) - o.pitch) * Math.min(1, 5 * dt);
	// How it feels for you: "tight" is too near to count as a good place.
	o.far = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z); o.tight = o.far < R + 8; o.quiet = Math.max(0, (o.quiet || 0) - dt);
	if (o.tight && o.quiet === 0 && !f.landed) { o.quiet = 4; const side = (o.x - f.x) * Math.cos(f.h) + (o.z - f.z) * Math.sin(f.h); g.emit("close"); g.sayText(o.who, `Too close! Move ${side > 0 ? "left" : "right"}!`); }
}
