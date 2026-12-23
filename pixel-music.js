/* Mooswinkel – Hof- und Stadtmusik (Runde 17, Lautstärken Runde 28)
   Komponiert und spielt komplett im Browser: Web Audio API, keine Dateien, kein Netz.
   Drei Stücke für den Hof, drei für die Stadt, dazu seltene, leise Umgebungsgeräusche.
   Musik und Soundeffekte haben getrennte Regler (standardmäßig 80 % = bisherige Lautstärke).
   Öffentliche Schnittstelle: window.MoosMusic (siehe Ende der Datei). */
(function () {
  "use strict";

  var MUSIC_MAX = 0.1875; // 80 % entsprechen dem bisherigen Wert 0.15
  var SFX_MAX = 1.25;     // 80 % entsprechen dem bisherigen Wert 1.0
  var DEFAULT_VOL = 0.8;
  var AC = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;

  var ctx = null;
  var master = null;
  var sfxBus = null;
  var noiseBuf = null;
  var schedTimer = null;

  var st = { area: "farm", enabled: true, musicVolume: DEFAULT_VOL, sfxVolume: DEFAULT_VOL };
  var sel = { farm: 0, city: 0 };
  var cur = null; // { area, index, def, bus, melody, startTime, nextStep }
  var nextAmbient = 0;
  var ambientUntil = 0;

  /* ---------- Noten, Akkorde, Skalen ---------- */

  var NOTE = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };

  function mtof(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function rngFrom(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parseChord(name) {
    var m = /^([A-G][#b]?)(m|7)?$/.exec(name);
    var pc = NOTE[m ? m[1] : "C"] || 0;
    var q = m ? m[2] || "" : "";
    var iv = q === "m" ? [0, 3, 7] : q === "7" ? [0, 4, 7, 10] : [0, 4, 7];
    return { pc: pc, iv: iv };
  }

  function chordPcs(ch) {
    var c = parseChord(ch);
    return c.iv.map(function (i) { return (c.pc + i) % 12; });
  }

  function chordMidis(ch, base) {
    var c = parseChord(ch);
    var root = base + ((c.pc - (base % 12) + 12) % 12);
    return c.iv.map(function (i) { return root + i; });
  }

  function rootMidi(pc, base) {
    return base + ((pc - (base % 12) + 12) % 12);
  }

  /* ---------- Komposition: feste Schleifen aus Akkorden + Melodie ---------- */

  var FARM_RHYTHMS = [
    [1, 0, 0, 1, 0, 0, 1, 0],
    [1, 0, 1, 0, 0, 1, 0, 0],
    [1, 0, 0, 0, 1, 0, 1, 0],
    [0, 0, 1, 0, 0, 1, 0, 0],
    [1, 0, 0, 1, 0, 0, 0, 1],
    [1, 0, 1, 0, 1, 0, 0, 0],
  ];
  var CITY_RHYTHMS = [
    [1, 0, 1, 1, 0, 1, 0, 1],
    [1, 1, 0, 1, 0, 1, 1, 0],
    [1, 0, 1, 0, 1, 1, 0, 1],
    [0, 1, 1, 0, 1, 0, 1, 1],
    [1, 1, 0, 1, 1, 0, 1, 0],
  ];

  function snapToScale(pc, pcs) {
    for (var d = 0; d <= 2; d++) {
      if (pcs.indexOf(((pc - d) % 12 + 12) % 12) >= 0) return -d;
      if (d > 0 && pcs.indexOf((pc + d) % 12) >= 0) return d;
    }
    return 0;
  }

  function composeMelody(def) {
    var bars = def.reps * def.prog.length;
    var rng = rngFrom(def.seed);
    var pcs = def.scale.map(function (n) { return NOTE[n]; });
    var notes = new Array(bars * 8);
    for (var i = 0; i < notes.length; i++) notes[i] = null;
    var prev = def.base + 4;
    var lo = def.base - 2, hi = def.base + 14;
    for (var b = 0; b < bars; b++) {
      var tones = chordPcs(def.prog[b % def.prog.length]);
      var rhythms = def.style === "city" ? CITY_RHYTHMS : FARM_RHYTHMS;
      var rhythm = rhythms[Math.floor(rng() * rhythms.length)];
      // alle vier Takte mal eine ruhige Pause gönnen (nur Hof)
      var restBar = def.style !== "city" && rng() < 0.1;
      var onsets = [];
      for (var s = 0; s < 8; s++) if (rhythm[s]) onsets.push(s);
      if (restBar) onsets = onsets.slice(0, 1);
      for (var k = 0; k < onsets.length; k++) {
        var step = onsets[k];
        var strong = step === 0 || step === 4 || k === onsets.length - 1;
        var midi;
        if (strong && rng() < 0.8) {
          // Akkordton in der Nähe der letzten Note suchen
          var best = null, bestD = 99;
          for (var m = lo; m <= hi; m++) {
            if (tones.indexOf(((m % 12) + 12) % 12) < 0) continue;
            var d = Math.abs(m - prev) + (rng() < 0.25 ? rng() * 3 : 0);
            if (d < bestD) { bestD = d; best = m; }
          }
          midi = best == null ? prev : best;
        } else {
          var delta = [-2, -1, 1, 2, 1, -1, 2, 0][Math.floor(rng() * 8)];
          var target = prev + delta;
          // auf die Skala runden
          target += snapToScale(((target % 12) + 12) % 12, pcs);
          if (rng() < 0.2) {
            // manchmal doch ein Akkordton
            for (var tries = 0; tries < 4; tries++) {
              var cand = target + tries - 1;
              if (tones.indexOf(((cand % 12) + 12) % 12) >= 0) { target = cand; break; }
            }
          }
          midi = Math.max(lo, Math.min(hi, target));
        }
        prev = midi;
        var next = k + 1 < onsets.length ? onsets[k + 1] : 8;
        notes[b * 8 + step] = { midi: midi, len: Math.max(1, next - step) };
      }
    }
    return notes;
  }

  function makeDef(o) {
    o.stepDur = 60 / o.bpm / 2; // ein Schritt = Achtelnote
    o.totalSteps = o.reps * o.prog.length * 8;
    o.melody = composeMelody(o);
    return o;
  }

  var DEFS = {
    farm: [
      makeDef({
        name: "Morgenwiese", style: "farm", bpm: 72, reps: 3, seed: 1107, lead: "box", bassType: "sine",
        scale: ["C", "D", "E", "F", "G", "A", "B"], base: 72, leadVol: 0.2,
        prog: ["C", "Am", "F", "G", "C", "Em", "F", "G"],
      }),
      makeDef({
        name: "Stalllaterne", style: "farm", bpm: 76, reps: 3, seed: 2211, lead: "flute", bassType: "triangle",
        scale: ["G", "A", "B", "C", "D", "E", "F#"], base: 79, leadVol: 0.15,
        prog: ["G", "Em", "C", "D", "G", "Bm", "C", "D"],
      }),
      makeDef({
        name: "Abendrot", style: "farm", bpm: 68, reps: 3, seed: 3309, lead: "pluck", bassType: "sine",
        scale: ["F", "G", "A", "Bb", "C", "D", "E"], base: 77, leadVol: 0.2,
        prog: ["F", "Dm", "Bb", "C", "F", "Am", "Bb", "C"],
      }),
    ],
    city: [
      makeDef({
        name: "Marktplatz", style: "city", bpm: 100, reps: 3, seed: 4401, lead: "reed", bassType: "triangle",
        scale: ["D", "E", "F#", "G", "A", "B", "C#"], base: 74, leadVol: 0.13,
        prog: ["D", "Bm", "G", "A", "D", "Bm", "Em", "A"],
      }),
      makeDef({
        name: "Glockenstraße", style: "city", bpm: 106, reps: 3, seed: 5517, lead: "flute", bassType: "triangle",
        scale: ["A", "B", "C#", "D", "E", "F#", "G#"], base: 81, leadVol: 0.14,
        prog: ["A", "F#m", "D", "E", "A", "F#m", "Bm", "E"],
      }),
      makeDef({
        name: "Wintermarkt", style: "city", bpm: 96, reps: 3, seed: 6623, lead: "box", bassType: "triangle",
        scale: ["Bb", "C", "D", "Eb", "F", "G", "A"], base: 82, leadVol: 0.17,
        prog: ["Bb", "Gm", "Eb", "F", "Bb", "Gm", "Cm", "F"],
      }),
    ],
  };

  var NAMES = {
    farm: ["Morgenwiese", "Stalllaterne", "Abendrot"],
    city: ["Marktplatz", "Glockenstraße", "Wintermarkt"],
  };

  /* ---------- Audio-Grundlagen ---------- */

  function buildNoise() {
    var len = Math.floor(ctx.sampleRate * 2);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function ensureCtx() {
    if (ctx) return ctx;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = st.enabled ? MUSIC_MAX * st.musicVolume : 0;
      master.connect(ctx.destination);
      // Runde 28: Soundeffekte hängen nicht mehr am Musik-Schalter, sondern am eigenen Regler
      sfxBus = ctx.createGain();
      sfxBus.gain.value = SFX_MAX * st.sfxVolume;
      sfxBus.connect(ctx.destination);
      nextAmbient = ctx.currentTime + 10 + Math.random() * 8;
      noiseBuf = buildNoise();
      ctx.onstatechange = function () {
        if (ctx && ctx.state === "running") evaluate();
      };
    } catch (e) {
      ctx = null; master = null; sfxBus = null;
    }
    return ctx;
  }

  function fade(param, value, dur) {
    try {
      var t = ctx.currentTime;
      if (param.cancelScheduledValues) param.cancelScheduledValues(t);
      if (param.setValueAtTime) param.setValueAtTime(param.value, t);
      param.linearRampToValueAtTime(value, t + dur);
    } catch (e) { /* still */ }
  }

  /* Ein Ton mit Hüllkurve, optional Tiefpass, Verstimmung und Vibrato. */
  function osc(t, midi, dur, o) {
    o = o || {};
    var node = ctx.createOscillator();
    node.type = o.type || "sine";
    node.frequency.setValueAtTime(o.freq || mtof(midi), t);
    if (o.detune) node.detune.setValueAtTime(o.detune, t);
    var a = o.a != null ? o.a : 0.02;
    var peak = o.vol != null ? o.vol : 0.2;
    var end = t + Math.max(dur, a + 0.06);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (o.hold) {
      g.gain.setValueAtTime(peak, Math.max(t + a, end - (o.release || 0.3)));
      g.gain.linearRampToValueAtTime(0.0001, end);
    } else {
      g.gain.exponentialRampToValueAtTime(0.0001, end);
    }
    var tail = node;
    if (o.lp) {
      var f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = o.lp;
      f.Q.value = o.q != null ? o.q : 0.5;
      node.connect(f);
      tail = f;
    }
    tail.connect(g);
    g.connect(o.dest || sfxBus);
    node.start(t);
    node.stop(end + 0.06);
    if (o.vib) {
      try {
        var lfo = ctx.createOscillator();
        lfo.frequency.value = 5.1;
        var lg = ctx.createGain();
        lg.gain.value = 3.2;
        lfo.connect(lg);
        lg.connect(node.detune);
        lfo.start(t);
        lfo.stop(end + 0.06);
      } catch (e) { /* still */ }
    }
    return node;
  }

  function blip(t, f0, f1, dur, vol, type, dest) {
    var node = ctx.createOscillator();
    node.type = type || "sine";
    node.frequency.setValueAtTime(f0, t);
    node.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(g);
    g.connect(dest || sfxBus);
    node.start(t);
    node.stop(t + dur + 0.04);
  }

  function noise(t, dur, dest, vol, f) {
    f = f || {};
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (f.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var node = src;
    if (f.type) {
      var bq = ctx.createBiquadFilter();
      bq.type = f.type;
      bq.frequency.setValueAtTime(f.from || 1000, t);
      if (f.to) bq.frequency.exponentialRampToValueAtTime(f.to, t + dur);
      bq.Q.value = f.q != null ? f.q : 0.8;
      src.connect(bq);
      node = bq;
    }
    node.connect(g);
    g.connect(dest || sfxBus);
    src.start(t, Math.random());
    src.stop(t + dur + 0.06);
    return g;
  }

  /* ---------- Instrumente ---------- */

  function playPad(t, chord, dur, vol, dest) {
    var midis = chordMidis(chord, 48);
    for (var i = 0; i < midis.length; i++) {
      osc(t, midis[i], dur, { type: "triangle", a: 0.9, hold: true, release: 1.5, vol: vol, lp: 700, detune: -5, dest: dest });
      osc(t, midis[i], dur, { type: "triangle", a: 1.1, hold: true, release: 1.6, vol: vol * 0.6, lp: 620, detune: 6, dest: dest });
    }
  }

  function playAcc(t, chord, dur, vol, dest) {
    var midis = chordMidis(chord, 55);
    for (var i = 0; i < midis.length; i++) {
      osc(t, midis[i], dur, { type: "sawtooth", a: 0.035, hold: true, release: 0.1, vol: vol, lp: 880, q: 0.7, detune: -7, dest: dest });
      osc(t, midis[i], dur, { type: "sawtooth", a: 0.045, hold: true, release: 0.12, vol: vol * 0.8, lp: 820, q: 0.7, detune: 7, dest: dest });
    }
  }

  function playBass(t, midi, dur, vol, dest, type) {
    osc(t, midi, dur, { type: type || "sine", a: 0.025, vol: vol, lp: 380, dest: dest });
    if (type === "triangle") osc(t, midi, dur * 0.7, { type: "sine", a: 0.02, vol: vol * 0.5, dest: dest });
  }

  function playLead(kind, t, midi, dur, vol, dest) {
    if (kind === "box") {
      osc(t, midi, Math.min(Math.max(dur, 0.35), 1.3), { type: "sine", a: 0.004, vol: vol, dest: dest });
      osc(t, midi + 12, Math.min(dur, 0.45), { type: "sine", a: 0.004, vol: vol * 0.26, dest: dest });
      osc(t, midi + 24, 0.16, { type: "sine", a: 0.003, vol: vol * 0.08, dest: dest });
    } else if (kind === "flute") {
      osc(t, midi, dur + 0.12, { type: "triangle", a: 0.085, vol: vol, lp: 1700, vib: true, dest: dest });
      osc(t, midi, dur + 0.1, { type: "sine", a: 0.12, vol: vol * 0.45, dest: dest });
    } else if (kind === "pluck") {
      osc(t, midi, Math.min(Math.max(dur, 0.3), 0.9), { type: "triangle", a: 0.006, vol: vol, lp: 1500, dest: dest });
      osc(t, midi + 12, 0.22, { type: "sine", a: 0.004, vol: vol * 0.22, dest: dest });
    } else { // reed – weiches Akkordeon/Klarinettenartig
      osc(t, midi, dur + 0.05, { type: "sawtooth", a: 0.05, hold: true, release: 0.12, vol: vol * 0.5, lp: 980, q: 1.0, vib: true, dest: dest });
      osc(t, midi, dur + 0.05, { type: "square", a: 0.055, hold: true, release: 0.12, vol: vol * 0.32, lp: 900, q: 0.8, dest: dest });
    }
  }

  function woodblock(t, vol, dest) {
    blip(t, 780, 640, 0.065, vol, "sine", dest);
  }
  function softKick(t, vol, dest) {
    blip(t, 100, 46, 0.17, vol, "sine", dest);
  }
  function brush(t, vol, dest) {
    noise(t, 0.06, dest, vol, { type: "bandpass", from: 2900, q: 0.8 });
  }
  function shaker(t, vol, dest) {
    noise(t, 0.045, dest, vol, { type: "highpass", from: 5200, q: 0.7 });
  }

  /* ---------- Sequencer ---------- */

  function scheduleStep(c, s) {
    var def = c.def, bus = c.bus;
    var t = c.startTime + s * def.stepDur;
    var stp = s % 8;
    var bar = Math.floor(s / 8);
    var chord = def.prog[bar % def.prog.length];
    var rootPc = parseChord(chord).pc;
    var city = def.style === "city";
    if (stp === 0) {
      if (!city) playPad(t, chord, def.stepDur * 8, 0.085, bus);
      playBass(t, rootMidi(rootPc, 36), def.stepDur * (city ? 2.8 : 5.5), city ? 0.22 : 0.2, bus, def.bassType);
    }
    if (city) {
      if (stp === 0) playAcc(t, chord, def.stepDur * 2.3, 0.06, bus);
      if (stp === 4) {
        playAcc(t, chord, def.stepDur * 1.7, 0.046, bus);
        playBass(t, rootMidi(rootPc, 36) + 7, def.stepDur * 2.1, 0.14, bus, def.bassType);
      }
      if (stp === 2 || stp === 6) woodblock(t, 0.07, bus);
      if (stp === 0 || stp === 4) { brush(t, 0.038, bus); softKick(t, 0.11, bus); } else if (stp % 2 === 1) brush(t, 0.02, bus);
    } else {
      if (stp === 4) playBass(t, rootMidi(rootPc, 36) + 7, def.stepDur * 2.4, 0.09, bus, "sine");
      if (stp === 3 || stp === 7) shaker(t, 0.016, bus);
    }
    var n = c.melody[s];
    if (n) playLead(def.lead, t, n.midi, n.len * def.stepDur * (city ? 0.86 : 0.95), def.leadVol, bus);
  }

  function advance(c) {
    c.nextStep += 1;
    if (c.nextStep >= c.def.totalSteps) {
      c.startTime += c.def.totalSteps * c.def.stepDur;
      c.nextStep = 0;
    }
  }

  function tick() {
    if (!ctx || ctx.state !== "running") return;
    var now = ctx.currentTime;
    if (cur) {
      // Nach langer Pause (Tab im Hintergrund) alte Schritte überspringen
      var guard = 0;
      while (cur.startTime + cur.nextStep * cur.def.stepDur < now && guard++ < 2000) advance(cur);
      var horizon = now + 0.45;
      guard = 0;
      while (cur.startTime + cur.nextStep * cur.def.stepDur < horizon && guard++ < 64) {
        scheduleStep(cur, cur.nextStep);
        advance(cur);
      }
    }
    if (st.sfxVolume > 0 && now >= nextAmbient && now >= ambientUntil) {
      var r = Math.random();
      var kind;
      if (st.area === "city" || (cur && cur.area === "city")) {
        kind = r < 0.42 ? "kids" : r < 0.72 ? "car" : "door";
        nextAmbient = now + 16 + Math.random() * 20;
      } else if (st.area === "farm" || (cur && cur.area === "farm")) {
        kind = r < 0.55 ? "bird" : r < 0.72 ? "bell" : null;
        nextAmbient = now + 22 + Math.random() * 23;
      }
      if (kind) ambient(kind);
      else if (nextAmbient < now) nextAmbient = now + 8;
    }
  }

  function startTimer() {
    if (schedTimer || typeof window === "undefined" || !window.setInterval) return;
    schedTimer = window.setInterval(tick, 120);
  }

  function stopCurrent() {
    if (!cur) return;
    var old = cur.bus;
    cur = null;
    if (!ctx || !old) return;
    try {
      var t = ctx.currentTime;
      old.gain.cancelScheduledValues(t);
      old.gain.setValueAtTime(Math.max(0.0001, old.gain.value), t);
      old.gain.linearRampToValueAtTime(0.0001, t + 1.2);
    } catch (e) { /* still */ }
    if (typeof window !== "undefined" && window.setTimeout) {
      window.setTimeout(function () {
        try { old.disconnect(); } catch (e) { /* still */ }
      }, 1500);
    }
  }

  function startTrack(area, index) {
    if (!ctx) return;
    var def = DEFS[area][index];
    var bus = ctx.createGain();
    var t0 = ctx.currentTime;
    bus.gain.setValueAtTime(0.0001, t0);
    bus.gain.linearRampToValueAtTime(1, t0 + 1.2);
    bus.connect(master);
    cur = { area: area, index: index, def: def, bus: bus, melody: def.melody, startTime: t0 + 0.15, nextStep: 0 };
    nextAmbient = t0 + 10 + Math.random() * 8;
    tick();
  }

  function evaluate() {
    if (!ctx || ctx.state !== "running" || !st.enabled || st.area === "none") {
      stopCurrent();
      return;
    }
    var idx = sel[st.area];
    if (cur && cur.area === st.area && cur.index === idx) return;
    stopCurrent();
    startTrack(st.area, idx);
  }

  /* ---------- Umgebungsgeräusche (leise, selten) ---------- */

  function kidsLaugh(t) {
    var n = 4 + Math.floor(Math.random() * 3);
    var base = 430 + Math.random() * 140;
    var band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1050;
    band.Q.value = 0.55;
    band.connect(sfxBus);
    for (var i = 0; i < n; i++) {
      var tt = t + i * (0.14 + Math.random() * 0.03);
      var f = base * (1 + (Math.random() - 0.5) * 0.08) * (i === 0 ? 1.16 : 1 - i * 0.035);
      for (var v = 0; v < 2; v++) {
        var ff = v === 0 ? f : f * 1.32;
        var vol = v === 0 ? 0.14 : 0.055;
        if (v === 1 && i % 2 === 0) continue;
        var o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.setValueAtTime(ff, tt);
        o.frequency.linearRampToValueAtTime(ff * 1.22, tt + 0.038);
        o.frequency.linearRampToValueAtTime(ff * 0.9, tt + 0.1);
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, tt);
        g.gain.linearRampToValueAtTime(vol, tt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.115);
        o.connect(g);
        g.connect(band);
        o.start(tt);
        o.stop(tt + 0.15);
      }
    }
    ambientUntil = t + n * 0.16 + 0.2;
  }

  function carPass(t) {
    var dur = 2.5;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(300, t);
    lp.frequency.exponentialRampToValueAtTime(720, t + 1.0);
    lp.frequency.exponentialRampToValueAtTime(230, t + dur);
    lp.Q.value = 0.6;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.17, t + 0.95);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp);
    lp.connect(g);
    g.connect(sfxBus);
    src.start(t, Math.random());
    src.stop(t + dur + 0.1);
    if (Math.random() < 0.45) {
      var th = t + 1.15;
      osc(th, 0, 0.3, { type: "square", freq: 392, a: 0.03, hold: true, release: 0.07, vol: 0.06, lp: 820, dest: sfxBus });
      osc(th, 0, 0.3, { type: "square", freq: 494, a: 0.03, hold: true, release: 0.07, vol: 0.045, lp: 820, dest: sfxBus });
    }
    ambientUntil = t + dur + 0.2;
  }

  function doorClose(t) {
    blip(t, 82, 42, 0.22, 0.23, "sine", sfxBus);
    noise(t + 0.025, 0.04, sfxBus, 0.12, { type: "bandpass", from: 1900, q: 1.1 });
    blip(t + 0.075, 170, 110, 0.05, 0.06, "triangle", sfxBus);
    ambientUntil = t + 0.5;
  }

  function birdChirp(t) {
    var n = 2 + Math.floor(Math.random() * 3);
    var base = 2300 + Math.random() * 600;
    for (var i = 0; i < n; i++) {
      var tt = t + i * (0.12 + Math.random() * 0.05);
      var o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(base, tt);
      o.frequency.linearRampToValueAtTime(base * (1.25 + Math.random() * 0.2), tt + 0.035);
      o.frequency.linearRampToValueAtTime(base * 0.82, tt + 0.075);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.linearRampToValueAtTime(0.085, tt + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.085);
      o.connect(g);
      g.connect(sfxBus);
      o.start(tt);
      o.stop(tt + 0.11);
    }
    ambientUntil = t + n * 0.16 + 0.15;
  }

  function cowBell(t) {
    var partials = [[1, 0.52, 0.13], [1.52, 0.34, 0.095], [2.37, 0.2, 0.06], [3.05, 0.12, 0.035]];
    var hits = [[0, 1], [0.27, 0.62]];
    for (var h = 0; h < hits.length; h++) {
      var tt = t + hits[h][0], mul = hits[h][1];
      for (var i = 0; i < partials.length; i++) {
        var p = partials[i];
        osc(tt, 0, p[1], { type: "triangle", freq: 730 * p[0], a: 0.004, vol: p[2] * mul, lp: 3200, dest: sfxBus });
        if (i < 2) osc(tt, 0, p[1] * 0.55, { type: "square", freq: 730 * p[0] * 1.004, a: 0.004, vol: p[2] * mul * 0.25, lp: 2600, dest: sfxBus });
      }
      noise(tt, 0.03, sfxBus, 0.035 * mul, { type: "bandpass", from: 2100, q: 1.6 });
    }
    ambientUntil = t + 0.85;
  }

  // Runde 28: Kuhglocke am Eierladen – läuft über den Soundeffekt-Regler
  function doorBell(t) {
    [0, 0.34].forEach(function (dt, i) {
      var base = i === 0 ? 552 : 522;
      var vol = i === 0 ? 0.15 : 0.09;
      var dur = i === 0 ? 1.7 : 1.15;
      [[1, 1, "triangle"], [1.51, 0.5, "sine"], [2.34, 0.3, "sine"], [3.11, 0.14, "triangle"], [4.08, 0.06, "sine"]].forEach(function (p) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = p[2];
        o.frequency.setValueAtTime(base * p[0] * 1.02, t + dt);
        o.frequency.exponentialRampToValueAtTime(base * p[0], t + dt + 0.1);
        g.gain.setValueAtTime(0.0001, t + dt);
        g.gain.exponentialRampToValueAtTime(vol * p[1], t + dt + 0.009);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dt + dur);
        o.connect(g);
        g.connect(sfxBus);
        o.start(t + dt);
        o.stop(t + dt + dur + 0.05);
      });
      var th = ctx.createOscillator();
      var tg = ctx.createGain();
      th.type = "square";
      th.frequency.setValueAtTime(150, t + dt);
      th.frequency.exponentialRampToValueAtTime(90, t + dt + 0.035);
      tg.gain.setValueAtTime(0.0001, t + dt);
      tg.gain.exponentialRampToValueAtTime(0.045, t + dt + 0.004);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.055);
      th.connect(tg);
      tg.connect(sfxBus);
      th.start(t + dt);
      th.stop(t + dt + 0.08);
    });
    ambientUntil = Math.max(ambientUntil, t + 1.7);
  }

  function ambient(kind) {
    if (!ensureCtx()) return false;
    if (ctx.state !== "running" && ctx.resume) {
      try {
        var pr = ctx.resume();
        if (pr && pr.catch) pr.catch(function () {});
      } catch (e) { /* still */ }
    }
    if (ctx.state !== "running") return false;
    var t = ctx.currentTime + 0.03;
    try {
      if (kind === "kids") { kidsLaugh(t); return true; }
      if (kind === "car") { carPass(t); return true; }
      if (kind === "door") { doorClose(t); return true; }
      if (kind === "bird") { birdChirp(t); return true; }
      if (kind === "bell") { cowBell(t); return true; }
    } catch (e) { /* still */ }
    return false;
  }

  /* ---------- Öffentliche Schnittstelle ---------- */

  function init() {
    // AudioContext wird erst beim ersten Bedienen angelegt (Autoplay-Regel der Browser)
    return apiState();
  }

  function unlock() {
    if (!ensureCtx()) return apiState();
    startTimer();
    try {
      if (ctx.state !== "running" && ctx.resume) {
        var pr = ctx.resume();
        if (pr && pr.then) pr.then(function () { evaluate(); }, function () {});
      }
    } catch (e) { /* still */ }
    evaluate();
    return apiState();
  }

  function setArea(area) {
    if (area !== "farm" && area !== "city" && area !== "none") return false;
    st.area = area;
    evaluate();
    return true;
  }

  function setTrack(area, index) {
    if (area !== "farm" && area !== "city") return false;
    index = Number(index);
    if (!(index === 0 || index === 1 || index === 2)) return false;
    sel[area] = index;
    if (st.area === area) evaluate();
    return true;
  }

  function getTrack(area) {
    return area === "farm" || area === "city" ? sel[area] : -1;
  }

  function tracks(area) {
    if (area !== "farm" && area !== "city") return [];
    return NAMES[area].map(function (name) { return { name: name }; });
  }

  function setEnabled(v) {
    st.enabled = !!v;
    if (master && ctx) fade(master.gain, st.enabled ? MUSIC_MAX * st.musicVolume : 0, 0.5);
    evaluate();
    return st.enabled;
  }

  function isEnabled() {
    return st.enabled;
  }

  function clampVol(v, fallback) {
    var n = Number(v);
    if (!isFinite(n)) return fallback;
    return Math.max(0, Math.min(1, n));
  }

  function setMusicVolume(v) {
    st.musicVolume = clampVol(v, DEFAULT_VOL);
    if (master && ctx) fade(master.gain, st.enabled ? MUSIC_MAX * st.musicVolume : 0, 0.12);
    return st.musicVolume;
  }

  function setSfxVolume(v) {
    st.sfxVolume = clampVol(v, DEFAULT_VOL);
    if (sfxBus && ctx) fade(sfxBus.gain, SFX_MAX * st.sfxVolume, 0.12);
    return st.sfxVolume;
  }

  function apiState() {
    var musicTarget = st.enabled ? MUSIC_MAX * st.musicVolume : 0;
    var sfxTarget = SFX_MAX * st.sfxVolume;
    return {
      area: st.area,
      enabled: st.enabled,
      unlocked: !!(ctx && ctx.state === "running"),
      playing: !!cur,
      activeTrack: cur ? cur.index : -1,
      tracks: { farm: sel.farm, city: sel.city },
      masterLevel: master && ctx ? master.gain.value : musicTarget,
      musicGain: master && ctx ? master.gain.value : musicTarget,
      sfxGain: sfxBus && ctx ? sfxBus.gain.value : sfxTarget,
      musicTarget: musicTarget,
      sfxTarget: sfxTarget,
      musicVolume: st.musicVolume,
      sfxVolume: st.sfxVolume,
    };
  }

  var api = {
    init: function () { init(); return apiState(); },
    unlock: unlock,
    setArea: setArea,
    getArea: function () { return st.area; },
    setTrack: setTrack,
    getTrack: getTrack,
    tracks: tracks,
    setEnabled: function (v) { return setEnabled(v); },
    isEnabled: isEnabled,
    setMusicVolume: setMusicVolume,
    setSfxVolume: setSfxVolume,
    ambient: ambient,
    playDoorBell: function () {
      if (!ensureCtx()) return false;
      startTimer();
      try {
        if (ctx.state !== "running" && ctx.resume) {
          var pr = ctx.resume();
          if (pr && pr.catch) pr.catch(function () {});
        }
      } catch (e) { /* still */ }
      try {
        doorBell(ctx.currentTime + 0.02);
        return true;
      } catch (e) {
        return false;
      }
    },
    state: apiState,
  };

  if (typeof window !== "undefined") window.MoosMusic = api;
})();
