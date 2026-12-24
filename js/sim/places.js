// The places of the missions: a desert canyon, a sea with islands, peaks above the clouds, a pass in the snow, a city at night, a valley under water. Only heights and the way through. No drawing here.
// Forward is minus z, right is plus x, the same as in the valley.
import { clamp } from "./rng.js";
import { noise2, smooth } from "./world.js";

// A way through a place: a smooth line that starts somewhere and ends somewhere else.
export function route(pts, step = 20) {
	const fine = [], P = i => pts[clamp(i, 0, pts.length - 1)]; for (let i = 0; i < pts.length - 1; i++) { const [ a, b, c, d ] = [ P(i - 1), P(i), P(i + 1), P(i + 2) ]; for (let j = 0; j < 60; j++) { const t = j / 60; fine.push([ 0, 1 ].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } } fine.push(pts[pts.length - 1]);
	const len = [ 0 ]; for (let i = 1; i < fine.length; i++) { len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1])); }
	const total = len[len.length - 1], n = Math.round(total / step), dots = []; for (let i = 0, k = 0; i <= n; i++) { const s = i / n * total; while (k < len.length - 2 && len[k + 1] < s) { k++; } const u = (s - len[k]) / (len[k + 1] - len[k]); dots.push({ s, x: fine[k][0] + (fine[k + 1][0] - fine[k][0]) * u, z: fine[k][1] + (fine[k + 1][1] - fine[k][1]) * u }); }
	dots.forEach((p, i) => { const a = dots[Math.max(0, i - 1)], b = dots[Math.min(n, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z); p.dx = (b.x - a.x) / d; p.dz = (b.z - a.z) / d; p.h = Math.atan2(p.dx, -p.dz); });
	const at = s => { const v = clamp(s / total, 0, 1) * n, i = Math.min(n - 1, Math.floor(v)), u = v - i, a = dots[i], b = dots[i + 1], m = k => a[k] + (b[k] - a[k]) * u; let dh = b.h - a.h; if (dh > 3) { dh -= 6.2832; } if (dh < -3) { dh += 6.2832; } return { s, x: m("x"), z: m("z"), dx: m("dx"), dz: m("dz"), h: a.h + dh * u }; };
	return { dots, total, at, beside(s, lat) { const p = at(s); return { x: p.x - p.dz * lat, z: p.z + p.dx * lat, p }; },
		// Where am I along the way? Looks near the last place first.
		follow(x, z, last) { let best = 1e18, k = 0; const c = Math.round(clamp(last / total, 0, 1) * n); for (let i = Math.max(0, c - 14); i <= Math.min(n, c + 24); i++) { const p = dots[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; k = i; } } const p = dots[k], vx = x - p.x, vz = z - p.z; return { s: p.s + vx * p.dx + vz * p.dz, lat: -vx * p.dz + vz * p.dx }; } };
}
// A field of heights with soft values in between. water: nothing is lower than this for a pilot.
function field({ x0, z0, cell, nx, nz }, make, water = -1e9) {
	const H = new Float32Array(nx * nz); for (let j = 0, k = 0; j < nz; j++) { for (let i = 0; i < nx; i++, k++) { H[k] = make(x0 + i * cell, z0 + j * cell, k); } }
	const land = (x, z) => { const u = clamp((x - x0) / cell, 0, nx - 1.001), v = clamp((z - z0) / cell, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + nx] * (1 - a) + H[k + nx + 1] * a) * b; };
	return { x0, z0, cell, nx, nz, H, land, ground: (x, z) => Math.max(land(x, z), water) };
}
// For every point of a grid: how far away the way is, and which dot of it is nearest. R: how many cells to look.
function lane(way, g, R) {
	const near = new Float32Array(g.nx * g.nz).fill(1e9), at = new Uint16Array(g.nx * g.nz);
	way.dots.forEach((p, i) => { const ci = Math.round((p.x - g.x0) / g.cell), cj = Math.round((p.z - g.z0) / g.cell); for (let j = Math.max(0, cj - R); j <= Math.min(g.nz - 1, cj + R); j++) { for (let k = Math.max(0, ci - R); k <= Math.min(g.nx - 1, ci + R); k++) { const d = Math.hypot(g.x0 + k * g.cell - p.x, g.z0 + j * g.cell - p.z), q = j * g.nx + k; if (d < near[q]) { near[q] = d; at[q] = i; } } } });
	return { near, at };
}
const ridge = (x, z, s) => 1 - Math.abs(2 * noise2(x / s, z / s) - 1);

// ---------- Desert: a dry gorge that winds between table hills, old walls, and a fort at the end.
export const ARCH = 46, SLIT = 11, WALL = 104;          // underside of a stone arch, width of a gap, height of the rock curtains
function desert() {
	const way = route([ [ 0, 4300 ], [ 0, 3500 ], [ 120, 2700 ], [ 640, 1960 ], [ 1460, 1620 ], [ 2140, 1080 ], [ 2280, 240 ], [ 1840, -480 ], [ 1020, -760 ], [ 260, -1180 ], [ -260, -1880 ], [ -220, -2740 ], [ 320, -3400 ], [ 1160, -3620 ], [ 2000, -3560 ] ]), T = way.total;
	// The things to fly through. kind: arch (go under), slit (fly on the wing's edge), fall (rocks come down).
	const gates = [ [ 0.105, "arch" ], [ 0.185, "slit" ], [ 0.275, "arch" ], [ 0.345, "slit" ], [ 0.41, "arch" ], [ 0.6, "slit" ], [ 0.67, "arch" ], [ 0.735, "slit" ], [ 0.815, "arch" ], [ 0.875, "slit" ] ].map(([ u, kind ], i) => ({ s: Math.round(u * T), kind, lat: kind === "slit" ? [ -20, 24, -26, 18, 0 ][(i >> 1) % 5] : 0 }));
	const g = { x0: -1500, z0: -4900, cell: 16, nx: 320, nz: 606 }, { near, at } = lane(way, g, 46);
	const wide = s => { let w = 56 + 34 * noise2(s / 420, 3.3); for (const q of gates) { w += (54 - w) * smooth(150, 40, Math.abs(s - q.s)); } w += 260 * smooth(T - 1050, T - 520, s) + 60 * smooth(500, 100, s); return w; };
	const f = field(g, (x, z, k) => {
		const d = Math.min(near[k], 740), p = way.dots[at[k]], w = wide(p.s), n = noise2(x / 90, z / 90), m = noise2(x / 420 + 7, z / 420), e = d + (n - 0.5) * 26;
		// Steps in the wall, a high plain, and table hills on top.
		const u = smooth(w, w + 30, e) * 0.52 + smooth(w + 34, w + 70, e) * 0.4 + smooth(w + 90, w + 260, e) * 0.08, top = 142 + 46 * m, table = 150 * smooth(0.58, 0.68, noise2(x / 520 + 31, z / 520 + 4)) * smooth(w + 190, w + 330, d);
		return u * top + table + n * 5 * (1 - u) + noise2(x / 34, z / 34) * 5 * u;
	});
	return { ...f, name: "desert", theme: "desert", way, gates, wide, roof: 620, edge: 1e9, line: 68 };
}
// ---------- Sea: islands with cliffs and beaches, a harbour, a lighthouse.
export const LIGHT = { x: 0, z: -900 }, HARBOUR = { x: -1250, z: 850 };
function sea() {
	const isles = [ [ 0, -900, 170, 34, 0 ], [ -1250, 850, 620, 90, 0.2 ], [ 1500, 500, 420, 190, 1 ], [ 1180, -640, 210, 150, 1 ], [ 760, 1450, 260, 175, 1 ], [ -1050, -950, 330, 210, 1 ], [ -1680, -260, 200, 160, 1 ], [ 420, -2050, 360, 200, 1 ], [ 2300, -900, 380, 230, 1 ], [ -2350, 60, 380, 190, 0.8 ], [ 180, 2500, 420, 160, 0.9 ], [ -900, -2350, 300, 220, 1 ], [ 2150, 1700, 330, 190, 1 ], [ 640, 220, 120, 110, 1 ] ];
	const f = field({ x0: -3600, z0: -3600, cell: 20, nx: 361, nz: 361 }, (x, z) => {
		let h = -26; const wob = (noise2(x / 150, z / 150) - 0.5) * 0.55 + (noise2(x / 46 + 5, z / 46) - 0.5) * 0.2;
		for (const [ ix, iz, r, top, steep ] of isles) { const d = Math.hypot(x - ix, z - iz) / r + wob; if (d > 1.5) { continue; } const beach = 7 * smooth(1.12, 0.84, d) - 26 * smooth(0.96, 1.3, d), hill = top * (steep > 0.5 ? smooth(0.86, 0.6, d) * (0.62 + 0.55 * ridge(x, z, 170)) : smooth(0.8, 0.1, d) * (0.5 + 0.6 * noise2(x / 190, z / 190))); h = Math.max(h, beach + hill); }
		return h;
	}, 0);
	return { ...f, name: "sea", isles, roof: 560, edge: 2700, water: true };
}
// ---------- Peaks: only the tops look out of the clouds. Flying into the cloud makes you blind, it does not hurt.
function peaks() {
	const tops = [ [ 0, -1500, 620, 640 ], [ 950, -500, 430, 420 ], [ -980, -300, 470, 520 ], [ 500, 900, 400, 380 ], [ -650, 1250, 460, 470 ], [ 1700, 700, 520, 600 ], [ -1900, 500, 560, 620 ], [ 1500, -1700, 560, 640 ], [ -1500, -1600, 520, 560 ], [ 100, 2300, 620, 680 ], [ 2600, -500, 700, 760 ], [ -2800, -700, 700, 780 ], [ -400, -3000, 760, 820 ], [ 1900, 2300, 640, 720 ], [ -2000, 2300, 680, 740 ] ];
	const f = field({ x0: -3700, z0: -3700, cell: 20, nx: 371, nz: 371 }, (x, z) => {
		let h = -220 + 170 * noise2(x / 520, z / 520); const wx = x + (noise2(x / 260, z / 260) - 0.5) * 220, wz = z + (noise2(x / 260 + 9, z / 260) - 0.5) * 220;
		for (const [ px, pz, r, top ] of tops) { const dx = wx - px, dz = wz - pz, d = Math.hypot(dx, dz) / r; if (d > 1.7) { continue; } const arm = 0.5 + 0.5 * Math.cos(Math.atan2(dz, dx) * 4 + px * 0.01), k = Math.max(0, 1 - d * (1.02 - 0.3 * arm)); h = Math.max(h, -220 + (top + 220) * Math.pow(k, 1.18) + 60 * k * ridge(x, z, 120)); }
		return h;
	}, 0);
	return { ...f, name: "peaks", roof: 860, edge: 2500, cloud: true };
}
// ---------- Pass: a long valley of snow between high walls, a frozen river, a monastery, a small airfield behind the pass.
function pass() {
	const way = route([ [ 0, 4600 ], [ 0, 3700 ], [ -260, 2800 ], [ -200, 1900 ], [ 300, 1150 ], [ 760, 400 ], [ 700, -500 ], [ 200, -1200 ], [ -300, -1950 ], [ -260, -2900 ], [ 120, -3700 ], [ 160, -4700 ] ]), T = way.total, wide = s => 138 + 40 * noise2(s / 700, 2.7) + 120 * smooth(T - 1500, T - 700, s);
	const g = { x0: -1500, z0: -5700, cell: 20, nx: 176, nz: 560 }, { near, at } = lane(way, g, 50), shelf = way.beside(3560, wide(3560) + 70), f = field(g, (x, z, k) => {
		const d = Math.min(near[k], 980), w = wide(way.dots[at[k]].s), e = d + (noise2(x / 130, z / 130) - 0.5) * 60, r = ridge(x + 300, z, 260), up = Math.max(0, e - w);
		const h = noise2(x / 110, z / 110) * 9 * smooth(40, 120, d) + up * (0.55 + 0.5 * r) * smooth(0, 90, up) * smooth(1500, 200, up) + 70 * smooth(20, 90, up) + r * 90 * smooth(120, 420, up) + noise2(x / 45, z / 45) * 9 * smooth(0, 60, up);
		// A flat rock shelf for the monastery.
		const q = Math.hypot(x - shelf.x, z - shelf.z) + (noise2(x / 40, z / 40) - 0.5) * 26, k2 = smooth(128, 84, q); return h + (104 - h) * k2;
	});
	return { ...f, name: "pass", shelf, way, wide, roof: 420, edge: 1e9 };
}
// ---------- City at night: open sea, a big bridge, a street between high houses, a bay, and a runway on a strip of land in the water.
export const DECK = [ 54, 64 ];                        // the road of the bridge: from this height to that height
function city() {
	const way = route([ [ 0, 4700 ], [ 0, 3700 ], [ 160, 2900 ], [ 520, 2100 ], [ 900, 1250 ], [ 720, 400 ], [ 120, -300 ], [ -300, -1050 ], [ -300, -1900 ], [ -300, -2700 ], [ -300, -3500 ], [ -300, -4300 ] ]), T = way.total, R0 = T - 1550, R1 = T - 250, bridge = 2050, street = [ 2550, 5350 ];
	const wide = s => 150 - 58 * smooth(1500, 1950, s) - 14 * smooth(2150, 2550, s) + 80 * smooth(5250, 5700, s) - 88 * smooth(R0 - 900, R0 - 200, s);
	const g = { x0: -2600, z0: -5600, cell: 20, nx: 270, nz: 520 }, { near } = lane(way, g, 46);
	const f = field(g, (x, z) => {
		const n = noise2(x / 160, z / 160), shore = 2330 + (noise2(x / 300, 4) - 0.5) * 320, bay = -780 + (noise2(x / 280, 9) - 0.5) * 260, town = smooth(shore + 30, shore - 40, z) * smooth(bay - 40, bay + 30, z), strip = smooth(112, 84, Math.abs(x + 300) + (n - 0.5) * 20) * smooth(way.at(R0).z + 130, way.at(R0).z + 90, z) * smooth(-4560, -4500, z);
		// Far shores with hills, so that the bay is not endless.
		const far = smooth(1250, 1700, Math.abs(x + 200) + (n - 0.5) * 260) * smooth(shore + 200, shore - 200, z); return -24 + 30 * Math.max(town, strip) + far * (40 + 190 * ridge(x + 500, z, 420));
	}, 0);
	// Towers that stand in the way, with red lamps.
	const towers = [ [ 2950, 22 ], [ 3650, -24 ], [ 4420, 20 ], [ 5180, -18 ] ].map(([ s, lat ]) => { const b = way.beside(s, lat); return { s, lat, r: 15, x: b.x, z: b.z, h: b.p.h, top: 236 }; });
	return { ...f, name: "city", way, wide, off: (x, z) => near[clamp(Math.round((z - g.z0) / g.cell), 0, g.nz - 1) * g.nx + clamp(Math.round((x - g.x0) / g.cell), 0, g.nx - 1)], towers, bridge, street, runway: [ R0, R1 ], roof: 176, edge: 1e9, water: true };
}
// ---------- Flood: a wide green valley under brown water. Only roofs and trees look out.
export const WIRE = [ 40, 52 ];                       // the lines between two poles hang between these heights
function flood() {
	const way = route([ [ 0, 3700 ], [ 0, 2900 ], [ 240, 2200 ], [ 700, 1550 ], [ 760, 750 ], [ 330, 50 ], [ -280, -500 ], [ -520, -1200 ], [ -240, -1950 ], [ 240, -2600 ], [ 300, -3500 ] ]), wide = s => 150 + 30 * noise2(s / 600, 6.1);
	const g = { x0: -1900, z0: -4300, cell: 20, nx: 200, nz: 430 }, { near, at } = lane(way, g, 50);
	// The roofs with people. The last one is a raft. poles: electric lines from one side to the other.
	const roofs = [ [ 760, 26 ], [ 1230, -26 ], [ 1700, 10 ], [ 2200, 44 ], [ 2730, -8 ], [ 3240, -44 ], [ 3730, 12 ], [ 4220, -14 ], [ 4710, 30 ], [ 5240, -20 ] ].map(([ s, lat ], i) => { const b = way.beside(s, lat); return { id: i, s, lat, x: b.x, z: b.z, h: b.p.h, y: i === 9 ? 1.6 : 9.4 }; }), poles = [ 1480, 2470, 3960, 4960 ];
	const f = field(g, (x, z, k) => {
		const d = Math.min(near[k], 990), w = wide(way.dots[at[k]].s), e = d + (noise2(x / 140, z / 140) - 0.5) * 90, up = Math.max(0, e - w - 20), r = ridge(x + 900, z, 330); let h = -9 + 5 * noise2(x / 70, z / 70) + up * (0.3 + 0.42 * r) * smooth(0, 120, up) * smooth(1700, 200, up) + 8 * smooth(0, 60, up) + 60 * r * smooth(160, 460, up);
		return h;
	}, 0);
	return { ...f, name: "flood", way, wide, roofs, poles, roof: 260, edge: 1e9, water: true };
}
// ---------- Dunes: a wide open desert in the evening. Long waves of sand, table hills far away, old ruins.
function dunes() {
	const way = route([ [ 0, 7000 ], [ 0, 5800 ], [ 180, 4500 ], [ 420, 3200 ], [ 300, 1900 ], [ -60, 600 ], [ -320, -700 ], [ -260, -2100 ], [ 40, -3500 ], [ 260, -4900 ], [ 200, -6300 ], [ 120, -7600 ] ]), wide = () => 300, g = { x0: -2100, z0: -8300, cell: 30, nx: 141, nz: 530 }, { near } = lane(way, g, 40);
	const f = field(g, (x, z, k) => {
		const d = Math.min(near[k], 1190), u = (x * 0.5 + z + 60 * noise2(x / 240, z / 240)) / 210, w = u - Math.floor(u), wave = w < 0.72 ? smooth(0, 0.72, w) : 1 - smooth(0.72, 1, w), n = noise2(x / 420 + 11, z / 420);
		const table = smooth(0.56, 0.64, noise2(x / 560 + 21, z / 560 + 8)) * smooth(480, 760, d), tower = smooth(0.74, 0.8, noise2(x / 170 + 3, z / 170)) * smooth(260, 340, d); return wave * (7 + 15 * n) * (1 - table) + 12 * n + table * (120 + 90 * n) + tower * 70 * (1 - table) + 8 * noise2(x / 60, z / 60) * table;
	}); return { ...f, name: "dunes", way, wide, roof: 330, edge: 1e9 };
}
// ---------- Mist: open sea in the morning fog. Low rocks between the harbour ship and the lost boat, and some high needles.
export const BUOY = { x: -420, z: 760 }, LOST = { x: 880, z: -760 }, PORT = { x: -1050, z: -520 };
// side: the free water is on this side of the rock. road: where a good light would lie.
export const REEF = [ [ 370, 14, 56, -1 ], [ 790, -20, 58, 1 ], [ 1210, 18, 60, -1 ], [ 1590, -16, 52, 1 ] ].map(([ u, v, r, side ]) => { const d = Math.hypot(LOST.x - PORT.x, LOST.z - PORT.z), ux = (LOST.x - PORT.x) / d, uz = (LOST.z - PORT.z) / d, at = l => ({ x: PORT.x + ux * u - uz * l, z: PORT.z + uz * u + ux * l }); return { ...at(v), r, road: at(v + side * (r + 56)) }; });
function mist() {
	const needles = [ [ -20, 1330, 48, 150 ], [ -440, 1180, 40, 105 ], [ -90, 90, 46, 140 ], [ 290, 330, 58, 185 ], [ 420, -330, 40, 100 ], [ -900, 350, 60, 130 ], [ 1250, -60, 80, 190 ], [ -250, -1250, 90, 210 ], [ 560, -1500, 75, 170 ], [ -1650, -950, 110, 230 ], [ 1500, 900, 100, 220 ], [ -1500, 1000, 120, 240 ], [ 700, 1450, 80, 180 ] ], f = field({ x0: -2600, z0: -2600, cell: 13, nx: 401, nz: 401 }, (x, z) => {
		const n = noise2(x / 46, z / 46) - 0.5, m = noise2(x / 15, z / 15) - 0.5; let h = -28; for (const q of REEF) { const d = Math.hypot(x - q.x, z - q.z) / q.r + n * 0.5; if (d < 1.4) { h = Math.max(h, -28 + 36 * smooth(1.25, 0.62, d) + 7 * m * smooth(1, 0.6, d) + 9 * smooth(0.45, 0.1, d)); } }
		for (const [ a, b, r, top ] of needles) { const d = Math.hypot(x - a, z - b) / r + n * 0.4; if (d < 1.6) { h = Math.max(h, -28 + 34 * smooth(1.5, 0.95, d) + top * smooth(1, 0.35, d) + 22 * m * smooth(1, 0.6, d)); } } return h;
	}, 0); return { ...f, name: "mist", needles, roof: 420, edge: 1900, water: true };
}
// ---------- Tea hills: a wide green valley, three hills across it with one low gap each, columns of warm air, and a grass strip at the end.
function tea() {
	const way = route([ [ 0, 5200 ], [ 0, 4300 ], [ 220, 3300 ], [ 640, 2300 ], [ 720, 1200 ], [ 340, 200 ], [ -160, -700 ], [ -260, -1700 ], [ 60, -2700 ], [ 420, -3600 ], [ 500, -4700 ], [ 500, -5700 ] ]), T = way.total, wide = () => 230, g = { x0: -1500, z0: -6300, cell: 20, nx: 186, nz: 591 }, { near, at } = lane(way, g, 48);
	const R0 = T - 1900, R1 = R0 + 1250, ridges = [ [ 2350, 110, 215 ], [ 4550, -120, 200 ], [ 6500, 95, 165 ] ].map(([ s, lat, top ]) => ({ s, lat, top })), lifts = [ [ 1250, -140 ], [ 2000, 130 ], [ 3250, 145 ], [ 4180, -140 ], [ 5400, 120 ], [ 6060, -130 ] ].map(([ s, lat ]) => ({ s, lat, ...way.beside(s, lat) })), colds = [ [ 1640, 10 ], [ 2800, 70 ], [ 3700, 0 ], [ 5000, 30 ], [ 5740, -20 ] ].map(([ s, lat ]) => ({ s, lat, ...way.beside(s, lat) }));
	const f = field(g, (x, z, k) => {
		const d = Math.min(near[k], 940), p = way.dots[at[k]], lat = d * Math.sign(-(x - p.x) * p.dz + (z - p.z) * p.dx || 1), n = noise2(x / 260, z / 260), m = noise2(x / 620 + 5, z / 620), flat = smooth(R0 - 700, R0 - 200, p.s) * smooth(220, 90, d);
		let h = 4 + 16 * n + smooth(190, 640, d) * (110 + 170 * m) + smooth(120, 400, d) * 26 * noise2(x / 120, z / 120); for (const q of ridges) { const gap = smooth(45, 125, Math.abs(lat - q.lat)); h += (q.top - 26 * n) * Math.exp(-(((p.s - q.s) / 150) ** 2)) * (0.3 + 0.7 * gap) * smooth(900, 500, d); }
		return h * (1 - flat) + 6 * flat;
	}); return { ...f, name: "tea", theme: "tea", way, wide, ridges, lifts, colds, runway: [ R0, R1 ], last: 4900, roof: 760, edge: 1e9 };
}
// ---------- Border: a wide river at night. Our side is on the right, with villages. The other side is Velmora.
function border() {
	const way = route([ [ 0, 9800 ], [ 0, 8600 ], [ 260, 7000 ], [ -160, 5400 ], [ -420, 3800 ], [ 60, 2200 ], [ 520, 600 ], [ 300, -1000 ], [ -240, -2600 ], [ -480, -4200 ], [ 40, -5800 ], [ 460, -7400 ], [ 200, -9200 ], [ 200, -10400 ] ]), wide = () => 1200, g = { x0: -2100, z0: -10700, cell: 30, nx: 141, nz: 701 }, { near, at } = lane(way, g, 46);
	const f = field(g, (x, z, k) => { const d = Math.min(near[k], 1370), p = way.dots[at[k]], right = -(x - p.x) * p.dz + (z - p.z) * p.dx > 0, n = noise2(x / 380, z / 380), m = noise2(x / 130 + 4, z / 130); return 1 + smooth(74, 140, d) * (5 + 14 * n + 5 * m) + smooth(right ? 620 : 260, right ? 1250 : 800, d) * (70 + 170 * noise2(x / 520 + 9, z / 520)) * (0.6 + 0.4 * ridge(x, z, 240)); });
	return { ...f, name: "border", theme: "moon", way, wide, roof: 780, edge: 1e9 };
}
// ---------- High: nothing but clouds, and towers of clouds left and right of the way.
function high() { const f = field({ x0: -4000, z0: -30000, cell: 2000, nx: 5, nz: 18 }, () => -220, 0); return { ...f, name: "high", way: route([ [ 0, 0 ], [ 0, -9000 ], [ 0, -18000 ], [ 0, -27000 ] ], 100), roof: 760, edge: 1e9, cloud: true }; }
const MAKE = { desert, sea, peaks, pass, city, flood, dunes, mist, tea, border, high }, made = {};
export const place = id => made[id] ||= MAKE[id]();
