// MiG-21 Bison: a thin body with a hole and a cone in front, small three-cornered wings and a separate tail. An old jet.
// The shape follows the published size: 15.8 m long with the probe, 7.15 m wide, 4.1 m high. The mesh, the paint and the marks are our own.
import * as THREE from "three";
import { Builder } from "../kit.js";
import { barrel, both, bubble, faults, frame, kite, mouth, moving, paint, pilots, pipes, places, rocket, wheelSet, wing } from "../plane.js";

const GREY = "#9eabb2", LIGHT = "#b6c0c5", DARK = "#59626a", LINE = "#76838b", GREEN = "#5f7269";
const plates = paint({ key: "mig21", z: [ -5.75, -4.6, -2.4, -0.7, 1.1, 2.95, 4.6 ], x: [ 1.75, 3.15 ], wide: 0.72, top: 0.86, low: 1.12, patch: 0.1, rough: 0.5, more: "k = max(k, seam(vO.z - 5.95 - .8 * (vO.y - 2.5)) * step(2.5, vO.y)); k = max(k, seam(vO.y - 3.75) * step(3.2, vO.y));" });
const BODY = [ [ -6.6, 0.43, 0.43, 0.43, 1.42, 1 ], [ -5.6, 0.52, 0.52, 0.52, 1.44, 1 ], [ -4.2, 0.6, 0.6, 0.6, 1.49, 1 ], [ -2, 0.63, 0.64, 0.63, 1.54, 1 ], [ 2, 0.63, 0.64, 0.63, 1.56, 1 ], [ 4.4, 0.59, 0.6, 0.57, 1.6, 1 ], [ 5.9, 0.52, 0.53, 0.5, 1.63, 1 ] ];

export function makeMig21() {
	const { root, body } = frame(), b = new Builder(), flaps = [], tails = [];
	mouth(b, BODY, GREY, LINE, { seg: 34 }); b.add(new THREE.ConeGeometry(0.29, 1.0, 24), GREEN, 0, 1.42, -6.95, -Math.PI / 2).tube(0.29, 0.29, 0.3, GREEN, 0, 1.42, -6.32, Math.PI / 2, 0, 0, 24);
	b.tube(0.05, 0.02, 2.0, "#cfd6d9", 0.12, 1.94, -6.85, -Math.PI / 2, 0, 0, 8).box(0.03, 0.13, 0.22, "#cfd6d9", 0.12, 1.94, -7.3).box(0.13, 0.03, 0.22, "#cfd6d9", 0.12, 1.94, -7.3);
	// The thick back, full of fuel, from the seat to the fin.
	b.add(barrel([ [ -2.85, 0.4, 0.55, 0.4, 2.16, 1 ], [ -1.6, 0.42, 0.62, 0.4, 2.14, 1 ], [ 1.4, 0.4, 0.62, 0.4, 2.14, 1 ], [ 3.4, 0.28, 0.5, 0.4, 2.14, 1 ], [ 4.8, 0.2, 0.36, 0.3, 2.2, 1 ], [ 6.35, 0.17, 0.17, 0.17, 2.36, 1 ] ], -2.85, 6.35, 30), GREY).tube(0.13, 0.13, 0.05, DARK, 0, 2.36, 6.36, Math.PI / 2);
	both((s, m) => {
		const rib = x => [ x, -2.05 + (x - 0.5) * 1.46, 2.1, 1.56 - (x - 0.5) * 0.035, 0.105 - (x - 0.5) * 0.025 ]; b.add(wing(m(rib(0.5)), m(rib(3.3)), { blunt: 0.3 }), GREY).add(wing(m([ 3.3, 2.04, 2.82, 1.46, 0.035 ]), m([ 3.57, 2.42, 2.82, 1.45, 0.025 ])), GREY);
		flaps.push([ moving(body, GREY, [ 0, 1.55, 2.12 ], [ m([ 0.62, 0, 0.72, 0, 0.055 ]), m([ 1.9, 0, 0.72, -0.045, 0.045 ]) ]), moving(body, GREY, [ 0, 1.55, 2.12 ], [ m([ 1.95, 0, 0.72, -0.05, 0.045 ]), m([ 3.26, 0, 0.72, -0.09, 0.03 ]) ]) ]);
		tails.push(moving(body, GREY, [ s * 0.5, 1.87, 5.2 ], [ m([ 0, -1.0, 0.55, 0, 0.06 ]), m([ 1.33, 0.75, 1.45, 0, 0.025 ]) ])); b.box(0.05, 0.05, 0.8, LIGHT, s * 1.86, 1.87, 6.35);
		b.box(0.09, 0.2, 1.4, LIGHT, s * 1.75, 1.4, 0.9).box(0.08, 0.17, 1.0, LIGHT, s * 2.55, 1.38, 1.7).box(0.05, 0.3, 0.62, "#20252a", s * 0.575, 1.66, -4.95).round(0.09, 0.4, 2.6, 0.04, LINE, s * 0.62, 1.12, 0.7);
	});
	b.add(wing([ 0, 2.7, 5.95, 2.45, 0.075 ], [ 0, 5.85, 7.2, 3.85, 0.045 ], { up: true }), GREY).add(wing([ 0, 5.85, 7.2, 3.85, 0.045 ], [ 0, 6.15, 7.5, 4.1, 0.035 ], { up: true }), GREEN); kite(b, 0, 3.12, 5.4, 0.56, 0.07);
	b.add(wing([ 0, 2.8, 6.1, 1.05, 0.04 ], [ 0, 3.6, 6.0, 0.68, 0.025 ], { up: true }), LINE).box(0.3, 0.012, 1.7, DARK, 0, 1.99, -5.4, 0.045);
	body.add(b.mesh(plates));
	const glass = bubble(body, [ [ -4.35, 0.1, 0.06, 2.0 ], [ -3.85, 0.34, 0.4, 2.06 ], [ -3.25, 0.42, 0.64, 2.1 ], [ -2.7, 0.41, 0.6, 2.14 ] ], [ -3.72, -2.78 ], "#59636b"), crew = pilots(body, [ [ -3.25, 1.98 ] ]);
	const gear = wheelSet(body, [ [ 0, -4.3, 0.25, 0.16, 1.1 ], [ -1.2, 0.6, 0.4, 0.2, 1.45, 0.15 ], [ 1.2, 0.6, 0.4, 0.2, 1.45, 0.15 ] ], LIGHT, { lean: 0.045 });
	const arms = [ -1, 1 ].map(s => rocket(body, s * 1.75, 1.2, 0.6, 2.5, 0.09)); for (const s of [ -1, 1 ]) { rocket(body, s * 2.55, 1.2, 1.5, 2.1, 0.075); }
	const fire = pipes(body, [ [ 0, 1.63, 5.8 ] ], { r: 0.5, l: 0.85, hot: 0.95 });
	const panel = [ 0.66, 1.5, -1.35 ], api = {
		kind: "mig21", root, body, glass, wheels: gear.wheels, gear: gear.gear, arms, ...crew, nozzles: fire.groups, tips: [ 3.55, 1.45, 2.7 ], mid: 1.75, back: 20, nose: 7.8, fuel: [ 0.63, 1.6, 1.4 ], glow: fire.glow, wheelsOut: gear.wheelsOut,
		fault: faults(body, { cover: [ 0.12, 1.94, -7.75 ], tool: [ 0.1, 1.06, -6.65 ], panel }, gear.tyre, LIGHT), spots: places({ oil: [ [ 0, 1.6, 6.3 ] ], panel, wheel: [ 1.4, 0.55, 0.6 ], tool: [ 0.1, 1.35, -6.6 ], cover: [ 0.12, 1.94, -7.8 ] }),
		surfaces({ flap = 0, pitch = 0, roll = 0 }) { flaps.forEach(([ f, a ], i) => { f.rotation.x = flap * 0.6; a.rotation.x = (i ? -roll : roll) * 0.35; }); tails.forEach(q => { q.rotation.x = -pitch * 0.32; }); }
	};
	api.fault(""); api.glow(0, 0); api.surfaces({}); return api;
}
