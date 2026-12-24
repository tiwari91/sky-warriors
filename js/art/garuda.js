// "Garuda": a big two-seat jet with two engines. The shape follows the published size of a real heavy fighter:
// 21.9 m long with the probe, 14.7 m wide, 6.4 m high. The mesh, the paint and the marks are our own.
// Nose towards minus z, wheels on y = 0.
import * as THREE from "three";
import { Builder, matte, satin as plain } from "./kit.js";
import { makeHelmet } from "./uniforms.js";

const GREY = "#8c9eab", TOP = "#788d9c", LIGHT = "#aebcc6", DARK = "#454f59", METAL = "#7d7468", BURNT = "#4b4442", SAFFRON = "#ef8a2c", TEAL = "#1c7f86", LINE = "#76878f";
// The paint: light that comes back from the ground, and on the big body thin lines where the plates meet.
const paint = lines => {
	const m = plain.clone(); m.onBeforeCompile = s => {
		s.vertexShader = "varying vec3 vO;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position;");
		s.fragmentShader = "varying vec3 vO;\nfloat seam(float d){ float w = fwidth(d); return (1. - smoothstep(.012, .012 + w * 1.4 + .006, abs(d))) * min(1., .03 / max(w, .001)); }\n" + s.fragmentShader
			.replace("#include <color_fragment>", "#include <color_fragment>\n" + (lines ? `float ax = abs(vO.x), k = 0.;
	for (int i = 0; i < 8; i++) { float z = i == 0 ? -8.3 : i == 1 ? -7.36 : i == 2 ? -5.95 : i == 3 ? -2.5 : i == 4 ? .1 : i == 5 ? 2.5 : i == 6 ? 4.6 : 6.9; k = max(k, seam(vO.z - z) * step(ax, 2.5)); }
	k = max(k, max(seam(ax - 3.35), max(seam(ax - 4.62), seam(ax - 6.05)))); k = max(k, (max(seam(vO.z - 2.75 - .72 * (ax - 2.45)), seam(vO.z - 4.3 - .34 * (ax - 2.45)))) * step(2.45, ax)); k = max(k, max(seam(ax - .62), seam(ax - 1.95)) * step(-1.9, vO.z)); k = max(k, max(seam(vO.y - 3.55), seam(vO.y - 4.95)) * step(3.4, vO.y) * step(3.6, vO.z));
	diffuseColor.rgb *= 1. - .42 * k;` : ""))
			.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nvec3 wn = inverseTransformDirection(normal, viewMatrix); totalEmissiveRadiance += diffuseColor.rgb * vec3(.30, .285, .25) * smoothstep(.25, -.85, wn.y);");
	}; m.customProgramCacheKey = () => "garuda" + lines; return m;
}, satin = paint(false), plates = paint(true);
export const SIZE = { nose: -10.9, tail: 11, half: 7.35, top: 6.4 };
// Turn the triangles round if the shape is inside out, then smooth it.
function close(pos, idx) {
	let v = 0; const P = i => [ pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2] ]; for (let i = 0; i < idx.length; i += 3) { const [ a, b, c ] = [ P(idx[i]), P(idx[i + 1]), P(idx[i + 2]) ]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
	if (v < 0) { for (let i = 0; i < idx.length; i += 3) { [ idx[i], idx[i + 1] ] = [ idx[i + 1], idx[i] ]; } }
	const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function skin(rings, cap = true) {
	const n = rings[0].length, pos = rings.flat(2), idx = []; for (let r = 0; r < rings.length - 1; r++) { for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); } }
	if (cap) { for (const r of [ 0, rings.length - 1 ]) { const o = pos.length / 3, c = [ 0, 1, 2 ].map(k => rings[r].reduce((s, p) => s + p[k], 0) / n); pos.push(...rings[r].flat(), ...c); for (let i = 0; i < n; i++) { const a = o + i, b = o + (i + 1) % n; if (r) { idx.push(a, o + n, b); } else { idx.push(a, b, o + n); } } } }
	return close(pos, idx);
}
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
// Rows of numbers, first number is z; soft values in between.
const along = rows => z => { let i = 0; while (i < rows.length - 2 && z > rows[i + 1][0]) { i++; } const a = rows[i], b = rows[i + 1], c = rows[Math.max(0, i - 1)], d = rows[Math.min(rows.length - 1, i + 2)], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a.slice(1).map((v, k) => { const p = v, q = b[k + 1], h = b[0] - a[0], m0 = i ? (q - c[k + 1]) / (b[0] - c[0]) * h : (q - p), m1 = d !== b ? (d[k + 1] - p) / (d[0] - a[0]) * h : (q - p), t2 = t * t, t3 = t2 * t; return Math.max(0.01, (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * q + (t3 - t2) * m1); }); };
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
// A wing piece between two ribs. rib: [ x, front z, back z, y, thickness ]. up: it stands (fins).
function wing(a, b, { up = false, blunt = 0 } = {}) {
	const rib = ([ x, f, r, y, t ]) => { const M = 9, o = []; const th = u => t * (1.9 * Math.sqrt(u) * (1 - u) + 0.04 + blunt * u); for (let i = 0; i <= M; i++) { const u = (1 - Math.cos(i / M * Math.PI)) / 2; o.push([ u, th(u) ]); } for (let i = M - 1; i > 0; i--) { const u = (1 - Math.cos(i / M * Math.PI)) / 2; o.push([ u, -th(u) * 0.75 ]); } return o.map(([ u, h ]) => up ? [ x + h, y, lerp(f, r, u) ] : [ x, y + h, lerp(f, r, u) ]); };
	return skin([ 0, 0.5, 1 ].map(t => rib(a.map((v, i) => lerp(v, b[i], t)))));
}
const flip = r => [ -r[0], ...r.slice(1) ];

export function makeGaruda() {
	const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = body.rotation.order = "YXZ";
	const b = new Builder(), both = f => { for (const s of [ 1, -1 ]) { f(s, r => s > 0 ? r : flip(r)); } };
	b.add(bodyShape(-9.95, -7.35, 14), DARK).add(bodyShape(-7.35, 10.95, 84), GREY).tube(0.045, 0.02, 0.98, "#dfe5e8", 0, 2.29, -10.4, -Math.PI / 2, 0, 0, 8);
	// Engines: square mouth in front, round pipe behind.
	both(s => {
		const EN = along([ [ -1.7, 0.56, 0.62, 1.86, 0.3 ], [ -0.4, 0.6, 0.66, 1.86, 0.34 ], [ 1.6, 0.68, 0.7, 1.9, 0.6 ], [ 3.6, 0.74, 0.74, 2.0, 0.92 ], [ 6.2, 0.72, 0.72, 2.12, 1 ], [ 7.7, 0.64, 0.64, 2.18, 1 ] ]), ring = (z, k = 1, dz = true) => { const [ rx, ry, y, q ] = EN(z), o = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, p = v => Math.sign(v) * Math.pow(Math.abs(v), q), yy = p(Math.sin(a)) * ry * k; o.push([ s * 1.32 + p(Math.cos(a)) * rx * k, y + yy, z - (dz ? yy * 0.55 * Math.max(0, 1 - (z + 1.7) / 1.6) : 0) ]); } return o; };
		const rings = []; for (let i = 0; i <= 34; i++) { rings.push(ring(lerp(-1.7, 7.7, i / 34))); } b.add(skin(rings, false), GREY); const lip = ring(-1.7, 1.03), lip2 = ring(-1.45, 1.03); b.add(skin([ lip, lip2, ring(-1.45, 0.98), ring(-1.7, 0.95), lip ], false), SAFFRON);
		const deep = ring(-1.7, 0.96), back = ring(-0.7, 0.9); b.add(skin([ deep, back ]), "#121518"); b.add(skin([ ring(-1.69, 0.95), ring(-1.66, 0.94) ]), "#16191c");
		b.add(skin([ ring(5.6, 1.012), ring(7.1, 1.012) ], false), METAL).add(skin([ ring(7.0, 1.015), ring(7.72, 1.02) ], false), BURNT);
		for (let i = 0; i < 6; i++) { b.box(0.6, 0.02, 0.1, "#2b3136", s * 1.32, 1.2 + 0.01 * i, 0.35 + i * 0.2); }
	});
	// Wings with a separate flap, canards, tails, fins.
	const flaps = [], canards = [], tails = [];
	both((s, m) => {
		const R = [ 2.45, 0.7, 6.2, 2.6, 0.15 ], K = [ 5.05, 3.06, 6.42, 2.56, 0.12 ], T = [ 7.12, 4.95, 6.6, 2.53, 0.075 ], cut = (r, d) => [ r[0], r[1], r[2] - d, r[3], r[4] ];
		b.add(wing(m(cut(R, 1.0)), m(cut(K, 0.92)), { blunt: 0.25 }), TOP).add(wing(m(K), m(T)), TOP).add(wing(m([ 6.4, 4.31, 6.55, 2.541, 0.09 ]), m([ 7.13, 4.95, 6.62, 2.531, 0.079 ])), SAFFRON);
		// Rail on the wing tip.
		b.tube(0.07, 0.07, 3.0, LIGHT, s * 7.2, 2.53, 5.5, Math.PI / 2, 0, 0, 8);
		const f = new Builder(); f.add(wing(m([ 2.45, 0, 1.0, 0, 0.055 ]), m([ 5.05, 0.22, 1.14, -0.04, 0.045 ])), LIGHT); const fl = new THREE.Group(); fl.add(f.mesh(satin)); fl.position.set(0, 2.6, 5.2); body.add(fl); flaps.push(fl);
		const c = new Builder(); c.add(wing(m([ 0, -0.75, 0.85, 0, 0.07 ]), m([ 1.72, 1.1, 1.62, 0, 0.03 ])), LIGHT); const cg = new THREE.Group(); cg.add(c.mesh(satin)); cg.position.set(s * 1.52, 2.74, -1.95); body.add(cg); canards.push(cg);
		const t = new Builder(); t.add(wing(m([ 0, -1.3, 1.25, 0, 0.09 ]), m([ 2.75, 1.2, 2.1, -0.06, 0.04 ])), TOP); const tg = new THREE.Group(); tg.add(t.mesh(satin)); tg.position.set(s * 2.18, 2.38, 7.45); body.add(tg); tails.push(tg);
		const x = s * 2.2; b.add(wing([ x, 4.0, 7.75, 2.62, 0.09 ], [ x, 7.0, 8.55, 5.75, 0.05 ], { up: true }), GREY).add(wing([ x, 7.0, 8.55, 5.75, 0.05 ], [ x, 7.75, 8.6, 6.36, 0.04 ], { up: true }), TEAL).add(wing([ x, 5.5, 7.4, 2.4, 0.05 ], [ x, 6.1, 7.2, 1.55, 0.03 ], { up: true }), LINE);
		for (const e of [ -1, 1 ]) { b.box(0.02, 0.78, 0.78, SAFFRON, x + e * 0.085, 4.55, 7.05, Math.PI / 4).box(0.026, 0.3, 0.3, "#fff4dc", x + e * 0.09, 4.55, 7.05, Math.PI / 4); }
		b.box(0.05, 0.1, 6.4, LINE, s * 1.9, 2.83, 2.6);
		b.box(0.14, 0.42, 1.5, LIGHT, s * 4.35, 2.28, 4.1).box(0.14, 0.36, 1.4, LIGHT, s * 5.75, 2.3, 4.9);
	});
	// Hump behind the cockpit.
	b.box(0.16, 0.16, 0.5, DARK, 0.32, 3.42, -6.75);
	const mesh = b.mesh(plates); body.add(mesh);

	// Long bubble for two.
	const dome = (z0, z1, k) => { const C = along([ [ -7.0, 0.12, 0.1, 3.18 ], [ -6.3, 0.42, 0.5, 3.24 ], [ -5.4, 0.55, 0.86, 3.28 ], [ -4.4, 0.6, 0.98, 3.34 ], [ -3.4, 0.56, 0.86, 3.44 ], [ -2.6, 0.42, 0.5, 3.6 ] ]), r = []; for (let i = 0; i <= 18; i++) { const z = lerp(z0, z1, i / 18), [ rx, ry, y ] = C(z), o = []; for (let a = 0; a < 24; a++) { const q = a / 24 * Math.PI * 2; o.push([ Math.cos(q) * rx * k, y + Math.sin(q) * ry * (Math.sin(q) > 0 ? k : 0.4), z ]); } r.push(o); } return skin(r, false); };
	const glass = new THREE.Mesh(dome(-7, -2.6, 1), new THREE.MeshStandardMaterial({ color: "#35596a", roughness: 0.06, metalness: 0.55, transparent: true, opacity: 0.42, depthWrite: false })); glass.renderOrder = 2; body.add(glass);
	const fr = new Builder(); for (const z of [ -6.25, -4.55, -2.75 ]) { fr.add(dome(z - 0.05, z + 0.05, 1.015), DARK); } body.add(fr.mesh(satin, { cast: false }));
	const crew = [ [ -5.35, 3.44 ], [ -3.85, 3.62 ] ].map(([ z, y ]) => { const g = new THREE.Group(), p = new Builder().round(0.56, 0.46, 0.32, 0.12, "#66713f", 0, y, z).box(0.05, 0.46, 0.34, "#8b8458", -0.15, y, z).box(0.05, 0.46, 0.34, "#8b8458", 0.15, y, z).round(0.5, 0.74, 0.12, 0.05, "#23262a", 0, y + 0.2, z + 0.28).box(0.7, 0.12, 0.3, "#1d2226", 0, y - 0.02, z - 0.75); g.add(p.mesh(matte, { cast: false })); g.userData = { y: y + 0.42, z: z - 0.14, hat: null }; body.add(g); return g; });
	const hatOn = (g, colour) => { const u = g.userData; if (u.hat) { g.remove(u.hat); } u.hat = makeHelmet(colour, 0.2); u.hat.position.set(0, u.y, u.z); g.add(u.hat); };
	hatOn(crew[1], "#e8c33a"); const pilot = { get visible() { return crew[0].visible; }, set visible(v) { crew.forEach(c => { c.visible = v; }); } }; pilot.visible = false;

	// Airbrake: a plate on the back that opens up.
	const brake = new THREE.Group(); brake.position.set(0, 3.93, -2.05); const bk = new Builder().round(0.86, 0.07, 2.5, 0.03, LIGHT, 0, 0, 1.25).box(0.5, 0.05, 1.9, SAFFRON, 0, -0.05, 1.3); brake.add(bk.mesh(satin)); body.add(brake); const well = new Builder().box(0.8, 0.05, 2.3, "#1b1e21", 0, 3.77, -0.85, 0.14).tube(0.05, 0.05, 1.0, "#d5dadd", 0, 3.95, -0.7, 0.7).mesh(matte, { cast: false }); body.add(well);

	// Wheels that fold into the body.
	const gear = new THREE.Group(), legs = [], wheels = []; body.add(gear);
	for (const [ x, z, r, w ] of [ [ 0, -3.9, 0.36, 0.2 ], [ -2.16, 2.05, 0.52, 0.34 ], [ 2.16, 2.05, 0.52, 0.34 ] ]) {
		const leg = new THREE.Group(), g = new Builder(), h = x ? 2.35 : 2.2; leg.position.set(x, h, z); g.tube(0.1, 0.08, h - r, "#e8ecee", 0, (r - h) / 2, 0).tube(0.05, 0.05, 1.2, "#cfd6da", 0, -0.75, x ? -0.35 : 0.4, x ? -0.55 : 0.55); g.box(0.05, 0.95, 0.9, LIGHT, x ? Math.sign(x) * 0.42 : 0.34, -0.5, 0.1); leg.add(g.mesh(satin)); gear.add(leg); legs.push(leg);
		const q = new Builder(), tyre = o => q.tube(r, r, w, "#1d1f22", o, 0, 0, 0, 0, Math.PI / 2, 22).tube(r * 0.52, r * 0.52, w + 0.03, "#d9e0e3", o, 0, 0, 0, 0, Math.PI / 2, 12); if (x) { tyre(Math.sign(x) * 0.12); } else { tyre(-0.17); tyre(0.17); } const m = q.mesh(matte); m.position.y = r - h; m.userData.r = r; leg.add(m); wheels.push(m);
	}

	// Rockets: two live ones near the camera side and more for show.
	const rocket = () => { const m = new Builder(); m.tube(0.11, 0.11, 3.0, "#f3f3ee", 0, 0, 0, Math.PI / 2).add(new THREE.ConeGeometry(0.11, 0.42, 10), SAFFRON, 0, 0, -1.7, -Math.PI / 2).box(0.62, 0.03, 0.4, DARK, 0, 0, 1.25).box(0.03, 0.62, 0.4, DARK, 0, 0, 1.25).box(0.5, 0.03, 0.25, DARK, 0, 0, -0.5).box(0.03, 0.5, 0.25, DARK, 0, 0, -0.5); return m.mesh(satin); };
	const hang = (x, y, z) => { const r = rocket(); r.position.set(x, y, z); body.add(r); return r; }, arms = [ -1, 1 ].map(s => hang(s * 4.35, 2.0, 3.9)); for (const s of [ -1, 1 ]) { hang(s * 5.75, 2.06, 4.7); hang(s * 7.2, 2.4, 5.2); } hang(0, 2.0, 0.6);

	// Nozzles that move, with a fire in each.
	const nozzles = [ -1, 1 ].map(s => {
		const n = new THREE.Group(); n.position.set(s * 1.32, 2.18, 7.7); body.add(n); const q = new Builder(), N = 16, petal = (z, r) => Array.from({ length: 32 }, (_, i) => { const a = i / 32 * Math.PI * 2, k = r * (i % 2 ? 1 : 0.965); return [ Math.cos(a) * k, Math.sin(a) * k, z ]; });
		q.add(skin([ petal(0, 0.63), petal(0.5, 0.62), petal(1.05, 0.52), petal(1.45, 0.45) ], false), "#5d554f").add(skin([ petal(1.45, 0.45), petal(1.42, 0.41), petal(0.6, 0.46), petal(0.1, 0.44) ], false).scale(1, 1, 1), "#2a2422"); for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; q.box(0.035, 0.035, 0.5, "#8f8378", Math.cos(a) * 0.622, Math.sin(a) * 0.622, 0.25, 0, 0, a); } q.tube(0.43, 0.43, 0.05, "#1a1210", 0, 0, 0.25, Math.PI / 2, 0, 0, 20); const m = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide })); n.add(m);
		const flame = new THREE.Group(); flame.position.z = 1.35; n.add(flame); const fire = (r, l, c, o) => { const geo = new THREE.ConeGeometry(r, l, 16, 1, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, l / 2); const e = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); flame.add(e); return e; }; n.userData = { flame, f1: fire(0.42, 5.4, "#ff8a3a", 0.5), f2: fire(0.27, 3.2, "#cfe6ff", 0.9) }; return n;
	});

	// The things that can be wrong.
	const c = new Builder().tube(0.13, 0.17, 0.75, "#d8322b", 0, 0, -0.35, Math.PI / 2).box(0.04, 1.3, 0.3, "#d8322b", 0, -0.75, -0.2).box(0.05, 0.13, 0.22, "#fff4dc", 0, -0.5, -0.2).box(0.05, 0.13, 0.22, "#fff4dc", 0, -0.9, -0.2), cover = c.mesh(matte); cover.position.set(0, 2.29, -10.35); body.add(cover);
	const t = new Builder().box(0.17, 0.09, 1.15, "#ffcf33", 0, 0, 0).ring(0.2, 0.075, "#ffcf33", 0, 0, 0.7, Math.PI / 2, 0, 0).ring(0.22, 0.085, "#ffcf33", 0, 0, -0.75, Math.PI / 2, 0, 0.5, 4.6), tool = t.mesh(satin); tool.position.set(1.35, 1.5, -1.85); tool.rotation.set(0.12, 0.35, 0); body.add(tool);
	const hole = new Builder().box(0.03, 0.62, 1.0, "#17191c", 0, 0, 0).tube(0.05, 0.05, 0.8, "#d8463c", 0.03, 0.1, 0, Math.PI / 2, 0, 0, 6).tube(0.05, 0.05, 0.8, "#f2c14b", 0.03, -0.08, 0, Math.PI / 2, 0, 0, 6), gap = hole.mesh(matte, { cast: false }); gap.position.set(1.95, 1.86, 0.6); body.add(gap);
	const hinge = new THREE.Group(); hinge.position.set(1.975, 2.19, 0.6); hinge.add(new Builder().box(0.04, 0.68, 1.06, LIGHT, 0.02, -0.34, 0).box(0.05, 0.07, 0.07, DARK, 0.03, -0.6, 0.35).box(0.05, 0.07, 0.07, DARK, 0.03, -0.6, -0.35).box(0.05, 0.05, 0.9, SAFFRON, 0.03, -0.3, 0).mesh(satin)); body.add(hinge);
	const move = { flap: 0, brake: 0, nx: 0, ny: 0, pitch: 0, roll: 0 };
	const api = {
		kind: "garuda", root, body, glass, wheels, gear, arms, pilot, nozzles, move, tips: [ 7.2, 2.53, 6.6 ], mid: 2.5, back: 30, nose: 10.9,
		seat: colour => hatOn(crew[0], colour),
		fault(id, time = 0) { cover.visible = id === "cover"; tool.visible = id === "tool"; gap.visible = id === "panel"; hinge.rotation.z = id === "panel" ? 1.2 + 0.3 * Math.sin(time * 5) : 0; cover.rotation.y = Math.sin(time * 3) * 0.15; const w = wheels[2], soft = id === "tyre"; w.scale.set(1, soft ? 0.62 : 1, soft ? 1.18 : 1); w.position.y = w.userData.r * (soft ? 0.62 : 1) - 2.35; body.rotation.z = soft ? -0.035 : 0; },
		glow(k, time) { nozzles.forEach((n, i) => { const u = n.userData, j = 0.9 + 0.1 * Math.sin(time * 61 + i * 2) + 0.06 * Math.sin(time * 97 + i); u.flame.visible = k > 0.04; u.f1.scale.set(0.7 + k * 0.5, 0.7 + k * 0.5, Math.max(0.05, k * 1.25 * j)); u.f2.scale.set(0.8 + k * 0.4, 0.8 + k * 0.4, Math.max(0.05, k * j)); }); },
		wheelsOut(k) { gear.visible = k > 0.03; const a = (1 - ease(k)) * 1.62; legs[0].rotation.x = a; legs[1].rotation.x = legs[2].rotation.x = -a; },
		// Moving parts, all from 0 to 1 (steering from minus 1 to 1).
		surfaces({ flap = 0, brake: br = 0, pitch = 0, roll = 0, yaw = 0 }) { flaps.forEach((f, i) => { f.rotation.x = flap * 0.6 + (i ? -roll : roll) * 0.22; }); canards.forEach(q => { q.rotation.x = pitch * 0.35 + flap * 0.14; }); tails.forEach((q, i) => { q.rotation.x = -pitch * 0.32 + (i ? -roll : roll) * 0.16; }); brake.rotation.x = 0.14 - br * 0.95; well.visible = br > 0.02; nozzles.forEach((n, i) => { n.rotation.x = pitch * 0.26; n.rotation.y = -yaw * 0.26 + (i ? 0.03 : -0.03); }); }
	};
	api.fault(""); api.glow(0, 0); api.surfaces({}); return api;
}
