// The test for the instrument card: a flight inside a cloud, only with the dials. First a turn, then lower, then follow the cross down to the runway.
import { clamp } from "../rng.js";
import { smooth, wrap } from "../world.js";

export const IN = 0.27, DEG = Math.PI / 180, NAMES = [ "", "white", "green", "master" ];
const GUST = 10.3, PUSH = 1.2, PATHTIME = 13, TOL = 7, HIGH = 45, OUT = 3.6;      // seconds on the cross, how exact the heading (degrees) and the height (metres) must be, the last seconds under the cloud
const say = { left: "left", right: "right" };
export const card = {
	id: "card", keys: [ [ [ "left", "right" ], "lean" ], [ [ "up", "down" ], "climb, sink" ] ], aim: "Believe the dials, not your ears",
	start(j) {
		const r = j.rng, d = r.chance(0.5) ? 1 : -1; j.h = 360 - 40 * d; j.to = 0; j.dir = d > 0 ? "right" : "left"; j.a = 900; j.want = 900; j.bank = 0; j.climb = 0; j.nx = r.range(0.5, 0.8) * -d; j.ny = r.range(0.4, 0.6); j.all = j.bad = 0; j.tilt = 0; j.wob = r.range(0, 9); this.go(j, 0);
	},
	// The four parts: turn, sink, the cross, and then the runway.
	go(j, n) { j.part = n; j.pt = 0; j.held = 0; if (n === 1) { j.want = 600; j.say("tower", "Lobo here. Now go down to six hundred. Gently."); j.emit("ready"); } if (n === 2) { j.want = 0; j.say("tower", "Good. Now follow the cross. It leads you to my runway."); j.emit("ready"); } if (n === 3) { j.emit("ready"); j.say("tower", "I see your lamps! Welcome home."); } },
	// 1 when all is as it should be.
	off(j) { return j.part === 0 ? Math.abs(j.a - 900) > HIGH + 25 : j.part === 1 ? Math.abs(wrap((j.h - j.to) * DEG)) / DEG > TOL * 1.8 : j.part === 2 ? Math.hypot(j.nx, j.ny) > IN : false; },
	step(j, dt, input) {
		if (j.t < 0.05) { j.hello ??= j.say("tower", `Lobo here. Turn ${say[j.dir]} until the compass says NORTH.`) || 1; } j.pt += dt; const t = j.t + j.wob, side = (input.right ? 1 : 0) - (input.left ? 1 : 0), up = (input.up ? 1 : 0) - (input.down ? 1 : 0), wind = j.part < 3 ? Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3 + 1) * 0.4 : 0, lift = j.part < 3 ? Math.sin(t * 1.1 + 2) * 0.6 + Math.sin(t * 2.7) * 0.4 : 0;
		j.bank += (side * 0.62 + wind * 0.1 - j.bank) * Math.min(1, dt * 3.4); j.climb += (up + lift * 0.16 - j.climb) * Math.min(1, dt * 3.6); if (j.part < 3) { j.all += dt; }
		if (j.part < 2) { j.h = (j.h + j.bank * 24 * dt + 360) % 360; j.a = clamp(j.a + j.climb * 82 * dt, 60, 1500); }
		if (j.part === 2) { const u = smooth(0, 1.5, j.pt); j.nx = clamp(j.nx - (j.bank * 1.5 - wind * 0.8 * u) * dt, -1, 1); j.ny = clamp(j.ny - (j.climb * 0.95 - lift * 0.62 * u) * dt, -1, 1); j.a = 600 - 520 * Math.min(1, j.pt / PATHTIME); j.h = (360 + j.nx * -9) % 360; }
		// One last gust, low over the hill. It pushes the cross to the side.
		if (j.part === 2 && j.pt > GUST && j.pt < GUST + 1) { if (!j.gust) { j.gust = j.rng.chance(0.5) ? 1 : -1; j.emit("bump"); } j.nx = clamp(j.nx + j.gust * PUSH * dt, -1, 1); j.ny = clamp(j.ny + 0.5 * PUSH * dt, -1, 1); }
		// The surprise: the seat of your trousers says that you hang on your side. It lies.
		const fool = j.part === 2 ? smooth(2.6, 4.2, j.pt) * smooth(9.6, 8, j.pt) : 0; j.tilt = fool * 0.3 * (j.wob > 4.5 ? 1 : -1); if (fool > 0 && !j.fooled) { j.fooled = true; j.say("tenzin", "My ears say we are upside down! And my samosa, too!"); j.emit("bump"); }
		const slow = j.part < 2 && j.pt > (j.part ? 6.2 : 4.6); if (this.off(j) && (j.part < 2 || j.pt > 2.2) || slow) { j.bad += dt; j.red = true; } else { j.red = false; }
		if (j.part === 0) { j.held = Math.abs(wrap((j.h - j.to) * DEG)) / DEG < TOL ? j.held + dt : 0; if (j.held > 0.8 || j.pt > 12) { this.go(j, 1); } } else if (j.part === 1) { j.held = Math.abs(j.a - 600) < HIGH ? j.held + dt : 0; if (j.held > 0.8 || j.pt > 12) { this.go(j, 2); } } else if (j.part === 2 && j.pt > PATHTIME) { j.missed = Math.abs(j.nx); this.go(j, 3); }
		if (j.part === 3) { j.nx *= 1 - Math.min(1, dt * 1.6); j.a = Math.max(0, 80 * (1 - j.pt / (OUT - 0.9))); if (j.a === 0 && !j.down) { j.down = true; j.emit("parked"); } if (j.pt > OUT) { const good = 1 - j.bad / j.all; j.end(good > 0.855 ? 3 : good > 0.6 ? 2 : 1, { good: Math.round(good * 100) }); } }
	},
	progress: j => (j.part + Math.min(1, j.pt / PATHTIME)) / 4,
	bot(j, k, r) {
		if (j.t < (j.think || 0)) { return j.was; } j.think = j.t + 0.05 + k.late * 0.45; const n = () => r.gauss() * k.noise, o = {}; let side = 0, up = 0;
		if (j.part === 0) { side = wrap((j.to - j.h) * DEG) / DEG / 16 - j.bank * 0.5 + n() * 1.5; up = (900 - j.a) / 90; } else if (j.part === 1) { up = (600 - j.a) / 60 - j.climb * 0.4 + n(); side = wrap((j.to - j.h) * DEG) / DEG / 12; } else if (j.part === 2) { const lie = j.tilt * k.late * 1.6; side = (j.nx + n() * 1.6 - lie) * 4 - j.bank; up = (j.ny + n() * 1.6) * 4 - j.climb * 0.4; }
		if (side > 0.3) { o.right = true; } else if (side < -0.3) { o.left = true; } if (up > 0.3) { o.up = true; } else if (up < -0.3) { o.down = true; } return j.was = o;
	}
};
