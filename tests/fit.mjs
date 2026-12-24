// The first screen, with a saved career, and the mission board must fit on small windows. Nothing may be cut off.
import { withPage } from "./browser.mjs";
const SIZES = [ [ 1280, 720 ], [ 1366, 650 ], [ 1280, 600 ], [ 1920, 1080 ] ], bad = [];
await withPage(async (page, errors) => {
	await page.evaluate(async () => { const { newCareer, SAVE } = await import("./js/sim/career.js"); const c = newCareer({ look: "tara", seed: 3 }); localStorage.setItem(SAVE, JSON.stringify(c)); });
	const out = (sel, w, h) => page.evaluate(([ sel, w, h ]) => [ ...document.querySelectorAll(sel) ].filter(e => !e.closest("[hidden]")).map(e => [ e.className || e.tagName, e.getBoundingClientRect() ]).filter(([ , r ]) => r.width && (r.top < 0 || r.left < 0 || r.bottom > h || r.right > w)).map(([ n, r ]) => `${n} ${Math.round(r.top)}..${Math.round(r.bottom)}`), [ sel, w, h ]);
	for (const [ w, h ] of SIZES) {
		await page.setViewportSize({ width: w, height: h }); await page.reload(); await page.waitForFunction(() => window.__sky && __sky.frames.length > 3); await page.waitForTimeout(300);
		if (await page.locator(".mrow").count() !== 3) { bad.push("no saved career on the first screen"); } if (process.env.PICS) { await page.screenshot({ path: `${process.env.PICS}/title-${w}x${h}.jpg`, type: "jpeg", quality: 85 }); }
		bad.push(...(await out(".title .logo, .title .mrow, .title small", w, h)).map(s => `${w}x${h} title: ${s}`));
		await page.keyboard.press("ArrowUp"); await page.keyboard.press("Space"); await page.waitForSelector(".board"); await page.waitForTimeout(300); if (process.env.PICS) { await page.screenshot({ path: `${process.env.PICS}/board-${w}x${h}.jpg`, type: "jpeg", quality: 85 }); }
		await page.evaluate(() => { const c = document.querySelector(".cards"); while (c.children.length < 13) { c.append(c.firstElementChild.cloneNode(true)); } }); if (process.env.PICS) { await page.screenshot({ path: `${process.env.PICS}/full-${w}x${h}.jpg`, type: "jpeg", quality: 85 }); }      // room for all thirteen missions
		bad.push(...(await out(".board .logo, .board .mcard, .board .about, .board .kit span, .board .foot span", w, h)).map(s => `${w}x${h} board: ${s}`));
		const hit = await page.evaluate(() => { const c = Math.max(...[ ...document.querySelectorAll(".mcard") ].map(e => e.getBoundingClientRect().bottom)); return c > document.querySelector(".about").getBoundingClientRect().top; }); const low = await page.evaluate(() => Math.min(...[ ...document.querySelectorAll(".mcard") ].map(e => e.getBoundingClientRect().height))); if (low < 70) { bad.push(`${w}x${h} board: cards are only ${Math.round(low)} high`); } if (hit) { bad.push(`${w}x${h} board: a card covers the keys`); }
	}
	bad.push(...errors);
}, { limit: 60000 });
console.log(bad.length ? bad.join("\n") : "ok   first screen and board fit on every window size"); process.exit(bad.length ? 1 : 0);
