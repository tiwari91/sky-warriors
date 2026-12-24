// Hawk Mk 132: a small, friendly two-seat trainer. The teacher sits behind and higher.
// The shape follows the published size: 12.4 m long with the probe, 9.9 m wide, 4.0 m high. The mesh, the paint and the marks are our own.
import { Builder } from "../kit.js";
import { SAFFRON, barrel, both, bubble, faults, frame, kite, mouth, moving, paint, pilots, pipes, places, rocket, wheelSet, wing } from "../plane.js";

const GREY = "#b3bdc3", LIGHT = "#c9d1d5", DARK = "#5d676f", LINE = "#87929a";
const plates = paint({ key: "hawk", z: [ -4.5, -3.4, 0.35, 2.7, 4.3 ], x: [ 2.24 ], wide: 0.95, top: 0.9, low: 1.08, more: "k = max(k, seam(vO.z - 5.2 - .2 * (vO.y - 2.4)) * step(2.5, vO.y));" });
const BODY = [ [ -5.6, 0.05, 0.05, 0.05, 1.2, 1 ], [ -5.25, 0.2, 0.18, 0.18, 1.2, 1 ], [ -4.4, 0.36, 0.4, 0.36, 1.27, 1 ], [ -3.3, 0.45, 0.6, 0.48, 1.38, 0.95 ], [ -2, 0.48, 0.7, 0.54, 1.42, 0.88 ], [ 0, 0.5, 0.74, 0.56, 1.44, 0.85 ], [ 2, 0.53, 0.74, 0.56, 1.46, 0.9 ], [ 3.4, 0.5, 0.68, 0.48, 1.5, 1 ], [ 5, 0.42, 0.52, 0.4, 1.54, 1 ], [ 5.85, 0.35, 0.38, 0.35, 1.55, 1 ] ];

export function makeHawk() {
	const { root, body } = frame(), b = new Builder(), flaps = [], tails = [];
	b.add(barrel(BODY, -5.6, -4.72, 8), DARK).add(barrel(BODY, -4.72, 5.85, 46), GREY).tube(0.022, 0.01, 0.55, "#dfe5e8", 0, 1.3, -5.83, -Math.PI / 2, 0, 0, 8);
	b.add(barrel([ [ -0.35, 0.4, 0.42, 0.4, 2.2, 1 ], [ 0.6, 0.38, 0.4, 0.4, 2.2, 1 ], [ 2, 0.3, 0.3, 0.4, 2.16, 1 ], [ 3.6, 0.16, 0.2, 0.3, 2.12, 1 ], [ 5.3, 0.08, 0.12, 0.2, 2.0, 1 ] ], -0.35, 5.3, 24), GREY);
	both((s, m) => {
		mouth(b, [ [ -1.05, 0.21, 0.4, 0.36, 1.62, 0.7 ], [ -0.2, 0.25, 0.43, 0.4, 1.6, 0.75 ], [ 1.2, 0.24, 0.4, 0.4, 1.55, 0.9 ], [ 2.9, 0.1, 0.2, 0.2, 1.5, 1 ] ], GREY, LIGHT, { x: s * 0.66, rake: 0.3, fade: 1, seg: 26 }); b.box(0.05, 0.7, 0.4, LINE, s * 0.47, 1.62, -0.95);
		// A low wing that rises a little to the outside.
		const R = [ 0.35, -0.2, 2.35, 1.08, 0.15 ], K = [ 2.24, 0.85, 2.44, 1.16, 0.11 ], T = [ 4.4, 1.78, 2.6, 1.26, 0.06 ], E = [ 4.68, 2.2, 2.63, 1.27, 0.03 ], cut = (r, d) => [ r[0], r[1], r[2] - d, r[3], r[4] ];
		b.add(wing(m(cut(R, 0.55)), m(cut(K, 0.5)), { blunt: 0.25 }), GREY).add(wing(m(cut(K, 0.42)), m(cut(T, 0.24)), { blunt: 0.2 }), GREY).add(wing(m(T), m(E)), GREY);
		flaps.push([ moving(body, GREY, [ 0, 1.09, 1.82, s * 0.05 ], [ m([ 0.4, 0.02, 0.56, 0, 0.055 ]), m([ 2.2, 0.06, 0.6, 0.07, 0.045 ]) ]), moving(body, GREY, [ 0, 1.09, 1.9, s * 0.09 ], [ m([ 2.28, 0.06, 0.53, 0.07, 0.04 ]), m([ 4.36, 0.1, 0.68, 0.17, 0.025 ]) ]) ]);
		tails.push(moving(body, GREY, [ s * 0.38, 1.98, 5.0 ], [ m([ 0, -0.65, 0.8, 0, 0.06 ]), m([ 1.62, 0.55, 1.2, -0.26, 0.025 ]) ]));
		b.box(0.09, 0.2, 1.1, LIGHT, s * 2.24, 1.0, 1.5).box(0.02, 0.1, 5.4, SAFFRON, s * 0.485, 1.72, 2.4, 0, s * 0.012);
	});
	b.add(wing([ 0, 2.6, 5.35, 2.2, 0.07 ], [ 0, 4.7, 5.85, 3.72, 0.045 ], { up: true }), GREY).add(wing([ 0, 4.7, 5.85, 3.72, 0.045 ], [ 0, 5.25, 5.92, 3.98, 0.03 ], { up: true }), SAFFRON).box(0.1, 0.12, 0.5, DARK, 0, 3.5, 4.55); kite(b, 0, 2.98, 4.75, 0.52, 0.065);
	b.add(wing([ 0, 3.7, 5.2, 1.15, 0.03 ], [ 0, 4.4, 5.1, 0.8, 0.02 ], { up: true }), LINE).box(0.03, 0.3, 0.16, DARK, 0, 2.75, 0.55, -0.4);
	body.add(b.mesh(plates));
	const glass = bubble(body, [ [ -3.45, 0.1, 0.06, 1.9 ], [ -2.85, 0.35, 0.34, 1.96 ], [ -2, 0.42, 0.6, 2.02 ], [ -0.9, 0.43, 0.7, 2.08 ], [ -0.1, 0.39, 0.5, 2.18 ] ], [ -2.72, -1.4, -0.22 ]), crew = pilots(body, [ [ -2.2, 1.78 ], [ -0.75, 2.0 ] ], "#fff4dc");
	const gear = wheelSet(body, [ [ 0, -3.2, 0.24, 0.15, 1.0 ], [ -1.55, 1.2, 0.33, 0.2, 1.1, 0.18 ], [ 1.55, 1.2, 0.33, 0.2, 1.1, 0.18 ] ], LIGHT, { lean: 0.04 });
	const arms = [ -1, 1 ].map(s => rocket(body, s * 2.24, 0.83, 1.3, 1.9, 0.085)), fire = pipes(body, [ [ 0, 1.55, 5.72 ] ], { r: 0.34, l: 0.5, hot: 0.34 });
	const panel = [ 0.905, 1.6, 0.35 ], api = {
		kind: "hawk", root, body, glass, wheels: gear.wheels, gear: gear.gear, arms, ...crew, nozzles: fire.groups, tips: [ 4.65, 1.27, 2.55 ], mid: 1.65, back: 19, nose: 6.1, fuel: [ 0.9, 1.6, 1.6 ], glow: fire.glow, wheelsOut: gear.wheelsOut,
		fault: faults(body, { cover: [ 0, 1.3, -5.85 ], tool: [ 0.7, 1.45, -1.3 ], panel }, gear.tyre, LIGHT), spots: places({ oil: [ [ 0, 1.55, 6.0 ] ], panel, wheel: [ 1.75, 0.5, 1.2 ], tool: [ 0.7, 1.6, -1.2 ], cover: [ 0, 1.3, -5.9 ] }),
		surfaces({ flap = 0, pitch = 0, roll = 0 }) { flaps.forEach(([ f, a ], i) => { f.rotation.x = flap * 0.6; a.rotation.x = (i ? -roll : roll) * 0.35; }); tails.forEach(q => { q.rotation.x = -pitch * 0.3; }); }
	};
	api.fault(""); api.glow(0, 0); api.surfaces({}); return api;
}
