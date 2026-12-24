// All tests at the same time, each browser test on a free port. A test that needs more than 100 s is stopped and counts as failed. node tools/check.mjs [snow|desert|coast] [rules]
// "rules" runs only the tests without a browser: a few seconds, for every small change.
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
const args = process.argv.slice(2), only = args.includes("rules"), place = args.find(a => a !== "rules") || "snow", began = Date.now();
const rules = readdirSync("tests").filter(f => f.endsWith(".test.mjs")).map(f => [ `tests/${f}` ]), browser = [ [ "tests/career.mjs", place ], [ "tests/smoke.mjs" ], [ "tests/fit.mjs" ], [ "tests/screens.mjs" ], [ "tests/cameralock.mjs" ] ];
const run = cmd => new Promise(done => { const t = Date.now(), p = spawn(process.execPath, cmd), stop = setTimeout(() => { text += "\nstopped after 100 s"; p.kill("SIGTERM"); }, 100000); let text = ""; p.stdout.on("data", d => { text += d; }); p.stderr.on("data", d => { text += d; }); p.on("close", (code, signal) => { clearTimeout(stop); code ??= signal; console.log(`${code ? "FAILED" : "ok    "} ${((Date.now() - t) / 1000).toFixed(0).padStart(4)} s  ${cmd.filter(Boolean).join(" ")}`); if (code) { console.log(text.slice(-3000)); } done(code); }); });
const codes = await Promise.all([ ...rules, ...(only ? [] : browser) ].map(run)), bad = codes.filter(Boolean).length;
console.log(`${bad ? `${bad} FAILED` : "All tests passed"} in ${((Date.now() - began) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
