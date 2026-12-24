// Medals, best results and the small things you earn with them. Kept in this browser only.
export const PAINTS = [ { name: "Factory grey", hex: "#ffffff", at: 0 }, { name: "Sky blue", hex: "#8fc3f2", at: 2 }, { name: "Desert sand", hex: "#eec48c", at: 6 }, { name: "Marigold", hex: "#ffc25a", at: 10 } ];
export const HELMETS = [ { name: "White helmet", hex: "#f3f3ee", at: 0 }, { name: "Red helmet", hex: "#d8432f", at: 1 }, { name: "Peacock helmet", hex: "#17818a", at: 5 }, { name: "Gold helmet", hex: "#f2c230", at: 8 } ];
export const SMOKES = [ { name: "Classic smoke", hex: [ "#ff8a24", "#ffffff", "#35b35a" ], at: 0 }, { name: "Festival smoke", hex: [ "#ff4f9a", "#ffd83a", "#3aa0ff" ], at: 4 } ];
const read = () => { try { return JSON.parse(localStorage.getItem("sky.marks")) || {}; } catch { return {}; } };
export class Marks {
	constructor() { const d = read(); this.best = d.best || {}; this.pick = { paint: 0, helmet: 0, smoke: 0, ...d.pick }; this.fix(); }
	// Gold counts three, silver two, bronze one.
	get stars() { return Object.values(this.best).reduce((a, b) => a + (b.medal || 0), 0); }
	fix() { for (const [ k, l ] of [ [ "paint", PAINTS ], [ "helmet", HELMETS ], [ "smoke", SMOKES ] ]) { if (!l[this.pick[k]] || l[this.pick[k]].at > this.stars) { this.pick[k] = 0; } } }
	save() { try { localStorage.setItem("sky.marks", JSON.stringify({ best: this.best, pick: this.pick })); } catch { /* private window: fine, only this visit counts */ } }
	next(kind) { const l = { paint: PAINTS, helmet: HELMETS, smoke: SMOKES }[kind]; do { this.pick[kind] = (this.pick[kind] + 1) % l.length; } while (l[this.pick[kind]].at > this.stars); this.save(); return l[this.pick[kind]]; }
	get paint() { return PAINTS[this.pick.paint]; } get helmet() { return HELMETS[this.pick.helmet]; } get smoke() { return SMOKES[this.pick.smoke]; }
	// Returns what is new: a better medal, a better result, things you just earned.
	add(id, r) {
		const old = this.best[id] || {}, before = this.stars, better = old.best === undefined || (r.low ? r.best < old.best : r.best > old.best), out = { record: false, gifts: [] }; if (!r.home) { return out; }
		if (better) { out.record = old.best !== undefined; } this.best[id] = { best: better ? r.best : old.best, medal: Math.max(old.medal || 0, r.medal), unit: r.unit }; const now = this.stars; for (const g of [ ...PAINTS, ...HELMETS, ...SMOKES ]) { if (g.at > before && g.at <= now) { out.gifts.push(g.name); } } this.save(); return out;
	}
}
