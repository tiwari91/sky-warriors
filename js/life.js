// Runs a career: shows one step of the story after the other, starts the flights, and saves after every step.
import { BARNAME, Breath, HEROES, SAVE, away, boarded, breathed, choose, cleanName, did, ending, flown, goOn, load, nameOf, newCareer, node, other, promoted } from "./sim/career.js";
import { PLACES } from "./sim/task.js";
import { makeAlbum } from "./album.js";
import { JobUI } from "./jobui.js";
import { LifeUI } from "./lifeui.js";
import { JOBSTEP, Job } from "./sim/jobs.js";
import { Stage } from "./view/stage.js";
import { Weather } from "./view/weather.js";

const read = () => { try { return load(localStorage.getItem(SAVE)); } catch { return null; } };
// Which flights give a photo, and what is written under it.
const AIR = {
	first: { boom: true, at: 7600, text: () => "First real mission. My hands shook" }, hard: { boom: true, at: 7600, text: c => `The sky over ${PLACES[c.place].name}` }, wing: { at: 3300, text: () => "Two jets, one lunch box" },
	solo: { on: "under", text: () => "Alone, low, and nobody saw me" }, convert: { on: "burst", text: () => "The lamp still burns. We ate fish for a week" }, fight: { on: "past", text: () => "He shot past me. My heart too" }, call: { on: "follows", text: () => "140 people. Not one of them knew my name" }, broken: { on: "warm", text: () => "Eleven birds and one very quiet jet" }, patrol: { on: "whale", text: () => "The biggest traffic jam I ever saw" }, refuel: { on: "hook", text: () => "Dinner in the air. No plates" }, drop: { on: "served", text: () => "Fourteen boxes and eleven goats" }, storm: { on: "cars", text: () => "No lamps. So the whole city came" }, guide: { on: "saved", text: () => "Captain Dolly and forty boxes of tea" }, show: { on: "burst", text: () => "The big finish. Somewhere below, Maa" },
	last: { on: "thanks", text: () => "The last flight. I sang up there" }
};
export class Life {
	constructor(app) { this.app = app; this.weather = new Weather(app.sc, app.view); this.stage = new Stage(app.view, this.weather); this.ui = new LifeUI(app.ui); this.sheet2 = new JobUI(app.ui); this.held = {}; this.mode = ""; this.c = null; this.fade = 0; this.wait = 0; this.sign = ""; }
	get saved() { return read(); }
	save() { try { localStorage.setItem(SAVE, JSON.stringify(this.c)); } catch { this.c.pics = {}; } }
	// c: a saved life, or nothing for a new one.
	async open(c = null) { this.app.state = "life"; this.mode = "load"; this.c = c; this.app.ui.clear(); await this.stage.heads(c); if (this.mode !== "load") { return; } if (c) { this.enter(); } else { this.at = 0; this.mode = "pick"; this.both(); } }
	both() { const c = newCareer(); this.stage.show({ id: "pick", place: "apron", cast: [] }, c); this.stage.cast = Object.keys(HEROES).map((look, i) => { const a = this.stage.actor("hero", "pilot", { ...c, look, first: HEROES[look].first }); a.who = look; a.base = "stand"; a.lx = i ? 0.75 : -0.75; const S = this.stage.set, p = S.root.localToWorld(a.root.position.clone().set(a.lx, 0, 0)); a.root.visible = true; a.at(p.x, p.y, p.z, S.site[3] + Math.PI); return a; }); this.stage.aim(true); this.fade = 1; }
	begin() { const look = Object.keys(HEROES)[this.at], input = this.ui.pick(this.at); this.c = newCareer({ look, name: cleanName(input.value), seed: 1 + Math.floor(Math.random() * 1e6) }); input.blur(); this.ui.show = {}; this.enter(); }
	enter(again = false) {
		const c = this.c, app = this.app; this.snap(); this.ui.hide(); this.save(); if (c.done) { this.mode = "end"; this.n = null; this.fin = ending(c); this.sheet = null; this.wait = 0.8; this.sign = ""; app.state = "life"; this.stage.show({ id: "end", place: "apron", cast: [ `hero:proud:${c.path === "teacher" ? "suit" : "office"}` ] }, c, { jet: "mig21", mood: "happy" }); this.stage.shift = true; this.stage.aim(true); this.fade = 1; app.sound.event({ type: "end", home: true }); return; }
		const n = this.n = node(c), far = away(c), sign = far ? PLACES[far].name : "Kite Hill"; if (sign !== this.sign) { this.sign = sign; app.view.base.name(sign); }
		app.state = "life"; this.lines = n.lines.map(l => ({ ...l, off: !this.here(n, l.who) })); this.i = again ? Math.max(0, this.lines.length - 1) : 0; this.pick = 0; this.shot = !n.pic || !!c.pics[n.id]; this.stage.show(n, c, { jet: n.jet || { 1: "hawk", 2: "tejas", 5: "rafale", 6: "rafale", 7: "mig21" }[n.ch] || "su30" }); this.fade = 1; this.t = 0; this.mode = "talk"; if (this.lines.length) { this.speak(); } else { this.done(); }
	}
	// One photo for the album, also when somebody reads very fast.
	snap() { if (this.shot === false && this.stage.on && this.n) { this.shot = true; this.c.pics[this.n.id] = { t: this.n.pic, src: this.stage.photo() }; } }
	here(n, who) { return n.cast.some(q => q.split(":")[0] === who); }
	speak() { const l = this.lines[this.i]; this.stage.say(l.who, l.mood); this.app.sound.chat(l.who === "hero" ? this.c.look : l.who === "trainee" ? this.c.look === "aditya" ? "tara" : "aditya" : l.who, l.text); this.wait = 0.18; }
	// All lines are read.
	done() {
		const n = this.n, c = this.c; if (this.mode === "reply") { this.enter(); return; }
		if (n.kind === "scene") { this.mode = "choose"; this.stage.wide(); } else if (n.kind === "breath") { this.mode = "breath"; this.b = new Breath({ easy: n.easy, tired: c.flags.ran }); this.stage.say("hero", "calm"); } else if (n.kind === "job") { this.mode = "job"; this.stage.wide(); this.j = new Job(n.job); this.held = {}; this.left = 0; this.app.ui.root.classList.add("working"); } else if (n.kind === "flight") { this.fly(); } else if (n.kind === "board") { this.mode = "board"; this.stage.wide(); this.stage.shift = true; this.stage.aim(true); this.app.sound.event({ type: n.chosen ? "ready" : "missed" }); } else if (n.kind === "call") { this.mode = "call"; this.stage.say("hero", "happy"); this.stage.shift = true; this.app.sound.event({ type: "end", home: true }); } else { this.mode = "rank"; this.stage.wide(); this.stage.shift = true; this.stage.aim(true); this.app.sound.event({ type: "ready" }); } this.wait = 0.35;
	}
	fly() {
		const n = this.n, c = this.c; this.ui.hide(); this.stage.hide(); if (n.mission) { this.photo = null; this.filmed = false; this.mode = "fly"; this.weather.set(n.theme); this.app.launch({ mission: n.mission, seed: c.seed * 13 + c.flights.length, jet: n.jet, life: { pilot: n.pilot, look: c.look, crew: n.crew, alone: n.id === "solo", easy: n.easy, plan: n.plan } }); return; }
		this.weather.set(n.task.place || n.task.light || "day"); this.photo = null; this.filmed = false; const R = this.app.ui.root.classList; R.toggle("dark", n.task.place === "coast"); R.toggle("sandy", n.task.place === "desert"); this.mode = "fly"; this.app.launch({ seed: c.seed * 13 + c.flights.length, jet: n.jet, task: n.task }); }
	// Photos in the air: when a drone falls, or at a good place on the way.
	film(what, wait) { if (this.mode === "fly" && AIR[this.n.id] && !this.photo && !this.filmed && (what === "boom" && AIR[this.n.id].boom || what === AIR[this.n.id].on)) { this.photo = wait; } }
	shoot(g, dt) {
		const n = this.n, a = AIR[n?.id], f = g.fly; if (this.mode !== "fly" || !a || this.filmed || !f || !f.air || f.dead > 0) { return; } if (this.photo === null && f.s > (a.at || 1e9) && !f.landed) { this.photo = 0; } if (this.photo === null) { return; } this.photo -= dt;
		if (this.photo <= 0) { this.filmed = true; this.c.pics[n.id] = { t: a.text(this.c), src: this.stage.grab() }; }
	}
	// A ground job, step by step. X leaves it to somebody else.
	work(dt) {
		const j = this.j, ui = this.app.ui; this.left = Math.min(0.2, this.left + dt); while (this.left >= JOBSTEP && !j.over) { this.left -= JOBSTEP; j.step(this.held); }
		for (const e of j.events) { if (e.type === "say") { ui.say(e.who, e.text); } this.app.sound.event(e); } j.events.length = 0; ui.radioLeft -= dt; ui.part("radio", ui.radioLeft > 0 ? ui.radio : null); this.sheet2.show(j); if (j.over) { this.worked(j.over); }
	}
	skip() { if (this.mode === "job") { this.j.skip(); } }
	worked(r) { const n = this.n; this.old = this.c.age; this.out = did(this.c, r); this.save(); this.mode = "after"; this.app.ui.root.classList.remove("working"); this.sheet2.hide(); this.app.ui.part("radio", null); this.stage.show(n, this.c, { cast: n.cast.map(q => { const [ who, , clothes ] = q.split(":"); return `${who}:${r.grade > 1 ? who === "hero" ? "cheer" : "proud" : r.skip ? "stand" : "shrug"}${clothes ? `:${clothes}` : ""}`; }), mood: r.grade > 1 ? "happy" : "calm" }); this.stage.shift = true; this.stage.aim(true); this.app.sound.event({ type: r.grade > 1 ? "ready" : "picked" }); this.wait = 0.6; this.pick = 0; }
	landed(r) { const n = this.n, old = this.old = this.c.age, out = this.out = flown(this.c, r); this.save(); this.mode = "after"; this.app.state = "life"; this.app.ui.clear(); const lost = n.id === "wing" && this.c.flags.tenzin === "missing", good = out.ok && !lost; const [ place, who ] = n.meet || [ n.place, n.cast[0].split(":")[0] ]; this.stage.show({ ...n, place }, { ...this.c, age: old }, { jet: n.jet, cast: [ `${who}:${good ? "proud" : "shrug"}`, `hero:${good && r.home ? "cheer" : lost ? "stand" : "shrug"}:pilot` ], mood: good ? "happy" : "sad" }); this.stage.shift = true; this.stage.aim(true); this.fade = 1; this.wait = 0.9; this.pick = 0; }
	key(k, down = true) {
		this.held[k] = down; if (this.mode === "job") { return; } if (k === "fire") { this.holding = down; } if (!down || this.wait > 0 && k === "fire") { return; } const s = this.app.sound;
		if (this.mode === "pick") { if (k === "left" || k === "right") { this.at = 1 - this.at; s.event({ type: "move" }); } if (k === "fire") { s.event({ type: "picked" }); this.begin(); } return; }
		if (this.mode === "choose") { const m = this.n.choices.length; if (k === "up" || k === "down") { this.pick = (this.pick + (k === "down" ? 1 : m - 1)) % m; s.event({ type: "move" }); } if (k === "fire") { this.take(this.pick); } return; }
		if (this.mode === "after" && this.out.choice && (k === "up" || k === "down")) { this.pick = 1 - this.pick; s.event({ type: "move" }); return; }
		if (k !== "fire") { return; }
		if (this.mode === "talk" || this.mode === "reply") { if (++this.i < this.lines.length) { this.speak(); } else { this.done(); } } else if (this.mode === "after") { this.stage.shift = false; if (this.out.choice && this.pick === 1) { goOn(this.c); this.enter(); } else { this.enter(!this.out.ok); } } else if (this.mode === "call") { choose(this.c); this.enter(); } else if (this.mode === "rank") { promoted(this.c); s.event({ type: "end", home: true }); this.enter(); } else if (this.mode === "board") { boarded(this.c); this.enter(); } else if (this.mode === "end") { this.album(); } else if (this.mode === "album") { this.heir(); }
	}
	// The last picture: all the photos on one page. D saves it as a file.
	album() { this.mode = "album"; this.wait = 1; this.ui.card(null); this.app.sound.event({ type: "shutter" }); makeAlbum(this.c, this.fin).then(cv => { this.sheet = cv; }); }
	keep() { if (!this.sheet) { return; } const a = document.createElement("a"); a.download = `sky-warriors-${(this.c.call || this.c.first).toLowerCase().replace(/[^a-z]+/g, "") || "pilot"}.png`; a.href = this.sheet.toDataURL("image/png"); a.click(); this.kept = true; this.app.sound.event({ type: "shutter" }); }
	// Your trainee is the next pilot, with a small present from the last life. Asks once if the picture is not saved.
	heir() { if (!this.sheet) { return; } if (!this.kept && !this.sure) { this.sure = true; this.wait = 0.5; return; } const c = this.c, a = this.fin.after; this.kept = this.sure = false; this.sheet = null; this.c = newCareer({ look: c.look === "aditya" ? "tara" : "aditya", seed: 1 + Math.floor(Math.random() * 1e6), after: a }); this.ui.show = {}; this.enter(); this.app.ui.shout(`${other(c)} is 22 now`, `A present from ${a.from}: more ${BARNAME[a.bar]}`, false, 3.4); }
	take(i) { const n = this.n, q = n.choices[i]; this.app.sound.event({ type: "picked" }); choose(this.c, i); this.save(); this.ui.choices(null); if (n.id === "wedding" || n.id === "saturday" && i < 2) { const w = n.id === "wedding" ? q.say[0].who : this.c.partner; for (const a of this.stage.cast) { if (a.who === w || a.who === "hero") { a.base = "dance"; } } } this.lines = q.say.map(l => ({ ...l, off: !this.here(n, l.who) })); this.i = 0; this.mode = "reply"; if (this.lines.length) { this.speak(); } else { this.done(); } }
	click(what) { const [ a, v ] = what.split(":"); this.wait = 0; if (a === "save") { this.keep(); return; } if (a === "skip") { this.skip(); return; } if (a === "go") { this.key("fire"); this.holding = false; } if (a === "after") { this.pick = Number(v); this.key("fire"); this.holding = false; } if (a === "hero") { this.at = Number(v); } if (a === "pick" && this.mode === "choose") { this.pick = Number(v); this.take(this.pick); } }
	leave() { this.mode = ""; this.sheet2.hide(); this.app.ui.root.classList.remove("working"); this.sheet = null; this.kept = this.sure = false; this.shot = true; this.app.ui.root.classList.remove("dark", "sandy"); this.ui.hide(); this.stage.hide(); this.weather.set("day"); if (this.sign && this.sign !== "Kite Hill") { this.app.view.base.name("Kite Hill"); } this.sign = ""; }
	frame(dt) {
		const c = this.c, u = this.ui, m = this.mode; this.wait -= dt; this.t = (this.t || 0) + dt; this.fade = Math.max(0, this.fade - dt * 2.6); if (m === "load") { this.app.ui.part("dust", "Packing the suitcase..."); return; } this.app.ui.part("dust", null);
		this.stage.update(dt); if (m === "pick") { u.pick(this.at); this.stage.cast.forEach((a, i) => { const on = i === this.at; a.base = on ? "proud" : "stand"; a.p.setMood(on ? "happy" : "calm"); }); } else {
			u.bars(m === "after" ? { ...c, age: this.old } : c, dt);      // the years pass after this scene, not in it
			 u.title(this.n); u.talk(c, m === "talk" || m === "reply" ? this.lines[this.i] : null, this.n?.kind === "flight" && this.i === this.lines.length - 1 && m === "talk" ? "<kbd>SPACE</kbd> fly" : ""); u.choices(m === "choose" ? this.n : null, this.pick);
			if (m === "breath") { let left = dt; while (left > 0) { this.b.step(Math.min(left, 1 / 120), this.holding); left -= 1 / 120; } u.breath(this.b); if (this.b.over) { const ok = breathed(c, this.b.over); u.breath(null); this.app.sound.event({ type: ok ? "ready" : "missed" }); this.app.ui.shout(ok ? "Fit to fly!" : "Not today", "", !ok); this.enter(); } } else { u.breath(null); } if (m === "job") { this.work(dt); }
			if (m === "after") { u.after(this.n, this.out, this.pick, c); } else if (m === "rank") { u.rank(this.n); } else if (m === "call") { u.call(c, this.n); } else if (m === "board") { u.board(this.n); } else if (m === "end") { u.end(c, this.fin); } else { u.card(null); } u.album(m === "album" ? this.sheet : null, c, this.fin, m === "album", this.sure, this.kept);
			if (this.t > 1.1 && !this.shot) { this.snap(); this.save(); }
		}
		const b = this.app.ui.part("black", this.fade > 0 ? "" : null); if (b) { b.style.opacity = this.fade; } this.app.ui.shouts(dt);
	}
}
