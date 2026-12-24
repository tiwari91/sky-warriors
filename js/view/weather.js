// Light and weather for the career: evening, night, snow, desert, and a coast at night in the rain. Quick play always has "day".
import * as THREE from "three";
import { glowPoints } from "../art/kit.js";
import { PLACE } from "../art/terrain.js";
import { RUNWAY } from "../sim/world.js";

const DAY = { hemi: [ "#c3daf6", "#a39a88", 2.25 ], sun: [ "#ffdcae", 3.3 ], fog: [ "#c4d5e8", 500, 6200 ], tone: "#ffffff", far: "#ffffff", dim: 1, night: 0, cold: 0, dust: 0, rain: "", glow: 0, exposure: 1.08 };
export const THEMES = {
	day: DAY,
	evening: { ...DAY, hemi: [ "#a99cc8", "#8a6a5c", 1.55 ], sun: [ "#ff9550", 2.7 ], fog: [ "#d9a58c", 300, 5600 ], tone: "#ff9d82", far: "#f0a48c", dim: 0.62, glow: 0.8 },
	night: { ...DAY, hemi: [ "#5f79b5", "#3a4358", 1.0 ], sun: [ "#a9bfee", 0.85 ], fog: [ "#1c2944", 200, 4200 ], tone: "#1a2440", far: "#2c3b5c", dim: 0.14, night: 1, glow: 1 },
	snow: { ...DAY, hemi: [ "#d5e4f8", "#c9d3e2", 2.35 ], sun: [ "#f3efe8", 2.1 ], fog: [ "#d3deec", 120, 3600 ], tone: "#eaf0fa", far: "#eef4ff", cold: 1, rain: "snow" },
	desert: { ...DAY, hemi: [ "#f4deb8", "#c99a62", 2.0 ], sun: [ "#ffd394", 3.7 ], fog: [ "#e3c698", 300, 5200 ], tone: "#ffe6bd", far: "#e8bd8c", dust: 1, rain: "sand" },
	coast: { ...DAY, hemi: [ "#7088b8", "#48506a", 1.35 ], sun: [ "#b4c4ea", 1.0 ], fog: [ "#25324c", 150, 3400 ], tone: "#1d2a46", far: "#30405f", dim: 0.18, night: 0.25, rain: "rain", glow: 1, sea: true },
	// Places of the missions.
	sea: { ...DAY, hemi: [ "#c9e2ff", "#9fb3a0", 2.3 ], sun: [ "#fff0d0", 3.4 ], fog: [ "#bfdcef", 900, 6800 ], tone: "#f2fbff", far: "#ffffff" },
	gold: { ...DAY, hemi: [ "#d9b9c4", "#a3806c", 1.9 ], sun: [ "#ffb066", 3.5 ], fog: [ "#f2c49a", 700, 6400 ], tone: "#ffc79a", far: "#ffd0a8", dim: 0.85 },
	peaks: { ...DAY, hemi: [ "#b9c9f2", "#d9c4d6", 1.9 ], sun: [ "#ffc58a", 3.7 ], fog: [ "#e6cdd6", 900, 7600 ], tone: "#ffd9cf", far: "#ffdccf" },
	flood: { ...DAY, hemi: [ "#c6d2e2", "#a39a80", 2.1 ], sun: [ "#ffdfae", 2.5 ], fog: [ "#c3ccd2", 380, 4600 ], tone: "#dfe3e2", far: "#ffffff", cloud: 0.35 },
	dusk: { ...DAY, hemi: [ "#cfaec6", "#9a7058", 1.8 ], sun: [ "#ffa862", 3.1 ], fog: [ "#e3a070", 420, 5600 ], tone: "#ffb184", far: "#f0ab80", dim: 0.8, rain: "sand" },
	tea: { ...DAY, hemi: [ "#dfe6e2", "#8f9a58", 2.0 ], sun: [ "#ffd08a", 3.4 ], fog: [ "#e9dcb4", 500, 5600 ], tone: "#ffe6b8", far: "#f3e2b4", cloud: 0.3 },
	moon: { ...DAY, hemi: [ "#7f97d8", "#434c6a", 1.1 ], sun: [ "#c3d4ff", 1.35 ], fog: [ "#26365c", 300, 5600 ], tone: "#22305a", far: "#3a4c78", dim: 0.2, night: 1, glow: 1 },
	high: { ...DAY, hemi: [ "#9484d0", "#56406a", 1.5 ], sun: [ "#ff8e4e", 3.6 ], fog: [ "#5e3a68", 900, 7200 ], tone: "#8a4a74", far: "#b0749a", dim: 0.5, night: 0.6, glow: 0 },
	fog: { ...DAY, hemi: [ "#e2dff0", "#a9b4bd", 2.2 ], sun: [ "#ffd9b8", 2.0 ], fog: [ "#dcd5d3", 50, 800 ], tone: "#ffd9c4", far: "#ffffff", dim: 0.72, cloud: 0.88 },
	storm: { ...DAY, hemi: [ "#6076ad", "#3b4157", 1.05 ], sun: [ "#a4b6e4", 0.8 ], fog: [ "#18223a", 150, 3600 ], tone: "#141d34", far: "#26344f", dim: 0.1, night: 0, rain: "rain", cloud: 0.72 },
	pass: { ...DAY, hemi: [ "#cfe0fa", "#a9b6d0", 2.1 ], sun: [ "#ffe2bd", 2.7 ], fog: [ "#cddaec", 260, 4300 ], tone: "#e4eefc", far: "#eef4ff", cold: 1, rain: "snow" }
};
const DROP = { snow: { n: 1500, size: 0.32, col: "#ffffff", v: [ 6, -5, 9 ], a: 0.85 }, sand: { n: 500, size: 0.3, col: "#e2bd84", v: [ 34, -1, 10 ], a: 0.4 }, rain: { n: 900, lines: true, len: 0.05, col: "#b9cbe8", v: [ 18, -58, 6 ], a: 0.42 } }, BOX = [ 130, 70, 130 ];

export class Weather {
	constructor(sc, view) {
		this.sc = sc; this.view = view; this.name = "day"; this.flash = 0; this.c = new THREE.Color(); this.last = new THREE.Vector3(); view.land.far.material.transparent = false;
		// Round lights along the runway, only seen in the dark.
		const p = [], c = []; for (let z = RUNWAY.z1; z <= RUNWAY.z0; z += 25) { for (const s of [ -1, 1 ]) { p.push(s * 25, 0.8, z); c.push(1, z < -760 ? 0.25 : 0.86, z < -760 ? 0.15 : 0.5); } } for (let i = 0; i < 9; i++) { for (const s of [ -1, 1 ]) { p.push(s * 6, 0.8, RUNWAY.z0 + 20 + i * 22); c.push(0.5, 1, 0.6); } } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; p.push(-72 + Math.sin(a) * 6.8, 20, 132 + Math.cos(a) * 6.8); c.push(1, 0.75, 0.4); }
		this.lights = glowPoints(p, c); this.lights.visible = false; sc.scene.add(this.lights); this.drops = {};
	}
	make(kind) {
		const d = DROP[kind], n = d.n, p = new Float32Array(n * (d.lines ? 6 : 3)), at = Array.from({ length: n }, () => new THREE.Vector3(...BOX.map(b => (Math.random() - 0.5) * b))), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
		const mesh = d.lines ? new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: d.col, transparent: true, opacity: d.a, depthWrite: false, fog: false })) : new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: innerHeight }, c: { value: new THREE.Color(d.col) }, a: { value: d.a } }, vertexShader: `uniform float k; varying float f; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * m; f = smoothstep(64., 40., -m.z) * smoothstep(1., 4., -m.z); gl_PointSize = clamp(${d.size} * k / max(1.,-m.z), 1.5, 26.); }`, fragmentShader: "uniform vec3 c; uniform float a; varying float f; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(c, smoothstep(1.,.2,r) * a * f); }" }));
		mesh.frustumCulled = false; mesh.renderOrder = 6; this.sc.scene.add(mesh); return this.drops[kind] = { mesh, at, p, d };
	}
	set(name, inside = false) {
		const T = this.t = THEMES[name] || DAY, S = this.sc, land = this.view.land; this.name = name; this.inside = inside; this.flash = 0;
		S.hemi.color.set(T.hemi[0]); S.hemi.groundColor.set(T.hemi[1]); S.sun.color.set(T.sun[0]); S.sun.intensity = T.sun[1]; S.renderer.toneMappingExposure = T.exposure; const u = S.sky.material.uniforms; u.tone.value.set(T.tone).convertLinearToSRGB(); u.night.value = T.night; PLACE.cold.value = T.cold; PLACE.dust.value = T.dust;
		land.pines.forEach(p => { p.visible = !T.dust && !(p.userData.wet && T.sea); }); land.sea(!!T.sea); land.river.uniforms.dim.value = T.dim; land.far.material.color.set(T.far); land.far.material.opacity = 1; const clear = name !== "day"; if (land.far.material.transparent !== clear) { land.far.material.transparent = clear; land.far.material.needsUpdate = true; }
		this.lights.visible = T.glow > 0; this.lights.material.uniforms.a.value = T.glow; for (const k in this.drops) { this.drops[k].mesh.visible = false; } this.veil(0);
	}
	veil(v) {
		const T = this.t, S = this.sc, f = S.scene.fog; f.color.set(T.fog[0]); if (this.flash > 0) { f.color.lerp(this.c.set("#8fa6d8"), this.flash * 0.6); } f.near = T.fog[1] + (14 - T.fog[1]) * v; f.far = T.fog[2] + ((T.rain === "rain" ? 620 : 520) - T.fog[2]) * v ** 0.45; const u = S.sky.material.uniforms; u.haze.value.copy(f.color); u.veil.value = Math.max(v, T.cloud || 0) * 0.97; this.view.land.far.material.opacity = 1 - v; S.hemi.intensity = T.hemi[2] * (1 + this.flash * 3.4);
	}
	bolt() { this.flash = 1; }
	update(dt, v = 0) {
		const T = this.t; if (!T || this.name === "day") { return; } this.flash = Math.max(0, this.flash - dt * 3.2); this.veil(v); this.lights.material.uniforms.k.value = innerHeight; const cam = this.sc.camera.position;
		if (!T.rain || this.inside) { return; } const q = this.drops[T.rain] || this.make(T.rain), { d, at, p } = q; q.mesh.visible = true; const w = (a, c, r) => c + ((a - c) % r + r * 1.5) % r - r / 2;
		const vx = this.last.x, vy = this.last.y, vz = this.last.z; at.forEach((o, i) => { o.set(w(o.x + d.v[0] * dt, cam.x, BOX[0]), w(o.y + d.v[1] * dt + (d.lines ? 0 : Math.sin(i + cam.x * 0.01) * dt), cam.y, BOX[1]), w(o.z + d.v[2] * dt, cam.z, BOX[2])); if (d.lines) { p.set([ o.x, o.y, o.z, o.x + (vx - d.v[0]) * d.len * 0.5, o.y + (vy - d.v[1]) * d.len * 0.5, o.z + (vz - d.v[2]) * d.len * 0.5 ], i * 6); } else { p.set([ o.x, o.y, o.z ], i * 3); } });
		if (dt > 0.001) { const k = this.old ||= cam.clone(); this.last.lerp(new THREE.Vector3().subVectors(cam, k).divideScalar(dt).clampLength(0, 260), 0.3); k.copy(cam); } q.mesh.geometry.attributes.position.needsUpdate = true; if (!d.lines) { q.mesh.material.uniforms.k.value = innerHeight; q.mesh.material.uniforms.a.value = d.a * (1 + v * 0.4); }
	}
}
