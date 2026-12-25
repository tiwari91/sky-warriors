// The map room: the pencil runs by itself, you steer it around hills and radar circles. The next flight shows your line in the air.
import { clamp } from "../rng.js";

export const LONG = 30, HIGH = 6, PACE = 2;                 // the paper in fingers: 30 long, 6 up and 6 down from the middle; the pencil makes 2 in a second
// Where the line is shown later, in metres along the valley: from the gate of the gorge to the drones, not in the bridge.
export const RINGS = [ 1880, 2110, 2330, 2720, 2930, 3140 ], SHOW = [ 1780, 3220 ];
export const latOf = (route, s) => { const u = clamp((s - SHOW[0]) / (SHOW[1] - SHOW[0]), 0, 1) * (route.length - 1), i = Math.min(route.length - 2, Math.floor(u)); return (route[i] + (route[i + 1] - route[i]) * (u - i)) * 7; };
export const map = {
	id: "map", keys: [ [ [ "up", "down" ], "steer the pencil" ] ], aim: "Around the hills, and not through the red circles",
	start(j) {
		const r = j.rng; j.x = 0; j.y = 0; j.v = 0; j.line = [ [ 0, 0 ] ]; j.seen = 0; j.bumps = 0; j.things = []; j.wait = 1.2; let y = 0;
		// Seven places to think: one thing in the middle, or two with a gap between them. Who works in the map room knows some of them already.
		for (let i = 0; i < 7; i++) {
			const x = 4.6 + i * 3.3, kind = i % 2 ? "hill" : "radar"; if (i === 4) { continue; }
			if (r.chance(0.42)) { const q = clamp(y + r.range(-0.8, 0.8), -2.6, 2.6); j.things.push({ kind, x, y: q, r: r.range(1.5, 1.9) }); y = q > 0 ? q - 3.6 : q + 3.6; } else { y = clamp(y + r.range(-3.4, 3.4), -3.6, 3.6); const gap = j.known ? 2.05 : 1.6; for (const side of [ -1, 1 ]) { const size = r.range(1.4, 2.1); j.things.push({ kind: side > 0 ? kind : r.pick([ "hill", "radar" ]), x: x + r.range(-0.4, 0.4), y: y + side * (gap + size), r: size }); } }
		}
	},
	step(j, dt, input) {
		if (j.wait > 0) { j.wait -= dt; return; } const want = ((input.up ? 1 : 0) - (input.down ? 1 : 0)) * 3.7; j.v += (want - j.v) * Math.min(1, dt * 11); j.y = clamp(j.y + j.v * dt, -HIGH + 0.3, HIGH - 0.3); j.x += PACE * dt;
		// The surprise: Balbir ji puts his tea down. On your map.
		if (!j.cup && j.x > 13.2) { j.cup = { kind: "cup", x: 17.9, y: clamp(j.y, -3, 3), r: 1.55, t: 0 }; j.things.push(j.cup); j.say("fuel", "Oh, a table! Good place for my tea."); j.emit("cup"); } if (j.cup) { j.cup.t += dt; }
		j.in = ""; for (const q of j.things) { if (Math.hypot(j.x - q.x, j.y - q.y) < q.r) { j.in = q.kind; if (q.kind === "radar") { j.seen += dt; if (!q.hit) { j.emit("beep2"); } } else if (!q.hit) { j.bumps++; j.emit(q.kind === "cup" ? "spill" : "bump"); if (q.kind === "cup") { j.say("fuel", "My tea! Now the valley has a lake."); } } q.hit = true; } }
		const last = j.line[j.line.length - 1]; if (j.x - last[0] > 0.2) { j.line.push([ j.x, j.y ]); } if (j.x >= LONG) { j.end(j.bumps === 0 && j.seen < 0.12 ? 3 : j.bumps < 2 && j.seen < 1 ? 2 : 1, { route: Array.from({ length: 13 }, (_, i) => +j.line[Math.round(i / 12 * (j.line.length - 1))][1].toFixed(2)), seen: j.seen, bumps: j.bumps }); }
	},
	progress: j => j.x / LONG,
	// Looks a few fingers ahead and takes the cheapest way through.
	bot(j, k, r) {
		if (j.t < (j.think || 0)) { return j.was; } j.think = j.t + 0.05 + k.late * 0.35; const N = 37, ys = i => -5.4 + i * 0.3, D = 0.5, far = Math.round((k.late < 0.2 ? 7 : k.late < 0.4 ? 5 : 3) / D); let cost = Array(N).fill(0);
		for (let n = far; n >= 1; n--) { const x = j.x + n * D, here = cost.map((c, i) => { let e = c + Math.abs(ys(i)) * 0.01; for (const q of j.things) { const d = Math.hypot(x - q.x, ys(i) - q.y) - q.r; if (d < 0.45) { e += d < 0 ? 6 : (0.45 - d) * 4; } } return e; }); cost = here.map((c, i) => { let m = c; for (let d = -3; d <= 3; d++) { const w = here[i + d]; if (w !== undefined && w + Math.abs(d) * 0.05 < m) { m = w + Math.abs(d) * 0.05; } } return m; }); if (n === 1) { cost = here; } }
		let best = j.y, low = 1e9; for (let i = 0; i < N; i++) { const c = cost[i] + Math.max(0, Math.abs(ys(i) - j.y) - 0.6) * 3 + Math.abs(ys(i) - j.y) * 0.1; if (c < low) { low = c; best = ys(i); } } best += r.gauss() * k.noise * 3; const d = best - j.y - j.v * 0.06; return j.was = { up: d > 0.12, down: d < -0.12 };
	}
};
