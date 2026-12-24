// The photo album of a finished career, drawn as one picture.
import { RANKS, STORY } from "./sim/career.js";

const FONT = "\"Arial Rounded MT Bold\", \"Trebuchet MS\", sans-serif", BEST = [ "gift", "last", "callsign", "saturday", "platform", "work", "first", "hard", "refuel", "drop", "patrol", "broken", "storm", "gate", "wing", "bed", "guide", "after3", "wings" ];
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
// Up to 8 photos: the most important ones, shown in the order of the life.
export function pages(c) { const at = q => STORY.findIndex(n => n.id === q); return Object.keys(c.pics).filter(q => at(q) >= 0).sort((a, b) => (BEST.indexOf(a) + 99) % 99 - (BEST.indexOf(b) + 99) % 99).slice(0, 8).sort((a, b) => at(a) - at(b)); }
function lines(g, text, w) { const out = [ "" ]; for (const q of text.split(" ")) { const t = `${out[out.length - 1]} ${q}`.trim(); if (g.measureText(t).width > w && out[out.length - 1]) { out.push(q); } else { out[out.length - 1] = t; } } return out; }
export async function makeAlbum(c, e) {
	const cv = document.createElement("canvas"), W = cv.width = 1680, H = cv.height = 1050, g = cv.getContext("2d"), list = pages(c), pics = await Promise.all(list.map(q => load(c.pics[q].src))), n = list.length, top = Math.ceil(n / 2);
	const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#23505f"); bg.addColorStop(1, "#173743"); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(255,244,220,.035)"; for (let i = 0; i < 1500; i++) { g.fillRect(i * 7919 % W, i * 6421 % H, 2, 2); }
	g.strokeStyle = "rgba(247,179,43,.55)"; g.lineWidth = 3; g.setLineDash([ 14, 12 ]); g.strokeRect(22, 22, W - 44, H - 44); g.setLineDash([]);
	const name = c.call && c.call !== c.first ? `${c.first} \u201c${c.call}\u201d ${c.last}`.trim() : `${c.first} ${c.last}`.trim(); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff4dc"; g.font = `900 62px ${FONT}`; g.fillText(name, W / 2, 98); g.fillStyle = "#f7b32b"; g.font = `800 28px ${FONT}`; g.fillText(`${RANKS[c.rank].name}. From 22 to ${c.age}. ${e.title}`, W / 2, 140);
	const cell = (W - 90) / Math.max(3, top), pw = Math.min(366, cell - 40), ph = pw * 2 / 3;
	list.forEach((q, i) => { const row = i < top ? 0 : 1, m = row ? n - top : top, j = row ? i - top : i, x = W / 2 + (j - (m - 1) / 2) * cell, y = 338 + row * 398, r = [ -0.028, 0.02, -0.014, 0.03, 0.022, -0.02, 0.026, -0.016 ][i]; g.save(); g.translate(x, y); g.rotate(r); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = "#fffaf0"; g.fillRect(-pw / 2 - 12, -ph / 2 - 12, pw + 24, ph + 92); g.shadowColor = "transparent"; if (pics[i]) { g.drawImage(pics[i], -pw / 2, -ph / 2, pw, ph); } g.fillStyle = "#3a2c22"; g.font = `700 20px ${FONT}`; const t = lines(g, c.pics[q].t, pw - 10).slice(0, 2); t.forEach((s, k) => g.fillText(s, 0, ph / 2 + (t.length > 1 ? 30 : 42) + k * 25)); g.fillStyle = "rgba(247,179,43,.75)"; g.fillRect(-46, -ph / 2 - 24, 92, 24); g.restore(); });
	g.fillStyle = "#fff4dc"; g.font = `700 24px ${FONT}`; lines(g, `${e.text} ${e.home}`, W - 260).slice(0, 2).forEach((s, i) => g.fillText(s, W / 2, H - 74 + i * 30)); g.textAlign = "right"; g.fillStyle = "rgba(255,244,220,.5)"; g.font = `800 17px ${FONT}`; g.fillText("Sky Warriors: Himalaya", W - 40, 56); return cv;
}
