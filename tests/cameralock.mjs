// The same idea for the camera: where it stands and looks during fixed keys. "record" writes it down.
import { writeFileSync } from "node:fs";
import { withPage } from "./browser.mjs";
import { KEYS, saved } from "./flightlock.mjs";
export const cameraPath = page => page.evaluate(async KEYS => {
	const { DT } = await import("./js/sim/game.js"), a = window.__sky, { L, at } = await import("./js/sim/world.js"), { PILOTS } = await import("./js/sim/story.js"), out = [];
	a.hold = true; a.dark = true;
	for (const s of [ 1500, L - 4300 ]) {
		a.start(1); const g = a.game; a.state = "play"; g.day = { id: "quick", need: "sharp" }; g.pilot = PILOTS[0]; g.tired = 0; g.fuel = 0.75; g.eng.found = true; g.queue = null; g.enter("takeoff"); const f = g.fly, p = at(s); f.dronesDone = f.missileDone = true; Object.assign(f, { x: p.x, z: p.z, y: p.floor + 85, h: p.h, v: 135, s, air: true, flew: 10 });
		let left = 0, now = {}, list = KEYS.map(k => [ ...k ]), n = 0; a.bot = () => { if (left <= 0) { const k = list.shift() || [ 1, "" ]; left = Math.round(k[0] / DT); now = Object.fromEntries(k[1].split(" ").filter(Boolean).map(q => [ q, true ])); } left--; return now; };
		for (let i = 0; i < 12 * 60; i++) { a.frame(1 / 60); if (n++ % 15 === 0) { const c = a.view.cam; out.push([ ...c.pos.toArray(), ...c.look.toArray(), c.fov, c.roll * 100 ].map(v => +v.toFixed(2))); } }
	}
	a.bot = null; a.dark = false; a.hold = false; return out;
}, KEYS);
export const cameraDiff = now => { const old = saved().camera; let d = old.length === now.length ? 0 : 1e9; old.forEach((p, i) => p.forEach((v, k) => { d = Math.max(d, Math.abs(v - (now[i]?.[k] ?? 1e9))); })); return d; };
if (process.argv[1].endsWith("cameralock.mjs")) { const now = await withPage(cameraPath); if (process.argv[2] === "record") { writeFileSync(new URL("./flight-0.1.json", import.meta.url), JSON.stringify({ ...saved(), camera: now })); console.log("recorded", now.length); } else { console.log("camera difference", cameraDiff(now)); } }
