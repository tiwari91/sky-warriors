// Runs a career: shows one step of the story after the other, starts the flights, and saves after every step.
import { Breath, HEROES, SAVE, breathed, choose, cleanName, flown, load, newCareer, node, promoted } from "./sim/career.js";
import { PLACES } from "./sim/task.js";
import { LifeUI } from "./lifeui.js";
import { Stage } from "./view/stage.js";
import { Weather } from "./view/weather.js";

const read = () => { try { return load(localStorage.getItem(SAVE)); } catch { return null; } };
export class Life {
	constructor(app) { this.app = app; this.weather = new Weather(app.sc, app.view); this.stage = new Stage(app.view, this.weather); this.ui = new LifeUI(app.ui); this.mode = ""; this.c = null; this.fade = 0; this.wait = 0; this.sign = ""; }
	get saved() { return read(); }
	save() { try { localStorage.setItem(SAVE, JSON.stringify(this.c)); } catch { this.c.pics = {}; } }
	// c: a saved life, or nothing for a new one.
	async open(c = null) { this.app.state = "life"; this.mode = "load"; this.c = c; this.app.ui.clear(); await this.stage.heads(c); if (this.mode !== "load") { return; } if (c) { this.enter(); } else { this.at = 0; this.mode = "pick"; this.both(); } }
	both() { const c = newCareer(); this.stage.show({ id: "pick", place: "apron", cast: [] }, c); this.stage.cast = Object.keys(HEROES).map((look, i) => { const a = this.stage.actor("hero", "pilot", { ...c, look, first: HEROES[look].first }); a.who = look; a.base = "stand"; a.lx = i ? 0.75 : -0.75; const S = this.stage.set, p = S.root.localToWorld(a.root.position.clone().set(a.lx, 0, 0)); a.root.visible = true; a.at(p.x, p.y, p.z, S.site[3] + Math.PI); return a; }); this.stage.aim(true); this.fade = 1; }
	begin() { const look = Object.keys(HEROES)[this.at], input = this.ui.pick(this.at); this.c = newCareer({ look, name: cleanName(input.value), seed: 1 + Math.floor(Math.random() * 1e6) }); input.blur(); this.ui.show = {}; this.enter(); }
	enter(again = false) {
		const c = this.c, app = this.app; this.snap(); this.ui.hide(); this.save(); if (c.done) { this.mode = "end"; this.stage.show({ id: "end", place: "apron", cast: [ "hero:proud:suit" ] }, c, { jet: "garuda", mood: "happy" }); this.stage.shift = true; this.stage.aim(true); this.fade = 1; return; }
		const n = this.n = node(c), sign = c.place ? PLACES[c.place].name : "Kite Hill"; if (sign !== this.sign) { this.sign = sign; app.view.base.name(sign); }
		app.state = "life"; this.lines = n.lines.map(l => ({ ...l, off: !this.here(n, l.who) })); this.i = again ? Math.max(0, this.lines.length - 1) : 0; this.pick = 0; this.shot = !n.pic || !!c.pics[n.id]; this.stage.show(n, c, { jet: n.jet || (c.flags.garuda || c.rank > 1 ? "garuda" : "cheel") }); this.fade = 1; this.t = 0; this.mode = "talk"; if (this.lines.length) { this.speak(); } else { this.done(); }
	}
	// One photo for the album, also when somebody reads very fast.
	snap() { if (this.shot === false && this.stage.on) { this.shot = true; this.c.pics[this.n.id] = { t: this.n.pic, src: this.stage.photo() }; } }
	here(n, who) { return n.cast.some(q => q.split(":")[0] === who); }
	speak() { const l = this.lines[this.i]; this.stage.say(l.who, l.mood); this.app.sound.chat(l.who === "hero" ? this.c.look : l.who, l.text); this.wait = 0.18; }
	// All lines are read.
	done() {
		const n = this.n, c = this.c; if (this.mode === "reply") { this.enter(); return; }
		if (n.kind === "scene") { this.mode = "choose"; this.stage.wide(); } else if (n.kind === "breath") { this.mode = "breath"; this.b = new Breath({ easy: n.easy, tired: c.flags.ran }); this.stage.say("hero", "calm"); } else if (n.kind === "flight") { this.fly(); } else if (n.kind === "call") { this.mode = "call"; this.stage.say("hero", "happy"); this.stage.shift = true; this.app.sound.event({ type: "end", home: true }); } else { this.mode = "rank"; this.stage.wide(); this.stage.shift = true; this.stage.aim(true); this.app.sound.event({ type: "ready" }); } this.wait = 0.35;
	}
	fly() { const n = this.n, c = this.c; this.ui.hide(); this.stage.hide(); this.weather.set(n.task.place || "day"); const R = this.app.ui.root.classList; R.toggle("dark", n.task.place === "coast"); R.toggle("sandy", n.task.place === "desert"); this.mode = "fly"; this.app.launch({ seed: c.seed * 13 + c.flights.length, jet: n.jet, task: n.task }); }
	landed(r) { const n = this.n, out = this.out = flown(this.c, r); this.save(); this.mode = "after"; this.app.state = "life"; this.app.ui.clear(); this.stage.show(n, this.c, { jet: n.jet, cast: [ `${n.cast[0].split(":")[0]}:${out.ok ? "proud" : "shrug"}`, `hero:${out.ok && r.home ? "cheer" : "shrug"}:pilot` ], mood: out.ok ? "happy" : "sad" }); this.stage.shift = true; this.stage.aim(true); this.fade = 1; this.wait = 0.9; }
	key(k, down = true) {
		if (k === "fire") { this.holding = down; } if (!down || this.wait > 0 && k === "fire") { return; } const s = this.app.sound;
		if (this.mode === "pick") { if (k === "left" || k === "right") { this.at = 1 - this.at; s.event({ type: "move" }); } if (k === "fire") { s.event({ type: "picked" }); this.begin(); } return; }
		if (this.mode === "choose") { const m = this.n.choices.length; if (k === "up" || k === "down") { this.pick = (this.pick + (k === "down" ? 1 : m - 1)) % m; s.event({ type: "move" }); } if (k === "fire") { this.take(this.pick); } return; }
		if (k !== "fire") { return; }
		if (this.mode === "talk" || this.mode === "reply") { if (++this.i < this.lines.length) { this.speak(); } else { this.done(); } } else if (this.mode === "after") { this.stage.shift = false; this.enter(!this.out.ok); } else if (this.mode === "call") { choose(this.c); this.enter(); } else if (this.mode === "rank") { promoted(this.c); s.event({ type: "end", home: true }); this.enter(); } else if (this.mode === "end") { this.app.home(); }
	}
	take(i) { const n = this.n, q = n.choices[i]; this.app.sound.event({ type: "picked" }); choose(this.c, i); this.save(); this.ui.choices(null); if (n.id === "wedding") { const w = q.say[0].who; for (const a of this.stage.cast) { if (a.who === w || a.who === "hero") { a.base = "dance"; } } } this.lines = q.say.map(l => ({ ...l, off: !this.here(n, l.who) })); this.i = 0; this.mode = "reply"; if (this.lines.length) { this.speak(); } else { this.done(); } }
	click(what) { const [ a, v ] = what.split(":"); this.wait = 0; if (a === "go") { this.key("fire"); this.holding = false; } if (a === "hero") { this.at = Number(v); } if (a === "pick" && this.mode === "choose") { this.pick = Number(v); this.take(this.pick); } }
	leave() { this.mode = ""; this.shot = true; this.app.ui.root.classList.remove("dark", "sandy"); this.ui.hide(); this.stage.hide(); this.weather.set("day"); if (this.sign && this.sign !== "Kite Hill") { this.app.view.base.name("Kite Hill"); } this.sign = ""; }
	frame(dt) {
		const c = this.c, u = this.ui, m = this.mode; this.wait -= dt; this.t = (this.t || 0) + dt; this.fade = Math.max(0, this.fade - dt * 2.6); if (m === "load") { this.app.ui.part("dust", "Packing the suitcase..."); return; } this.app.ui.part("dust", null);
		this.stage.update(dt); if (m === "pick") { u.pick(this.at); this.stage.cast.forEach((a, i) => { const on = i === this.at; a.base = on ? "proud" : "stand"; a.p.setMood(on ? "happy" : "calm"); }); } else {
			u.bars(c, dt); u.title(m === "end" ? null : this.n); u.talk(c, m === "talk" || m === "reply" ? this.lines[this.i] : null, this.n?.kind === "flight" && this.i === this.lines.length - 1 && m === "talk" ? "<kbd>SPACE</kbd> fly" : ""); u.choices(m === "choose" ? this.n : null, this.pick);
			if (m === "breath") { let left = dt; while (left > 0) { this.b.step(Math.min(left, 1 / 120), this.holding); left -= 1 / 120; } u.breath(this.b); if (this.b.over) { const ok = breathed(c, this.b.over); u.breath(null); this.app.sound.event({ type: ok ? "ready" : "missed" }); this.app.ui.shout(ok ? "Fit to fly!" : "Not today", "", !ok); this.enter(); } } else { u.breath(null); }
			if (m === "after") { u.after(this.n, this.out); } else if (m === "rank") { u.rank(this.n); } else if (m === "call") { u.call(c, this.n); } else if (m === "end") { u.end(c); } else { u.card(null); }
			if (this.t > 1.1 && !this.shot) { this.snap(); this.save(); }
		}
		const b = this.app.ui.part("black", this.fade > 0 ? "" : null); if (b) { b.style.opacity = this.fade; } this.app.ui.shouts(dt);
	}
}
