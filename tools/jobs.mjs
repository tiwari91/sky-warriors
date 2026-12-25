// Pretend players do the ground jobs. node tools/jobs.mjs [times] [job]
import { JOBS, Job, jobBot } from "../js/sim/jobs.js";
const n = Number(process.argv[2] || 60), ids = process.argv[3] ? [ process.argv[3] ] : Object.keys(JOBS);
for (const id of ids) { for (const kind of [ "careful", "average", "careless" ]) { const g = [ 0, 0, 0, 0 ]; let time = 0; for (let s = 1; s <= n; s++) { const j = new Job({ id, seed: s }), b = jobBot(kind, s); while (!j.over && j.t < 200) { j.step(b(j)); } if (!j.over) { console.log(`stuck: ${id} ${kind} ${s}`); continue; } g[j.over.grade]++; time += j.t / n; } console.log(`${id.padEnd(9)} ${kind.padEnd(9)} perfect ${Math.round(g[3] / n * 100)}%, neat ${Math.round(g[2] / n * 100)}%, done ${Math.round(g[1] / n * 100)}%, ${time.toFixed(0)} s`); } }
