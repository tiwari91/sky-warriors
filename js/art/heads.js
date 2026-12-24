// The sculpted heads and hands (models/*.glb, made by tools/blender/heads.py).
// If a file is missing, person() goes on with its simple shapes.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const ready = new Map(), base = new URL("../../models/", import.meta.url);
export const hasHead = k => ready.has(k), FACES = [ "happy", "shocked", "angry", "sad", "blink" ];
const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;

// The files are packed small. This gives plain sizes, linear colours and a region number (skin, cloth, hair, eye).
function unpack(m) {
	const from = m.geometry, g = new THREE.BufferGeometry(), { position: p, normal: q, color: c } = from.attributes, n = p.count, s = m.scale.x, o = m.position, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), R = new Float32Array(n), mo = from.morphAttributes.position, raw = m.name.startsWith("hand");
	for (let i = 0; i < n; i++) { P.set([ p.getX(i) * s + o.x, p.getY(i) * s + o.y, p.getZ(i) * s + o.z ], i * 3); N.set([ q.getX(i), q.getY(i), q.getZ(i) ], i * 3); const k = [ c.getX(i), c.getY(i), c.getZ(i) ]; C.set(raw ? k : k.map(lin), i * 3); R[i] = c.getW(i); }
	for (const [ k, a, d ] of [ [ "position", P, 3 ], [ "normal", N, 3 ], [ "color", C, 3 ], [ "region", R, 1 ] ]) { g.setAttribute(k, new THREE.BufferAttribute(a, d)); } g.setIndex(from.index);
	if (mo) { g.morphTargetsRelative = true; g.morphAttributes.position = mo.map(a => { const M = new Float32Array(n * 3); for (let i = 0; i < n; i++) { M.set([ a.getX(i) * s, a.getY(i) * s, a.getZ(i) * s ], i * 3); } return new THREE.BufferAttribute(M, 3); }); }
	return g;
}
async function one(name) {
	const res = await fetch(new URL(name + ".glb", base), { signal: AbortSignal.timeout(30000) }); if (!res.ok) { throw new Error(res.status); }
	const gltf = await new GLTFLoader().parseAsync(await res.arrayBuffer(), ""), parts = {}; for (const m of gltf.scene.children) { if (m.isMesh) { parts[m.name] = unpack(m); } } ready.set(name, parts);
}
export const loadHeads = names => Promise.all(names.filter(n => !ready.has(n)).map(n => one(n).catch(() => {})));

const flesh = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
flesh.onBeforeCompile = s => {
	s.vertexShader = "attribute float region; varying float vR;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvR = region;");
	s.fragmentShader = "varying float vR;\n" + s.fragmentShader.replace("#include <roughnessmap_fragment>", "float roughnessFactor = vR < .1 ? .56 : vR < .5 ? .9 : vR < .7 ? .55 : .12;")
		.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat rim = pow(1. - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 3.); totalEmissiveRadiance += diffuseColor.rgb * rim * (vR < .1 ? vec3(.22, .12, .08) : vec3(.08));");
};
const mesh = g => { const m = new THREE.Mesh(g, flesh); m.castShadow = m.receiveShadow = true; if (g.morphAttributes.position) { m.updateMorphTargets(); } return m; };

// One head, one unit high. mood() and live(dt) move the face softly; the eyes blink by themselves.
export function sculptHead(kind) {
	const parts = ready.get(kind), root = new THREE.Group(), face = mesh(parts.face), inf = face.morphTargetInfluences, now = [ 0, 0, 0, 0 ]; root.add(face); if (parts.hair) { root.add(mesh(parts.hair)); }
	let mood = 0, wait = 1 + Math.random() * 3, shut = 0;
	const live = dt => { const k = 1 - Math.exp(-dt * 14); for (let i = 0; i < 4; i++) { now[i] += ((mood === i + 1 ? 1 : 0) - now[i]) * k; if (now[i] < 0.002) { now[i] = 0; } inf[i] = now[i]; } wait -= dt; if (wait < 0) { wait = 1.6 + Math.random() * 3.4; shut = 0.16; } shut = Math.max(0, shut - dt); inf[4] = Math.sin(shut / 0.16 * Math.PI) * (1 - now[0] * 0.45); };
	return { root, live, mood(i) { mood = i; } };
}
const inks = new Map();
// side: "R" or "L". colour: the skin or the glove. Shapes: rest, flat, fist, point.
export function sculptHand(side, colour, glove) {
	const key = side + colour + glove;
	if (!inks.has(key)) {
		const g = ready.get("hands").hand.clone(), k = side === "R" ? -1 : 1, c = g.attributes.color, base = new THREE.Color(colour), nail = new THREE.Color("#f0c9b0").lerp(base, 0.35), red = new THREE.Color("#a04a35"), q = new THREE.Color();
		for (let i = 0; i < c.count; i++) { q.copy(base); if (!glove) { q.lerp(red, c.getZ(i) * 0.22).lerp(nail, c.getY(i)); } q.multiplyScalar(lin(c.getX(i)) * 0.92 + 0.08); c.setXYZ(i, q.r, q.g, q.b); if (glove) { g.attributes.region.setX(i, 0.3); } }
		if (k < 0) { for (const a of [ g.attributes.position, g.attributes.normal, ...g.morphAttributes.position ]) { for (let i = 0; i < a.count; i++) { a.setX(i, -a.getX(i)); } } const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } }
		inks.set(key, g);
	}
	const m = mesh(inks.get(key)), inf = m.morphTargetInfluences, IS = [ "flat", "fist", "point" ]; m.userData.shape = (name, k = 1) => { IS.forEach((n, i) => { inf[i] += ((n === name ? 1 : 0) - inf[i]) * k; }); }; return m;
}
