// Poses as plain numbers, in fractions of body height: hands [right, up, forward is minus].
const s = Math.sin, c = Math.cos, mix = (a, b, u) => a + (b - a) * u, cl = u => Math.max(0, Math.min(1, u));
const F = { footR: [ 0.065, 0, 0 ], footL: [ -0.065, 0, 0 ] };
export const mixPose = (p, q, u) => {
	const o = {}; u = cl(u);
	for (const k of new Set([ ...Object.keys(p), ...Object.keys(q) ])) { const a = p[k], b = q[k]; if (k === "thumb" || k[0] === "f" && k.length === 2) { if (b !== undefined) { o[k] = b; } continue; } if (a === undefined || b === undefined) { const v = a ?? b; o[k] = Array.isArray(v) ? v : typeof v === "number" ? v * (a === undefined ? u : 1 - u) : v; } else if (Array.isArray(a)) { o[k] = [ 0, 1, 2, 3 ].map(i => mix(a[i] || 0, b[i] || 0, u)); } else { o[k] = mix(a, b, u); } }
	return o;
};
export const POSES = {
	stand: t => ({ hip: [ 0.008 * s(t * 0.9), 0.478, 0 ], lean: 0.02 + 0.012 * s(t * 1.7), look: 0.12 * s(t * 0.5), handR: [ 0.15, 0.44, -0.02 ], handL: [ -0.15, 0.44, -0.02 ], ...F }),
	proud: t => ({ fR: "fist", hip: [ 0, 0.48, 0 ], lean: -0.05 + 0.012 * s(t * 1.7), nod: -0.05, handR: [ 0.17, 0.52, 0.02 ], handL: [ -0.17, 0.52, 0.02 ], elbow: [ 1, 0, 0.3 ], ...F }),
	sleepy: t => { const y = cl(s(t * 0.9) * 3 - 1.6); return { hip: [ 0.012 * s(t * 0.7), 0.465, 0 ], lean: 0.14 - 0.24 * y, nod: 0.28 - 0.55 * y, tilt: 0.12 * s(t * 0.7), side: 0.05 * s(t * 0.7), handR: [ mix(0.15, 0.03, y), mix(0.43, 0.87, y), mix(-0.03, -0.17, y) ], handL: [ -0.14, 0.43, -0.03 ], ...F }; },
	salute: () => ({ fR: "flat", thumb: [ -0.2, -0.75, -0.5 ], hip: [ 0, 0.482, 0 ], lean: -0.03, handR: [ 0.085, 0.965, -0.1 ], elbow: [ 1, -0.2, 0.1 ], handL: [ -0.14, 0.44, 0 ], ...F }),
	board: t => ({ hip: [ 0, 0.475, 0 ], lean: 0.05, nod: 0.1 + 0.08 * s(t * 1.3), look: 0.25 * s(t * 0.6), handR: [ 0.06, 0.62 + 0.012 * s(t * 5), -0.2 ], handL: [ -0.1, 0.58, -0.2 ], ...F }),
	run: p => { const k = o => { const u = s(p + o), v = c(p + o); return [ 0.05, Math.max(0, v) * 0.13, -u * 0.22, v > 0 ? -0.5 : 0 ]; }, a = k(0), b = k(Math.PI); return { hip: [ 0, 0.455 + 0.018 * c(p * 2), 0 ], lean: 0.2, twist: 0.16 * s(p), handR: [ 0.14, 0.58 + 0.05 * s(p), 0.16 * s(p) - 0.06 ], handL: [ -0.14, 0.58 - 0.05 * s(p), -0.16 * s(p) - 0.06 ], footR: a, footL: [ -0.05, b[1], b[2], b[3] ] }; },
	walk: p => { const k = o => { const u = s(p + o), v = c(p + o); return [ 0.05, Math.max(0, v) * 0.06, -u * 0.14, v > 0 ? -0.25 : 0 ]; }, a = k(0), b = k(Math.PI); return { hip: [ 0, 0.47 + 0.008 * c(p * 2), 0 ], lean: 0.05, twist: 0.08 * s(p), handR: [ 0.14, 0.45, 0.1 * s(p) - 0.02 ], handL: [ -0.14, 0.45, -0.1 * s(p) - 0.02 ], footR: a, footL: [ -0.05, b[1], b[2], b[3] ] }; },
	pump: t => ({ fR: "fist", fL: "fist", hip: [ 0, 0.45, 0 ], lean: 0.2 + 0.02 * s(t * 9), handR: [ 0.05, 0.62 + 0.006 * s(t * 23), -0.27 ], handL: [ -0.06, 0.58 + 0.006 * s(t * 23), -0.22 ], footR: [ 0.07, 0, 0.1 ], footL: [ -0.07, 0, -0.1 ] }),
	peer: t => ({ hip: [ 0, 0.44, 0.05 ], lean: 0.42, nod: -0.2 + 0.06 * s(t * 2), look: 0.25 * s(t * 1.4), tilt: 0.12 * s(t * 0.9), handR: [ 0.1, 0.4, -0.16 ], handL: [ -0.1, 0.4, -0.16 ], ...F }),
	fix: t => ({ fR: "fist", hip: [ 0, 0.45, 0 ], lean: 0.3, handR: [ 0.07 + 0.03 * s(t * 16), 0.68 + 0.03 * c(t * 16), -0.26 ], handL: [ -0.08, 0.62, -0.22 ], ...F }),
	sit: t => ({ hip: [ 0, 0.42, 0.05 ], lean: 0.06, look: 0.2 * s(t), handR: [ 0.09, 0.62, -0.24 ], handL: [ -0.09, 0.62, -0.24 ], footR: [ 0.09, 0.1, -0.26 ], footL: [ -0.09, 0.1, -0.26 ] }),
	chair: t => ({ hip: [ 0, 0.285, 0.05 ], lean: 0.04 + 0.012 * s(t * 1.7), look: 0.12 * s(t * 0.6), handR: [ 0.075, 0.335, -0.19 ], handL: [ -0.075, 0.335, -0.19 ], elbow: [ 1, -0.3, 0.6 ], footR: [ 0.075, 0, -0.24 ], footL: [ -0.075, 0, -0.24 ] }),
	phone: t => ({ fR: "fist", thumb: [ 0, 1, 0 ], hip: [ 0.01 * s(t * 0.8), 0.478, 0 ], lean: 0.02, tilt: -0.1, nod: 0.04 + 0.05 * s(t * 1.1), look: 0.15 * s(t * 0.5), handR: [ 0.085, 0.885, -0.045 ], elbow: [ 1, -0.8, -0.2 ], handL: [ -0.15, 0.44, -0.02 ], ...F }),
	talk: t => { const a = s(t * 2.3), b = s(t * 3.1 + 1); return { fR: "flat", hip: [ 0.012 * s(t * 1.1), 0.478, 0 ], lean: 0.03 + 0.02 * a, nod: 0.05 * b, tilt: 0.05 * a, handR: [ 0.13 + 0.03 * b, 0.62 + 0.03 * a, -0.17 - 0.02 * b ], handL: [ -0.14, 0.46, -0.04 ], ...F }; },
	dance: t => { const a = s(t * 5), b = Math.abs(s(t * 2.5)); return { hip: [ 0.03 * a, 0.465 + 0.01 * b, 0 ], side: -0.12 * a, tilt: 0.1 * a, twist: 0.25 * s(t * 2.5), handR: [ 0.18, 0.95 + 0.06 * a, -0.12 ], handL: [ -0.2, 0.62 - 0.06 * a, -0.14 ], elbow: [ 1, -0.2, 0 ], footR: [ 0.08, 0.03 * Math.max(0, a), 0 ], footL: [ -0.08, 0.03 * Math.max(0, -a), 0 ] }; },
	paddle: (t, stop) => ({ hip: [ 0, 0.476, 0 ], lean: 0.02, handR: stop ? [ 0.17, 0.72 + 0.01 * s(t * 6), -0.2 ] : [ 0.17, 0.56, -0.14 ], handL: stop ? [ -0.2, 0.9, -0.2 ] : [ -0.24 + 0.08 * s(t * 5), 0.72, -0.16 ], ...F }),
	shrug: t => ({ hip: [ 0, 0.475, 0 ], lean: -0.04, tilt: 0.2, handR: [ 0.25, 0.66 + 0.02 * s(t * 8), -0.1 ], handL: [ -0.25, 0.66 + 0.02 * s(t * 8), -0.1 ], ...F }),
	cheer: t => ({ fR: "fist", fL: "fist", hip: [ 0, 0.47, 0 ], jump: 0.05 * Math.abs(s(t * 6)), lean: -0.05, handR: [ 0.2, 1.08 + 0.04 * s(t * 12), -0.04 ], handL: [ -0.2, 1.08 - 0.04 * s(t * 12), -0.04 ], ...F }),
	// Marshaller. Big shapes, with a little dance in the hips.
	ready: t => ({ hip: [ 0.022 * s(t * 4), 0.472, 0 ], side: 0.05 * s(t * 4), handR: [ 0.23, 0.6, -0.15 ], handL: [ -0.23, 0.6, -0.15 ], elbow: [ 1, -0.4, 0.4 ], ...F }),
	up: t => { const b = s(t * 9); return { hip: [ 0.02 * s(t * 4.5), 0.472, 0 ], handR: [ 0.17, 0.86 + 0.13 * b, -0.17 + 0.08 * b ], handL: [ -0.17, 0.86 + 0.13 * b, -0.17 + 0.08 * b ], elbow: [ 1, -0.4, 0 ], ...F }; },
	right: t => ({ hip: [ 0.04, 0.462, 0 ], side: -0.12, look: -0.3, handR: [ 0.42, 0.8, -0.04 ], handL: [ -0.12, 0.92 + 0.12 * s(t * 9), -0.17 ], footR: [ 0.12, 0, 0 ], footL: [ -0.07, 0, 0 ] }),
	left: t => ({ hip: [ -0.04, 0.462, 0 ], side: 0.12, look: 0.3, handL: [ -0.42, 0.8, -0.04 ], handR: [ 0.12, 0.92 + 0.12 * s(t * 9), -0.17 ], footR: [ 0.07, 0, 0 ], footL: [ -0.12, 0, 0 ] }),
	down: t => { const b = s(t * 7); return { hip: [ 0, 0.468, 0 ], lean: 0.06, handR: [ 0.3, 0.55 + 0.08 * b, -0.08 ], handL: [ -0.3, 0.55 + 0.08 * b, -0.08 ], ...F }; },
	send: t => ({ hip: [ 0.03, 0.42, 0 ], lean: 0.12, side: -0.12, look: -0.5, handR: [ 0.4, 0.72, -0.14 ], handL: [ -0.18, 0.55, 0.05 ], footR: [ 0.16, 0, -0.04 ], footL: [ -0.12, 0, 0.05 ] })
};
