// The flood: load the big helicopter, then lower the things on a rope. What goes in last comes out first, so load for the last stop first.
import { clamp } from "../rng.js";

export const THINGS = { medicine: "Medicine", rice: "Rice", boat: "Rubber boat", blankets: "Blankets" }, SPOTS = [ { name: "School roof", need: "medicine" }, { name: "Temple hill", need: "rice" }, { name: "Farm", need: "boat" }, { name: "Old mill", need: "blankets" } ];
export const LOADTIME = 24, HOVER = 5.2, WIDE = 0.3;      // seconds to load, seconds above each roof, how near the middle the rope must be (the rope swings from minus one to one)
const THANKS = [ "Grandmother waves with a ladle!", "They dance on the roof. Carefully.", "A goat ate the string. All is well.", "\"Bless you! Do you have pickles?\"" ];
export const flood = {
	id: "flood", keys: [ [ [ "left", "right" ], "choose" ], [ [ "fire" ], "load, let go" ], [ [ "down" ], "take the last one out" ] ], aim: "Last in, first out",
	start(j) {
		const r = j.rng, mix = l => { for (let n = l.length - 1; n > 0; n--) { const k = Math.floor(r.next() * (n + 1)); [ l[n], l[k] ] = [ l[k], l[n] ]; } return l; }; j.stops = mix([ ...SPOTS ]); j.ground = mix(Object.keys(THINGS)); j.hold = []; j.sel = 0; j.part = 0; j.left = LOADTIME; j.at = 0; j.good = 0; j.right = 0; j.pause = 0; j.swap = false; j.wait = 0;
		if (j.stops.slice().reverse().every((s, i) => s.need === j.ground[i])) { j.ground.reverse(); }
	},
	step(j, dt, input, hit) {
		if (j.part === 0) {
			j.left -= dt; j.wait = Math.max(0, j.wait - dt); const n = j.ground.length, d = (hit.right ? 1 : 0) - (hit.left ? 1 : 0); if (n && d) { j.sel = (j.sel + d + n) % n; j.emit("move"); }
			if (hit.fire && n && j.wait <= 0 && j.t > 0.5) { j.hold.push(j.ground.splice(j.sel, 1)[0]); j.sel = clamp(j.sel, 0, Math.max(0, j.ground.length - 1)); j.wait = 0.25; j.emit("filled"); } else if (hit.down && j.hold.length) { j.ground.push(j.hold.pop()); j.sel = j.ground.length - 1; j.emit("move"); }
			// The surprise: the water does not wait. The last two stops change places.
			if (!j.swap && (j.hold.length === 2 || j.left < LOADTIME - 11)) { j.swap = true; j.news = 3.2; const l = j.stops.length; [ j.stops[l - 1], j.stops[l - 2] ] = [ j.stops[l - 2], j.stops[l - 1] ]; j.say("kavya", `The water is faster! ${j.stops[l - 2].name} before ${j.stops[l - 1].name}!`); j.emit("beep2"); } j.news = Math.max(0, (j.news || 0) - dt);
			if (!j.ground.length) { j.pause += dt; if (j.pause > 1.1) { this.go(j); } } else { j.pause = 0; } if (j.left <= 0) { while (j.ground.length) { j.hold.push(j.ground.pop()); } this.go(j); } return;
		}
		// In the air. First the way there, then the rope swings over the roof.
		j.ft += dt; const s = j.stops[j.at]; if (j.ft < 0) { return; } if (!j.dropped) {
			if (!j.told && j.ft >= 0) { j.told = true; if (j.ok) { j.right++; } else { j.say("engine", `${THINGS[s.need]} is behind ${THINGS[j.item].toLowerCase()}! Dig, boys, dig!`); j.emit("wrong"); } }
			j.rope = Math.sin(j.ph + j.ft * j.fast) * (0.95 - 0.25 * Math.min(1, j.ft / HOVER)); const free = j.ok ? 0.5 : 2.2; j.ready = j.ft > free; if (j.ready && hit.fire || j.ft > HOVER + free) { j.dropped = true; j.dt = 0; j.in = Math.abs(j.rope) < WIDE; j.mark = j.rope; (j.marks ||= []).push(j.in); if (j.in) { j.good++; j.emit("ready"); j.thank = THANKS[j.at]; } else { j.emit("spill"); j.thank = "Splash! They fish it out with a broom"; } }
		} else { j.dt += dt; if (j.dt > 1.5) { j.hold.splice(j.hold.indexOf(s.need), 1); if (++j.at >= 4) { j.at = 3; const p = j.good + j.right; j.end(p >= 8 ? 3 : p >= 5 ? 2 : 1, { good: j.good, right: j.right }); } else { this.fly(j); } } }
	},
	go(j) { j.part = 1; j.emit("ready"); this.fly(j); },
	fly(j) { const r = j.rng; j.ft = -1.3; j.told = j.dropped = j.ready = false; j.item = j.hold[j.hold.length - 1]; j.ok = j.item === j.stops[j.at].need; j.ph = r.range(0, 6.28); j.fast = r.range(2.1, 2.9) + j.at * 0.2; j.rope = 0; },
	progress: j => j.part ? 0.4 + 0.15 * j.at : 0.1 * j.hold.length,
	bot(j, k, r) {
		if (j.t < (j.think || 0)) { return {}; } const tap = o => { j.think = j.t + 0.16 + k.late * 0.4; j.up = !j.up; return j.up ? o : {}; };
		if (j.part === 0) {
			if (j.saw !== j.swap) { j.saw = j.swap; j.think = j.t + 1.6 + k.late * 4; j.plan = (j.swap && r.chance(k.late * 0.9) ? [ j.stops[0], j.stops[1], j.stops[3], j.stops[2] ] : j.stops).map(s => s.need).reverse(); if (!j.swap && r.chance(k.slip * 0.8)) { j.plan.reverse(); } return {}; }
			const bad = j.hold.findIndex((q, i) => q !== j.plan[i]); if (bad >= 0) { return tap({ down: true }); } const want = j.plan[j.hold.length]; if (!want) { return {}; } return tap(j.ground[j.sel] === want ? { fire: true } : { right: true });
		}
		if (j.dropped || !j.ready) { return {}; } if (j.aimAt !== j.at) { j.aimAt = j.at; j.after = j.t + 0.4 + k.late; j.miss = r.gauss() * k.noise * 2.6; } return j.t > j.after && Math.abs(j.rope - j.miss) < 0.06 ? { fire: !j.old.fire } : {};
	}
};
