// Draws the ground jobs on a sheet of paper over the scene. Only draws; js/sim/jobs decides.
import { HIGH, LONG } from "./sim/jobs/map.js";

const k = s => `<kbd>${s}</kbd>`, KEY = { up: "\u2191", down: "\u2193", left: "\u2190", right: "\u2192", fire: "SPACE" }, FONT = "\"Arial Rounded MT Bold\", \"Trebuchet MS\", sans-serif";
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
// A shape with an uneven edge, always the same for the same place.
const blob = (g, x, y, r, n) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, q = r * (1 + 0.07 * Math.sin(a * 3 + n) + 0.04 * Math.sin(a * 5 + n * 2.3)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const paper = (g, W, H) => { g.fillStyle = "#f3e6c4"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(120,90,50,.16)"; g.lineWidth = 2; for (let x = 0; x <= W; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y <= H; y += 100) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.fillStyle = "rgba(120,90,50,.10)"; for (const x of [ W / 3, W * 2 / 3 ]) { g.fillRect(x - 3, 0, 6, H); } };

const DRAW = {
	map: { size: [ 1640, 660 ], draw(g, j, W, H) {
		const U = 50, X = x => 70 + x * U, Y = y => H / 2 - y * U; paper(g, W, H); g.lineCap = g.lineJoin = "round";
		g.strokeStyle = "rgba(86,150,190,.5)"; g.lineWidth = 26; g.beginPath(); for (let x = -2; x <= LONG + 2; x += 0.5) { g.lineTo(X(x), Y(1.5 * Math.sin(x * 0.42 + 1) + 0.7 * Math.sin(x * 0.9))); } g.stroke();
		for (const [ i, q ] of j.things.entries()) {
			const x = X(q.x), y = Y(q.y), r = q.r * U; if (q.kind === "hill") { [ 1, 0.74, 0.48, 0.22 ].forEach((u, n) => { blob(g, x, y, r * u, i); g.fillStyle = [ "#dcc08a", "#cfa96b", "#bd8f52", "#f6f0e2" ][n]; g.fill(); g.strokeStyle = q.hit ? "#c0341d" : "#8a5f30"; g.lineWidth = n ? 2.5 : 5; g.stroke(); }); }
			else if (q.kind === "radar") { disc(g, x, y, r); g.fillStyle = q.hit ? "rgba(216,67,47,.4)" : "rgba(216,67,47,.2)"; g.fill(); g.strokeStyle = "#c0341d"; g.lineWidth = 5; g.setLineDash([ 16, 11 ]); g.stroke(); g.setLineDash([]); const a = j.t * 1.6 + i; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + 0.5); g.closePath(); g.fillStyle = "rgba(216,67,47,.35)"; g.fill(); disc(g, x, y, 9); g.fillStyle = "#a02a16"; g.fill(); }
			else { const s = 1 + 0.7 * Math.max(0, 1 - q.t * 3.5), R = r * s; g.fillStyle = "rgba(60,40,20,.22)"; disc(g, x + 14 * s, y + 18 * s, R); g.fill(); disc(g, x, y, R); g.fillStyle = "#fffaf0"; g.fill(); g.strokeStyle = "#2f7f9a"; g.lineWidth = 7; g.stroke(); disc(g, x, y, R * 0.68); g.fillStyle = "#b8702e"; g.fill(); g.strokeStyle = "#d9c9a6"; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(x + R * 1.12, y - R * 0.2, R * 0.3, -1.9, 1.7); g.strokeStyle = "#fffaf0"; g.lineWidth = 15; g.stroke(); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 6; g.beginPath(); g.arc(x, y, R * 0.45, 3.6 + j.t, 4.6 + j.t); g.stroke(); }
		}
		// From the kite of our base to the red cross.
		g.fillStyle = "#1d5a70"; g.beginPath(); g.moveTo(X(0) - 26, Y(0)); g.lineTo(X(0), Y(0) - 32); g.lineTo(X(0) + 26, Y(0)); g.lineTo(X(0), Y(0) + 32); g.fill(); g.strokeStyle = "#c0341d"; g.lineWidth = 12; for (const s of [ -1, 1 ]) { g.beginPath(); g.moveTo(X(LONG) - 22, H / 2 - 22 * s); g.lineTo(X(LONG) + 22, H / 2 + 22 * s); g.stroke(); }
		g.strokeStyle = "#1f4fa8"; g.lineWidth = 9; g.beginPath(); for (const [ x, y ] of j.line) { g.lineTo(X(x), Y(y)); } g.lineTo(X(j.x), Y(j.y)); g.stroke();
		const x = X(j.x), y = Y(j.y); g.save(); g.translate(x, y); g.rotate(-0.95 - j.v * 0.05); g.fillStyle = "rgba(60,40,20,.2)"; g.fillRect(20, 14, 150, 18); g.fillStyle = "#ef7f24"; g.fillRect(34, -10, 130, 20); g.fillStyle = "#ffb067"; g.fillRect(34, -10, 130, 7); g.fillStyle = "#f0d3a0"; g.beginPath(); g.moveTo(0, 0); g.lineTo(36, -10); g.lineTo(36, 10); g.fill(); g.fillStyle = "#1f4fa8"; g.beginPath(); g.moveTo(0, 0); g.lineTo(13, -4); g.lineTo(13, 4); g.fill(); g.fillStyle = "#d8432f"; g.fillRect(164, -10, 20, 20); g.restore();
		if (j.wait > 0) { g.fillStyle = "#1d5a70"; g.font = `900 64px ${FONT}`; g.fillText("Ready", X(1.2), Y(0) - 60); }
	} }
};
export class JobUI {
	constructor(ui) { this.ui = ui; }
	hide() { this.ui.part("sheet", null); this.cv = null; this.id = ""; }
	show(j) {
		const D = DRAW[j.id]; if (this.id !== j.id || !this.cv) { this.id = j.id; const p = this.ui.part("sheet", null) || this.ui.part("sheet", `<canvas width="${D.size[0]}" height="${D.size[1]}"></canvas><p></p>`, `sheet act ${j.id}`); this.cv = p.querySelector("canvas"); this.foot = p.querySelector("p"); this.foot.innerHTML = `<b>${j.M.aim}</b><span>${j.M.keys.map(([ q, t ]) => `${q.map(x => k(KEY[x])).join("")} ${t}`).join(" &nbsp; ")}</span><span class="skip" data-do="skip">${k("X")} skip</span>`; }
		D.draw(this.cv.getContext("2d"), j, D.size[0], D.size[1]);
	}
}
