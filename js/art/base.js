// The air base: runway, apron, hangar, tower, tea stall, tanker, baggage train and fence.
import * as THREE from "three";
import { Builder, canvas, matte, satin } from "./kit.js";
import { RUNWAY, land } from "../sim/world.js";
import { JET, MARK, ROAD } from "../sim/base.js";
import { MAKE } from "./jets/index.js";
import { asleep } from "./plane.js";

const flat = (w, d, tex, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; return m; };
const speckle = (g, w, h, n, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; const r = 1 + i * 13 % 4; g.fillRect(i * 7919 % w, i * 104729 % h, r, r); } };

export function makeBase(scene, flagMaker) {
	const root = new THREE.Group(); scene.add(root);
	const len = RUNWAY.z0 - RUNWAY.z1 + 40, mid = (RUNWAY.z0 + RUNWAY.z1) / 2;
	const strip = canvas(256, 4096, (g, w, h) => {
		g.fillStyle = "#4d5158"; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, "rgba(255,255,255,.05)", "rgba(0,0,0,.1)");
		const m = h / len; g.fillStyle = "rgba(20,20,24,.28)"; g.fillRect(w * 0.36, h - 330 * m, w * 0.1, 230 * m); g.fillRect(w * 0.54, h - 310 * m, w * 0.1, 230 * m);
		g.fillStyle = "#f2efe4"; g.fillRect(8, 0, 5, h); g.fillRect(w - 13, 0, 5, h);
		for (let z = 60; z < len - 120; z += 42) { g.fillRect(w / 2 - 3, z * m, 6, 22 * m); }
		for (const y of [ h - 52 * m, 26 * m ]) { for (let i = 0; i < 10; i++) { if (i !== 4.5) { g.fillRect(24 + i * 21.5 + (i > 4 ? 6 : 0), y, 11, 26 * m); } } }
		g.fillStyle = "#ef8a2c"; for (const y of [ 120, 190 ]) { g.fillRect(56, h - y * m, 26, 22 * m); g.fillRect(w - 82, h - y * m, 26, 22 * m); }
	});
	root.add(flat(RUNWAY.half * 2 + 4, len, strip, 0, 0.09, mid));
	const slab = canvas(1024, 1024, (g, w, h) => {
		g.fillStyle = "#8f9294"; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, "rgba(255,255,255,.07)", "rgba(0,0,0,.08)"); g.strokeStyle = "rgba(40,44,50,.3)"; g.lineWidth = 2;
		for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
		for (let i = 0; i < 9; i++) { const x = i * 397 % 900 + 50, y = i * 631 % 900 + 50, r = g.createRadialGradient(x, y, 2, x, y, 46); r.addColorStop(0, "rgba(30,28,30,.3)"); r.addColorStop(1, "rgba(30,28,30,0)"); g.fillStyle = r; g.fillRect(x - 50, y - 50, 100, 100); }
	});
	root.add(flat(150, 210, slab, -120, 0.05, 45));
	const way = canvas(256, 128, (g, w, h) => { g.fillStyle = "#7d8184"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, "rgba(255,255,255,.06)", "rgba(0,0,0,.08)"); }); root.add(flat(48, 44, way, -34, 0.07, 45));
	const b = new Builder(), Y = "#f7c331";
	// Yellow taxi line, tanker road and the box where the tanker stops.
	b.box(58, 0.02, 0.35, Y, -53, 0.1, 45);
	for (let z = 134; z > 60; z -= 5) { b.box(0.45, 0.02, 2.6, "#fff4dc", ROAD(z) - 4.3, 0.1, z, 0, -Math.atan2(ROAD(z - 5) - ROAD(z), 5), 0); b.box(0.45, 0.02, 2.6, "#fff4dc", ROAD(z) + 4.3, 0.1, z, 0, -Math.atan2(ROAD(z - 5) - ROAD(z), 5), 0); }
	for (const z of [ 97.6, 82.4 ]) { for (let i = -3; i <= 3; i++) { b.box(0.7, 0.02, 0.5, "#f7c331", ROAD(z) + i * 1.15, 0.11, z); } }
	for (const [ x, z, w, d ] of [ [ 0, -5, 5, 0.5 ], [ 0, 5, 5, 0.5 ], [ -2.5, 0, 0.5, 10.5 ], [ 2.5, 0, 0.5, 10.5 ] ]) { b.box(w, 0.03, d, Y, MARK.x + x, 0.11, MARK.z + z); }
	// Holding point beside the start of the runway.
	const hold = new Builder().box(56, 0.06, 26, "#8b8c91", -48, 0.02, 200).box(56, 0.06, 0.5, "#f7c331", -48, 0.04, 200).box(0.8, 0.06, 22, "#f7c331", -24.6, 0.045, 200).mesh(matte, { cast: false }); root.add(hold);
	// Runway lights and a windsock pole.
	for (let z = RUNWAY.z1; z <= RUNWAY.z0; z += 50) { for (const s of [ -1, 1 ]) { b.tube(0.25, 0.2, 0.5, "#d9dde0", s * 25, 0.25, z).ball(0.24, z < -760 ? "#ff6048" : "#fff2b8", s * 25, 0.6, z, 1, 6); } }
	b.tube(0.14, 0.1, 8, "#e8ecee", -36, 4, 88);
	// Hangar: a round roof, open to the east (plus x).
	const HX = -212, HZ = 40;
	const roof = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 42, 30, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.72, 1), new THREE.MeshStandardMaterial({ color: "#6f8f7c", roughness: 0.6, metalness: 0.25, side: THREE.DoubleSide })); roof.position.set(HX, 1.5, HZ); roof.castShadow = roof.receiveShadow = true; root.add(roof);
	b.span(HX - 21.5, HX - 21, 0, 17, HZ - 23, HZ + 23, "#58665f"); b.span(HX - 21, HX + 21, 0, 1.6, HZ - 24.4, HZ - 23.6, "#a8763f").span(HX - 21, HX + 21, 0, 1.6, HZ + 23.6, HZ + 24.4, "#a8763f");
	for (let i = 0; i < 21; i++) { const a = i / 20 * Math.PI; b.box(1, 1.5, 3.9, i % 2 ? "#f3ead6" : "#ef8a2c", HX + 21.2, 1.5 + Math.sin(a) * 24 * 0.72, HZ + Math.cos(a) * 24, Math.atan2(Math.cos(a) * 0.72, -Math.sin(a)) * -1 + Math.PI / 2 + Math.PI / 2, 0, 0); }
	const nameSign = title => canvas(1024, 160, (g, w, h) => { g.fillStyle = "#17525c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f7b32b"; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = "#fff4dc"; g.font = "900 70px 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(`${title} AIR BASE`, w / 2, h * 0.38); g.font = "700 40px 'Kohinoor Devanagari', 'Noto Sans Devanagari', sans-serif"; g.fillStyle = "#f7b32b"; g.fillText("पतंग टीला  ·  चाय पहले, आसमान बाद में", w / 2, h * 0.76); });
	const sm = new THREE.Mesh(new THREE.PlaneGeometry(27, 4.2), new THREE.MeshStandardMaterial({ map: nameSign("KITE HILL"), roughness: 0.8 })); sm.position.set(HX + 23.4, 21.4, HZ); sm.rotation.y = Math.PI / 2; root.add(sm); b.box(0.4, 5, 0.4, "#5b4433", HX + 23, 18.6, HZ - 9).box(0.4, 5, 0.4, "#5b4433", HX + 23, 18.6, HZ + 9);
	// Tower.
	const TX = -72, TZ = 132; b.round(9, 15, 9, 0.4, "#f1e4cc", TX, 7.5, TZ).box(9.2, 1.4, 9.2, "#c2503a", TX, 0.7, TZ).box(9.2, 0.9, 9.2, "#ef8a2c", TX, 12.2, TZ).tube(6.4, 7.2, 1, "#c2503a", TX, 15.4, TZ, 0, 0, 0, 8).tube(6.6, 7.6, 0.6, "#c2503a", TX, 20.4, TZ, 0, 0, 0, 8).add(new THREE.ConeGeometry(7.6, 3, 8), "#a8402e", TX, 22.2, TZ).tube(0.1, 0.06, 6, "#e8ecee", TX, 26, TZ).tube(5.4, 5.8, 0.4, "#3a4a52", TX, 16, TZ, 0, 0, 0, 8);
	for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.box(0.3, 4.6, 0.3, "#f1e4cc", TX + Math.sin(a) * 6.3, 18, TZ + Math.cos(a) * 6.3); } for (let i = 0; i < 3; i++) { b.box(0.15, 1.6, 1.3, "#2e7f8a", TX - 4.5, 3.5 + i * 3.4, TZ - 1.8).box(1.3, 1.6, 0.15, "#2e7f8a", TX + 1.8, 3.5 + i * 3.4, TZ - 4.5).box(0.15, 1.6, 1.3, "#2e7f8a", TX - 4.5, 3.5 + i * 3.4, TZ + 1.8).box(0.15, 1.6, 1.3, "#2e7f8a", TX + 4.5, 3.5 + i * 3.4, TZ - 1.8); }
	const win = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.1, 4.4, 8, 1, true), new THREE.MeshStandardMaterial({ color: "#7fc4d0", roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); win.position.set(TX, 18, TZ); root.add(win);
	// Tea stall, crates, drums, cones.
	const SX = -182, SZ = 88; b.box(7, 1.2, 1.2, "#8a5a3a", SX, 0.6, SZ).box(7.4, 0.14, 1.5, "#c98f4e", SX, 1.25, SZ).box(0.16, 3.4, 0.16, "#5b4433", SX - 3.4, 1.7, SZ).box(0.16, 3.4, 0.16, "#5b4433", SX + 3.4, 1.7, SZ).box(0.16, 3, 0.16, "#5b4433", SX - 3.4, 1.5, SZ + 3).box(0.16, 3, 0.16, "#5b4433", SX + 3.4, 1.5, SZ + 3); for (let i = 0; i < 8; i++) { b.box(1, 0.1, 5, i % 2 ? "#f3ead6" : "#d8463c", SX - 3.5 + i, 3.4, SZ + 1, 0.12, 0, 0); } b.tube(0.35, 0.28, 0.5, "#c9ced2", SX - 1.6, 1.6, SZ).tube(0.3, 0.3, 0.35, "#8f8f94", SX, 1.5, SZ); for (let i = 0; i < 5; i++) { b.tube(0.07, 0.09, 0.16, "#e9c9a0", SX + 1 + i * 0.3, 1.4, SZ); }
	for (const [ x, z, c ] of [ [ -182, 18, "#a3764f" ], [ -180.4, 18.4, "#8a6142" ], [ -181.4, 16.6, "#b58a5c" ] ]) { b.box(1.5, 1.5, 1.5, c, x, 0.75, z); } b.box(1.5, 1.5, 1.5, "#a3764f", -181.3, 2.25, 17.6, 0, 0.4); for (let i = 0; i < 5; i++) { b.tube(0.55, 0.55, 1.6, i % 2 ? "#2e7f8a" : "#d8463c", -181 + (i % 3) * 1.2, 0.8, 11 + Math.floor(i / 3) * 1.2); }
	for (const [ x, z ] of [ [ -80, 36 ], [ -80, 54 ], [ -100, 34.5 ], [ -112, 38 ], [ -127, 100.5 ], [ -109, 100.5 ], [ -125, 79 ], [ -104.6, 80 ] ]) { b.add(new THREE.ConeGeometry(0.35, 1, 10), "#ff6a2b", x, 0.5, z).box(0.8, 0.08, 0.8, "#33363a", x, 0.05, z).tube(0.22, 0.17, 0.2, "#fff", x, 0.55, z); }
	// The mission board behind the three pilots.
	b.box(7.4, 3.6, 0.2, "#5b4433", -153, 2.7, 6.2).box(0.2, 4.4, 0.2, "#5b4433", -156.2, 2.2, 6.4).box(0.2, 4.4, 0.2, "#5b4433", -149.8, 2.2, 6.4);
	const m = b.mesh(matte); root.add(m);
	const map = canvas(1024, 480, (g, w, h) => { g.fillStyle = "#24463f"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); for (let x = 0; x <= w; x += 20) { g.lineTo(x, 60 + i * 44 + Math.sin(x / 90 + i) * 22 + Math.sin(x / 37 + i * 2) * 9); } g.stroke(); } g.strokeStyle = "#7fd0e0"; g.lineWidth = 10; g.beginPath(); for (let x = 0; x <= w; x += 20) { g.lineTo(x, 240 + Math.sin(x / 120) * 70); } g.stroke(); g.strokeStyle = "#f7c331"; g.setLineDash([ 18, 14 ]); g.lineWidth = 6; g.beginPath(); g.moveTo(80, 390); g.bezierCurveTo(300, 60, 700, 60, 930, 330); g.stroke(); g.setLineDash([]); g.fillStyle = "#ff6a5a"; for (const [ x, y ] of [ [ 560, 110 ], [ 660, 140 ], [ 740, 180 ] ]) { g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 18, y + 14); g.lineTo(x - 18, y + 14); g.fill(); } });
	const mm = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), new THREE.MeshStandardMaterial({ map, roughness: 0.9 })); mm.position.set(-153, 2.8, 6.31); root.add(mm);
	const fl = []; for (let i = 0; i <= 26; i++) { const u = i / 26; fl.push([ TX + 3 + (-36 - TX - 3) * u, 14 - 7 * u - 9 * u * (1 - u), TZ - 4 + (88 - TZ + 4) * u, 0.7 ]); } flagMaker(fl, root); const fl2 = []; for (let i = 0; i <= 14; i++) { const u = i / 14; fl2.push([ SX - 3.4 + 6.8 * u, 4.4 - 2 * u * (1 - u), SZ - 1.4, Math.PI / 2 ]); } const f2 = flagMaker(fl2, root); f2.scale.set(1, 1, 1);
	fence(root);
	// Windsock.
	const sock = new THREE.Group(); sock.position.set(-36, 7.8, 88); sock.scale.setScalar(1.7); for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.62 - i * 0.08, 0.7 - i * 0.08, 1.1, 12, 1, true).rotateZ(Math.PI / 2), new THREE.MeshLambertMaterial({ color: i % 2 ? "#fff4dc" : "#ef6a2c", side: THREE.DoubleSide })); s.position.x = -0.6 - i * 1.05; sock.add(s); } root.add(sock);
	// Two more jets asleep in the hangar line.
	for (const [ x, z, h ] of [ [ -204, 31, 1.571 ], [ -204, 50, 1.571 ], [ -92, -24, 1.571 ] ]) { const j = asleep(MAKE.tejas()); j.position.set(x, 0.05, z); j.rotation.y = -h; root.add(j); }
	return { root, sock, tower: { x: TX, z: TZ }, name(t) { const old = sm.material.map; sm.material.map = nameSign(t.toUpperCase()); old.dispose(); } };
}

export function makeTanker() {
	const root = new THREE.Group(), b = new Builder(); root.rotation.order = "YXZ";
	b.round(2.4, 0.4, 8, 0.1, "#2b2f34", 0, 0.9, 0).round(2.5, 1.5, 2.3, 0.25, "#f7b32b", 0, 1.8, -2.9).round(2.35, 1.0, 1.7, 0.25, "#f7b32b", 0, 2.75, -2.7).box(2.0, 0.72, 0.05, "#2b4a58", 0, 2.75, -3.57, 0.06).box(0.05, 0.6, 1.1, "#2b4a58", 1.19, 2.75, -2.7).box(0.05, 0.6, 1.1, "#2b4a58", -1.19, 2.75, -2.7);
	b.add(new THREE.CapsuleGeometry(1.22, 3.4, 6, 20), "#e9e4d4", 0, 2.3, 1.2, Math.PI / 2, 0, 0).add(new THREE.CylinderGeometry(1.25, 1.25, 0.4, 20), "#d8463c", 0, 2.3, -0.3, Math.PI / 2).add(new THREE.CylinderGeometry(1.25, 1.25, 0.4, 20), "#2e7f8a", 0, 2.3, 2.7, Math.PI / 2);
	for (const s of [ -1, 1 ]) { b.ball(0.2, "#fff8d8", s * 0.85, 1.6, -4.05, 1, 8).box(0.4, 0.2, 0.06, "#d8322b", s * 0.9, 1.3, 4.0).box(0.1, 0.4, 0.3, "#2b2f34", s * 1.4, 2.7, -3.5); }
	b.box(2.2, 0.35, 0.2, "#d8463c", 0, 1.05, -4.1).round(1.2, 0.35, 0.4, 0.1, "#ff6a2b", 0, 3.4, -2.6);
	// A garland, as every good truck has.
	for (let i = 0; i <= 12; i++) { const u = i / 12; b.ball(0.13, i % 2 ? "#f28a1e" : "#f7d04a", -1.1 + 2.2 * u, 2.35 - 0.5 * 4 * u * (1 - u), -4.1, 1, 6); }
	root.add(b.mesh(satin)); const wheels = [];
	for (const [ x, z ] of [ [ -1.1, -2.7 ], [ 1.1, -2.7 ], [ -1.1, 1.6 ], [ 1.1, 1.6 ], [ -1.1, 2.9 ], [ 1.1, 2.9 ] ]) { const w = new Builder(); w.tube(0.6, 0.6, 0.45, "#1d1f22", 0, 0, 0, 0, 0, Math.PI / 2, 16).tube(0.3, 0.3, 0.48, "#f7b32b", 0, 0, 0, 0, 0, Math.PI / 2, 8).box(0.5, 0.12, 0.9, "#8f9294", 0, 0, 0); const m = w.mesh(matte); m.position.set(x, 0.6, z); root.add(m); wheels.push(m); }
	return { root, wheels };
}
// Baggage tractor and two trailers.
export function makeTug() {
	const cars = [], add = (b, wheels) => { const root = new THREE.Group(); root.rotation.order = "YXZ"; root.add(b.mesh(satin)); const w = wheels.map(([ x, z, r ]) => { const q = new Builder(); q.tube(r, r, 0.3, "#1d1f22", 0, 0, 0, 0, 0, Math.PI / 2, 14).tube(r * 0.5, r * 0.5, 0.32, "#e8ecee", 0, 0, 0, 0, 0, Math.PI / 2, 8).box(0.33, r * 0.3, r * 1.2, "#8f9294", 0, 0, 0); const m = q.mesh(matte); m.position.set(x, r, z); root.add(m); return m; }); cars.push({ root, w }); };
	const t = new Builder(); t.round(1.6, 0.75, 2.9, 0.12, "#f7c331", 0, 0.85, 0).round(1.5, 0.35, 1.1, 0.1, "#f7c331", 0, 1.35, -0.85).box(1.64, 0.16, 2.94, "#23262a", 0, 0.62, 0).round(1.2, 0.2, 0.6, 0.08, "#23262a", 0, 1.3, 0.55).round(1.2, 0.6, 0.16, 0.07, "#23262a", 0, 1.6, 0.9);
	for (const x of [ -0.7, 0.7 ]) { t.box(0.07, 1.2, 0.07, "#23262a", x, 1.85, 1.15).box(0.07, 1.1, 0.07, "#23262a", x, 1.85, -0.3).ball(0.12, "#fff8d8", x * 0.8, 1.2, -1.46, 1, 8); } t.round(1.6, 0.08, 1.7, 0.03, "#f3ead6", 0, 2.45, 0.42).ball(0.15, "#ff7a1e", 0, 2.58, 0.4, 1, 8).add(new THREE.TorusGeometry(0.22, 0.03, 6, 14), "#23262a", 0, 1.62, -0.05, -0.9);
	add(t, [ [ -0.75, -0.95, 0.36 ], [ 0.75, -0.95, 0.36 ], [ -0.75, 0.95, 0.42 ], [ 0.75, 0.95, 0.42 ] ]);
	for (const load of [ [ "#a3764f", "#8a6142", "#c98f4e" ], [ "#5f7f8f", "#c2503a", "#5f7f8f" ] ]) { const b = new Builder(); b.box(1.6, 0.14, 2.7, "#7d8184", 0, 0.62, 0).box(0.1, 0.08, 1.4, "#33363a", 0, 0.55, -1.9).box(1.6, 0.4, 0.06, "#f7c331", 0, 0.85, 1.35).box(1.6, 0.4, 0.06, "#f7c331", 0, 0.85, -1.35); load.forEach((c, i) => { b.round(1.25, 0.75, 0.78, 0.05, c, 0, 1.08, -0.85 + i * 0.85).box(1.27, 0.08, 0.1, "#e8ecee", 0, 1.2, -0.85 + i * 0.85); }); add(b, [ [ -0.75, -0.85, 0.28 ], [ 0.75, -0.85, 0.28 ], [ -0.75, 0.85, 0.28 ], [ 0.75, 0.85, 0.28 ] ]); }
	return cars;
}
// STOP on one side, GO on the other.
export function makePaddle() {
	const face = (bg, text) => canvas(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "900 82px 'Arial Rounded MT Bold', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 134); });
	const root = new THREE.Group(), pole = new Builder().tube(0.025, 0.025, 1.5, "#e8ecee", 0, 0.35, 0).mesh(matte); root.add(pole);
	[ [ "#d8322b", "STOP", 0 ], [ "#2f9e58", "GO", Math.PI ] ].forEach(([ c, t, y ]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), new THREE.MeshStandardMaterial({ map: face(c, t), roughness: 0.7 })); m.position.set(0, 1.3, y ? -0.012 : 0.012); m.rotation.y = y; m.castShadow = true; root.add(m); });
	return root;
}
// Wire fence round the whole airfield.
export const FENCE = { x0: -262, x1: 122, z0: -1070, z1: 420 };
function fence(root) {
	const { x0, x1, z0, z1 } = FENCE, wire = canvas(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = "#98a3a8"; g.lineWidth = 5; for (let i = -4; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 128, 128); g.moveTo(i * 32, 0); g.lineTo(i * 32 - 128, 128); g.stroke(); } }); wire.wrapS = wire.wrapT = THREE.RepeatWrapping;
	const mat = new THREE.MeshLambertMaterial({ map: wire, transparent: true, side: THREE.DoubleSide }), posts = [], H = 2.6;
	for (const [ ax, az, bx, bz ] of [ [ x0, z0, x1, z0 ], [ x1, z0, x1, z1 ], [ x1, z1, x0, z1 ], [ x0, z1, x0, z0 ] ]) { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 6), pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const u = i / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, y = land(x, z); pos.push(x, y - 0.1, z, x, y + H, z); uv.push(i * 9, 0, i * 9, 3.9); posts.push([ x, y, z ]); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); root.add(new THREE.Mesh(g, mat)); }
	const p = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, H + 0.5, 6).translate(0, H / 2, 0), new THREE.MeshLambertMaterial({ color: "#c3cbd0" }), posts.length), m = new THREE.Matrix4(); posts.forEach(([ x, y, z ], i) => p.setMatrixAt(i, m.makeTranslation(x, y, z))); p.frustumCulled = false; root.add(p);
}
