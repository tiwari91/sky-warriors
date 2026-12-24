// Starts everything: keys, clock, sound, screens.
import { DT, Game } from "./sim/game.js";
import { loadHeads } from "./art/heads.js";
import { CAST } from "./art/people.js";
import { makeScene } from "./view/scene.js";
import { View } from "./view/view.js";
import { UI } from "./ui.js";
import { Sound } from "./audio.js";

const params = new URLSearchParams(location.search), sc = makeScene(document.getElementById("scene"));
await loadHeads([ "hands", ...Object.keys(CAST) ]);
await new Promise(r => setTimeout(r, 30));
const view = new View(sc), ui = new UI(document.getElementById("ui")), sound = new Sound(localStorage.getItem("sky.sound") !== "off");
let seed = Number(params.get("seed")) || (Math.random() * 1e9 | 0), acc = 0, last = performance.now();
let jet = params.get("jet") || localStorage.getItem("sky.jet") || "cheel"; if (![ "cheel", "garuda" ].includes(jet)) { jet = "cheel"; }
const app = { state: "title", game: new Game({ seed, jet }), bot: null, frames: [], speed: 1, view, sc, ui, hold: false }, keys = {}, taps = {};   // taps: a key that went down and up between two pictures still counts
const MAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyA: "left", KeyD: "right", KeyW: "fast", KeyS: "slow", ShiftLeft: "fast", ShiftRight: "fast", Space: "fire", Enter: "fire", KeyF: "flare", KeyE: "nozzle" };

function start(next) { seed = next ?? seed + 1; app.game = new Game({ seed, avoid: app.game.day.id, jet: app.jet }); view.reset(app.game); acc = 0; for (const k in taps) { delete taps[k]; } keys.fire = false; app.state = "play"; ui.pause(false); }
app.start = start; app.jet = jet; view.reset(app.game);
addEventListener("keydown", e => {
	if (e.metaKey || e.ctrlKey || e.altKey) { return; } const k = MAP[e.code]; if (k || e.code === "KeyP") { e.preventDefault(); } sound.start(); if (e.repeat) { return; }
	if (e.code === "KeyM") { sound.set(!sound.on); localStorage.setItem("sky.sound", sound.on ? "on" : "off"); return; }
	if (e.code === "KeyR" && app.state !== "title") { start(); return; }
	if (e.code === "KeyP" || e.code === "Escape") { if (app.state === "play") { app.state = "pause"; ui.pause(true); } else if (app.state === "pause") { app.state = "play"; ui.pause(false); } return; }
	if (app.state === "title") { if (k === "fire") { app.state = "play"; } if (k === "left" || k === "right") { app.jet = app.jet === "cheel" ? "garuda" : "cheel"; localStorage.setItem("sky.jet", app.jet); app.game = new Game({ seed, jet: app.jet }); app.game.events.length = 0; view.reset(app.game); } return; }
	if (app.game.over && k === "fire" && app.endFor > 0.9) { start(); return; }
	if (k) { keys[k] = true; taps[k] = true; }
});
addEventListener("keyup", e => { const k = MAP[e.code]; if (k) { keys[k] = false; } });
const quiet = () => { for (const k in keys) { keys[k] = false; } }; addEventListener("blur", () => { quiet(); if (app.state === "play" && !app.bot && !params.has("noblur")) { app.state = "pause"; ui.pause(true); } });
addEventListener("resize", () => sc.resize());

const SHOUT = { nozzle: [ "Nozzle turn!", "", false, 0.8 ], lost: [ "Lock lost", "", true, 0.9 ], mach: [ "SONIC!" ], lift: [ "Airborne!" ], boom: [ "Got it!" ], fled: [ "It got away", "", true ], dodged: [ "Fooled it!", "+700" ], bridge: [ "Under the bridge!", "+400" ], crash: [ "Crunch!", "", true, 1.4 ], struck: [ "Hit!", "", true ], dry: [ "Tank is empty", "Weak engine now. Land soon.", true, 2 ], eject: [ "Parachute time", "", true, 3 ], fixed: [ "Found it!" ], missed: [ "Time is up", "", true ], around: [ "Go round", "Land earlier this time", true ], spill: [ "Too much!", "", true ] };
function handle(g) {
	for (const e of g.events) {
		if (e.type === "say") { ui.say(e.who, e.text, g.pilot); } view.event(e, g); sound.event(e); app.log?.push(e.type);
		if (e.type === "boom") { ui.shout("Got it!", `+500 &nbsp; ${g.fly.killed} of 3`); } else if (e.type === "touch") { ui.shout([ "Bump!", "Good landing", "Butter!" ][e.q], "", e.q === 0, 2); } else if (e.type === "signal") { ui.shout([ "Oops", "Good", "Perfect!" ][e.q], "", !e.q, 0.6); } else if (SHOUT[e.type] && !(e.type === "mach" && (g.fly.missile || g.saidMach))) { g.saidMach ||= e.type === "mach"; ui.shout(...SHOUT[e.type]); }
	}
	g.events.length = 0;
}
function advance(dt) {
	if (app.game.over) { acc = 0; return keys; } acc += dt * app.speed; const input = {};
	while (acc >= DT) { acc -= DT; const g = app.game, i = app.bot ? app.bot(g) : { ...keys, ...taps }; Object.assign(input, i); view.keep(g); g.step(i); for (const k in taps) { delete taps[k]; } if (g.over) { break; } }
	return app.bot ? input : keys;
}
app.frame = dt => {
	const g = app.game; let input = keys; if (app.state === "play") { input = advance(dt); handle(g); } app.endFor = g.over ? (app.endFor || 0) + dt : 0;
	if (app.state !== "pause") { view.update(g, dt, acc / DT, app.state === "title"); if (app.state === "title") { ui.title(app.jet); } else { ui.update(g, view, dt, input); } } sound.frame(g, app.state === "play", performance.now() / 1000); if (!app.dark) { view.render(g); }
};
function loop(now) {
	requestAnimationFrame(loop); if (app.hold) { return; } const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; const t0 = performance.now(); app.frame(dt); app.frames.push([ now, performance.now() - t0 ]); if (app.frames.length > 20000) { app.frames.length = 0; }
}
if (params.has("go")) { app.state = "play"; }
app.frame(0.016); document.getElementById("loading").classList.add("done"); window.__sky = app; requestAnimationFrame(loop);
