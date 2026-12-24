// The missions of the board, without a screen.
import assert from "node:assert/strict";
import { Game } from "../js/sim/game.js";
import { makeBot } from "../js/sim/bot.js";
import { BOARD, MISSIONS, Mission } from "../js/sim/mission.js";
import { gap } from "../js/sim/pair.js";
import { angleTo } from "../js/sim/missions/common.js";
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
// Every other jet of a mission keeps free air to you and to the others, even when you steer into it on purpose.
const others = g => [ ...(g.foes || []).filter(o => o.alive), ...(g.mate ? [ g.mate ] : []), ...(g.big ? [ g.big ] : []) ], ram = g => { const f = g.fly, o = others(g).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y, a.z - f.z) - Math.hypot(b.x - f.x, b.y - f.y, b.z - f.z))[0]; if (!o) { return { fast: true }; } const a = angleTo(f, o.x, o.z), d = Math.hypot(o.x - f.x, o.z - f.z); return { fast: d > 60, slow: d < 40, [a > 0.03 ? "right" : a < -0.03 ? "left" : "none"]: true, [o.y > f.y + 2 ? "up" : o.y < f.y - 2 ? "down" : "none"]: true }; };
export function nearest(id, kind, seed, jet = "") { const g = new Mission({ id, seed, jet }), bot = kind === "rammer" ? ram : makeSkyBot(kind, seed), at = o => ({ x: o.x, y: o.y, z: o.z, h: o.h, pitch: o.pitch || 0, bank: (o.bank || 0) + (o.spin || 0) }); let best = 1e9, n = 0; while (!g.over && n++ < 120 * 240) { g.step(bot(g)); g.events.length = 0; if (g.fly.dead > 0 || n % 3) { continue; } const l = others(g); for (const [ i, o ] of l.entries()) { if (Math.hypot(o.x - g.fly.x, o.y - g.fly.y, o.z - g.fly.z) < 90) { best = Math.min(best, gap(g.jet, at(g.fly), o.jet, at(o))); } for (const q of l.slice(i + 1)) { if (Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) < 90) { best = Math.min(best, gap(o.jet, at(o), q.jet, at(q))); } } } } return best; }
for (const id of BOARD.filter(i => [ "fight", "show", "escort", "refuel", "call", "iron" ].includes(i))) { test(`${MISSIONS[id].name}: jets never touch, not even when you ram on purpose`, () => { let m = 1e9; for (const kind of [ "careful", "average", "careless", "rammer" ]) { for (let seed = 1; seed <= 4; seed++) { for (const jet of [ "su30", "tejas" ]) { const d = nearest(id, kind, seed, jet); m = Math.min(m, d); assert.ok(d > 8, `${kind} ${jet} ${seed}: ${d.toFixed(1)} m`); } } } console.log(`     smallest gap ${m.toFixed(1)} m`); }); }
test("The Iron Cloud: you never fly through its walls, from no side", () => {
	for (const [ dx, dy ] of [ [ 0, 0 ], [ 120, 0 ], [ -120, 0 ], [ 0, 60 ], [ 0, -60 ], [ 200, 20 ] ]) { const g = new Mission({ id: "iron", seed: 2 }), f = g.fly; g.part = "doors"; for (let i = 0; i < 120 * 40 && !g.over; i++) { g.hearts = 3; const x = g.I.x + dx - f.x, y = g.I.y + dy - f.y; g.step({ fast: true, right: x > 6, left: x < -6, up: y > 6, down: y < -6 }); g.events.length = 0; if (f.dead > 0) { continue; } const l = Math.abs(f.x - g.I.x), u = Math.abs(f.y - g.I.y - 2), b = Math.abs(f.z - g.I.z); assert.ok(!(l < 56 && u < 38 && b < 152) && !(l < 214 && u < 14 && b < 74), `inside a wall: ${[ dx, dy, l, u, b ].map(Math.round)}`); } }
});
if (BOARD.includes("canyon")) {
	test("Canyon run: above the radar line you are caught, below it you are not", () => { const g = new Mission({ id: "canyon", seed: 1 }); for (let i = 0; i < 1200 && g.hearts === 3; i++) { g.fly.y = g.land.line + 60; g.step({ up: true }); } assert.equal(g.hearts, 2); });
}
console.log(`${passed} passed`);
