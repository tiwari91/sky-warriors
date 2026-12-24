// Things that more than one mission needs.
import { nose } from "../air.js";
import { safe } from "../pair.js";
import { clamp } from "../rng.js";
import { wrap } from "../world.js";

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
