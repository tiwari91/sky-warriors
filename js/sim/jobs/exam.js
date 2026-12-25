// The written exam: six questions, four answers, fifteen seconds each. Four right ones are enough. What you did the evening before counts.
import { QUESTIONS } from "./questions.js";

export const NEED = 4, MANY = 6, WHY = 3.4;      // WHY: so long the friendly line stays, SPACE goes on
export const exam = {
	id: "exam", keys: [ [ [ "up", "down" ], "choose" ], [ [ "fire" ], "this one" ] ], aim: "Four of six are enough",
	// eve: "revise" one wrong answer less, "maa" good luck for the first question, "dance" you yawn: less time.
	start(j) {
		const r = j.rng, pool = QUESTIONS.filter(q => !(j.not || []).includes(q.id)), take = t => { const l = pool.filter(q => q.topic === t && !j.list.includes(q)); j.list.push(r.pick(l)); }; j.list = []; for (const t of [ "land", "sky", "aid", "air", "crew", "land" ]) { take(t); }
		j.list = j.list.map((q, i) => { const o = [ 0, 1, 2, 3 ]; for (let n = 3; n > 0; n--) { const k = Math.floor(r.next() * (n + 1)); [ o[n], o[k] ] = [ o[k], o[n] ]; } const out = j.eve === "revise" && i % 2 === 0 || j.eve === "maa" && i === 0 ? r.pick([ 1, 2, 3 ].map(n => o.indexOf(n))) : -1; return { ...q, order: o, right: o.indexOf(0), out }; });
		j.secs = j.eve === "dance" ? 12 : 15; j.at = 0; j.sel = 0; j.marks = []; j.missed = []; this.ask(j);
	},
	ask(j) { const q = j.list[j.at]; j.left = j.secs; j.shown = 0; j.sel = q.out === 0 ? 1 : 0; j.chosen = -1; if (j.at === 3) { j.hint = j.rng.chance(0.5) ? q.right : j.rng.pick([ 0, 1, 2, 3 ].filter(n => n !== q.right && n !== q.out)); j.whisper = 1.6; } },
	step(j, dt, input, hit) {
		const q = j.list[j.at]; if (j.chosen !== -1) { j.shown -= dt; if (j.shown <= 0 || hit.fire && j.shown < WHY - 0.5) { if (++j.at >= MANY) { const n = j.marks.filter(Boolean).length; j.at = MANY - 1; j.end(n === MANY ? 3 : n >= NEED ? 2 : 1, { right: n, missed: j.missed }); } else { this.ask(j); } } return; }
		// The surprise: Tenzin wants to help. He is nearly sure.
		if (j.whisper > 0 && (j.whisper -= dt) <= 0) { j.say("tenzin", `Psst! It is ${"ABCD"[j.hint]}! I am nearly sure!`); }
		for (const [ k, d ] of [ [ "up", 3 ], [ "down", 1 ] ]) { if (hit[k]) { do { j.sel = (j.sel + d) % 4; } while (j.sel === q.out); j.emit("move"); } }
		j.left -= dt; if (hit.fire && j.left < j.secs - 0.4 || j.left <= 0) { j.chosen = j.left <= 0 ? 9 : j.sel; const ok = j.chosen === q.right; j.marks.push(ok); if (!ok) { j.missed.push(q.id); } j.shown = WHY; j.emit(ok ? "ready" : "wrong"); }
	},
	progress: j => j.marks.length / MANY,
	bot(j, k, r) {
		if (j.chosen !== -1) { return { fire: j.shown < WHY - 1.2 - k.late * 2 && !j.old.fire }; } const q = j.list[j.at]; if (j.plan?.at !== j.at) { const sure = 0.97 - k.late * 0.75, know = r.chance(sure), o = [ 0, 1, 2, 3 ].filter(n => n !== q.right && n !== q.out); j.plan = { at: j.at, to: know ? q.right : r.pick(o.length ? o : [ 0 ]), t: j.t + 3.2 + k.late * 5 + r.next() }; } if (j.t < j.plan.t) { return {}; } j.plan.t = j.t + 0.12 + k.late * 0.3; const now = !j.plan.down; j.plan.down = now; return !now ? {} : j.sel === j.plan.to ? { fire: true } : { down: true };
	}
};
