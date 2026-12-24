// HAL Tejas: a small jet with one engine, one fin, a bent delta wing and no tail or front wings.
// The shape follows the published size: 13.2 m long, 8.2 m wide, 4.4 m high. The mesh, the paint and the marks are our own.
import { Builder } from "../kit.js";
import { barrel, both, bubble, faults, frame, kite, mouth, moving, paint, pilots, pipes, places, rocket, wheelSet, wing } from "../plane.js";

const GREY = "#a3b0b8", LIGHT = "#b9c4ca", DARK = "#59636b", LINE = "#7b878e";
const plates = paint({ key: "tejas", z: [ -3.95, -1.5, 0.2, 1.7, 3.3, 5.1 ], x: [ 2.75 ], wide: 1.02, top: 0.88, low: 1.1,
	more: "k = max(k, seam(vO.z - 3.72) * step(1.02, ax) * step(ax, 4.2)); k = max(k, seam(vO.z + .25 - 1.73 * (ax - 1.58)) * step(1.58, ax) * step(vO.y, 2.3)); k = max(k, seam(vO.z - 5.55 - .2 * (vO.y - 2.7)) * step(2.7, vO.y)); k = max(k, seam(vO.y - 3.95) * step(3.4, vO.z));" });
export const SIZE = { nose: -7.1, tail: 6.45, half: 4.1, top: 4.4 };
const BODY = [ [ -6.6, 0.02, 0.02, 0.02, 1.56, 1 ], [ -6.0, 0.17, 0.17, 0.17, 1.6, 1 ], [ -5.2, 0.35, 0.36, 0.34, 1.64, 1 ], [ -4.4, 0.47, 0.5, 0.46, 1.68, 1 ], [ -3.4, 0.52, 0.62, 0.54, 1.72, 0.96 ], [ -2.2, 0.56, 0.7, 0.62, 1.74, 0.9 ], [ 0, 0.68, 0.66, 0.66, 1.76, 0.86 ], [ 2.4, 0.76, 0.62, 0.66, 1.78, 0.9 ], [ 4.4, 0.7, 0.58, 0.56, 1.8, 1 ], [ 5.62, 0.56, 0.54, 0.52, 1.82, 1 ] ];

export function makeTejas() {
	const { root, body } = frame(), b = new Builder(), flaps = [];
	b.add(barrel(BODY, -6.6, -4.72, 12), DARK).add(barrel(BODY, -4.72, 5.62, 46), GREY).tube(0.03, 0.014, 0.62, "#dfe5e8", 0, 1.56, -6.88, -Math.PI / 2, 0, 0, 8);
	// Round back from the cockpit to the fin, ending in a small pipe.
	b.add(barrel([ [ -2.7, 0.44, 0.3, 0.3, 2.42, 1 ], [ -1.6, 0.42, 0.36, 0.4, 2.4, 1 ], [ 0.8, 0.36, 0.32, 0.4, 2.36, 1 ], [ 3.2, 0.3, 0.28, 0.4, 2.34, 1 ], [ 5.6, 0.2, 0.2, 0.3, 2.36, 1 ], [ 6.3, 0.15, 0.15, 0.15, 2.4, 1 ] ], -2.7, 6.3, 28), GREY);
	both((s, m) => {
		// Air intakes on the sides, under the root of the wing.
		mouth(b, [ [ -1.95, 0.27, 0.44, 0.44, 1.5, 0.55 ], [ -0.9, 0.33, 0.48, 0.47, 1.5, 0.6 ], [ 1.0, 0.36, 0.46, 0.45, 1.52, 0.75 ], [ 3.0, 0.3, 0.38, 0.38, 1.58, 0.9 ], [ 4.7, 0.12, 0.2, 0.2, 1.7, 1 ] ], GREY, LIGHT, { x: s * 0.76, rake: 0.35, fade: 1.2, seg: 28 });
		b.box(0.06, 0.8, 0.5, LINE, s * 0.5, 1.5, -1.85);
		// The wing: less swept near the body, more swept outside.
		const A = [ 0.45, -2.2, 3.72, 2.04, 0.13 ], K = [ 1.58, -0.85, 3.72, 1.98, 0.13 ], T = [ 4.1, 3.7, 4.52, 1.75, 0.05 ], H = [ 3.7, 2.97, 3.72, 1.78, 0.06 ];
		b.add(wing(m(A), m(K), { blunt: 0.2 }), GREY).add(wing(m(K), m(H), { blunt: 0.2 }), GREY).add(wing(m([ 3.7, 2.97, 4.55, 1.78, 0.06 ]), m(T)), GREY);
		flaps.push([ moving(body, GREY, [ 0, 2.0, 3.74 ], [ m([ 0.72, 0, 0.98, 0.02, 0.05 ]), m([ 2.2, 0, 0.9, -0.08, 0.045 ]) ]), moving(body, GREY, [ 0, 2.0, 3.74 ], [ m([ 2.24, 0, 0.9, -0.085, 0.045 ]), m([ 3.68, 0, 0.82, -0.22, 0.035 ]) ]) ]);
		b.box(0.1, 0.22, 1.5, LIGHT, s * 2.75, 1.72, 2.5).box(0.09, 0.16, 1.1, LIGHT, s * 3.55, 1.68, 3.3).box(0.02, 0.07, 0.5, "#e9d9a0", s * 0.63, 2.05, -2.6);
	});
	b.add(wing([ 0, 3.25, 6.05, 2.4, 0.075 ], [ 0, 5.35, 6.25, 4.22, 0.05 ], { up: true }), GREY).add(wing([ 0, 5.3, 6.4, 4.2, 0.055 ], [ 0, 5.5, 6.38, 4.4, 0.045 ], { up: true }), DARK); kite(b, 0, 3.42, 5.25, 0.62, 0.075);
	// The thin pipe for fuel in the air, right of the glass.
	b.tube(0.04, 0.04, 0.8, "#2b3036", 0.44, 2.42, -4.15, -0.5, 0, -0.35).tube(0.045, 0.05, 0.62, "#2b3036", 0.58, 2.72, -4.62, -Math.PI / 2).box(0.1, 0.14, 0.5, DARK, 0, 2.78, 1.1).box(0.32, 0.12, 1.6, LINE, 0, 1.12, -3.1);
	const hull = b.mesh(plates); body.add(hull);
	const glass = bubble(body, [ [ -4.5, 0.12, 0.06, 2.1 ], [ -3.9, 0.36, 0.4, 2.16 ], [ -3.2, 0.44, 0.68, 2.2 ], [ -2.6, 0.44, 0.64, 2.26 ], [ -1.95, 0.36, 0.38, 2.38 ] ], [ -3.72, -2.1 ]), crew = pilots(body, [ [ -2.85, 2.12 ] ]);
	const gear = wheelSet(body, [ [ 0, -2.87, 0.24, 0.16, 1.25 ], [ -0.86, 1.6, 0.36, 0.24, 1.3, 0.3 ], [ 0.86, 1.6, 0.36, 0.24, 1.3, 0.3 ] ], LIGHT, { twin: true, lean: 0.045 });
	const arms = [ -1, 1 ].map(s => rocket(body, s * 2.75, 1.5, 2.2, 2.7, 0.1)); for (const s of [ -1, 1 ]) { rocket(body, s * 3.55, 1.52, 3.1, 2.3, 0.075); }
	const fire = pipes(body, [ [ 0, 1.82, 5.55 ] ], { r: 0.53, l: 0.95, hot: 0.85 });
	const panel = [ 1.115, 1.5, 0.4 ], api = {
		kind: "tejas", root, body, glass, wheels: gear.wheels, gear: gear.gear, arms, ...crew, nozzles: fire.groups, tips: [ 4.05, 1.75, 4.3 ], mid: 1.95, back: 20, nose: 7.1, fuel: [ 0.98, 1.5, 3.2 ], glow: fire.glow, wheelsOut: gear.wheelsOut,
		fault: faults(body, { cover: [ 0, 1.56, -6.95 ], tool: [ 0.8, 1.3, -2.25 ], panel }, gear.tyre, LIGHT), spots: places({ oil: [ [ 0, 1.85, 6.0 ] ], panel, wheel: [ 1.2, 0.55, 1.6 ], tool: [ 0.8, 1.5, -2.2 ], cover: [ 0, 1.5, -7.0 ] }),
		surfaces({ flap = 0, pitch = 0, roll = 0 }) { flaps.forEach((l, i) => l.forEach((f, j) => { f.rotation.x = flap * 0.3 - pitch * 0.3 + (i ? -roll : roll) * (j ? 0.3 : 0.16); })); }
	};
	api.fault(""); api.glow(0, 0); api.surfaces({}); return api;
}
