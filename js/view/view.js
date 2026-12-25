// Reads the simulation and moves everything you can see. It never changes the game.
import * as THREE from "three";
import { SHOW, latOf } from "../sim/jobs/map.js";
import { L, RUNWAY, at, beside, ground, noise2, wrap } from "../sim/world.js";
import { GATES, SPEED } from "../sim/flight.js";
import { JET, MARK, ROAD, clearNow } from "../sim/base.js";
import { PILOTS } from "../sim/story.js";
import { makeTerrain } from "../art/terrain.js";
import { makeBase, makePaddle, makeTanker, makeTug } from "../art/base.js";
import { MAKE } from "../art/jets/index.js";
import { makeDrone, makeRocket, makeTransport, tintDrone } from "../art/jet.js";
import { helmetOf } from "../art/family.js";
import { CAST, person } from "../art/people.js";
import { POSES, mixPose } from "../art/poses.js";
import { Builder, matte } from "../art/kit.js";
import { Puffs, Trail, Wind } from "./scene.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = u => u * u * (3 - 2 * u);
const turnTo = (a, b, k, dt) => { let d = (b - a) % 6.2832; if (d > Math.PI) { d -= 6.2832; } if (d < -Math.PI) { d += 6.2832; } return a + d * (1 - Math.exp(-k * dt)); };
// A place in the jet's own metres, on the apron.
const onApron = ([ x, y, z ]) => [ JET.x - z, y, JET.z + x ];
const between = (list, x, k) => { const a = Math.min(list.length - 2, Math.floor(x)), u = x - a; return list[a][k].map((v, i) => v + (list[a + 1][k][i] - v) * u); };

// A person that remembers its last pose, so that every change is soft.
export class Actor {
	constructor(kind, scene) { this.p = person(kind); this.root = this.p.root; this.root.rotation.order = "YXZ"; this.yaw = 0; this.last = null; this.to = null; scene.add(this.root); }
	at(x, y, z, yaw) { this.root.position.set(x, y, z); if (yaw !== undefined) { this.yaw = yaw; this.root.rotation.y = yaw; } return this; }
	face(x, z, dt = 9) { this.yaw = turnTo(this.yaw, Math.atan2(this.root.position.x - x, this.root.position.z - z), 9, dt); this.root.rotation.y = this.yaw; }
	pose(q, dt) { for (const s of [ "R", "L" ]) { this.p.hold(s, q["f" + s] || this.grip?.[s] || "rest"); } this.p.live(Math.min(dt, 0.05)); this.last = this.last && dt < 1 ? mixPose(this.last, q, 1 - Math.exp(-12 * dt)) : q; this.p.setPose(this.last); }
	walkTo(x, z, speed, dt, idle, t) { const q = this.root.position, dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d < 0.06) { this.pose(idle, dt); return true; } const s = Math.min(d, speed * dt); q.x += dx / d * s; q.z += dz / d * s; this.step = (this.step || 0) + s * (speed > 3 ? 2.1 : 3.4); this.yaw = turnTo(this.yaw, Math.atan2(-dx, -dz), 12, dt); this.root.rotation.y = this.yaw; this.pose(speed > 3 ? POSES.run(this.step) : POSES.walk(this.step), dt); return false; }
}

export class View {
	constructor(sc) {
		this.sc = sc; const scene = sc.scene; this.time = 0;
		this.land = makeTerrain(scene); this.base = makeBase(scene, this.land.flag);
		this.jets = {}; this.use("tejas"); this.tanker = makeTanker(); scene.add(this.tanker.root); this.tug = makeTug(); this.tug.forEach(c => scene.add(c.root)); this.driver = new Actor("hand", scene); this.guard = new Actor("guard", scene); this.paddle = makePaddle(); this.guard.root.add(this.paddle);
		this.drones = [ 0, 1, 2 ].map(() => { const d = makeDrone(); d.visible = false; scene.add(d); return d; }); this.rockets = [ 0, 1, 2, 3 ].map(() => { const r = makeRocket(); r.visible = false; scene.add(r); return r; }); this.enemy = makeRocket("#5a4152"); this.enemy.scale.setScalar(2); this.enemy.visible = false; scene.add(this.enemy);
		this.plane = makeTransport(); scene.add(this.plane); this.mist = new THREE.Group(); const cm = new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#aab8c8", emissiveIntensity: 0.55, transparent: true, opacity: 0.94 }); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), cm), r = 26 + noise2(i * 3.1, 2) * 34; m.scale.set(r * 1.5, r * 0.62, r); m.position.set((i % 13 - 6) * 26 + noise2(i, 5) * 20, 20 + (i > 12 ? 26 : 0) + noise2(i, 9) * 16, -420 - noise2(i, 1) * 90); this.mist.add(m); } this.mist.visible = false; scene.add(this.mist);
		this.who = { ops: new Actor("ops", scene), wso: new Actor("wso", scene), fuel: new Actor("fuel", scene), engine: new Actor("engine", scene), marshal: new Actor("marshal", scene), tower: new Actor("tower", scene) }; this.pilots = PILOTS.map(p => new Actor(p.id, scene));
		const stick = () => { const b = new Builder(); b.tube(0.035, 0.045, 0.34, "#26282c", 0, 0, 0).pill(0.06, 0.62, "#ff5a1f", 0, 0.5, 0); const m = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: "#ff4a10", emissiveIntensity: 0.7 })); m.position.y = this.who.marshal.p.height * 0.095; return m; };
		this.who.marshal.grip = { R: "fist", L: "fist" }; this.guard.grip = { R: "fist" }; this.who.ops.grip = { L: "fist" }; this.who.marshal.p.anchors.handR.add(stick()); this.who.marshal.p.anchors.handL.add(stick());
		// Things in hands: a board, a small torch, a cup of chai.
		const pad = new Builder().box(0.3, 0.02, 0.4, "#8a5a3a", 0, 0, 0).box(0.26, 0.03, 0.34, "#fbf8ee", 0, 0.01, 0.01).mesh(matte); pad.position.set(0, 0.2, -0.08); pad.rotation.x = 0.7; this.who.ops.p.anchors.handL.add(pad);
		this.hose = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: "#22252a", roughness: 0.6 })); this.hose.castShadow = true; scene.add(this.hose);
		this.pool = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#5a4a78", roughness: 0.05, metalness: 0.7, transparent: true, opacity: 0.7 })); this.pool.position.set(-102.6, 0.14, 48); this.pool.visible = false; scene.add(this.pool);
		this.ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.25, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#f7c331", transparent: true, opacity: 0.9, depthWrite: false })); scene.add(this.ring);
		this.gates = GATES.map((q, i) => { const p = at(q.s), g = new THREE.Group(), m = new THREE.Mesh(new THREE.TorusGeometry(19, 1.3, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffb02e", fog: false, transparent: true, opacity: 0.95 })); m.rotation.z = Math.PI / 6; g.add(m); g.position.set(p.x, q.y, p.z); g.rotation.y = -p.h; g.visible = false; g.userData = { m, i }; scene.add(g); return g; });
		this.puffs = new Puffs(scene); this.trails = [ new Trail(scene, 46, 0.22), new Trail(scene, 46, 0.22) ]; this.wind = new Wind(scene);
		this.flash = new THREE.PointLight("#ffb060", 0, 500, 1.4); scene.add(this.flash); this.cone = new THREE.Mesh(new THREE.ConeGeometry(6, 5, 24, 1, true).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); scene.add(this.cone);
		this.mirror = new THREE.PerspectiveCamera(38, 2.4, 1, 14000);
		this.cam = { pos: V(-60, 16, 118), look: V(-150, 4, 30), fov: 50, roll: 0 }; this.from = null; this.blend = 1; this.shake = 0; this.prev = null; this.fh = 0;
		this.mates = {}; this.reset();
	}
	// Which jet stands on the apron and flies.
	use(id) { if (!this.jets[id]) { const j = this.jets[id] = MAKE[id](); this.sc.scene.add(j.root); j.at = j.spots.map(r => r.map(onApron)); } this.jet = this.jets[id]; for (const k in this.jets) { this.jets[k].root.visible = k === id; } this.surf = this.old = null; this.jet.pilot.alone = false; return this.jet; }
	reset(g) {
		this.use(g ? g.jet.id : "tejas"); this.two = !!g && !!g.jet.back; this.jet.pilot.alone = [ "solo", "form" ].includes(g?.task?.id);
		this.puffs.clear(); this.trails.forEach(t => t.clear()); this.pool.visible = false; if (this.hoop) { this.hoop.visible = false; } if (this.line) { this.line.visible = false; } this.phase = ""; this.lookOut = false; this.cover = 1; this.camReady = false; this.endAt = null; this.shake = 0; this.flash.intensity = 0; this.coneT = 9; this.wheelTurn = 0; this.picked = null; this.jet.arms.forEach(a => { a.visible = true; });
		this.driver.root.visible = this.guard.root.visible = true; if (g && g.task) { this.look = g.task.look || "aditya"; this.jet.seat(helmetOf(this.look)); } this.calmSky(); if (this.slot) { this.slot.visible = false; } this.prev = null; this.old = null;
		this.pilots.forEach((p, i) => p.at(-155.6 + i * 2.6, 0.06, 10, Math.PI)); this.who.ops.at(-147.9, 0.06, 8.6); this.who.ops.face(-153, 10, 9); this.who.fuel.at(-104.6, 0.06, 48.6, -Math.PI / 2); this.who.engine.at(-99, 0.06, 48.6, 0); this.who.marshal.at(-72, 0.06, 45, Math.PI / 2);
		for (const a of [ ...this.pilots, ...Object.values(this.who) ]) { a.root.visible = true; a.last = null; } this.who.wso.root.visible = this.two; this.who.wso.at(-158.1, 0.06, 10.6, Math.PI);
	}
	calmSky() { if (this.mate) { this.mate.root.visible = false; } if (this.drop) { this.drop.root.visible = false; this.drop.root.scale.setScalar(1); } }
	// For the scenes of the career: only the place, and one jet asleep on the apron.
	empty() { for (const a of [ ...this.pilots, ...Object.values(this.who), this.driver, this.guard ]) { a.root.visible = false; } for (const m of [ ...this.drones, ...this.rockets, ...this.gates, this.enemy, this.plane, this.mist, this.hose, this.pool, this.ring, this.cone, this.wind.mesh, ...(this.hoop ? [ this.hoop ] : []), ...(this.line ? [ this.line ] : []) ]) { m.visible = false; } this.trails.forEach(t => t.clear()); this.puffs.clear(); this.rumble = 0; this.shake = 0; this.calmSky(); if (this.slot) { this.slot.visible = false; } }
	park(id, helmet) { const J = this.use(id); this.two = false; J.root.position.set(JET.x - Math.max(0, J.nose - 7.9) * 2, 0.06, JET.z); J.root.rotation.set(0, -Math.PI / 2, 0); J.body.position.set(0, 0, 0); J.body.rotation.set(0, 0, 0); J.gear.visible = true; J.wheelsOut(1); J.arms.forEach(a => { a.visible = true; }); J.fault("", 0); J.glow(0, 0); J.pilot.visible = false; if (helmet) { J.seat(helmet); } this.tanker.root.position.set(-108, 0.06, 74); this.tanker.root.rotation.set(0, 0, 0); this.phase = ""; }
	// Things that happen once.
	event(e, g) {
		const P = this.puffs, f = g.fly, j = this.jet.root.position;
		if (e.type === "picked") { this.jet.seat(CAST[PILOTS[e.i].id].helmet); this.picked = { i: e.i, t: 0 }; }
		if (e.type === "bump") { this.shake = 0.5; P.burst(e.x, 1, e.z, 14, 2, { size: 1, life: 0.8, colour: "#cdbfa5", alpha: 0.5, drag: 2 }); }
		if (e.type === "fixed") { const s = this.jet.at[g.eng.at][0]; P.burst(s[0], s[1] + 0.4, s[2] + 0.5, 22, 2.6, { size: 0.22, grow: -0.6, life: 0.8, colour: "#ffe27a", alpha: 1, g: 3 }); }
		if (e.type === "ready") { this.shake = Math.max(this.shake, 0.2); }
		if (e.type === "mach") { this.coneT = 0; this.shake = 0.7; }
		if (e.type === "boom" || e.type === "crash" || e.type === "dodged" || e.type === "fled") {
			const big = e.type !== "fled"; if (big) { const k = e.type === "crash" ? 0.5 : 1; P.burst(e.x, e.y, e.z, 20, 22 * k, { size: 24 * k, grow: 2.4, life: 2.8, colour: "#b9a294", to: "#8f8c96", alpha: 0.4, drag: 1.2, late: true }); P.burst(e.x, e.y, e.z, 34, 46 * k, { size: 22 * k, grow: 1.4, life: 0.9, colour: "#ffd95a", to: "#ff7a1e", alpha: 0.9, drag: 2.4 }); P.burst(e.x, e.y, e.z, 16, 14 * k, { size: 20 * k, grow: 0.8, life: 0.7, colour: "#fffdf0", to: "#ffe27a", alpha: 1, drag: 2 }); P.burst(e.x, e.y, e.z, 60, 110 * k, { size: 3.4 * k, grow: -0.7, life: 1.5, colour: "#ffe9a0", to: "#ff5a1f", alpha: 1, g: 26 }); this.flash.position.set(e.x, e.y + 6, e.z); this.flash.intensity = e.type === "crash" ? 7000 : 60000; this.shake = e.type === "crash" ? 2.2 : 1; } else { P.burst(e.x, e.y, e.z, 12, 12, { size: 8, life: 1.2, colour: "#ffffff", alpha: 0.5 }); }
		}
		if (e.type === "hoop" && e.ok) { P.burst(e.x, e.y, e.z, 26, 30, { size: 1.1, grow: -0.3, life: 0.9, colour: "#ffd45a", to: "#fff4dc", alpha: 1, g: 9 }); }
		if (e.type === "puff") { P.burst(e.x, e.y, e.z, 14, 14, { size: 7, life: 1.4, colour: "#d8c9ae", alpha: 0.6, drag: 2 }); }
		if (e.type === "flare") { this.flareT = 0.5; }
		if (e.type === "touch") { this.shake = 0.35 + (2 - e.q) * 0.6; for (const s of [ -1.5, 1.5 ]) { P.burst(j.x + s, 0.5, j.z + 2, 16, 4, { size: 2.6, grow: 2, life: 1.3, colour: "#f1f1f1", alpha: 0.6, drag: 2, v: [ 0, 1.5, -20 ] }); } }
		if (e.type === "cough" || e.type === "dry") { P.burst(j.x, j.y + 2, j.z, 14, 6, { size: 3, grow: 2, life: 1.2, colour: "#3a3638", alpha: 0.7 }); this.shake = 0.8; }
		if (e.type === "around" || e.type === "again") { this.camReady = false; this.trails.forEach(t => t.clear()); }
		if (e.type === "bridge") { this.shake = 0.6; }
		if (e.type === "jump") { this.drop ||= this.canopy(); this.drop.root.position.set(e.x, e.y + 14, e.z); this.drop.root.visible = true; this.drop.t = 0; P.burst(e.x, e.y, e.z, 26, 16, { size: 12, grow: 2, life: 2, colour: "#6a6064", to: "#9a9296", alpha: 0.6, drag: 1.4 }); }
		if (e.type === "hop") { this.camReady = false; this.prev = null; this.trails.forEach(k => k.clear()); }
	}
	set(pos, look, fov, roll = 0) { const c = this.cam; c.pos.copy(pos); c.look.copy(look); c.fov = fov; c.roll = roll; }

	update(g, dt, alpha, title) {
		this.time += dt; const t = this.time, ph = g.phase, S = this.sc, J = this.jet, f = g.fly, flight = ph === "takeoff" || (ph === "end" && f);
		if (ph !== this.phase) { this.enter(ph, g); }
		this.land.river.uniforms.t.value = t; const blow = this.blow = damp(this.blow || 0, ph === "tower" && g.tow.kind === "wind" && !clearNow(g.tow, g.t + 0.2) ? 1 : 0, 6, dt); this.base.sock.rotation.set(0, 0.5 + (0.2 + 0.5 * blow) * Math.sin(t * (0.7 + 3 * blow)), 0.12 + 0.06 * Math.sin(t * 3) + blow * (0.1 + 0.14 * Math.sin(t * 17)) - (ph === "tower" && g.tow.kind === "wind" ? (1 - blow) * 0.9 : 0)); if (ph !== "tower") { this.plane.visible = false; this.mist.visible = !!f && g.tow.bad === "cloud" && f.t < 7; this.lookOut = false; } this.blend = Math.min(1, this.blend + dt / 0.85);
		J.pilot.visible = [ "marshal", "tower", "takeoff" ].includes(ph) || (ph === "end" && false); this.ring.visible = false; this.hose.visible = false;
		this.people(g, dt, t, title);
		if (!flight) { this.ground(g, dt, t, title); } else { this.flight(g, dt, t, alpha, ph); }
		this.shot(dt);
	}
	// Smoke, camera moves and shaking: the same for flights and scenes.
	shot(dt) {
		const S = this.sc, t = this.time;
		this.flash.intensity *= Math.exp(-7 * dt); this.puffs.update(dt, innerHeight * S.renderer.getPixelRatio() * 0.9);
		const c = this.cam, cam = S.camera, k = ease(this.blend); if (this.from && k < 1) { cam.position.lerpVectors(this.from.pos, c.pos, k); cam.position.y += Math.sin(k * Math.PI) * this.from.arc; this.eye = V().lerpVectors(this.from.look, c.look, k); cam.fov = this.from.fov + (c.fov - this.from.fov) * k; } else { cam.position.copy(c.pos); this.eye = c.look.clone(); cam.fov = c.fov; }
		this.shake = Math.max(0, this.shake - this.shake * 3.2 * dt); const s = this.shake + (this.rumble || 0), n = q => (noise2(t * 21 + q, q * 7) - 0.5) * 2; cam.lookAt(this.eye); cam.rotateZ(-c.roll); cam.rotateX(n(1) * s * 0.016); cam.rotateY(n(5) * s * 0.016); cam.rotateZ(n(9) * s * 0.012);
		cam.updateProjectionMatrix(); cam.updateMatrixWorld();
	}
	enter(ph, g) {
		const first = !this.phase; this.phase = ph; this.t0 = this.time;
		if (!first) { const cam = this.sc.camera; this.from = { pos: cam.position.clone(), look: (this.eye || this.cam.look).clone(), fov: cam.fov, arc: ph === "tower" ? 14 : 3 }; this.blend = ph === "takeoff" || ph === "end" ? 1 : 0; }
		if (ph === "takeoff") { this.camReady = false; this.fh = 0; }
		if (ph === "end") { this.endAt = { x: this.jet.root.position.x, z: this.jet.root.position.z }; }
	}

	people(g, dt, t, title) {
		const W = this.who, ph = g.phase, late = t - (this.t0 || 0);
		// Pilots at the board.
		if (ph === "alarm" || ph === "ops" || ph === "fuel") {
			this.pilots.forEach((a, i) => {
				const tired = g.energy[i] < 0.4, x = -155.6 + i * 2.6;
				if (this.picked && this.picked.i === i) { this.picked.t += dt; const u = this.picked.t; if (u < 0.75) { a.pose(POSES.salute(), dt); a.p.setMood("happy"); } else if (a.walkTo(-103, 41, 6.4, dt, POSES.stand(t), t)) { a.root.visible = false; } return; }
				const on = ph === "ops" && g.sel === i && !g.queue; a.walkTo(x, on ? 11.1 : 10, 1.6, dt, tired ? POSES.sleepy(t + i) : on ? POSES.proud(t) : POSES.stand(t + i * 2), t); a.yaw = turnTo(a.yaw, Math.PI, 14, dt); a.root.rotation.y = a.yaw; a.p.setMood(tired ? "sad" : on ? "happy" : "calm");
			});
		} else if (ph !== "end") { this.pilots.forEach(a => { a.root.visible = false; }); }
		if (ph === "end") { return; }
		if (this.two) { if (ph === "alarm" || ph === "ops") { W.wso.pose(POSES.proud(t + 1), dt); W.wso.p.setMood("happy"); } else { W.wso.root.visible = false; } }
		W.ops.face(this.pilots[g.sel].root.position.x, 10.5, dt); W.ops.pose(this.picked ? POSES.up(t * 0.4) : POSES.board(t), dt); W.ops.p.setMood(this.picked ? "happy" : "calm");
		W.fuel.root.visible = ph === "engine" || (ph === "fuel" && g.truck.mode !== "drive"); if (W.fuel.root.visible) { W.fuel.face(-99, 47, dt); const k = g.truck; W.fuel.pose(k.spill ? POSES.shrug(t) : k.pump ? POSES.pump(t) : POSES.stand(t), dt); W.fuel.p.setMood(k.spill ? "shocked" : k.pump ? "happy" : "calm"); }
		if (ph === "engine") {
			const e = g.eng, A = this.jet.at, p = between(A, e.x, 1), l = A[e.at][0], idle = e.found ? POSES.fix(t) : e.hold > 0 ? POSES.shrug(t) : POSES.peer(t); W.engine.root.position.y = 0.06; if (W.engine.walkTo(p[0], p[2], 12, dt, idle, t)) { W.engine.face(l[0], l[2], dt); } W.engine.p.setMood(e.found ? "happy" : e.hold > 0 ? "sad" : "calm");
		} else if (ph === "marshal" || ph === "tower") { W.engine.root.position.y = 0.06; W.engine.walkTo(-88, 58, 2, dt, POSES.stand(t), t); if (Math.abs(W.engine.root.position.x + 88) < 0.1) { W.engine.face(-80, 45, dt); } } else { W.engine.at(-99.5, 0.06, 49.4); W.engine.face(-94, 45, dt); W.engine.pose(POSES.stand(t), dt); }
		// The marshaller walks backwards in front of the nose.
		if (ph === "marshal" || ph === "tower") {
			const m = g.sig, j = g.taxi, tx = Math.max(-72, j.x + Math.sin(j.h) * 8 + (this.jet.nose + 5.6)), q = W.marshal.root.position, was = q.x; q.x = damp(q.x, tx, 3, dt); q.z = damp(q.z, 45 + (j.z - 45) * 0.7, 3, dt); W.marshal.face(j.x, j.z, dt);
			const last = m.last && g.t - m.last.t < 0.75 ? m.last : null; let p = POSES.ready(t); if (m.done) { p = POSES.send(t); } else if (last && last.key) { p = POSES[last.key](t); } W.marshal.pose(p, dt); W.marshal.p.setMood(last && !last.q ? "shocked" : "happy"); this.back = Math.abs(q.x - was);
		} else { W.marshal.at(-72, 0.06, 45); W.marshal.face(-84, 45, dt); W.marshal.pose(POSES.ready(t), dt); }
		const T = this.base.tower; W.tower.at(T.x - 0.2, 16.2, T.z + 4.4); W.tower.face(0, 185, dt); W.tower.pose(g.tow.go ? POSES.cheer(t) : g.tow.green ? POSES.salute() : POSES.board(t), dt);
	}

	ground(g, dt, t, title) {
		const J = this.jet, ph = g.phase, k = g.truck, y = g.tug, S = this.sc, at0 = t - (this.t0 || 0);
		// Jet on the apron, or waiting on the runway while the tower thinks.
		J.root.position.set(g.taxi.x, 0.06, g.taxi.z); J.root.rotation.set(0, -g.taxi.h, 0); J.body.rotation.set(0, 0, 0); J.gear.visible = true; J.wheelsOut(1); this.wheelTurn += g.taxi.v * dt / 0.4; J.wheels.forEach(w => { w.rotation.x = -this.wheelTurn; }); J.arms.forEach(a => { a.visible = ph !== "engine" && ph !== "fuel"; }); J.fault(ph === "engine" && !g.eng.found || ph === "fuel" || ph === "ops" || ph === "alarm" || !g.eng.found ? g.fault.id : "", t);
		if (ph === "tower") { const hold = g.tow.kind === "plane"; J.root.position.set(hold ? -36 : 0, 0.1, RUNWAY.start); J.root.rotation.set(0, hold ? -Math.PI / 2 : 0, 0); }
		J.glow(ph === "tower" ? 0.16 : ph === "marshal" ? 0.08 : 0, t); if (ph === "marshal" && Math.random() < dt * 20) { this.puffs.add(J.root.position.x - Math.sin(g.taxi.h) * 9, 2, J.root.position.z + Math.cos(g.taxi.h) * 9, { size: 1.6, grow: 2, life: 0.9, colour: "#cfc6b6", alpha: 0.16, v: [ -7, 0.6, 0 ] }); }
		// Tanker, driver's bounce, train.
		const T = this.tanker; T.root.position.set(k.x, 0.06 + Math.abs(Math.sin(t * 9)) * 0.02 * Math.min(1, Math.abs(k.v) / 5), k.z); T.root.rotation.set(-(this.lastV !== undefined ? THREE.MathUtils.clamp((k.v - this.lastV) / Math.max(dt, 0.001) * -0.0035, -0.04, 0.04) : 0), -k.h, 0); this.lastV = k.v; T.wheels.forEach(w => { w.rotation.x -= k.v * dt / 0.6; });
		this.tug.forEach((c, i) => { const q = y.cars[i]; c.root.position.set(q.x, 0.06, q.z); c.root.rotation.y = -q.h; if (!y.stop) { c.w.forEach(w => { w.rotation.x -= 5.2 * dt / w.position.y; }); } });
		const d = y.cars[0]; this.driver.at(d.x - Math.sin(d.h) * 0.45, 0.62, d.z + Math.cos(d.h) * 0.45, -d.h); this.driver.pose(POSES.sit(t), dt);
		const gz = 101.5, gx = ROAD(gz) + 6.6, G = this.guard, hand = V(); G.at(gx, 0.06, gz); G.face(k.z > gz - 3 ? k.x : gx, k.z > gz - 3 ? k.z : 140, dt); G.pose(POSES.paddle(t, y.near), dt); G.root.updateMatrixWorld(true); G.p.handPos(hand); this.paddle.position.copy(G.root.worldToLocal(hand)); this.paddleTurn = damp(this.paddleTurn ?? 0, y.near ? Math.PI : 0, 9, dt); this.paddle.rotation.y = this.paddleTurn;
		if (title) { const a = t * 0.05; this.set(V(-58 + Math.sin(a) * 7, 7 + Math.sin(a * 1.3), 74 + Math.cos(a) * 5), V(-118, 9.5, 57), 50); S.focus({ x: -110, y: 0, z: 50 }, 90); return; }
		if (ph === "alarm") { const u = Math.min(1, g.t / 2.6); this.set(V(-70 - 60 * ease(u), 13 - 7 * u, 84 - 46 * ease(u)), V(-150, 4, 14), 50); S.focus({ x: -130, y: 0, z: 40 }, 80); } else if (ph === "ops") {
			const u = this.picked ? Math.min(1, this.picked.t / 1.4) : 0; this.set(V(-152.8 + (g.sel - 1) * 0.4 + u * 1.5, 2.0, 18.2 + u), V(-153 + (g.sel - 1) * 0.5 + u * 6, 0.62 + u * 0.8, 10.5), 38); S.focus({ x: -150, y: 0, z: 12 }, 30);
		} else if (ph === "fuel" && k.mode === "drive") {
			const h = k.h * 0.6; this.set(V(k.x - Math.sin(h) * 13.5, 7.2, k.z + Math.cos(h) * 13.5), V(k.x + Math.sin(h) * 9, 1, k.z - Math.cos(h) * 9), 52 + Math.max(0, k.v) * 0.5); S.focus({ x: k.x, y: 0, z: k.z - 12 }, 44);
			this.ring.visible = true; const q = 1 + 0.12 * Math.sin(t * 6); this.ring.position.set(MARK.x, 0.16, MARK.z); this.ring.scale.set(2.2 * q, 1, 2.2 * q);
		} else if (ph === "fuel") {
			this.set(V(-99.8, 3.5, 58.5), V(-103.2, 1.5, 46.6), 46); S.focus({ x: -102, y: 0, z: 48 }, 26); this.drawHose(k, t); if (k.spill) { this.pool.visible = true; const q = Math.min(3.4, 0.4 + k.spill * 2.6); this.pool.scale.set(q * 1.2, 1, q); if (k.mode === "fill") { this.puffs.burst(-101.1, 1.9, 46.6, 2, 2.4, { size: 0.3, grow: 0, life: 0.6, colour: "#d9c76a", alpha: 0.9, g: 9 }); } }
		} else if (ph === "engine") {
			// From behind the engine round to the side: the camera swings out, past the wing.
			const e = g.eng, A = J.at, c = between(A, e.x, 2), l = between(A, e.x, 0), out = 3.4 * Math.max(0, Math.sin(Math.PI * Math.max(0, Math.min(1, e.x - (A.length - 5))))); this.set(V(c[0], c[1], c[2] + out), V(...l), 44); S.focus({ x: l[0], y: 0, z: l[2] }, 20);
		} else if (ph === "marshal") {
			const q = this.who.marshal.root.position; this.set(V(q.x + 8.2, 4.5, q.z + 3.6), V(q.x - 7, -0.5, q.z - 1.4), 45); S.focus({ x: q.x - 10, y: 0, z: q.z }, 30);
		} else if (ph === "tower" && g.tow.green) { this.tower(g, dt, t); } else if (ph === "tower") { const T2 = this.base.tower; this.set(V(T2.x - 3.4, 18.6, T2.z - 1.6), V(T2.x + 60, 6.5, T2.z + 58), 36); S.focus({ x: -40, y: 0, z: 165 }, 90); }
		this.rumble = 0; this.wind.mesh.visible = false; this.cone.visible = false; this.gates.forEach(q => { q.visible = false; }); this.drones.forEach(d => { d.visible = false; }); this.rockets.forEach(d => { d.visible = false; }); this.enemy.visible = false;
	}
	// Tower: look over the waiting jet, down the runway to the valley.
	tower(g, dt, t) {
		if (!this.lookOut) { this.lookOut = true; const c = this.sc.camera; this.from = { pos: c.position.clone(), look: this.eye.clone(), fov: c.fov, arc: 4 }; this.blend = 0; }
		const w = g.tow, open = w.open.find(q => q[1] > 90)[0]; this.set(V(-52, 17, 250), V(-16, 5, 150), 50); this.sc.focus({ x: -30, y: 0, z: 175 }, 80);
		if (w.kind === "plane") { const u = g.t - (open - 1.6), z = 170 - 74 * u, y = Math.max(0, (z - 90) * 0.085); this.plane.visible = u > -6; this.plane.position.set(0, y + 4, z); this.plane.rotation.x = y > 0 ? 0.03 : 0; this.plane.children.slice(1).forEach(m => { m.rotation.z = t * 31; }); if (y === 0 && !this.kiss) { this.kiss = true; this.puffs.burst(0, 0.6, z, 26, 6, { size: 4, grow: 2, life: 1.4, colour: "#f1f1f1", alpha: 0.6, drag: 2 }); } if (y > 0) { this.kiss = false; } }
		if (w.kind === "cloud") { const k = this.cover = damp(this.cover ?? 1, clearNow(w, g.t + 0.35) ? 0 : 1, 3.2, dt); this.mist.visible = true; this.mist.children.forEach((m, i) => { const s = i % 13 < 6 ? -1 : 1; m.userData.x ??= m.position.x; m.position.x = m.userData.x + s * (1 - k) * 230; }); }
		if (this.blow > 0.3) { for (let i = 0; i < 3; i++) { const z = 60 + Math.random() * 180; this.puffs.add(-70 + Math.random() * 50, 0.6 + Math.random() * 7, z, { size: 1.6, grow: 2.5, life: 0.9, colour: "#cbbf9f", alpha: 0.34 * this.blow, v: [ 42 + Math.random() * 20, 1, -6 ] }); } }
	}
	drawHose(k, t) {
		this.hose.visible = true; const w = k.pump ? 0.05 * Math.sin(t * 24) : 0; if (this.hoseT && t - this.hoseT < 0.04 && t >= this.hoseT) { return; } this.hoseT = t;
		const e = onApron(this.jet.fuel), x = Math.max(e[0] - 1.6, -101.4), c = new THREE.CatmullRomCurve3([ V(-106.9, 1.1, 48.9), V(-105.9, 0.35, 49.4), V(-104.6, 0.3 + w, 49.7), V(-104.1, 0.95, 49), V(-103.7, 1.12, 48.6), V(x, 0.8 + w, 48.8), V(e[0] - 0.2, 0.9, 48.4), V(e[0], e[1], e[2] + 0.05) ]); this.hose.geometry.dispose(); this.hose.geometry = new THREE.TubeGeometry(c, 30, 0.09, 8);
	}

	flight(g, dt, t, alpha, ph) {
		if (g.task && ph === "end") { return; }
		const f = g.fly, J = this.jet, P = this.puffs, q = this.pose(g, f, dt, alpha, ph), dead = f.dead > 0, fx = Math.sin(q.h), fz = -Math.cos(q.h), rt = V(Math.cos(q.h), 0, Math.sin(q.h));
		if (ph === "end") { this.endScene(g, dt, t); return; }
		this.behind(f, q, dt, ground); this.breeze(f, q, dt);
		// Dust, spray and snow under a low jet.
		if (!dead && f.air && !f.landed && f.alt < 30 && f.v > 80) { const wet = Math.abs(f.lat - at(f.s).river) < 34; for (let i = 0; i < 2; i++) { P.add(q.x - fx * 14 + rt.x * (Math.random() - 0.5) * 9, ground(q.x, q.z) + 1, q.z - fz * 14 + rt.z * (Math.random() - 0.5) * 9, { size: wet ? 3 : 4, grow: 3, life: 1.1, colour: wet ? "#ffffff" : "#d6c8a4", alpha: (wet ? 0.6 : 0.3) * (1 - f.alt / 34), v: [ rt.x * (i ? 9 : -9), wet ? 7 : 4, rt.z * (i ? 9 : -9) ], g: 5 }); } }
		if (!f.air && f.v > 4) { P.add(q.x, 1.2, q.z + 10, { size: 2.4, grow: 3, life: 1.2, colour: "#d9d3c8", alpha: 0.16, v: [ (Math.random() - 0.5) * 5, 1, 14 ] }); }
		if (f.dry && Math.random() < 0.3) { P.add(q.x - fx * 9, q.y, q.z - fz * 9, { size: 2, grow: 3, life: 1.4, colour: "#4a4648", alpha: 0.4 }); }

		if (g.task?.route || this.line) { this.pencil(g, f); }
		if (f.hoop || this.hoop) { this.hoop ||= (() => { const m = new THREE.Mesh(new THREE.TorusGeometry(18, 1.2, 8, 40), new THREE.MeshBasicMaterial({ color: "#ffd45a", fog: false })); this.sc.scene.add(m); return m; })(); const h = f.hoop; this.hoop.visible = !!h; if (h) { this.hoop.position.set(h.x, h.y, h.z); this.hoop.rotation.y = -h.h; } }
		if (f.lead) { this.leader(f, dt, t, alpha); } if (f.wing) { this.wingman(f, dt, t, alpha); } if (f.find) { this.search(f, dt, t); }
		// Drones.
		this.drones.forEach((m, i) => { const d = f.drones[i]; m.visible = !!d && d.alive; if (!m.visible) { return; } tintDrone(m, d.kind); m.position.set(d.x, d.y, d.z); m.rotation.set(0, -d.h, -(d.roll || 0)); m.children[1].rotation.z = t * 40; if (Math.random() < 0.6) { P.add(d.x - Math.sin(d.h) * 6, d.y, d.z + Math.cos(d.h) * 6, { size: 2.2, grow: 1.5, life: 1, colour: "#8a7f98", alpha: 0.32 }); } });
		this.rockets.forEach((m, i) => { const r = f.shots[i]; m.visible = !!r && r.t < 3; if (!m.visible) { return; } m.position.set(r.x, r.y, r.z); m.lookAt(r.x - r.dx, r.y - r.dy, r.z - r.dz); m.scale.setScalar(1.5); for (let k = 0; k < 3; k++) { P.add(r.x - r.dx * k * 2, r.y - r.dy * k * 2, r.z - r.dz * k * 2, { size: 2, grow: 2.4, life: 1.1, colour: k ? "#ffffff" : "#ffd08a", to: "#dfe3ea", alpha: 0.6 }); } });
		// The missile behind us, and our flares.
		const m = f.missile; this.enemy.visible = !!m && !dead; if (this.enemy.visible) { this.enemy.position.set(m.x, m.y, m.z); this.enemy.lookAt(2 * m.x - q.x, 2 * m.y - q.y, 2 * m.z - q.z); for (let k = 0; k < 2; k++) { P.add(m.x - fx * k * 3, m.y, m.z - fz * k * 3, { size: 3.4, grow: 2, life: 1.6, colour: k ? "#fff1e2" : "#ff8a3a", to: "#cfc8c8", alpha: 0.6 }); } }
		if (this.flareT > 0) { this.flareT -= dt; for (let k = 0; k < 2; k++) { const a = (Math.random() - 0.5) * 2; P.add(q.x - fx * 8, q.y - 1, q.z - fz * 8, { size: 2.1, grow: -0.4, life: 1.7, colour: "#fffbe0", to: "#ff9a3a", alpha: 1, g: 14, drag: 1.1, v: [ fx * f.v * 0.62 + rt.x * a * 34, -4 + Math.random() * 12, fz * f.v * 0.62 + rt.z * a * 34 ] }); } }
		this.gates.forEach((w, i) => { const v = f.gates[i]; w.visible = f.home && f.s < GATES[i].s + 30 && f.s > L - 4000; w.userData.m.material.color.set(v > 0 ? "#6fe08a" : i === f.gates.findIndex(z => z === 0) ? "#ffb02e" : "#fff0c8"); w.userData.m.rotation.z = Math.PI / 6 + t * 0.4; });
	}
	// The jet itself: where it is between two steps, wings, wheels, fire. Missions use the same three parts.
	pose(g, f, dt, alpha, ph) {
		const J = this.jet, t = this.time, cur = { x: f.x, y: f.y, z: f.z, h: f.h, bank: f.bank, pitch: f.pitch };
		// Smooth between two steps of the simulation.
		let q = cur; const o = this.prev; if (o && Math.hypot(o.x - cur.x, o.z - cur.z) < 8) { const m = (a, b) => a + (b - a) * alpha; let dh = cur.h - o.h; if (dh > 3) { dh -= 6.2832; } if (dh < -3) { dh += 6.2832; } q = { x: m(o.x, cur.x), y: m(o.y, cur.y), z: m(o.z, cur.z), h: o.h + dh * alpha, bank: m(o.bank, cur.bank), pitch: m(o.pitch, cur.pitch) }; }
		{ const k = Math.max(dt, 0.001), o1 = this.old || { p: q.pitch, b: q.bank }, s1 = this.surf ||= { flap: 0, brake: 0, pitch: 0, roll: 0, yaw: 0 }, lim = THREE.MathUtils.clamp; s1.pitch = damp(s1.pitch, lim((q.pitch - o1.p) / k * 2.2 + (f.vector > 0 ? 0.8 : 0), -1, 1), 9, dt); s1.roll = damp(s1.roll, lim((q.bank - o1.b) / k * 0.6, -1, 1), 9, dt); s1.yaw = damp(s1.yaw, f.vector > 0 ? f.vectorDir : 0, 12, dt); s1.flap = damp(s1.flap, f.home || !f.air ? 1 : 0, 1.6, dt); s1.brake = damp(s1.brake, f.landed || (f.braking && f.air && f.v > 98) ? 1 : 0, 5, dt); this.old = { p: q.pitch, b: q.bank }; J.surfaces(s1); }
		const dead = f.dead > 0; J.root.visible = !dead; J.root.position.set(q.x, q.y - 1.7 + 0.1, q.z); J.root.rotation.set(q.pitch, -q.h, 0); J.body.position.set(0, 1.9, 0); J.body.rotation.set(0, 0, -q.bank); J.body.children.forEach(c => { c.userData.y0 ??= c.position.y; }); J.fault(f.fault && f.fault !== "tyre" ? f.fault : "", t);
		J.body.rotation.z = -q.bank; if (f.fault === "tyre" && f.wheels > 0.5) { J.wheels[2].scale.set(1, 0.62, 1.18); }
		// Roll about the middle of the body, not about the wheels.
		J.body.position.set(-Math.sin(q.bank) * J.mid, J.mid - Math.cos(q.bank) * J.mid, 0);
		J.wheelsOut(f.wheels); this.wheelTurn += (f.air && !f.landed ? 0 : f.v) * dt / 0.4; J.wheels.forEach(w => { w.rotation.x = -this.wheelTurn; }); J.glow(ph === "end" || f.dry ? 0 : 0.18 + f.thrust * 0.95 * (f.cough > 0 ? 0.1 : 1), t); J.arms.forEach((a, i) => { a.visible = !(f.cool > 0.2 && f.shots.length && i === f.shots.length % 2); });
		return q;
	}
	// Camera: behind and above, a little late in the turns.
	behind(f, q, dt, ground) {
		const J = this.jet, S = this.sc, cam = this.cam, t = this.time, dead = f.dead > 0, fx = Math.sin(q.h), fz = -Math.cos(q.h), speed = f.v / SPEED.cruise, fast = Math.min(1.2, Math.max(0, (f.v - 110) / 80));
		if (!this.camReady) { this.camReady = true; this.ch = q.h; this.cy = q.y; this.cb = 0; this.cd = J.back + 1; this.cp = 0; }
		if (!dead) {
			this.ch = turnTo(this.ch, q.h, f.air ? 3.6 : 8, dt); this.cb = damp(this.cb, q.bank * 0.34, 4, dt); this.cp = damp(this.cp, q.pitch, 3, dt); this.cd = damp(this.cd, J.back + fast * 5 - (f.landed ? 4 : 0), 2, dt); this.cy = damp(this.cy, q.y, 9, dt);
			const cx = Math.sin(this.ch), cz = -Math.cos(this.ch), px = q.x - cx * this.cd, pz = q.z - cz * this.cd; let py = this.cy + 6.4 + (J.back - 20) * 0.24 - Math.sin(this.cp) * 13; py = Math.max(py, ground(px, pz) + 3.2, ground(px + cx * 8, pz + cz * 8) + 2.6);
			this.set(V(px, py, pz), V(q.x + cx * 42, q.y + 3.4 + Math.sin(this.cp) * 34, q.z + cz * 42), 58 + fast * 15 + speed * 4, this.cb);
			if (!f.air && f.v < 6 && f.t < 2) { cam.fov = 56; }
		} else { this.dead0 = this.dead0 || t; cam.pos.y += dt * 10; cam.look.lerp(V(f.x, f.y, f.z), 0.08); }
		if (!dead) { this.dead0 = 0; }
		const low = f.air && !f.landed ? Math.max(0, 1 - (f.alt ?? 99) / 60) : f.v / 160; this.rumble = dead ? 0 : (low * 0.35 + fast * 0.4 + (f.cough > 0 ? 1 : 0) + (f.fault === "panel" ? 0.35 : 0) + (f.nap > 0 ? 0.2 : 0)) * Math.min(1, speed); S.focus({ x: q.x + fx * 45, y: q.y * 0.6, z: q.z + fz * 45 }, 120);
		const vel = V(fx * f.v, Math.sin(q.pitch) * f.v, fz * f.v); this.wind.update(S.camera.position, vel, dead ? 0 : Math.min(1, fast * 0.8 + low * 0.35) * (f.air ? 1 : 0));
	}
	// The line of the map room: blue dashes at the height of the rings.
	pencil(g, f) {
		const r = g.task?.route; if (this.line && this.line.route !== r) { this.sc.scene.remove(this.line); this.line.dispose(); this.line = null; } if (!r) { return; }
		if (!this.line) { const n = 58, m = this.line = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.5, 11), new THREE.MeshBasicMaterial({ color: "#2456c8" }), n), o = new THREE.Object3D(), p = Array.from({ length: n + 1 }, (_, i) => { const s = SHOW[0] + i / n * (SHOW[1] - SHOW[0]), b = beside(s, latOf(r, s)); let y = 0; for (let u = -120; u <= 120; u += 30) { const q = beside(s + u, latOf(r, s + u)); y = Math.max(y, ground(q.x, q.z) + 26, q.p.floor + 36); } return new THREE.Vector3(b.x, y, b.z); }); for (let i = 0; i < n; i++) { o.position.copy(p[i]).lerp(p[i + 1], 0.5); o.lookAt(p[i + 1]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.route = r; m.frustumCulled = false; this.sc.scene.add(m); }
		this.line.visible = f.s < SHOW[1] + 100 && !f.home;
	}
	// White lines from the wing tips in hard turns, and the ring of a sonic boom.
	breeze(f, q, dt) {
		const J = this.jet, S = this.sc, dead = f.dead > 0;
		J.root.updateMatrixWorld(true); [ -1, 1 ].forEach((s, i) => { const w = J.body.localToWorld(V(s * J.tips[0], J.tips[1], J.tips[2])); this.trails[i].push(w, S.camera.position, dead ? 0 : Math.max(0, Math.abs(q.bank) - 0.45) * 0.9 * (f.air ? 1 : 0)); });
		this.coneT += dt; this.cone.visible = this.coneT < 0.8 && !dead; if (this.cone.visible) { this.cone.position.copy(J.body.localToWorld(V(0, 1.9, 1))); this.cone.rotation.copy(J.root.rotation); const e = this.coneT / 0.8; this.cone.scale.setScalar(0.7 + e * 1.4); this.cone.material.opacity = 0.6 * (1 - e); }
	}
	// The other jet in the air, exactly where the simulation has him, so the safe distance is also what you see.
	second(o, helmet, alpha, dt, t) {
		const J = this.mates[o.jet.id] ||= (() => { const j = MAKE[o.jet.id](); j.wheelsOut(0); j.pilot.alone = true; j.pilot.visible = true; this.sc.scene.add(j.root); return j; })(); if (this.mate !== J) { if (this.mate) { this.mate.root.visible = false; } this.mate = J; J.root.visible = false; } if (!J.root.visible) { J.seat(helmet); J.turn = 0; } J.root.visible = true;
		const p = this.with, k = p && Math.hypot(o.x - p.x, o.z - p.z) < 8 ? alpha : 1, m = n => k === 1 ? o[n] : p[n] + (o[n] - p[n]) * k, yaw = k === 1 ? o.yaw : p.yaw + wrap(o.yaw - p.yaw) * k, bank = m("bank");
		J.root.position.set(m("x"), m("y") - 1.6, m("z")); J.root.rotation.set(m("pitch"), -yaw, 0); J.body.rotation.set(0, 0, -bank); J.body.position.set(-Math.sin(bank) * J.mid, J.mid - Math.cos(bank) * J.mid, 0);
		J.turn = damp(J.turn, THREE.MathUtils.clamp((bank - (J.last ?? bank)) / Math.max(dt, 0.001) * 0.6, -1, 1), 8, dt); J.last = bank; J.surfaces({ flap: 0, brake: 0, pitch: o.pitch * 0.5, roll: J.turn, yaw: 0 }); J.glow(0.5, t); return J;
	}
	// Lesson 3: the teacher's jet, and the ring where you should be.
	leader(f, dt, t, alpha) {
		if (!this.slot) { this.slot = new THREE.Mesh(new THREE.TorusGeometry(13, 0.7, 8, 40), new THREE.MeshBasicMaterial({ color: "#ffd45a", transparent: true, opacity: 0.85, depthWrite: false, fog: false })); this.slot.rotation.order = "YXZ"; this.slot.visible = false; this.sc.scene.add(this.slot); }
		const m = f.lead; if (m.yaw === undefined) { return; } this.second(m, "#fff4dc", alpha, dt, t); if (!this.slot.visible) { this.sx = V(m.sx, m.sy, m.sz); this.slot.visible = true; } this.sx.lerp(V(m.sx, m.sy, m.sz), 1 - Math.exp(-18 * dt));
		this.slot.position.copy(this.sx); this.slot.rotation.y = -m.h; this.slot.rotation.z = t * 0.5; this.slot.material.color.set(m.tight ? "#ff6a4a" : m.in ? "#6fe08a" : "#ffd45a"); this.slot.material.opacity = m.in ? 0.4 + 0.15 * Math.sin(t * 8) : 0.85;
	}
	// A parachute with somebody under it. down: the cloth already lies on the ground.
	canopy() {
		const root = new THREE.Group(), b = new Builder(), n = 12, R = 5.2; for (let i = 0; i < n; i++) { const g = new THREE.SphereGeometry(R, 3, 7, i / n * 6.2832, 6.2832 / n, 0, Math.PI * 0.42); g.scale(1, 0.72, 1); b.add(g, i % 2 ? "#ff7a24" : "#fff4dc", 0, 0, 0); const h = g.clone(), x = h.index.array; for (let k = 0; k < x.length; k += 3) { const q = x[k]; x[k] = x[k + 1]; x[k + 1] = q; } b.add(h, i % 2 ? "#c85a14" : "#d9cfb8", 0, 0, 0); }
		for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, x = Math.sin(a) * R * 0.95, z = Math.cos(a) * R * 0.95, l = Math.hypot(R * 0.95, 8.2); b.tube(0.03, 0.03, l, "#e8e2d2", x / 2, -3.2, z / 2, Math.atan2(z, 8.2), 0, -Math.atan2(x, 8.2), 4); }
		b.pill(0.34, 1.1, "#66713f", 0, -8.4, 0).ball(0.3, "#c8372d", 0, -7.4, 0); const m = b.mesh(matte); root.add(m); root.visible = false; this.sc.scene.add(root); return { root, t: 0 };
	}
	// Second jet: your wing partner, or somebody you lead home.
	wingman(f, dt, t, alpha) {
		const w = f.wing; if (this.drop?.root.visible) { const d = this.drop, r = d.root; d.t += dt; r.position.y = Math.max(ground(r.position.x, r.position.z) + 9, r.position.y - 9 * dt); r.rotation.set(0.12 * Math.sin(d.t * 1.4), d.t * 0.2, 0.12 * Math.cos(d.t * 1.1)); }
		if (w.mode === "gone" || w.yaw === undefined) { if (this.mate) { this.mate.root.visible = false; } return; }
		this.second(w, w.who === "trainee" ? helmetOf(this.look === "aditya" ? "tara" : "aditya") : CAST[w.who]?.helmet || "#4f86c8", alpha, dt, t);
		if (w.mode === "hit" || w.saved && !f.home) { this.puffs.add(w.x - Math.sin(w.h) * 7, w.y, w.z + Math.cos(w.h) * 7, { size: 3, grow: 2.6, life: 1.8, colour: w.saved ? "#b9b4b4" : "#4a4246", to: "#8f8c92", alpha: w.saved ? 0.22 : 0.5 }); }
	}
	// Orange smoke by the river, and a parachute on the ground.
	search(f, dt, t) {
		const q = f.find, r = (this.drop ||= this.canopy()).root; if (!r.visible) { r.visible = true; } r.position.set(q.x + 6, q.y + 0.6, q.z); r.rotation.set(0.5, 0.4, 0.9); r.scale.set(1.3, 0.5, 1.3); if (Math.hypot(f.x - q.x, f.z - q.z) > 2600) { return; }
		this.smokeT = (this.smokeT || 0) - dt; if (this.smokeT <= 0) { this.smokeT = 0.07; this.puffs.add(q.x, q.y + 2, q.z, { size: 7, grow: 3.2, life: 6, colour: "#ff7a1c", to: "#ffb070", alpha: 0.75, drag: 0.1, v: [ 5 + Math.random() * 3, 13 + Math.random() * 4, 2 ] }); } void t;
	}
	// The whole crew by the jet, for the report card.
	endScene(g, dt, t) {
		const home = g.over && g.over.home, e = this.endAt, x = home ? e.x : 0, z = home ? e.z : -500, J = this.jet; J.root.visible = home; this.trails.forEach(k => { k.mesh.visible = false; }); this.wind.mesh.visible = false; this.rumble = 0; this.gates.forEach(q => { q.visible = false; }); this.drones.forEach(d => { d.visible = false; }); this.rockets.forEach(d => { d.visible = false; }); this.enemy.visible = false; this.cone.visible = false;
		if (home) { J.root.position.set(x, 0.1, z); J.root.rotation.set(0, 0, 0); J.body.position.set(0, 0, 0); J.body.rotation.set(0, 0, 0); }
		const far = J.nose - 7.9; { this.rest ||= { flap: 1, brake: 1, pitch: 0, roll: 0, yaw: 0 }; J.surfaces(this.rest); J.wheelsOut(1); J.pilot.visible = false; } const crew = [ this.pilots[PILOTS.indexOf(g.pilot)], ...(this.two ? [ this.who.wso ] : []), this.who.ops, this.who.fuel, this.who.engine, this.who.marshal, this.who.tower ], good = g.over && "SAB".includes(g.over.total);
		crew.forEach((a, i) => { const k = i === 0 ? 0 : i % 2 ? (i + 1) / 2 : -i / 2; a.root.visible = true; a.at(x + 0.2 + k * 1.05, 0.1, z - 11.4 - far + (i % 2 ? 0.7 : 0) - (i ? 0 : 0.7), 0.28); a.pose(good && i ? POSES.cheer(t * (0.8 + i * 0.07) + i * 1.3) : i ? POSES.stand(t + i) : good ? POSES.proud(t) : POSES.shrug(t), dt); a.p.setMood(good ? "happy" : "calm"); });
		this.set(V(x - 3.6, 2.1, z - 20.6 - far), V(x - 3.2, 1.75, z - 8 - far), 42); this.sc.focus({ x: x - 3, y: 0, z: z - 8 - far }, 26);
	}
	keep(g) { const f = g.fly; if (f && g.phase === "takeoff") { this.prev = { x: f.x, y: f.y, z: f.z, h: f.h, bank: f.bank, pitch: f.pitch }; const o = f.wing || f.lead; this.with = o && o.yaw !== undefined ? { x: o.x, y: o.y, z: o.z, yaw: o.yaw, bank: o.bank, pitch: o.pitch } : null; } }
	render(g) {
		const { renderer: r, scene, camera } = this.sc, f = g.fly; r.info.reset(); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); r.render(scene, camera);
		// A small mirror while the missile, or in a mission another jet, is behind.
		const m = f && (f.missile || g.peek); if (g.phase === "takeoff" && m && !(f.dead > 0)) {
			const w = Math.round(Math.min(380, innerWidth * 0.29)), h = Math.round(w / 2.4), x = Math.round((innerWidth - w) / 2), y = innerHeight - h - 90, c = this.mirror, q = this.jet.root.position; c.position.set(q.x + Math.sin(f.h) * 5, q.y + 7, q.z - Math.cos(f.h) * 5); c.up.set(Math.cos(f.h) * f.bank * 0.35, 1, Math.sin(f.h) * f.bank * 0.35); c.lookAt(m.x, m.y - 1, m.z); c.fov = f.missile ? 38 : Math.max(5, Math.min(38, 1700 / Math.max(60, m.dist || 60)));
			c.updateProjectionMatrix(); const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setScissor(x, y, w, h); r.setViewport(x, y, w, h); const own = this.jet.root.visible; this.jet.root.visible = false; r.render(scene, c); this.jet.root.visible = own; r.setScissorTest(false); r.shadowMap.autoUpdate = auto;
		}
		// A second small picture in the corner: the crowd.
		if (this.inset && g.phase === "takeoff") {
			const w = Math.round(Math.min(340, innerWidth * 0.25)), h = Math.round(w / 1.8), x = innerWidth - w - 26, y = innerHeight - h - 26, c = this.small ||= new THREE.PerspectiveCamera(34, 1.8, 1, 14000); c.position.copy(this.inset.pos); c.lookAt(this.inset.look); c.fov = this.inset.fov; c.updateProjectionMatrix(); const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setScissor(x, y, w, h); r.setViewport(x, y, w, h); r.render(scene, c); r.setScissorTest(false); r.shadowMap.autoUpdate = auto;
		}
	}
	project(x, y, z) { const v = V(x, y, z).project(this.sc.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, front: v.z < 1 }; }
}
