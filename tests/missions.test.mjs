// The missions of the board, without a screen.
import assert from "node:assert/strict";
import { Game } from "../js/sim/game.js";
import { makeBot } from "../js/sim/bot.js";
let passed = 0; const test = (name, fn) => { fn(); passed++; console.log(`ok   ${name}`); }, SMALL = [ "say", "beep", "gun", "end", "again", "phase" ];
test("valley alarm: straight into the air, first event within 15 s, never more than 20 s of nothing", () => {
	for (const skill of [ "careful", "average", "careless" ]) { for (let seed = 1; seed <= 8; seed++) { const g = new Game({ seed, air: true }), bot = makeBot(skill, seed); assert.equal(g.phase, "takeoff"); assert.ok(g.fly.air && g.pilot && g.eng.found); let last = 0, long = 0, first = 0; while (!g.over && g.total < 400) { g.step(bot(g)); for (const e of g.events) { if (!SMALL.includes(e.type)) { first ||= g.total; long = Math.max(long, g.total - last); last = g.total; } } g.events.length = 0; } assert.ok(g.over, `${skill} ${seed} stuck`); assert.ok(first < 15 && long < 20, `${skill} ${seed}: first ${first}, longest ${long}`); assert.equal(g.over.rows.length, 1); assert.ok("SABCD".includes(g.over.total)); } }
});
console.log(`${passed} passed`);
