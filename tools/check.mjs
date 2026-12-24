// All tests at the same time, each browser test on its own port. node tools/check.mjs [snow|desert|coast] [rules]
// "rules" runs only the tests without a browser: a few seconds, for every small change.
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
const args = process.argv.slice(2), only = args.includes("rules"), place = args.find(a => a !== "rules") || "snow", began = Date.now(), first = Number(process.env.PORT) || 8896;
const rules = readdirSync("tests").filter(f => f.endsWith(".test.mjs")).map(f => [ `tests/${f}` ]), browser = [ [ "tests/career.mjs", place, "", "1" ], [ "tests/career.mjs", place, "", "2" ], [ "tests/career.mjs", place, "", "3" ], [ "tests/smoke.mjs" ], [ "tests/fit.mjs" ], [ "tests/cameralock.mjs" ] ];
const run = (cmd, port) => new Promise(done => { const t = Date.now(), p = spawn(process.execPath, cmd, { env: { ...process.env, PORT: String(port) } }); let text = ""; p.stdout.on("data", d => { text += d; }); p.stderr.on("data", d => { text += d; }); p.on("close", code => { console.log(`${code ? "FAILED" : "ok    "} ${((Date.now() - t) / 1000).toFixed(0).padStart(4)} s  ${cmd.filter(Boolean).join(" ")}`); if (code) { console.log(text.slice(-3000)); } done(code); }); });
const codes = await Promise.all([ ...rules, ...(only ? [] : browser) ].map((c, i) => run(c, first + i))), bad = codes.filter(Boolean).length;
console.log(`${bad ? `${bad} FAILED` : "All tests passed"} in ${((Date.now() - began) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
