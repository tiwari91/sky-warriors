// Pretend players live the whole career: rank, length, bars, repeats. node tools/lives.mjs [lives per kind]
import { RANKS } from "../js/sim/career.js";
import { LIVES, live } from "../js/sim/lifebot.js";
const n = Number(process.argv[2] || 12), more = process.argv[3] === "calls";
for (const k in LIVES) {
	let min = [], calls = {}, tries = {}, ranks = {}, late = 0, refused = 0, doctor = 0, b = [ 0, 0, 0, 0 ], raw = [];
	for (let s = 1; s <= n; s++) { const { c, time } = live(k, s, (q, o) => { doctor += q.id === "doctor"; refused += q.id === "refused"; if (q.id === "first") { const r = o.r; raw.push(`${c0(r)}`); } }); min.push(time / 60); calls[c.call] = (calls[c.call] || 0) + 1; ranks[RANKS[c.rank].name] = (ranks[RANKS[c.rank].name] || 0) + 1; for (const t in c.tries) { tries[t] = (tries[t] || 0) + c.tries[t] / n; } late += c.flags.waited || 0; [ c.skill, c.health, c.trust, c.family ].forEach((v, i) => { b[i] += v / n; }); }
	console.log(`${k.padEnd(10)} ${(min.reduce((a, v) => a + v) / n).toFixed(1)} min (${Math.min(...min).toFixed(1)}-${Math.max(...min).toFixed(1)})  ${JSON.stringify(ranks)}  waited ${late}  refused ${refused}  doctor ${doctor}  skill/health/trust/family ${b.map(v => v.toFixed(0)).join("/")}  ${JSON.stringify(calls)}\n   tries ${Object.entries(tries).map(([ a, v ]) => `${a} ${v.toFixed(1)}`).join(", ")}`); if (more) { console.log("   " + raw.join(" | ")); }
}
function c0(r) { return `k${r.killed} d${+!!r.dodged} q${r.q} c${r.crashes} w${r.wasted} low${r.low.toFixed(0)} fast${r.quick.toFixed(0)} str${r.strain.toFixed(0)}`; }
