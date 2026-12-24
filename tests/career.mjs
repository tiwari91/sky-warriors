// Lives a career in the browser with real keys; the pretend player flies. Reloads once in the middle: the life must go on from there.
// node tests/career.mjs [snow|desert|coast]
import { withPage } from "./browser.mjs";
const place = process.argv[2] || "snow", res = await withPage(async (page, errors) => {
	const bot = () => page.evaluate(async () => { const { makeBot } = await import("./js/sim/bot.js"); __sky.bot = makeBot("careful", 5); __sky.speed = 9; }), now = () => page.evaluate(() => { const a = __sky, l = a.life; return { state: a.state, mode: l.mode, at: l.c && l.c.at, extra: l.c && l.c.extra, done: l.c && l.c.done }; }), space = () => page.keyboard.press("Space");
	const frames = async ms => { await page.evaluate(() => { __sky.speed = 1; __sky.frames.length = 0; }); await page.waitForTimeout(ms); return page.evaluate(() => { __sky.speed = 9; const f = __sky.frames, d = f.slice(1).map((x, i) => x[0] - f[i][0]).sort((a, b) => a - b), r = __sky.sc.renderer.info.render; return { median: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1), worst: +d.at(-1).toFixed(1), calls: r.calls, triangles: r.triangles }; }); };
	await page.evaluate(() => localStorage.clear()); await space(); await page.waitForFunction(() => __sky.life.mode === "pick", null, { timeout: 20000 }); await page.keyboard.press("ArrowRight"); await page.keyboard.press("n"); await page.keyboard.type("Asha  9 Rao"); await page.waitForTimeout(500); await page.keyboard.press("Enter"); await bot();
	const seen = [], out = {}; let reloaded = false, last = "";
	for (let i = 0; i < 6000; i++) {
		const s = await now(); if (s.at !== last) { seen.push(last = s.at); } if (s.mode === "end") { out.name = await page.evaluate(() => { const c = __sky.life.c; return `${c.first} ${c.last}`; }); break; }
		if (s.at === "wedding" && !reloaded) { reloaded = true; await page.reload(); await page.waitForFunction(() => window.__sky && __sky.frames.length > 3); out.menu = await page.locator(".mrow.on").innerText(); await space(); await page.waitForFunction(() => __sky.life.mode === "talk", null, { timeout: 20000 }); out.back = (await now()).at; await bot(); continue; }
		if (s.state === "play") { if (s.at === "hard" && !out.air) { await page.waitForFunction(() => __sky.game.fly && __sky.game.fly.s > 1700, null, { timeout: 60000 }); out.air = await frames(4000); } await page.waitForTimeout(150); continue; }
		if (s.mode === "choose") { out.scene ||= await frames(1200); if (s.at === "posting") { for (let q = [ "snow", "desert", "coast" ].indexOf(place); q > 0; q--) { await page.keyboard.press("ArrowDown"); } } await page.waitForTimeout(380); await space(); } else if (s.mode === "breath") { await page.evaluate(() => { const l = __sky.life; if (l.b) { l.holding = l.b.y + l.b.v * 0.35 < l.b.mid; } }); await page.waitForTimeout(20); continue; } else { await space(); } await page.waitForTimeout(110);
	}
	out.pics = await page.evaluate(() => Object.values(__sky.life.c.pics).map(p => `${p.t} (${Math.round(p.src.length / 1024)} KB)`)); out.end = await page.evaluate(() => { const c = __sky.life.c; return [ c.rank, c.call, c.place, c.done, c.partner ].join(" "); });
	await page.waitForTimeout(500); await space(); await page.waitForTimeout(400); out.title = await page.evaluate(() => __sky.state); return { seen: seen.join(" "), ...out, errors: errors.slice(0, 5) };
}, { limit: 280000 });
console.log(JSON.stringify(res, null, 1)); const ok = !res.errors.length && res.name === "Asha Rao" && res.back === "wedding" && res.title === "title" && res.air.p95 < 20;
console.log(ok ? "Career test passed" : "Career test FAILED"); process.exit(ok ? 0 : 1);
