// Our own small delta-wing fighter, "Cheel" (kite, the bird). Nose towards minus z, wheels on y = 0.
import * as THREE from "three";
import { Builder, matte, satin } from "./kit.js";
import { makeHelmet } from "./uniforms.js";

const GREY = "#b9c4cc", LIGHT = "#d9e0e3", DARK = "#4a545e", SAFFRON = "#ef8a2c", TEAL = "#1c7f86";
// Rings of points joined into a smooth body. ring: [ z, half width, half height, y, squareness ]
function loft(rings, seg = 20) {
	const pos = [], idx = [];
	for (const [ z, rx, ry, y, sq = 1 ] of rings) { for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a), p = v => Math.sign(v) * Math.pow(Math.abs(v), sq); pos.push(p(cx) * rx, y + p(sy) * ry, z); } }
	for (let r = 0; r < rings.length - 1; r++) { for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); } }
	const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Thin wing from outline points [ x, z ], thicker near the body.
function plate(pts, thick, y = 0) {
	const sh = new THREE.Shape(pts.map(([ x, z ]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.4, bevelSize: 0.05, bevelSegments: 1 });
	g.rotateX(-Math.PI / 2); g.translate(0, y - thick / 2, 0); return g;
}
const mirrored = pts => pts.map(([ x, z ]) => [ -x, z ]).reverse();

export function makeJet() {
	const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = body.rotation.order = "YXZ";
	const b = new Builder(), Y = 1.95;
	b.add(loft([ [ -7.9, 0.03, 0.03, Y - 0.12 ], [ -7.2, 0.2, 0.2, Y - 0.1 ], [ -6, 0.44, 0.43, Y - 0.04 ], [ -4.4, 0.68, 0.66, Y ], [ -2.4, 0.86, 0.8, Y + 0.04 ], [ 0, 0.98, 0.84, Y + 0.05 ], [ 3, 0.95, 0.8, Y + 0.05 ], [ 5.4, 0.76, 0.74, Y + 0.05 ], [ 6.4, 0.62, 0.62, Y + 0.05 ] ]), GREY);
	b.add(loft([ [ -7.92, 0.02, 0.02, Y - 0.12 ], [ -7.2, 0.21, 0.21, Y - 0.1 ], [ -6.6, 0.335, 0.33, Y - 0.07 ] ]), DARK);
	b.add(loft([ [ -2.6, 0.42, 0.2, Y + 0.66 ], [ -1, 0.52, 0.42, Y + 0.68 ], [ 2, 0.4, 0.4, Y + 0.6 ], [ 5, 0.2, 0.2, Y + 0.55 ] ]), GREY);       // spine
	for (const s of [ -1, 1 ]) {
		b.add(loft([ [ -3.1, 0.42, 0.62, Y - 0.02, 0.55 ], [ -1, 0.48, 0.66, Y - 0.04, 0.6 ], [ 2, 0.4, 0.55, Y, 0.8 ], [ 4.6, 0.12, 0.3, Y ] ]).translate(s * 1.02, 0, 0), LIGHT);
		b.round(0.66, 1.0, 0.1, 0.04, "#15181b", s * 1.03, Y - 0.02, -3.12);
		b.round(0.8, 0.12, 0.5, 0.04, SAFFRON, s * 1.03, Y + 0.6, -2.95);
	}
	const wing = [ [ 0.7, -2.6 ], [ 1.5, -1.7 ], [ 5.15, 4.1 ], [ 5.15, 4.9 ], [ 0.7, 5.1 ] ], tip = [ [ 4.2, 2.6 ], [ 5.17, 4.1 ], [ 5.17, 4.92 ], [ 4.2, 4.97 ] ], can = [ [ 0.6, -4.7 ], [ 2.1, -3.5 ], [ 2.1, -3.15 ], [ 0.6, -3.3 ] ];
	for (const f of [ p => p, mirrored ]) { b.add(plate(f(wing), 0.14, Y - 0.12), GREY).add(plate(f(tip), 0.15, Y - 0.12), SAFFRON).add(plate(f(can), 0.07, Y + 0.3), LIGHT); }
	const fin = new THREE.ExtrudeGeometry(new THREE.Shape([ [ 2.4, 0 ], [ 4.9, 2.7 ], [ 6, 2.7 ], [ 6.1, 0 ] ].map(p => new THREE.Vector2(...p))), { depth: 0.12, bevelEnabled: false }); fin.rotateY(-Math.PI / 2); fin.translate(0.06, Y + 0.72, 0); b.add(fin, GREY);
	const top = new THREE.ExtrudeGeometry(new THREE.Shape([ [ 4.12, 1.86 ], [ 4.9, 2.72 ], [ 6.02, 2.72 ], [ 6.04, 1.86 ] ].map(p => new THREE.Vector2(...p))), { depth: 0.16, bevelEnabled: false }); top.rotateY(-Math.PI / 2); top.translate(0.08, Y + 0.72, 0); b.add(top, TEAL);
	// A paper kite on the fin: our mark.
	for (const s of [ -1, 1 ]) { b.box(0.03, 0.62, 0.62, SAFFRON, s * 0.09, Y + 1.75, 5.05, Math.PI / 4); b.box(0.035, 0.24, 0.24, "#fff4dc", s * 0.1, Y + 1.75, 5.05, Math.PI / 4); }
	b.tube(0.66, 0.5, 0.9, DARK, 0, Y + 0.05, 6.75, Math.PI / 2, 0, 0, 20); b.tube(0.46, 0.4, 0.1, "#1a1210", 0, Y + 0.05, 7.18, Math.PI / 2, 0, 0, 20);
	const hull = b.mesh(satin); body.add(hull);

	const glass = new THREE.Mesh(loft([ [ -5.2, 0.1, 0.08, Y + 0.48 ], [ -4.6, 0.38, 0.36, Y + 0.56 ], [ -3.8, 0.46, 0.56, Y + 0.6 ], [ -2.9, 0.44, 0.52, Y + 0.64 ], [ -2.2, 0.36, 0.26, Y + 0.68 ] ]), new THREE.MeshStandardMaterial({ color: "#2b4a58", roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.62 })); body.add(glass);
	// The pilot in the seat: helmet in the pilot's own colour, visor down, mask on.
	const pilot = new THREE.Group(), p = new Builder().round(0.56, 0.42, 0.32, 0.12, "#66713f", 0, Y + 0.4, -3.5).box(0.05, 0.42, 0.34, "#8b8458", -0.15, Y + 0.4, -3.5).box(0.05, 0.42, 0.34, "#8b8458", 0.15, Y + 0.4, -3.5).round(0.5, 0.62, 0.12, 0.05, "#23262a", 0, Y + 0.62, -3.2); pilot.add(p.mesh(matte, { cast: false })); body.add(pilot); pilot.visible = false; let hat = null;
	const seat = colour => { if (hat) { pilot.remove(hat); } hat = makeHelmet(colour, 0.2); hat.position.set(0, Y + 0.82, -3.66); pilot.add(hat); };

	const gear = new THREE.Group(), g = new Builder(), wheels = []; body.add(gear);
	for (const [ x, z ] of [ [ 0, -4.2 ], [ -1.5, 1.7 ], [ 1.5, 1.7 ] ]) { g.tube(0.08, 0.08, 1.2, "#e8ecee", x, 0.95, z); g.box(0.05, 0.6, 0.7, LIGHT, x * 1.12 + (x ? 0 : 0.3), 1.35, z + 0.2); }
	gear.add(g.mesh(satin));
	for (const [ x, z, r ] of [ [ 0, -4.2, 0.34 ], [ -1.5, 1.7, 0.42 ], [ 1.5, 1.7, 0.42 ] ]) { const w = new Builder(); w.tube(r, r, 0.26, "#1d1f22", 0, 0, 0, 0, 0, Math.PI / 2, 18).tube(r * 0.5, r * 0.5, 0.28, "#d9e0e3", 0, 0, 0, 0, 0, Math.PI / 2, 10); const m = w.mesh(matte); m.position.set(x, r, z); m.userData.r = r; gear.add(m); wheels.push(m); }

	const arms = [ -1, 1 ].map(s => { const m = new Builder(); m.tube(0.11, 0.11, 2.6, "#f3f3ee", 0, 0, 0, Math.PI / 2).add(new THREE.ConeGeometry(0.11, 0.4, 10), SAFFRON, 0, 0, -1.5, -Math.PI / 2).box(0.6, 0.03, 0.35, DARK, 0, 0, 1.1).box(0.03, 0.6, 0.35, DARK, 0, 0, 1.1).box(0.06, 0.3, 0.7, GREY, 0, 0.26, 0); const q = m.mesh(satin); q.position.set(s * 3.2, Y - 0.62, 2.2); body.add(q); return q; });

	// Engine glow: two soft cones.
	const flame = new THREE.Group(); flame.position.set(0, Y + 0.05, 7.15); body.add(flame);
	const fire = (r, l, c, o) => { const geo = new THREE.ConeGeometry(r, l, 16, 1, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, l / 2); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); flame.add(m); return m; };
	const f1 = fire(0.42, 4.2, "#ff8a3a", 0.5), f2 = fire(0.26, 2.4, "#cfe6ff", 0.9);

	// The five things that can be wrong.
	const c = new Builder(); c.tube(0.13, 0.17, 0.75, "#d8322b", 0, 0, -0.35, Math.PI / 2).box(0.04, 1.3, 0.3, "#d8322b", 0, -0.75, -0.2).box(0.05, 0.13, 0.22, "#fff4dc", 0, -0.5, -0.2).box(0.05, 0.13, 0.22, "#fff4dc", 0, -0.9, -0.2);
	const cover = c.mesh(matte); cover.position.set(0, Y - 0.12, -7.9); body.add(cover);
	const q = new Builder(); q.tube(0.05, 0.05, 1.7, "#dfe5e8", 0, 0, -0.85, Math.PI / 2, 0, 0, 8);                                       // the probe itself
	const probe = q.mesh(satin); probe.position.set(0, Y - 0.12, -7.85); body.add(probe);
	const t = new Builder(); t.box(0.17, 0.09, 1.15, "#ffcf33", 0, 0, 0).ring(0.2, 0.075, "#ffcf33", 0, 0, 0.7, Math.PI / 2, 0, 0).ring(0.22, 0.085, "#ffcf33", 0, 0, -0.75, Math.PI / 2, 0, 0.5, 4.6); const tool = t.mesh(satin); tool.position.set(1.1, Y - 0.32, -3.35); tool.rotation.set(0.12, 0.35, 0); body.add(tool);
	const hole = new Builder(); hole.box(0.02, 0.62, 1.0, "#17191c", 0, 0, 0).tube(0.05, 0.05, 0.8, "#d8463c", 0.03, 0.1, 0, Math.PI / 2, 0, 0, 6).tube(0.05, 0.05, 0.8, "#f2c14b", 0.03, -0.08, 0, Math.PI / 2, 0, 0, 6); const gap = hole.mesh(matte, { cast: false }); gap.position.set(0.985, Y + 0.12, 3.55); body.add(gap);
	const hinge = new THREE.Group(); hinge.position.set(1.0, Y + 0.45, 3.55); const pn = new Builder(); pn.box(0.04, 0.68, 1.06, LIGHT, 0.02, -0.34, 0).box(0.05, 0.07, 0.07, DARK, 0.03, -0.6, 0.35).box(0.05, 0.07, 0.07, DARK, 0.03, -0.6, -0.35).box(0.05, 0.05, 0.9, SAFFRON, 0.03, -0.3, 0); hinge.add(pn.mesh(satin)); body.add(hinge);
	const api = {
		kind: "cheel", root, body, glass, wheels, gear, arms, flame, pilot, seat, tips: [ 5.15, 1.85, 4.6 ], mid: 1.95, back: 20, nose: 7.9, surfaces() {},
		fault(id, time = 0) { cover.visible = id === "cover"; tool.visible = id === "tool"; gap.visible = id === "panel"; hinge.rotation.z = id === "panel" ? 1.2 + 0.3 * Math.sin(time * 5) : 0; cover.rotation.y = Math.sin(time * 3) * 0.15; const w = wheels[2]; w.scale.set(1, id === "tyre" ? 0.62 : 1, id === "tyre" ? 1.18 : 1); w.position.y = w.userData.r * (id === "tyre" ? 0.62 : 1); body.rotation.z = id === "tyre" ? -0.045 : 0; },
		glow(k, time) { const j = 0.9 + 0.1 * Math.sin(time * 61) + 0.06 * Math.sin(time * 97); flame.visible = k > 0.04; f1.scale.set(0.7 + k * 0.5, 0.7 + k * 0.5, Math.max(0.05, k * 1.25 * j)); f2.scale.set(0.8 + k * 0.4, 0.8 + k * 0.4, Math.max(0.05, k * j)); },
		wheelsOut(k) { gear.visible = k > 0.03; gear.position.y = (1 - k) * 1.3; gear.scale.y = 0.3 + 0.7 * k; }
	};
	api.fault(""); api.glow(0, 0); return api;
}
// A big slow transport plane, only seen landing while the tower waits.
export function makeTransport() {
	const b = new Builder(), W = "#eef0ee", T = "#17616b"; b.add(loft([ [ -15, 0.5, 0.5, -0.4 ], [ -13, 1.7, 1.7, -0.1 ], [ -9, 2.3, 2.3, 0 ], [ 6, 2.3, 2.3, 0 ], [ 13, 1.1, 1.2, 1 ], [ 16, 0.3, 0.4, 1.7 ] ], 18), W);
	b.box(34, 0.4, 3.6, W, 0, 2.3, -2).box(6, 0.42, 3.62, "#ef8a2c", 14.2, 2.3, -2).box(6, 0.42, 3.62, "#ef8a2c", -14.2, 2.3, -2).box(0.4, 6.4, 3.8, T, 0, 5, 13.6, -0.25).box(12, 0.3, 2.6, W, 0, 7.8, 14.6).box(4.68, 0.5, 14, "#ef8a2c", 0, 0.1, -1).box(2.6, 0.8, 1.2, "#17303c", 0, 1.1, -13.1, -0.5);
	const props = []; for (const x of [ -10.5, -5.5, 5.5, 10.5 ]) { b.pill(0.75, 2.6, "#c6ccce", x, 1.9, -3.2, Math.PI / 2); props.push([ x, 1.9, -5.4 ]); } for (const [ x, z ] of [ [ 0, -9.5 ], [ -2.4, 1 ], [ 2.4, 1 ] ]) { b.box(0.3, 1.6, 0.3, "#6d777b", x, -2.6, z).tube(0.7, 0.7, 0.7, "#22252a", x, -3.3, z, 0, 0, Math.PI / 2, 14); }
	const root = new THREE.Group(); root.add(b.mesh(satin)); root.userData.y = 4; const disc = new THREE.MeshBasicMaterial({ color: "#4d565a", transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
	for (const p of props) { const m = new THREE.Mesh(new THREE.CircleGeometry(2.2, 22), disc); m.position.set(...p); root.add(m); } root.visible = false; return root;
}
const TINT = { steady: "#ffffff", weaver: "#ffb347", diver: "#6fd0a0" };
export const tintDrone = (d, kind) => { if (d.userData.kind !== kind) { d.userData.kind = kind; const m = d.children[0]; m.material = m.material.clone(); m.material.color.set(TINT[kind]).multiplyScalar(kind === "steady" ? 1 : 2.1); } };
export function makeDrone() {
	const b = new Builder(); b.add(loft([ [ -2.6, 0.1, 0.1, 0 ], [ -1.6, 0.7, 0.5, 0 ], [ 0.6, 0.8, 0.5, 0 ], [ 2.6, 0.25, 0.25, 0 ] ], 12), "#3a3340");
	b.add(plate([ [ 0.3, -0.9 ], [ 6.5, 1.3 ], [ 6.5, 2 ], [ 0.3, 1.4 ] ], 0.14), "#4b4152").add(plate([ [ -0.3, 1.4 ], [ -6.5, 2 ], [ -6.5, 1.3 ], [ -0.3, -0.9 ] ], 0.14), "#4b4152");
	for (const s of [ -1, 1 ]) { b.box(0.1, 1.5, 0.9, "#c23a52", s * 6.45, 0.4, 1.7); b.box(0.09, 1.7, 0.7, "#4b4152", s * 0.9, 0.7, 2.5, 0, 0, -s * 0.6); }
	b.ball(0.36, "#ff3b3b", 0, -0.35, -1.9, 1, 10);
	const m = b.mesh(satin), root = new THREE.Group(); root.rotation.order = "YXZ"; root.add(m); root.scale.setScalar(2.4);
	const prop = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), new THREE.MeshBasicMaterial({ color: "#c9b8d6", transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); prop.position.z = 2.8; root.add(prop);
	return root;
}
export function makeRocket(colour = "#f3f3ee") { const b = new Builder(); b.tube(0.16, 0.16, 2.8, colour, 0, 0, 0, Math.PI / 2).add(new THREE.ConeGeometry(0.16, 0.5, 10), "#d8322b", 0, 0, -1.6, -Math.PI / 2).box(0.9, 0.04, 0.4, "#4a545e", 0, 0, 1.2).box(0.04, 0.9, 0.4, "#4a545e", 0, 0, 1.2); const r = new THREE.Group(); r.add(b.mesh(satin)); return r; }
