// How the pretend players do in each mission: node tools/missions.mjs [runs] [mission] [jet]
import { BOARD, MEDALS, MISSIONS, Mission } from "../js/sim/mission.js";
import { makeSkyBot } from "../js/sim/skybot.js";
const [ runs = 20, only = "", jet = "" ] = process.argv.slice(2);
export function play(id, skill, seed, jet) { const g = new Mission({ id, seed, jet }), bot = makeSkyBot(skill, seed); let n = 0; while (!g.over && n++ < 120 * 320) { g.step(bot(g)); g.events.length = 0; } return g; }
if (process.argv[1].endsWith("missions.mjs")) {
	for (const id of only ? only === "all" ? Object.keys(MISSIONS) : [ only ] : BOARD) { for (const skill of [ "careful", "average", "careless" ]) {
		const all = Array.from({ length: Number(runs) }, (_, i) => play(id, skill, i + 1, jet)), won = all.filter(g => g.over?.home), avg = f => all.reduce((a, g) => a + f(g), 0) / all.length, q = (l, p) => l.sort((a, b) => a - b)[Math.floor(l.length * p)];
		console.log(id.padEnd(7), skill.padEnd(9), `won ${Math.round(won.length / all.length * 100)}%`.padEnd(9), MEDALS.slice(1).map((m, i) => `${m} ${all.filter(g => g.over?.medal === i + 1).length}`).join(" "), `| time ${avg(g => g.t).toFixed(0)} s, hearts ${avg(g => g.hearts).toFixed(1)}, best ${q(all.map(g => g.over?.best || 0), 0.1).toFixed(0)}/${q(all.map(g => g.over?.best || 0), 0.5).toFixed(0)}/${q(all.map(g => g.over?.best || 0), 0.9).toFixed(0)} | first ${Math.max(...all.map(g => g.first || 0)).toFixed(1)} s, longest quiet ${Math.max(...all.map(g => g.quiet)).toFixed(1)} s`);
	} }
}
