// Everything flat on the screen: job names, keys, gauges, radio lines and the report card.
import { CREW, FAULTS, PILOTS } from "./sim/story.js";
import { SIGNALS, TIME, TRUCK, clearNow } from "./sim/base.js";
import { BASE } from "./sim/game.js";
import { GATES, KINDS, LIVES } from "./sim/flight.js";
import { PEOPLE } from "./sim/career.js";

const COLOUR = { wso: "#a07d10", ops: "#3f6c96", fuel: "#d0761c", engine: "#2f7f9a", marshal: "#5f8a1e", tower: "#8a4f9a", pilot: "#4f6b35", teacher: "#4f5f2c", tenzin: "#a83029", kavya: "#12857d", arjun: "#b9641a", rookie: "#3f6c96", ace: "#8a1f27", child: "#c65a9a", big: "#17616b" }, SHORT = { ops: "Mission", fuel: "Fuel", engine: "Engine", marshal: "Hands", tower: "Tower" }, ARROW = { left: "\u2190", right: "\u2192", up: "\u2191", down: "\u2193" };
const k = (s, on) => `<kbd${on ? " class=\"down\"" : ""}>${s}</kbd>`, el = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; parent.append(e); return e; };
const heat = v => v > 0.8 ? "#4fc57f" : v > 0.5 ? "#f7b32b" : "#e2543c";

export class UI {
	constructor(root) { this.root = root; this.parts = {}; this.cache = {}; this.radioLeft = 0; this.shoutLeft = 0; }
	// Make a part once, then only touch it when its text changes.
	part(name, html, cls = name, parent = this.root) { let p = this.parts[name]; if (html === null) { if (p) { p.hidden = true; } this.cache[name] = null; return null; } if (!p) { p = this.parts[name] = el("div", cls, parent); } p.hidden = false; if (p.className !== cls) { p.className = cls; } if (this.cache[name] !== html) { p.innerHTML = html; this.cache[name] = html; } return p; }
	clear(...keep) { for (const n in this.parts) { if (!keep.includes(n)) { this.part(n, null); } } }
	say(who, text, pilot, life) { const c = who === "wso" ? { name: "Ira" } : who === "pilot" ? { name: pilot ? pilot.call : "Pilot" } : CREW[who] || { name: who === "ace" ? "Red ace" : who === "child" && !life ? "Small fan" : who === "big" ? "Captain Dolly" : PEOPLE[who] || "Radio" }; this.radio = `<b style="background:${COLOUR[who]}">${c.name}</b><span>${text}</span>`; this.radioLeft = Math.max(2.4, 1.2 + text.length * 0.05); }
	shout(text, small = "", bad = false, secs = 1.5) { this.shoutHtml = `${text}${small ? `<small>${small}</small>` : ""}`; this.shoutBad = bad; this.shoutLeft = secs; this.cache.shout = null; }
	shouts(dt) { this.shoutLeft -= dt; this.part("shout", this.shoutLeft > 0 ? this.shoutHtml : null, `shout pop${this.shoutBad ? " bad" : ""}`); }
	// at: which line of the menu. life: a saved career, or null. sure: ask before a new one replaces it.
	title(at = 1, life = null, sure = false) { this.clear("title"); const row = (i, a, b, more = "") => `<div class="mrow${at === i ? " on" : ""}" data-do="menu:${i}"><b>${a}</b><span>${b}</span>${more}</div>`, menu = sure ? `<div class="mrow on"><b>Start again from 22?</b><span>The saved life of ${life.first}, ${life.age}, will be gone.</span><p>${k("SPACE")} yes, a new life &nbsp; ${k("ESC")} no, keep it</p></div>` : row(0, life ? life.done ? "Your photo album" : "Continue your career" : "Career", life ? `${life.rank} ${life.call || life.first}, ${life.age}` : "One pilot, from the first lesson to the last landing") + (life ? row(2, "New career", "Start again from 22") : "") + row(1, "Missions", "Straight into the air. Gorges, drones and medals"); this.part("title", `<div class="logo">Sky Warriors<span>Himalaya</span></div><div class="menu">${menu}</div><small>${k(ARROW.up)}${k(ARROW.down)} choose &nbsp; ${k("SPACE")} start &nbsp; M sound &nbsp; P pause</small><small class="note">A made-up story. Not connected with the Indian Air Force or any aircraft maker.</small>`, "title act"); }
	pause(on) { this.part("pause", on ? `<div>Chai break<small>${k("P")} continue &nbsp; ${k("R")} start again &nbsp; ${k("T")} title</small></div>` : null); }

	update(g, view, dt, input) {
		this.part("title", null); const ph = g.phase, base = BASE.includes(ph) || ph === "alarm", f = g.fly; this.root.classList.toggle("flying", ph === "takeoff"); this.root.classList.toggle("hands", ph === "marshal");
		this.radioLeft -= dt; this.part("radio", this.radioLeft > 0 && ph !== "end" ? this.radio : null); this.shoutLeft -= dt; this.part("shout", this.shoutLeft > 0 ? this.shoutHtml : null, `shout pop${this.shoutBad ? " bad" : ""}`);
		if (base) { const left = TIME.scramble - g.clock; this.part("top", `<div class="crew">${BASE.filter(b => !g.task || g.task.base.includes(b)).map((b, i, l) => { const now = l.indexOf(ph); return `<div class="${i === now ? "now" : i < now ? "done" : ""}"><b>${i < now ? "\u2713" : i + 1}</b>${SHORT[b]}</div>`; }).join("")}</div><div class="clock${left < 0 ? " late" : ""}">${left < 0 ? "Drones are awake" : "Surprise them"}<b>${Math.abs(Math.ceil(left))} s</b></div>`); } else { this.part("top", null); }
		this.lesson(g, f, ph); this.job(g, ph); this.keys(g, ph, input); this.ops(g, ph, view); this.fuel(g, ph); this.engine(g, ph); this.hands(g, ph); this.tower(g, ph); this.air(g, f, ph, view); this.report(g, ph);
	}
	// What a lesson asks for, and how hot the engine is in the desert.
	lesson(g, f, ph) {
		const t = g.task, on = t && ph === "takeoff" && f.dead <= 0, bar = (text, u, col) => `<span>${text}</span><div class="bar"><i style="width:${(Math.min(1, u) * 100).toFixed(0)}%;background:${col}"></i></div>`;
		this.part("goal", !on || f.missile ? null : f.lead ? bar(`In the ring: ${Math.floor(f.lead.held)} of ${t.hold} s`, f.lead.held / t.hold, f.lead.in ? "#4fc57f" : "#f7b32b") : f.wing && t.hold ? f.wing.done ? null : bar(f.wing.in ? `He follows you: ${Math.floor(f.wing.held || 0)} of ${t.hold} s` : "He cannot see you! Slower, gently", (f.wing.held || 0) / t.hold, f.wing.in ? "#4fc57f" : "#e2543c") : f.find ? bar(f.find.found ? "Found him!" : `Orange smoke: ${f.find.s > f.s ? `${Math.max(100, Math.round(f.find.d / 100) * 100)} m ahead` : "behind you"}`, 1 - f.find.d / 1700, f.find.found || f.find.d < 400 ? "#4fc57f" : "#f7b32b") : t.low ? bar(`Below 50 metres: ${Math.floor(f.lowTime)} of ${t.low} s`, f.lowTime / t.low, f.lowTime >= t.low ? "#4fc57f" : "#f7b32b") : f.heat > 0.02 ? bar(f.hot ? "Too hot! Let go of W" : "Engine heat", f.heat, f.hot || f.heat > 0.8 ? "#e2543c" : "#f7b32b") : null);
	}
	job(g, ph) { const c = CREW[ph], show = c && g.t < (ph === "marshal" ? 1.1 : 2) && ph !== "ops"; this.part("job", show ? `<b>${c.job}</b><span>${c.name}</span>` : null, "job pop"); this.part("alarm", ph === "alarm" ? `ALARM!<small>${g.task ? "Unknown drones in the valley" : "Three unknown drones in the valley"}</small>` : null, "shout bad"); }
	keys(g, ph, i) {
		let h = null; const q = g.queue;
		if (ph === "ops" && !q) { h = `<span>${k(ARROW.left, i.left)}${k(ARROW.right, i.right)} look at a pilot</span><span class="hot">${k("SPACE", i.fire)} send this one</span>`; }
		if (ph === "fuel" && g.truck.mode === "drive") { const near = Math.hypot(g.truck.x + 108, g.truck.z - 47) < 26; h = `<span class="${near ? "" : "hot"}">${k(ARROW.up, i.up)} drive</span><span>${k(ARROW.left, i.left)}${k(ARROW.right, i.right)} steer</span><span class="${near ? "hot" : ""}">${k(ARROW.down, i.down)} brake: stop on the yellow box</span>`; }
		if (ph === "fuel" && g.truck.mode === "fill") { h = `<span class="hot">Hold ${k("SPACE", i.fire)} to fill, let go to stop</span>`; }
		if (ph === "engine" && !q) { h = `<span>${k(ARROW.left, i.left)}${k(ARROW.right, i.right)} walk along the jet</span><span class="hot">${k("SPACE", i.fire)} fix what looks wrong</span>`; }
		if (ph === "marshal" && !q) { h = "<span class=\"hot\">Press the arrow when the ring closes</span>"; }
		if (ph === "tower" && !g.tow.go) { h = !g.tow.green ? "<span>Checking the lists</span>" : g.tow.ok ? `<span class="hot">${k("SPACE", i.fire)} launch now!</span>` : `<span>${{ wind: "Strong gusts. Wait for green, or risk it", cloud: "Cloud in the way. Wait for green, or risk it", plane: "Runway is busy. Wait for green" }[g.tow.kind]}</span>`; }
		if (ph === "takeoff") {
			const f = g.fly, t2 = g.task && g.task.hold; if (f.dead > 0 || f.landed) { h = f.landed && f.v > 3 ? `<span>${k("S", i.slow)} brake</span>` : null; } else if (!f.air) { h = f.ready ? `<span class="hot">${k(ARROW.up, i.up)} pull up!</span>` : `<span class="hot">Hold ${k("W", i.fast)} full power</span>`; } else if (f.missile) { h = null; } else if (f.lead) { h = `<span class="${f.lead.in ? "" : "hot"}">${f.lead.in ? "Good. Stay in the ring" : "Fly into the ring"}</span><span>${k("W", i.fast)} faster</span><span>${k("S", i.slow)} slower</span>`; } else if (f.home) { h = f.s > this.homeAt - 900 ? `<span>Hold ${k(ARROW.up, i.up)} just above the runway for a soft landing</span>` : `<span>Fly through the gates</span><span>${k("S", i.slow)} slower</span>`; } else if (f.wing && t2 && !f.wing.done) { h = `<span class="hot">Hold ${k("S", i.slow)} slow</span><span>Turn gently, stay high</span>`; } else if (f.find) { h = f.find.found ? null : `<span class="${f.find.d < 900 ? "hot" : ""}">Fly low and close, past the orange smoke</span>`; } else if (f.drone && f.drone.chase) { h = `<span class="hot">${k("SPACE", i.fire)} ${f.locked ? "fire" : "aim and fire"}: save Tenzin, break the order</span><span>Fly on: obey the order</span>`; } else if (f.drone) { h = f.locked ? `<span class="hot">${k("SPACE", i.fire)} fire!</span>` : `<span>${k(ARROW.left, i.left)}${k(ARROW.right, i.right)}${k(ARROW.up, i.up)}${k(ARROW.down, i.down)} ${f.drone.hide ? "stay in the middle, it will come back" : "keep the drone in the circle"}</span>`; } else if (f.flew < 14) { h = `<span>${k(ARROW.left, i.left)}${k(ARROW.right, i.right)} turn</span><span>${k(ARROW.up, i.up)}${k(ARROW.down, i.down)} climb, dive</span><span>${k("W", i.fast)} faster</span><span>${k("S", i.slow)} slower</span>`; } else if (g.jet.nozzle && f.flew < 24) { h = `<span class="hot">${k(ARROW.left)} or ${k(ARROW.right)} + ${k("E", i.nozzle)} nozzle turn</span><span>very sharp, costs speed</span>`; }
		}
		this.part("keys", h);
	}
	ops(g, ph, view) {
		const show = ph === "ops" && !g.queue; this.part("today", show ? `Today: ${g.day.text}` : null);
		if (!show) { this.part("pilots", null); return; }
		const p = this.part("pilots", PILOTS.map((q, i) => `<div class="pcard${g.sel === i ? " on" : ""}"><h3>${q.name}</h3><p>${q.good}</p><small>${q.hint}</small><div class="row"><span>Energy</span><span>${g.energy[i] < 0.4 ? "sleepy" : g.energy[i] < 0.8 ? "okay" : "fresh"}</span></div><div class="bar"><i style="width:${g.energy[i] * 100}%;background:${heat(g.energy[i])}"></i></div></div>`).join(""));
		[ ...p.children ].forEach((c, i) => { const q = view.pilots[i].root.position, s = view.project(q.x, -0.1, 11.4); c.style.left = `${s.x}px`; c.style.top = `${Math.min(s.y, innerHeight - 278)}px`; });
	}
	fuel(g, ph) {
		const t = g.truck, show = ph === "fuel" && t.mode !== "drive", secs = Math.round(t.fill * g.jet.tank);
		this.part("tank", show ? `<i style="height:${t.fill * 100}%"></i><u style="bottom:${TRUCK.bandLo * 100}%;height:${(TRUCK.bandHi - TRUCK.bandLo) * 100}%"></u><b>${Math.round(t.fill * 100)}%</b>` : null);
		const y = v => `${23 + 49 * (1 - v)}vh`, a = this.part("tn1", show ? "one mission" : null, "tnote g"), b = this.part("tn2", show ? "longer flight, slower turns" : null, "tnote"), c = this.part("tn3", show ? `${secs} s in the air` : null, "tnote"); if (a) { a.style.top = y(0.76); b.style.top = y(0.97); c.style.top = y(Math.min(0.55, t.fill)); }
	}
	engine(g, ph) {
		const e = g.eng, show = ph === "engine"; this.part("stops", show ? g.jet.stations.map((s, i) => `<div class="${e.at === i ? "on" : ""}${e.seen & 1 << i ? " seen" : ""}">${s}</div>`).join("") : null);
		this.part("look", show && !g.queue ? `<div class="bar"><i style="width:${Math.max(0, 100 - g.t / TIME.engine * 100).toFixed(1)}%;background:${heat(1 - g.t / TIME.engine)}"></i></div>` : null);
		const lo = g.fault.id === "oil" && !e.found && Math.round(e.x) === g.fault.at, y = lo ? 206 : 118; this.part("dip", show && (g.jet.stations.length === 6 ? Math.min(Math.abs(e.x), Math.abs(e.x - 1)) < 0.3 : Math.abs(e.x) < 0.4) ? `Oil stick<svg width="120" height="262" viewBox="0 0 120 262"><circle cx="46" cy="18" r="13" fill="none" stroke="#f7b32b" stroke-width="7"/><rect x="39" y="30" width="14" height="222" rx="6" fill="#c9d2d6"/><rect x="39" y="${y}" width="14" height="${252 - y}" rx="6" fill="#6b3b12"/><rect x="33" y="92" width="26" height="4" fill="#fff4dc"/><rect x="33" y="172" width="26" height="4" fill="#fff4dc"/><text x="66" y="99" fill="#fff4dc" font-size="16" font-weight="800">full</text><text x="66" y="179" fill="#fff4dc" font-size="16" font-weight="800">low</text></svg>` : null);
	}
	hands(g, ph) {
		const m = g.sig, show = ph === "marshal" && g.t > 1.1; const p = this.part("sigs", show ? m.list.map((s, i) => `<div class="${i < m.i ? `g${m.marks[i]}` : i === m.i ? "now" : ""}">${ARROW[s]}</div>`).join("") : null);
		if (p && !m.done) { const n = p.children[m.i], u = m.t / SIGNALS.hit; n.style.setProperty("--r", Math.max(0.86, 1.9 - 0.9 * Math.max(0, u)).toFixed(3)); n.style.setProperty("--o", u < 0 ? 0 : 1); }
	}
	tower(g, ph) { const w = g.tow, show = ph === "tower", rows = [ [ "Pilot", g.pilot ? g.pilot.call : "" ], [ "Fuel", g.fuel ? `${Math.round(g.fuel * 100)}%` : "" ], [ "Engine", g.eng.found ? "fixed" : "looks okay?" ], [ "Runway", "in place" ] ]; this.part("checks", show ? rows.map((r, i) => `<div><i class="${i === 2 && !g.eng.found ? "q" : ""}">${i < w.ticks ? (i === 2 && !g.eng.found ? "?" : "\u2713") : ""}</i>${r[0]}: ${r[1]}</div>`).join("") : null, `checks${w.green ? " small" : ""}`);
		// The next seconds as a strip that slides to the left: green is a good moment.
		const X = 78, now = g.t, on = show && w.green && !w.go; this.part("strip", on ? `<div class="track">${w.open.map(([ a, b ]) => { const l = Math.max(0, 70 + (a - now) * X), r = Math.min(560, 70 + (b - now) * X); return r > l ? `<i style="left:${l.toFixed(0)}px;width:${(r - l).toFixed(0)}px"></i>` : ""; }).join("")}<u class="${clearNow(w, now) ? "g" : ""}"></u></div><b>now</b><span>${{ wind: "gusts", cloud: "cloud", plane: "transport plane" }[w.kind]} in red</span>` : null); }

	air(g, f, ph, view) {
		this.hop = Math.max(0, (this.hop || 0) - 0.03);
		const on = ph === "takeoff", W = innerWidth, H = innerHeight; this.homeAt = GATES[4].s + 560;
		if (!on) { for (const n of [ "dial", "score", "lowtag", "lampline", "mark", "aim", "arrow", "chase", "lids", "black", "white", "rock", "noz" ]) { this.part(n, null); } return; }
		const kmh = Math.round(f.v * 6.2 / 5) * 5, fuel = f.seconds / g.jet.tank; this.part("dial", `<div class="big">${f.fault === "cover" && f.lamp ? "???" : kmh}<small>km/h</small></div><div class="r"><span>Fuel</span><span>${Math.ceil(f.seconds)} s</span></div><div class="bar"><i style="width:${(fuel * 100).toFixed(0)}%;background:${heat(f.seconds > 50 ? 1 : f.seconds > 22 ? 0.6 : 0)}"></i></div>`);
		this.part("score", `<b>${Math.round(f.score / 5) * 5}</b><div class="pips">Jets left ${Array.from({ length: LIVES }, (_, i) => `<i class="${i < LIVES - f.crashes ? "" : "no"}"></i>`).join("")}</div><div class="pips rk">Rockets ${Array.from({ length: g.jet.rockets }, (_, i) => `<i class="${i < f.rockets ? "" : "no"}"></i>`).join("")}</div>`);
		this.part("lowtag", f.air && f.low > 0 && f.dead <= 0 ? [ "", "Low", "LOW x4", "VERY LOW x9" ][f.low] : null, `lowtag l${f.low}`);
		this.part("lampline", f.lamp && !f.landed ? `${f.lamp} ${({ OIL: "low: engine is hot", SPEED: "dial blind", ENGINE: "coughs", TYRE: "soft", PANEL: "loose: jet shakes" })[f.lamp]}` : null);
		this.part("rock", f.rock && f.dead <= 0 && !f.landed ? `${ARROW.up} Rock! Pull up` : null); this.part("noz", g.jet.nozzle && f.air && !f.home && f.dead <= 0 ? `${k("E")} ${f.vector > 0 ? "turning!" : f.vectorCool > 0 ? `${Math.ceil(f.vectorCool)} s` : "nozzle turn"}` : null, `noz${f.vectorCool > 0 ? " off" : ""}`);
		// Drone marker and aiming circle.
		const d = f.drone; if (d && f.dead <= 0) {
			const s = view.project(d.x, d.y, d.z), n = { x: f.x + Math.sin(f.h) * 400 * Math.cos(f.pitch), y: f.y + Math.sin(f.pitch) * 400, z: f.z - Math.cos(f.h) * 400 * Math.cos(f.pitch) }, a = view.project(n.x, n.y, n.z), r = Math.tan(f.cone) / Math.tan(view.sc.camera.fov * Math.PI / 360) * H / 2;
			const am = this.part("aim", `<i style="width:${Math.round(r) * 2}px;height:${Math.round(r) * 2}px"></i><u></u>`); am.style.transform = `translate(${a.x}px,${a.y}px)`;
			const see = s.front && s.x > 30 && s.x < W - 30 && s.y > 30 && s.y < H - 30, c = 2 * Math.PI * 46, m = this.part("mark", see ? `<div class="box"></div><svg width="104" height="104"><circle cx="52" cy="52" r="46" fill="none" stroke="${f.locked ? "#ff4a35" : "#ffd45a"}" stroke-width="7" stroke-dasharray="${(c * f.lock).toFixed(0)} ${c.toFixed(0)}"/></svg><em>${d.shot ? "" : f.locked ? "SPACE!" : !d.seen ? "behind rocks" : d.chase ? "behind Tenzin!" : d.t < 4 ? KINDS[d.kind] : f.most > 1 ? `drone ${d.n + 1} of ${f.most}` : "drone"}</em>` : null, `mark${f.locked ? " lock" : d.seen ? "" : " hid"}`); if (m) { m.style.transform = `translate(${s.x}px,${s.y}px)`; }
			const left = !s.front ? s.x > W / 2 : s.x < W / 2, ar = this.part("arrow", see ? null : ARROW[left ? "left" : "right"]); if (ar) { ar.style.left = left ? "60px" : `${W - 60}px`; ar.style.top = "46%"; }
		} else { this.part("mark", null); this.part("aim", null); this.part("arrow", null); }
		this.chase(f);
		if (f.nap > 0) { const u = Math.sin(Math.PI * (1 - f.nap / 1.1)) * 0.8, l = this.part("lids", "<i></i><i></i>"); l.children[0].style.transform = `translateY(${-100 + 92 * u}%)`; l.children[1].style.transform = `translateY(${100 - 92 * u}%)`; } else { this.part("lids", null); }
		const fog = f.air && f.white > 0 ? Math.min(0.86, f.white / 2) : 0, wh = this.part("white", fog > 0 ? "" : null); if (wh) { wh.style.opacity = fog; }
		const dark = f.dead > 0 && f.crashes <= LIVES ? Math.max(0, 1 - f.dead * 2.2) : this.hop > 0 ? this.hop : f.t < 0.35 ? 1 - f.t / 0.35 : 0, bl = this.part("black", dark > 0 ? "" : null); if (bl) { bl.style.opacity = dark; }
	}
	// The rocket behind you: mirror, distance, what to do.
	chase(f) {
		const W = innerWidth;
		const m = f.missile; if (m && f.dead <= 0) {
			const w = Math.round(Math.min(380, W * 0.29)), h = Math.round(w / 2.4), close = m.d < 480, text = m.early > 0 ? "Too early! Wait for it" : m.back > 0 ? "It comes back! Turn harder" : close ? `${f.hard > 0.3 ? "" : "TURN + "}F  FLARES NOW!` : f.hard > 0.3 ? "Good, keep turning..." : "Hold \u2190 or \u2192 and turn hard!"; const c = this.part("chase", `<div class="bar" style="width:${w}px;margin:-16px 0 4px"><i style="width:${Math.max(0, 100 - m.d / 10.5).toFixed(0)}%"></i></div><div class="mir" style="width:${w}px;height:${h}px"></div><p class="${close && m.back <= 0 ? "f" : ""}">${text}</p><p style="margin-top:58px;font-size:19px">Flares ${f.flares}</p>`); c.style.top = "76px";
		} else { this.part("chase", null); }
	}
	report(g, ph) {
		const r = g.over; if (!r || r.task || ph !== "end") { this.part("report", null); return; }
		const name = w => w === "pilot" ? `${g.pilot.name}, pilot` : `${CREW[w].name}, ${CREW[w].job.toLowerCase()}`;
		this.part("report", `<header><div><h2>${r.home ? r.killed === 3 ? "The valley is quiet" : "Home again" : "The pilot walked home"}</h2><p>${r.score} points in ${Math.floor(r.time / 60)} min ${Math.round(r.time % 60)} s${r.own ? ", with 500 for your own ground crew" : ""}</p></div><div class="total">${r.total}</div></header>${r.rows.map(q => `<div class="line"><div class="m ${q.mark}">${q.mark}</div><div><b>${name(q.who)}</b><p>${q.text}</p></div></div>`).join("")}<footer><span>${k("SPACE")} mission board</span><span>${k("R")} again</span></footer>`);
	}
}
export const faultNames = FAULTS.map(f => f.id);
