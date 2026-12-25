// Starts everything: keys, clock, sound, screens.
import { DT, Game } from "./sim/game.js";
import { QUICK, jetId } from "./sim/story.js";
import { loadHeads } from "./art/heads.js";
import { CAST } from "./art/people.js";
import { makeScene } from "./view/scene.js";
import { View } from "./view/view.js";
import { UI } from "./ui.js";
import { Sound } from "./audio.js";
import { Life } from "./life.js";
import { RANKS } from "./sim/career.js";
import { MISSIONS, Mission } from "./sim/mission.js";
import { Marks, SMOKES } from "./marks.js";
import { CARDS, SkyUI } from "./skyui.js";
import { Sky } from "./view/sky.js";

const params = new URLSearchParams(location.search), sc = makeScene(document.getElementById("scene"));
await loadHeads([ "hands", ...Object.keys(CAST) ]);
await new Promise(r => setTimeout(r, 30));
const view = new View(sc), ui = new UI(document.getElementById("ui")), sound = new Sound(localStorage.getItem("sky.sound") !== "off");
let seed = Number(params.get("seed")) || (Math.random() * 1e9 | 0), acc = 0, last = performance.now();
const jet = jetId(params.get("jet") || localStorage.getItem("sky.jet"));
const app = { state: "title", game: new Game({ seed, jet }), bot: null, frames: [], speed: 1, view, sc, ui, hold: false }, keys = {}, taps = {};   // taps: a key that went down and up between two pictures still counts
const MAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyA: "left", KeyD: "right", KeyW: "fast", KeyS: "slow", ShiftLeft: "fast", ShiftRight: "fast", Space: "fire", Enter: "fire", KeyF: "flare", KeyE: "nozzle" };

function start(next) { seed = next ?? seed + 1; app.game = new Game({ seed, avoid: app.game.day.id, jet: app.jet }); view.reset(app.game); acc = 0; for (const k in taps) { delete taps[k]; } keys.fire = false; app.state = "play"; ui.pause(false); }
const sky = app.sky = new Sky(view), board = app.board = new SkyUI(ui), marks = app.marks = new Marks(); sky.thunder = k => { life.weather.flash = Math.max(life.weather.flash, k); }; app.card = 0; app.own = ""; app.crew = false;      // own: the jet you chose on the board, empty means the suggested one
app.start = start; app.jet = jet; app.sound = sound; view.reset(app.game); const life = app.life = new Life(app); app.at = 0;
// Missions: straight into the air, or from the apron if you want to prepare the jet yourself.
const quietKeys = () => { acc = 0; for (const k in taps) { delete taps[k]; } for (const k in keys) { keys[k] = false; } };
app.fly = (id, seed2) => {
	seed = seed2 ?? seed + 1; app.flying = id; app.news = null; const jet = app.own || (CARDS.find(c => c.id === id) || CARDS[0]).jet; ui.clear(); quietKeys();
	if (id === "valley") { sky.end(); life.weather.set("day"); app.game = new Game({ seed, avoid: app.game.day?.id, jet, air: !app.crew }); app.game.own = !!app.crew; view.reset(app.game); } else { app.game = new Mission({ id, seed, jet }); life.weather.set(MISSIONS[id].theme); sky.begin(app.game); view.jet.seat(marks.helmet.hex); board.paint(marks.smoke); sky.colours(marks.smoke); }
	sky.tint(marks.paint.hex); if (id !== "valley" && !app.dark) { sky.warm(app.game); last = performance.now(); } app.state = "play"; ui.pause(false);
};
app.openBoard = () => { sky.end(); life.weather.set("day"); app.task = null; app.flying = ""; ui.clear(); ui.pause(false); quietKeys(); app.game = new Game({ seed, jet: app.own || app.jet }); app.game.events.length = 0; view.reset(app.game); sky.tint(marks.paint.hex); app.state = "board"; };
function kit(what) { sound.event({ type: "move" }); if (what === "jet") { app.own = app.own ? QUICK[QUICK.indexOf(app.own) + 1] || "" : QUICK[0]; } else if (what === "crew") { app.crew = !app.crew; } else { marks.next(what); } if (what === "jet" || what === "paint") { app.game = new Game({ seed, jet: app.own || app.jet }); app.game.events.length = 0; view.reset(app.game); sky.tint(marks.paint.hex); } }
// The report is ready: write down medal and best result once.
function landed(g) { if (app.news) { return; } const r = g.over, m = { S: 3, A: 3, B: 2, C: 1 }[r.total] || (r.home ? 1 : 0); app.news = marks.add(app.flying, g.mission ? r : { home: r.home, best: r.score, unit: "points", medal: m }); if (g.mission) { board.result(g, marks, app.news); } }
// A flight of the career, and the way back to the title.
app.launch = o => { app.task = o; if (o.mission) { app.game = new Mission({ ...o, id: o.mission }); sky.begin(app.game); board.paint(SMOKES[0]); sky.colours(SMOKES[0]); if (!app.dark) { sky.warm(app.game); last = performance.now(); } } else { app.game = new Game(o); view.reset(app.game); } sky.tint("#ffffff"); acc = 0; for (const k in taps) { delete taps[k]; } for (const k in keys) { keys[k] = false; } app.state = "play"; ui.pause(false); };
app.home = () => { life.leave(); sky.end(); app.flying = ""; app.task = null; ui.clear(); ui.pause(false); app.game = new Game({ seed, jet: app.jet }); app.game.events.length = 0; view.reset(app.game); app.state = "title"; app.at = 0; app.sure = false; saved = null; };
let saved = null; const menu = () => { saved ||= { c: life.saved }; const c = saved.c; return c && { first: c.first, call: c.call, age: c.age, rank: RANKS[c.rank].name, done: c.done }; };
function choose() { if (app.sure) { app.sure = false; life.open(); } else if (app.at === 0) { life.open(life.saved); } else if (app.at === 2) { app.sure = true; } else { app.openBoard(); } }
document.getElementById("ui").addEventListener("click", e => { const q = e.target.closest("[data-do]"); if (!q) { return; } sound.start(); const [ a, v ] = q.dataset.do.split(":"); if (a === "menu") { if (app.at === Number(v)) { choose(); } else { app.at = Number(v); } } else if (app.state === "life") { life.click(q.dataset.do); } else if (app.state === "board") { if (a === "card") { if (app.card === Number(v)) { app.fly(CARDS[app.card].id); } else { app.card = Number(v); } } else if (a === "kit") { kit(v); } } });
addEventListener("keydown", e => {
	if (e.metaKey || e.ctrlKey || e.altKey) { return; } if (e.target.tagName === "INPUT") { if (e.code === "Enter" && !e.repeat) { life.key("fire"); } else if (e.code === "Escape") { e.target.blur(); } return; } const k = MAP[e.code]; if (k || e.code === "KeyP") { e.preventDefault(); } sound.start(); if (e.repeat) { return; }
	if (e.code === "KeyM") { sound.set(!sound.on); localStorage.setItem("sky.sound", sound.on ? "on" : "off"); return; }
	if (app.state === "life") { if (e.code === "Escape") { app.home(); } else if (e.code === "KeyN" && life.mode === "pick") { e.preventDefault(); life.ui.pick(life.at).focus(); } else if (e.code === "KeyX") { life.skip(); } else if (e.code === "KeyD" && life.mode === "album") { life.keep(); } else if (k) { life.key(k); } return; }
	if (app.state === "board") { const n = CARDS.length, cards = document.querySelector(".cards"), row = cards ? getComputedStyle(cards).gridTemplateColumns.split(" ").length : 3, to = { left: -1, right: 1, up: -row, down: row }[k], more = { KeyJ: "jet", KeyC: "paint", KeyH: "helmet", KeyV: "smoke" }[e.code]; if (e.code === "Escape" || e.code === "KeyT") { app.home(); } else if (k === "fire") { app.fly(CARDS[app.card].id); } else if (e.code === "KeyG") { if (CARDS[app.card].id === "valley") { kit("crew"); } } else if (more) { kit(more); } else if (to) { const at = app.card + to; app.card = Math.abs(to) === 1 ? (at + n) % n : at < 0 || at >= n ? app.card : at; sound.event({ type: "move" }); } return; }
	if (e.code === "KeyR" && app.state !== "title") { if (app.flying) { app.fly(app.flying); } else if (app.task) { app.launch(app.task); } else { start(); } return; } if (e.code === "KeyT" && app.state === "pause") { app.home(); return; }
	if ((e.code === "KeyP" || e.code === "Escape") && app.state !== "title") { if (app.state === "play") { app.state = "pause"; ui.pause(true); } else if (app.state === "pause") { app.state = "play"; ui.pause(false); } return; }
	if (app.state === "title") { if (app.sure && e.code === "Escape") { app.sure = false; } if (k === "fire") { choose(); } const rows = menu() ? [ 0, 2, 1 ] : [ 0, 1 ]; if (!app.sure && (k === "up" || k === "down")) { app.at = rows[(rows.indexOf(app.at) + (k === "down" ? 1 : rows.length - 1)) % rows.length]; } return; }
	if (app.game.over && k === "fire" && app.endFor > 0.9) { if (app.flying) { app.openBoard(); } else { start(); } return; }
	if (k) { keys[k] = true; taps[k] = true; }
});
addEventListener("keyup", e => { const k = MAP[e.code]; if (k) { keys[k] = false; if (app.state === "life") { life.key(k, false); } } });
const quiet = () => { for (const k in keys) { keys[k] = false; } }; addEventListener("blur", () => { quiet(); if (app.state === "play" && !app.bot && !params.has("noblur")) { app.state = "pause"; ui.pause(true); } });
addEventListener("resize", () => sc.resize());

const SHOUT = { nozzle: [ "Nozzle turn!", "", false, 0.8 ], lost: [ "Lock lost", "", true, 0.9 ], mach: [ "SONIC!" ], lift: [ "Airborne!" ], boom: [ "Got it!" ], fled: [ "It got away", "", true ], dodged: [ "Fooled it!", "+700" ], bridge: [ "Under the bridge!", "+400" ], crash: [ "Crunch!", "", true, 1.4 ], struck: [ "Hit!", "", true ], dry: [ "Tank is empty", "Weak engine now. Land soon.", true, 2 ], eject: [ "Parachute time", "", true, 3 ], fixed: [ "Found it!" ], missed: [ "Time is up", "", true ], around: [ "Go round", "Land earlier this time", true ], spill: [ "Too much!", "", true ], order: [ "Order: come home!", "But Tenzin is in trouble", true, 2.6 ], jump: [ "Tenzin jumped!", "The parachute is open", true, 2.6 ], found: [ "There he is!", "", false, 2.4 ] };
function handle(g) {
	for (const e of g.events) {
		if (e.type === "say") { ui.say(e.who, e.text, g.pilot, !!app.task); } (g.mission ? sky : view).event(e, g); sound.event(e); app.log?.push(e.type); if (g.mission) { if (e.type === "bolt" || e.type === "cut") { life.weather.bolt(); } board.shout(e, g); if (g.life) { life.film(e.type, 0.25); } continue; }
		if (e.type === "boom") { life.film(e.type, 0.22); ui.shout("Got it!", g.fly.most > 1 ? `+500 &nbsp; ${g.fly.killed} of ${g.fly.most}` : "+500"); } else if (e.type === "hoop") { if (e.ok) { ui.shout(e.of ? `Your line! ${e.n} of ${e.of}` : "Through the ring!", "+150", false, e.of ? 0.55 : 0.9); } } else if (e.type === "hop") { ui.hop = 1.3; } else if (e.type === "bolt") { life.weather.bolt(); } else if (e.type === "touch") { ui.shout([ "Bump!", "Good landing", "Butter!" ][e.q], "", e.q === 0, 2); } else if (e.type === "signal") { ui.shout([ "Oops", "Good", "Perfect!" ][e.q], "", !e.q, 0.6); } else if (SHOUT[e.type] && !(e.type === "mach" && (g.fly.missile || g.saidMach))) { g.saidMach ||= e.type === "mach"; ui.shout(...SHOUT[e.type]); }
	}
	g.events.length = 0;
}
function advance(dt) {
	if (app.game.over) { acc = 0; return keys; } acc += dt * app.speed; const input = {};
	while (acc >= DT) { acc -= DT; const g = app.game, i = app.bot ? app.bot(g) : { ...keys, ...taps }; Object.assign(input, i); view.keep(g); if (g.mission) { sky.keep(g); } g.step(i); for (const k in taps) { delete taps[k]; } if (g.over) { break; } }
	return app.bot ? input : keys;
}
app.frame = dt => {
	if (app.state === "life") { life.frame(dt); sound.frame(app.game, false, performance.now() / 1000); if (!app.dark && life.stage.on) { view.render({ phase: "scene" }); } return; }
	if (app.state === "board") { board.board(app.card, app.own, marks, app.crew); view.update(app.game, dt, 0, true); sound.frame(app.game, false, 0); if (!app.dark) { view.render(app.game); } return; }
	const g = app.game; let input = keys; if (app.state === "play") { input = advance(dt); handle(g); if ((g.task || g.life) && g.over) { if (g.life) { app.news = null; marks.add(g.mission, g.over); sky.end(); } life.landed(g.over); return; } if (g.over && app.flying) { landed(g); } } app.endFor = g.over ? (app.endFor || 0) + dt : 0;
	if (app.state !== "pause" && g.mission) { sky.update(g, dt, acc / DT); board.update(g, view, dt, input); life.weather.update(dt, g.veil || 0); } else if (app.state !== "pause") { view.update(g, dt, acc / DT, app.state === "title"); if (app.state === "title") { ui.title(app.at, menu(), app.sure); } else { ui.update(g, view, dt, input); } } if (g.task) { life.weather.update(dt, g.fly && g.phase === "takeoff" ? g.fly.veil || 0 : 0); } sound.frame(g, app.state === "play", performance.now() / 1000); if (!app.dark) { view.render(g); if ((g.task || g.life) && app.state === "play") { life.shoot(g, dt); } }
};
function loop(now) {
	requestAnimationFrame(loop); if (app.hold) { return; } const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now); const t0 = performance.now(); app.frame(dt); app.frames.push([ now, performance.now() - t0 ]); if (app.frames.length > 20000) { app.frames.length = 0; }
}
if (params.has("go")) { app.state = "play"; app.at = 1; }
app.frame(0.016); document.getElementById("loading").classList.add("done"); window.__sky = app; requestAnimationFrame(loop);
