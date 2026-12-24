// Shows a scene of the career: the place, the people, who talks, and the camera. Also takes the photos for the album.
import * as THREE from "three";
import { CAST } from "../art/people.js";
import { faceOf, helmetOf, heroLook } from "../art/family.js";
import { loadHeads } from "../art/heads.js";
import { Builder, matte } from "../art/kit.js";
import { POSES } from "../art/poses.js";
import { away, other } from "../sim/career.js";
import { SITE, getSet, hideSets } from "../art/sets.js";
import { Actor } from "./view.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EVENING = { wings: "evening", wedding: "evening", callsign: "evening", missing: "evening", saturday: "evening", before: "night", gift: "evening", end: "evening", guide: "evening", last: "evening" }, NIGHT = { call: "night", night: "night", hospital: "night" };
export class Stage {
	constructor(view, weather) { this.view = view; this.weather = weather; this.actors = new Map(); this.cast = []; this.on = false; this.t = 0; }
	// Heads of the family are only loaded when a career starts.
	heads(c) { return loadHeads([ "maa", "papa", "teacher", "doctor", "naina", "rohan", "rookie", "child", "aditya1", "tara1", ...c ? [ 2, 3 ].map(i => c.look + i) : [] ]); }
	actor(who, clothes, c) {
		if (who === "trainee") { c = { look: c.look === "aditya" ? "tara" : "aditya", age: 22, first: other(c), call: "" }; }
		const mine = who === "hero" || who === "trainee", key = mine ? [ c.look, faceOf(c.look, c.age), c.first, c.call, clothes ].join("|") : CAST[who]?.helmet ? `${who}|${clothes}` : who; if (!this.actors.has(key)) { const a = new Actor(mine ? heroLook(c, clothes) : CAST[who]?.helmet && clothes !== "pilot" ? { ...CAST[who], face: who, helmet: "", glove: "", ...clothes === "home" ? { kit: "shirt", shirt: "#c98a3c", shorts: "#4a4238", edge: "#fff4dc", shoe: "#5a3a2a" } : { kit: "suit" } } : who, this.view.sc.scene); a.key = key; this.actors.set(key, a); if (who === "ops") { const pad = new Builder().box(0.3, 0.02, 0.4, "#8a5a3a", 0, 0, 0).box(0.26, 0.03, 0.34, "#fbf8ee", 0, 0.01, 0.01).mesh(matte); pad.position.set(0, 0.2, -0.08); pad.rotation.x = 0.7; a.p.anchors.handL.add(pad); a.grip = { L: "fist" }; } }
		return this.actors.get(key);
	}
	theme(n, c) { const far = away(c); return SITE[n.place][1] > 100 || !far ? EVENING[n.id] || NIGHT[n.id] || "day" : n.id === "wedding" ? "evening" : far; }
	// cast: "person:pose:clothes". jet: which one stands on the apron.
	show(n, c, { jet = "tejas", cast = n.cast, mood = "calm" } = {}) {
		this.on = true; this.n = n; this.t = 0; this.base = mood; const set = this.set = getSet(this.view.sc.scene, n.place), S = set.site; hideSets(); set.root.visible = true; for (const a of this.actors.values()) { a.root.visible = false; }
		const v = this.view; v.empty(); v.park(jet, helmetOf(c.look)); this.weather.set(this.theme(n, c), set.indoor); const lamp = v.sc.lamp, dark = this.weather.t.dim < 1; set.root.updateMatrixWorld(true);
		if (set.light) { lamp.position.copy(set.root.localToWorld(dark ? V(1.1, 2.3, 2.6) : V(...set.light))); lamp.intensity = dark ? 26 : set.indoor ? 9 : 0; } else { lamp.position.copy(set.root.localToWorld(V(1.5, 3.2, 3))); lamp.intensity = dark ? 26 : 0; }
		const list = cast.map(q => q.split(":")), N = list.length, gap = N > 3 ? 0.98 : 1.12; this.cast = list.map(([ who, pose, clothes ], i) => {
			const a = this.actor(who, clothes || "suit", c), x = (i - (N - 1) / 2) * gap; a.who = who; a.base = pose; a.lx = x; const p = set.root.localToWorld(V(x, 0, N > 2 && i === 1 ? 0.12 : Math.abs(x) * 0.12)); a.root.visible = true; a.at(p.x, p.y + 0.01, p.z, S[3] + Math.PI - x * 0.28); a.last = null; a.p.setMood(mood); if (pose === "sit") { this.stool(a); } if (pose === "phone") { this.handset(a); } return a;
		});
		this.speaker = null; this.cut = 1; this.close = 0; this.shift = false; this.aim(true); return this;
	}
	stool(a) { if (!a.seat) { a.seat = new Builder().round(0.44, 0.1, 0.44, 0.04, "#4a93a0", 0, 0.41, 0.1).tube(0.03, 0.03, 0.36, "#9aa3a8", 0, 0.2, 0.1).tube(0.2, 0.2, 0.03, "#9aa3a8", 0, 0.02, 0.1).mesh(matte); a.root.add(a.seat); } a.seat.visible = true; }
	handset(a) { if (!a.phone) { a.phone = new Builder().round(0.055, 0.2, 0.04, 0.018, "#23262a", 0, 0, 0).round(0.06, 0.05, 0.065, 0.02, "#23262a", 0, 0.09, 0.015).round(0.06, 0.05, 0.065, 0.02, "#23262a", 0, -0.09, 0.015).mesh(matte); a.p.anchors.handR.add(a.phone); a.phone.position.set(0, a.p.height * 0.132, -0.01); a.phone.rotation.set(0.2, 0, 1.2); } a.phone.visible = true; }
	// Somebody talks. The others look at them.
	say(who, mood) { const own = this.cast.find(q => q.who === who), a = own || this.cast.find(q => q.base === "phone"); this.speaker = a ? a.who : who; this.quiet = !own; this.mood = mood; this.line = this.t; for (const q of this.cast) { q.p.setMood(q === a ? mood : mood === "happy" ? "happy" : mood === "sad" ? "sad" : this.base); } this.close = a ? 1 : 0; const before = this.shot; this.shot = a ? a.who : ""; if (before !== this.shot) { this.cut = 0; } }
	wide() { this.speaker = null; this.close = 0; this.shot = ""; this.cut = 0; }
	update(dt) {
		if (!this.on) { return; } this.t += dt; const t = this.t, a = this.cast.find(q => q.who === this.speaker);
		this.cast.forEach((q, i) => {
			const busy = [ "phone", "sit", "board", "salute", "dance" ].includes(q.base), talk = q === a && !this.quiet && t - this.line < 2.4 && !busy, name = q.base === "sit" ? "chair" : talk ? "talk" : q.base; q.pose((POSES[name] || POSES.stand)(t + i * 1.7), dt); if (q.seat) { q.seat.visible = q.base === "sit"; } if (q.phone) { q.phone.visible = q.base === "phone"; } if (q.p.helmet) { q.p.helmet.visible = true; }
			if (q.base !== "sit") { const yaw = this.set.site[3] + Math.PI, to = a && q !== a ? yaw + THREE.MathUtils.clamp((q.lx - a.lx) * 0.6, -0.75, 0.75) : yaw - q.lx * 0.32; q.yaw += (to - q.yaw) * (1 - Math.exp(-5 * dt)); q.root.rotation.y = q.yaw; }
		});
		this.aim(false, dt); this.view.time += dt; this.view.land.river.uniforms.t.value = this.view.time; this.view.shot(dt); this.weather.update(dt);
	}
	aim(now, dt = 0) {
		const N = this.cast.length, a = this.cast.find(q => q.who === this.speaker), v = this.view, R = this.set.root, drift = Math.sin(this.t * 0.22) * 0.1; this.cut = now ? 1 : Math.min(1, (this.cut ?? 1) + dt / 0.9);
		const far = 3.7 + Math.max(0, N - 2) * 0.62, w = { p: V(0.5 + drift, 1.5, far), l: V(0, 0.98, 0), f: 40 }, h = a ? a.p.height * (a.base === "sit" ? 0.78 : 1) : 1.6, c = a ? { p: V(a.lx * 0.72 + (a.lx > 0.2 ? -0.55 : 0.55) + drift * 0.6, h * 0.92, 2.35), l: V(a.lx * 0.86, h * 0.73, 0), f: 36 } : w, side = this.shift ? N > 2 ? 1.5 : 1.15 : 0, g = this.shift ? { p: V(side + 0.2, 1.5, far + 0.3), l: V(side, 1.05, 0), f: 40 } : this.close ? c : w;
		if (now || !this.eye) { this.eye = { p: g.p.clone(), l: g.l.clone(), f: g.f }; } else { const k = 1 - Math.exp(-4.2 * dt); this.eye.p.lerp(g.p, k); this.eye.l.lerp(g.l, k); this.eye.f += (g.f - this.eye.f) * k; }
		v.from = null; v.set(R.localToWorld(this.eye.p.clone()), R.localToWorld(this.eye.l.clone()), this.eye.f); const m = R.localToWorld(V(0, 0, 0)); v.sc.focus({ x: m.x, y: m.y, z: m.z }, 9);
	}
	hide() { this.on = false; hideSets(); for (const a of this.actors.values()) { a.root.visible = false; } this.view.sc.lamp.intensity = 0; }
	// A small picture for the album, taken from the front of the group.
	photo() {
		const v = this.view, keep = { p: this.eye.p.clone(), l: this.eye.l.clone(), f: this.eye.f }, N = this.cast.length; this.eye = { p: V(0.3, 1.45, 3.3 + Math.max(0, N - 2) * 0.55), l: V(0, 1.12, 0), f: 36 }; const R = this.set.root; v.set(R.localToWorld(this.eye.p.clone()), R.localToWorld(this.eye.l.clone()), 36); v.shot(0); v.render({ phase: "scene" });
		this.eye = keep; return this.grab();
	}
	// What was drawn a moment ago, as a small picture.
	grab() { const src = this.view.sc.renderer.domElement, o = document.createElement("canvas"); o.width = 480; o.height = 320; const g = o.getContext("2d"), k = Math.max(480 / src.width, 320 / src.height), sw = 480 / k, sh = 320 / k; g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, 480, 320); return o.toDataURL("image/jpeg", 0.8); }
}
