// The morning briefing: three planes, one day of weather. Turn the clock, watch the clouds move over the map, and give each plane its hour.
import { clamp } from "../rng.js";

export const FROM = 6, TO = 18, HALF = 0.5, SECS = 16, FLY = 2.1;      // the day in hours, one step of the clock, time to think for each plane, how long you watch it fly
export const PLACES3 = { pass: [ 330, 235 ], base: [ 820, 415 ], lake: [ 1310, 250 ] }, R = 165;
export const PLANES = [ { who: "big", name: "Captain Dolly", what: "medicine to the pass", to: "pass", len: 2 }, { who: "fuel", name: "The helicopter", what: "a school roof to the lake", to: "lake", len: 1.5 }, { who: "rookie", name: "Mannu", what: "first rounds alone, at home", to: "base", len: 2 } ];
const BAD = { fog: [ "I see only white! I turn back.", "White, white, white. Home again." ], storm: [ "Lightning! I turn back!", "This cloud bites! I come home." ], wind: [ "The wind throws me around! Back home.", "My hat is in the lake. I turn back." ], goats: [ "Goats! On the runway! Eleven of them!", "A goat sits on my wheel." ] };
const GOOD = { big: "Blue sky! Who picked this hour? Marry me.", fuel: "Roof delivered. The children wave.", rookie: "Three rounds, no trees! I love this hour!" };
export const stormAt = (j, t) => { const p = j.path, u = clamp((t - j.s0) / j.slow, -1, p.length), i = clamp(Math.floor(u), 0, p.length - 2), k = u - i; return [ p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k ]; };
// What is wrong at a place at this hour? Nothing is good.
export const wrong = (j, place, t) => { const [ x, y ] = PLACES3[place], s = stormAt(j, t); return Math.hypot(s[0] - x, s[1] - y) < R ? "storm" : place === "base" && t < j.fog ? "fog" : place === "lake" && t >= j.wind && t < j.wind + 3 ? "wind" : ""; };
export const goatsAt = (j, t) => j.goats !== null && t >= j.goats && t < j.goats + 1;
export const verdict = (j, p, h) => { if (goatsAt(j, h)) { return [ "goats", 0 ]; } for (let t = h; t <= h + p.len + 0.01; t += 0.25) { const edge = t === h || t > h + p.len - 0.01, w = edge ? wrong(j, "base", t) : wrong(j, p.to, t); if (w) { return [ w, (t - h) / p.len ]; } } return [ "", 1 ]; };
const hours = (j, p) => { const l = []; for (let h = FROM; h <= TO - p.len; h += HALF) { if (!verdict(j, p, h)[0]) { l.push(h); } } return l; };
export const brief = {
	id: "brief", keys: [ [ [ "left", "right" ], "the clock" ], [ [ "fire" ], "take off" ] ], aim: "Good weather there, and at home",
	start(j) {
		const r = j.rng; for (let n = 0; n < 80; n++) {
			const way = [ PLACES3.pass, PLACES3.base, PLACES3.lake ]; if (r.chance(0.5)) { way.reverse(); } const s = way[0][0] < 820 ? -1 : 1; j.path = [ [ way[0][0] + s * 520, 200 ], ...way, [ way[2][0] - s * 520, 190 ] ]; j.slow = r.range(1.8, 2.5); j.s0 = r.range(5.4, 10); j.fog = 7 + HALF * Math.floor(r.range(0, 5)); j.wind = 6 + HALF * Math.floor(r.range(0, 18)); j.goats = null;
			// The goats like exactly the hour that everybody likes.
			const l = hours(j, PLANES[1]).filter(h => hours(j, PLANES[2]).includes(h)); j.later = l.length ? Math.floor(l[Math.floor(l.length / 2)]) : 11; const first = hours(j, PLANES[0]).length; j.goats = j.later; const rest = PLANES.slice(1).map(p => hours(j, p).length); j.goats = null; if ([ first, ...rest ].every(q => q > 2 && q < 13)) { break; }
		}
		j.at = 0; j.marks = []; j.pins = []; j.h = FROM; j.left = SECS; j.fly = null; j.hold = 0;
	},
	step(j, dt, input, hit) {
		const p = PLANES[j.at]; if (j.fly) {
			const f = j.fly; f.t += dt; if (!f.told && f.t > (f.why ? 0.4 + f.part * 0.8 : 0.9)) { f.told = true; j.say(p.who, f.why ? j.rng.pick(BAD[f.why]) : GOOD[p.who]); j.emit(f.why ? "wrong" : "ready"); }
			if (f.t > FLY) { j.fly = null; j.left = SECS; if (++j.at >= PLANES.length) { j.at = 2; const n = j.marks.filter(Boolean).length; j.end(Math.max(1, n), { right: n, clear: j.marks[0] }); } else if (j.at === 1) { j.goats = j.later; j.say("fuel", `The goats cross the runway at ${j.goats}. They do not read plans.`); j.emit("cup"); } } return;
		}
		// One tap is half an hour. Hold it, and the day runs.
		const d = (hit.right ? 1 : 0) - (hit.left ? 1 : 0), run = (input.right ? 1 : 0) - (input.left ? 1 : 0); let go = d; if (d) { j.hold = 0.28; } else if (run && (j.hold -= dt) <= 0) { go = run; j.hold = 0.1; } if (go) { const h = clamp(j.h + go * HALF, FROM, TO - p.len); if (h !== j.h) { j.h = h; j.emit("move"); } }
		j.left -= dt; if (hit.fire && j.left < SECS - 0.5 || j.left <= 0) { const [ why, part ] = verdict(j, p, j.h); j.fly = { t: 0, h: j.h, why, part, told: false }; j.pins.push({ h: j.h, len: p.len, ok: !why }); j.marks.push(!why); j.emit("picked"); }
	},
	progress: j => j.marks.length / PLANES.length,
	// Looks at the whole day first, then goes to a good hour; a hasty one looks at the start only.
	bot(j, k, r) {
		if (j.fly) { return {}; } if (j.plan?.at !== j.at) { const p = PLANES[j.at], l = hours(j, p), sure = r.chance(1.02 - k.late * 0.95); j.plan = { at: j.at, to: sure && l.length ? l[Math.floor(l.length / 2)] : FROM + HALF * Math.floor(r.range(0, (TO - p.len - FROM) / HALF)), t: j.t + 3 + k.late * 5 + r.next() }; }
		if (j.t < j.plan.t) { return {}; } j.plan.t = j.t + 0.1; const now = !j.plan.down; j.plan.down = now; const d = j.plan.to - j.h; return !now ? {} : Math.abs(d) < 0.1 ? { fire: true } : { [d > 0 ? "right" : "left"]: true };
	}
};
