// Shapes and parts that all jets share: smooth bodies, wings, wheels, pilots, engine fire, and the things that can be wrong.
// Every jet looks towards minus z and has its wheels on y = 0. The shapes follow published sizes. The meshes and the paint are our own.
import * as THREE from "three";
import { Builder, matte, satin as plain } from "./kit.js";
import { makeHelmet } from "./uniforms.js";

export const SAFFRON = "#ef8a2c", CREAM = "#fff4dc";
const num = v => Number(v).toFixed(3);
// The paint. z: lines around the body where plates meet (only inside |x| < wide). x: lines along it. more: extra lines in GLSL, they raise "k".
// top and low: how dark the upper side and how light the lower side is. patch: soft darker areas on the upper side.
export function paint({ key, z = [], x = [], wide = 2, more = "", top = 0.94, low = 1.06, patch = 0, rough = 0.42 }) {
	const m = plain.clone(); m.roughness = rough; m.onBeforeCompile = s => {
		s.vertexShader = "varying vec3 vO, vU;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position; vU = normal;");
		s.fragmentShader = "varying vec3 vO, vU;\nfloat seam(float d){ float w = fwidth(d); return (1. - smoothstep(.012, .012 + w * 1.4 + .006, abs(d))) * min(1., .03 / max(w, .001)); }\n" + s.fragmentShader
			.replace("#include <color_fragment>", `#include <color_fragment>
	float ax = abs(vO.x), k = 0., upper = smoothstep(-.25, .3, normalize(vU).y);
	${z.map(v => `k = max(k, seam(vO.z - ${num(v)}) * step(ax, ${num(wide)}));`).join("\n\t")}
	${x.map(v => `k = max(k, seam(ax - ${num(v)}));`).join("\n\t")}
	${more}
	float spots = sin(vO.z * .82 + sin(vO.x * 1.05) * 1.5 + 1.1) + sin(vO.x * 1.25 - vO.z * .43 + vO.y * .9 + 2.2);
	diffuseColor.rgb *= mix(${num(low)}, ${num(top)}, upper) * (1. - ${num(patch)} * upper * smoothstep(.12, .3, spots)) * (1. - .32 * k);`)
			.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nvec3 wn = inverseTransformDirection(normal, viewMatrix); totalEmissiveRadiance += diffuseColor.rgb * vec3(.30, .285, .25) * smoothstep(.25, -.85, wn.y);");
	}; m.customProgramCacheKey = () => "jet " + key; return m;
}
export const satin = paint({ key: "plain", top: 1, low: 1 }), toned = paint({ key: "toned", top: 0.88, low: 1.1 });
export const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
export const flip = r => [ -r[0], ...r.slice(1) ];
export const both = f => { for (const s of [ 1, -1 ]) { f(s, r => s > 0 ? r : flip(r)); } };

// Turn the triangles round if the shape is inside out, then smooth it.
export function close(pos, idx) {
	let v = 0; const P = i => [ pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2] ]; for (let i = 0; i < idx.length; i += 3) { const [ a, b, c ] = [ P(idx[i]), P(idx[i + 1]), P(idx[i + 2]) ]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
	if (v < 0) { for (let i = 0; i < idx.length; i += 3) { [ idx[i], idx[i + 1] ] = [ idx[i + 1], idx[i] ]; } }
	const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function skin(rings, cap = true) {
	const n = rings[0].length, pos = rings.flat(2), idx = []; for (let r = 0; r < rings.length - 1; r++) { for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); } }
	if (cap) { for (const r of [ 0, rings.length - 1 ]) { const o = pos.length / 3, c = [ 0, 1, 2 ].map(k => rings[r].reduce((s, p) => s + p[k], 0) / n); pos.push(...rings[r].flat(), ...c); for (let i = 0; i < n; i++) { const a = o + i, b = o + (i + 1) % n; if (r) { idx.push(a, o + n, b); } else { idx.push(a, b, o + n); } } } }
	return close(pos, idx);
}
// Rows of numbers, first number is z; soft values in between.
export const along = rows => z => { let i = 0; while (i < rows.length - 2 && z > rows[i + 1][0]) { i++; } const a = rows[i], b = rows[i + 1], c = rows[Math.max(0, i - 1)], d = rows[Math.min(rows.length - 1, i + 2)], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a.slice(1).map((v, k) => { const p = v, q = b[k + 1], h = b[0] - a[0], m0 = i ? (q - c[k + 1]) / (b[0] - c[0]) * h : (q - p), m1 = d !== b ? (d[k + 1] - p) / (d[0] - a[0]) * h : (q - p), t2 = t * t, t3 = t2 * t; return Math.max(0.01, (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * q + (t3 - t2) * m1); }); };
// A long body. rows: [ z, half width, height above and below the middle, y of the middle, roundness (1 round, smaller is square) ].
// x: how far to the side. rake: the front lip leans back towards the bottom by this much per metre, fading out over "fade" metres.
export function barrel(rows, z0, z1, n, { x = 0, k = 1, cap = true, seg = 32, rake = 0, fade = 1.5 } = {}) {
	const R = along(rows), rings = [], pw = (v, q) => Math.sign(v) * Math.pow(Math.abs(v), q); for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), [ rx, up, dn, y, q ] = R(z), o = [], f = rake * Math.max(0, 1 - (z - rows[0][0]) / fade); for (let a = 0; a < seg; a++) { const t = a / seg * Math.PI * 2, s = pw(Math.sin(t), q), yy = s * (s > 0 ? up : dn) * k; o.push([ x + pw(Math.cos(t), q) * rx * k, y + yy, z - yy * f ]); } rings.push(o); }
	return skin(rings, cap);
}
// An open air intake: lip, dark inside.
export function mouth(b, rows, colour, lip, opt) {
	const z = rows[0][0]; b.add(barrel(rows, z, rows[rows.length - 1][0], 26, { ...opt, cap: false }), colour).add(barrel(rows, z - 0.015, z + 0.13, 2, { ...opt, k: 1.025, cap: false }), lip);
	const inner = rows.map(r => r[0] === z ? r : [ ...r.slice(0, 1), rows[0][1], rows[0][2], rows[0][3], rows[0][4], rows[0][5] ]); b.add(barrel(inner, z + 0.04, z + 0.06, 1, { ...opt, k: 0.96 }), "#121518");
}
// A wing piece between two ribs. rib: [ x, front z, back z, y, thickness ]. up: it stands (fins).
export function wing(a, b, { up = false, blunt = 0 } = {}) {
	const rib = ([ x, f, r, y, t ]) => { const M = 9, o = []; const th = u => t * (1.9 * Math.sqrt(u) * (1 - u) + 0.04 + blunt * u); for (let i = 0; i <= M; i++) { const u = (1 - Math.cos(i / M * Math.PI)) / 2; o.push([ u, th(u) ]); } for (let i = M - 1; i > 0; i--) { const u = (1 - Math.cos(i / M * Math.PI)) / 2; o.push([ u, -th(u) * 0.75 ]); } return o.map(([ u, h ]) => up ? [ x + h, y, lerp(f, r, u) ] : [ x, y + h, lerp(f, r, u) ]); };
	return skin([ 0, 0.5, 1 ].map(t => rib(a.map((v, i) => lerp(v, b[i], t)))));
}
// A part that turns about its own place: flap, tail, small front wing. ribs are measured from [ x, y, z ].
// sweep: how far the hinge leans back, in metres per metre to the right.
export function moving(body, colour, [ x, y, z, sweep = 0 ], ...pairs) { const b = new Builder(), a = Math.atan(sweep); for (const [ r0, r1, o ] of pairs) { b.add(wing(r0, r1, o).rotateY(a), colour); } const g = new THREE.Group(); g.rotation.order = "YXZ"; g.rotation.y = -a; g.add(b.mesh(toned)); g.position.set(x, y, z); body.add(g); return g; }
// Our mark, a paper kite, on both sides of a fin.
export const kite = (b, x, y, z, s = 0.6, out = 0.08) => { for (const e of [ -1, 1 ]) { b.box(0.02, s, s, SAFFRON, x + e * out, y, z, Math.PI / 4).box(0.026, s * 0.38, s * 0.38, CREAM, x + e * (out + 0.005), y, z, Math.PI / 4); } };
// A jet that only stands there: everything in one piece, cheap to draw.
export function asleep(j) { j.root.updateMatrixWorld(true); const b = new Builder(), root = new THREE.Group(), show = m => !m || m.visible && show(m.parent); root.rotation.order = "YXZ"; j.root.traverse(m => { if (m.isMesh && show(m)) { if (m.geometry.attributes.color) { b.parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); } else if (!m.material.blending || m.material.blending === THREE.NormalBlending) { const g = new THREE.Mesh(m.geometry, m.material); g.renderOrder = m.renderOrder; root.add(g); } } }); root.add(b.mesh(toned)); return root; }
export const frame = () => { const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = body.rotation.order = "YXZ"; return { root, body }; };

// Glass over the pilot. rows: [ z, half width, height, y ]. bars: where the metal frames are.
export function bubble(body, rows, bars, frameColour = "#454f59") {
	const C = along(rows), end = rows[rows.length - 1][0], dome = (z0, z1, k) => { const r = []; for (let i = 0; i <= 18; i++) { const z = lerp(z0, z1, i / 18), [ rx, ry, y ] = C(z), o = []; for (let a = 0; a < 24; a++) { const q = a / 24 * Math.PI * 2; o.push([ Math.cos(q) * rx * k, y + Math.sin(q) * ry * (Math.sin(q) > 0 ? k : 0.4), z ]); } r.push(o); } return skin(r, false); };
	const glass = new THREE.Mesh(dome(rows[0][0], end, 1), new THREE.MeshStandardMaterial({ color: "#35596a", roughness: 0.06, metalness: 0.55, transparent: true, opacity: 0.42, depthWrite: false })); glass.renderOrder = 2; body.add(glass);
	const fr = new Builder(); for (const z of bars) { fr.add(dome(z - 0.045, z + 0.045, 1.015), frameColour); } body.add(fr.mesh(satin, { cast: false })); return glass;
}
// Pilots in their seats. seats: [ z, y ]. The first one wears the player's helmet.
export function pilots(body, seats, second = "#e8c33a") {
	const crew = seats.map(([ z, y ]) => { const g = new THREE.Group(), p = new Builder().round(0.56, 0.46, 0.32, 0.12, "#66713f", 0, y, z).box(0.05, 0.46, 0.34, "#8b8458", -0.15, y, z).box(0.05, 0.46, 0.34, "#8b8458", 0.15, y, z).round(0.5, 0.74, 0.12, 0.05, "#23262a", 0, y + 0.2, z + 0.28).box(0.7, 0.12, 0.3, "#1d2226", 0, y - 0.02, z - 0.75); g.add(p.mesh(matte, { cast: false })); g.userData = { y: y + 0.42, z: z - 0.14, hat: null }; body.add(g); return g; });
	const hat = (g, colour) => { const u = g.userData; if (u.hat) { g.remove(u.hat); } u.hat = makeHelmet(colour, 0.2); u.hat.position.set(0, u.y, u.z); g.add(u.hat); }; if (crew[1]) { hat(crew[1], second); }
	const pilot = { alone: false, get visible() { return crew[0].visible; }, set visible(v) { crew.forEach((c, i) => { c.visible = v && !(i && this.alone); }); } }; pilot.visible = false; return { pilot, seat: colour => hat(crew[0], colour) };
}
// Wheels that fold away. rows: [ x, z, radius, width, height of the hinge ]. The nose wheel comes first, then left, then right.
export function wheelSet(body, rows, door, { twin = false, lean = 0 } = {}) {
	const gear = new THREE.Group(), legs = [], wheels = []; body.add(gear);
	for (const [ x, z, r, w, h, foot = 0 ] of rows) {
		const leg = new THREE.Group(), g = new Builder(), side = Math.sign(x), l = h - r; leg.position.set(x, h, z); g.tube(0.08, 0.1, Math.hypot(l, foot), "#e8ecee", side * foot / 2, -l / 2, 0, 0, 0, side * Math.atan2(foot, l)).tube(0.045, 0.045, l * 0.64, "#cfd6da", 0, -l * 0.42, x ? -0.3 : 0.32, x ? -0.55 : 0.55); g.box(0.05, l * 0.5, 0.8, door, x ? side * (0.3 + foot * 0.4) : 0.3, -l * 0.26, 0.1); leg.add(g.mesh(satin)); gear.add(leg); legs.push(leg);
		const q = new Builder(), tyre = o => q.tube(r, r, w, "#1d1f22", o, 0, 0, 0, 0, Math.PI / 2, 22).tube(r * 0.52, r * 0.52, w + 0.03, "#d9e0e3", o, 0, 0, 0, 0, Math.PI / 2, 12); if (x || !twin) { tyre(side * 0.12); } else { tyre(-0.17); tyre(0.17); } const m = q.mesh(matte); m.position.set(side * foot, r - h, 0); m.userData = { r, h }; leg.add(m); wheels.push(m);
	}
	return { gear, wheels, wheelsOut(k) { gear.visible = k > 0.03; const a = (1 - ease(k)) * 1.62; legs[0].rotation.x = a; legs[1].rotation.x = legs[2].rotation.x = -a; }, tyre(soft) { const w = wheels[2], u = w.userData; w.scale.set(1, soft ? 0.62 : 1, soft ? 1.18 : 1); w.position.y = u.r * (soft ? 0.62 : 1) - u.h; body.rotation.z = soft ? -(lean || 0.04) : 0; } };
}
export function rocket(body, x, y, z, l = 3, r = 0.11) { const m = new Builder(); m.tube(r, r, l, "#f3f3ee", 0, 0, 0, Math.PI / 2).add(new THREE.ConeGeometry(r, r * 3.8, 10), SAFFRON, 0, 0, -l / 2 - r * 1.8, -Math.PI / 2).box(r * 5.6, 0.03, 0.4, "#454f59", 0, 0, l * 0.42).box(0.03, r * 5.6, 0.4, "#454f59", 0, 0, l * 0.42).box(r * 4.5, 0.03, 0.25, "#454f59", 0, 0, -l / 6).box(0.03, r * 4.5, 0.25, "#454f59", 0, 0, -l / 6); const q = m.mesh(satin); q.position.set(x, y, z); body.add(q); return q; }

// Engine pipes with a fire in each. list: [ x, y, z ]. r: radius, l: length, hot: size of the fire.
export function pipes(body, list, { r = 0.6, l = 1.45, hot = 1, metal = "#5d554f" } = {}) {
	const groups = list.map(([ x, y, z ]) => {
		const n = new THREE.Group(); n.position.set(x, y, z); body.add(n); const q = new Builder(), N = 16, u = r / 0.63, petal = (z1, r1) => Array.from({ length: 32 }, (_, i) => { const a = i / 32 * Math.PI * 2, k = r1 * u * (i % 2 ? 1 : 0.965); return [ Math.cos(a) * k, Math.sin(a) * k, z1 * l / 1.45 ]; });
		q.add(skin([ petal(0, 0.63), petal(0.5, 0.62), petal(1.05, 0.52), petal(1.45, 0.45) ], false), metal).add(skin([ petal(1.45, 0.45), petal(1.42, 0.41), petal(0.6, 0.46), petal(0.1, 0.44) ], false), "#2a2422"); for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; q.box(0.035, 0.035, l * 0.34, "#8f8378", Math.cos(a) * r * 0.985, Math.sin(a) * r * 0.985, l * 0.17, 0, 0, a); } q.tube(r * 0.68, r * 0.68, 0.05, "#1a1210", 0, 0, l * 0.17, Math.PI / 2, 0, 0, 20); q.tube(r * 0.97, r * 0.97, 0.03, "#1a1210", 0, 0, 0.03, Math.PI / 2, 0, 0, 20); n.add(q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide })));
		const flame = new THREE.Group(); flame.position.z = l * 0.93; n.add(flame); const fire = (r1, l1, c, o) => { const geo = new THREE.ConeGeometry(r1, l1, 16, 1, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, l1 / 2); const e = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); flame.add(e); return e; }; n.userData = { flame, f1: fire(r * 0.67, 5.4 * hot, "#ff8a3a", 0.5), f2: fire(r * 0.43, 3.2 * hot, "#cfe6ff", 0.9) }; return n;
	});
	return { groups, glow(k, time) { groups.forEach((n, i) => { const u = n.userData, j = 0.9 + 0.1 * Math.sin(time * 61 + i * 2) + 0.06 * Math.sin(time * 97 + i); u.flame.visible = k > 0.04; u.f1.scale.set(0.7 + k * 0.5, 0.7 + k * 0.5, Math.max(0.05, k * 1.25 * j)); u.f2.scale.set(0.8 + k * 0.4, 0.8 + k * 0.4, Math.max(0.05, k * j)); }); } };
}
// The things that can be wrong: a cover on the probe, a spanner in the air intake, a loose panel, a soft tyre. (Oil has no part.)
export function faults(body, { cover: C, tool: T, panel: P }, tyre, colour) {
	const c = new Builder().tube(0.13, 0.17, 0.75, "#d8322b", 0, 0, -0.35, Math.PI / 2).box(0.04, 1.3, 0.3, "#d8322b", 0, -0.75, -0.2).box(0.05, 0.13, 0.22, CREAM, 0, -0.5, -0.2).box(0.05, 0.13, 0.22, CREAM, 0, -0.9, -0.2), cover = c.mesh(matte); cover.position.set(...C); body.add(cover);
	const t = new Builder().box(0.17, 0.09, 1.15, "#ffcf33", 0, 0, 0).ring(0.2, 0.075, "#ffcf33", 0, 0, 0.7, Math.PI / 2, 0, 0).ring(0.22, 0.085, "#ffcf33", 0, 0, -0.75, Math.PI / 2, 0, 0.5, 4.6), tool = t.mesh(satin); tool.position.set(...T); tool.rotation.set(0.12, 0.35, 0); body.add(tool);
	const hole = new Builder().box(0.03, 0.62, 1.0, "#17191c", 0, 0, 0).tube(0.05, 0.05, 0.8, "#d8463c", 0.03, 0.1, 0, Math.PI / 2, 0, 0, 6).tube(0.05, 0.05, 0.8, "#f2c14b", 0.03, -0.08, 0, Math.PI / 2, 0, 0, 6), gap = hole.mesh(matte, { cast: false }); gap.position.set(...P); body.add(gap);
	const hinge = new THREE.Group(); hinge.position.set(P[0] + 0.025, P[1] + 0.33, P[2]); hinge.add(new Builder().box(0.04, 0.68, 1.06, colour, 0.02, -0.34, 0).box(0.05, 0.07, 0.07, "#454f59", 0.03, -0.6, 0.35).box(0.05, 0.07, 0.07, "#454f59", 0.03, -0.6, -0.35).mesh(satin)); body.add(hinge);
	return (id, time = 0) => { cover.visible = id === "cover"; tool.visible = id === "tool"; gap.visible = id === "panel"; hinge.rotation.z = id === "panel" ? 1.2 + 0.3 * Math.sin(time * 5) : 0; cover.rotation.y = Math.sin(time * 3) * 0.15; tyre(id === "tyre"); };
}
// For the engine technician: at each place, what to look at, where to stand, where the camera is. In the jet's own metres, from tail to nose.
export const places = ({ oil, panel, wheel, tool, cover }) => { const off = (p, s, c) => [ p, [ p[0] + s[0], 0, p[2] + s[1] ], [ p[0] + c[0], p[1] + c[1], p[2] + c[2] ] ]; return [ ...oil.map(p => off(p, [ p[0] < 0 ? -1.43 : 1.43, 2.1 ], [ p[0] < 0 ? 0.62 : p[0] ? -0.62 : 1.2, 0.55, 6 ])), off(panel, [ 0.85, -1.35 ], [ 3.95, 0.15, 0.4 ]), off(wheel, [ 0.7, -1.35 ], [ 3.9, 0.7, 0.25 ]), off(tool, [ 1.28, -1.0 ], [ 1.18, 0.35, -4.7 ]), off(cover, [ 0.95, 0.9 ], [ 4.4, 0.1, -1.1 ]) ]; };
