// Two jets that fly together never touch: every flight with a partner, every jet, every pretend player, and one who steers into him on purpose.
import assert from "node:assert/strict";
import { DT } from "../js/sim/game.js";
import { gap, lines, safe } from "../js/sim/pair.js";
import { JETS } from "../js/sim/story.js";
import { follow } from "../js/sim/world.js";
import { PAIRS, PLAYERS, flight, measure } from "../tools/gaps.mjs";

let passed = 0; const test = (name, fn) => { fn(); passed++; console.log("ok ", name); };
const FREE = 8, ids = Object.keys(JETS), all = PAIRS.flatMap(id => ids.flatMap(jet => PLAYERS.map((kind, i) => ({ id, jet, kind, name: `${id} ${jet} ${kind}`, ...measure(id, jet, kind, i + 1) }))));
test("the measure itself: jets side by side, in each other, and banked", () => {
	const A = JETS.tejas, o = { x: 0, y: 0, z: 0 }; assert.ok(gap(A, o, A, o) < 0); const d = gap(A, o, A, { x: 20, y: 0, z: 0 }); assert.ok(Math.abs(d - (20 - A.size[1])) < 2, `${d}`); assert.ok(gap(A, { ...o, bank: 1.4 }, A, { x: 20, y: 0, z: 0 }) > d + 0.8); assert.ok(Math.abs(gap(A, o, A, { x: 0, y: 0, z: 30 }) - (30 - A.size[0])) < 2.2);
	for (const a of ids) { for (const b of ids) { for (let i = 0; i < 60; i++) { const r = safe(JETS[a], JETS[b]), h = i * 0.7, u = Math.sin(i * 1.3); assert.ok(gap(JETS[a], { ...o, bank: i % 3 - 1, h: i }, JETS[b], { x: Math.sin(h) * r * Math.sqrt(1 - u * u), y: r * u, z: Math.cos(h) * r * Math.sqrt(1 - u * u), bank: i % 5 - 2, pitch: u * 0.4 }) > 3, `${a} ${b} ${i}`); } } }
});
test(`${all.length} full flights: always more than ${FREE} m of free air between the two jets`, () => { for (const m of all) { assert.ok(m.gap > FREE && m.gap < 1e6, `${m.name}: ${m.gap.toFixed(1)} m at ${JSON.stringify(m.when)}`); } });
test("the other pilot keeps clear of the ground, the bridges and the camera", () => { for (const m of all) { assert.ok(m.land > 6, `${m.name}: ${m.land}`); assert.ok(m.cam > 4, `${m.name}: ${m.cam}`); } });
test("he moves smoothly, he never jumps", () => { for (const m of all) { assert.ok(m.jump < 330, `${m.name}: ${m.jump.toFixed(0)} m/s ${JSON.stringify(m.fast)}`); } });
test("a warning comes when you are too near, and nobody crashes from that alone", () => { for (const m of all.filter(a => a.kind === "rammer" && a.id === "form" && a.jet !== "hawk")) { assert.ok(m.warned > 0, m.name); } for (const m of all.filter(a => a.kind === "careful")) { assert.ok(m.warned < 3, `${m.name}: ${m.warned}`); } });
test("the lesson: too near does not count as holding the place", () => {
	for (const jet of ids.filter(j => j !== "hawk")) { const { g, bot } = flight("form", jet, "rammer", 2); let near = 0; for (let t = 0; t < 200 && !g.over; t += DT) { const h = g.fly.lead?.held || 0; g.step(bot(g)); g.events.length = 0; const m = g.fly.lead; if (m?.tight) { near++; assert.equal(m.held, h); } } assert.ok(near > 60, `${jet}: ${near}`); }
});
test("your own flight is the same with and without a partner beside you", () => {
	const make = wing => { const { g } = flight("wing", "tejas", "careful", 3); if (!wing) { g.task.wing = null; } g.task.drones = 0; g.task.trouble = 0; g.enter("takeoff"); return g; }, a = make(true), b = make(false); assert.ok(a.fly.wing && !b.fly.wing);
	for (let i = 0; i < 40 / DT; i++) { const k = { fast: i * DT < 9, up: i * DT > 5 && i * DT < 8, right: i % 900 > 830, left: i % 900 > 380 && i % 900 < 450 }; for (const g of [ a, b ]) { g.step(k); g.events.length = 0; } for (const n of [ "x", "y", "z", "h", "v" ]) { assert.equal(a.fly[n], b.fly[n], `${n} at ${i * DT}`); } }
});
test("somebody who flies back and forth for a long time still has a place in the valley", () => { const r = follow(0, 0, -30000); assert.ok(Number.isFinite(r.s)); });
console.log(`${passed} passed`); const low = all.reduce((a, b) => b.gap < a.gap ? b : a); console.log(`smallest gap ${low.gap.toFixed(1)} m (${low.name})`);
