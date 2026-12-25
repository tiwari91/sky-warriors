// Clothes and equipment. All patches are our own: a paper kite for the base and one funny picture for each pilot.
import * as THREE from "three";
import { Builder, canvas, satin } from "./kit.js";
import { PLAIN, dressPlain } from "./family.js";

const OLIVE = "#66713f", OLIVE2 = "#586336", VEST = "#3f4630", WEB = "#8b8458", STEEL = "#c9ced2";
export const LIME = "#d4f02a", ORANGE = "#ff6a24", SILVER = "#e9eef0";
const suit = { sleeves: true, trousers: true };
const crew = { ...suit, vest2: LIME, glove: "#d9a441", shoe: "#8a5f38", toe: "#5e4025" };
export const CAST = {
	ops: { ...suit, h: 1.66, skin: "#b07a53", hair: "#1a120f", shirt: "#a4c6e8", shorts: "#1d2a44", shoe: "#17181a", style: "bun", locks: true, kit: "officer", tag: "M. SETHI", sidecap: true },
	arjun: { ...suit, h: 1.76, skin: "#9a6442", hair: "#1a1310", shirt: OLIVE, shorts: OLIVE, shoe: "#1b1b1a", glove: "#8d9176", style: "short", kit: "pilot", tag: "A. RAWAT", call: "THERMOS", patch: "flask", helmet: "#ef8a2c" },
	kavya: { ...suit, h: 1.66, skin: "#8c5a3a", hair: "#17110f", shirt: OLIVE, shorts: OLIVE, shoe: "#1b1b1a", glove: "#8d9176", style: "pony", locks: true, kit: "pilot", tag: "K. NAIR", call: "CARROM", patch: "striker", helmet: "#1fa39a" },
	tenzin: { ...suit, h: 1.7, skin: "#c08a60", hair: "#17110f", shirt: OLIVE, shorts: OLIVE, shoe: "#1b1b1a", glove: "#8d9176", style: "short", kit: "pilot", tag: "T. DORJE", call: "JALEBI", patch: "jalebi", helmet: "#c8372d" },
	wso: { ...suit, h: 1.68, skin: "#a87450", hair: "#1c1411", shirt: OLIVE, shorts: OLIVE, shoe: "#1b1b1a", glove: "#8d9176", style: "bun", locks: true, kit: "pilot", tag: "I. MENON", call: "RADAR", patch: "radar", helmet: "#e8c33a" },
	fuel: { ...crew, h: 1.76, skin: "#a9714b", hair: "#2a1c16", shirt: "#3c5876", shorts: "#3c5876", vest2: ORANGE, style: "turban", kit: "crew", neckEars: true, tag: "FUEL" },
	engine: { ...crew, h: 1.7, skin: "#94603f", hair: "#8f8b86", shirt: "#31475f", shorts: "#31475f", glove: "", style: "uncle", kit: "crew", ears: "#e0b02a", belt: true, tag: "ENGINE" },
	marshal: { ...crew, h: 1.72, skin: "#b57d55", hair: "#17110f", shirt: "#26354e", shorts: "#26354e", glove: ORANGE, style: "short", kit: "crew", ears: ORANGE, tag: "MARSHAL" },
	tower: { ...suit, h: 1.7, skin: "#9a6442", hair: "#1a1310", shirt: "#e6e2d4", shorts: "#3f4a5a", shoe: "#2a2420", vest2: LIME, style: "short", kit: "crew", ears: "#2b2f36", mic: true, tag: "TOWER" },
	guard: { ...crew, h: 1.72, skin: "#8c5a3a", hair: "#17110f", shirt: "#4a5560", shorts: "#4a5560", style: "cap", stripe: "#f2f2ee", kit: "crew", ears: ORANGE, tag: "ROAD" },
	hand: { ...crew, h: 1.7, skin: "#9a6442", hair: "#1a1310", shirt: "#4a5560", shorts: "#4a5560", vest2: ORANGE, style: "cap", stripe: "#f7c331", kit: "crew", ears: "#2b2f36", tag: "CARGO" }
};

const cache = new Map();
function picture(key, w, h, draw) { if (!cache.has(key)) { cache.set(key, new THREE.MeshStandardMaterial({ map: canvas(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); draw(g, W, H); }), roughness: 0.85, transparent: true })); } return cache.get(key); }
const round = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
function patchArt(g, kind, w) {
	const c = w / 2, disc = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); };
	disc(c - 2, "#fff4dc"); disc(c - 14, { flask: "#ef8a2c", striker: "#1a7f79", jalebi: "#8f2a24", radar: "#2b4a38", kite: "#1d5a70", bridge: "#5a3f7a" }[kind]);
	if (kind === "flask") { round(g, c - 26, c - 48, 52, 104, 14, "#fff4dc"); round(g, c - 18, c - 70, 36, 26, 6, "#c8372d"); round(g, c - 26, c - 12, 52, 22, 0, "#1d5a70"); g.strokeStyle = "#fff4dc"; g.lineWidth = 9; g.beginPath(); g.arc(c + 30, c - 6, 22, -1.4, 1.4); g.stroke(); }
	if (kind === "striker") { for (const [ x, y, r, k ] of [ [ -34, 26, 27, "#f7d04a" ], [ 36, -30, 20, "#c8372d" ], [ 32, 34, 20, "#23180f" ], [ -30, -36, 20, "#fff4dc" ] ]) { g.fillStyle = k; g.beginPath(); g.arc(c + x, c + y, r, 0, 7); g.fill(); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 4; g.beginPath(); g.arc(c + x, c + y, r * 0.6, 0, 7); g.stroke(); } }
	if (kind === "radar") { g.strokeStyle = "#e8c33a"; g.lineWidth = 6; for (const r of [ 24, 48, 72 ]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } g.fillStyle = "rgba(232,195,58,.55)"; g.beginPath(); g.moveTo(c, c); g.arc(c, c, 76, -1.4, -0.6); g.fill(); g.fillStyle = "#ff6a4a"; g.beginPath(); g.arc(c + 30, c - 44, 11, 0, 7); g.fill(); }
	if (kind === "jalebi") { g.strokeStyle = "#ffa92a"; g.lineWidth = 15; g.lineCap = "round"; g.beginPath(); for (let a = 0; a < 17; a += 0.15) { const r = 6 + a * 3.9; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.stroke(); }
	if (kind === "kite") { g.fillStyle = "#ef8a2c"; g.beginPath(); g.moveTo(c, c - 66); g.lineTo(c + 46, c - 8); g.lineTo(c, c + 50); g.lineTo(c - 46, c - 8); g.fill(); g.strokeStyle = "#fff4dc"; g.lineWidth = 6; g.beginPath(); g.moveTo(c, c - 66); g.lineTo(c, c + 50); g.moveTo(c - 46, c - 8); g.lineTo(c + 46, c - 8); g.moveTo(c, c + 50); g.quadraticCurveTo(c + 30, c + 64, c + 6, c + 90); g.stroke(); }
}
const patch = (kind, size) => new THREE.Mesh(new THREE.CircleGeometry(size / 2, 24), picture(kind, 256, 256, (g, w) => patchArt(g, kind, w)));
const strip = (text, w, h, bg = "#23281a", fg = "#f2ead0") => new THREE.Mesh(new THREE.PlaneGeometry(w, h), picture(text + bg, 512, Math.round(512 * h / w), (g, W, H) => { round(g, 0, 0, W, H, 14, bg); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, H - 18); g.fillStyle = fg; g.font = `900 ${H * 0.62}px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, H * 0.54, W - 40); }));

// Helmet with dark visor and oxygen mask. Looks along minus z. r: radius of the head inside.
export function makeHelmet(colour, r) {
	const b = new Builder(), k = r * 1.16;
	b.add(new THREE.SphereGeometry(k, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.66), colour, 0, 0, 0, 0.32, 0, 0, [ 0.96, 1.02, 1.08 ]).add(new THREE.TorusGeometry(k * 0.86, k * 0.07, 8, 24), "#23262a", 0, -k * 0.42, k * 0.16, Math.PI / 2 + 0.3, 0, 0);
	b.add(new THREE.SphereGeometry(k * 1.05, 24, 10, Math.PI * 1.16, Math.PI * 0.68, Math.PI * 0.27, Math.PI * 0.28), "#11181f", 0, 0, 0, 0.04, 0, 0, [ 0.97, 1.02, 1.08 ]).box(k * 0.16, k * 0.3, k * 1.5, "#fff4dc", 0, k * 0.93, 0.02);
	for (const s of [ -1, 1 ]) { b.ball(k * 0.34, colour, s * k * 0.85, -k * 0.2, k * 0.12, [ 0.4, 1.1, 1 ], 12).ball(k * 0.12, "#23262a", s * k * 0.97, k * 0.12, -k * 0.1, [ 0.5, 1, 1 ], 8).box(k * 0.06, k * 0.1, k * 0.75, "#23262a", s * k * 0.72, -k * 0.36, -k * 0.6, 0, s * 0.55, 0); }
	b.round(k * 0.62, k * 0.62, k * 0.5, k * 0.2, "#4b5a50", 0, -k * 0.48, -k * 0.98, 0.25).ball(k * 0.17, "#23262a", 0, -k * 0.5, -k * 1.24, [ 1, 1, 0.5 ], 10).tube(k * 0.12, k * 0.1, k * 0.8, "#3a463e", k * 0.06, -k * 1.08, -k * 0.86, 0.35, 0, 0, 10);
	for (let i = 0; i < 4; i++) { b.ring(k * 0.12, k * 0.03, "#23262a", k * 0.06, -k * (0.82 + i * 0.17), -k * (0.95 - i * 0.055), Math.PI / 2 + 0.35); }
	const root = new THREE.Group(); root.add(b.mesh(satin)); return root;
}

// The shape of the upper body: [height, radius] from the hem to the neck. Everything on it is laid on this surface.
const SHAPE = [ [ -0.05, 0.98 ], [ 0.12, 0.96 ], [ 0.3, 0.97 ], [ 0.5, 1.05 ], [ 0.68, 1.1 ], [ 0.8, 1.06 ], [ 0.9, 0.9 ], [ 0.97, 0.66 ], [ 1.02, 0.38 ] ];
const curve = new THREE.CatmullRomCurve3(SHAPE.map(([ y, r ]) => new THREE.Vector3(r, y * 2.55, 0))), SX = 1.13, SZ = 0.82;
function surface(T, wide) {
	const P = new THREE.Vector3(), N = new THREE.Vector3(), k = T / 2.55, len = curve.getLength() * k;
	// a: angle from the front, plus is the right hand side. s: 0 hem to 1 neck. off: metres above the cloth.
	const at = (a, s, off = 0) => { const u = Math.min(1, Math.max(0, s)); curve.getPointAt(u, P); curve.getTangentAt(u, N); const n = Math.hypot(N.x, N.y), r = P.x * wide + off * N.y / n, y = P.y * k - off * N.x / n; return new THREE.Vector3(Math.sin(a) * r * SX, y, -Math.cos(a) * r * SZ); };
	const lay = (g, a0, s0, off) => { const p = g.attributes.position, r = at(Math.PI / 2, s0).x / SX; for (let i = 0; i < p.count; i++) { const q = at(a0 - p.getX(i) / r, s0 + p.getY(i) / len, off + p.getZ(i)); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; };
	const shell = (s0, s1, off) => { const pts = []; for (let i = 0; i <= 16; i++) { const q = at(Math.PI / 2, s0 + (s1 - s0) * i / 16, off); pts.push(new THREE.Vector2(q.x / SX, q.y)); } const q = at(Math.PI / 2, s0, -0.004); pts.unshift(new THREE.Vector2(q.x / SX, q.y)); const e = at(Math.PI / 2, s1, -0.004); pts.push(new THREE.Vector2(e.x / SX, e.y)); const g = new THREE.LatheGeometry(pts, 28); g.scale(SX, 1, SZ); return g; };
	const band = (a0, a1, s0, s1, w, off) => { const g = new THREE.BoxGeometry(w, 1, 0.006, 2, 14, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, s = s0 + (s1 - s0) * t, a = a0 + (a1 - a0) * t * t, r = at(Math.PI / 2, s).x / SX, q = at(a - p.getX(i) / r, s, off + p.getZ(i)); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; };
	return { at, lay, shell, band, len };
}
// Extra cloth on the body. b is the torso builder, wide the chest radius, T the height of the torso, H of the person.
export function dressTorso(b, c, H, T, wide) {
	const S = surface(T, wide), put = (g, col) => b.add(g, col), pi = Math.PI;
	const box = (w, h, d, col, a, s, off, r = 0.005) => { const q = S.at(a, s, off); b.round(w * H, h * H, d * H, r * H, col, q.x, q.y, q.z, 0, -a, 0); };
	const collar = col => { b.add(new THREE.TorusGeometry(H * 0.043, H * 0.013, 8, 20), col, 0, T * 1.03, 0, pi / 2 - 0.14); for (const s of [ -1, 1 ]) { put(S.lay(new THREE.BoxGeometry(H * 0.036, H * 0.036, 0.008, 3, 3, 1).rotateZ(s * 0.5), s * 0.42, 0.9, 0.012), col); } };
	put(S.shell(0, 1, 0), c.shirt);
	if (c.kit === "pilot") {
		const V = 0.014; collar(OLIVE2); put(S.shell(0.3, 0.86, V), VEST); put(S.shell(0.05, 0.12, 0.009), "#2c3022"); put(S.band(0, 0, 0.02, 0.88, H * 0.009, V + 0.004), STEEL); box(0.012, 0.024, 0.01, STEEL, 0, 0.86, V + 0.008, 0.003);
		for (const s of [ -1, 1 ]) {
			put(S.band(s * 0.62, s * pi / 2, 0.05, 0.86, H * 0.024, V + 0.004), WEB); put(S.band(pi - s * 0.5, pi - s * pi / 2, 0.05, 0.86, H * 0.024, V + 0.004), WEB);
			box(0.056, 0.054, 0.03, "#525a3b", s * 0.68, 0.39, V + 0.012, 0.008); box(0.059, 0.017, 0.034, "#454c32", s * 0.68, 0.45, V + 0.013); box(0.03, 0.02, 0.01, STEEL, s * 0.68, 0.545, V + 0.01, 0.003);
		}
		put(S.lay(new THREE.BoxGeometry(H * 0.15, H * 0.02, 0.006, 10, 1, 1), 0, 0.545, V + 0.004), WEB); put(S.lay(new THREE.BoxGeometry(H * 0.18, H * 0.02, 0.006, 10, 1, 1), pi, 0.545, V + 0.004), WEB); box(0.034, 0.034, 0.014, STEEL, 0, 0.545, V + 0.012, 0.006); box(0.02, 0.046, 0.02, ORANGE, -1.25, 0.42, V + 0.01, 0.008);
	} else if (c.kit === "officer") {
		collar("#8fb4da"); put(S.shell(0.0, 0.075, 0.008), "#15171a"); box(0.032, 0.024, 0.01, "#e8c04a", 0, 0.038, 0.012, 0.003); put(S.band(0, 0, 0.08, 0.9, H * 0.014, 0.003), "#c3dcf3");
		for (let i = 0; i < 4; i++) { const q = S.at(0, 0.2 + i * 0.18, 0.008); b.ball(H * 0.0045, "#f4f7fa", q.x, q.y, q.z, 1, 6); }
		for (const s of [ -1, 1 ]) { const rank = (w, h, ds, off) => S.lay(new THREE.BoxGeometry(w * H, h * H, 0.008, 4, 4, 1), s * 1.12, 0.865 + ds, off); put(rank(0.044, 0.058, 0, 0.006), "#15203a"); put(rank(0.044, 0.007, -0.035, 0.011), ORANGE); put(rank(0.044, 0.007, 0.0, 0.011), ORANGE); put(S.lay(new THREE.BoxGeometry(H * 0.05, H * 0.05, 0.006, 4, 3, 1), s * 0.62, 0.58, 0.005), "#97bce0"); put(S.lay(new THREE.BoxGeometry(H * 0.053, H * 0.014, 0.008, 4, 1, 1), s * 0.62, 0.65, 0.008), "#83aad2"); }
	} else if (c.kit === "crew") {
		collar(c.shirt); put(S.shell(0.07, 0.9, 0.012), c.vest2); put(S.shell(0.16, 0.225, 0.016), SILVER); put(S.shell(0.36, 0.425, 0.016), SILVER); put(S.band(0, 0, 0.07, 0.9, H * 0.007, 0.015), "#3a3f2a");
		for (const s of [ -1, 1 ]) { put(S.band(s * 0.6, s * pi / 2, 0.42, 0.86, H * 0.024, 0.014), SILVER); put(S.band(pi - s * 0.6, pi - s * pi / 2, 0.42, 0.86, H * 0.024, 0.014), SILVER); }
		if (c.neckEars) { b.ring(H * 0.058, H * 0.008, "#23262a", 0, T + H * 0.022, 0, pi / 2 - 0.25); for (const s of [ -1, 1 ]) { const q = S.at(s * 0.7, 0.88, 0.026); b.ball(H * 0.027, "#e0b02a", q.x, q.y, q.z, [ 0.95, 1.05, 0.7 ], 10); } }
		if (c.belt) { put(S.shell(0.01, 0.075, 0.017), "#7a4f2c"); for (const s of [ -1, 1 ]) { box(0.05, 0.066, 0.03, "#7a4f2c", s * 0.85, 0.03, 0.026, 0.008); } for (const [ a, col ] of [ [ 0.78, "#d8322b" ], [ 0.95, STEEL ], [ -0.85, "#f7c331" ] ]) { const q = S.at(a, 0.11, 0.028); b.tube(H * 0.008, H * 0.008, H * 0.07, col, q.x, q.y, q.z); } }
	} else { dressPlain(b, c, H, T, S, collar, put, box); }
}
// Flat pictures that follow the cloth.
// The silver wing of a Master Green card: feathers to one side.
const silver = H => { const tex = canvas(256, 96, g => { g.fillStyle = "#5e6a76"; g.strokeStyle = "#5e6a76"; for (const [ grow, col ] of [ [ 7, "#4a5560" ], [ 0, "#e9f0f6" ] ]) { g.fillStyle = col; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(142 + i * 4, 28 + i * 13, 96 - i * 15 + grow, 6 + grow, -0.12 + i * 0.05, 0, 7); g.fill(); } g.beginPath(); g.arc(42, 48, 27 + grow, 0, 7); g.fill(); } g.fillStyle = "#f28c28"; g.beginPath(); g.moveTo(42, 26); g.lineTo(58, 46); g.lineTo(42, 70); g.lineTo(26, 46); g.fill(); }); return new THREE.Mesh(new THREE.PlaneGeometry(H * 0.088, H * 0.033, 10, 3), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.35, metalness: 0.2 })); };
export function badges(chest, limb, c, H, T, wide) {
	if (PLAIN.includes(c.kit)) { return; }
	const S = surface(T, wide), sew = (m, a, s, off) => { m.geometry = m.geometry.clone(); S.lay(m.geometry, a, s, off); chest.add(m); };
	const flat = (text, w, h, bg, fg) => { const m = strip(text, w * H, h * H, bg, fg); m.geometry = new THREE.PlaneGeometry(w * H, h * H, 12, 2); return m; };
	if (c.kit === "pilot") { sew(flat(c.tag, 0.082, 0.022), 0.6, 0.72, 0.023); const m = patch(c.patch, H * 0.066); m.geometry = new THREE.RingGeometry(0.0001, H * 0.033, 28, 4); sew(m, -0.6, 0.715, 0.023); sew(flat(c.call, 0.14, 0.034), Math.PI, 0.7, 0.022); } else if (c.kit === "officer") { sew(flat(c.tag, 0.062, 0.017, "#15171a", "#ffffff"), 0.62, 0.7, 0.01); } else if (c.kit === "suit") { sew(flat(c.tag, 0.082, 0.022), 0.6, 0.72, 0.004); const m = patch(c.patch, H * 0.066); m.geometry = new THREE.RingGeometry(0.0001, H * 0.033, 28, 4); sew(m, -0.6, 0.715, 0.004); } else { sew(flat(c.tag, 0.15, 0.042, c.vest2 === LIME ? "#26354e" : "#23262a", "#ffffff"), Math.PI, 0.62, 0.018); }
	if (c.silver && c.kit !== "crew") { const m = silver(H); sew(m, -0.6, c.kit === "officer" ? 0.735 : 0.57, c.kit === "pilot" ? 0.031 : 0.012); }
	for (const [ k, s ] of [ [ "uarmR", 1 ], [ "uarmL", -1 ] ]) { const m = patch((c.kit === "pilot" || c.kit === "suit") && s < 0 ? c.patch : "kite", H * 0.042); m.position.set(s * H * 0.0405, 0, 0); m.rotation.set(0, s * Math.PI / 2, Math.PI); limb[k].add(m); }
}
// Extra parts on arms and legs. l is the length of the part; its lower end is at plus l / 2.
export function dressLimb(b, name, l, c, H, sculpted) {
	const side = name.endsWith("R") ? 1 : -1;
	if (name.startsWith("farm") && c.glove && sculpted) { b.tube(H * 0.0365, H * 0.0315, H * 0.05, c.glove, 0, l * 0.4, 0, 0, 0, 0, 14).ring(H * 0.0315, H * 0.003, c.glove, 0, l * 0.4 + H * 0.025, 0, Math.PI / 2); } else if (name.startsWith("farm") && c.glove) { b.ball(H * 0.0335, c.glove, 0, l / 2 + H * 0.014, 0, [ 0.88, 1.25, 0.74 ], 10).tube(H * 0.036, H * 0.031, H * 0.034, c.glove, 0, l * 0.4, 0); }
	if (name.startsWith("farm") && !c.glove) { b.tube(H * 0.034, H * 0.033, H * 0.016, c.shirt, 0, l * 0.43, 0); }
	if (c.kit === "pilot") {
		if (name.startsWith("uarm")) { b.round(H * 0.012, H * 0.045, H * 0.04, H * 0.004, OLIVE2, side * H * 0.037, l * 0.26, 0); }
		if (name.startsWith("thigh")) { b.tube(H * 0.0545, H * 0.049, l * 0.62, "#4a5133", 0, -l * 0.05, 0, 0, 0, 0, 14).tube(H * 0.057, H * 0.057, H * 0.014, WEB, 0, -l * 0.33, 0, 0, 0, 0, 14).box(H * 0.012, l * 0.55, H * 0.01, WEB, side * H * 0.051, -l * 0.05, 0).round(H * 0.05, H * 0.07, H * 0.016, H * 0.005, OLIVE2, 0, l * 0.12, -H * 0.048).box(H * 0.052, H * 0.012, H * 0.019, "#454c32", 0, l * 0.12 - H * 0.03, -H * 0.049); }
		if (name.startsWith("shin")) { b.tube(H * 0.046, H * 0.043, l * 0.46, "#4a5133", 0, -l * 0.14, 0, 0, 0, 0, 14).box(H * 0.01, l * 0.4, H * 0.01, WEB, side * H * 0.043, -l * 0.14, 0).tube(H * 0.0445, H * 0.042, l * 0.38, c.shoe, 0, l * 0.34, 0, 0, 0, 0, 14).tube(H * 0.043, H * 0.043, H * 0.01, "#33332f", 0, l * 0.16, 0, 0, 0, 0, 14); }
	} else if (c.kit === "crew") {
		if (name.startsWith("shin")) { b.tube(H * 0.0435, H * 0.043, H * 0.024, SILVER, 0, l * 0.05, 0, 0, 0, 0, 14).tube(H * 0.041, H * 0.04, H * 0.03, c.shorts, 0, l * 0.36, 0, 0, 0, 0, 12); }
		if (name.startsWith("thigh")) { b.round(H * 0.012, H * 0.075, H * 0.055, H * 0.005, c.shorts, side * H * 0.047, l * 0.16, 0); }
	}
}
export function dressHead(b, c, r) {
	if (c.sidecap) { const s = new THREE.Shape([ [ -1.12, 0 ], [ 1.1, 0 ], [ 0.72, 0.56 ], [ -0.78, 0.5 ] ].map(p => new THREE.Vector2(p[0] * r, p[1] * r))), g = new THREE.ExtrudeGeometry(s, { depth: r * 0.95, bevelEnabled: true, bevelSize: r * 0.1, bevelThickness: r * 0.14, bevelSegments: 3 }); g.translate(0, 0, -r * 0.475); g.rotateY(Math.PI / 2); b.add(g, "#1d2a44", 0, r * 0.6, r * 0.05, 0.14, 0, 0.1).box(r * 1.3, r * 0.07, r * 2.1, "#ef8a2c", 0, r * 0.68, r * 0.04, 0.14, 0, 0.1).box(r * 0.2, r * 0.2, 0.012, "#ef8a2c", r * 0.28, r * 0.93, -r * 1.02, -0.4, 0, 0.785); }
	if (c.ears) { b.ring(r * 1.17, r * 0.085, "#26282c", 0, r * 0.1, r * 0.05, 0, 0, 0, Math.PI); for (const s of [ -1, 1 ]) { b.ball(r * 0.4, c.ears, s * r * 1.1, -r * 0.04, r * 0.05, [ 0.55, 1.1, 0.95 ], 12).ball(r * 0.36, "#1b1d20", s * r * 0.98, -r * 0.04, r * 0.05, [ 0.4, 1.1, 0.95 ], 10); } }
	if (c.locks) { for (const s of [ -1, 1 ]) { b.pill(r * 0.17, r * 0.62, c.hair, s * r * 0.9, -r * 0.12, -r * 0.2, 0.12, 0, s * 0.12); } b.ball(r * 0.5, c.hair, r * 0.3, r * 0.72, -r * 0.62, [ 1.3, 0.55, 0.6 ], 12); }
	if (c.mic) { b.tube(r * 0.04, r * 0.04, r * 0.95, "#26282c", -r * 0.82, -r * 0.38, -r * 0.5, 1.25, 0.35, 0, 6).ball(r * 0.13, "#26282c", -r * 0.42, -r * 0.5, -r * 0.98, 1, 8); }
}
