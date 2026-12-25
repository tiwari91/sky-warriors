// The teacher road: two questions as the examiner, then the back seat behind a trainee. The art is to do nothing at the right time.
import { clamp } from "../rng.js";
import { QUESTIONS } from "./questions.js";

const ASK = 9, NOTE = 2.3, GAP = 1.15, LAND = 3.2;
// small: the trainee mends it alone. word: one word from you is enough. hands: now you must fly.
const TALK = {
	small: [ "Oops. I see it. I mend it.", "Wait, wait, I have it!", "My mistake. Coming back.", "That was the wind. I hold it." ],
	word: [ "Is this too much? Or too little?", "Which way was it again?", "I forgot the word. The important one!", "Er... and now?" ],
	hands: [ "Aaah! It does not listen to me!", "I closed my eyes! Is that bad?", "Why is everything turning?" ]
}, LIMIT = { small: 9, word: 3.4, hands: 2.4 };
export const teach = {
	id: "teach", keys: [ [ [ "up", "down" ], "say it" ], [ [ "fire" ], "take the stick" ] ], aim: "Help only when help is needed",
	// missed: what you did not know yourself at 23. It comes back.
	start(j) {
		const r = j.rng, own = (j.missed || []).map(n => QUESTIONS[n]).filter(q => q && !q.pic), pool = QUESTIONS.filter(q => !q.pic && q.topic !== "land" && !own.includes(q)), one = own.length ? r.pick(own) : r.pick(pool), two = r.pick(pool.filter(q => q !== one)), flip = r.chance(0.5);
		j.list = [ one, two ].map((q, i) => { const ok = flip === (i === 0); return { ...q, mine: own.includes(q), ok, reply: q.answers[ok ? 0 : 1 + Math.floor(r.next() * 2)] }; }); j.at = 0; j.part = 0; j.left = ASK; j.shown = 0; j.marks = []; j.said = ""; j.courage = 0.45; j.dev = 0; j.v = 0; j.saves = 0; j.bumps = 0;
		const kinds = [ "small", "word", "small", "hands", r.pick([ "small", "word" ]) ]; for (let n = 3; n > 0; n--) { const k = Math.floor(r.next() * (n + 1)); [ kinds[n], kinds[k] ] = [ kinds[k], kinds[n] ]; } let side = r.chance(0.5) ? 1 : -1; j.plan = kinds.map(kind => { side = r.chance(0.7) ? -side : side; return { kind, side, text: r.pick(TALK[kind]) }; }); j.n = -1; j.e = null; j.pause = 3.4; j.way = 0;
	},
	step(j, dt, input, hit) {
		if (j.part === 0) {
			const q = j.list[j.at]; if (j.shown > 0) { j.shown -= dt; if (j.shown <= 0 || hit.fire && j.shown < NOTE - 0.5) { j.shown = 0; if (++j.at >= 2) { j.at = 1; j.part = 1; j.said = ""; j.emit("ready"); } else { j.left = ASK; } } return; }
			j.left -= dt; const say = hit.up ? true : hit.down ? false : null; if (say !== null && j.left < ASK - 0.4 || j.left <= 0) { const good = say === q.ok; j.fair = good; j.marks.push(good); j.courage = clamp(j.courage + (good ? 0.07 : -0.12), 0, 1); j.shown = NOTE; j.emit(good ? "ready" : "wrong"); } return;
		}
		// In the air. dev: how far off the line, from minus one to one. Plus is too high.
		j.way += dt; if (j.part === 2) { j.v += (-j.dev * 5 - j.v * 3) * dt; j.dev += j.v * dt; j.roll = (j.roll || 0) + dt; if (j.roll > 1.5 && !j.down) { j.down = true; j.emit("parked"); } if (j.roll > LAND) { const g = j.courage, right = j.marks.filter(Boolean).length; j.end(g > 0.86 && !j.bumps ? 3 : g > 0.5 ? 2 : 1, { courage: Math.round(g * 100), right }); } return; }
		const e = j.e, change = (n, why) => { j.courage = clamp(j.courage + n, 0, 1); j.last = why; j.lastT = 1.7; j.lastGood = n > 0; }; j.lastT = Math.max(0, (j.lastT || 0) - dt);
		if (!e) { j.v += (-j.dev * 7 - j.v * 4) * dt; j.dev += j.v * dt; j.held = !!input.fire; if ((j.pause -= dt) <= 0) { if (++j.n >= j.plan.length) { j.part = 2; j.emit("ready"); return; } j.e = { ...j.plan[j.n], t: 0, done: "" }; j.emit("beep2"); } return; }
		e.t += dt; const word = hit.up ? 1 : hit.down ? -1 : 0, need = -e.side; j.held = !!input.fire;
		if (!e.done) {
			j.v += (e.side * (e.kind === "hands" ? 0.62 : e.kind === "word" ? 0.36 : 0.42) - j.v) * Math.min(1, 3 * dt); j.dev = clamp(j.dev + j.v * dt, -1.1, 1.1);
			if (word) { j.said = word > 0 ? "Nose up!" : "Nose down!"; if (e.kind === "word" && word === need) { e.done = "word"; change(0.1, "One word was enough"); } else if (e.kind === "word") { change(-0.1, "The other way!"); j.v = e.side * 0.6; } else if (e.kind === "small") { e.done = "word"; change(-0.05, "\"I had it already!\""); } else { change(0, "A word is not enough now!"); } }
			if (hit.fire && e.t > 0.25) { e.done = "hands"; if (e.kind === "hands") { j.saves++; change(0.08, "You were there. Just in time"); } else { change(e.kind === "small" ? -0.2 : -0.1, e.kind === "small" ? "\"You do not trust me, do you?\"" : "One word was enough"); } }
			if (e.kind === "small" && e.t > 1.9) { e.done = "self"; change(0.13, "Mended it alone!"); }
			if (!e.done && e.t > LIMIT[e.kind]) { e.done = "late"; j.bumps++; j.emit("bump"); change(-0.2, e.kind === "hands" ? "Too late! That was a tree" : "You said nothing. That was a tree"); }
			if (e.done) { e.t = 0; j.emit(j.lastGood ? "ready" : "wrong"); }
		} else { const k = e.done === "hands" ? 22 : 10; j.v += (-j.dev * k - j.v * (e.done === "hands" ? 9 : 5)) * dt; j.dev += j.v * dt; if (Math.abs(j.dev) < 0.12 && e.t > GAP) { j.e = null; j.said = ""; j.pause = 0.75; } }
	},
	progress: j => j.part ? 0.35 + 0.65 * Math.min(1, Math.max(0, j.n) / 5) : j.at * 0.17,
	bot(j, k, r) {
		if (j.part === 0) { if (j.shown > 0) { return { fire: j.shown < NOTE - 1.4 && !j.old.fire }; } if (j.plan0 !== j.at) { j.plan0 = j.at; j.wake = j.t + 3.5 + k.late * 4 + r.next(); j.says = r.chance(1 - k.late * 0.8) === j.list[j.at].ok; } return j.t < j.wake ? {} : { [j.says ? "up" : "down"]: true }; }
		const e = j.e; if (!e || e.done) { return {}; } if (j.planE !== j.n) { j.planE = j.n; const see = r.chance(1 - k.late * 0.75); j.sees = see ? e.kind : r.pick([ "small", "word", "hands" ]); j.wake = j.t + 0.7 + k.late * 2 + r.next() * 0.4; j.wrong = r.chance(k.slip * 0.6); }
		if (j.t < j.wake || j.sees === "small" && e.t < 2.2) { return {}; } j.wake = j.t + 0.5; return j.sees === "hands" ? { fire: true } : { [(-e.side > 0) !== j.wrong ? "up" : "down"]: true };
	}
};
