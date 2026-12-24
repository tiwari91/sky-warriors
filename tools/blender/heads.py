# Sculpts the heads and the hands. Run: Blender -b --factory-startup -P tools/blender/heads.py -- [names | hands]
# A head has its own units: 1 is the head radius, the middle is the head joint. Front is minus z.
# Every face can be happy, shocked, angry or sad, and can blink (morph targets).
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
from glb import Glb
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "models")
SKIN, TOP, HAIR, EYE = 0, .2, .6, 1
MOODS = [ "happy", "shocked", "angry", "sad", "blink" ]
def hexc(h): return np.array([ int(h[i:i + 2], 16) / 255 for i in (1, 3, 5) ], F)

# age: 0 young to 1 old (lines, bags, looser jaw). grey: 0 to 1. beard: "stubble" or "full". part: side of the parting.
DEF = dict(jaw=1.0, cheek=.9, nose=1.0, bridge=1.0, ear=1.0, eye=.82, brow=1.0, lash=False, lip=1.0, chin=1.1, long=1.07, age=0.0, grey=0.0, beard=None, moustache=None, glasses=None, part=1, cloth="#d8463c", ring=False, baby=False)
WOMAN = dict(lash=True, long=1.02, jaw=.90, cheek=.95, nose=.84, chin=.9, brow=.85, lip=1.15, eye=.90, ear=.9)
CAST = {
	"ops": { **WOMAN, "skin": "#b07a53", "hair": "#1a120f", "style": "bun", "cheek": 1.05, "jaw": .93, "age": .35, "glasses": "#5a2f2a" },
	"arjun": dict(skin="#9a6442", hair="#1a1310", style="side", jaw=1.06, chin=1.3, nose=1.12, brow=1.25, beard="stubble"),
	"kavya": { **WOMAN, "skin": "#8c5a3a", "hair": "#17110f", "style": "pony", "jaw": .84, "nose": .9, "eye": .95 },
	"tenzin": dict(skin="#c08a60", hair="#17110f", style="spiky", jaw=1.05, cheek=1.2, nose=.86, bridge=.4, eye=.74, brow=.8, chin=1.0, long=.96),
	"wso": { **WOMAN, "skin": "#a87450", "hair": "#1c1411", "style": "bob", "jaw": .92, "cheek": 1.1, "nose": .78, "chin": .82 },
	"fuel": dict(skin="#a9714b", hair="#2a1c16", style="turban", beard="full", nose=1.2, jaw=1.1, cheek=1.0, brow=1.3, moustache="#2a1c16", cloth="#d8463c", age=.3),
	"engine": dict(skin="#94603f", hair="#8f8b86", style="uncle", nose=1.3, ear=1.2, cheek=1.05, brow=1.3, glasses="#2b2320", moustache="#77726d", age=.85, grey=.0),
	"marshal": dict(skin="#b57d55", hair="#17110f", style="crop", moustache="#17110f", jaw=.98, chin=1.0, nose=1.05, long=1.12),
	"tower": dict(skin="#9a6442", hair="#1a1310", style="wavy", beard="stubble", jaw=.94, nose=1.18, eye=.88, glasses="#3a4a5a", long=1.14),
	"guard": dict(skin="#8c5a3a", hair="#17110f", style="crop", jaw=1.12, cheek=1.2, nose=1.1, lip=1.2, age=.2),
	"hand": dict(skin="#9a6442", hair="#1a1310", style="crop", jaw=.92, cheek=.85, nose=.95, ear=1.25, eye=.9),
}
ADITYA = dict(skin="#a97049", hair="#1b1310", style="wave", jaw=1.0, chin=1.18, nose=1.0, bridge=1.15, brow=1.1, eye=.88, cheek=.9)
TARA = { **WOMAN, "skin": "#b27c55", "hair": "#1d130f", "style": "lowbun", "jaw": .89, "chin": 1.0, "nose": .86, "cheek": .98, "eye": .93, "part": -1 }
CAST.update({
	"aditya1": ADITYA, "aditya2": { **ADITYA, "age": .45, "grey": .35, "moustache": "#2a211d", "jaw": 1.04, "eye": .82 }, "aditya3": { **ADITYA, "age": 1.0, "grey": .85, "moustache": "#7d7873", "jaw": 1.07, "eye": .78, "cheek": 1.0 },
	"tara1": TARA, "tara2": { **TARA, "age": .4, "grey": .22, "eye": .88 }, "tara3": { **TARA, "age": .95, "grey": .8, "eye": .83, "glasses": "#6a4a3a", "jaw": .94 },
	# People of the career: family, friends, teachers.
	"maa": { **WOMAN, "skin": "#a87048", "hair": "#1d1512", "style": "lowbun", "age": .8, "grey": .5, "cheek": 1.15, "jaw": .98, "part": 1 },
	"papa": dict(skin="#a06a45", hair="#1d1512", style="side", age=.95, grey=.75, moustache="#8a857f", nose=1.2, ear=1.15, glasses="#4a3a30", cheek=1.05),
	"teacher": dict(skin="#8f5d3d", hair="#1a1310", style="crop", age=.6, grey=.6, jaw=1.12, chin=1.3, brow=1.4, nose=1.1, moustache="#4a4440"),
	"doctor": { **WOMAN, "skin": "#c08a62", "hair": "#241914", "style": "bob", "age": .5, "grey": .15, "glasses": "#22303a", "nose": .95, "jaw": .9 },
	"naina": { **WOMAN, "skin": "#b8825a", "hair": "#20140f", "style": "long", "nose": .82, "jaw": .86, "eye": .96, "lip": 1.25 },
	"rohan": dict(skin="#a26b46", hair="#1a1210", style="wavy", beard="stubble", jaw=.96, eye=.9, nose=.98, glasses="#3a2c24"),
	"child": dict(WOMAN, skin="#ad754e", hair="#1a120f", style="pony", eye=1.04, baby=True, lash=False, lip=.8, jaw=.86, cheek=1.1, nose=.52, chin=.5, long=.80, brow=.62, ear=.95),
	"rookie": dict(skin="#9c6644", hair="#1a1210", style="spiky", jaw=.9, eye=1.0, ear=1.3, nose=.9, cheek=1.0, chin=.95, long=.96),
})

# ---- the shape of the head ----
def skinlines(p, age):
	"""Lines of age: 0 smooth to 1 deep. The same lines cut the shape and darken the colour."""
	if age <= 0: return np.zeros(len(p), F)
	q = p.copy(); q[:, 0] = np.abs(q[:, 0]); front = smooth(p[:, 2], -.35, -.7); t = 0
	for y, w in ((.52, .52), (.635, .58), (.745, .46)): t = np.maximum(t, np.exp(-((p[:, 1] - y - .03 * np.sin(p[:, 0] * 5 + y * 9)) / .024) ** 2) * smooth(q[:, 0], w, w * .55) * front * .8)
	t = np.maximum(t, smooth(path(q, [ v(.17, -.17, -.93), v(.30, -.33, -.86), v(.36, -.52, -.76) ], [ .02, .03, .02 ]), .035, -.01))
	for a in (-.45, 0, .45): t = np.maximum(t, .8 * smooth(limb(q, (.64, .04, -.68), (.64 + .17 * np.cos(a), .04 + .17 * np.sin(a), -.56), .014, .008), .024, -.004))
	t = np.maximum(t, .7 * smooth(np.abs(egg(q, (.35, -.05, -.80), (.25, .13, .3))), .035, .0) * smooth(p[:, 1], -.10, -.17))
	return np.asarray(t * min(1, age * 1.15), F)
def headshape(o):
	jw, ch, ns, er, cn, br, ag, lo = o["jaw"], o["cheek"], o["nose"], o["ear"], o["chin"], o["bridge"], o["age"], o["long"]
	def f(p, ears=True, lines=True):
		p = p * v(1, 1, 1); p[:, 1] = np.where(p[:, 1] < 0, p[:, 1] / lo, p[:, 1]); q = p.copy(); q[:, 0] = np.abs(q[:, 0])
		t = egg(p, (0, .14, .1), (.87, .92, .94)); t = smin(t, egg(p, (0, -.32, -.16), (.67 * jw, .76, .73)), .32)
		t = smin(t, egg(q, (.47, -.14, -.50), (.21 * ch, .15 * ch, .23)), .22)      # cheekbone
		t = smin(t, limb(q, (.52 * jw, -.52, .02), (.20, -.92, -.56), .17, .13), .20)      # line of the jaw
		t = smin(t, ball(p, (0, -.90, -.60), .165 * cn), .20)
		if o["baby"]: t = smin(t, egg(q, (.40, -.36, -.40), (.42, .40, .44)), .26)      # round cheeks of a child
		if ag > .3: t = smin(t, egg(q, (.40 * jw, -.66, -.40), (.22, .18, .24)), .2 * ag)
		t = smax(t, -egg(q, (.36, .04, -1.03), (.25, .19, .19)), .18); t = smin(t, limb(q, (.16, .29, -.86), (.5, .26, -.68), .045, .04), .15)
		n = smin(limb(p, (0, .12, -.79 - .05 * br), (0, -.17, -.985), .045, .078 * ns), ball(p, (0, -.19, -1.01), .105 * ns), .07); n = smin(n, ball(q, (.105 * ns, -.215, -.905), .068 * ns), .045); t = smin(t, n, .08)
		t = smax(t, -ball(q, (.052 * ns, -.262, -.985), .030), .02)      # nostrils
		t = smin(t, egg(p, (0, -.42, -.84), (.17, .13, .09)), .11); t = smax(t, -egg(p, (0, -.63, -.93), (.2, .05, .07)), .07)
		if ears:
			e = egg(q, (.875, -.04, .1), (.075, .235 * er, .165 * er), rot(0, -.40, .12)); e = smax(e, -egg(q, (.97, -.01, .06), (.07, .16 * er, .095 * er), rot(0, -.40, .12)), .035); e = smin(e, egg(q, (.92, -.05, .10), (.03, .085 * er, .055 * er), rot(0, -.4, .3)), .03); e = smin(e, ball(q, (.865, -.245 * er, .06), .055 * er), .04); t = smin(t, e, .05)
		if lines and ag > 0: t = t + .017 * skinlines(p, ag)
		return t
	return f
SHAPE = {      # mouth: half width, up, down, corners, centre; lid 0 open to 1 shut; lower lid; brow lift, tilt; jaw
	"calm": dict(w=.21, up=.004, dn=.004, co=.055, y=-.455, lid=.24, lo=.10, by=.015, bt=-.035, jaw=0),
	"happy": dict(w=.33, up=.035, dn=.20, co=.13, y=-.43, lid=.20, lo=.34, by=.07, bt=-.06, jaw=.10),
	"shocked": dict(w=.15, up=.10, dn=.20, co=-.01, y=-.50, lid=-.02, lo=.0, by=.19, bt=-.05, jaw=.20),
	"angry": dict(w=.25, up=.06, dn=.07, co=-.07, y=-.47, lid=.36, lo=.22, by=-.10, bt=.13, jaw=.03),
	"sad": dict(w=.17, up=.004, dn=.004, co=-.09, y=-.47, lid=.42, lo=.12, by=.05, bt=-.14, jaw=0),
}
SHAPE["blink"] = dict(SHAPE["calm"], lid=1.0, lo=.16)
def sheet(nx, ny, wrap=False):
	T = []
	for i in range(nx if wrap else nx - 1):
		for j in range(ny - 1): a, b, c, e = i * ny + j, ((i + 1) % nx) * ny + j, ((i + 1) % nx) * ny + j + 1, i * ny + j + 1; T += [ [ a, b, c ], [ a, c, e ] ]
	return np.array(T, int)
def facing(P, T, out):
	"""Turns triangles so that they look along `out`, and gives normals."""
	fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); o_ = out(P) if callable(out) else np.broadcast_to(out, P.shape); bad = np.einsum("ij,ij->i", fn, o_[T[:, 0]]) < 0; T = T.copy(); T[bad] = T[bad][:, ::-1]; fn[bad] *= -1
	N = np.zeros_like(P); [ np.add.at(N, T[:, i], fn) for i in range(3) ]; l = length(N)[:, None]; N = np.where(l > 1e-9, N / np.maximum(l, 1e-9), o_); return N, T
def face(name, o):
	f = headshape(o); skin = hexc(o["skin"]); hairc = hexc(o["hair"]); browc = hairc * (1 - o["grey"] * .6) + v(.62, .60, .58) * o["grey"] * .6; seed = sum(map(ord, name.rstrip("123")))
	pcs = []      # (P, N, T, colour, region, {mood: moved P})
	jawf = lambda P, a: P + np.stack([ 0 * P[:, 0], -a * smooth(P[:, 1], -.42, -.75) * smooth(P[:, 2], .1, -.35), .25 * a * smooth(P[:, 1], -.42, -.75) * smooth(P[:, 2], .1, -.35) ], 1)
	hp = carve(f, (-1.35, -1.35, -1.35), (1.35, 1.25, 1.25), .034, 4600); P = hp[0]; mx = np.stack([ np.abs(P[:, 0]), P[:, 1], P[:, 2] ], 1)
	c = np.broadcast_to(skin, (len(P), 3)).copy()
	for q, r, a in [ ((.45, -.25, -.7), .28, .75), ((0, -.18, -1.05), .16, .8), ((1, -.05, .1), .22, .9), ((0, -.75, -.7), .2, .3) ]: c += (np.exp(-(length(mx - v(*q)) / r) ** 2) * a)[:, None] * v(.065, -.02, -.012)
	c *= (1 - .16 * np.exp(-(length(mx - v(.36, .1, -.85)) / .24) ** 2))[:, None]; c *= shade(f, P, hp[1], (.06, .13, .28), .36)[:, None]; c *= (1 - .30 * skinlines(P, o["age"]))[:, None]
	bd = beardmap(P, o)[:, None]; c = c * (1 - bd) + (hairc * .5 + skin * .35 if o["beard"] == "stubble" else hairc) * bd
	pcs.append((hp[0], hp[1], hp[2], c, SKIN, { m: jawf(P, SHAPE[m]["jaw"]) for m in MOODS }))
	def front(x, y, off, m="calm"):
		a = SHAPE[m]["jaw"]; y0 = y + a * smooth(y, -.42 - a * .5, -.75 - a); zs = np.linspace(-1.4, -.1, 90, dtype=F); n = len(x)
		g = np.stack([ np.repeat(x, 90), np.repeat(y0, 90), np.tile(zs, n) ], 1).astype(F); d = f(g).reshape(n, 90); i = np.argmax(d < off, 1); i = np.maximum(i, 1); d0, d1 = d[np.arange(n), i - 1], d[np.arange(n), i]; u = (d0 - off) / np.maximum(d0 - d1, 1e-6); return np.stack([ x, y, zs[i - 1] + (zs[1] - zs[0]) * u ], 1).astype(F)
	fwd = v(0, 0, -1)
	def soft(maker, T, col, reg, out=None, moods=True):
		P0 = maker("calm"); N, T2 = facing(P0, T, out if out is not None else fwd); pcs.append((P0, N, T2, np.broadcast_to(col, (len(P0), 3)), reg, { m: maker(m) for m in MOODS } if moods else {}))
	if o["beard"] == "full":
		def bush(p): q = p @ norm([ .15, .2, 1 ]); return f(p, False) - (-.05 + beardmask(p) * (.17 + .05 * smooth(p[:, 1], -.6, -1.0) + .016 * np.sin(p[:, 0] * 34 + 3 * noise(p, 5, 2)) + .010 * np.sin(p[:, 0] * 71 + q * 9)))
		bp = carve(bush, (-1.2, -1.5, -1.4), (1.2, .4, .5), .034, 2600); m_ = beardmask(bp[0]); keep = m_[bp[2]].max(1) > .12; T_ = bp[2][keep]; use = np.unique(T_); back = np.full(len(bp[0]), 0); back[use] = np.arange(len(use)); BP = bp[0][use]
		pcs.append((BP, bp[1][use], back[T_], greyed(BP, hairc, o, seed) * (.85 + .25 * clamp(bp[1][use][:, 1] * .5 + .5))[:, None], HAIR, { m: jawf(BP, SHAPE[m]["jaw"]) for m in MOODS }))
	# Eyes
	er = .235 * o["eye"]; ec = v(.345, .045, -.665)
	for k in (1, -1):
		ce = ec * v(k, 1, 1); look = norm([ -k * .02, -.01, -1 ])
		ux = norm(np.cross(look, [ 0, 1, 0 ])); uy = np.cross(ux, look)
		def cap(r, a0, a1, nr, ns, shift=(0, 0)):
			a = np.linspace(a0, a1, nr); t = np.linspace(0, 2 * np.pi, ns, endpoint=False); A, Tt = np.meshgrid(a, t); d = norm3(np.cos(A).ravel()[:, None] * look + (np.sin(A) * np.cos(Tt)).ravel()[:, None] * ux + (np.sin(A) * np.sin(Tt)).ravel()[:, None] * uy + shift[0] * ux + shift[1] * uy); return (ce + d * r).astype(F), d
		norm3 = lambda a: a / np.linalg.norm(a, axis=1)[:, None]
		for r, a0, a1, nr, ns, col, reg, sf in [ (er, 0, 1.75, 9, 20, hexc("#fbf7ef"), EYE, (0, 0)), (er * 1.012, 0, .60, 5, 20, hexc("#4a2a17"), EYE, (0, 0)), (er * 1.020, 0, .33, 3, 16, hexc("#0d0807"), EYE, (0, 0)), (er * 1.032, 0, .125, 2, 10, hexc("#ffffff"), EYE, (.2, .24)) ]:
			P1, d1 = cap(r, a0, a1, nr, ns, sf); T1 = sheet(ns, nr, True); N1, T1 = facing(P1, T1, lambda p: p - ce); col1 = np.broadcast_to(col, (len(P1), 3)).copy()
			if a1 == .60: q = np.tile(np.linspace(0, 1, nr), ns); col1 = col1 * (1.25 - .75 * smooth(q, .72, 1.0))[:, None]
			pcs.append((P1, d1.astype(F), T1, col1, reg, {}))
		# lids: strips on a slightly bigger ball, from the socket down to the edge
		nx, ny = 15, 6; lon = np.linspace(-1.32, 1.32, nx); rl = er * 1.075
		def lid(m, lower=False, edge=False):
			sh = SHAPE[m]; w = np.cos(lon * .93); shut = -.62; opn = .98
			if lower: e = -1.02 + sh["lo"] * .85 ; e = e * w + .10 * (1 - w); base = np.full(nx, -1.45)
			else: e = opn + (shut - opn) * sh["lid"]; e = e * w - .10 * (1 - w) + (0 if m != "angry" else -.10 * k * -np.sin(lon) ) - (0 if m != "sad" else .1 * k * -np.sin(lon)); base = np.full(nx, 1.5)
			def pt(la, r): return (ce + np.stack([ np.cos(la) * np.sin(lon), np.sin(la), -np.cos(la) * np.cos(lon) ], 1) * r).astype(F)
			if edge:      # lash line
				a, r = e, rl * 1.012; q = [ pt(a + .10 * (.5 if not o["lash"] else 1), r), pt(a, r * 1.03), pt(a - .05, r * (1.0 if not o["lash"] else 1.07)) ]; return np.stack(q, 1).reshape(-1, 3)
			return np.stack([ pt(base + (e - base) * t, rl * (1 + .03 * np.sin(t * np.pi))) for t in np.linspace(0, 1, ny) ], 1).reshape(-1, 3)
		soft(lambda m: lid(m), sheet(nx, ny), skin * .84, SKIN, lambda p, ce=ce: p - ce); soft(lambda m: lid(m, True), sheet(nx, ny), skin * .86, SKIN, lambda p, ce=ce: p - ce); soft(lambda m: lid(m, False, True), sheet(nx, 3), hexc("#17100d"), HAIR, lambda p, ce=ce: p - ce)
		# eyebrow
		def brow(m):
			sh = SHAPE[m]; u = np.linspace(0, 1, 9); x = k * (.13 + u * .46); y = .335 + sh["by"] + .06 * np.sin(u * 2.4) - .05 * u + sh["bt"] * (u - .45) * 1.6; th = (.052 if not o["lash"] else .034) * o["brow"] * (np.sin(np.clip(u * 1.1 + .22, 0, 1) * np.pi) * .55 + .45); rows_ = [ front(x, y + th * t, .012 + .035 * (1 - t * t), m) for t in (-1, -.4, .4, 1) ]; return np.stack(rows_, 1).reshape(-1, 3)
		soft(brow, sheet(9, 4), browc, HAIR)
	# Mouth
	nx = 17; uu = np.linspace(-1, 1, nx)
	def edge(m, which): sh = SHAPE[m]; e = np.sqrt(np.maximum(0, 1 - uu * uu)) * .6 + (1 - uu * uu) * .4; return uu * sh["w"], sh["y"] + sh["co"] * uu * uu + (sh["up"] if which else -sh["dn"]) * e
	def patch(a, b, off, ny=5):      # between two heights of the open mouth, 0 bottom, 1 top
		def mk(m):
			x, yu = edge(m, 1); _, yl = edge(m, 0); return np.stack([ front(x * .97, yl + (yu - yl) * (a + (b - a) * t), off, m) for t in np.linspace(0, 1, ny) ], 1).reshape(-1, 3)
		return mk
	soft(patch(0, 1, .006), sheet(nx, 5), hexc("#451310"), SKIN); soft(patch(.02, .36, .011, 3), sheet(nx, 3), hexc("#c9524f"), SKIN); soft(patch(.70, 1, .014, 3), sheet(nx, 3), hexc("#fffaf0"), EYE)
	lipc = skin * v(.80, .62, .60) if not o["lash"] else skin * v(.95, .58, .60)
	def lips(which):
		def mk(m):
			x, y = edge(m, which); sh = SHAPE[m]; th = (.030 if which else .040) * o["lip"] * (1 - .55 * np.abs(uu) ** 3); sg = 1 if which else -1; return np.stack([ front(x * (1 + .04 * abs(t)), y + sg * th * t, h, m) for t, h in ((-.12, .012), (.25, .045), (.75, .035), (1.15, .0)) ], 1).reshape(-1, 3)
		return mk
	soft(lips(1), sheet(nx, 4), lipc, SKIN); soft(lips(0), sheet(nx, 4), lipc * 1.08, SKIN)
	rigid = hair(o, f, hairc, seed)
	# Moving parts are a mesh with moods. Hair, glasses and caps go to the body mesh, held by the head bone.
	hairs = []
	for piece, col, reg in rigid:
		P1, N1, T1 = piece; c1 = np.asarray(col, F) * shade(lambda p: np.minimum(f(p), 9), P1, N1, (.08, .2), .3)[:, None]; hairs.append((P1, N1, T1, c1, reg))
	n = 0; A = [ [], [], [], [], ]; M = { m: [] for m in MOODS }
	for P1, N1, T1, c1, reg, mv in pcs:
		A[0].append(P1); A[1].append(N1); A[2].append(T1 + n); A[3].append(np.concatenate([ clamp(np.asarray(c1, F)), np.full((len(P1), 1), reg, F) ], 1)); n += len(P1)
		for m in MOODS: M[m].append((mv[m] - P1) if m in mv else np.zeros_like(P1))
	A = [ np.concatenate(a) for a in A ]; return (A[0], A[1], A[2], A[3], { m: np.concatenate(a) for m, a in M.items() }), hairs

# ---- hair ----
def beardmask(p, wide=0.0):
	"""Where a beard grows."""
	q = np.abs(p[:, 0]); a = np.arctan2(q, -p[:, 2]); y = p[:, 1]; up = np.interp(a, [ 0, .30, .55, .85, 1.15, 1.35, 1.5 ], [ -.28, -.30, -.42, -.40, -.18, .02, .06 ]) + wide
	m = smooth(y, up + .05, up - .07) * smooth(a, 1.56, 1.42) * smooth(y, -1.12, -1.0 + .3 * smooth(p[:, 2], -.5, 0)); hole = np.sqrt((q / .30) ** 2 + ((y + .465) / .115) ** 2); return m * smooth(hole, .92, 1.15) * smooth(np.sqrt((q / .2) ** 2 + ((y + .22) / .13) ** 2), .9, 1.1)
def beardmap(p, o): return np.zeros(len(p), F) if not o["beard"] else beardmask(p) * (.42 if o["beard"] == "stubble" else .9)
def greyed(P, col, o, seed):
	g = o["grey"]; k = clamp(g * 1.35 - .25 + .28 * noise(P, 7, seed + 9) + .10 * np.sin(P[:, 0] * 45 + P[:, 2] * 30) + .35 * smooth(P[:, 1], .5, .0)) * (g > 0); return col * (1 - k)[:, None] + v(.66, .645, .625) * k[:, None]
MEN = ([ 0, .35, .62, .95, 1.16, 1.24, 1.42, 1.50, 1.95, 2.15, 2.5, 3.2 ], [ .60, .60, .68, .42, .20, -.16, -.16, .27, .27, -.20, -.52, -.60 ])
WOM = ([ 0, .5, .9, 1.2, 1.4, 1.55, 1.9, 2.1, 2.5, 3.2 ], [ .63, .57, .38, .10, .02, .24, .24, -.15, -.52, -.62 ])
def hair(o, f, col, seed):
	st = o["style"]; r = np.random.RandomState(seed); out = []; sd = o["part"]; age = o["age"]; skull = lambda p: f(p, False, False); fem = o["lash"]
	box = ((-1.5, -1.3, -1.5), (1.5, 1.8, 1.7))
	def make(fn, n, h=.05, c_=None, reg=HAIR, b_=box, tone=None):
		pc = carve(fn, *b_, h, n); P, N, _ = pc; k = (.80 + .30 * clamp(N[:, 1] * .5 + .45) + .05 * noise(P, 9, 2) + (0 if tone is None else .16 * tone(P)))[:, None]; out.append((pc, greyed(P, col, o, seed) * k if reg == HAIR else np.broadcast_to(c_, (len(P), 3)), reg))
	def line(p, H): x = np.abs(p[:, 0]); a = np.arctan2(x, -p[:, 2]); y = np.interp(a, *H); return y + (.10 * age * smooth(a, .15, .6) * smooth(a, 1.1, .8) if not fem else 0) + .02 * noise(p, 11, seed)
	def ears(p, t): q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return smax(t, -egg(q, (1.0, -.06, .08), (.22, .29, .20), rot(0, -.35, .12)), .05)
	def grow(H, thick, comb, soft=.13, cut=True):
		"""Hair of a given thickness that starts softly at the hairline H."""
		def fn(p): L_ = line(p, H); m = smooth(p[:, 1], L_ - soft * .45, L_ + soft); t = skull(p) - (-.045 + m * (.045 + thick(p) + .013 * comb(p))); return ears(p, t) if cut else t
		return fn
	top = lambda p: smooth(p[:, 1], .35, .85)
	across = lambda p: np.sin(p[:, 2] * 27 + p[:, 0] * 6 + 2.2 * noise(p, 4, seed)) * .6 + np.sin(p[:, 2] * 61 - p[:, 0] * 11 + 2 * noise(p, 6, seed + 3)) * .4      # combed to the side
	back = lambda p: np.sin(p[:, 0] * 26 + 2.2 * noise(p, 4, seed)) * .6 + np.sin(p[:, 0] * 57 + 2 * noise(p, 6, seed + 3)) * .4      # combed back
	down = lambda p: np.sin(np.arctan2(p[:, 0], p[:, 2] + .1) * 27 + 2 * noise(p, 4, seed)) * .6 + np.sin(np.arctan2(p[:, 0], p[:, 2] + .1) * 58 + p[:, 1] * 6) * .4
	mixed = lambda c1: lambda p: c1(p) * top(p) + down(p) * (1 - top(p))
	if st == "crop": make(grow(MEN, lambda p: .028 + .055 * top(p), mixed(back), .10), 3600, .036, tone=mixed(back))
	elif st == "side":
		px = .40 * sd
		def th(p): d = (px - p[:, 0]) * sd; groove = np.exp(-((p[:, 0] - px) / .045) ** 2) * smooth(p[:, 1], .55, .8) * smooth(p[:, 2], .45, .1); sweep = smooth(d, 0, .30) * top(p) * (.10 + .11 * smooth(p[:, 2], -.1, -.75)); return .035 + .045 * top(p) + sweep - .060 * groove
		make(grow(MEN, th, mixed(across), .10), 4200, .036, tone=mixed(across))
	elif st == "wave":      # thick on top, swept up and back from the forehead
		def th(p): lift = np.exp(-((p[:, 2] + .72) / .30) ** 2) * smooth(p[:, 1], .50, .82) * (1 - .30 * smooth(p[:, 0] * sd, -.1, .7)); return .035 + .085 * top(p) + .21 * lift + .022 * np.sin(p[:, 2] * 8 + p[:, 0] * 3 * sd + 1) * top(p)
		c1 = lambda p: np.sin((p[:, 0] + .25 * sd * p[:, 2]) * 25 + 2.4 * noise(p, 3, seed)) * .65 + np.sin(p[:, 0] * 55 + 9 * p[:, 2] + 2 * noise(p, 6, seed)) * .35
		make(grow(MEN, th, mixed(c1), .10), 4400, .036, tone=mixed(c1))
	elif st == "wavy":
		B_ = [ v(np.sin(a) * np.cos(e), np.sin(e), -np.cos(a) * np.cos(e)) for a, e in zip(r.uniform(0, 6.28, 60), r.uniform(.35, 1.5, 60)) ]
		base = grow(MEN, lambda p: .05 + .07 * top(p), mixed(across), .10)
		def fn(p):
			t = base(p); L_ = line(p, MEN); w = None
			for d in B_:
				c_ = v(0, .14, .1) + d * 1.0
				if c_[1] > np.interp(np.arctan2(abs(c_[0]), -c_[2]), *MEN) + .14: e = egg(p, c_, (.19, .12, .17), rot(0, float(np.arctan2(d[0], d[2])), .5)); w = e if w is None else smin(w, e, .05)
			return smin(t, w, .05) + .008 * across(p)
		make(fn, 4400, .036, tone=across)
	elif st == "spiky":
		L_ = []
		for i in range(26): a = r.uniform(-1.5, 1.5); e = r.uniform(.62, 1.4); d = v(np.sin(a) * np.cos(e) * .85, np.sin(e), -np.cos(a) * np.cos(e)); s0 = v(0, .14, .1) + d * .88; L_.append((s0, s0 + d * .16 + v(0, .05, 0), s0 + d * .24 + v(-.13 * sd, .07, -.10), .13, .025))
		base = grow(MEN, lambda p: .035 + .07 * top(p), mixed(back), .10)
		def fn(p):
			t = base(p)
			for a, m, b, ra, rb in L_: t = smin(t, path(p, curve(a, m, b, 4), np.linspace(ra, rb, 4), .02), .05)
			return t
		make(fn, 4400, .036, tone=back)
	elif st in ("bun", "lowbun", "pony"):
		px = .0 if st == "bun" else .22 * sd; hub = v(0, .42, 1.0) if st == "bun" else v(0, -.22, 1.0) if st == "lowbun" else v(0, .38, 1.0)
		def comb(p): return np.sin(np.arctan2(p[:, 0] - px * .4, p[:, 1] - hub[1] + .55 * (hub[2] - p[:, 2])) * 30 + noise(p, 4, seed)) * .7 + np.sin(p[:, 0] * 50) * .3
		def th(p): groove = np.exp(-((p[:, 0] - px) / .04) ** 2) * smooth(p[:, 1], .55, .8) * smooth(p[:, 2], .25, -.05); return .060 + .055 * smooth(np.abs(p[:, 0] - px), 0, .35) * smooth(p[:, 1], .2, .6) - .045 * groove
		make(grow(WOM, th, comb, .11), 4000, .036, tone=comb)
		if st == "pony":
			h0 = hub + v(0, .02, .02); cv = curve(h0, h0 + v(0, .16, .55), h0 + v(0, -1.35, .38), 8)
			make(lambda p: path(p, cv, [ .13, .20, .23, .23, .21, .17, .11, .02 ], .03) + .014 * np.sin(p[:, 0] * 34 + p[:, 1] * 4), 1100, .042, None, HAIR, ((-.6, -1.6, .5), (.6, 1.2, 2.1))); make(lambda p: egg(p, h0 + v(0, 0, .03), (.17, .17, .10)), 150, .05, v(.10, .10, .12), TOP)
		else:
			R_ = .37 if st == "bun" else .34; ce = hub + v(0, .02, .16)
			make(lambda p: egg(p, ce, (R_, R_ * .95, R_ * .80)) + .018 * np.sin(np.arctan2(p[:, 1] - ce[1], p[:, 0]) * 3 + length(p - ce) * 30), 800, .042, None, HAIR, ((-.6, float(ce[1]) - .6, .6), (.6, float(ce[1]) + .6, 1.8)))
		# Two thin loose locks in front of the ears.
		if st != "bun": make(lambda p: np.minimum(path(p, curve((-.80, .28, -.38), (-.99, -.05, -.44), (-.84, -.50, -.40), 6), np.linspace(.060, .024, 6), .02), path(p, curve((.82, .28, -.36), (1.0, .0, -.40), (.90, -.34, -.34), 6), np.linspace(.055, .024, 6), .02)), 420, .026, None, HAIR, ((-1.2, -.7, -.7), (1.2, .5, -.1)))
	elif st in ("bob", "long"):
		px = .30 * sd; low = -.74 if st == "bob" else -1.72
		def comb(p): return down(p)
		def th(p): groove = np.exp(-((p[:, 0] - px) / .04) ** 2) * smooth(p[:, 1], .55, .8) * smooth(p[:, 2], .3, 0); return .075 + .055 * smooth(np.abs(p[:, 0] - px), 0, .3) - .060 * groove
		base = grow(WOM, th, comb, .11, False)
		def fall(p):
			x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; k = smooth(y, .3, -.7); front = -.34 + .16 * smooth(y, .1, -.5) + (.62 * smooth(y, -.72, -1.05) if st == "long" else 0)
			w = 1.03 + .05 * np.sin(y * 5 + 1) - .22 * smooth(y, -.5, low); d = .98 - .12 * smooth(y, -.4, low); a = np.sqrt((x / w) ** 2 + ((z - .12) / d) ** 2); t = (a - 1) * .95; inner = (np.sqrt((x / (w - .20)) ** 2 + ((z - .12) / (d - .22)) ** 2) - 1) * .8
			t = smax(t, -np.where(y < -.2, inner, 9), .08); return smax(smax(smax(t, front - z, .10), y - .45, .2), low + .10 * np.sin(p[:, 0] * 4 + 1) * (st == "long") - y, .12) + .014 * down(p)
		make(lambda p: smin(base(p), fall(p), .10), 5200, .038, None, HAIR, ((-1.4, -1.95, -1.4), (1.4, 1.5, 1.5)), tone=down)
	elif st == "uncle":      # bald on top
		def fade(p):
			x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; n_ = noise(p, 5, seed); up = .46 + .16 * smooth(z, .45, .95) * (1 - .55 * smooth(x, .0, .45)) + .07 * n_; return smooth(y, up + .12, up - .26)
		def bare(p): return line(p, MEN)
		def m(p): return fade(p) * smooth(p[:, 1], bare(p) - .06, bare(p) + .10) * smooth(np.arctan2(np.abs(p[:, 0]), -p[:, 2]), 1.0, 1.22)
		def fn(p): return ears(p, skull(p) - (-.040 + m(p) * (.092 + .015 * down(p))))
		pc = carve(fn, *box, .034, 3600); k = m(pc[0]); T_ = pc[2][k[pc[2]].max(1) > .1]; use = np.unique(T_); bk = np.zeros(len(k), int); bk[use] = np.arange(len(use)); P = pc[0][use]; out.append(((P, pc[1][use], bk[T_]), col * (.93 + .20 * down(P) + .10 * noise(P, 12, 4))[:, None], HAIR))
	elif st == "turban":
		cl = hexc(o["cloth"])
		def fold(p): x = np.abs(p[:, 0]); return (p[:, 1] - .62 * x * smooth(p[:, 2], .5, -.6) + .10 * p[:, 2] * np.sign(p[:, 0])) * 21      # layers that meet in a V over the forehead
		def fn(p):
			lift = .10 * smooth(np.abs(p[:, 0]), .0, .8) * smooth(p[:, 2], .3, -.5); y = p[:, 1] - .56; t = egg(p, (0, .60, .10), (1.16, .74, 1.16)); t = t + .042 * crease(fold(p)) * smooth(p[:, 1], 1.36, 1.05) - .02
			t = smax(t, (.40 - lift * 1.4 - .52 * smooth(p[:, 2], -.3, .7)) - p[:, 1], .10); return t
		make(fn, 4200, .040, cl, TOP, ((-1.5, -.5, -1.5), (1.5, 1.7, 1.6)))
		pc, c_, _ = out[-1]; out[-1] = (pc, cl * (1.06 - .40 * crease(fold(pc[0])) * smooth(pc[0][:, 1], 1.36, 1.05))[:, None], TOP)
		make(lambda p: egg(p, (0, .50, -.86), (.42, .16, .12)), 160, .05, hexc("#f1e3c8"), TOP, ((-.6, .2, -1.1), (.6, .8, -.6)))
	if o["glasses"]:
		def gl(p):
			q = p.copy(); q[:, 0] = np.abs(q[:, 0]); t = ring(q, (.365, .03, -1.0), .255, .022, 2, 1.0, .84); t = np.minimum(t, limb(p, (-.12, .08, -1.02), (.12, .08, -1.02), .020, .020)); return np.minimum(t, path(q, [ v(.60, .08, -.97), v(.70, .09, -.74), v(.80, .08, -.42), v(.875, .06, -.08) ], [ .022, .021, .020, .018 ]))
		make(gl, 1100, .026, hexc(o["glasses"]), EYE, ((-1.1, -.4, -1.2), (1.1, .5, .3)))
	if o["moustache"]:
		mc = hexc(o["moustache"])
		def mo(p): q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return path(q, [ v(.03, -.325, -.985), v(.16, -.340, -.955), v(.33, -.42, -.845) ], [ .050, .056, .018 ], .02) + .008 * np.sin(q[:, 0] * 60 + q[:, 1] * 25)
		make(mo, 460, .022, mc, TOP + .4 - 1e-3, ((-.5, -.6, -1.15), (.5, -.15, -.65)))
	return out

# ---- the left hand: x to the thumb, y to the fingers, z to the back. The right hand is its mirror. ----
def hand():
	fx = [ .0148, .0050, -.0050, -.0146 ]; fl = [ .036, .041, .038, .030 ]; fy = [ .0445, .0465, .0455, .0425 ]; thr = [ .0053, .0054, .0052, .0047 ]
	def f(q):
		palm = slab(q, (.0002, .026, 0), (.0195, .0235, .0085), .0082); palm = smin(palm, limb(q, (0, -.022, 0), (0, .010, 0), .0130, .0135), .012); palm = smin(palm, egg(q, (.0135, .018, -.0050), (.0095, .016, .0085)), .009); palm = smin(palm, egg(q, (-.0125, .016, -.0050), (.008, .016, .0075)), .008); a = None
		for x, l, y, t in zip(fx, fl, fy, thr):
			c = [ v(x, y - .006, .0005), v(x * 1.05, y + l * .42, .0004), v(x * 1.09, y + l * .74, -.0002), v(x * 1.11, y + l, -.0010) ]; e = path(q, c, [ t * 1.04, t, t * .93, t * .80 ], .003)
			for i in (1, 2): e = smin(e, ball(q, c[i] + v(0, 0, .0010), t * .98), .002)
			e = smin(e, ball(q, v(x, y - .004, .0032), .0052), .005); a = e if a is None else np.minimum(a, e)
		t = path(q, [ v(.0125, .010, -.003), v(.0255, .028, -.0065), v(.0310, .0425, -.0090), v(.0330, .0535, -.0100) ], [ .0082, .0066, .0060, .0046 ], .003); return smin(smin(palm, a, .0035), t, .007)
	P, N, T = carve(f, (-.034, -.034, -.026), (.046, .096, .022), .0017, 3000)
	def bend(P, N, a1, a2, a3, th):
		P, N = P.copy(), N.copy(); tw = smooth(P[:, 0] - .0165 - (P[:, 1] - .02) * .25, .000, .006) * smooth(P[:, 1], .010, .022) * smooth(P[:, 1], .070, .060); ref = P.copy(); i = np.argmin(np.abs(ref[:, 0][:, None] - v(*fx) * 1.05), 1); y0 = v(*fy)[i]; l = v(*fl)[i]
		def turn(P, N, w, c, ax, a): a = (a * w).astype(F); R = lambda q: q * np.cos(a)[:, None] + np.cross(np.broadcast_to(ax, q.shape), q) * np.sin(a)[:, None] + ax * (q @ ax)[:, None] * (1 - np.cos(a))[:, None]; return R(P - c) + c, R(N)
		x = v(-1, 0, 0); z = np.zeros_like(y0)
		for a, k in ((a3, .74), (a2, .42), (a1, -.04)): y = y0 + l * k; w = smooth(ref[:, 1], y - .0035, y + .0035) * (1 - tw); P, N = turn(P, N, w, np.stack([ z, y, z - .001 ], 1), x, a)
		P, N = turn(P, N, tw * smooth(ref[:, 1], .038, .046), v(.0305, .042, -.009), norm([ -.5, .2, 1 ]), th[1]); P, N = turn(P, N, tw, v(.0125, .010, -.003), norm(th[2]), th[0]); return P.astype(F), N.astype(F)
	poses = { "rest": (.35, .42, .25, (.10, .15, (-1, .6, 0))), "flat": (0, .03, 0, (0, 0, (0, 1, 0))), "fist": (1.40, 1.62, .95, (.75, .75, (-.35, 1, .55))), "point": None }
	sh = shade(f, P, N, (.002, .005, .010), .5); nail = np.zeros(len(P), F); red = np.zeros(len(P), F)
	for x, l, y, t in zip(fx, fl, fy, thr): nail = np.maximum(nail, smooth(length((P - v(x * 1.11, y + l - .002, .0035)) / v(1, 1.35, 1)), .0046, .0034)); red = np.maximum(red, np.exp(-(length(P - v(x, y, .006)) / .006) ** 2)); red = np.maximum(red, .6 * np.exp(-(length(P - v(x * 1.05, y + l * .42, .005)) / .004) ** 2))
	nail = np.maximum(nail, smooth(length(P - v(.0345, .0525, -.0055)), .0050, .0036)); C = np.stack([ sh, nail, red, np.zeros(len(P), F) ], 1); R0, N0 = bend(P, N, *poses["rest"]); M = {}
	for k in ("flat", "fist"): M[k] = bend(P, N, *poses[k])[0] - R0
	Q, _ = bend(P, N, 1.40, 1.62, .95, poses["fist"][3]); w = (smooth(P[:, 0], .0092, .0106) * smooth(P[:, 1], .036, .042))[:, None]; S, _ = bend(P, N, .05, .08, .02, (0, 0, (0, 1, 0))); tw = smooth(P[:, 0] - .0165 - (P[:, 1] - .02) * .25, .0, .006) * smooth(P[:, 1], .010, .022) * smooth(P[:, 1], .070, .060); w = w * (1 - tw)[:, None]; M["point"] = Q * (1 - w) + S * w - R0
	g = Glb(); g.mesh("hand", R0, N0, T, C, morphs=M); size = g.save(os.path.join(OUT, "hands.glb"), dict(kind="hands")); print("hand:", len(T), "triangles,", size // 1024, "KB", flush=True)

def main():
	args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; os.makedirs(OUT, exist_ok=True)
	for name in args or [ "hands", *CAST ]:
		t0 = time.time()
		if name == "hands": hand(); continue
		fp, hr = face(name, { **DEF, **CAST[name] }); g = Glb(); g.mesh("face", fp[0], fp[1], fp[2], fp[3], morphs=fp[4]); n = 0; A = [ [], [], [], [] ]
		for P, N, T, C, reg in hr: A[0].append(P); A[1].append(N); A[2].append(T + n); A[3].append(np.concatenate([ clamp(np.broadcast_to(C, (len(P), 3))), np.full((len(P), 1), reg, F) ], 1)); n += len(P)
		if n: g.mesh("hair", *[ np.concatenate(a) for a in A ])
		size = g.save(os.path.join(OUT, name + ".glb"), dict(kind=name)); print(f"{name}: {len(fp[2]) + sum(len(h[2]) for h in hr)} triangles, {size // 1024} KB, {time.time() - t0:.0f} s", flush=True)
if __name__ == "__main__": main()
