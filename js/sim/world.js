// The mountains: one closed valley that starts and ends at the runway. No drawing here.
// Forward is minus z, right is plus x. A heading of 0 looks along minus z; a bigger heading is further right.
import { clamp } from "./rng.js";

const PTS = [ [ 0, 200 ], [ 0, -500 ], [ 0, -1150 ], [ 90, -1750 ], [ 400, -2350 ], [ 330, -2980 ], [ 640, -3560 ], [ 1220, -3900 ], [ 1840, -3640 ], [ 2060, -3000 ], [ 1820, -2300 ], [ 1980, -1640 ], [ 2200, -1000 ], [ 1960, -340 ], [ 2080, 340 ], [ 2220, 1000 ], [ 2060, 1700 ], [ 1560, 2240 ], [ 840, 2420 ], [ 260, 2140 ], [ 20, 1560 ], [ 0, 900 ] ];
export const STEP = 20;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export { smooth };

function curve() {
	const n = PTS.length, fine = [];
	for (let i = 0; i < n; i++) {
		const [ a, b, c, d ] = [ -1, 0, 1, 2 ].map(k => PTS[(i + k + n) % n]);
		for (let j = 0; j < 80; j++) {
			const t = j / 80, f = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
			fine.push([ f(0), f(1) ]);
		}
	}
	fine.push(fine[0]);
	const len = [ 0 ];
	for (let i = 1; i < fine.length; i++) { len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1])); }
	const total = len[len.length - 1], count = Math.round(total / STEP), out = [];
	for (let i = 0, k = 0; i < count; i++) {
		const s = i / count * total;
		while (len[k + 1] < s) { k++; }
		const u = (s - len[k]) / (len[k + 1] - len[k]);
		out.push({ x: fine[k][0] + (fine[k + 1][0] - fine[k][0]) * u, z: fine[k][1] + (fine[k + 1][1] - fine[k][1]) * u });
	}
	out.forEach((p, i) => { const q = out[(i + 1) % count], o = out[(i - 1 + count) % count], d = Math.hypot(q.x - o.x, q.z - o.z); p.dx = (q.x - o.x) / d; p.dz = (q.z - o.z) / d; });
	return { pts: out, total };
}
const C = curve();
export const COURSE = C.pts, L = C.total;
// Where things happen, in metres along the valley.
export const AT = { bridge1: 2500, drones: 3250, missile: L - 5000, bridge2: L - 3500, land: L - 2150 };
export const RUNWAY = { half: 22, z0: 250, z1: -950, start: 200 };

COURSE.forEach((p, i) => {
	const s = p.s = i / COURSE.length * L, home = Math.max(1 - smooth(1190, 1900, s), smooth(L - 2700, L - 1900, s));
	const gorge = smooth(1900, 2300, s) * (1 - smooth(2900, 3300, s)), wide = smooth(AT.missile - 500, AT.missile, s) * (1 - smooth(AT.missile + 1700, AT.missile + 2200, s));
	p.home = home;
	p.w = 150 - 45 * gorge + 60 * wide + 190 * home;
	p.floor = (1 - home) * (28 + 24 * Math.sin(s / 620) + 10 * Math.sin(s / 251));
	p.river = (1 - home) * (58 * Math.sin(s / 330) + 22 * Math.sin(s / 140)) + home * 250;
});

// Repeatable value noise.
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise2(x, y) {
	const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
	return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
const ridge = (x, y) => { let v = 0, a = 0.55, f = 1; for (let k = 0; k < 4; k++) { v += a * (1 - Math.abs(2 * noise2(x * f, y * f) - 1)); a *= 0.48; f *= 2.07; } return v; };

export const RIBS = { from: 3650, to: L - 5350, gap: 460, bend: [ 7450, 8650 ] };   // no ribs in the sharp bend
const ribAt = (s, side) => { const u = ((s - RIBS.from) / RIBS.gap + (side > 0 ? 0 : 0.5)) % 1; return 1 - smooth(26, 78, Math.abs(u - 0.5) * RIBS.gap); };

export const GRID = { x0: -1700, z0: -5300, cell: 22, nx: 265, nz: 415 };
const { x0, z0, cell, nx, nz } = GRID;
export const HEIGHT = new Float32Array(nx * nz), WATER = new Float32Array(nx * nz), NEAR = new Uint16Array(nx * nz);
for (let j = 0, n = 0; j < nz; j++) {
	for (let i = 0; i < nx; i++, n++) {
		const x = x0 + i * cell, z = z0 + j * cell;
		let best = 1e9, bi = 0;
		for (let k = 0; k < COURSE.length; k += 2) { const p = COURSE[k], a = x - p.x, b = z - p.z, e = Math.sqrt(a * a + b * b) - p.w; if (e < best) { best = e; bi = k; } }
		const p = COURSE[bi], u = Math.max(0, best) / 400, up = Math.pow(u, 1.3), lat = (x - p.x) * -p.dz + (z - p.z) * p.dx;
		const rough = (1 - p.home) * 5 * noise2(x / 60, z / 60);
		let h = p.floor * Math.exp(-u * 1.2) + 640 * up / (1 + 0.42 * up) * (0.62 + 0.62 * ridge(x / 900 + 7, z / 900 + 3)) + Math.min(1, u * 1.5) * 110 * (ridge(x / 260, z / 260) - 0.5) + rough;
		// Rock ribs on the sides of the drone valley: a drone can hide behind them. The middle stays free.
		const side = Math.sign(lat), rib = p.s > RIBS.from && p.s < RIBS.to && !(p.s > RIBS.bend[0] && p.s < RIBS.bend[1]) && best < 200 && side * p.river < 25 ? ribAt(p.s, side) : 0;
		if (rib) { h += rib * 92 * smooth(84, 122, Math.abs(lat)) * (1 - smooth(60, 200, best)); }
		const r = Math.abs(lat - p.river); WATER[n] = -1e3;
		if (r < 70 && best < 30) { h += (p.floor - 6 - h) * (1 - smooth(16, 60, r)); if (r < 48) { WATER[n] = p.floor - 1.5; } }
		HEIGHT[n] = h; NEAR[n] = bi;
	}
}
function sample(G, x, z) {
	const u = clamp((x - x0) / cell, 0, nx - 1.001), v = clamp((z - z0) / cell, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, n = j * nx + i;
	return a + b < 1 ? G[n] + (G[n + 1] - G[n]) * a + (G[n + nx] - G[n]) * b : G[n + nx + 1] + (G[n + nx] - G[n + nx + 1]) * (1 - a) + (G[n + 1] - G[n + nx + 1]) * (1 - b);
}
export const land = (x, z) => sample(HEIGHT, x, z);
// Land or river, whichever is higher.
export const ground = (x, z) => Math.max(sample(HEIGHT, x, z), sample(WATER, x, z));

export function at(s) {
	const n = COURSE.length, f = ((s % L + L) % L) / L * n, i = Math.floor(f) % n, j = (i + 1) % n, u = f - Math.floor(f), a = COURSE[i], b = COURSE[j], m = (k => a[k] + (b[k] - a[k]) * u);
	return { x: m("x"), z: m("z"), dx: m("dx"), dz: m("dz"), w: m("w"), floor: m("floor"), river: m("river"), home: m("home"), h: Math.atan2(m("dx"), -m("dz")) };
}
// Point beside the middle of the valley. Right of the flight direction is positive.
export const beside = (s, lat) => { const p = at(s); return { x: p.x - p.dz * lat, z: p.z + p.dx * lat, p }; };
// How far along the valley a point is, searched near the last answer.
export function follow(x, z, last) {
	const n = COURSE.length, c = Math.round(last / L * n);
	let best = 1e12, bi = 0;
	for (let k = -14; k <= 14; k++) { const p = COURSE[((c + k) % n + n) % n], d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < best) { best = d; bi = c + k; } }
	const p = COURSE[(bi + n * 2) % n];
	return { s: bi / n * L + (x - p.x) * p.dx + (z - p.z) * p.dz, lat: (x - p.x) * -p.dz + (z - p.z) * p.dx };
}
export const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
