// Rules, fairness and repeatability. Runs in Node with no browser: npm test
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DT, Game } from "../js/sim/game.js";
import { SKILLS, makeBot } from "../js/sim/bot.js";
import { AT, COURSE, L, at, beside, ground, wrap } from "../js/sim/world.js";
import { GATES, ROCKETS, SPEED } from "../js/sim/flight.js";
import { ROAD, SIGNALS, TRUCK, clearNow } from "../js/sim/base.js";
import { FAULTS, PILOTS, SAY } from "../js/sim/story.js";
import { compare } from "./flightlock.mjs";

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log("ok   " + name); } catch (e) { console.log("FAIL " + name + "\n     " + e.message); process.exitCode = 1; } };
const run = (g, secs, input = {}) => { for (let i = 0; i < secs / DT; i++) { g.step(input); } return g; };
const until = (g, f, input = () => ({}), secs = 60) => { for (let i = 0; i < secs / DT && !f(g); i++) { g.step(input(g)); } assert.ok(f(g), `never got there (phase ${g.phase})`); return g; };
const seen = (g, t) => g.events.some(e => e.type === t);
const play = (kind, seed, each = () => {}) => { const g = new Game({ seed }), b = makeBot(kind, seed); for (let t = 0; t < 600 && !g.over; t += DT) { g.step(b(g)); each(g); } return g; };
// A jet in the middle of the valley, ready to test. fuel, pilot and fault can be chosen.
function air({ seed = 1, s = 1700, fuel = 0.75, pilot = 0, tired = 0, fault = null, day = "quick" } = {}) {
	const g = new Game({ seed }); g.day = { id: day, need: "sharp" }; g.pilot = PILOTS[pilot]; g.tired = tired; g.fuel = fuel; g.eng.found = !fault; if (fault) { g.fault = FAULTS.find(f => f.id === fault); } g.enter("takeoff");
	const f = g.fly, p = at(s); Object.assign(f, { x: p.x, z: p.z, y: p.floor + 85, h: p.h, v: 135, s, air: true, flew: 10 }); g.events.length = 0; return g;
}

test("the same seed and the same keys give the same mission", () => { const a = play("average", 5), b = play("average", 5); assert.deepEqual(a.over, b.over); });
test("the simulation never uses the machine's own random numbers or the clock", () => { for (const f of readdirSync(new URL("../js/sim/", import.meta.url), { recursive: true }).filter(f => f.endsWith(".js"))) { assert.ok(!/Math\.random|Date\.now|performance/.test(readFileSync(new URL("../js/sim/" + f, import.meta.url), "utf8")), f); } });
test("the valley is a closed loop with no sharp corners", () => { const n = COURSE.length; for (let i = 0; i < n; i++) { const a = COURSE[i], b = COURSE[(i + 5) % n], turn = Math.abs(wrap(Math.atan2(b.dx, -b.dz) - Math.atan2(a.dx, -a.dz))); assert.ok(turn < 100 / 300, `radius under 300 m at ${Math.round(a.s)}`); } });
test("the middle of the valley is free: no hill above 45 m over the floor", () => { for (let s = 0; s < L; s += 40) { for (const l of [ -60, 0, 60 ]) { const b = beside(s, l); assert.ok(ground(b.x, b.z) < b.p.floor + 45, `s ${s}`); } } });
test("runway is flat and the gates hang above the ground", () => { for (let z = -950; z <= 250; z += 25) { assert.ok(Math.abs(ground(0, z)) < 1.4, `z ${z}`); } for (const g of GATES) { const p = at(g.s); assert.ok(g.y - ground(p.x, p.z) > 12, `gate ${g.s}`); } });

test("right key turns right with the right wing down, left key the other way", () => { for (const [ k, sign ] of [ [ "right", 1 ], [ "left", -1 ] ]) { const g = air(), h = g.fly.h, x = g.fly.x; run(g, 0.8, { [k]: true }); assert.ok(Math.sign(wrap(g.fly.h - h)) === sign && Math.sign(g.fly.bank) === sign && g.fly.bank * sign > 0.5, k); assert.ok(Number.isFinite(x)); } });
test("up climbs, down dives, and letting go levels the jet", () => { const g = air(), y = g.fly.y; run(g, 1, { up: true }); assert.ok(g.fly.y > y + 15); run(g, 0.7, { right: true }); run(g, 2.5); assert.ok(Math.abs(g.fly.bank) < 0.45, `bank ${g.fly.bank}`); const d = air(), z = d.fly.y; run(d, 1, { down: true }); assert.ok(d.fly.y < z - 12); });
test("hands off for 12 seconds: the jet stays in the valley and does not crash", () => { for (let s = 1000; s < 9000; s += 500) { const g = air({ s }); run(g, 12); assert.equal(g.fly.crashes, 0, `from ${s}`); } });
test("holding dive over the river does not hit the ground on flat land", () => { const g = air({ s: 1200 }); run(g, 4, { down: true }); assert.equal(g.fly.crashes, 0); assert.ok(g.fly.alt < 40); });
test("low flying gives more points than high flying", () => { const a = air({ s: 1200 }), b = air({ s: 1200 }); b.fly.y += 120; run(a, 4, { down: true }); run(b, 4, { up: true }); assert.ok(a.fly.score > b.fly.score * 3 + 50); });
test("W is faster, S is slower", () => { assert.ok(run(air(), 3, { fast: true }).fly.v > SPEED.cruise + 25); assert.ok(run(air(), 3, { slow: true }).fly.v < SPEED.cruise - 25); });

test("more fuel flies longer but turns slower", () => { const a = air({ fuel: 0.4 }), b = air({ fuel: 1 }), ha = a.fly.h; run(a, 1.2, { right: true }); run(b, 1.2, { right: true }); assert.ok(wrap(a.fly.h - ha) > wrap(b.fly.h - ha) * 1.1); assert.ok(b.fly.seconds > a.fly.seconds * 2); });
test("an empty tank slows the jet but never ends the flight", () => { const g = air({ fuel: 0.4 }); g.fly.seconds = 0.5; run(g, 8, { fast: true }); assert.ok(g.fly.dry && g.fly.crashes === 0 && g.fly.v > 70 && g.fly.v < 110); });
test("each missed fault shows a lamp, costs something small and never crashes by itself", () => { const v = {}; for (const f of FAULTS) { const g = air({ fault: f.id }); run(g, 12); v[f.id] = g.fly.v; assert.equal(g.fly.crashes, 0, f.id); if (f.id !== "tyre") { assert.equal(g.fly.lamp, f.lamp); } assert.ok(g.fly.v > 95, `${f.id} ${g.fly.v}`); } assert.ok(v.panel < SPEED.cruise - 5); });
test("a fast-turns pilot turns faster, a sharp shot locks faster, a tired one turns slower", () => { const h = o => { const g = air(o), a = g.fly.h; run(g, 1.2, { right: true }); return wrap(g.fly.h - a); }; assert.ok(h({ pilot: 2 }) > h({ pilot: 0 }) * 1.12); assert.ok(h({ pilot: 0, tired: 0.75 }) < h({ pilot: 0 })); assert.ok(air({ pilot: 1 }).fly.lockTime < air({ pilot: 0 }).fly.lockTime * 0.6); });

test("a locked rocket hits, a rocket without lock does not", () => { const g = air({ s: AT.drones + 10, pilot: 1 }), b = makeBot("careful", 3); until(g, x => x.fly.locked, x => ({ ...b(x), fire: false }), 25); g.step({}); g.step({ fire: true }); until(g, x => x.fly.killed === 1, x => ({ ...b(x), fire: false }), 5); const n = air(); n.step({ fire: true }); run(n, 3); assert.equal(n.fly.killed, 0); assert.equal(n.fly.wasted, 1); });
const chased = () => { const g = air({ s: AT.missile + 100, day: "quick" }); g.fly.dronesDone = true; return until(g, x => x.fly.missile && x.fly.missile.d < 420, () => ({}), 12); };
test("missile: turn hard and flares saves you", () => { const g = chased(); run(g, 0.7, { left: true }); g.step({ left: true, flare: true }); run(g, 0.5, { left: true }); assert.equal(g.fly.dodged, true); });
test("missile: flares without a turn bring it back one more time, doing nothing gets you hit", () => { const g = chased(); g.step({ flare: true }); run(g, 1.2); assert.ok(seen(g, "back") && g.fly.missile && g.fly.crashes === 0); const n = chased(); run(n, 6); assert.equal(n.fly.dodged, false); assert.equal(n.fly.crashes, 1); });
test("a crash puts you back in the air in 2 s, three times, then the flight ends", () => { const g = air(); for (let i = 1; i <= 3; i++) { g.fly.y = -50; run(g, 0.1); assert.equal(g.fly.crashes, i); run(g, 2.1); assert.equal(g.fly.dead, 0); assert.ok(g.fly.alt > 20); } g.fly.y = -50; run(g, 4); assert.ok(g.over && !g.over.home); });
test("hands off on the last part still lands the jet", () => { const g = air({ s: L - 2300 }); g.fly.dronesDone = g.fly.missileDone = true; run(g, 60); assert.ok(g.over && g.over.home, "did not land"); assert.equal(g.fly.crashes, 0); });

const to = (phase, seed = 1) => { const b = makeBot("careful", seed), g = new Game({ seed }); return until(g, x => x.phase === phase, b, 90); };
test("the tanker cannot leave with too little fuel, and too much spills", () => { const g = to("fuel"); g.truck.mode = "fill"; run(g, 0.5, { fire: true }); run(g, 2); assert.equal(g.phase, "fuel"); assert.ok(g.truck.fill < TRUCK.need); run(g, 9, { fire: true }); assert.ok(g.truck.spill > 0 && g.fuel === 1); });
test("the baggage train stops the tanker", () => { const g = to("fuel"); g.tug.stop = 99; g.tug.d = ROAD(95) + 140; run(g, 6, { up: true }); assert.ok(g.truck.bumps >= 1 && g.phase === "fuel"); });
test("no animals on the airfield", () => { for (const f of [ "../js/sim/base.js", "../js/sim/story.js", "../js/art/base.js", "../js/view/view.js", "../js/ui.js" ]) { assert.ok(!/\b(yaks?|cows?|dogs?|goats?)\b/i.test(readFileSync(new URL(f, import.meta.url), "utf8")), f); } });
test("fixing the right thing finds the fault, the wrong thing only costs time", () => { const g = to("engine"); const wrong = g.fault.at === 0 ? 1 : 0; g.eng.at = g.eng.x = wrong; g.step({}); g.step({ fire: true }); assert.equal(g.eng.wrong, 1); assert.ok(!g.eng.found); run(g, 2); g.eng.at = g.eng.x = g.fault.at; g.step({ fire: true }); assert.ok(g.eng.found); });
test("signals: right key on time is perfect, wrong key is a miss", () => { const g = to("marshal"); until(g, x => x.sig.t >= SIGNALS.hit); g.step({ [g.sig.list[0]]: true }); g.step({}); until(g, x => x.sig.t >= SIGNALS.hit); g.step({ [[ "up", "down" ].find(k => k !== g.sig.list[1])]: true }); assert.deepEqual(g.sig.marks, [ 2, 0 ]); });
test("the tower says no before the checks are done", () => { const g = to("tower"); run(g, 0.3); g.step({ fire: true }); assert.equal(g.phase, "tower"); assert.ok(!g.tow.go && g.tow.early === 1); });
test("the base goes on by itself when nobody presses a key", () => { const g = new Game({ seed: 4 }); until(g, x => x.phase === "takeoff", () => ({}), 130); assert.ok(g.fuel >= TRUCK.need); });
test("the next mission is a different day, and faults, tired pilots and signals change", () => { const f = new Set(), t = new Set(), s = new Set(); for (let seed = 1; seed < 40; seed++) { const g = new Game({ seed, avoid: "wind" }); assert.notEqual(g.day.id, "wind"); f.add(g.fault.id); t.add(g.energy.indexOf(0.25)); s.add(g.sig.list.join()); } assert.equal(f.size, 5); assert.equal(t.size, 3); assert.ok(s.size >= 5); });
test("report card: six people, each with a grade and one line", () => { const r = play("average", 2).over; assert.equal(r.rows.length, 6); for (const q of r.rows) { assert.match(q.mark, /^[SABCD]$/); assert.ok(q.text.length > 8 && !/undefined|NaN/.test(q.text), q.text); } });
test("lines are short enough to read", () => { for (const l of Object.values(SAY).flat()) { assert.ok(l[1].length <= 72, l[1]); } });
test("all three pretend players finish, better ones do better, 2 to 5 minutes", () => { const res = Object.keys(SKILLS).map(k => { let home = 0, crashes = 0; for (let s = 1; s <= 12; s++) { const g = play(k, s); assert.ok(g.over, `${k} ${s} stuck`); assert.ok(g.total < 330 && g.total > 100, `${k} ${s} ${g.total}`); home += g.over.home; crashes += g.over.crashes; } return { home, crashes }; }); assert.equal(res[0].home, 12); assert.ok(res[1].home >= 11 && res[2].home >= 6 && res[2].crashes > res[1].crashes); });
test("the jet flies exactly as in version 0.1 for a fixed list of keys", () => { for (const r of compare()) { assert.ok(r.points > 40 && r.d < 0.01, `${r.name}: ${r.d}`); } });

const tower = kind => { let seed = 1; while (new Game({ seed }).tow.kind !== kind) { seed++; } const g = new Game({ seed }); g.pilot = PILOTS[0]; g.tired = 0; g.fuel = 0.75; g.queue = null; g.enter("tower"); until(g, x => x.tow.green); return g; };
test("tower: launching in a red moment has a price, waiting for green has none", () => {
	for (const kind of [ "wind", "cloud" ]) { const g = tower(kind); g.step({}); g.step({ fire: true }); assert.equal(g.tow.bad, kind); until(g, x => x.phase === "takeoff"); assert.ok(kind === "wind" ? g.fly.rough : g.fly.white > 0); const h = tower(kind); until(h, x => clearNow(x.tow, x.t)); h.step({}); h.step({ fire: true }); assert.ok(h.tow.go && !h.tow.bad); until(h, x => x.phase === "takeoff"); assert.ok(!h.fly.rough && h.fly.white === 0); }
	const p = tower("plane"); until(p, x => !clearNow(x.tow, x.t)); const c = p.clock; p.step({}); p.step({ fire: true }); assert.ok(!p.tow.go && p.tow.refused === 1 && p.clock > c + 1.9);
});
test("tower: the decision takes 9 seconds at most, also when nobody presses a key", () => { for (let seed = 1; seed < 30; seed++) { const w = new Game({ seed }).tow; assert.ok(w.auto < 9.6, `${w.kind} ${w.auto}`); } });
test("three drones, three kinds: one steady, one zigzags, one hides behind rocks", () => {
	const seenBy = { steady: 0, weaver: 0, diver: 0 }, span = {}; for (let seed = 1; seed <= 8; seed++) { const g = play("careless", seed, x => { const d = x.fly?.drone; if (d) { if (!d.seen) { seenBy[d.kind]++; } (span[d.kind] ??= []).push(Math.abs(d.lat)); } }); assert.deepEqual([ ...g.fly.order ].sort(), [ "diver", "steady", "weaver" ]); assert.equal(g.fly.order[0], "steady"); }
	assert.ok(seenBy.diver > 200 && seenBy.diver > seenBy.steady * 3, JSON.stringify(seenBy)); assert.ok(Math.max(...span.diver) > 90 && Math.max(...span.steady) < 60);
});
test("a lock can be lost: hold it too long, or lose sight, and it is gone", () => { const g = air({ s: AT.drones + 10, pilot: 1 }); g.fly.order = [ "weaver", "steady", "diver" ]; const b = makeBot("careful", 3); until(g, x => x.fly.locked, x => ({ ...b(x), fire: false }), 25); until(g, x => x.fly.slips > 0, x => ({ ...b(x), fire: false }), 6); assert.ok(g.fly.slips > 0 && !g.fly.locked); });
test("the height is a number at every step, also when the jet leaves the runway", () => { const g = new Game({ seed: 3 }); g.pilot = PILOTS[0]; g.tired = 0; g.fuel = 0.7; g.eng.found = true; g.enter("takeoff"); for (let i = 0; i < 30 / DT && !g.over; i++) { g.step({ fast: true, up: i * DT > 4 && i * DT < 7 }); g.events.length = 0; assert.ok(Number.isFinite(g.fly.alt), `step ${i}`); } assert.ok(g.fly.air); });
test("rockets run out", () => { const g = air({ s: 1600 }); for (let i = 0; i < 12; i++) { g.step({ fire: true }); run(g, 1.3); } assert.equal(g.fly.rockets, 0); assert.equal(g.fly.wasted, ROCKETS); });
const big = o => { const g = new Game({ seed: 1, jet: "su30" }); g.day = { id: "quick", need: "sharp" }; g.pilot = PILOTS[0]; g.tired = 0; g.fuel = 0.75; g.eng.found = true; g.enter("takeoff"); if (o) { const f = g.fly, p = at(o.s); Object.assign(f, { x: p.x, z: p.z, y: p.floor + 85, h: p.h, v: 140, s: o.s, air: true, flew: 10 }); } g.events.length = 0; return g; };
const small = () => { const g = air(); return g; };
test("Su-30MKI: faster, longer take-off, wider normal turn, more fuel and rockets", () => {
	const roll = g => { const z = g.fly.z; until(g, x => x.fly.air, () => ({ fast: true, up: true }), 20); return z - g.fly.z; }, c = new Game({ seed: 1 }); c.pilot = PILOTS[0]; c.tired = 0; c.fuel = 0.75; c.eng.found = true; c.enter("takeoff"); const a = roll(c), b = roll(big()); assert.ok(b > a * 1.5, `${a} ${b}`);
	const turn = g => { const h = g.fly.h; run(g, 1.2, { right: true }); return wrap(g.fly.h - h); }; assert.ok(turn(big({ s: 1700 })) < turn(small()) * 0.92); const f = run(big({ s: 1700 }), 5, { fast: true }).fly; assert.ok(f.v > 215); assert.equal(big().fly.rockets, 10); assert.ok(big().fly.seconds > 210);
});
test("Su-30MKI: the nozzle turn is very sharp, costs speed and needs a rest", () => { const a = big({ s: 1700 }), b = big({ s: 1700 }), h = a.fly.h; run(a, 0.8, { right: true, nozzle: true }); run(b, 0.8, { right: true }); assert.ok(wrap(a.fly.h - h) > wrap(b.fly.h - h) * 2.5 && a.fly.v < b.fly.v - 30); a.step({}); run(a, 1, { right: true, nozzle: true }); assert.equal(a.fly.vectors, 1); const c = small(); run(c, 0.5, { right: true, nozzle: true }); assert.equal(c.fly.vectors, 0); });
test("Su-30MKI: six places to check, each fault can be found, the back seat talks", () => { const at6 = new Set(), who = new Set(); for (let seed = 1; seed <= 14; seed++) { const g = new Game({ seed, jet: "su30" }), b = makeBot("careful", seed); for (let t = 0; t < 600 && !g.over; t += DT) { g.step(b(g)); for (const e of g.events) { if (e.type === "say") { who.add(e.who); } } g.events.length = 0; } assert.ok(g.over?.home && g.eng.found, `seed ${seed}`); at6.add(g.fault.at); } assert.ok(who.has("wso") && at6.size >= 4); });
console.log(`${passed} passed`);
