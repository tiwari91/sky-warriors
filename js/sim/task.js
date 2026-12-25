// Career flights: lessons and missions made of the same parts as quick play. Nothing here runs in quick play.
import { clamp } from "./rng.js";
import { escort } from "./pair.js";
import { DAYS, JETS } from "./story.js";
import { RINGS, latOf } from "./jobs/map.js";
import { AT, L, at, beside, ground, smooth, wrap } from "./world.js";

// Three invented bases. Each is hard in its own way.
export const PLACES = {
	snow: { name: "Himgarh", text: "Snow base", risk: "Icy runway, thin air, snow squalls", air: { push: 0.82, brake: 0.5, wind: 0.12 }, veil: [ [ 4300, 5300 ], [ 7600, 8500 ], [ 11200, 11900 ] ], day: "missile" },
	desert: { name: "Retipur", text: "Desert base", risk: "Sandstorm, and an engine that gets hot", air: { push: 0.94, brake: 1, wind: 0.22 }, veil: [ [ 3700, 4900 ], [ 8900, 10300 ] ], day: "quick", heat: true },
	coast: { name: "Sagarkot", text: "Coast base", risk: "Cyclone wind, and only night flights", air: { push: 1, brake: 0.85, wind: 0.75 }, veil: [ [ 5200, 5900 ], [ 9400, 10000 ] ], day: "wind", night: true }
};
const ORDER = [ "fuel", "engine", "marshal", "tower" ];
// task: { id, base: ground jobs to do, pilot, tired, calm, day, drones, missile, from, hops, end, lead, place, lives }
export function setTask(g, t) {
	g.task = { drones: 0, missile: false, base: [], ...t }; g.task.order = [ ...ORDER.filter(b => g.task.base.includes(b)), "takeoff" ]; g.place = t.place || "";
	g.pilot = { gift: "", good: "", ...t.pilot }; g.tired = t.tired || 0; g.day = DAYS.find(d => d.id === (t.day || (g.place && PLACES[g.place].day))) || { id: "calm", need: "", text: "" };
	const has = b => g.task.base.includes(b); if (!has("fuel")) { g.fuel = 0.76; g.truck.fill = 0.76; g.truck.mode = "done"; } if (!has("engine")) { g.eng.found = true; } if (!has("marshal")) { g.sig.marks = [ 2, 2, 1, 1 ]; g.sig.done = true; } if (!has("tower")) { g.tow.ticks = 4; g.tow.go = true; }
	if (g.task.base.length) { g.sayText("ops", t.alarm || "Drones in our valley! Everybody to their places!"); } else { g.enter("takeoff"); }
}
export function taskFlight(g) {
	const f = g.fly, t = g.task; f.most = t.drones; f.dronesDone = t.drones === 0; f.missileDone = !t.missile; f.hop = 0; f.strain = 0; f.quickTime = 0; f.veil = 0; f.heat = 0; f.told = !t.drones; f.lockTime *= 1 - 0.35 * (t.skill || 0) / 100;
	if (t.calm > 0) { f.lockTime *= 0.8; f.wind *= 0.6; } else if (t.calm < 0) { f.lag *= 0.9; f.lockTime *= 1.2; }      // a quiet heart, or a heavy one
	if (t.from) { const p = at(t.from); Object.assign(f, { x: p.x, z: p.z, y: p.floor + 62, alt: 62, h: p.h, v: 125, s: t.from, air: true, flew: 5, wheels: 0, thrust: 0.5, ready: true }); }
	if (t.lead) { f.lead = { who: "teacher", jet: JETS[t.mate || "tejas"], s: f.s + 70, v: 132, lat: 0, t: 0, y: f.y + 6, gy: f.y + 6, x: f.x, z: f.z, h: f.h, bank: 0, held: 0, away: 0 }; slot(f, f.lead); }
	if (t.wing) { f.wing = { who: t.wing, jet: JETS[t.mate || "tejas"], mode: t.from ? "follow" : "wait", x: f.x, y: f.y, z: f.z, h: f.h, bank: 0, s: f.s + 28, lat: 34, help: t.drones > 0 }; }
	if (t.find) { const b = beside(t.find.s, t.find.lat); f.find = { x: b.x, y: ground(b.x, b.z), z: b.z, s: t.find.s, found: false, left: 0, tries: 0 }; }
	if (t.route) { f.rings = RINGS.map(s => { const lat = latOf(t.route, s), b = beside(s, lat); return { s, lat, x: b.x, y: Math.max(ground(b.x, b.z) + 34, b.p.floor + 44), z: b.z, h: b.p.h }; }); f.through = 0; }
	if (g.place) { g.emit("place"); }
}
// Your own pencil line from the map room, as rings in the air.
function ringStep(g, f) {
	const h = f.hoop; if (h && f.s > h.s) { const ok = Math.hypot(f.lat - h.lat, f.y - h.y) < 32; if (ok) { f.score += 150; f.through++; } g.emit("hoop", { ok, x: h.x, y: h.y, z: h.z, n: f.through, of: RINGS.length }); f.hoop = null; if (!f.rings.length && f.through >= 4) { f.lockTime *= 0.8; g.sayText("wso", "Your own line, all the way! They still look the other way."); } }
	if (!f.hoop && f.rings.length && f.air) { while (f.rings.length && f.rings[0].s < f.s + 60) { f.rings.shift(); } f.hoop = f.rings.shift() || null; }
}
const near = (a, b, k) => a + (b - a) * Math.min(1, k);
// The wing partner: follows, takes one drone, and can get into trouble.
function wingStep(g, f, dt) {
	const t = g.task, w = f.wing, d = f.drone; let s = f.s + 28, lat = f.lat + 34, y = f.y + 2, rush = 0;
	const fresh = w.was && Math.hypot(f.x - w.was[0], f.z - w.was[1]) > 40; w.was = [ f.x, f.z ]; if (w.mode === "gone") { return; }
	// He takes off after you and joins from behind, out of sight.
	if (w.mode === "wait") { if (!f.air || f.flew < 2.5) { return; } w.mode = "follow"; w.s = f.s - 240; w.lat = f.lat + 46; w.y = f.y + 40; escort(g, f, w, { s: w.s, lat: w.lat, y: w.y, v: f.v }, dt); }
	if (w.help && d && !d.chase && !d.shot && d.t > 8.5 && d.seen) { w.help = false; d.alive = false; f.killed++; f.drone = null; f.wait = 1.6; f.lock = 0; f.locked = false; g.emit("boom", { x: d.x, y: d.y, z: d.z }); g.sayText(w.who, "That one was mine! You can have the next."); if (f.drones.length >= f.most) { f.dronesDone = true; } }
	if (t.trouble && !w.saved && w.mode === "follow" && f.dronesDone && f.s > t.trouble) {
		w.mode = "hit"; w.count = f.killed; w.rockets = f.rockets = Math.max(3, f.rockets); f.most = f.drones.length + 1; f.dronesDone = false; f.lock = 0; const n = f.drones.length;
		f.drone = { n, kind: "steady", chase: true, juke: 0, side: 1, hold: 0, hide: 0, seen: true, gap: 260, s: f.s + 260, a: 16, w: 0.6, ph: 0, up: 78, t: 0, x: 0, y: 0, z: 0, alive: true, easy: true }; f.drones.push(f.drone);
		g.emit("order"); g.sayText("tower", "Storm front! All jets home now. That is an order."); w.say = 3.2;
	}
	if (w.mode === "hit") {
		w.say -= dt; if (w.say < 0 && !w.said) { w.said = true; g.sayText(w.who, "It sits behind me and does not let go! A little help?"); } if (f.rockets < w.rockets) { w.broke = true; }
		if (f.killed > w.count) { w.mode = "follow"; w.saved = true; w.back = 1; g.sayText(w.who, "You saved me! And you broke an order. Lunch is on me."); } else if (f.dronesDone) { w.mode = "gone"; g.emit("jump", { x: w.x, y: w.y, z: w.z }); g.sayText(w.who, "No more engine! I jump! Look for the orange smoke!"); return; } else if (d) { rush = 120; s = d.s + 62; lat = (d.lat || 0) * 0.8; y = d.y + 7; }
	}
	if (lat > 78 && !f.home && w.mode !== "hit") { const over = lat - 78; lat = 78; s += over; y += over * 0.45; }      // no room beside you: a little further ahead and higher
	if (f.home) { s = f.s - 150; lat = f.lat + 46; y = f.y + 16; } w.lat = near(w.lat, lat, 1.6 * dt); if (w.high === undefined || fresh) { w.high = y; } w.high = near(w.high, y, 2 * dt); go(g, f, w, s, f.v, w.high, dt, fresh, rush);
}
// To the place beside the middle of the valley, not lower than the ground on the way.
function go(g, f, o, s, v, y, dt, fresh, rush) { const s0 = o.real ?? s; let top = y; for (const u of [ 0, 60, 130, 210, 300 ]) { const b = beside(s0 + u, o.lat); top = Math.max(top, ground(b.x, b.z) + 14 - u * 0.05); } escort(g, f, o, { s, lat: o.lat, y: top, v, rush }, dt, fresh); o.s = o.real; }
// You crashed and wait for the next jet: he flies on.
export function flyOn(g, f, dt) { const o = f.wing || f.lead; if (!o || o.mode === "gone" || o.vx === undefined) { return; } if (f.wing) { go(g, f, o, o.real, 125, o.high, dt, false, 0); } else { o.s += 125 * dt; slot(f, o); escort(g, f, o, { s: o.s, lat: o.lat, y: o.gy, v: 125 }, dt); } }
// You are on the ground again: he passes beside the runway, high enough, and flies on.
export function goHome(g, f, dt) { const w = f.wing; if (!w || w.mode === "gone" || w.vx === undefined) { return; } const p = at(w.real); w.lat = near(w.lat, 46, dt); w.high = near(w.high, p.floor + 74, 0.6 * dt); go(g, f, w, w.real, 128, w.high, dt, false, 0); }
function findStep(g, f, dt) {
	const q = f.find, d = Math.hypot(f.x - q.x, f.z - q.z); q.d = d;
	if (!q.found && d < 135 && f.alt < 85) { q.found = true; g.emit("found"); g.sayText("pilot", "I see him! He waves! He waves with a jalebi box!"); }
	if (q.found) { q.left += dt; if (q.left > 3.4) { g.finish(true); } } else if (f.s > q.s + 420) { if (++q.tries > 2) { g.finish(true); return; } const p = at(q.s - 1500); Object.assign(f, { x: p.x, z: p.z, h: p.h, s: q.s - 1500, bank: 0, pitch: 0, y: p.floor + 90 }); f.v = Math.min(f.v, 130); g.emit("hop"); g.sayText("tower", "Round again. Lower. Look for orange smoke by the river."); }
}
function slot(f, m) {
	const p = beside(m.s, m.lat), q = beside(m.s - 34, m.lat - 21); const h = p.p.h; m.h = h; if (m.vx === undefined) { m.x = p.x; m.z = p.z; } m.sx = q.x; m.sz = q.z; m.sy = m.gy - 3; m.off = Math.hypot(f.x - m.sx, (f.y - m.sy) * 1.1, f.z - m.sz); m.ahead = m.s - 34 - f.s;
}
// While you follow another jet, letting go of the keys keeps you roughly in place.
export const taskHelp = {
	speed: (f, want) => { const m = f.lead; return m.off < 170 ? m.v + clamp(m.ahead * 0.55, -34, 40) : want; },
	turn: (f, help) => { const m = f.lead; if (m.off > 170) { return help; } const a = beside(m.s + 70, m.lat - 21); return help * 0.3 + clamp(wrap(Math.atan2(a.x - f.x, -(a.z - f.z)) - f.h) * 1.6, -0.42, 0.42); },
	pitch: (f, want, room) => { const m = f.lead; return m.off > 170 || room < 26 ? want : clamp((m.sy - f.y) / 70, -0.2, 0.25); }
};
export function placeStep(g, f, dt) {
	const P = PLACES[g.place], A = P.air; let veil = 0; if (f.air && !f.landed) { for (const [ a, b ] of P.veil) { veil = Math.max(veil, smooth(a, a + 260, f.s) * (1 - smooth(b - 260, b, f.s))); } }
	if (veil > 0.2 && !(f.veil > 0.2)) { g.emit("veil"); g.sayText("tower", { snow: "Snow squall ahead! Stay high, stay in the middle.", desert: "Sandstorm! Stay in the middle, it will pass.", coast: "Rain wall! Keep the nose up and go through." }[g.place]); } f.veil = veil;
	let power = 1; if (P.heat && f.air && !f.landed) { f.heat = clamp(f.heat + (f.thrust > 0.8 ? 0.105 : -0.10) * dt, 0, 1); if (f.heat >= 1 && !f.hot) { f.hot = true; g.emit("lamp"); g.sayText("engine", "Engine is boiling! Let go of W, let it cool."); } if (f.hot && f.heat < 0.35) { f.hot = false; } if (f.hot) { power = 0.7; } }
	if (g.place === "coast" && f.air) { f.bolt = (f.bolt ?? 3) - dt; if (f.bolt <= 0) { f.bolt = 4 + 6 * g.talk.next(); g.emit("bolt"); } }
	return { power, push: A.push, brake: A.brake, wind: A.wind * (f.home ? 0.6 : 1) };
}
export function afterStep(g, f, dt) {
	const t = g.task, m = f.lead; if (Math.abs(f.bank) > 0.95) { f.strain += dt; } if (f.v > 165) { f.quickTime += dt; }
	if (m) {
		m.t += dt; const gap = m.ahead; let v = 133 + 9 * Math.sin(m.t * 0.42); if (gap > 190) { v = 96; } else if (gap < -70) { v = 178; } m.v += (v - m.v) * Math.min(1, 1.2 * dt); m.s += m.v * dt; m.lat = 26 * Math.sin(m.t * 0.33); const p = at(m.s); let top = -1e9; for (const u of [ 0, 90, 180 ]) { const q = beside(m.s + u, m.lat); top = Math.max(top, ground(q.x, q.z)); } m.gy += (Math.max(p.floor + 74 + 14 * Math.sin(m.t * 0.27), top + 40) - m.gy) * Math.min(1, 0.9 * dt); slot(f, m);
		const fresh = m.was && Math.hypot(f.x - m.was[0], f.z - m.was[1]) > 40; m.was = [ f.x, f.z ]; if (fresh && Math.abs(m.ahead + 34) < 90) { m.s += 100; slot(f, m); } escort(g, f, m, { s: m.s, lat: m.lat, y: m.gy, v: m.v }, dt, fresh);
		m.in = m.off < 34 && !m.tight; if (m.in) { m.held += dt; m.away = 0; } else { m.away += dt; } const n = Math.floor(m.held / (t.hold / 4)); if (n > (m.said || 0) && n < 4) { m.said = n; g.emit("beep"); if (n === 2) { g.sayText("teacher", "Good. Now stay there. Stay..."); } } if (m.away > 5) { m.away = 0; g.sayText("teacher", gap > 40 ? "Come closer, I do not bite." : gap < -30 ? "You passed me. This is not a race." : "Find my left wing. Small moves."); }
		if (m.held >= t.hold) { g.emit("signal", { q: 2, i: 3 }); g.finish(true); return; }
	}
	if (f.rings) { ringStep(g, f); } if (f.wing) { wingStep(g, f, dt); } if (f.find) { findStep(g, f, dt); if (g.over) { return; } }
	const h = t.hops && t.hops[f.hop]; if (h && f.s > h[0] && !f.drone) { const p = at(h[1]); f.hop++; Object.assign(f, { x: p.x, z: p.z, h: p.h, s: h[1], bank: 0, pitch: 0, y: Math.max(p.floor + 90, h[2] || 0) }); f.v = Math.min(f.v, 140); g.emit("hop"); }
	if (t.end && f.s > t.end) { g.finish(true); }
}
export function taskReport(g, home) {
	const f = g.fly, q = f.landed ? f.landed.q : -1; return { task: g.task.id, home, killed: f.killed, of: g.task.drones, crashes: f.crashes, eject: !home, q, grass: !!f.landed?.grass, low: f.lowTime, best: f.best, under: f.under || 0, quick: f.quickTime, strain: f.strain, held: f.lead ? f.lead.held : 0, rings: f.through || 0, broke: !!f.wing?.broke, saved: !!f.wing?.saved, sight: !!f.find?.found, hold: g.task.hold || 0, dodged: f.dodged, hits: f.hits, wasted: f.wasted, score: Math.round(f.score), left: Math.round(f.seconds), found: g.eng.found, bad: g.tow.bad, flew: f.flew, time: g.total, rounds: f.rounds };
}
