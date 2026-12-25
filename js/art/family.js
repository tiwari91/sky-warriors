// Clothes of the career: family, friends, the doctor, the teacher, and the player at three ages.
import * as THREE from "three";

const OLIVE = "#66713f", full = { sleeves: true, trousers: true };
export const PLAIN = [ "saree", "kurta", "kurti", "coat", "shirt" ];
export const LIFE = {
	maa: { ...full, h: 1.57, skin: "#a87048", hair: "#1d1512", shirt: "#8f2742", shorts: "#c23b57", cloth: "#c23b57", edge: "#e9b949", shoe: "#5a3a2a", kit: "saree" },
	papa: { ...full, h: 1.7, skin: "#a06a45", hair: "#1d1512", shirt: "#efe7d4", shorts: "#efe7d4", vest2: "#5d4a37", edge: "#c9a45a", shoe: "#5a3a2a", kit: "kurta" },
	teacher: { ...full, h: 1.79, skin: "#8f5d3d", hair: "#1a1310", shirt: "#5d673c", shorts: "#5d673c", shoe: "#1b1b1a", kit: "suit", tag: "VIRK", patch: "kite" },
	doctor: { ...full, h: 1.65, skin: "#c08a62", hair: "#241914", shirt: "#f4f5f2", shorts: "#3b5563", cloth: "#4a93a0", edge: "#2b3034", shoe: "#2a2420", kit: "coat" },
	naina: { ...full, h: 1.67, skin: "#b8825a", hair: "#20140f", shirt: "#1b8a86", shorts: "#f0e4cb", cloth: "#f0a12f", edge: "#f3d27a", shoe: "#b0793c", kit: "kurti" },
	rohan: { ...full, h: 1.76, skin: "#a26b46", hair: "#1a1210", shirt: "#d98e4a", shorts: "#3f4a63", edge: "#fff4dc", shoe: "#4a3326", kit: "shirt" },
	rookie: { ...full, h: 1.72, skin: "#9c6644", hair: "#17110f", shirt: OLIVE, shorts: OLIVE, shoe: "#1b1b1a", kit: "suit", tag: "MANNU", patch: "kite" },
	child: { ...full, h: 1.18, skin: "#ad754e", hair: "#1d1310", shirt: "#f4f5f2", shorts: "#2f4d7a", edge: "#c8372d", shoe: "#1b1b1a", kit: "shirt" }
};
const LOOK = {
	aditya: { h: 1.77, skin: "#a97049", hair: "#1b1310", helmet: "#3f74c9", home: "#4f86a8", festive: "#7a2f3a" },
	tara: { h: 1.68, skin: "#b27c55", hair: "#1d130f", helmet: "#8a55b8", home: "#d9a32f", festive: "#2f5d8a" }
};
export const faceOf = (look, age) => look + (age >= 48 ? 3 : age >= 33 ? 2 : 1), helmetOf = look => LOOK[look].helmet;
// The player. clothes: pilot (with helmet), suit, home, kurta, office.
export function heroLook({ look, age = 22, first, call, flags }, clothes = "suit") {
	const l = LOOK[look], tag = first.toUpperCase().slice(0, 11), c = { ...full, face: faceOf(look, age), h: l.h, skin: l.skin, hair: l.hair, shirt: OLIVE, shorts: OLIVE, shoe: "#1b1b1a", tag, call: (call || first).toUpperCase().slice(0, 11), patch: "kite", silver: flags?.card === "master" };
	if (clothes === "pilot") { return { ...c, kit: "pilot", glove: "#8d9176", helmet: l.helmet }; } if (clothes === "suit") { return { ...c, kit: "suit" }; } if (clothes === "office") { return { ...c, kit: "officer", shirt: "#a4c6e8", shorts: "#1d2a44", shoe: "#17181a", sidecap: true }; }
	return clothes === "kurta" ? { ...c, kit: "kurta", shirt: "#f3ead8", shorts: "#f3ead8", vest2: l.festive, edge: "#e9c36a", shoe: "#5a3a2a" } : { ...c, kit: "shirt", shirt: l.home, shorts: "#3a4660", edge: "#fff4dc", shoe: "#e6e2da" };
}
// Cloth on the chest. S is the surface of the body, put adds a piece, box a small flat part.
export function dressPlain(b, c, H, T, S, collar, put, box) {
	const pi = Math.PI, lay = (w, h, a, s, off, col, rz = 0) => put(S.lay(new THREE.BoxGeometry(w * H, h * H, 0.006, 8, 6, 1).rotateZ(rz), a, s, off), col), buttons = (n, col, from = 0.2, to = 0.9) => { for (let i = 0; i < n; i++) { const q = S.at(0, from + (to - from) * i / (n - 1), 0.008); b.ball(H * 0.0045, col, q.x, q.y, q.z, 1, 6); } };
	if (c.kit === "suit") { collar("#586336"); put(S.band(0, 0, 0.02, 0.88, H * 0.007, 0.003), "#c9ced2"); put(S.shell(0, 0.06, 0.006), "#586336"); for (const s of [ -1, 1 ]) { lay(0.06, 0.006, s * 0.62, 0.52, 0.004, "#c9ced2", s * 0.5); } }
	if (c.kit === "shirt") { collar(c.shirt); put(S.band(0, 0, 0.0, 0.9, H * 0.012, 0.003), c.edge); buttons(5, "#fff8e8"); lay(0.05, 0.05, 0.62, 0.62, 0.004, c.edge); }
	if (c.kit === "saree") {
		put(S.shell(0, 0.4, 0.012), c.cloth); for (const [ off, w, col ] of [ [ 0.02, 0.085, c.cloth ], [ 0.024, 0.014, c.edge ] ]) { put(S.band(col === c.edge ? 0.86 : 0.55, -0.62, 0.22, 0.95, H * w, off), col); }
		put(S.band(pi + 0.1, pi + 0.62, 0.05, 0.95, H * 0.1, 0.018), c.cloth); b.ring(H * 0.036, H * 0.0035, c.edge, 0, T * 1.02, -H * 0.012, pi / 2 - 0.5);
	}
	if (c.kit === "kurta") { collar(c.shirt); put(S.shell(0.0, 0.88, 0.012), c.vest2); put(S.band(0, 0, 0.0, 0.92, H * 0.006, 0.015), "#2b211a"); buttons(6, c.edge); lay(0.04, 0.012, 0.62, 0.66, 0.018, "#f6efe0"); }
	if (c.kit === "kurti") { lay(0.1, 0.012, 0, 0.8, 0.004, c.edge); put(S.band(0, 0, 0.45, 0.86, H * 0.012, 0.004), c.edge); for (const s of [ -1, 1 ]) { put(S.band(s * 0.62, s * 0.5, 0.18, 0.94, H * 0.045, 0.012), c.cloth); } b.ring(H * 0.05, H * 0.016, c.cloth, 0, T * 0.99, H * 0.004, pi / 2 - 0.2); }
	if (c.kit === "coat") { put(S.shell(0, 0.9, 0.012), c.shirt); put(S.band(0, 0, 0.0, 0.62, H * 0.005, 0.015), "#c9d0d2"); for (const s of [ -1, 1 ]) { lay(0.034, 0.09, s * 0.3, 0.78, 0.018, "#ffffff", s * 0.45); lay(0.055, 0.05, s * 0.65, 0.12, 0.016, "#e3e7e6"); } lay(0.036, 0.07, 0, 0.84, 0.013, c.cloth); lay(0.045, 0.014, 0.62, 0.62, 0.018, "#2e7f8a"); put(S.band(-0.36, -0.5, 0.5, 0.95, H * 0.008, 0.022), c.edge); put(S.band(0.36, 0.5, 0.42, 0.95, H * 0.008, 0.022), c.edge); const q = S.at(0.36, 0.42, 0.024); b.ball(H * 0.012, "#c9ced2", q.x, q.y, q.z, [ 1, 1, 0.5 ], 10); }
}
// Long clothes below the belt.
export function dressHips(b, c, H) {
	const skirt = (len, r0, r1, col, folds = 0, edge = null) => {
		const n = 40, m = 8, P = [], I = []; for (let j = 0; j <= m; j++) { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, u = j / m, r = (r0 + (r1 - r0) * u ** 0.7) * H * (1 + folds * u * Math.sin(a * 9)); P.push(Math.sin(a) * r, H * (0.035 - (len + 0.035) * u), Math.cos(a) * r * 1.02 - H * 0.016 * u); if (i < n && j < m) { const k = j * (n + 1) + i; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } }
		const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const back = g.clone(), x = back.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } back.computeVertexNormals(); b.add(g, col).add(back, col); if (edge) { b.add(new THREE.TorusGeometry(r1 * H * 1.01, H * 0.006, 6, 36), edge, 0, -len * H + H * 0.006, -H * 0.016, Math.PI / 2, 0, 0, [ 1, 1.02, 1.6 ]); }
	};
	if (c.kit === "saree") { skirt(0.452, 0.1, 0.122, c.cloth, 0.05, c.edge); for (let i = 0; i < 5; i++) { b.box(H * 0.013, H * 0.4, H * 0.012, i % 2 ? c.cloth : "#a92f49", (i - 2) * H * 0.014, -H * 0.2, -H * 0.132, 0.05, 0, 0); } }
	if (c.kit === "kurta") { skirt(0.2, 0.104, 0.118, c.shirt); } if (c.kit === "kurti") { skirt(0.24, 0.1, 0.122, c.shirt, 0.02, c.edge); } if (c.kit === "coat") { skirt(0.24, 0.112, 0.124, c.shirt); }
}
