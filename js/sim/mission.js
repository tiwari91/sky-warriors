// One mission: it starts in the air, has one aim, one surprise in the middle and one new thing for the hands. Each mission has its own file.
// It looks like a Game from outside (step, events, fly, over), so the same clock, sound and camera work for both.
import { DT, KEYS } from "./game.js";
import { place } from "./places.js";
import { clamp, makeRng } from "./rng.js";
import { JETS, jetId } from "./story.js";
import { fight } from "./missions/fight.js";
import { canyon } from "./missions/canyon.js";
import { swarm } from "./missions/swarm.js";
import { show } from "./missions/show.js";
import { escort } from "./missions/escort.js";
import { storm } from "./missions/storm.js";
import { drop } from "./missions/drop.js";
import { refuel } from "./missions/refuel.js";
import { patrol } from "./missions/patrol.js";
import { broken } from "./missions/broken.js";
import { call } from "./missions/call.js";
import { iron } from "./missions/iron.js";

export const MISSIONS = { canyon, swarm, fight, show, escort, storm, drop, refuel, patrol, broken, call, iron };
export const BOARD = [ "canyon", "fight", "swarm", "show", "escort", "storm", "drop", "refuel", "patrol", "broken", "call", "iron" ];                            // only finished missions stand here
export const MEDALS = [ "", "bronze", "silver", "gold" ];
const SMALL = new Set([ "say", "beep", "beep2", "gun", "end", "again" ]);      // not a real event for the player

export class Mission {
	constructor({ id = "canyon", seed = 1, jet = "", life = null } = {}) {
		const M = this.M = MISSIONS[id] || MISSIONS.canyon; this.mission = M.id; this.life = life; this.seed = seed; this.jet = JETS[jetId(jet || M.jet)]; this.rng = makeRng(seed); this.talk = makeRng(seed + 77);
		this.phase = "takeoff"; this.t = 0; this.events = []; this.was = {}; this.over = null; this.truck = { mode: "", v: 0, fill: 0 }; this.pilot = life ? life.pilot : null; this.easy = !!life?.easy; this.full = this.hearts = this.easy ? 4 : 3;      // easy: only for a first flight in the career
		 this.points = 0; this.beat = 0; this.quiet = 0; this.done = 0;
		this.land = place(M.place); const J = this.jet;
		this.fly = { x: 0, y: 100, z: 0, h: 0, bank: 0, pitch: 0, v: J.cruise, thrust: 0.55, t: 0, flew: 10, air: true, wheels: 0, landed: null, home: false, dead: 0, cough: 0, turn: J.turn, lag: J.lag, vector: 0, vectorCool: 0, vectors: 0, flares: J.flares, rockets: J.rockets, shots: [], missile: null, flare: 0, hard: 0, alt: 100, white: 0, low: 0, spin: 0, flip: 0, knife: 0, trick: null, cone: 0.18 + J.cone, lockTime: 1.35 * J.lock, lock: 0, locked: false };
		M.start(this); this.emit("start");
	}
	emit(type, more = {}) { this.events.push({ type, ...more }); if (!SMALL.has(type)) { this.quiet = Math.max(this.quiet, this.t - this.beat); this.first ??= type === "start" ? undefined : this.t; this.beat = this.t; } }
	// life: the same mission as a step of the career. crew: who talks instead of somebody you do not know yet.
	sayText(who, text) { this.emit("say", { who: this.life?.crew?.[who] || who, text }); }
	say(list) { const [ who, text ] = this.talk.pick(list); this.sayText(who, text); }
	// You are down, but you get another try.
	crash(why) { const f = this.fly; if (f.dead > 0 || this.done) { return; } this.hearts--; f.dead = this.hearts > 0 ? 1.7 : 3; f.deadWhy = why; f.locked = false; f.lock = 0; f.missile = null; f.trick = null; f.spin = f.flip = f.knife = 0; this.emit("crash", { why, x: f.x, y: f.y, z: f.z }); if (this.hearts <= 0) { this.emit("eject"); this.sayText("pilot", "Parachute is open. My tea is not."); } }
	// A hit that does not bring you down, as long as you have a heart left.
	hurt(why) { const f = this.fly; if (f.dead > 0 || this.done || (f.safe || 0) > 0) { return; } if (this.hearts <= 1) { this.crash(why); return; } this.hearts--; f.safe = 2.5; this.emit("struck", { why }); }
	win(secs = 2.4) { if (!this.done) { this.done = secs; this.emit("won"); } }
	lose(why) { if (!this.done) { this.done = 1.6; this.lost = why; this.emit("missed"); } }
	step(input = {}) {
		if (this.over) { return; } const f = this.fly, hit = {}; for (const k of KEYS) { hit[k] = !!input[k] && !this.was[k]; this.was[k] = !!input[k]; } this.t += DT; f.safe = Math.max(0, (f.safe || 0) - DT);
		if (this.done > 0) { this.done -= DT; if (this.done <= 0) { this.finish(!this.lost); return; } }
		if (f.dead > 0) { f.dead -= DT; f.t += DT; this.M.idle?.(this, DT); if (f.dead <= 0) { f.dead = 0; if (this.hearts <= 0) { this.finish(false); return; } this.M.spawn(this); f.bank = f.pitch = 0; f.safe = 2.5; this.emit("again"); } return; }
		this.M.step(this, DT, hit, input); if (f.dead > 0) { return; }
		// Sea: the water. Peaks: the cloud, which only makes you blind.
		const rock = this.land.land(f.x, f.z); if (f.y < rock + 1.4 && !f.trick) { this.crash("ground"); } else if (this.land.water && f.y < 1.4) { this.crash("water"); } else if (this.land.cloud) { f.white = clamp(f.white + (f.y < 10 ? 3 : -1.6) * DT, 0, 1.7); }
	}
	finish(home) { const r = this.M.result(this, home); this.quiet = Math.max(this.quiet, this.t - this.beat); this.over = { home, mission: this.mission, time: this.t, hearts: this.hearts, hits: this.full - this.hearts, why: this.lost || "", ...r, medal: home ? r.medal : 0 }; this.phase = "end"; this.emit("end", { home }); }
}
