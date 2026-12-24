// Su-30MKI: a big two-seat jet with two engines, small wings in front and nozzles that move.
// The shape follows the published size: 21.9 m long with the probe, 14.7 m wide, 6.4 m high. The mesh, the paint and the marks are our own.
import { Builder, matte } from "../kit.js";
import * as THREE from "three";
import { along, barrel, both, bubble, faults, frame, kite, lerp, moving, paint, pilots, pipes, places, rocket, skin, toned, wheelSet, wing } from "../plane.js";

const GREY = "#9fb0bb", LIGHT = "#b7c4cc", DARK = "#59646d", METAL = "#7d7468", BURNT = "#4b4442", LINE = "#76878f", TIP = "#6d7a84";
const plates = paint({ key: "su30", z: [ -8.3, -7.36, -5.95, -2.5, 0.1, 2.5, 4.6, 6.9 ], x: [ 3.35, 4.62, 6.05 ], wide: 2.5, top: 0.84, low: 1.12, patch: 0.24,
	more: "k = max(k, max(seam(vO.z - 2.65 - .72 * (ax - 2.45)), 0.) * step(2.45, ax)); k = max(k, max(seam(ax - .62), seam(ax - 1.95)) * step(-1.9, vO.z)); k = max(k, max(seam(vO.y - 3.55), seam(vO.y - 4.95)) * step(3.4, vO.y) * step(3.6, vO.z));" });
export const SIZE = { nose: -10.9, tail: 11, half: 7.35, top: 6.4 };
// z, half width, height above and below the middle, y of the middle, half width of the flat shoulder, y of the shoulder
const BODY = along([ [ -9.95, 0.03, 0.03, 0.03, 2.3, 0.03, 2.3 ], [ -9.2, 0.27, 0.27, 0.27, 2.36, 0.2, 2.36 ], [ -8.2, 0.5, 0.49, 0.48, 2.46, 0.4, 2.46 ], [ -7.1, 0.66, 0.66, 0.62, 2.57, 0.55, 2.55 ], [ -5.6, 0.76, 0.84, 0.72, 2.68, 0.72, 2.6 ], [ -4.2, 0.8, 0.94, 0.72, 2.74, 0.95, 2.66 ], [ -2.8, 0.82, 1.2, 0.6, 2.76, 1.42, 2.7 ], [ -1.2, 0.84, 1.12, 0.46, 2.74, 1.95, 2.7 ], [ 0.8, 0.86, 0.86, 0.4, 2.72, 2.5, 2.66 ], [ 3.2, 0.8, 0.6, 0.38, 2.68, 2.66, 2.62 ], [ 5.8, 0.62, 0.42, 0.36, 2.62, 2.66, 2.58 ], [ 7.6, 0.48, 0.34, 0.33, 2.56, 2.5, 2.54 ], [ 8.6, 0.42, 0.3, 0.3, 2.52, 1.7, 2.52 ], [ 9.0, 0.38, 0.27, 0.27, 2.5, 0.42, 2.5 ], [ 10.4, 0.24, 0.2, 0.2, 2.48, 0.26, 2.48 ], [ 10.95, 0.1, 0.1, 0.1, 2.48, 0.1, 2.48 ] ]);
const smax = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k * 0.25; };
export function hull(z) {
	const [ rx, up, down, yc, w, ys ] = BODY(z), W = Math.max(rx, w), top = [], low = [], N = 18, thick = Math.min(0.24, up * 0.8);
	for (let i = 0; i <= N; i++) { const u = Math.sin(i / N * Math.PI / 2), x = u * W, e = x < rx ? Math.sqrt(1 - (x / rx) ** 2) : 0, s = Math.pow(Math.max(0, 1 - Math.pow(x / Math.max(w, 0.01), 2.6)), 0.7) * thick, k = Math.min(0.34, W * 0.3); const t = x < rx ? smax(yc + up * e, ys + s, k) : ys + s, b = x < rx ? -smax(-(yc - down * e), -(ys - s), k) : ys - s; top.push([ x, i === N ? ys : t ]); low.push([ x, i === N ? ys : b ]); }
	return { top, low, ys };
}
function bodyShape(z0, z1, n) {
	const rings = []; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), h = hull(z), N = h.top.length - 1; rings.push([ ...h.top.map(([ x, y ]) => [ x, y, z ]), ...h.low.slice(1, N).reverse().map(([ x, y ]) => [ x, y, z ]), ...h.low.slice(0, 1).map(([ x, y ]) => [ x, y, z ]), ...h.low.slice(1, N).map(([ x, y ]) => [ -x, y, z ]), ...h.top.slice(1).reverse().map(([ x, y ]) => [ -x, y, z ]) ]); }
	return skin(rings);
}

export function makeSu30() {
	const { root, body } = frame(), b = new Builder();
	b.add(bodyShape(-9.95, -7.35, 14), DARK).add(bodyShape(-7.35, 10.95, 84), GREY).tube(0.045, 0.02, 0.98, "#dfe5e8", 0, 2.29, -10.4, -Math.PI / 2, 0, 0, 8);
	const flaps = [], canards = [], tails = [];
	both((s, m) => {
		// Engines: square mouth in front, round pipe behind.
		const E = [ [ -1.5, 0.56, 0.62, 0.62, 1.86, 0.3 ], [ -0.4, 0.6, 0.66, 0.66, 1.86, 0.34 ], [ 1.6, 0.68, 0.7, 0.7, 1.9, 0.6 ], [ 3.6, 0.74, 0.74, 0.74, 2.0, 0.92 ], [ 6.2, 0.72, 0.72, 0.72, 2.12, 1 ], [ 8.1, 0.64, 0.64, 0.64, 2.18, 1 ] ], o = { x: s * 1.32, rake: 0.8, fade: 1.8, seg: 28 };
		b.add(barrel(E, -1.5, 8.1, 34, { ...o, cap: false }), GREY).add(barrel(E, -1.51, -1.3, 2, { ...o, k: 1.03, cap: false }), LIGHT).add(barrel(E, -1.47, -0.7, 2, { ...o, k: 0.95 }), "#121518").add(barrel(E, 5.8, 7.45, 6, { ...o, k: 1.012, cap: false }), METAL).add(barrel(E, 7.4, 8.12, 3, { ...o, k: 1.018, cap: false }), BURNT);
		for (let i = 0; i < 6; i++) { b.box(0.6, 0.02, 0.1, "#2b3136", s * 1.32, 1.2 + 0.01 * i, 0.55 + i * 0.2); }
		// Wings with a separate flap, small front wings, tails, fins.
		const R = [ 2.45, 0.55, 5.75, 2.6, 0.15 ], K = [ 5.05, 2.85, 6.35, 2.56, 0.12 ], T = [ 7.12, 4.75, 6.78, 2.53, 0.075 ], cut = (r, d) => [ r[0], r[1], r[2] - d, r[3], r[4] ];
		b.add(wing(m(cut(R, 1.0)), m(cut(K, 0.92)), { blunt: 0.25 }), GREY).add(wing(m(K), m(T)), GREY).tube(0.07, 0.07, 3.0, LIGHT, s * 7.2, 2.53, 5.5, Math.PI / 2, 0, 0, 8);
		flaps.push(moving(body, GREY, [ 0, 2.6, 4.11, s * 0.2615 ], [ m([ 2.45, 0.64, 1.64, 0, 0.055 ]), m([ 5.05, 1.32, 2.24, -0.04, 0.045 ]) ]));
		canards.push(moving(body, GREY, [ s * 1.52, 2.74, -1.95 ], [ m([ 0, -0.75, 0.85, 0, 0.07 ]), m([ 1.72, 1.1, 1.62, 0, 0.03 ]) ]));
		tails.push(moving(body, GREY, [ s * 2.18, 2.38, 7.6 ], [ m([ 0, -1.35, 1.65, 0, 0.09 ]), m([ 2.75, 1.25, 2.05, -0.06, 0.04 ]) ]));
		const x = s * 2.2; b.add(wing([ x, 4.0, 7.7, 2.62, 0.09 ], [ x, 6.55, 8.0, 5.55, 0.05 ], { up: true }), GREY).add(wing([ x, 6.55, 8.0, 5.55, 0.05 ], [ x, 7.2, 8.02, 6.36, 0.04 ], { up: true }), TIP).add(wing([ x, 5.5, 7.4, 2.4, 0.05 ], [ x, 6.1, 7.2, 1.55, 0.03 ], { up: true }), LINE);
		kite(b, x, 4.45, 6.75, 0.78, 0.085);
		b.box(0.05, 0.1, 6.0, LINE, s * 1.9, 2.83, 2.6).box(0.14, 0.42, 1.5, LIGHT, s * 4.35, 2.28, 4.1).box(0.14, 0.36, 1.4, LIGHT, s * 5.75, 2.3, 4.9);
	});
	b.box(0.16, 0.16, 0.5, DARK, 0.32, 3.42, -6.75); body.add(b.mesh(plates));
	bubble(body, [ [ -7.0, 0.12, 0.1, 3.18 ], [ -6.3, 0.42, 0.5, 3.24 ], [ -5.4, 0.55, 0.86, 3.28 ], [ -4.4, 0.6, 0.98, 3.34 ], [ -3.4, 0.56, 0.86, 3.44 ], [ -2.6, 0.42, 0.5, 3.6 ] ], [ -6.25, -4.55, -2.75 ]);
	const crew = pilots(body, [ [ -5.35, 3.44 ], [ -3.85, 3.62 ] ]);
	// Airbrake: a plate on the back that opens up.
	const brake = new THREE.Group(); brake.position.set(0, 3.88, -1.6); brake.add(new Builder().round(0.86, 0.07, 2.5, 0.03, GREY, 0, 0, 1.25).mesh(toned)); body.add(brake); const well = new Builder().box(0.8, 0.05, 2.3, "#1b1e21", 0, 3.7, -0.4, 0.14).tube(0.05, 0.05, 1.0, "#d5dadd", 0, 3.88, -0.25, 0.7).mesh(matte, { cast: false }); body.add(well);
	const gear = wheelSet(body, [ [ 0, -3.3, 0.36, 0.2, 2.2 ], [ -2.16, 2.7, 0.52, 0.34, 2.35 ], [ 2.16, 2.7, 0.52, 0.34, 2.35 ] ], LIGHT, { twin: true, lean: 0.035 });
	const arms = [ -1, 1 ].map(s => rocket(body, s * 4.35, 2.0, 3.9)); for (const s of [ -1, 1 ]) { rocket(body, s * 5.75, 2.06, 4.7); rocket(body, s * 7.2, 2.4, 5.2); } rocket(body, 0, 2.0, 0.6);
	const fire = pipes(body, [ [ -1.32, 2.18, 8.08 ], [ 1.32, 2.18, 8.08 ] ], { r: 0.63 }), nozzles = fire.groups;
	const panel = [ 1.95, 1.86, 0.75 ], fault = faults(body, { cover: [ 0, 2.29, -10.35 ], tool: [ 1.35, 1.5, -1.85 ], panel }, gear.tyre, LIGHT);
	const api = {
		kind: "su30", root, body, wheels: gear.wheels, gear: gear.gear, arms, ...crew, nozzles, tips: [ 7.2, 2.53, 6.6 ], mid: 2.5, back: 30, nose: 10.9, fuel: [ 1.95, 1.9, 5.6 ], fault, glow: fire.glow, wheelsOut: gear.wheelsOut,
		spots: places({ oil: [ [ -1.32, 2.15, 8.8 ], [ 1.32, 2.15, 8.8 ] ], panel: [ 1.95, 1.75, 0.75 ], wheel: [ 2.3, 0.75, 2.7 ], tool: [ 1.32, 1.75, -1.9 ], cover: [ 0, 2.2, -10.5 ] }),
		// Moving parts, all from 0 to 1 (steering from minus 1 to 1).
		surfaces({ flap = 0, brake: br = 0, pitch = 0, roll = 0, yaw = 0 }) { flaps.forEach((f, i) => { f.rotation.x = flap * 0.6 + (i ? -roll : roll) * 0.22; }); canards.forEach(q => { q.rotation.x = pitch * 0.35 + flap * 0.14; }); tails.forEach((q, i) => { q.rotation.x = -pitch * 0.32 + (i ? -roll : roll) * 0.16; }); brake.rotation.x = 0.14 - br * 0.95; well.visible = br > 0.02; nozzles.forEach((n, i) => { n.rotation.x = pitch * 0.26; n.rotation.y = -yaw * 0.26 + (i ? 0.03 : -0.03); }); }
	};
	api.fault(""); api.glow(0, 0); api.surfaces({}); return api;
}
