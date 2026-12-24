// The other flying things: the transport plane, the drones, the rockets. The jets are in jets/.
import * as THREE from "three";
import { Builder, satin } from "./kit.js";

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

// A big slow transport plane, only seen landing while the tower waits.
export function makeTransport(gear = true) {
	const b = new Builder(), W = "#eef0ee", T = "#17616b"; b.add(loft([ [ -15, 0.5, 0.5, -0.4 ], [ -13, 1.7, 1.7, -0.1 ], [ -9, 2.3, 2.3, 0 ], [ 6, 2.3, 2.3, 0 ], [ 13, 1.1, 1.2, 1 ], [ 16, 0.3, 0.4, 1.7 ] ], 18), W);
	b.box(34, 0.4, 3.6, W, 0, 2.3, -2).box(6, 0.42, 3.62, "#ef8a2c", 14.2, 2.3, -2).box(6, 0.42, 3.62, "#ef8a2c", -14.2, 2.3, -2).box(0.4, 6.4, 3.8, T, 0, 5, 13.6, -0.25).box(12, 0.3, 2.6, W, 0, 7.8, 14.6).box(4.68, 0.5, 14, "#ef8a2c", 0, 0.1, -1).box(2.6, 0.8, 1.2, "#17303c", 0, 1.1, -13.1, -0.5);
	const props = []; for (const x of [ -10.5, -5.5, 5.5, 10.5 ]) { b.pill(0.75, 2.6, "#c6ccce", x, 1.9, -3.2, Math.PI / 2); props.push([ x, 1.9, -5.4 ]); } for (const [ x, z ] of gear ? [ [ 0, -9.5 ], [ -2.4, 1 ], [ 2.4, 1 ] ] : []) { b.box(0.3, 1.6, 0.3, "#6d777b", x, -2.6, z).tube(0.7, 0.7, 0.7, "#22252a", x, -3.3, z, 0, 0, Math.PI / 2, 14); }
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
