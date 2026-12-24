// Pretend players live the whole career. node tools/lives.mjs [lives per kind] [more]
import { RANKS, ending } from "../js/sim/career.js";
import { LIVES, live } from "../js/sim/lifebot.js";
const n = Number(process.argv[2] || 12), more = process.argv[3], count = l => Object.entries(l.reduce((a, q) => { a[q] = (a[q] || 0) + 1; return a; }, {})).map(([ q, v ]) => `${q} ${v}`).join(", ");
for (const k in LIVES) {
	const min = [], call = [], rank = [], end = [], ev = [], b = [ 0, 0, 0, 0 ], tries = {}, late = []; let waited = 0;
	for (let s = 1; s <= n; s++) { const { c, time } = live(k, s, (q, o, c) => { if ([ "doctor", "refused" ].includes(q.id)) { ev.push(q.id); } if (q.kind === "rank" && q.late || q.kind === "board") { late.push(`${q.id} ${[ c.skill, c.trust, c.health ].map(Math.round).join("/")}`); } if ([ "guide", "search" ].includes(q.id)) { ev.push(q.id + (o.r.held >= o.r.hold && o.r.hold || o.r.sight ? " ok" : " failed")); } }); min.push(time / 60); call.push(c.call); rank.push(RANKS[c.rank].name); end.push(ending(c).id); ev.push(`Tenzin ${c.flags.tenzin}`, c.flags.married ? "married" : "single"); waited += c.flags.waited || 0; for (const t in c.tries) { tries[t] = (tries[t] || 0) + c.tries[t] / n; } [ c.skill, c.health, c.trust, c.family ].forEach((v, i) => { b[i] += v / n; }); }
	console.log(`${k.padEnd(10)} ${(min.reduce((a, v) => a + v) / n).toFixed(1)} min (${Math.min(...min).toFixed(1)}-${Math.max(...min).toFixed(1)}) | ${count(rank)} | ${count(end)} | waited ${waited} | skill/health/trust/family ${b.map(v => v.toFixed(0)).join("/")} | ${count(call)}\n   ${count(ev)}`); if (more) { console.log(`   ${late.join(" | ")}\n   tries ${Object.entries(tries).map(([ a, v ]) => `${a} ${v.toFixed(1)}`).join(", ")}`); }
}
