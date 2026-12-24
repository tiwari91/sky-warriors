// The owner likes how the jet flies. A fixed list of keys must give the same path as version 0.1.
// Record again only when the owner asks for a different feel: node tests/flightlock.mjs record
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DT, Game } from "../js/sim/game.js";
import { PILOTS } from "../js/sim/story.js";
import { L, at } from "../js/sim/world.js";

// [ seconds, keys ]
export const KEYS = [ [ 1, "" ], [ 1.2, "right" ], [ 0.8, "" ], [ 1.4, "left" ], [ 0.6, "left up" ], [ 1, "" ], [ 1.2, "fast" ], [ 0.7, "fast down" ], [ 0.5, "fast right" ], [ 1, "slow" ], [ 0.6, "slow left" ], [ 1, "up" ], [ 1, "" ] ];
export const START = [ { name: "gorge", s: 1500 }, { name: "gorge, tired, wind, full tank", s: 1700, pilot: 2, tired: 0.75, fuel: 1, day: "wind" }, { name: "return", s: L - 4300, pilot: 1, fuel: 0.5 }, { name: "loose panel", s: L - 4300, fault: "panel" }, { name: "landing", s: L - 1900, keys: [ [ 5, "" ], [ 0.4, "left" ], [ 6, "" ], [ 0.4, "right" ], [ 6, "slow" ], [ 12, "up" ] ] }, { name: "take-off", keys: [ [ 5.5, "fast" ], [ 1.5, "fast up" ], [ 3, "fast" ], [ 1, "right" ], [ 2, "" ] ] } ];
export function make({ s, pilot = 0, tired = 0, fuel = 0.75, day = "quick", fault = null }, G = Game) {
	const g = new G({ seed: 1 }); g.day = { id: day, need: "sharp" }; g.pilot = PILOTS[pilot]; g.tired = tired; g.fuel = fuel; g.eng.found = !fault; g.fault = { ...g.fault, id: fault || "oil", lamp: "X" }; g.queue = null; g.enter("takeoff");
	const f = g.fly; f.dronesDone = f.missileDone = true; if (s !== undefined) { const p = at(s); Object.assign(f, { x: p.x, z: p.z, y: p.floor + 85, h: p.h, v: 135, s, air: true, flew: 10 }); } return g;
}
export function path(o) {
	const g = make(o), out = []; let n = 0;
	for (const [ secs, keys ] of o.keys || KEYS) { const input = Object.fromEntries(keys.split(" ").filter(Boolean).map(k => [ k, true ])); for (let i = 0; i < Math.round(secs / DT); i++) { g.step(input); if (n++ % 30 === 0) { const f = g.fly; out.push([ f.x, f.y, f.z, f.h * 100, f.bank * 100, f.pitch * 100, f.v ].map(v => +v.toFixed(3))); } } }
	return out;
}
const file = new URL("./flight-0.1.json", import.meta.url);
export const saved = () => JSON.parse(readFileSync(file, "utf8"));
// Largest difference in metres, metres per second or hundredths of a radian.
export function compare() { const old = saved().sim; return START.map(o => { const a = old[o.name], b = path(o); let d = a.length === b.length ? 0 : 1e9; a.forEach((p, i) => p.forEach((v, k) => { d = Math.max(d, Math.abs(v - (b[i]?.[k] ?? 1e9))); })); return { name: o.name, points: a.length, d }; }); }
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === "record") { let old = {}; try { old = saved(); } catch { /* first time */ } writeFileSync(file, JSON.stringify({ ...old, sim: Object.fromEntries(START.map(o => [ o.name, path(o) ])) })); console.log("recorded"); }
