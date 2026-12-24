// Every sound is made in code. No recordings.
export class Sound {
	constructor(on = true) { this.on = on; this.ctx = null; }
	start() {
		if (this.ctx) { if (this.ctx.state === "suspended") { this.ctx.resume(); } return; }
		const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { return; } const c = this.ctx = new AC();
		this.out = c.createGain(); this.out.gain.value = this.on ? 0.85 : 0; const lim = c.createDynamicsCompressor(); this.out.connect(lim); lim.connect(c.destination);
		const b = this.buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
		// Loops that never stop: engine roar, engine whine, wind, tanker.
		const loop = (type, f, q) => { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l); l.connect(g); g.connect(this.out); s.start(); return { l, g }; };
		const osc = (type, f) => { const o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = f; l.type = "lowpass"; l.frequency.value = 900; g.gain.value = 0; o.connect(l); l.connect(g); g.connect(this.out); o.start(); return { o, g, l }; };
		this.roar = loop("lowpass", 300, 0.6); this.air = loop("bandpass", 900, 0.5); this.whine = osc("sawtooth", 220); this.truck = osc("sawtooth", 50); this.pump = osc("square", 34);
	}
	set(on) { this.on = on; if (this.out) { this.out.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.03); } }
	to(p, v, s = 0.08) { p.setTargetAtTime(v, this.ctx.currentTime, s); }
	noise(at, dur, freq, q, gain, type = "bandpass", to = freq) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
	tone(at, f0, f1, dur, gain, type = "sine", hold = 0) { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); if (hold) { g.gain.setValueAtTime(gain, t + hold); } g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.03); }
	voice(at, f0, f1, dur, gain, vowel = "ay") { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), v = { ay: [ 560, 2300 ], oh: [ 500, 950 ], aa: [ 900, 1400 ] }[vowel]; o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); for (const f of v) { const b = c.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = f * (0.93 + Math.random() * 0.14); b.Q.value = 5; o.connect(b); b.connect(g); } g.connect(this.out); o.start(t); o.stop(t + dur + 0.05); }
	// Radio talk: a click, then a quick babble in the voice of that person.
	talk(who, text) { const f = { wso: 215, ops: 235, fuel: 112, engine: 128, marshal: 165, tower: 140, pilot: 180 }[who] || 150; this.noise(0, 0.04, 3200, 1.4, 0.16); this.noise(0.04, 0.05 + text.length * 0.021, 2300, 0.8, 0.018); const n = Math.min(13, Math.ceil(text.length / 5)); for (let i = 0; i < n; i++) { const p = f * (0.9 + Math.random() * 0.35); this.voice(0.06 + i * 0.1 + Math.random() * 0.02, p, p * (0.9 + Math.random() * 0.3), 0.085, 0.13, [ "ay", "aa", "oh" ][Math.floor(Math.random() * 3)]); } const e = 0.1 + n * 0.1; this.noise(e, 0.05, 2800, 1.4, 0.13); this.tone(e + 0.05, 1480, 1480, 0.07, 0.05, "sine", 0.05); }
	// Talk in a room: the same babble without the radio clicks.
	chat(who, text) { if (!this.ctx || !this.on) { return; } const f = { maa: 228, papa: 116, teacher: 104, doctor: 214, naina: 232, rohan: 146, arjun: 138, kavya: 218, tenzin: 158, ops: 226, fuel: 112, engine: 122, wso: 222, tower: 132, aditya: 142, tara: 212, child: 320, rookie: 176 }[who] || 160, n = Math.min(12, Math.ceil(text.length / 5)); for (let i = 0; i < n; i++) { const p = f * (0.92 + Math.random() * 0.26); this.voice(i * 0.105 + Math.random() * 0.02, p, p * (0.92 + Math.random() * 0.2), 0.09, 0.11, [ "ay", "aa", "oh" ][Math.floor(Math.random() * 3)]); } }
	event(e) {
		if (!this.ctx || !this.on) { return; }
		switch (e.type) {
			case "say": this.talk(e.who, e.text); break;
			case "move": this.tone(0, 520, 640, 0.05, 0.09, "triangle"); break;
			case "picked": [ 523, 784 ].forEach((f, i) => this.tone(i * 0.09, f, f, 0.16, 0.15, "triangle")); break;
			case "phase": if (e.phase !== "takeoff") { this.noise(0, 0.3, 700, 0.9, 0.14, "bandpass", 2600); } break;
			case "bump": for (const a of [ 0.15, 0.4 ]) { this.tone(a, 420, 415, 0.16, 0.12, "square", 0.12); } this.tone(0, 160, 60, 0.12, 0.4, "square"); break;
			case "parked": this.noise(0, 0.5, 3200, 0.8, 0.2, "highpass", 900); this.tone(0.1, 660, 660, 0.12, 0.12, "triangle"); break;
			case "spill": for (let i = 0; i < 8; i++) { this.noise(i * 0.09, 0.14, 1500 + Math.random() * 1500, 0.8, 0.22); } break;
			case "filled": this.tone(0, 420, 300, 0.12, 0.2, "square"); this.tone(0.1, 880, 880, 0.2, 0.12, "triangle"); break;
			case "fixed": for (let i = 0; i < 4; i++) { this.tone(i * 0.09, 1300, 1200, 0.05, 0.16, "square"); } [ 523, 659, 784, 1047 ].forEach((f, i) => this.tone(0.4 + i * 0.08, f, f, 0.18, 0.15, "triangle")); break;
			case "wrong": this.tone(0, 190, 130, 0.25, 0.2, "square"); break;
			case "missed": this.tone(0, 330, 220, 0.5, 0.16, "triangle"); break;
			case "signal": if (e.q) { this.tone(0, 440 * 1.19 ** (e.i + 1), 440 * 1.19 ** (e.i + 1), 0.2, e.q > 1 ? 0.2 : 0.12, "triangle"); if (e.q > 1) { this.tone(0.06, 880 * 1.19 ** (e.i + 1), 880 * 1.19 ** (e.i + 1), 0.25, 0.1, "triangle"); } } else { this.tone(0, 170, 120, 0.25, 0.2, "square"); } break;
			case "tick": this.tone(0, 700 + e.n * 90, 700 + e.n * 90, 0.08, 0.16, "triangle"); break;
			case "green": case "ready": [ 659, 988 ].forEach((f, i) => this.tone(i * 0.08, f, f, 0.25, 0.17, "triangle")); break;
			case "cleared": this.noise(0, 1.6, 200, 0.6, 0.5, "lowpass", 900); break;
			case "lift": this.noise(0, 1.2, 500, 0.6, 0.35, "bandpass", 1800); break;
			case "mach": this.noise(0, 1.5, 160, 0.5, 1, "lowpass", 60); this.noise(0, 0.1, 2400, 0.5, 0.5, "highpass"); this.noise(0.3, 0.9, 120, 0.5, 0.6, "lowpass", 50); break;
			case "bridge": this.noise(0, 0.5, 2400, 0.8, 0.6, "bandpass", 300); [ 784, 988, 1175 ].forEach((f, i) => this.tone(0.15 + i * 0.07, f, f, 0.2, 0.14, "triangle")); break;
			case "drone": case "lamp": for (let i = 0; i < 2; i++) { this.tone(i * 0.18, 880, 880, 0.1, 0.12, "square"); } break;
			case "lost": this.tone(0, 900, 380, 0.3, 0.13, "square"); break;
			case "nozzle": this.noise(0, 0.8, 300, 0.7, 0.9, "lowpass", 1400); this.tone(0, 90, 46, 0.7, 0.4, "sawtooth"); break;
			case "rock": for (let i = 0; i < 3; i++) { this.tone(i * 0.13, 620, 620, 0.09, 0.14, "square"); } break;
			case "look": this.tone(0, 988, 988, 0.1, 0.1, "triangle"); break;
			case "beep": this.tone(0, 1150, 1150, 0.05, 0.1, "square"); break;
			case "locked": this.tone(0, 1700, 1700, 0.35, 0.13, "square", 0.3); break;
			case "fire": this.noise(0, 0.9, 900, 0.7, 0.6, "bandpass", 3400); this.tone(0, 240, 60, 0.3, 0.3, "sawtooth"); break;
			case "boom": case "crash": case "dodged": this.noise(0, 1.7, 700, 0.5, 1, "lowpass", 60); this.tone(0, 110, 32, 0.9, 0.7); this.noise(0, 0.12, 3200, 0.7, 0.5, "highpass"); break;
			case "missile": for (let i = 0; i < 6; i++) { this.tone(i * 0.16, i % 2 ? 900 : 1250, i % 2 ? 900 : 1250, 0.14, 0.17, "square"); } break;
			case "flare": for (let i = 0; i < 5; i++) { this.noise(i * 0.07, 0.25, 1900, 0.8, 0.4, "bandpass", 700); } break;
			case "cough": this.tone(0, 130, 50, 0.3, 0.5, "sawtooth"); this.noise(0.1, 0.25, 400, 1, 0.5, "lowpass"); break;
			case "yawn": this.voice(0, 230, 120, 1.2, 0.3, "aa"); break;
			case "gate": if (e.ok) { this.tone(0, 660 + e.i * 90, 660 + e.i * 90, 0.18, 0.18, "triangle"); this.tone(0.08, 990 + e.i * 135, 990 + e.i * 135, 0.25, 0.12, "triangle"); } else { this.tone(0, 240, 200, 0.2, 0.12, "triangle"); } break;
			case "touch": this.noise(0, 0.35, 2300, 1.2, 0.5, "bandpass", 1300); if (e.q < 2) { this.tone(0, 100, 45, 0.3, 0.6); } break;
			case "gun": this.noise(0, 0.05, 1500, 0.8, 0.34, "bandpass", 500); this.tone(0, 150, 70, 0.05, 0.22, "square"); break;
			case "pop": this.noise(0, 0.4, 1300, 0.6, 0.6, "lowpass", 160); this.tone(0, 520 * 1.12 ** Math.min(8, e.chain || 0), 700 * 1.12 ** Math.min(8, e.chain || 0), 0.14, 0.17, "triangle"); break;
			case "bag": this.noise(0, 1.1, 2200, 1.4, 0.5, "bandpass", 300); this.tone(0, 480, 90, 1, 0.16, "sawtooth"); break;
			case "hot": this.noise(0, 0.9, 5200, 0.8, 0.22, "highpass", 2400); break;
			case "kite": case "hoop": case "passed": this.tone(0, 880, 1180, 0.12, 0.13, "triangle"); break;
			case "next": case "ring": this.tone(0, 620, 620, 0.09, 0.12, "triangle"); this.tone(0.12, 830, 830, 0.12, 0.12, "triangle"); break;
			case "edge": case "roll": case "trick": this.noise(0, 0.55, 700, 0.8, 0.45, "bandpass", 2600); break;
			case "under": case "slit": case "past": this.noise(0, 0.5, 2400, 0.8, 0.55, "bandpass", 300); [ 659, 880 ].forEach((f, i) => this.tone(0.1 + i * 0.07, f, f, 0.18, 0.13, "triangle")); break;
			case "seen": for (let i = 0; i < 2; i++) { this.tone(i * 0.16, 1050, 1050, 0.1, 0.13, "square"); } break;
			case "caught": case "lamphit": this.tone(0, 300, 120, 0.6, 0.25, "sawtooth"); break;
			case "fall": case "rockfall": this.noise(0, 1.8, 180, 0.5, 0.7, "lowpass", 70); break; case "thud": this.noise(0, 0.8, 160, 0.6, 0.9, "lowpass", 45); break;
			case "struck": this.noise(0, 0.5, 600, 0.6, 0.9, "lowpass", 90); this.tone(0, 140, 40, 0.4, 0.5, "square"); break;
			case "balloon": case "ace": case "two": [ 220, 208, 165 ].forEach((f, i) => this.tone(i * 0.2, f, f, 0.24, 0.2, "sawtooth")); break;
			case "foe": case "group": case "stray": for (let i = 0; i < 2; i++) { this.tone(i * 0.18, 880, 880, 0.1, 0.12, "square"); } break;
			case "behind": for (let i = 0; i < 4; i++) { this.tone(i * 0.11, 1320, 990, 0.08, 0.15, "square"); } break;
			case "figure": if (e.q) { this.noise(0, 2.4, 1100, 0.4, 0.2 + e.q * 0.12, "bandpass", 1500); [ 523, 659, 784 ].slice(0, e.q + 1).forEach((f, i) => this.tone(i * 0.08, f, f, 0.2, 0.15, "triangle")); } else { this.voice(0, 210, 150, 0.5, 0.2, "oh"); } break;
			case "won": [ 523, 659, 784, 1047, 1319 ].forEach((f, i) => this.tone(i * 0.1, f, f, 0.26, 0.16, "triangle")); this.noise(0, 2.6, 1100, 0.4, 0.22, "bandpass", 1500); break;
			case "drop": this.noise(0, 0.35, 900, 0.8, 0.35, "bandpass", 300); this.noise(0.35, 0.5, 500, 0.7, 0.4, "lowpass", 200); break;
			case "served": [ 659, 784, 1047 ].forEach((f, i) => this.tone(i * 0.08, f, f, 0.2, 0.15, "triangle")); this.noise(0, 1.4, 1100, 0.4, 0.16, "bandpass", 1500); break;
			case "hook": this.tone(0, 1900, 900, 0.05, 0.3, "square"); this.noise(0.05, 0.5, 700, 1.4, 0.35, "bandpass", 260); break; case "sip": for (let i = 0; i < 3; i++) { this.tone(i * 0.16, 190 + i * 40, 330 + i * 40, 0.11, 0.2, "sine"); } break;
			case "loose": this.tone(0, 500, 1200, 0.07, 0.3, "sine"); this.noise(0, 0.4, 2400, 0.6, 0.3, "bandpass", 900); break; case "tear": this.noise(0, 1.5, 3000, 0.5, 0.5, "bandpass", 900); this.tone(0, 260, 70, 0.4, 0.35, "sawtooth"); break; case "go": this.noise(0, 2.8, 260, 0.5, 0.7, "lowpass", 700); break;
			case "bang": this.noise(0, 1.2, 420, 0.6, 1, "lowpass", 60); this.tone(0, 160, 38, 0.7, 0.5, "square"); for (let i = 0; i < 5; i++) { this.tone(0.3 + i * 0.13, 1500 - i * 170, 900, 0.05, 0.2, "square"); } break;
			case "warm": [ 440, 554, 659 ].forEach((f, i) => this.tone(i * 0.12, f, f * 1.06, 0.3, 0.12, "triangle")); break; case "cold": this.tone(0, 420, 240, 0.5, 0.14, "triangle"); this.noise(0, 0.7, 500, 0.7, 0.25, "bandpass", 200); break;
			case "gulp": this.noise(0, 1.6, 300, 0.6, 0.7, "lowpass", 900); break; case "stuck": case "stall": for (let i = 0; i < 3; i++) { this.tone(i * 0.18, 740, 740, 0.1, 0.14, "square"); } break;
			case "shake": this.tone(0, 240, 190, 0.08, 0.25, "square"); break; case "clunk": this.tone(0, 170, 70, 0.16, 0.5, "square"); [ 659, 880, 1047 ].forEach((f, i) => this.tone(0.2 + i * 0.1, f, f, 0.16, 0.14, "triangle")); break;
			case "send": case "mad": this.tone(0, 420, 900, 0.22, 0.12, "sawtooth"); break; case "open": this.noise(0, 0.5, 300, 0.7, 0.5, "bandpass", 900); this.tone(0.1, 330, 660, 0.3, 0.12, "square"); break; case "shut": this.tone(0, 140, 60, 0.3, 0.3, "square"); break; case "ball": this.tone(0, 1300, 300, 0.3, 0.09, "sawtooth"); break; case "zap": this.noise(0, 0.3, 2600, 0.8, 0.5, "highpass", 5000); this.tone(0, 1800, 200, 0.25, 0.2, "sawtooth"); break;
			case "broke": this.noise(0, 0.5, 240, 0.8, 0.8, "lowpass", 80); break; case "hide": case "mouth": this.noise(0, 1.8, 160, 0.7, 0.6, "lowpass", 900); this.tone(0, 70, 130, 1.4, 0.25, "sawtooth"); break; case "heart": this.tone(0, 220, 40, 1.2, 0.3, "sawtooth"); break; case "burn": this.noise(0, 0.9, 200, 0.7, 0.35, "lowpass", 50); break; case "door": case "inside": case "free": case "thanks": [ 392, 523, 659 ].forEach((f, i) => this.tone(i * 0.09, f, f, 0.24, 0.15, "triangle")); break;
			case "blip": for (let i = 0; i < 3; i++) { this.tone(i * 0.3, 1180, 1180, 0.14, 0.12 - i * 0.03, "sine"); } break; case "shine": this.tone(0, 1500, 800, 0.05, 0.25, "square"); break;
			case "known": case "follows": case "calm": case "landed2": [ 523, 659, 784 ].forEach((f, i) => this.tone(i * 0.09, f, f, 0.24, 0.15, "triangle")); break; case "wings": this.noise(0, 0.9, 700, 0.8, 0.4, "bandpass", 1900); break;
			case "border": case "safe": case "slip": for (let i = 0; i < 3; i++) { this.tone(i * 0.2, 520, 390, 0.15, 0.18, "square"); } break;
			case "horn": { [ 98, 123 ].forEach(f => this.tone(0, f, f * 0.97, 1.6, 0.07, "sawtooth")); break; }
			case "beep2": { const v = 0.05 + e.k * 0.2; [ [ 0, 392 ], [ 0.07, 494 ], [ 0.14, 587 ] ].slice(0, 1 + Math.round(e.k * 2)).forEach(([ at, f ]) => this.tone(at, f, f * 1.01, 0.08, v, "triangle")); if (e.k < 0.6) { this.noise(0, 0.22, 2600, 0.6, 0.16 * (1 - e.k), "bandpass", 1900); } break; }
			case "crow": for (let i = 0; i < 3; i++) { this.tone(0.1 + i * 0.32, 520, 300, 0.2, 0.3, "sawtooth"); } break; case "light2": this.tone(0, 900, 260, 0.5, 0.18, "sine"); this.noise(0.9, 0.7, 2600, 0.5, 0.2, "bandpass", 900); break; case "follow": this.tone(0, 196, 196, 0.5, 0.3, "sawtooth"); break;
			case "found": case "saved2": [ 523, 659, 784, 1047 ].forEach((f, i) => this.tone(i * 0.09, f, f, 0.24, 0.16, "triangle")); break; case "whale": this.tone(0, 130, 330, 1.3, 0.3, "sine"); this.tone(1.3, 330, 170, 1.2, 0.3, "sine"); break; case "dive": this.noise(0, 1.4, 900, 0.5, 0.5, "bandpass", 300); break; case "scratch": this.noise(0, 0.8, 420, 0.8, 0.6, "bandpass", 180); break;
			case "splash": this.noise(0, 0.7, 1500, 0.7, 0.4, "bandpass", 500); break;
			case "bolt": this.noise(0.35, 2.6, 260, 0.4, 0.9, "lowpass", 45); this.noise(0.5, 0.5, 700, 0.5, 0.35, "lowpass", 90); break;
			case "veil": this.noise(0, 2.4, 380, 0.7, 0.5, "bandpass", 1300); break;
			case "order": for (let i = 0; i < 3; i++) { this.tone(i * 0.26, 620, 470, 0.2, 0.15, "square"); } break;
			case "jump": this.noise(0, 0.5, 900, 0.6, 0.6, "lowpass", 200); this.noise(0.5, 0.9, 500, 0.8, 0.4, "bandpass", 1500); break;
			case "found": [ 523, 659, 784, 1047, 1319 ].forEach((f, i) => this.tone(i * 0.1, f, f, 0.26, 0.16, "triangle")); break;
			case "shutter": this.noise(0, 0.05, 4200, 1.2, 0.3, "highpass"); this.noise(0.09, 0.06, 2600, 1.2, 0.24, "highpass"); break;
			case "hop": this.noise(0, 0.6, 1200, 0.7, 0.2, "bandpass", 300); break;
			case "end": (e.home ? [ 523, 659, 784, 1047, 784, 1047 ] : [ 392, 370, 349, 262 ]).forEach((f, i) => this.tone(0.1 + i * 0.12, f, f, 0.24, 0.17, "triangle")); break;
			default: break;
		}
	}
	// Loops follow the game.
	frame(g, playing, time) {
		if (!this.ctx) { return; } const f = g.fly, air = playing && g.phase === "takeoff" && f.dead <= 0, t = g.truck, drive = playing && g.phase === "fuel" && t.mode === "drive", cough = f && f.cough > 0 ? 0.25 : 1;
		this.to(this.roar.g.gain, air ? (0.2 + f.thrust * 0.34) * cough : playing && [ "marshal", "tower" ].includes(g.phase) ? 0.11 : 0); this.to(this.roar.l.frequency, air ? (g.jet.back ? 170 : 240) + f.thrust * 620 + f.v * 1.5 : 260); this.to(this.whine.g.gain, air ? 0.022 * cough : playing && g.phase === "marshal" ? 0.012 : 0); this.to(this.whine.o.frequency, air ? (g.jet.back ? 120 : 190) + f.v * 2.2 + Math.abs(f.bank) * 40 : 170);
		const low = air && f.air ? Math.max(0, 1 - f.alt / 70) : 0; this.to(this.air.g.gain, air ? Math.min(0.5, (f.v / 190) ** 2 * 0.2 + low * 0.2 + Math.abs(f.bank) * 0.07) : 0.012); this.to(this.air.l.frequency, air ? 500 + f.v * 7 + Math.abs(f.bank) * 500 : 500);
		this.to(this.truck.g.gain, drive ? 0.1 + Math.abs(t.v) * 0.005 : 0); this.to(this.truck.o.frequency, 42 + Math.abs(t.v) * 5.5); this.to(this.pump.g.gain, playing && g.phase === "fuel" && t.pump ? 0.11 : 0); this.to(this.pump.o.frequency, 34 + t.fill * 46);
		if (playing && g.phase === "alarm" && time > (this.siren || 0)) { this.siren = time + 0.86; this.tone(0, 420, 900, 0.42, 0.18, "sawtooth"); this.tone(0.43, 900, 420, 0.42, 0.18, "sawtooth"); }
		if (air && f.missile && time > (this.warn || 0)) { this.warn = time + Math.max(0.09, f.missile.d / 1500); this.tone(0, 1400, 1400, 0.05, 0.12, "square"); }
	}
}
