// One mission from alarm to report card. Fixed step, seeded: the same seed and keys give the same mission.
import { makeRng } from "./rng.js";
import { DAYS, JETS, PILOTS, SAY, jetId } from "./story.js";
import { TIME, TRUCK, startEngine, startFuel, startMarshal, startOps, startTower, stepEngine, stepFuel, stepMarshal, stepOps, stepTower } from "./base.js";
import { LIVES, startFlight, stepFlight } from "./flight.js";
import { AT, at } from "./world.js";
import { setTask, taskFlight, taskReport } from "./task.js";

export const DT = 1 / 120;
export const KEYS = [ "left", "right", "up", "down", "fast", "slow", "fire", "flare", "nozzle" ];
const START = { ops: startOps, fuel: startFuel, engine: startEngine, marshal: startMarshal, tower: startTower, takeoff: startFlight };
const STEP = { ops: stepOps, fuel: stepFuel, engine: stepEngine, marshal: stepMarshal, tower: stepTower };
export const BASE = [ "ops", "fuel", "engine", "marshal", "tower" ];

export class Game {
	constructor({ seed = 1, avoid = "", jet = "tejas", task = null, air = false } = {}) {
		this.jet = JETS[jetId(jet)];
		this.seed = seed; this.rng = makeRng(seed); this.talk = makeRng(seed + 77);
		this.phase = "alarm"; this.t = 0; this.clock = 0; this.total = 0; this.events = []; this.was = {}; this.queue = null; this.took = {};
		this.day = this.rng.pick(DAYS.filter(d => d.id !== avoid)); this.over = null;
		for (const k of [ "ops", "fuel", "engine", "marshal", "tower" ]) { START[k](this); }
		if (this.day.id === avoid) { this.day = DAYS[0]; }
		if (task) { setTask(this, task); return; }
		if (air) { this.airborne(); return; } this.say("alarm");
	}
	// Straight into the air: the ground crew did everything, the jet flies into the gorge.
	airborne() {
		this.air = true; this.pilot = PILOTS.find(p => p.gift === this.day.need); this.sel = PILOTS.indexOf(this.pilot); this.tired = 0; this.energy = [ 1, 1, 1 ]; this.fuel = this.truck.fill = 0.76; this.truck.mode = "done"; this.eng.found = true; this.sig.marks = [ 2, 2, 1, 1 ]; this.sig.done = this.tow.go = true; this.tow.ticks = 4; this.enter("takeoff"); this.quick = true;
		const f = this.fly, s = AT.bridge1 - 520, p = at(s); Object.assign(f, { x: p.x, z: p.z, y: p.floor + 62, alt: 62, h: p.h, v: 125, s, air: true, flew: 5, wheels: 0, thrust: 0.5, ready: true, told: true }); this.sayText("ops", "Three drones behind the bridge! Go under it, they will not see you.");
	}
	emit(type, more = {}) { this.events.push({ type, ...more }); }
	say(key) { const [ who, text ] = this.talk.pick(SAY[key]); this.sayText(who, text); }
	sayText(who, text) { this.emit("say", { who, text }); }
	// Move to the next person after a short pause.
	next(phase, wait) { if (this.task) { phase = this.task.order.find(q => q === "takeoff" || BASE.indexOf(q) >= BASE.indexOf(phase) && phase !== "takeoff"); } if (!this.queue) { this.took[this.phase] = this.t; this.queue = { phase, left: wait }; } }
	enter(phase) {
		this.phase = phase; this.t = 0;
		if (phase === "takeoff") { this.quick = this.clock < TIME.scramble; startFlight(this); if (this.task) { taskFlight(this); } }
		this.emit("phase", { phase }); if (BASE.includes(phase)) { this.say(phase); }
	}
	step(input = {}) {
		if (this.over) { return; }
		const hit = {}; for (const k of KEYS) { hit[k] = !!input[k] && !this.was[k]; this.was[k] = !!input[k]; }
		this.t += DT; this.total += DT;
		if (BASE.includes(this.phase) || this.phase === "alarm") { this.clock += DT; }
		if (this.phase === "alarm") { if (this.t > 2.6 || (this.t > 0.7 && hit.fire)) { this.enter(this.task ? this.task.order[0] : "ops"); } return; }
		if (this.queue) {
			this.queue.left -= DT; if (this.phase === "marshal") { stepMarshal(this, DT, {}); }
			if (this.queue.left <= 0) { const p = this.queue.phase; this.queue = null; this.enter(p); }
			return;
		}
		if (STEP[this.phase]) { STEP[this.phase](this, DT, hit, input); } else { stepFlight(this, DT, hit, input); }
	}
	finish(home) { this.over = this.task ? taskReport(this, home) : report(this, home); this.phase = "end"; this.emit("end", { home }); }
}

const LETTERS = [ "D", "C", "B", "A", "S" ];
const mark = v => LETTERS[Math.max(0, Math.min(4, Math.round(v)))];
export function report(g, home) {
	const f = g.fly, k = g.truck, e = g.eng, fit = g.pilot.gift === g.day.need, sig = g.sig.marks.reduce((a, b) => a + b, 0), rows = [];
	const pct = Math.round(g.fuel * 100), secs = Math.round(g.fuel * g.jet.tank), left = Math.round(f.seconds), first = g.pilot.name.split(" ")[0];
	const extra = Math.round((g.fuel - TRUCK.need) * g.jet.tank);
	rows.push({ who: "ops", mark: mark((fit ? 2.6 : 1.4) + (1 - g.tired) * 1.5), text: `${first} ${fit ? "was the right pilot for this day" : `is good at "${g.pilot.good.toLowerCase()}", but this day needed something else`}${g.tired > 0.6 ? ", and yawned in the air." : "."}` });
	const band = g.fuel >= TRUCK.bandLo && g.fuel <= TRUCK.bandHi;
	rows.push({ who: "fuel", mark: mark((k.spill ? 1.5 : band ? 4 : 2.6) - Math.min(1.5, k.bumps * 0.6) - (f.dry ? 1.2 : 0) - (k.off > 3 ? 0.5 : 0)), text: f.dry ? `${pct}% was too little. The tank ran dry and the jet limped home.` : `The fuel you added gave ${extra} s more in the air. ${left > (g.jet.back ? 75 : 45) ? `${left} s came back unused, so turns were heavy.` : `Landed with ${left} s left.`}${k.spill ? " The rest watered the grass." : ""}` });
	rows.push({ who: "engine", mark: mark(e.found ? 4 - e.wrong - (g.took.engine > 14 ? 1 : 0) : 0.4), text: e.found ? `${g.fault.fix.split(/[.!]/)[0]}: found and fixed. Full power all the way.` : g.fault.miss });
	rows.push({ who: "marshal", mark: mark(sig / 2), text: sig >= 7 ? "Crisp signals. The jet rolled out like a wedding car." : sig >= 4 ? "Good enough signals, with a little extra dancing." : "The jet visited places on the way to the runway." });
	const w = g.tow, look = { wind: "wind", cloud: "cloud", plane: "transport plane" }[w.kind], late = w.waited > 5;
	rows.push({ who: "tower", mark: mark(4 - w.early - w.refused - (w.bad ? 2.6 : 0) - (w.slept ? 1.4 : late ? 0.8 : 0) - (g.quick ? 0 : 0.6)), text: `${w.bad ? `Launched into the ${look}. Brave, or impatient.` : w.refused ? "Wanted two planes on one runway. Lobo said no." : late ? `Waited long for the ${look}. Safe, but slow.` : `Picked the right moment in spite of the ${look}.`} ${g.quick ? `${Math.round(g.clock)} s, a real surprise.` : `${Math.round(g.clock)} s, the drones were awake.`}` });
	const land = f.landed ? f.landed.q : 0, v = (home ? 0.2 : -1) + f.killed * 0.5 + (f.dodged ? 0.5 : 0) + land * 0.35 + Math.min(0.8, f.lowTime / 25) + (f.under || 0) * 0.15 - f.crashes * 0.7 - f.rounds * 0.3;
	const bits = [ `${f.killed} of 3 drones` , f.dodged ? "missile fooled" : f.dodged === false ? "missile hit" : "", home ? f.landed.grass ? "landed on the grass" : [ "bumpy landing", "good landing", "butter landing" ][land] : "walked home", f.under ? `${f.under} bridge${f.under > 1 ? "s" : ""} from below` : "" ].filter(Boolean);
	rows.push({ who: "pilot", mark: mark(v), text: bits.join(", ") + (f.crashes ? `. ${f.crashes} jet${f.crashes > 1 ? "s" : ""} to repaint.` : ".") });
	if (g.air) { rows.splice(0, rows.length - 1); }
	const total = g.air ? LETTERS.indexOf(rows[0].mark) : rows.reduce((a, r) => a + LETTERS.indexOf(r.mark) * (r.who === "pilot" ? 3 : 1), 0) / 8;
	return { home, rows, raw: total, total: LETTERS[[ 1.75, 2.55, 3.35, 3.8 ].filter(v => total >= v).length], score: Math.round(f.score) + (g.own && home ? 500 : 0), own: !!(g.own && home), secs, left, crashes: f.crashes, killed: f.killed, time: g.total, clock: g.clock, flew: f.flew, lives: LIVES };
}
