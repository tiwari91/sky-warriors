// Every mission of the board, flown from the start to the medal. The words on the screen are read many times on the way: nothing may say "undefined" or "NaN", and a key is always drawn as a key, never as "[W]".
import { fast, slow, withPage } from "./browser.mjs";
const bad = []; await withPage(async (page, errors) => {
	const ids = process.argv[2] ? [ process.argv[2] ] : await page.evaluate(async () => (await import("./js/skyui.js")).CARDS.map(c => c.id));
	await page.evaluate(async () => {
		const { makeSkyBot } = await import("./js/sim/skybot.js"), { makeBot } = await import("./js/sim/bot.js"), ui = document.getElementById("ui"), old = __sky.frame; window.__read = { n: 0, aim: 0, odd: new Set() }; let k = 0, on = false;
		// Read again whenever something new comes: a target, a hit, a rocket. And every tenth picture.
		__sky.frame = dt => { old(dt); const g = __sky.game, now = !!(g.on || g.target); if (__sky.state === "play" && (++k % 10 === 0 || now !== on)) { const t = ui.innerText, m = t.match(/.*(undefined|NaN|\[object|\[(W|A|S|D|E|F|SPACE|[\u2190-\u2193])\]).*/); __read.n++; if (now && ui.querySelector(".aim")) { __read.aim++; } if (m) { __read.odd.add(m[0]); } } on = now; };
		window.__go = (id, kind) => { __read.n = __read.aim = 0; __read.odd.clear(); __sky.fly(id, 5); __sky.speed = 3; __sky.bot = id === "valley" ? makeBot(kind, 5) : makeSkyBot(kind, 5); };
	});
	for (const id of ids) {
		await page.evaluate(id => __go(id, id.length % 2 || id === "call" ? "average" : "careless"), id); await fast(page, "__sky.game.over", 30000); const r = await page.evaluate(() => ({ n: __read.n, aim: __read.aim, odd: [ ...__read.odd ], text: document.getElementById("ui").innerText })); if (/undefined|NaN|\[object|\[(W|A|S|D|E|F|SPACE|[\u2190-\u2193])\]/.test(r.text)) { r.odd.push("result card"); }
		console.log(`${r.odd.length ? "BAD " : "ok  "} ${id}: read ${r.n} times, ${r.aim} with a target in the circle`); if (r.odd.length) { bad.push(`${id}: ${r.odd.join(" | ")}`); } if (r.n < 20) { bad.push(`${id}: read only ${r.n} times`); }
	}
	// A lost mission without a medal: the whole result card must stand on the screen.
	await page.evaluate(() => { __go("swarm", "careless"); __sky.bot = null; }); await fast(page, "__sky.game.over", 30000); await slow(page); await page.waitForSelector(".report .line"); await page.waitForTimeout(900);
	const card = await page.evaluate(() => { const r = document.querySelector(".report").getBoundingClientRect(); return { won: __sky.game.over.home, wide: Math.round(r.width), inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; });
	console.log(`${!card.won && card.wide > 400 && card.inside ? "ok  " : "BAD "} card of a lost mission: ${JSON.stringify(card)}`); if (card.won || card.wide < 400 || !card.inside) { bad.push(`card of a lost mission: ${JSON.stringify(card)}`); }
	bad.push(...errors);
}, { limit: 90000 });
console.log(bad.length ? bad.join("\n") : "ok   clean words in every mission"); process.exit(bad.length ? 1 : 0);
