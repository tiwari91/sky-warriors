// Work on the ground: short jobs of the career without a jet. Same rules as the flights: fixed step, seeded, no drawing here.
import { brief } from "./jobs/brief.js";
import { card } from "./jobs/card.js";
import { exam } from "./jobs/exam.js";
import { map } from "./jobs/map.js";
import { flood } from "./jobs/flood.js";
import { teach } from "./jobs/teach.js";
import { makeRng } from "./rng.js";
import { SKILLS } from "./bot.js";

export const JOBS = { map, exam, brief, card, teach, flood }, JOBSTEP = 1 / 120;
export class Job {
	// grade when it is over: 0 skipped, 1 done, 2 neat, 3 perfect.
	constructor({ id, seed = 1, ...more }) { this.id = id; this.M = JOBS[id]; this.rng = makeRng(seed * 31 + 7); this.t = 0; this.events = []; this.over = null; this.old = {}; Object.assign(this, more); this.M.start(this); }
	emit(type, more = {}) { this.events.push({ type, ...more }); }
	say(who, text) { this.emit("say", { who, text }); }
	step(input = {}, dt = JOBSTEP) { if (this.over) { return; } const hit = {}; for (const k in input) { hit[k] = input[k] && !this.old[k]; } this.old = { ...input }; this.t += dt; this.M.step(this, dt, input, hit); }
	end(grade, more = {}) { this.over = { grade, time: this.t, ...more }; }
	skip() { if (!this.over) { this.over = { grade: 0, skip: true, time: this.t }; } }
}
export const jobBot = (kind, seed = 1) => { const r = makeRng(seed * 17 + 5), k = SKILLS[kind]; return j => j.M.bot(j, k, r); };
