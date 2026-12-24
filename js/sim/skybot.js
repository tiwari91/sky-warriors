// The pretend player for the missions: sees late, slips sometimes. Each mission says itself what a player would do there.
import { SKILLS } from "./bot.js";
import { makeRng } from "./rng.js";

export function makeSkyBot(kind = "average", seed = 1) {
	const k = SKILLS[kind], r = makeRng(seed * 53 + 11), tap = {}, plan = { n: 0 }; let think = 0, out = {}; const press = key => { if (tap[key] === undefined) { tap[key] = 0.09; } };
	return g => {
		const dt = 1 / 120; for (const q in tap) { tap[q] -= dt; if (tap[q] < -0.1) { delete tap[q]; } } think -= dt;
		if (think <= 0) { think = 0.05 + k.late * 0.3; out = {}; plan.n = plan.n * 0.9 + r.gauss() * k.noise * 0.35; if (r.chance(k.slip * 0.03)) { plan.lapse = 0.4 + k.slip * 2; plan.key = r.pick([ "left", "right", "down", "none" ]); } if ((plan.lapse = (plan.lapse || 0) - think) > 0) { out = { [plan.key]: true }; } else if (!(g.fly.dead > 0)) { g.M.bot(g, r, k, plan, out, press); } }
		const res = { ...out }; for (const q in tap) { if (tap[q] > 0) { res[q] = true; } } return res;
	};
}
