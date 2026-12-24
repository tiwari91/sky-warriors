// Three pretend players, many missions: who comes home, how long it takes, which grades they get.
import { DT, Game } from "../js/sim/game.js";
import { makeBot } from "../js/sim/bot.js";
const n = Number(process.argv[2] || 60), jet = process.argv[3] || "tejas", avg = l => l.reduce((a, b) => a + b, 0) / l.length;
for (const kind of [ "careful", "average", "careless" ]) {
	const all = [], why = {};
	for (let seed = 1; seed <= n; seed++) {
		const g = new Game({ seed, jet }), bot = makeBot(kind, seed); let t = 0;
		for (; t < 600 && !g.over; t += DT) { g.step(bot(g)); for (const e of g.events) { if (e.type === "crash") { const k = e.why + (e.why === "ground" ? "@" + Math.floor(g.fly.s / 1000) : ""); why[k] = (why[k] || 0) + 1; } } g.events.length = 0; }
		if (!g.over) { console.log("stuck", kind, seed, g.phase, g.fly?.s); continue; } all.push({ ...g.over, g });
	}
	const q = f => avg(all.map(f)), marks = {}; all.forEach(a => { marks[a.total] = (marks[a.total] || 0) + 1; });
	console.log(`${kind.padEnd(9)} home ${(q(a => a.home) * 100).toFixed(0)}%  total ${q(a => a.time).toFixed(0)} s (${Math.min(...all.map(a => a.time)).toFixed(0)}-${Math.max(...all.map(a => a.time)).toFixed(0)})  base ${q(a => a.clock).toFixed(0)} s  flight ${q(a => a.flew).toFixed(0)} s  drones ${q(a => a.killed).toFixed(2)}  crashes ${q(a => a.crashes).toFixed(2)}  missile fooled ${(q(a => a.g.fly.dodged === true) * 100).toFixed(0)}%  fault found ${(q(a => a.g.eng.found) * 100).toFixed(0)}%  dry ${(q(a => a.g.fly.dry) * 100).toFixed(0)}%  left ${q(a => a.left).toFixed(0)} s  score ${q(a => a.score).toFixed(0)}  grades ${JSON.stringify(marks)}`);
	console.log("   crashes:", JSON.stringify(why), " jobs:", [ "ops", "fuel", "engine", "marshal", "tower" ].map(k => k + " " + avg(all.map(a => a.g.took[k] || 0)).toFixed(1)).join("  "), " landing q", q(a => a.g.fly.landed?.q ?? -1).toFixed(2), "gates", q(a => a.g.fly.gates.filter(v => v > 0).length).toFixed(1));
}
