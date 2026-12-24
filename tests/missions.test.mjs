// The missions of the board, without a screen.
import assert from "node:assert/strict";
import { Game } from "../js/sim/game.js";
import { makeBot } from "../js/sim/bot.js";
import { BOARD, MISSIONS, Mission } from "../js/sim/mission.js";
import { makeSkyBot } from "../js/sim/skybot.js";
let passed = 0; const test = (name, fn) => { fn(); passed++; console.log(`ok   ${name}`); }, SMALL = [ "say", "beep", "gun", "end", "again", "phase" ];
test("valley alarm: straight into the air, first event within 15 s, never more than 20 s of nothing", () => {
	for (const skill of [ "careful", "average", "careless" ]) { for (let seed = 1; seed <= 8; seed++) { const g = new Game({ seed, air: true }), bot = makeBot(skill, seed); assert.equal(g.phase, "takeoff"); assert.ok(g.fly.air && g.pilot && g.eng.found); let last = 0, long = 0, first = 0; while (!g.over && g.total < 400) { g.step(bot(g)); for (const e of g.events) { if (!SMALL.includes(e.type)) { first ||= g.total; long = Math.max(long, g.total - last); last = g.total; } } g.events.length = 0; } assert.ok(g.over, `${skill} ${seed} stuck`); assert.ok(first < 15 && long < 20, `${skill} ${seed}: first ${first}, longest ${long}`); assert.equal(g.over.rows.length, 1); assert.ok("SABCD".includes(g.over.total)); } }
});
const run = (id, skill, seed, jet) => { const g = new Mission({ id, seed, jet }), bot = makeSkyBot(skill, seed); let n = 0; while (!g.over && n++ < 120 * 400) { g.step(bot(g)); g.events.length = 0; } assert.ok(g.over, `${id} ${skill} ${seed} stuck`); return g; };
for (const id of BOARD) {
	test(`${MISSIONS[id].name}: ends, pays a fair medal, first event within 15 s, never 20 s of nothing`, () => {
		const won = {}; for (const skill of [ "careful", "average", "careless" ]) { won[skill] = 0; for (let seed = 1; seed <= 10; seed++) { const g = run(id, skill, seed); won[skill] += g.over.home ? 1 : 0; assert.ok(g.first < 15 && g.quiet < 20, `${skill} ${seed}: first ${g.first}, quiet ${g.quiet}`); assert.ok(g.over.home ? g.over.medal >= 1 && g.over.medal <= 3 : g.over.medal === 0); assert.ok(Number.isFinite(g.over.best)); } } assert.ok(won.careful >= 8 && won.average >= 5, JSON.stringify(won));
	});
	test(`${MISSIONS[id].name}: the same seed gives the same flight, and every jet can fly it`, () => { const a = run(id, "average", 3), b = run(id, "average", 3); assert.equal(a.fly.x, b.fly.x); assert.equal(a.t, b.t); for (const jet of [ "su30", "hawk", "rafale", "mig21" ]) { run(id, "careful", 2, jet); } });
	test(`${MISSIONS[id].name}: no keys at all ends the mission, too`, () => { const g = new Mission({ id, seed: 1 }); let n = 0; while (!g.over && n++ < 120 * 400) { g.step({}); g.events.length = 0; } assert.ok(g.over); });
}
if (BOARD.includes("canyon")) {
	test("Canyon run: above the radar line you are caught, below it you are not", () => { const g = new Mission({ id: "canyon", seed: 1 }); for (let i = 0; i < 1200 && g.hearts === 3; i++) { g.fly.y = g.land.line + 60; g.step({ up: true }); } assert.equal(g.hearts, 2); });
}
console.log(`${passed} passed`);
