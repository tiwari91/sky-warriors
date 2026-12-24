// Pictures while the pretend player plays: node tools/shots.mjs <folder> <seed> <skill> <moment> [moment...]
// A moment is "phase:seconds", "s:metres", "event:name:delay" or "title".
import { writeFileSync, mkdirSync } from "node:fs";
import { withPage } from "../tests/browser.mjs";
const [ dir, seed, skill, ...moments ] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const errs = await withPage(async (page, errors) => {
	await page.evaluate(async ([ sd, sk ]) => { const { makeBot } = await import("./js/sim/bot.js"); const a = window.__sky; a.hold = true; document.getElementById("loading").remove(); a.log = []; window.__at = {}; a.arm = () => { a.bot = makeBot(sk, sd); a.start(sd); }; }, [ Number(seed), skill ]);
	let begun = false;
	for (const [ n, m ] of moments.entries()) {
		if (m.startsWith("js:")) { await page.evaluate(c => (0, eval)(c), m.slice(3)); continue; }
		if (m === "title") { await page.evaluate(() => { for (let i = 0; i < 30; i++) { window.__sky.frame(1 / 60); } }); } else {
			if (!begun) { begun = true; await page.evaluate(() => window.__sky.arm()); }
			const ok = await page.evaluate(m => { const a = window.__sky, [ k, v, d ] = m.split(":"); a.dark = true; const from = a.log.length; let left = null; for (let i = 0; i < 9000; i++) { const g = a.game; if (k === "event") { if (left === null && a.log.slice(from).includes(v)) { left = Number(d || 0); } if (left !== null && (left -= 1 / 60) <= 0) { return true; } } else if (k === "s") { if (g.fly && g.fly.s >= Number(v)) { return true; } } else if (k === "wait") { left ??= Number(v); if ((left -= 1 / 60) <= 0) { return true; } } else if (g.phase === k && g.t >= Number(v)) { return true; } a.frame(1 / 60); } return false; }, m); if (!ok) { console.log("missed", m); continue; }
		}
		await page.evaluate(() => { window.__sky.dark = false; window.__sky.frame(0.0001); }); writeFileSync(`${dir}/${String(n).padStart(2, "0")}-${m.replaceAll(":", "-")}.jpg`, await page.screenshot({ type: "jpeg", quality: 82 }));
	}
	return errors;
}, { limit: 170000 });
console.log(errs.length ? errs.slice(0, 6).join("\n") : "no errors");
