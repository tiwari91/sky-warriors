// The career on the screen: bars, talk, choices, breath test, cards. Only draws; js/life.js decides.
import { BARNAME, BARS, HEROES, PEOPLE, RANKS, goal } from "./sim/career.js";
import { PLACES } from "./sim/task.js";

const k = s => `<kbd>${s}</kbd>`, safe = t => String(t).replace(/[&<>"]/g, q => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[q]);
const COLOUR = { maa: "#b03a5b", papa: "#6d5640", teacher: "#4f5f2c", doctor: "#2f7f8c", naina: "#177a77", rohan: "#a8602a", arjun: "#b9641a", kavya: "#12857d", tenzin: "#a83029", wso: "#8f6f0c", ops: "#3f6c96", fuel: "#b9641a", engine: "#2f7f9a", tower: "#8a4f9a", hero: "#3d5f2c", child: "#a03f78", rookie: "#3f6c96" };
const ICON = { skill: "M12 2 15 9 22 9.5 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9.5 9 9z", health: "M12 21C3 14 2 9 4.5 6 7 3.5 10.5 4.5 12 7.5 13.5 4.5 17 3.5 19.5 6 22 9 21 14 12 21z", trust: "M12 2 21 5V12C21 17 17 20.5 12 22 7 20.5 3 17 3 12V5z", family: "M12 3 22 11H19V21H14V15H10V21H5V11H2z" };
const icon = b => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[b]}"/></svg>`;
export const chips = list => list.map(h => `<em class="chip ${h.up ? "up" : "dn"}">${icon(h.bar)}${BARNAME[h.bar]} ${h.up ? "\u25b2" : "\u25bc"}${h.big ? h.up ? "\u25b2" : "\u25bc" : ""}</em>`).join("");
const who = (c, l) => l.who === "hero" ? c.call || c.first : PEOPLE[l.who] || l.who;

export class LifeUI {
	constructor(ui) { this.ui = ui; this.show = {}; }
	hide() { for (const n of [ "bars", "place", "talk", "choices", "breath", "card", "pick", "sure", "dust" ]) { this.ui.part(n, null); } }
	bars(c, dt) {
		const g = goal(c), need = { skill: g && g.skill, trust: g && g.trust }, p = this.ui.part("bars", "<h4></h4><div class=\"bs\"></div><p></p>");
		const h = `${RANKS[c.rank].name} <b>${safe(c.call || c.first)}</b>, ${c.age}`; if (this.head !== h || !p.children[1].children.length) { this.head = h; p.children[0].innerHTML = h; p.children[1].innerHTML = BARS.map(b => `<div class="b ${b}">${icon(b)}<span>${BARNAME[b]}</span><div class="bar"><i></i><u></u></div></div>`).join(""); }
		BARS.forEach((b, i) => { const e = p.children[1].children[i], was = this.show[b] ?? c[b], now = was + Math.sign(c[b] - was) * Math.min(Math.abs(c[b] - was), dt * 16); this.show[b] = now; const bar = e.querySelector("i"), low = b === "health" ? now < 35 : now < 25; bar.style.width = `${now}%`; e.className = `b ${b}${Math.abs(now - c[b]) > 0.2 ? c[b] > now ? " grow" : " fall" : ""}${low ? " low" : ""}`; const u = e.querySelector("u"); u.style.display = need[b] ? "" : "none"; u.style.left = `${need[b] || 0}%`; });
		const text = g ? `Next: ${g.name}. ${[ "skill", "trust" ].map(b => c[b] >= g[b] ? `${BARNAME[b]} is enough` : `more ${BARNAME[b]} needed`).join(", ")}` : "You reached the last rank of this story so far"; if (p.children[2].textContent !== text) { p.children[2].textContent = text; }
	}
	title(n) { this.ui.part("place", n ? `<small>Chapter ${n.ch || ""}</small>${safe(n.title || "")}` : null); }
	talk(c, l, more = "") { const off = l && l.off; this.ui.part("talk", l ? `<b style="background:${COLOUR[l.who] || "#555"}">${safe(who(c, l))}${off ? "<small>on the phone</small>" : ""}</b><span>${safe(l.text)}</span><i data-do="go">${more || k("SPACE")}</i>` : null, "talk act"); }
	choices(n, at) { this.ui.part("choices", n ? n.choices.map((q, i) => `<div class="opt${i === at ? " on" : ""}" data-do="pick:${i}"><div><b>${safe(q.text)}</b>${q.note ? `<small>${safe(q.note)}</small>` : ""}</div><span>${chips(q.hints)}</span></div>`).join("") + `<footer>${k("\u2191")}${k("\u2193")} choose &nbsp; ${k("SPACE")} do it</footer>` : null, "choices act"); }
	breath(b) {
		if (!b) { this.ui.part("breath", null); this.cv = null; return; }
		const p = this.ui.part("breath", `<canvas width="1520" height="440"></canvas><p>Hold ${k("SPACE")} to breathe in, let go to breathe out</p>`); if (!this.cv) { this.cv = p.querySelector("canvas"); this.path = []; }
		const g = this.cv.getContext("2d"), W = 1520, H = 440, X = 420, V = 230, y = v => H - 30 - v * (H - 60), mid = t => { const o = b.t; b.t = t; const m = b.mid; b.t = o; return m; }; g.clearRect(0, 0, W, H);
		g.beginPath(); for (let x = 0; x <= W; x += 16) { g.lineTo(x, y(mid(b.t + (x - X) / V) + b.half)); } for (let x = W; x >= 0; x -= 16) { g.lineTo(x, y(mid(b.t + (x - X) / V) - b.half)); } g.closePath(); g.fillStyle = b.inside ? "rgba(88,214,130,.5)" : "rgba(247,179,43,.4)"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#fff4dc"; g.stroke();
		this.path.push([ b.t, b.y ]); while (this.path.length && this.path[0][0] < b.t - 2) { this.path.shift(); } g.beginPath(); for (const [ t, v ] of this.path) { g.lineTo(X + (t - b.t) * V, y(v)); } g.lineWidth = 10; g.strokeStyle = "#fff"; g.lineJoin = "round"; g.stroke(); g.beginPath(); g.arc(X, y(b.y), 26, 0, 7); g.fillStyle = b.inside ? "#37a565" : "#ef7f24"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#fff"; g.stroke();
		g.fillStyle = "rgba(255,244,220,.25)"; g.fillRect(0, H - 12, W, 12); g.fillStyle = "#f7b32b"; g.fillRect(0, H - 12, W * Math.max(0, b.t) / b.len, 12); if (b.t < 0) { g.fillStyle = "#fff"; g.font = "900 90px sans-serif"; g.textAlign = "center"; g.fillText("Ready", W * 0.66, H * 0.55); }
	}
	card(html, cls = "") { this.ui.part("card", html, `lcard act ${cls}`); }
	after(n, out) { const r = out.r; this.card(`<header><h2>${safe(n.title.split(". ")[0])}</h2><div class="stamp ${out.ok ? "ok" : "no"}">${n.lesson ? out.ok ? "Passed" : "Again" : r.home ? "Home" : "Walked home"}</div></header>${out.notes.map(q => `<div class="nt"><b>${safe(q.text)}</b><span>${chips(q.bars)}</span></div>`).join("")}<footer data-do="go">${k("SPACE")} ${out.ok ? "go on" : "try again"}</footer>`); }
	rank(n, done) { this.card(`<header><h2>${done ? "Promoted" : "Promotion"}: ${n.rank.name}</h2></header>${n.needs.map(([ t, have, need ]) => `<div class="need ${have >= need ? "ok" : "no"}"><b>${t}</b><span>you have ${have}</span><span>needed ${need}</span><i>${have >= need ? "\u2713" : "not yet"}</i></div>`).join("")}<p>${n.late ? "Not this year. You work on it for one more year, and then it comes." : "Years, Skill and Trust are all there. Congratulations!"}</p><footer data-do="go">${k("SPACE")} ${n.late ? "one more year, then the new stripes" : "put on the new stripes"}</footer>`, "rk"); }
	call(c, n) { this.card(`<small>Your call sign</small><h1>${c.call}</h1><p>It means "${n.word}".</p><h3>${safe(n.why)}</h3><footer data-do="go">${k("SPACE")} wear it with pride</footer>`, "cs"); }
	pick(at, name) { const p = this.ui.part("pick", `<h2>Who are you?</h2><div class="who">${Object.values(HEROES).map((h, i) => `<div data-do="hero:${i}">${h.first} ${h.last}</div>`).join("")}</div><label>Or your own name <input maxlength="16" autocomplete="off" spellcheck="false" aria-label="Your own name"></label><footer><span>${k("\u2190")}${k("\u2192")} choose</span><span data-do="go">${k("ENTER")} begin at 22</span><span>${k("N")} type a name</span></footer><small>The name stays on this computer.</small>`, "pick act"); [ ...p.querySelectorAll(".who div") ].forEach((e, i) => { e.className = i === at ? "on" : ""; }); void name; return p.querySelector("input"); }
	end(c) { this.card(`<small>End of chapter 3</small><h1>${safe(c.call || c.first)}</h1><p>${RANKS[c.rank].name}, ${c.age}. ${c.place ? `Two hard years at ${PLACES[c.place].name}.` : ""}</p><h3>The next chapters are being written.</h3><footer data-do="go">${k("SPACE")} back to the title</footer>`, "cs"); }
}
