// Renderer, morning light, sky, and small effects (smoke, fire, trails, wind lines).
import * as THREE from "three";
import { SUNDIR } from "../art/terrain.js";

export function makeScene(canvas) {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
	renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
	renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
	const scene = new THREE.Scene(); scene.fog = new THREE.Fog("#c4d5e8", 500, 6200);
	const sky = new THREE.Mesh(new THREE.SphereGeometry(11000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUNDIR }, tone: { value: new THREE.Color(1, 1, 1) }, haze: { value: new THREE.Color("#c4d5e8") }, veil: { value: 0 }, night: { value: 0 } },
		vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
		fragmentShader: `uniform vec3 sun, tone, haze; uniform float veil, night; varying vec3 d; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
		void main(){ vec3 v = normalize(d); float y = max(v.y,0.); vec3 k = mix(vec3(.74,.83,.92), vec3(.36,.60,.86), smoothstep(0.,.28,y)); k = mix(k, vec3(.12,.32,.66), smoothstep(.2,.9,y)); float s = max(dot(v,sun),0.); k += vec3(1.,.72,.42)*(pow(s,6.)*.28 + pow(s,40.)*.35) + vec3(1.,.93,.8)*smoothstep(.9994,.9998,s)*4.;
		vec2 p = v.xz/(y+.12)*1.6; float c = n(p)*.5+n(p*2.1+3.)*.28+n(p*4.7)*.14+n(p*9.)*.08; c = smoothstep(.52,.8,c)*smoothstep(.03,.2,y); k = mix(k, vec3(1.,.97,.93), c*.75); if (night > .01) { vec2 q = v.xz / (y + .35) * 90.; float st = step(.985, h(floor(q))) * smoothstep(.5, .1, length(fract(q) - .5)) * smoothstep(.05, .3, y) * (1. - c); k = k * tone + vec3(.8,.87,1.) * st * night; } else { k *= tone; } k = mix(k, haze, max(veil, (1. - smoothstep(0., .13, y)) * step(.001, abs(tone.r - 1.) + night) * .85)); gl_FragColor = vec4(k,1.);
		#include <tonemapping_fragment>
		#include <colorspace_fragment>
		}` }));
	sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
	const hemi = new THREE.HemisphereLight("#c3daf6", "#a39a88", 2.25), sun = new THREE.DirectionalLight("#ffdcae", 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
	scene.add(hemi, sun, sun.target);
	const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.3, 14000);
	const lamp = new THREE.PointLight("#ffd9a0", 0, 26, 1.6); scene.add(lamp);      // for the career rooms; dark in quick play
	const api = { renderer, scene, camera, sky, hemi, sun, lamp,
		// Keep the sharp shadows around the thing we look at.
		focus(p, r) { const c = sun.shadow.camera; if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 900; c.updateProjectionMatrix(); } const q = r / 1024 * 2, x = Math.round(p.x / q) * q, z = Math.round(p.z / q) * q; sun.target.position.set(x, p.y, z); sun.position.copy(sun.target.position).addScaledVector(SUNDIR, 450); sky.position.copy(camera.position); },
		resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } };
	api.resize(); return api;
}

// Soft round puffs: smoke, fire, dust, flares. One draw call.
export class Puffs {
	constructor(scene, n = 1400) {
		this.n = n; this.k = 0; this.p = Array.from({ length: n }, () => ({ life: 0 }));
		const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3).fill(-9999); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
		g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("c", new THREE.BufferAttribute(this.col, 4)); g.setAttribute("s", new THREE.BufferAttribute(this.size, 1));
		this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 700 } }, vertexShader: "attribute vec4 c; attribute float s; varying vec4 v; uniform float k; void main(){ v = c; vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * m; gl_PointSize = min(420., s * k / max(.5,-m.z)); }", fragmentShader: "varying vec4 v; void main(){ float r = length(gl_PointCoord-.5)*2.; float a = smoothstep(1.,.15,r); gl_FragColor = vec4(v.rgb, v.a*a); }" });
		this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh); this.c = new THREE.Color();
	}
	add(x, y, z, { v = [ 0, 0, 0 ], size = 1, grow = 1, life = 1, colour = "#ffffff", to = null, alpha = 0.6, g = 0, drag = 0, late = false } = {}) { const p = this.p[this.k = (this.k + 1) % this.n]; this.c.set(colour); const a = [ this.c.r, this.c.g, this.c.b ]; let b = a; if (to) { this.c.set(to); b = [ this.c.r, this.c.g, this.c.b ]; } Object.assign(p, { x, y, z, vx: v[0], vy: v[1], vz: v[2], size, grow, life, max: life, a, b, alpha, g, drag, late }); }
	burst(x, y, z, n, speed, opt) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), s = speed * (0.3 + Math.random() * 0.8), v = opt.v || [ 0, 0, 0 ]; this.add(x, y, z, { ...opt, size: (opt.size || 1) * (0.6 + Math.random() * 0.8), life: (opt.life || 1) * (0.6 + Math.random() * 0.7), v: [ v[0] + Math.cos(a) * r * s, v[1] + u * s, v[2] + Math.sin(a) * r * s ] }); } }
	clear() { this.p.forEach(p => { p.life = 0; }); }
	update(dt, h) {
		this.mat.uniforms.k.value = h;
		this.p.forEach((p, i) => { if (p.life > 0) { p.life -= dt; const d = 1 - p.drag * dt; p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = 1 - Math.max(0, p.life) / p.max; this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z; this.size[i] = p.size * (1 + p.grow * u); for (let q = 0; q < 3; q++) { this.col[i * 4 + q] = p.a[q] + (p.b[q] - p.a[q]) * Math.min(1, u * 1.6); } this.col[i * 4 + 3] = p.alpha * (1 - u) * (p.late ? Math.min(1, u * u * 7) : Math.min(1, u * 12 + 0.3)); } else { this.size[i] = 0; this.col[i * 4 + 3] = 0; } });
		this.g.attributes.position.needsUpdate = this.g.attributes.c.needsUpdate = this.g.attributes.s.needsUpdate = true;
	}
}
// Ribbon behind a wing tip.
export class Trail {
	constructor(scene, n = 40, width = 0.35, colour = "#ffffff") {
		this.n = n; this.w = width; this.pts = []; this.pos = new Float32Array(n * 6); this.al = new Float32Array(n * 2); const g = this.g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
		g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("a", new THREE.BufferAttribute(this.al, 1)); g.setIndex(idx);
		this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(colour) } }, vertexShader: "attribute float a; varying float v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }", fragmentShader: "uniform vec3 c; varying float v; void main(){ gl_FragColor = vec4(c, v); }" })); this.mesh.frustumCulled = false; scene.add(this.mesh); this.clear();
	}
	clear() { this.pts.length = 0; this.mesh.visible = false; }
	push(p, cam, alpha) {
		this.pts.unshift({ p: p.clone(), a: alpha }); if (this.pts.length > this.n) { this.pts.pop(); } const a = new THREE.Vector3(), b = new THREE.Vector3(), k = this.pts.length; let any = 0;
		for (let i = 0; i < this.n; i++) { const q = this.pts[Math.min(i, k - 1)], o = this.pts[Math.min(i + 1, k - 1)]; a.subVectors(q.p, o.p); b.subVectors(cam, q.p); a.cross(b); if (a.lengthSq() < 1e-9) { a.set(0, 1, 0); } a.normalize().multiplyScalar(this.w); const e = q.p; this.pos.set([ e.x + a.x, e.y + a.y, e.z + a.z, e.x - a.x, e.y - a.y, e.z - a.z ], i * 6); this.al[i * 2] = this.al[i * 2 + 1] = i < k ? q.a * (1 - i / this.n) : 0; any = Math.max(any, q.a); }
		this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true; this.mesh.visible = k > 2 && any > 0.02;
	}
}
// Thick coloured smoke of the air show: soft edges, lumps, and it gets wider with age.
export class Smoke {
	constructor(scene, n, width, colour) {
		this.n = n; this.w = width; this.pts = []; this.far = 0; const g = this.g = new THREE.BufferGeometry(), idx = [], side = new Float32Array(n * 2); for (let i = 0; i < n; i++) { side[i * 2] = 1; side[i * 2 + 1] = -1; if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } this.pos = new Float32Array(n * 6); this.q = new Float32Array(n * 4);
		g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("q", new THREE.BufferAttribute(this.q, 2)); g.setAttribute("side", new THREE.BufferAttribute(side, 1)); g.setIndex(idx);
		this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(colour) } }, vertexShader: "attribute vec2 q; attribute float side; varying vec3 v; void main(){ v = vec3(q, side); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
			fragmentShader: `uniform vec3 c; varying vec3 v; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float a = n(vec2(v.z*1.4, v.y*.11)), b = n(vec2(v.z*3.1 + 5., v.y*.31)), k = a*.65 + b*.35, e = 1. - smoothstep(.25, 1., abs(v.z) + (.5 - k)*.75); gl_FragColor = vec4(pow(c, vec3(1.35)) * (.55 + .5*k + .16*v.z), v.x * e * (.72 + .4*k));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh); this.clear();
	}
	clear() { this.pts.length = 0; this.mesh.visible = false; }
	push(p, cam, alpha) {
		const l = this.pts[0]; if (l) { this.far += l.p.distanceTo(p); } this.pts.unshift({ p: p.clone(), a: alpha, d: this.far }); if (this.pts.length > this.n) { this.pts.pop(); } const a = new THREE.Vector3(), b = new THREE.Vector3(), k = this.pts.length; let any = 0;
		for (let i = 0; i < this.n; i++) { const q = this.pts[Math.min(i, k - 1)], o = this.pts[Math.min(i + 1, k - 1)], u = i / this.n; a.subVectors(q.p, o.p); b.subVectors(cam, q.p); a.cross(b); if (a.lengthSq() < 1e-9) { a.set(0, 1, 0); } a.normalize().multiplyScalar(this.w * (0.35 + 2.6 * Math.sqrt(u))); const e = q.p, v = i < k ? q.a * Math.min(1, (1 - u) * 1.8) : 0; this.pos.set([ e.x + a.x, e.y + a.y, e.z + a.z, e.x - a.x, e.y - a.y, e.z - a.z ], i * 6); this.q.set([ v, q.d, v, q.d ], i * 4); any = Math.max(any, q.a); }
		this.g.attributes.position.needsUpdate = this.g.attributes.q.needsUpdate = true; this.mesh.visible = k > 2 && any > 0.02;
	}
}
// Thin lines of air and snow that rush past the camera.
export class Wind {
	constructor(scene, n = 90) {
		this.n = n; this.p = Array.from({ length: n }, () => new THREE.Vector3((Math.random() - 0.5) * 120, (Math.random() - 0.5) * 70, (Math.random() - 0.5) * 160)); this.pos = new Float32Array(n * 6); this.g = new THREE.BufferGeometry(); this.g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
		this.mat = new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }); this.mesh = new THREE.LineSegments(this.g, this.mat); this.mesh.frustumCulled = false; scene.add(this.mesh);
	}
	update(cam, vel, k) {
		this.mesh.visible = k > 0.02; if (!this.mesh.visible) { return; } this.mat.opacity = 0.34 * k; const w = (v, c, r) => c + ((v - c) % r + r * 1.5) % r - r / 2;
		this.p.forEach((p, i) => { p.set(w(p.x, cam.x, 120), w(p.y, cam.y, 70), w(p.z, cam.z, 160)); const l = 0.028; this.pos.set([ p.x, p.y, p.z, p.x - vel.x * l, p.y - vel.y * l, p.z - vel.z * l ], i * 6); }); this.g.attributes.position.needsUpdate = true;
	}
}
