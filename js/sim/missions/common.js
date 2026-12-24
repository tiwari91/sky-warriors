// Things that more than one mission needs.
import { flyOpen, nose } from "../air.js";
import { safe } from "../pair.js";
import { clamp } from "../rng.js";
import { smooth, wrap } from "../world.js";

export const angleTo = (f, x, z) => wrap(Math.atan2(x - f.x, -(z - f.z)) - f.h);
export function aimAt(f, d) { const n = nose(f), x = d.x - f.x, y = d.y - f.y, z = d.z - f.z, dist = Math.hypot(x, y, z) || 1; return { dist, ang: Math.acos(clamp((n.x * x + n.y * y + n.z * z) / dist, -1, 1)), to: angleTo(f, d.x, d.z), up: Math.asin(clamp(y / dist, -1, 1)) - f.pitch }; }
// A roll around the long axis: a trick, not a way to turn.
export function spinning(f, dt) { const q = f.trick; if (!q) { return; } q.t += dt; const u = Math.min(1, q.t / q.T), e = u * u * (3 - 2 * u); if (q.kind === "roll") { f.spin = q.dir * Math.PI * 2 * e; } if (q.t >= q.T) { f.trick = null; f.spin = f.flip = 0; } }
// The rocket behind you: turn hard, then throw flares when it is near. The same rule as in the valley.
export function chased(g, f, dt, hit) {
	f.flare = Math.max(0, f.flare - dt); if (hit.flare && f.flares > 0 && f.flare <= 0.6) { f.flares--; f.flare = 1.5; g.emit("flare"); if (f.missile && f.missile.d > 480) { f.missile.early = 1.2; } }
	const m = f.missile; if (!m) { f.hard = 0; return ""; } m.t += dt; f.hard = Math.abs(f.bank) > 0.6 || f.trick || f.vector > 0 ? Math.min(2, f.hard + dt) : Math.max(0, f.hard - 1.2 * dt);
	const rate = (g.M.fast || 150) * (f.hard > 0.3 ? 0.6 : 1); m.d -= rate * dt; if (m.back > 0) { m.back -= dt; m.d += rate * 2.4 * dt; } m.early = Math.max(0, (m.early || 0) - dt);
	const n = nose(f), sw = Math.sin(m.t * 5) * m.d * 0.02; m.x = f.x - n.x * m.d + Math.cos(f.h) * sw; m.z = f.z - n.z * m.d + Math.sin(f.h) * sw; m.y = Math.max(g.land.ground(m.x, m.z) + 8, f.y - n.y * m.d + m.d * 0.04);
	if (f.flare > 0 && m.d < 480 && m.back <= 0) { if (f.hard > 0.35) { f.missile = null; g.points += 150; g.emit("dodged", { x: m.x, y: m.y, z: m.z }); return "dodged"; } if (f.flare < 0.75) { m.back = 1.1; f.flare = 0; m.again = (m.again || 0) + 1; if (m.again < 2) { f.flares = Math.max(f.flares, 1); } g.emit("back"); } }
	if (m.d < 12) { f.missile = null; g.hurt("rocket"); return "hit"; } return "";
}
// Another plane never comes nearer than r to you, and never through the camera. It turns away early; the last push is only the end of that.
export function keepAway(g, f, o, r, dt) {
	const l = g.jet.size[0], back = l > 18 ? 34 : l > 15 ? 27 : 25, cx = f.x - Math.sin(f.h) * back, cy = f.y + 7, cz = f.z + Math.cos(f.h) * back, ex = cx - f.x, ey = cy - f.y, ez = cz - f.z, u = clamp(((o.x - f.x) * ex + (o.y - f.y) * ey + (o.z - f.z) * ez) / (ex * ex + ey * ey + ez * ez), 0, 1), qx = f.x + ex * u, qy = f.y + ey * u, qz = f.z + ez * u;
	let x = o.x - qx, y = o.y - qy, z = o.z - qz, d = Math.hypot(x, y, z); if (d < 0.01) { x = 0; y = 1; z = 0; d = 1; } const near = r + 45; if (d < near) { const k = ((near - d) / 45) ** 2 * 60 * dt; o.x += x / d * k; o.y += y / d * k * 1.4; o.z += z / d * k; }
	if (d < r) { const k = r - d; o.x += x / d * k; o.y += y / d * k; o.z += z / d * k; } o.near = d;
	o.told = Math.max(0, (o.told || 0) - dt); if (d < r + 12 && o.told === 0) { o.told = 5; g.emit("near"); } return d;
}
// The same between the other planes: early and soft, and hard only at the very end. You come last, so the gap to you always holds.
export function spread(g, f, all, dt) {
	for (let k = 0; k < 3; k++) {
		for (const [ i, a ] of all.entries()) { for (const b of all.slice(i + 1)) { const R = safe(a.jet, b.jet), x = a.x - b.x, y = a.y - b.y || 0.01, z = a.z - b.z, d = Math.hypot(x, y, z), near = R + 40; if (d > near) { continue; } const p = (d < R ? (R - d) / 2 : 0) + (k ? 0 : ((near - d) / 40) ** 2 * 40 * dt); a.x += x / d * p; a.y += y / d * p; a.z += z / d * p; b.x -= x / d * p; b.y -= y / d * p; b.z -= z / d * p; } }
		for (const o of all) { keepAway(g, f, o, safe(g.jet, o.jet), k ? 0 : dt); }
	}
}
// Flying along a way between walls: the jet follows the bends by itself, the keys do the rest. line: the height it likes.
export function along(g, f, dt, input, hit, o) {
	const W = g.land.way, here = W.follow(f.x, f.z, g.s); g.s = here.s; g.lat = here.lat; const w = g.land.wide(g.s), p = W.beside(g.s + f.v * 1.2, clamp(o.lat ?? g.lat * 0.8, -w, w)), aim = wrap(Math.atan2(p.x - f.x, -(p.z - f.z)) - f.h), wall = smooth(0.7, 1.05, Math.abs(g.lat) / w), turn = (input.right ? 1 : 0) - (input.left ? 1 : 0), into = turn !== 0 && Math.sign(turn) !== Math.sign(aim) && wall > 0.2;
	flyOpen(f, g.jet, g.land, input, { ...hit, nozzle: false }, dt, (e, m) => g.emit(e, m), { help: clamp(aim * (1.25 + wall), -0.6, 0.6), grip: 0.35 + wall * 0.4, pitch: o.pitch ?? clamp((o.line - f.y) / 220, -0.15, 0.15), path: m => { const b = W.beside(g.s + m, g.lat * 0.8); return g.land.ground(b.x, b.z); }, wall: wall * 0.7, into, low: o.low ?? 9, cruise: o.cruise, gust: o.gust }); if (Math.abs(g.lat) > w) { const b = W.at(g.s), k = clamp(Math.abs(g.lat) - w, 0, 40) * 0.8 * dt * Math.sign(g.lat); f.x += b.dz * k; f.z -= b.dx * k; } return { w, turn };
}
// The cannon: hold the key, but not too long. down(target) is called when something breaks.
export function cannon(g, f, dt, input, alive, down, reach = 620) {
	g.shotT = (g.shotT || 0) - dt; g.stop = Math.max(0, (g.stop || 0) - dt); const on = !!input.fire && !g.stop && !g.done; g.heat = clamp((g.heat || 0) + (on ? dt / 3.2 : -dt / 1.5), 0, 1); if (g.heat >= 1 && !g.stop) { g.stop = 1.6; g.emit("hot"); } g.firing = on; if (on && g.shotT <= 0) { g.shotT = 0.075; g.emit("gun"); }
	g.on = null; if (!on) { return; } const m = 0.1 + g.jet.cone * 0.6; for (const d of alive) { const w = m + (d.r || 9) / Math.max(60, d.dist); if (d.dist < reach && d.ang < w && (!g.on || d.ang < g.on.ang)) { g.on = d; } } if (g.on) { g.on.hp -= dt; g.on.hurt = 0.15; if (g.on.hp <= 0) { g.on.alive = false; down(g.on); g.on = null; } }
}
// What you most likely look at.
export function choose(f, list, far = 2600) { let best = null, score = 1e9; for (const d of list) { const a = aimAt(f, d); d.dist = a.dist; d.ang = a.ang; const v = a.ang + a.dist / 2600; if (v < score && a.dist < far) { score = v; best = { d, ...a }; } } return best; }
