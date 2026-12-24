// Career flights: lessons and missions made of the same parts as quick play. Nothing here runs in quick play.
import { clamp } from "./rng.js";
import { DAYS } from "./story.js";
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
	if (t.from) { const p = at(t.from); Object.assign(f, { x: p.x, z: p.z, y: p.floor + 62, h: p.h, v: 125, s: t.from, air: true, flew: 5, wheels: 0, thrust: 0.5, ready: true }); }
	if (t.lead) { f.lead = { s: f.s + 70, v: 132, lat: 0, t: 0, y: f.y + 6, x: f.x, z: f.z, h: f.h, bank: 0, held: 0, away: 0 }; slot(f, f.lead); }
	if (g.place) { g.emit("place"); }
}
function slot(f, m) {
	const p = beside(m.s, m.lat), q = beside(m.s - 34, m.lat - 21); const h = p.p.h; m.bank += (clamp(wrap(at(m.s + 60).h - h) * 2.4, -0.7, 0.7) - m.bank) * 0.02; m.x = p.x; m.z = p.z; m.h = h; m.sx = q.x; m.sz = q.z; m.sy = m.y - 3; m.off = Math.hypot(f.x - m.sx, (f.y - m.sy) * 1.1, f.z - m.sz); m.ahead = m.s - 34 - f.s;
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
		m.t += dt; const gap = m.ahead; let v = 133 + 9 * Math.sin(m.t * 0.42); if (gap > 190) { v = 96; } else if (gap < -70) { v = 178; } m.v += (v - m.v) * Math.min(1, 1.2 * dt); m.s += m.v * dt; m.lat = 26 * Math.sin(m.t * 0.33); const p = at(m.s); let top = -1e9; for (const u of [ 0, 90, 180 ]) { const q = beside(m.s + u, m.lat); top = Math.max(top, ground(q.x, q.z)); } m.y += (Math.max(p.floor + 74 + 14 * Math.sin(m.t * 0.27), top + 40) - m.y) * Math.min(1, 0.9 * dt); slot(f, m);
		m.in = m.off < 34; if (m.in) { m.held += dt; m.away = 0; } else { m.away += dt; } const n = Math.floor(m.held / (t.hold / 4)); if (n > (m.said || 0) && n < 4) { m.said = n; g.emit("beep"); if (n === 2) { g.sayText("teacher", "Good. Now stay there. Stay..."); } } if (m.away > 5) { m.away = 0; g.sayText("teacher", gap > 40 ? "Come closer, I do not bite." : gap < -30 ? "You passed me. This is not a race." : "Find my left wing. Small moves."); }
		if (m.held >= t.hold) { g.emit("signal", { q: 2, i: 3 }); g.finish(true); return; }
	}
	const h = t.hops && t.hops[f.hop]; if (h && f.s > h[0]) { const p = at(h[1]); f.hop++; Object.assign(f, { x: p.x, z: p.z, h: p.h, s: h[1], bank: 0, pitch: 0, y: Math.max(p.floor + 90, h[2] || 0) }); f.v = Math.min(f.v, 140); g.emit("hop"); }
	if (t.end && f.s > t.end) { g.finish(true); }
}
export function taskReport(g, home) {
	const f = g.fly, q = f.landed ? f.landed.q : -1; return { task: g.task.id, home, killed: f.killed, of: g.task.drones, crashes: f.crashes, eject: !home, q, grass: !!f.landed?.grass, low: f.lowTime, best: f.best, under: f.under || 0, quick: f.quickTime, strain: f.strain, held: f.lead ? f.lead.held : 0, hold: g.task.hold || 0, dodged: f.dodged, hits: f.hits, wasted: f.wasted, score: Math.round(f.score), left: Math.round(f.seconds), found: g.eng.found, bad: g.tow.bad, flew: f.flew, time: g.total, rounds: f.rounds };
}
