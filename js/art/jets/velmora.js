// The jet of Velmora, a country that does not exist. Our own invention: wings that point forward, two slanted fins, dark red over grey.
import { Builder } from "../kit.js";
import { barrel, both, bubble, frame, moving, mouth, paint, pilots, pipes, rocket, wing } from "../plane.js";

const RED = "#7d2027", DARK = "#4a1418", GREY = "#6c7176", LIGHT = "#8b9196", LINE = "#2e3236", GOLD = "#f2c230";
const plates = paint({ key: "velmora", z: [ -4.6, -2.2, 0.4, 3 ], x: [ 1.9, 3.4 ], wide: 1.4, top: 0.92, low: 1.1, patch: 0.14, rough: 0.46 });
export function makeVelmora(ace = false) {
	const { root, body } = frame(), b = new Builder(), flaps = [], tails = [], C = ace ? "#2f3338" : RED, D = ace ? GOLD : DARK;
	b.add(barrel([ [ -8.1, 0.05, 0.05, 0.05, 1.72, 1 ], [ -6.8, 0.36, 0.32, 0.34, 1.74, 0.95 ], [ -5, 0.6, 0.55, 0.55, 1.8, 0.9 ], [ -2, 0.85, 0.72, 0.62, 1.85, 0.8 ], [ 2.5, 0.95, 0.62, 0.62, 1.85, 0.75 ], [ 6.2, 0.8, 0.5, 0.5, 1.85, 0.85 ] ], -8.1, 6.2, 44), C).add(barrel([ [ -8.12, 0.06, 0.06, 0.06, 1.72, 1 ], [ -7.3, 0.27, 0.23, 0.25, 1.73, 1 ] ], -8.12, -7.3, 8, { k: 1.03 }), LINE);
	both((s, m) => {
		mouth(b, [ [ -3.4, 0.42, 0.5, 0.5, 1.55, 0.6 ], [ 0, 0.5, 0.55, 0.52, 1.6, 0.7 ], [ 6, 0.42, 0.46, 0.46, 1.75, 0.95 ] ], GREY, LINE, { x: s * 1.15, seg: 26 });
		b.add(wing(m([ 0.9, 0.2, 5, 1.95, 0.13 ]), m([ 4.7, -1.9, 0.2, 1.9, 0.04 ]), { blunt: 0.2 }), C).add(wing(m([ 4.7, -1.9, 0.2, 1.9, 0.04 ]), m([ 5, -1.8, -0.5, 1.9, 0.03 ])), D).add(wing([ s * 0.85, 2.9, 5.9, 2.2, 0.08 ], [ s * 1.95, 4.6, 6.4, 4.1, 0.04 ], { up: true }), GREY).add(wing([ s * 1.7, 4.2, 6.28, 3.67, 0.05 ], [ s * 1.95, 4.6, 6.4, 4.1, 0.045 ], { up: true }), D);
		flaps.push(moving(body, D, [ s * 1.4, 1.95, 4.2, s * -0.6 ], [ m([ 0, 0, 0.9, 0, 0.05 ]), m([ 2.4, -0.6, 0.1, 0, 0.03 ]) ])); tails.push(moving(body, C, [ s * 0.75, 1.98, -3.9 ], [ m([ 0, -0.7, 0.7, 0, 0.05 ]), m([ 1.7, 0.4, 0.95, 0.12, 0.025 ]) ])); b.box(0.05, 0.05, 1.2, LIGHT, s * 5, 1.9, -1.4);
	});
	if (ace) { b.box(0.5, 0.03, 7, GOLD, 0, 2.5, 1.6); } body.add(b.mesh(plates));
	const glass = bubble(body, [ [ -5.5, 0.12, 0.08, 2.18 ], [ -4.8, 0.38, 0.42, 2.24 ], [ -4, 0.45, 0.6, 2.3 ], [ -2.9, 0.4, 0.42, 2.38 ] ], [ -4.75, -3.3 ], LINE), crew = pilots(body, [ [ -4.1, 2.08 ] ]); crew.seat(ace ? GOLD : "#8f2a30"); crew.pilot.visible = true;
	for (const s of [ -1, 1 ]) { rocket(body, s * 2.7, 1.6, 0.6, 2.6, 0.09); }
	const fire = pipes(body, [ [ -0.62, 1.8, 5.8 ], [ 0.62, 1.8, 5.8 ] ], { r: 0.42, l: 0.9, hot: 1.1 });
	const api = { kind: "velmora", root, body, glass, tips: [ 5, 1.9, -0.6 ], mid: 1.9, glow: fire.glow, surfaces({ pitch = 0, roll = 0 }) { flaps.forEach((f, i) => { f.rotation.x = (i ? -roll : roll) * 0.4; }); tails.forEach(q => { q.rotation.x = -pitch * 0.3; }); } }; api.glow(0.5, 0); api.surfaces({}); return api;
}
