// Rafale: a three-cornered wing with small front wings close to it, two engines side by side, one fin.
// The shape follows the published size: 15.3 m long, 10.9 m wide, 5.3 m high. The mesh, the paint and the marks are our own.
import { Builder } from "../kit.js";
import { barrel, both, bubble, faults, frame, kite, mouth, moving, paint, pilots, pipes, places, rocket, wheelSet, wing } from "../plane.js";

const GREY = "#7f8b94", LIGHT = "#98a4ac", DARK = "#4a535b", LINE = "#616d75", METAL = "#6f665d";
const plates = paint({ key: "rafale", z: [ -6.1, -4.9, -2.75, -0.9, 1.2, 3.2, 5.0 ], x: [ 2.6 ], wide: 1.25, top: 0.9, low: 1.1, patch: 0.07, more: "k = max(k, seam(vO.z - 6.25 - .32 * (vO.y - 3.)) * step(3.05, vO.y)); k = max(k, max(seam(ax - .5), 0.) * step(2.9, vO.z) * step(vO.z, 6.2));" });
const BODY = [ [ -7.62, 0.02, 0.02, 0.02, 2.02, 1 ], [ -7.1, 0.18, 0.18, 0.18, 2.06, 1 ], [ -6.1, 0.42, 0.42, 0.4, 2.15, 1 ], [ -5, 0.57, 0.56, 0.52, 2.27, 0.95 ], [ -3.6, 0.63, 0.62, 0.62, 2.35, 0.9 ], [ -2.2, 0.72, 0.66, 0.8, 2.38, 0.84 ], [ -0.6, 0.95, 0.62, 0.98, 2.32, 0.74 ], [ 1.4, 1.16, 0.56, 0.98, 2.26, 0.72 ], [ 3.6, 1.16, 0.52, 0.8, 2.2, 0.76 ], [ 5.4, 1.03, 0.48, 0.58, 2.12, 0.82 ], [ 6.4, 0.95, 0.44, 0.46, 2.06, 0.86 ] ];

export function makeRafale() {
	const { root, body } = frame(), b = new Builder(), flaps = [], canards = [];
	b.add(barrel(BODY, -7.62, -6.1, 12), DARK).add(barrel(BODY, -6.1, 6.4, 52, { seg: 40 }), GREY);
	b.add(barrel([ [ -3.4, 0.46, 0.32, 0.4, 2.86, 1 ], [ -2.2, 0.46, 0.38, 0.4, 2.86, 1 ], [ 0.4, 0.38, 0.34, 0.4, 2.8, 1 ], [ 3.2, 0.3, 0.26, 0.4, 2.72, 1 ], [ 5.8, 0.24, 0.24, 0.3, 2.68, 1 ], [ 7.05, 0.17, 0.17, 0.17, 2.72, 1 ] ], -3.4, 7.05, 32), GREY).tube(0.13, 0.13, 0.05, "#1b1f22", 0, 2.72, 7.06, Math.PI / 2);
	both((s, m) => {
		// Air intakes under the cheeks, wider at the bottom.
		mouth(b, [ [ -2.5, 0.37, 0.4, 0.42, 1.62, 0.8 ], [ -1.4, 0.42, 0.48, 0.45, 1.6, 0.8 ], [ 0.6, 0.44, 0.5, 0.42, 1.62, 0.82 ], [ 2.8, 0.36, 0.42, 0.34, 1.72, 0.9 ], [ 4.6, 0.14, 0.2, 0.16, 1.85, 1 ] ], GREY, LIGHT, { x: s * 0.83, rake: -0.3, fade: 1.2, seg: 30 }); b.box(0.06, 0.6, 0.6, LINE, s * 0.47, 1.75, -2.25);
		const R = [ 0.8, -0.75, 4.62, 2.14, 0.15 ], M = [ 1.5, 0.05, 4.62, 2.12, 0.13 ], T = [ 5.2, 4.02, 4.62, 1.96, 0.05 ]; b.add(wing(m(R), m(M), { blunt: 0.25 }), GREY).add(wing(m(M), m(T), { blunt: 0.25 }), GREY).tube(0.07, 0.07, 1.8, LIGHT, s * 5.27, 1.96, 4.55, Math.PI / 2, 0, 0, 8);
		flaps.push([ moving(body, GREY, [ 0, 2.12, 4.64 ], [ m([ 1.1, 0, 0.92, 0, 0.06 ]), m([ 3.1, 0, 0.74, -0.07, 0.045 ]) ]), moving(body, GREY, [ 0, 2.12, 4.64 ], [ m([ 3.15, 0, 0.735, -0.075, 0.045 ]), m([ 5.16, 0, 0.55, -0.155, 0.025 ]) ]) ]);
		canards.push(moving(body, GREY, [ s * 0.76, 2.72, -2.05 ], [ m([ 0, -0.85, 0.75, 0, 0.065 ]), m([ 1.85, 0.72, 1.25, 0.05, 0.025 ]) ]));
		b.box(0.1, 0.22, 1.7, LIGHT, s * 2.6, 1.95, 3.0).box(0.1, 0.18, 1.3, LIGHT, s * 3.9, 1.93, 3.75).add(barrel([ [ 5.3, 0.46, 0.44, 0.46, 2.02, 1 ], [ 6.55, 0.44, 0.42, 0.42, 2.0, 1 ] ], 5.3, 6.55, 4, { x: s * 0.5, cap: false }), METAL);
	});
	b.add(wing([ 0, 2.3, 6.45, 2.75, 0.095 ], [ 0, 5.55, 7.1, 4.72, 0.055 ], { up: true }), GREY).add(wing([ 0, 5.55, 7.1, 4.72, 0.055 ], [ 0, 6.35, 7.35, 5.3, 0.035 ], { up: true }), DARK).round(0.24, 0.24, 1.75, 0.06, LIGHT, 0, 4.72, 6.45); kite(b, 0, 3.6, 5.6, 0.7, 0.09);
	// The bent pipe for fuel in the air, right of the nose.
	b.tube(0.045, 0.045, 0.62, "#2b3036", 0.36, 2.72, -5.62, -0.42, 0, -0.22).tube(0.045, 0.05, 0.75, "#2b3036", 0.42, 3.0, -6.05, -Math.PI / 2).tube(0.07, 0.06, 0.14, "#d9e0e3", 0.42, 3.0, -6.45, -Math.PI / 2).box(0.14, 0.16, 0.24, DARK, 0, 2.77, -5.3);
	body.add(b.mesh(plates));
	const glass = bubble(body, [ [ -5.25, 0.12, 0.06, 2.68 ], [ -4.65, 0.4, 0.42, 2.72 ], [ -3.9, 0.48, 0.72, 2.76 ], [ -3.3, 0.47, 0.64, 2.8 ], [ -2.75, 0.4, 0.42, 2.86 ] ], [ -4.5, -2.95 ]), crew = pilots(body, [ [ -3.7, 2.64 ] ]);
	const gear = wheelSet(body, [ [ 0, -3.5, 0.3, 0.17, 1.75 ], [ -1.25, 1.5, 0.42, 0.26, 1.6, 0.15 ], [ 1.25, 1.5, 0.42, 0.26, 1.6, 0.15 ] ], LIGHT, { twin: true, lean: 0.04 });
	const arms = [ -1, 1 ].map(s => rocket(body, s * 2.6, 1.72, 2.7, 2.8, 0.1)); for (const s of [ -1, 1 ]) { rocket(body, s * 3.9, 1.74, 3.6, 2.4, 0.085); rocket(body, s * 5.36, 1.96, 4.4, 2.3, 0.075); }
	const fire = pipes(body, [ [ -0.5, 2.0, 6.5 ], [ 0.5, 2.0, 6.5 ] ], { r: 0.41, l: 1.0, hot: 0.85 });
	const panel = [ 1.275, 1.62, 0.3 ], api = {
		kind: "rafale", root, body, glass, wheels: gear.wheels, gear: gear.gear, arms, ...crew, nozzles: fire.groups, tips: [ 5.3, 1.96, 5.3 ], mid: 2.25, back: 23, nose: 7.6, fuel: [ 1.25, 1.7, 2.6 ], glow: fire.glow, wheelsOut: gear.wheelsOut,
		fault: faults(body, { cover: [ 0.42, 3.0, -6.5 ], tool: [ 0.85, 1.36, -2.75 ], panel }, gear.tyre, LIGHT), spots: places({ oil: [ [ -0.5, 2.0, 7.3 ], [ 0.5, 2.0, 7.3 ] ], panel, wheel: [ 1.5, 0.6, 1.5 ], tool: [ 0.85, 1.6, -2.7 ], cover: [ 0.42, 2.7, -6.6 ] }),
		surfaces({ flap = 0, pitch = 0, roll = 0 }) { flaps.forEach((l, i) => l.forEach((f, j) => { f.rotation.x = flap * 0.3 - pitch * 0.3 + (i ? -roll : roll) * (j ? 0.28 : 0.16); })); canards.forEach(q => { q.rotation.x = pitch * 0.35 + flap * 0.14; }); }
	};
	api.fault(""); api.glow(0, 0); api.surfaces({}); return api;
}
