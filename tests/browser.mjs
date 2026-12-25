// Starts one short headless Chrome for the smoke test and for pictures, on a free port. Chrome sometimes does not close: do not wait for it forever.
import { createRequire } from "node:module";
import { serve } from "../tools/serve.mjs";

export async function withPage(fn, { path = "/", port = 0, width = 1280, height = 720, limit = 60000 } = {}) {
	const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)("playwright");
	const server = await serve(port), free = server.address().port, browser = await chromium.launch({ channel: "chrome", args: [ "--use-angle=metal", "--mute-audio" ] }), timer = setTimeout(() => browser.close(), limit), errors = [];
	try {
		const page = await browser.newPage({ viewport: { width, height } });
		page.on("console", m => { if (m.type() === "error" || m.type() === "warning") { errors.push(m.text()); } }); page.on("pageerror", e => errors.push(String(e.stack || e)));
		await page.goto(`http://127.0.0.1:${free}${path}`); await page.waitForFunction(() => window.__sky && window.__sky.frames.length > 3, null, { timeout: 25000 }).catch(() => errors.push("The game did not start."));
		return await fn(page, errors);
	} finally { clearTimeout(timer); await Promise.race([ browser.close().catch(() => {}), new Promise(done => { setTimeout(done, 4000); }) ]); server.close(); server.closeAllConnections(); }
}

// Fast forward: the game runs as fast as the processor can, with every rule and every update, but it draws only a few of the pictures.
// until: a test as text, for example "__sky.game.phase === 'end'"; it stops at once when that is true. limit 0: do not wait for it. Without a test, call slow().
export async function fast(page, until = "", limit = 60000) {
	await page.evaluate(async until => {
		const { jobBot } = await import("./js/sim/jobs.js");
		const app = window.__sky, stop = until ? new Function(`return ${until}`) : () => false, me = app.turbo = {}; app.hold = true; me.over = false; let n = 0;
		const go = () => { if (app.turbo !== me) { return; } requestAnimationFrame(go); const end = performance.now() + 13; app.dark = n++ % 3 > 0; do { const l = app.life; if (l && l.mode === "breath" && l.b) { l.holding = l.b.y + l.b.v * 0.35 < l.b.mid; } if (l && l.mode === "job" && l.j) { l.held = (l.j.auto ||= jobBot("careful", 5))(l.j) || {}; } app.frame(1 / 30); app.dark = true; if (stop()) { me.over = true; app.turbo = null; app.dark = app.hold = false; return; } } while (performance.now() < end); };
		requestAnimationFrame(go); window.__turbo = me;
	}, until);
	if (until && limit) { await page.waitForFunction(() => window.__turbo.over, null, { timeout: limit }); }
}
export const slow = page => page.evaluate(() => { const a = window.__sky; a.turbo = null; a.hold = a.dark = false; });
