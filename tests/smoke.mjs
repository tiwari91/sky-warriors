// One browser run: real keys for the first jobs, then the pretend player, with frame times. No errors allowed.
import { fast, withPage } from "./browser.mjs";
const res = await withPage(async (page, errors) => {
	const frames = async ms => { await page.evaluate(() => { __sky.frames.length = 0; }); await page.waitForTimeout(ms); return page.evaluate(() => { const f = __sky.frames, d = f.slice(1).map((x, i) => x[0] - f[i][0]).sort((a, b) => a - b), c = f.map(x => x[1]).sort((a, b) => a - b), q = (l, p) => +l[Math.floor(l.length * p)].toFixed(2), r = __sky.sc.renderer.info.render; return { frames: f.length, median: q(d, 0.5), p95: q(d, 0.95), worst: q(d, 0.999), work95: q(c, 0.95), calls: r.calls, triangles: r.triangles }; }); };
	await page.keyboard.press("ArrowDown"); await page.keyboard.press("Space"); await page.waitForSelector(".board"); const phase = p => page.waitForFunction(p => __sky.game.phase === p, p, { timeout: 40000 }), out = {};
	out.board = await page.evaluate(() => __sky.state); await page.evaluate(() => { __sky.card = document.querySelectorAll(".mcard").length - 1; }); await page.keyboard.press("g"); await page.keyboard.press("Space"); await phase("ops"); out.day = await page.evaluate(() => __sky.game.day.id);
	await page.waitForTimeout(400); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(150); await page.keyboard.press("Space"); await phase("fuel"); out.pilot = await page.evaluate(() => __sky.game.pilot.id);
	await page.keyboard.down("ArrowUp"); await page.waitForTimeout(900); await page.keyboard.up("ArrowUp"); out.moved = await page.evaluate(() => 132 - __sky.game.truck.z); out.base = await frames(1500);
	await page.keyboard.press("p"); out.paused = await page.evaluate(() => __sky.state); await page.keyboard.press("p");
	await page.evaluate(async () => { const { makeBot } = await import("./js/sim/bot.js"); __sky.bot = makeBot("careful", 4); __sky.speed = 3; });
	await fast(page, "__sky.game.fly && __sky.game.fly.s > 1700"); await page.evaluate(() => { __sky.speed = 1; }); out.valley = await frames(5000);
	await page.evaluate(() => { __sky.speed = 3; }); await fast(page, "__sky.game.fly.missile"); await page.evaluate(() => { __sky.speed = 1; }); out.mirror = await frames(2500);
	await page.evaluate(() => { __sky.speed = 3; }); await fast(page, "__sky.game.phase === 'end'"); await page.waitForSelector(".report .line"); out.lines = await page.locator(".report .line").count(); out.total = await page.locator(".report .total").innerText();
	await page.waitForTimeout(1200); await page.evaluate(() => { __sky.bot = null; __sky.speed = 1; }); await page.keyboard.press("r"); await page.waitForTimeout(200); out.again = await page.evaluate(() => [ __sky.game.phase, __sky.game.day.id ]); await page.keyboard.press("p"); await page.keyboard.press("t"); await page.waitForSelector(".title"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Space"); await page.waitForSelector(".board"); out.medal = await page.locator(".mcard em").last().innerText(); await page.keyboard.press("g"); await page.keyboard.press("Space"); await page.waitForTimeout(700); out.air = await page.evaluate(() => [ __sky.game.phase, __sky.game.fly.air ]);
	return { ...out, errors };
}, { path: "/?seed=11", limit: 115000 });
console.log(JSON.stringify(res, null, 1));
const ok = !res.errors.length && res.moved > 1 && res.pilot === "tenzin" && res.paused === "pause" && res.lines === 6 && res.again[0] === "alarm" && res.again[1] !== res.day && res.board === "board" && res.medal.startsWith("Best") && res.air[0] === "takeoff" && res.air[1] && [ res.base, res.valley, res.mirror ].every(f => f.median < 18 && f.p95 < 20);
console.log(ok ? "Smoke test passed" : "Smoke test FAILED"); process.exit(ok ? 0 : 1);
