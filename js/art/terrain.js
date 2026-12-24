// The valley: ground, river, pines, rocks, villages, bridges and far peaks.
import * as THREE from "three";
import { Builder, canvas, matte } from "./kit.js";
import { makeRng } from "../sim/rng.js";
import { AT, COURSE, GRID, HEIGHT, L, NEAR, at, beside, ground, land, noise2, smooth } from "../sim/world.js";
import { BRIDGE } from "../sim/flight.js";

export const SUNDIR = new THREE.Vector3(0.62, 0.46, 0.4).normalize();
const { x0, z0, cell, nx, nz } = GRID;
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = h => { const c = new THREE.Color(h); return [ c.r, c.g, c.b ]; };
const GRASS = rgb("#8aa05a"), GRASS2 = rgb("#b8ad68"), PINE = rgb("#4d6b3c"), ROCK = rgb("#a3948a"), ROCK2 = rgb("#867d86"), SNOW = rgb("#f6f8fc"), SAND = rgb("#c3b594"), SHADE = rgb("#c3d0ea");

// Other places of the career: more snow, or sand. Zero in quick play.
export const PLACE = { cold: { value: 0 }, dust: { value: 0 } };
const grain = () => { const c = canvas(256, 256, (g, w) => { g.fillStyle = "#e4e4e4"; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { const v = 190 + (i * 7919 % 65); g.fillStyle = `rgba(${v},${v},${v},.55)`; const r = 1 + i * 31 % 5; g.fillRect(i * 9973 % 256, i * 6421 % 256, r, r * 0.8); } }); c.wrapS = c.wrapT = THREE.RepeatWrapping; return c; };
// Ground colour for every pixel: rock layers, cracks and snow come from noise in three directions, so steep walls do not smear.
// ext: rock, snow, shadow of other mountains.
export function mountain(map) {
	const m = new THREE.MeshLambertMaterial({ vertexColors: true, map });
	m.onBeforeCompile = s => {
		Object.assign(s.uniforms, { cold: PLACE.cold, dust: PLACE.dust });
		s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 ext; varying vec3 vE, vP, vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvE = ext; vP = position; vW = normal;");
		s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vE, vP, vW; vec3 bump; uniform float cold, dust;
float h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float crag(vec3 p){ return 1. - abs(2.*n3(p*.0125) - 1.) + .5*(1. - abs(2.*n3(p*.043 + 7.) - 1.)); }`)
			.replace("#include <color_fragment>", `
	float far = length(vViewPosition), near = 1. - smoothstep(250., 900., far), mid = 1. - smoothstep(1500., 4500., far);
	float a = n3(vP*.021), b = n3(vP*.11 + 3.), c = mix(.5, n3(vP*.55), near), layer = n3(vec3(vP.x*.006, vP.y*.075 + a*3.2, vP.z*.006));
	float rock = smoothstep(.3, .7, vE.x + (a - .5)*.5 + (b - .5)*.35), snow = smoothstep(.36, .6, vE.y + (a - .5)*.55 + (b - .5)*.4 + (c - .5)*.06 + cold*(.95 - vE.x*.45)) * (1. - dust);
	float e = 4.5, cr = crag(vP); bump = vec3(crag(vP + vec3(e,0,0)) - cr, crag(vP + vec3(0,e,0)) - cr, crag(vP + vec3(0,0,e)) - cr) / e;
	vec3 stone = mix(vec3(.27,.235,.225), vec3(.46,.385,.33), layer); stone = mix(stone, vec3(.56,.50,.46), smoothstep(.62,.8,b)*.5); stone *= .62 + .55*smoothstep(.2, 1.3, cr) + (c - .5)*.22 + (b - .5)*.25; stone = mix(stone, vec3(.30,.33,.22), .55*smoothstep(.55,.75,a)*(1.-snow)*smoothstep(260.,90.,vP.y));
	vec3 land = vColor.rgb * mix(1., texture2D(map, vMapUv).r * 1.25, .75) * (.86 + .28*b);
	if (dust > 0.) { stone = mix(stone, mix(vec3(.50,.27,.15), vec3(.74,.52,.32), smoothstep(.3,.7, n3(vec3(vP.x*.005, vP.y*.13 + a*1.4, vP.z*.005)))) * (.65 + .55*layer), dust*.85); land = mix(land, vec3(.90,.60,.31) * (.8 + .3*b), dust*.92); } diffuseColor.rgb = mix(land, stone, rock); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.90,.925,.965) * (.9 + .1*b), snow);
	bump *= mix(mix(.6, 24., rock), 13., snow) * mix(.25, 1., mid);`)
			.replace("#include <map_fragment>", "")
			.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n	vec3 wn = normalize(normalize(vW) - bump); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz);")
			.replace(/vec3 outgoingLight = [^;]+;/, `float sunny = 1. - vE.z*.94; vec3 sky = vec3(.23,.31,.45) * (.3 + .9*max(0., dot(wn, normalize(vec3(-.55,.55,-.45))))) * (.25 + .75*max(vE.z, 1. - max(0., dot(wn, vec3(.62,.46,.4)))));
	vec3 outgoingLight = reflectedLight.directDiffuse * sunny + reflectedLight.indirectDiffuse * mix(vec3(1.), vec3(.50,.58,.74), vE.z) + diffuseColor.rgb * sky;`);
	}; return m;
}

// The bay of the coast base: the flat land south and east of the runway. Bigger than zero is water.
const BAY = { z: 452, x: 128 }, inBay = (x, z) => x > -480 && x < 480 && z < 2420 && z > -1010 && Math.max(z - BAY.z, x - BAY.x) > -26;
function makeSea(river) {
	const g = new THREE.PlaneGeometry(960, 3440, 48, 172).rotateX(-Math.PI / 2).translate(0, 0, 705), u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: river.uniforms.t, dim: river.uniforms.dim, sun: river.uniforms.sun };
	const m = new THREE.ShaderMaterial({ fog: true, transparent: true, uniforms: u, vertexShader: `varying vec3 w;\n#include <fog_pars_vertex>\nvoid main(){ vec3 p = position; float d = max(p.z - ${BAY.z}., p.x - ${BAY.x}.); p.y = mix(.22, 1.3, smoothstep(0., 260., d)); w = p; vec4 mvPosition = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
		fragmentShader: `uniform float t, dim; uniform vec3 sun; varying vec3 w;\n#include <common>\n#include <fog_pars_fragment>
float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float d = max(w.z - ${BAY.z}., w.x - ${BAY.x}.) + (n(w.xz*.021) - .5)*26. + (n(w.xz*.09) - .5)*7.; if (d < -17.) discard;
	float far = length(cameraPosition - w), k = 1. - smoothstep(300., 1800., far), a = n(w.xz*.05 + vec2(t*.5, t*.3)), b = n(w.xz*.19 - vec2(t*.6, t*.9)), c2 = n(w.xz*.7 + vec2(t, -t)); vec3 v = normalize(cameraPosition - w), nn = normalize(vec3((a-.5)*.5 + (b-.5)*.5*k, 1., (b-.5)*.5 + (c2-.5)*.35*k));
	float fr = pow(1. - max(dot(v, nn), 0.), 4.), gl = pow(max(dot(reflect(-sun, nn), v), 0.), 40.); vec3 c = mix(vec3(.12,.50,.50), vec3(.03,.19,.29), smoothstep(0., 170., d)); c = mix(c, vec3(.50,.66,.82), fr*.8); c += gl*vec3(1.,.95,.85)*2.2;
	float wave = sin(d*.32 + t*1.1 + a*5.), foam = smoothstep(26., 0., d)*smoothstep(.35, 1., wave + b*.5) + smoothstep(5., 0., abs(d - 1. - 2.*sin(t*.7 + a*3.))) + smoothstep(.80, .92, a*.6 + b*.5)*.5*k; c = mix(c, vec3(.92,.96,1.), clamp(foam, 0., 1.)*.85);
	vec3 sand = mix(vec3(.62,.52,.37), vec3(.36,.30,.23), smoothstep(-9., 0., d)) * (.9 + .2*c2); float dry = 1. - smoothstep(-1.5, .5, d); c = mix(c, sand, dry); gl_FragColor = vec4(c*max(dim, .2*dry + dim*(1. - dry))*1.25, smoothstep(-17., -9., d));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
	const root = new THREE.Group(), sea = new THREE.Mesh(g, m); sea.renderOrder = 1; root.add(sea); const b = new Builder(), lamp = new Builder(), boat = (x, z, r, col) => { const k = Math.cos(r), s = Math.sin(r), P = (px, pz) => [ x + px * k + pz * s, z - px * s + pz * k ]; b.add(new THREE.SphereGeometry(1, 14, 7, 0, 6.2832, Math.PI / 2, Math.PI / 2), col, x, 2.5, z, 0, r, 0, [ 1.7, 1.7, 5 ]).add(new THREE.TorusGeometry(1, 0.07, 6, 20).rotateX(Math.PI / 2), "#f3ead8", x, 2.5, z, 0, r, 0, [ 1.7, 1, 5 ]); const [ hx, hz ] = P(0, 1.6), [ mx, mz ] = P(0, -0.8); b.round(1.7, 1.6, 2, 0.15, "#fff4dc", hx, 3.2, hz, 0, r, 0).round(2.1, 0.2, 2.5, 0.08, "#c8372d", hx, 4.1, hz, 0, r, 0).tube(0.07, 0.05, 5, "#6a4a34", mx, 5, mz); lamp.ball(0.3, "#ffd98a", mx, 7.6, mz); };
	boat(-46, 560, 0.7, "#2f6fd0"); boat(-92, 640, 1.9, "#d8322b"); boat(176, 380, 0.3, "#2e8f7a"); boat(168, 210, -0.5, "#d9862f"); boat(196, 40, 0.2, "#2f6fd0"); boat(112, 720, 2.6, "#8a4f9a");
	const X = 152, Z = 482; b.tube(9, 6, 2.6, "#6d665f", X, 1.4, Z, 0, 0, 0, 12); for (let i = 0; i < 5; i++) { b.tube(3.1 - i * 0.28, 2.82 - i * 0.28, 4.2, i % 2 ? "#c8372d" : "#fbf6ea", X, 4.8 + i * 4.2, Z, 0, 0, 0, 20); } b.tube(2.5, 2.5, 0.4, "#33383f", X, 24, Z, 0, 0, 0, 20).tube(1.5, 0.1, 1.8, "#c8372d", X, 27.4, Z, 0, 0, 0, 16); lamp.tube(1.1, 1.1, 2.3, "#fff0b8", X, 25.3, Z, 0, 0, 0, 14); const lights = lamp.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), { cast: false });
	const beam = new THREE.Mesh(new THREE.ConeGeometry(13, 170, 24, 1, true).translate(0, -85, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffeeb0", transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); beam.position.set(X, 25.3, Z); beam.onBeforeRender = () => { beam.rotation.y = u.t.value * 0.7; }; root.add(b.mesh(matte), lights, beam); root.visible = false; return root;
}

export function makeTerrain(scene) {
	const group = new THREE.Group(); scene.add(group);
	const n = nx * nz, nor = new Float32Array(n * 3), col = new Float32Array(n * 3), ext = new Float32Array(n * 3), H = (i, j) => HEIGHT[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];
	for (let j = 0, k = 0; j < nz; j++) {
		for (let i = 0; i < nx; i++, k++) {
			const h = HEIGHT[k], a = H(i - 1, j) - H(i + 1, j), b = H(i, j - 1) - H(i, j + 1), l = Math.hypot(a, 2 * cell, b), ny = 2 * cell / l; nor.set([ a / l, ny, b / l ], k * 3);
			const x = x0 + i * cell, z = z0 + j * cell, p = COURSE[NEAR[k]], v = noise2(x / 130, z / 130), w = noise2(x / 34 + 9, z / 34);
			let c = mixc(GRASS, GRASS2, Math.min(1, v * 0.9 + w * 0.3)); c = mixc(c, PINE, smooth(p.floor + 25, p.floor + 120, h));
			ext[k * 3] = Math.max(smooth(0.86, 0.6, ny), smooth(150, 260, h + v * 60)); ext[k * 3 + 1] = smooth(205, 320, h + v * 120 - (1 - ny) * 150 + (w - 0.5) * 60);
			const lat = Math.abs((x - p.x) * -p.dz + (z - p.z) * p.dx - p.river); c = mixc(c, SAND, (1 - smooth(20, 50, lat)) * (h < p.floor + 6 ? 1 : 0));
			// Shadow of the mountains: walk towards the sun and see if a hill is in the way.
			let dark = 0; for (let s = 1.5; s < 60; s *= 1.17) { const y = h + 4 + SUNDIR.y / Math.hypot(SUNDIR.x, SUNDIR.z) * s * cell, m = Math.round(i + SUNDIR.x / 0.738 * s), q = Math.round(j + SUNDIR.z / 0.738 * s); if (m < 0 || q < 0 || m >= nx || q >= nz) { break; } dark = Math.max(dark, smooth(-6, 26, HEIGHT[q * nx + m] - y)); }
			ext[k * 3 + 2] = dark;
			col.set(c, k * 3);
		}
	}
	const mat = mountain(grain());
	const CH = 32;
	for (let cj = 0; cj < nz - 1; cj += CH) {
		for (let ci = 0; ci < nx - 1; ci += CH) {
			const w = Math.min(CH, nx - 1 - ci) + 1, d = Math.min(CH, nz - 1 - cj) + 1, P = new Float32Array(w * d * 3), N = new Float32Array(w * d * 3), C = new Float32Array(w * d * 3), E = new Float32Array(w * d * 3), U = new Float32Array(w * d * 2), idx = [];
			for (let j = 0, q = 0; j < d; j++) { for (let i = 0; i < w; i++, q++) { const k = (cj + j) * nx + ci + i; P.set([ x0 + (ci + i) * cell, HEIGHT[k], z0 + (cj + j) * cell ], q * 3); N.set(nor.subarray(k * 3, k * 3 + 3), q * 3); C.set(col.subarray(k * 3, k * 3 + 3), q * 3); E.set(ext.subarray(k * 3, k * 3 + 3), q * 3); U.set([ ((ci + i) * cell + HEIGHT[k] * 0.8) / 38, ((cj + j) * cell + HEIGHT[k] * 0.55) / 38 ], q * 2); if (i < w - 1 && j < d - 1) { idx.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); } } }
			const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(C, 3)); g.setAttribute("ext", new THREE.BufferAttribute(E, 3)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setIndex(idx);
			const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m);
		}
	}

	// River: a ribbon with moving light.
	const rp = [], rn = [], ri = []; let q = 0;
	for (let s = 1250; s < L - 2100; s += 14, q++) { const r = at(s).river, a = beside(s, r - 34), b = beside(s, r + 34), y = a.p.floor - 1.5; rp.push(a.x, y, a.z, b.x, y, b.z); rn.push(0, s / 30, 1, s / 30); if (q) { const k = q * 2; ri.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
	const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute("uv", new THREE.Float32BufferAttribute(rn, 2)); rg.setIndex(ri); rg.computeVertexNormals();
	const river = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: THREE.UniformsUtils.merge([ THREE.UniformsLib.fog, { t: { value: 0 }, dim: { value: 1 }, sun: { value: SUNDIR } } ]),
		vertexShader: "varying vec2 u; varying vec3 w;\n#include <fog_pars_vertex>\nvoid main(){ u = uv; w = position; vec4 mvPosition = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}",
		fragmentShader: "uniform float t, dim; uniform vec3 sun; varying vec2 u; varying vec3 w;\n#include <common>\n#include <fog_pars_fragment>\nfloat h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }\nvoid main(){ float a = n(vec2(u.x*7., u.y*2.-t*1.6)), b = n(vec2(u.x*16.+a, u.y*5.-t*2.4)); vec3 v = normalize(cameraPosition - w); vec3 nn = normalize(vec3((a-.5)*.5, 1., (b-.5)*.6)); float gl = pow(max(dot(reflect(-sun,nn),v),0.),60.); float fr = pow(1.-max(v.y,0.),3.); vec3 c = mix(vec3(.05,.30,.33), vec3(.10,.46,.48), a); c = mix(c, vec3(.55,.72,.86), fr*.75); float foam = smoothstep(.72,.95,b+.35*pow(abs(u.x*2.-1.),4.)); c = mix(c, vec3(.93,.97,1.), foam*.8) + gl*vec3(1.,.85,.6)*1.6; gl_FragColor = vec4(c*dim,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}" });
	const rm = new THREE.Mesh(rg, river); rm.frustumCulled = false; group.add(rm);

	// Pines, rocks and little houses, in short pieces so that only the near ones are drawn.
	const rng = makeRng(42), o = new THREE.Object3D(), tint = new THREE.Color();
	const pine = (() => { const b = new Builder(); b.tube(0.35, 0.25, 2.4, "#6a4a34", 0, 1.2, 0, 0, 0, 0, 5); for (const [ r, h, y, c ] of [ [ 2.9, 4.6, 4, "#3e6b46" ], [ 2.3, 4, 6.6, "#497a4c" ], [ 1.5, 3.6, 9.2, "#5b8c55" ] ]) { b.add(new THREE.ConeGeometry(r, h, 7), c, 0, y, 0); } return b.geometry(); })();
	const rock = (() => { const g = new THREE.IcosahedronGeometry(2.4, 0); g.scale(1, 0.7, 1.2); const b = new Builder(); b.add(g, "#93897f"); return b.geometry(); })();
	const house = (() => { const b = new Builder(); b.box(7, 4, 5, "#f1e4cc", 0, 2, 0).box(7.2, 1.2, 5.2, "#8a5a3a", 0, 0.6, 0); const r = new THREE.CylinderGeometry(0.1, 4.7, 2.6, 4, 1); r.rotateY(Math.PI / 4); b.add(r, "#c2503a", 0, 5.3, 0, 0, 0, 0, [ 1.25, 1, 0.95 ]); for (const x of [ -2, 0, 2 ]) { b.box(1, 1.3, 0.1, "#2e7f8a", x, 2.4, 2.55).box(1, 1.3, 0.1, "#2e7f8a", x, 2.4, -2.55); } return b.geometry(); })();
	const yak = (() => { const b = new Builder(), F = "#4a362e"; b.ball(1, F, 0, 1.5, 0.2, [ 0.75, 0.75, 1.3 ], 8).ball(0.45, F, 0, 1.25, -1.5, [ 0.8, 0.9, 1.1 ], 7).ball(0.26, "#cbb8a4", 0, 1.0, -1.9, 1, 6); for (const s of [ -1, 1 ]) { b.add(new THREE.ConeGeometry(0.08, 0.7, 5), "#e6ddc8", s * 0.45, 1.8, -1.45, 0, 0, -s * 0.6).tube(0.15, 0.12, 0.95, "#2d201b", s * 0.4, 0.45, -0.7, 0, 0, 0, 5).tube(0.15, 0.12, 0.95, "#2d201b", s * 0.4, 0.45, 1, 0, 0, 0, 5); } return b.geometry(); })();
	const seg = 370, pines = [];
	const matP = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
	for (let s = 0; s < L; s += seg) {
		const P = [], R = [], V = [], Y = [];   // Y: animals, only by the villages, more than a kilometre from the fence
		for (let i = 0; i < 330; i++) { const a = s + rng.next() * seg, p = at(a), t = rng.next(), lat = (rng.next() < 0.5 ? -1 : 1) * (t < 0.3 ? 26 + rng.next() * p.w * 0.75 : p.w * 0.8 + rng.next() * 300), b = beside(a, lat); P.push([ b.x, b.z, lat, a, p ]); }
		for (let i = 0; i < 26; i++) { const a = s + rng.next() * seg, p = at(a), b = beside(a, p.river + (rng.next() < 0.5 ? -1 : 1) * (24 + rng.next() * 26)); R.push([ b.x, b.z, 0, a, p ]); }
		if (s > 1500 && s < L - 2400 && rng.next() < 0.5) { const p = at(s + 180), side = p.river > 0 ? -1 : 1; for (let i = 0; i < 9; i++) { const a = s + 120 + rng.next() * 140, b = beside(a, side * (58 + rng.next() * 60)); V.push([ b.x, b.z, side * 80, a, p ]); if (i < 6) { const c = beside(s + 60 + rng.next() * 60, side * (50 + rng.next() * 50)); Y.push([ c.x, c.z, side * 80, a, p ]); } } }
		const put = (geo, list, size, ok, sink = 0.4) => {
			const good = list.filter(ok); if (!good.length) { return; }
			// Pines that stand where the bay of the coast base is get their own piece, so that they can be hidden there.
			const two = geo === pine ? [ good.filter(q => !inBay(q[0], q[1])), good.filter(q => inBay(q[0], q[1])) ] : [ good, [] ], pair = two.map(a => a.length ? new THREE.InstancedMesh(geo, matP, a.length) : null), at2 = [ 0, 0 ];
			good.forEach(([ x, z ]) => { const w = geo === pine && inBay(x, z) ? 1 : 0, m = pair[w], i = at2[w]++; const k = size * (0.7 + rng.next() * 0.75); o.position.set(x, land(x, z) - sink, z); o.rotation.set(0, rng.next() * 6.28, 0); o.scale.set(k, k * (0.85 + rng.next() * 0.4), k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, tint.setScalar(0.78 + rng.next() * 0.4)); });
			pair.forEach((m, w) => { if (!m) { return; } m.castShadow = true; m.computeBoundingSphere(); group.add(m); m.userData.wet = w === 1; if (geo === pine) { pines.push(m); } });
		};
		const slope = (x, z) => Math.hypot(land(x + 8, z) - land(x - 8, z), land(x, z + 8) - land(x, z - 8)) / 16, wet = (x, z, a, lat) => Math.abs(lat - at(a).river) < 40;
		const base = (x, z) => x > -260 && x < 130 && z < 420 && z > -1080 || Math.abs(x) < 80 && z > 0 && z < 1500;
		put(pine, P, 1.25, ([ x, z, lat, a, p ]) => !base(x, z) && !wet(x, z, a, lat) && land(x, z) < 270 && slope(x, z) < 0.95 && noise2(x / 70, z / 70) > (Math.abs(lat) < p.w * 0.8 ? 0.52 : 0.26));
		put(rock, R, 1.2, ([ x, z ]) => !base(x, z), 0.8); put(house, V, 1.15, ([ x, z, lat, a ]) => !wet(x, z, a, lat) && slope(x, z) < 0.35, 0.8);
		put(yak, Y, 1.5, ([ x, z, lat, a ]) => !wet(x, z, a, lat) && slope(x, z) < 0.3, 0.1);
	}

	// Rope bridges with prayer flags.
	const FLAGS = [ "#2f6fd0", "#f5f3ea", "#d8322b", "#3a9a4c", "#f2c230" ], flags = [];
	for (const s of [ AT.bridge1, AT.bridge2 ]) {
		const p = at(s), y = p.floor + BRIDGE, side = k => { for (let l = 40; l < 420; l += 5) { const b = beside(s, k * l); if (ground(b.x, b.z) > y - 2) { return l; } } return 300; }, l0 = -side(-1), l1 = side(1), b = new Builder(), sag = u => -14 * 4 * u * (1 - u) + 6;
		const N = 60; let prev = null;
		for (let i = 0; i <= N; i++) { const u = i / N, c = beside(s, l0 + (l1 - l0) * u), q = [ c.x, y + sag(u), c.z ]; if (prev) { const mx = (q[0] + prev[0]) / 2, my = (q[1] + prev[1]) / 2, mz = (q[2] + prev[2]) / 2, len = Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]), ry = Math.atan2(q[0] - prev[0], q[2] - prev[2]), rx = -Math.asin((q[1] - prev[1]) / len);
			b.add(new THREE.BoxGeometry(3.2, 0.35, len + 0.1), i % 2 ? "#8a6142" : "#a3764f", mx, my, mz, 0, ry, 0); for (const k of [ -1.6, 1.6 ]) { b.add(new THREE.BoxGeometry(0.16, 0.16, len + 0.2), "#5b4433", mx + Math.cos(ry) * k, my + 2.6, mz - Math.sin(ry) * k, 0, ry, 0); b.box(0.12, 2.6, 0.12, "#5b4433", mx + Math.cos(ry) * k, my + 1.3, mz - Math.sin(ry) * k); } for (let e = 0; e < 3; e++) { flags.push([ prev[0] + (q[0] - prev[0]) * e / 3, my + 2.2, prev[2] + (q[2] - prev[2]) * e / 3, ry ]); } } prev = q; }
		group.add(b.mesh(matte));
	}
	group.userData.flag = (list, parent = group) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.7).translate(0, -0.85, 0), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), list.length); list.forEach(([ x, y, z, ry ], i) => { o.position.set(x, y, z); o.rotation.set(0, ry + Math.PI / 2, 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, tint.set(FLAGS[i % 5])); }); m.frustumCulled = false; parent.add(m); return m; };
	group.userData.flag(flags);

	// Far peaks: a ring of white mountains past the haze.
	const pk = [], pc = [], hz = rgb("#b7cbe2"), lit = rgb("#fff0dc"), dk = rgb("#90a5cc"), cx = 350, cz = -700;
	for (let r = 0; r < 2; r++) { const N = 90, R = 7600 + r * 1500, y = a => { const x = Math.cos(a) * 9, z = Math.sin(a) * 9; return (0.25 + 0.95 * Math.pow(noise2(x + 40 + r * 9, z + 40), 1.4) + 0.32 * noise2(x * 3.1, z * 3.1 + r * 5)) * (1500 + r * 900); };
		for (let i = 0; i < N * 2; i++) { const a = i / N * Math.PI, b = (i + 1) / N * Math.PI, m = (a + b) / 2, A = [ cx + Math.cos(a) * R, y(a) , cz + Math.sin(a) * R ], B = [ cx + Math.cos(b) * R, y(b), cz + Math.sin(b) * R ], g0 = [ cx + Math.cos(a) * (R - 900), -200, cz + Math.sin(a) * (R - 900) ], g1 = [ cx + Math.cos(b) * (R - 900), -200, cz + Math.sin(b) * (R - 900) ], M = [ cx + Math.cos(m) * (R - 380), y(m) * 0.55, cz + Math.sin(m) * (R - 380) ];
			for (const T of [ [ A, B, M ], [ A, M, g0 ], [ B, g1, M ], [ g0, M, g1 ] ]) { const e = new THREE.Vector3(...T[1]).sub(new THREE.Vector3(...T[0])), f = new THREE.Vector3(...T[2]).sub(new THREE.Vector3(...T[0])), nn = e.cross(f).normalize(); if (nn.x * Math.cos(m) + nn.z * Math.sin(m) > 0) { nn.negate(); } const d = Math.max(0, Math.min(1, nn.dot(SUNDIR) * 0.8 + 0.45)); for (const v of T) { pk.push(...v); pc.push(...mixc(hz, mixc(dk, lit, d), smooth(60, 900, v[1]) * (r ? 0.62 : 0.8))); } } } }
	const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pk, 3)); pg.setAttribute("color", new THREE.Float32BufferAttribute(pc, 3));
	const far = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); far.frustumCulled = false; scene.add(far);
	let bay = null; const sea = on => { if (on && !bay) { bay = makeSea(river); group.add(bay); } if (bay) { bay.visible = on; } };      // made when somebody first goes to the coast
	return { group, mat, river, far, pines, sea, flag: group.userData.flag };
}
