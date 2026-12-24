/* Mooswinkel – Hof- und Stadtmusik (Runde 17, Lautstärken Runde 28, Themesong Runde 29, Kinder/Tiere Runde 42)
   Komponiert und spielt komplett im Browser: Web Audio API, keine Dateien, kein Netz.
   Sechs Stücke (3 Hof, 3 Stadt) sind Variationen eines gemeinsamen Marktplatz-Themas:
   weiche Fahrstuhl-/Bossa-/Lounge-Klänge mit Rhodes, Vibrafon, Flöte, Nylon-Gitarre,
   Glockenspiel, Kontrabass und leiser Bürsten-Percussion. Dazu seltene Umgebungsgeräusche.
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

  /* ---------- Noten, Akkorde, weiche Voicings ---------- */

  var NOTE = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
  var SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  var FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

  function mtof(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  // Akkord-Qualitäten: Dreiklang, Septime, None, 13 und Sus-Farben
  var QUALITIES = {
    "": [0, 4, 7],
    "m": [0, 3, 7],
    "6": [0, 4, 7, 9],
    "6/9": [0, 4, 7, 9, 14],
    "m6": [0, 3, 7, 9],
    "7": [0, 4, 7, 10],
    "maj7": [0, 4, 7, 11],
    "m7": [0, 3, 7, 10],
    "9": [0, 4, 7, 10, 14],
    "maj9": [0, 4, 7, 11, 14],
    "m9": [0, 3, 7, 10, 14],
    "13": [0, 4, 7, 10, 14, 21],
    "add9": [0, 4, 7, 14],
    "sus4": [0, 5, 7],
    "7sus4": [0, 5, 7, 10],
    "9sus4": [0, 5, 7, 10, 14],
    "m11": [0, 3, 7, 10, 14, 17],
  };

  // Rootless-Voicings für Klavier/Gitarre/Fläche: Terz, Quinte, Septime, None/13
  var VOICINGS = {
    "": [0, 4, 7],
    "m": [0, 3, 7],
    "6": [4, 7, 9, 14],
    "6/9": [4, 7, 9, 14],
    "m6": [3, 7, 9, 14],
    "7": [4, 7, 10, 14],
    "maj7": [4, 7, 11, 14],
    "m7": [3, 7, 10, 14],
    "9": [4, 7, 10, 14],
    "maj9": [4, 7, 11, 14],
    "m9": [3, 7, 10, 14],
    "13": [4, 10, 14, 21],
    "add9": [4, 7, 14],
    "sus4": [5, 7, 14],
    "7sus4": [5, 7, 10, 14],
    "9sus4": [5, 7, 10, 14],
    "m11": [3, 7, 10, 14, 17],
  };

  function parseChord(name) {
    var m = /^([A-G][#b]?)(.*)$/.exec(String(name || ""));
    var pc = m && NOTE[m[1]] != null ? NOTE[m[1]] : 0;
    var q = m ? m[2] || "" : "";
    if (!QUALITIES[q]) q = "";
    return { pc: pc, quality: q, iv: QUALITIES[q], voicing: VOICINGS[q] || VOICINGS[""] };
  }

  function rootMidi(pc, base) {
    return base + ((pc - (base % 12) + 12) % 12);
  }

  function chordMidis(ch, base) {
    var c = parseChord(ch);
    var root = rootMidi(c.pc, base == null ? 55 : base);
    return c.voicing.map(function (i) { return root + i; });
  }

  function pitchName(pc, flats) {
    var names = flats ? FLAT_NAMES : SHARP_NAMES;
    return names[(((pc % 12) + 12) % 12)];
  }

  /* ---------- Runde 29: Das Marktplatz-Thema (gemeinsamer Themesong) ----------
     Musiktheorie: I6/9–vi–IV–V | I6/9–vi–ii–V mit maj9/m9/13-Farben, sanfter Bossa-/Swing-
     Rhythmus und einem kurzen, singbaren Achttakt-Motiv in D-Dur. Die Melodie steigt
     in Takt 1–2 (F#–A–B–A / F#–E–D–F#), antwortet in Takt 3–4 über IV–V und führt
     in Takt 5–8 über die obere Lage zurück zur Dominante (C# als Leitton).      */
  var THEME = {
    name: "Marktplatz-Thema",
    key: "D-Dur",
    roots: [2, 11, 7, 9, 2, 11, 4, 9], // D, B, G, A | D, B, E, A
    bars: [
      [[0, 78, 3], [3, 81, 1], [4, 83, 2], [6, 81, 2]], // D6/9:   F#–A–B–A
      [[0, 78, 2], [2, 76, 2], [4, 74, 2], [6, 78, 2]], // Bm9:    F#–E–D–F#
      [[0, 79, 2], [2, 83, 1], [3, 81, 1], [4, 79, 2], [6, 78, 2]], // Gmaj9: G–B–A–G–F#
      [[0, 76, 3], [3, 74, 1], [4, 73, 2], [6, 76, 2]], // A13:    E–D–C#–E
      [[0, 81, 2], [2, 83, 1], [3, 81, 1], [4, 78, 2], [6, 76, 2]], // D6/9: A–B–A–F#–E
      [[0, 74, 2], [2, 78, 2], [4, 81, 2], [6, 78, 2]], // Bm9:    D–F#–A–F#
      [[0, 79, 2], [2, 78, 2], [4, 76, 2], [6, 74, 2]], // Em9:    G–F#–E–D
      [[0, 76, 2], [2, 74, 1], [3, 73, 1], [4, 71, 2], [6, 73, 2]], // A13: E–D–C#–B–C#
    ],
  };

  function buildProg(qualities, transpose, flats) {
    var tr = transpose || 0;
    return THEME.roots.map(function (pc, i) {
      return pitchName(pc + tr, flats) + qualities[i % qualities.length];
    });
  }

  function buildThemeMelody(transpose) {
    var tr = transpose || 0;
    var arr = new Array(64);
    for (var i = 0; i < 64; i++) arr[i] = null;
    for (var b = 0; b < THEME.bars.length; b++) {
      var bar = THEME.bars[b];
      for (var k = 0; k < bar.length; k++) {
        var n = bar[k];
        arr[b * 8 + n[0]] = { midi: n[1] + tr, len: n[2] };
      }
    }
    return arr;
  }

  function makeThemeMelody(def) {
    var base = buildThemeMelody(def.transpose || 0);
    var out = new Array(def.totalSteps);
    for (var r = 0; r < def.reps; r++) {
      for (var i = 0; i < 64; i++) {
        var n = base[i];
        out[r * 64 + i] = n ? { midi: n.midi, len: n.len } : null;
      }
    }
    return out;
  }

  function makeDef(o) {
    o.stepDur = 60 / o.bpm / 2; // ein Schritt = Achtelnote
    o.prog = buildProg(o.qualities, o.transpose || 0, o.flats);
    o.keyName = pitchName(THEME.roots[0] + (o.transpose || 0), o.flats) + "-Dur";
    o.totalSteps = o.reps * o.prog.length * 8;
    o.melody = makeThemeMelody(o);
    o.theme = THEME.name;
    o.loopSeconds = Math.round(o.totalSteps * o.stepDur * 10) / 10;
    return o;
  }

  var DEFS = {
    farm: [
      makeDef({
        name: "Morgenwiese", style: "farm", groove: "morning", bpm: 80, reps: 3, transpose: -2, flats: false,
        lead: "nylon", leadVol: 0.17, bassType: "sine", legato: 0.92,
        qualities: ["6/9", "m7", "maj7", "9", "6/9", "m7", "m7", "9"],
        padVol: 0.05, compVol: 0.038,
      }),
      makeDef({
        name: "Stalllaterne", style: "farm", groove: "lofi", bpm: 78, reps: 3, transpose: -7, flats: false,
        lead: "rhodes", leadVol: 0.145, bassType: "triangle", legato: 0.92, swing: 0.13,
        qualities: ["6/9", "m9", "maj7", "13", "6/9", "m9", "m9", "13"],
        padVol: 0.052, compVol: 0.04,
      }),
      makeDef({
        name: "Abendrot", style: "farm", groove: "ballad", bpm: 68, reps: 3, transpose: -9, flats: true,
        lead: "box", leadVol: 0.185, bassType: "sine", legato: 0.95,
        qualities: ["6/9", "m7", "maj9", "9", "6/9", "m7", "m7", "9"],
        padVol: 0.065, compVol: 0.03,
      }),
    ],
    city: [
      makeDef({
        name: "Marktplatz", style: "city", groove: "bossa", bpm: 102, reps: 3, transpose: 0, flats: false,
        lead: "vibes", leadVol: 0.145, bassType: "sine", legato: 0.9,
        qualities: ["6/9", "m9", "maj9", "13", "6/9", "m9", "m9", "13"],
        padVol: 0.046, compVol: 0.042, arpVol: 0.032,
      }),
      makeDef({
        name: "Glockenstraße", style: "city", groove: "swing", bpm: 110, reps: 3, transpose: -5, flats: false,
        lead: "flute", leadVol: 0.14, bassType: "triangle", legato: 0.9, swing: 0.18,
        qualities: ["6/9", "m7", "maj7", "13", "6/9", "m7", "m7", "13"],
        padVol: 0.04, compVol: 0.042,
      }),
      makeDef({
        name: "Wintermarkt", style: "city", groove: "winter", bpm: 92, reps: 3, transpose: -4, flats: true,
        lead: "glock", leadVol: 0.155, bassType: "sine", legato: 0.95,
        qualities: ["6/9", "m9", "maj9", "9", "6/9", "m9", "m9", "9"],
        padVol: 0.058, compVol: 0.034, arpVol: 0.028,
      }),
    ],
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

  /* ---------- Instrumente (Runde 29: weiche Fahrstuhl-/Bossa-/Lounge-Klänge) ---------- */

  // Warme Fläche: leiser, langsamer Streicher-/Orgel-Ersatz, tiefpassgefiltert
  function playPad(t, chord, dur, vol, dest) {
    var midis = chordMidis(chord, 48);
    for (var i = 0; i < midis.length; i++) {
      osc(t, midis[i], dur, { type: "triangle", a: 0.85, hold: true, release: 1.3, vol: vol, lp: 780, detune: -4, dest: dest });
      osc(t, midis[i], dur, { type: "sine", a: 1.0, hold: true, release: 1.4, vol: vol * 0.45, lp: 900, detune: 5, dest: dest });
    }
  }

  // Elektrisches Klavier (Rhodes-artig): weicher Sinus-Grundton mit Triangle-Körper und Glockenteil
  function playEP(t, midi, dur, vol, dest) {
    var d = Math.max(dur, 0.3);
    osc(t, midi, d, { type: "sine", a: 0.012, hold: true, release: 0.4, vol: vol, lp: 2200, dest: dest });
    osc(t, midi, d * 0.7, { type: "triangle", a: 0.016, hold: true, release: 0.3, vol: vol * 0.3, lp: 1200, dest: dest });
    osc(t, midi + 12, Math.min(d, 0.4), { type: "sine", a: 0.005, vol: vol * 0.13, dest: dest });
  }

  function playChordEP(t, chord, dur, vol, dest) {
    var midis = chordMidis(chord, 55);
    for (var i = 0; i < midis.length; i++) {
      var v = vol * (i === midis.length - 1 ? 0.82 : 1);
      osc(t, midis[i], dur, { type: "sine", a: 0.012, hold: true, release: 0.38, vol: v, lp: 1900, dest: dest });
      osc(t, midis[i] + 12, Math.min(dur, 0.35), { type: "sine", a: 0.006, vol: v * 0.11, dest: dest });
    }
  }

  // Vibrafon: weicher Anschlag, schimmernde Oktav-Obertöne (Marktplatz-Lead)
  function playVibes(t, midi, dur, vol, dest) {
    var d = Math.max(0.55, Math.min(dur, 2.2));
    osc(t, midi, d, { type: "sine", a: 0.004, hold: true, release: 0.55, vol: vol, dest: dest });
    osc(t, midi + 12, d * 0.8, { type: "sine", a: 0.003, vol: vol * 0.24, dest: dest });
    osc(t, midi + 24, d * 0.5, { type: "sine", a: 0.002, vol: vol * 0.07, dest: dest });
    osc(t, midi + 12, d * 0.55, { type: "sine", a: 0.003, detune: 7, vol: vol * 0.07, dest: dest });
  }

  // Glockenspiel/Celesta für Wintermarkt
  function playGlock(t, midi, dur, vol, dest) {
    var d = Math.max(0.5, Math.min(dur, 2.0));
    osc(t, midi, d, { type: "sine", a: 0.003, vol: vol, dest: dest });
    osc(t, midi + 12, d * 0.7, { type: "sine", a: 0.002, vol: vol * 0.22, dest: dest });
    osc(t, midi + 24, d * 0.45, { type: "sine", a: 0.002, vol: vol * 0.08, dest: dest });
  }

  // Nylon-Gitarre: runder Zupf ohne harten Anschlag; soft=true für leise Begleitung
  function playNylon(t, midi, dur, vol, dest, soft) {
    var d = Math.max(0.3, Math.min(dur, 1.0));
    osc(t, midi, d, { type: "triangle", a: 0.005, vol: vol, lp: 1500, dest: dest });
    osc(t, midi + 12, Math.min(d, 0.3), { type: "sine", a: 0.004, vol: vol * 0.16, dest: dest });
    if (!soft) noise(t, 0.022, dest, vol * 0.14, { type: "bandpass", from: 1900, to: 950, q: 1.2, attack: 0.002 });
  }

  // Musikdose / Spieluhr für Abendrot
  function playBox(t, midi, dur, vol, dest) {
    osc(t, midi, Math.min(Math.max(dur, 0.35), 1.4), { type: "sine", a: 0.004, vol: vol, dest: dest });
    osc(t, midi + 12, Math.min(dur, 0.45), { type: "sine", a: 0.004, vol: vol * 0.24, dest: dest });
    osc(t, midi + 24, 0.16, { type: "sine", a: 0.003, vol: vol * 0.07, dest: dest });
  }

  // Weiche Flöte (Glockenstraße): Dreieck + Sinus mit sanftem Vibrato und Hauch
  function playFlute(t, midi, dur, vol, dest) {
    osc(t, midi, dur + 0.12, { type: "triangle", a: 0.085, hold: true, release: 0.12, vol: vol, lp: 1650, vib: true, dest: dest });
    osc(t, midi, dur + 0.1, { type: "sine", a: 0.12, vol: vol * 0.4, dest: dest });
    noise(t, 0.12, dest, vol * 0.045, { type: "bandpass", from: 1300, to: 2000, q: 0.7, attack: 0.06 });
  }

  // Kontrabass: runder, tragender Sinus/Triangle mit kurzem Anschlag
  function playBass(t, midi, dur, vol, dest, type) {
    osc(t, midi, dur, { type: "sine", a: 0.018, hold: true, release: 0.26, vol: vol, lp: 420, dest: dest });
    osc(t, midi, dur, { type: "triangle", a: 0.022, hold: true, release: 0.26, vol: vol * (type === "triangle" ? 0.5 : 0.22), lp: 320, dest: dest });
  }

  function playLead(kind, t, midi, dur, vol, dest) {
    if (kind === "vibes") playVibes(t, midi, Math.max(dur * 1.35, 0.55), vol, dest);
    else if (kind === "rhodes") playEP(t, midi, Math.max(dur * 1.05, 0.36), vol, dest);
    else if (kind === "nylon" || kind === "pluck") playNylon(t, midi, dur * 1.05, vol, dest, false);
    else if (kind === "glock") playGlock(t, midi, Math.max(dur * 1.45, 0.55), vol, dest);
    else if (kind === "flute") playFlute(t, midi, dur, vol, dest);
    else if (kind === "box") playBox(t, midi, dur, vol, dest);
  }

  // Percussion: weich und leise, keine harten Holzblock-Schläge
  function softKick(t, vol, dest) {
    blip(t, 92, 44, 0.18, vol, "sine", dest);
  }
  function brush(t, vol, dest) {
    noise(t, 0.09, dest, vol, { type: "bandpass", from: 2500, to: 1700, q: 0.8, attack: 0.02 });
  }
  function shaker(t, vol, dest) {
    noise(t, 0.05, dest, vol, { type: "highpass", from: 4600, q: 0.7, attack: 0.008 });
  }
  function sleigh(t, vol, dest) {
    noise(t, 0.07, dest, vol, { type: "bandpass", from: 5200, to: 4000, q: 1.1, attack: 0.01 });
  }
  function softRide(t, vol, dest) {
    noise(t, 0.16, dest, vol, { type: "bandpass", from: 6200, to: 4800, q: 0.9, attack: 0.012 });
  }
  function rim(t, vol, dest) {
    blip(t, 520, 380, 0.04, vol, "triangle", dest);
  }

  function chordArpNote(chord, idx, base) {
    var midis = chordMidis(chord, base == null ? 60 : base);
    return midis[((idx % midis.length) + midis.length) % midis.length];
  }

  /* ---------- Sequencer: sechs Variationen des Marktplatz-Themas ---------- */

  function scheduleStep(c, s) {
    var def = c.def, bus = c.bus;
    var stepDur = def.stepDur;
    var stp = s % 8;
    var bar = Math.floor(s / 8);
    var chord = def.prog[bar % def.prog.length];
    var info = parseChord(chord);
    var rootPc = info.pc;
    var bassRoot = rootMidi(rootPc, 36);
    var bassFifth = bassRoot + 7;
    var bassThird = bassRoot + (info.iv[1] != null ? info.iv[1] : 4);
    var bassSixth = bassRoot + (info.iv.indexOf(3) >= 0 ? 8 : 9);
    var groove = def.groove || (def.style === "city" ? "bossa" : "ballad");
    var swing = def.swing || 0;
    var baseT = c.startTime + s * stepDur;
    var t = baseT + (swing && (s % 2) ? stepDur * swing : 0);
    var leadNote = c.melody[s];

    if (groove === "bossa") {
      // Marktplatz: sanfter Bossa-Nova-Puls mit Rhodes, Vibrafon, Nylon-Arpeggio und Bürsten
      if (stp === 0) {
        playPad(t, chord, stepDur * 8, def.padVol, bus);
        playChordEP(t, chord, stepDur * 2.2, def.compVol, bus);
        playBass(t, bassRoot, stepDur * 3.1, 0.175, bus, def.bassType);
        softKick(t, 0.05, bus);
        shaker(t, 0.014, bus);
      } else if (stp === 4) {
        playBass(t, bassFifth, stepDur * 2.3, 0.13, bus, def.bassType);
        softKick(t, 0.04, bus);
        shaker(t, 0.013, bus);
      } else if (stp === 3) {
        playChordEP(t, chord, stepDur * 1.25, def.compVol * 0.8, bus);
        rim(t, 0.018, bus);
        shaker(t, 0.007, bus);
      } else if (stp === 6) {
        playChordEP(t, chord, stepDur * 1.55, def.compVol * 0.88, bus);
        brush(t, 0.018, bus);
        rim(t, 0.014, bus);
        shaker(t, 0.011, bus);
      } else if (stp === 2) {
        brush(t, 0.017, bus);
        shaker(t, 0.011, bus);
      } else {
        shaker(t, 0.007, bus);
      }
      if (stp === 1 || stp === 2 || stp === 5 || stp === 7) {
        var arpIdx = stp === 1 ? 0 : stp === 2 ? 2 : stp === 5 ? 3 : 1;
        playNylon(t, chordArpNote(chord, arpIdx, 60), stepDur * 0.9, def.arpVol * (stp === 2 ? 0.85 : 1), bus, true);
      }
      if (stp % 2 === 0) shaker(baseT + stepDur * 0.5, 0.005, bus); // leise Sechzehntel-Bewegung
    } else if (groove === "morning") {
      // Morgenwiese: ruhiger Bossa-Lite mit Nylon-Lead, weichem Pad und wenig Percussion
      if (stp === 0) {
        playPad(t, chord, stepDur * 8, def.padVol, bus);
        playChordEP(t, chord, stepDur * 2.4, def.compVol, bus);
        playBass(t, bassRoot, stepDur * 3.2, 0.165, bus, def.bassType);
        softKick(t, 0.042, bus);
        shaker(t, 0.012, bus);
      } else if (stp === 4) {
        playBass(t, bassFifth, stepDur * 2.3, 0.115, bus, def.bassType);
        softKick(t, 0.032, bus);
        shaker(t, 0.011, bus);
      } else if (stp === 3) {
        playChordEP(t, chord, stepDur * 1.25, def.compVol * 0.72, bus);
        rim(t, 0.014, bus);
        shaker(t, 0.006, bus);
      } else if (stp === 6) {
        playChordEP(t, chord, stepDur * 1.55, def.compVol * 0.82, bus);
        brush(t, 0.015, bus);
        shaker(t, 0.01, bus);
      } else if (stp === 2) {
        brush(t, 0.014, bus);
        shaker(t, 0.009, bus);
      } else {
        shaker(t, 0.006, bus);
      }
    } else if (groove === "swing") {
      // Glockenstraße: leichter Swing mit Flöte, Rhodes, Walking-Bass und Ride/Bürsten
      if (stp === 0) {
        playPad(t, chord, stepDur * 8, def.padVol, bus);
        playChordEP(t, chord, stepDur * 2.6, def.compVol, bus);
        playBass(t, bassRoot, stepDur * 1.7, 0.16, bus, def.bassType);
        softKick(t, 0.048, bus);
        softRide(t, 0.016, bus);
      } else if (stp === 2) {
        playBass(t, bassThird, stepDur * 1.6, 0.135, bus, def.bassType);
        brush(t, 0.026, bus);
        softRide(t, 0.015, bus);
      } else if (stp === 4) {
        playChordEP(t, chord, stepDur * 2.0, def.compVol * 0.76, bus);
        playBass(t, bassFifth, stepDur * 1.7, 0.145, bus, def.bassType);
        softKick(t, 0.04, bus);
        brush(t, 0.02, bus);
        softRide(t, 0.016, bus);
      } else if (stp === 6) {
        playBass(t, bassSixth, stepDur * 1.7, 0.125, bus, def.bassType);
        brush(t, 0.024, bus);
        softRide(t, 0.014, bus);
      } else {
        softRide(t, 0.008, bus);
      }
      if (stp % 2 === 1) brush(baseT + stepDur * 0.5 + stepDur * swing * 0.5, 0.012, bus);
    } else if (groove === "winter") {
      // Wintermarkt: luftiger Halbzeit-Lounge mit Glockenspiel, Schlittenglocken und Pad
      if (stp === 0) {
        playPad(t, chord, stepDur * 8, def.padVol, bus);
        playChordEP(t, chord, stepDur * 3.6, def.compVol, bus);
        playBass(t, bassRoot, stepDur * 4.6, 0.16, bus, def.bassType);
        softKick(t, 0.038, bus);
      } else if (stp === 4) {
        playBass(t, bassFifth, stepDur * 2.8, 0.1, bus, def.bassType);
        brush(t, 0.015, bus);
        sleigh(t, 0.011, bus);
      } else if (stp === 2 || stp === 6) {
        brush(t, 0.014, bus);
        sleigh(t, 0.01, bus);
      } else {
        sleigh(t, 0.009, bus);
      }
      if (stp === 2 || stp === 4 || stp === 6 || stp === 7) {
        var wIdx = stp === 2 ? 0 : stp === 4 ? 2 : stp === 6 ? 1 : 3;
        playNylon(t, chordArpNote(chord, wIdx, 60), stepDur * 1.1, def.arpVol, bus, true);
      }
    } else if (groove === "lofi") {
      // Stalllaterne: warmer, langsamer Rhodes-Swing mit Bürsten
      if (stp === 0) {
        playPad(t, chord, stepDur * 8, def.padVol, bus);
        playChordEP(t, chord, stepDur * 2.8, def.compVol, bus);
        playBass(t, bassRoot, stepDur * 3.0, 0.16, bus, def.bassType);
        softKick(t, 0.04, bus);
      } else if (stp === 4) {
        playChordEP(t, chord, stepDur * 2.2, def.compVol * 0.76, bus);
        playBass(t, bassFifth, stepDur * 2.4, 0.11, bus, def.bassType);
        brush(t, 0.025, bus);
        softKick(t, 0.032, bus);
      } else if (stp === 2 || stp === 6) {
        brush(t, 0.022, bus);
        if (stp === 6) rim(t, 0.012, bus);
      } else {
        softRide(t, 0.007, bus);
      }
      if (stp === 7) playBass(t, bassFifth, stepDur * 0.8, 0.07, bus, def.bassType);
    } else if (groove === "ballad") {
      // Abendrot: langsame Ballade mit Spieluhr, Pad und ganz wenig Percussion
      if (stp === 0) {
        playPad(t, chord, stepDur * 8, def.padVol, bus);
        playChordEP(t, chord, stepDur * 4.4, def.compVol, bus);
        playBass(t, bassRoot, stepDur * 5.0, 0.15, bus, def.bassType);
        softKick(t, 0.034, bus);
      } else if (stp === 4) {
        playBass(t, bassFifth, stepDur * 3.2, 0.085, bus, def.bassType);
        brush(t, 0.015, bus);
      } else if (stp === 6) {
        brush(t, 0.012, bus);
        shaker(t, 0.007, bus);
      } else if (stp === 3 || stp === 7) {
        shaker(t, 0.006, bus);
      }
    }

    if (leadNote) {
      playLead(def.lead, t, leadNote.midi, leadNote.len * stepDur * (def.legato || 0.92), def.leadVol, bus);
    }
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
        // Runde 42: Stadtatmosphäre – Kinder, Hund, Katze, Auto, Tür, Vogel (leise, nicht zu dicht)
        kind = r < 0.3 ? "kids" : r < 0.48 ? "dog" : r < 0.66 ? "cat" : r < 0.82 ? "car" : r < 0.92 ? "door" : "bird";
        nextAmbient = now + 9 + Math.random() * 9;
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

  /* ---------- Runde 42: Kinderstimmen, Hund und Katze (Formantsynthese) ----------
     Kinder (ca. 6–10 Jahre): Sprech-F0 ~260–300 Hz, Lachen ~380–500 Hz mit
     Rise–Fall-Kontur; Formanten F1 500–1200, F2 1500–3200, F3 3300–3800 Hz,
     heller Flach-Tilt (Hochpass ~290 Hz, Präsenz 1–4 kHz, sanfter Hochcut).
     Hund (klein): Japsen 80–150 ms, F0 700–900 Hz (Chevron), Formant-Cluster 2–3 kHz,
     viel Hauch. Katze: Miauen 500–750 ms, F0 520–600 Hz mit Bogen, F1 ~1450, F2 ~3050 Hz.
     Alle Pegel bewusst leise (Hintergrundatmosphäre, Spitzen um 0.05–0.08). */

  // Vokal-Formanten für Kinderstimmen: [F1, F2, F3] in Hz
  var KID_VOWEL = {
    i: [520, 2850, 3650],  // "hi", "mi"
    e: [700, 2500, 3600],  // "he", "hej"
    a: [1050, 1950, 3500], // "ha", "ja"
    o: [660, 1600, 3450],  // "lo"
    u: [540, 1700, 3500],  // "hu"
  };

  function rampFreq(param, f, t, dur) {
    if (typeof f === "number") { param.setValueAtTime(f, t); return; }
    if (!f || !f.length) return;
    if (typeof f[0] === "number") {
      // [startHz, endHz, ...]: gleichmäßig über die Dauer verteilt
      param.setValueAtTime(f[0], t);
      for (var j = 1; j < f.length; j++) param.linearRampToValueAtTime(f[j], t + dur * (j / (f.length - 1)));
      return;
    }
    for (var i = 0; i < f.length; i++) {
      var hz = f[i][1];
      var when = t + Math.min(dur, Math.max(0, f[i][0]) * dur);
      if (i === 0) param.setValueAtTime(hz, t);
      else param.linearRampToValueAtTime(hz, when);
    }
  }

  /* Eine Formantstimme: Sägezahn + Dreieck durch drei parallele Bandpässe (F1–F3),
     dazu ein leiser Direktanteil und optional ein Hauch (Rauschen). o.pitch, o.f1, o.f2
     sind entweder Hz-Zahlen oder Punktlisten [[anteil 0..1, Hz], ...]. */
  function formantVoice(o) {
    var t = o.t, dur = o.dur;
    var attack = o.attack != null ? o.attack : 0.018;
    var out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(o.vol, t + attack);
    if (o.hold) {
      var rel = o.release != null ? o.release : 0.05;
      out.gain.setValueAtTime(o.vol, Math.max(t + attack, t + dur - rel));
      out.gain.linearRampToValueAtTime(0.0001, t + dur);
    } else {
      out.gain.linearRampToValueAtTime(o.vol * 0.72, t + dur * 0.55);
      out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    // weiche Begrenzung: kein Dröhnen, keine schrillen Höhen
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass"; hp.frequency.value = o.hp || 290; hp.Q.value = 0.6;
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = o.lp || 6800; lp.Q.value = 0.5;
    out.connect(hp); hp.connect(lp); lp.connect(sfxBus);

    var srcGain = ctx.createGain();
    srcGain.gain.value = o.srcGain != null ? o.srcGain : 0.5;
    var mkSrc = function (type, mul, lvl) {
      var n = ctx.createOscillator();
      n.type = type;
      var pts = o.pitch || [[0, 300]];
      for (var i = 0; i < pts.length; i++) {
        var f = pts[i][1] * mul;
        var when = t + Math.min(dur, Math.max(0, pts[i][0]) * dur);
        if (i === 0) n.frequency.setValueAtTime(f, t);
        else n.frequency.linearRampToValueAtTime(f, when);
      }
      var g = ctx.createGain(); g.gain.value = lvl;
      n.connect(g); g.connect(srcGain);
      n.start(t); n.stop(t + dur + 0.06);
    };
    mkSrc("sawtooth", 1, 0.7);
    mkSrc("triangle", 1, 0.45);
    if (o.dup) mkSrc("sawtooth", 1.006, 0.25);

    var qs = o.q || [5.5, 6.5, 7];
    var mkFmt = function (f, q, gain) {
      var b = ctx.createBiquadFilter();
      b.type = "bandpass";
      b.Q.value = q;
      rampFreq(b.frequency, f, t, dur);
      var g = ctx.createGain(); g.gain.value = gain;
      srcGain.connect(b); b.connect(g); g.connect(out);
    };
    mkFmt(o.f1, qs[0], 1.0);
    mkFmt(o.f2, qs[1], 0.62);
    mkFmt(o.f3 != null ? o.f3 : 3550, qs[2], 0.28);
    var dg = ctx.createGain();
    dg.gain.value = o.direct != null ? o.direct : 0.2;
    srcGain.connect(dg); dg.connect(out);
    if (o.breath) {
      noise(t, dur, out, o.breath, { type: "bandpass", from: o.breathHz || 2500, q: 0.9, attack: attack * 1.3 });
    }
  }

  // Eine Kindsilbe: F0-Kontur steigt an und fällt (Rise–Fall), Vokalformanten in Kinderlage
  function childSyllable(t, f0, vowel, dur, vol, rise, shift) {
    var v = KID_VOWEL[vowel] || KID_VOWEL.a;
    var sc = shift || 1;
    formantVoice({
      t: t, dur: dur, vol: vol,
      pitch: [[0, f0 * 0.9], [0.3, f0 * (rise || 1.2)], [0.62, f0 * 1.05], [1, f0 * 0.84]],
      f1: [v[0] * sc * 0.95, v[0] * sc], f2: v[1] * sc, f3: v[2] * sc,
      attack: 0.018, hold: true, release: dur * 0.42,
      breath: vol * 0.1, breathHz: 2600 * sc, hp: 290, lp: 6800,
      srcGain: 0.5, direct: 0.2
    });
  }

  function kidsLaugh(t) {
    var mode = Math.random();
    var shift = 0.96 + Math.random() * 0.09; // leicht unterschiedliche Kinderstimmen
    var f0 = 385 + Math.random() * 70;        // Lach-Grundton ~385–455 Hz
    var n = 0, i, tt = t, dur, end = t + 0.6;
    if (mode < 0.34) {
      // Kichern: 4–6 kurze, helle "hi/hi/hi"-Silben, leicht abfallend
      n = 4 + Math.floor(Math.random() * 3);
      for (i = 0; i < n; i++) {
        dur = 0.115 + Math.random() * 0.03;
        childSyllable(tt, f0 * (1.04 - i * 0.022) * (1 + (Math.random() - 0.5) * 0.05), (i % 3 === 1 ? "e" : "i"), dur, (0.108 - i * 0.006) * (0.9 + Math.random() * 0.2), 1.2, shift);
        tt += dur + 0.045 + Math.random() * 0.035;
      }
      end = tt + 0.08;
    } else if (mode < 0.64) {
      // Lachen: 3–4 "ha-ha-ha" (Rise–Fall), etwas tiefer als das Kichern
      n = 3 + Math.floor(Math.random() * 2);
      for (i = 0; i < n; i++) {
        dur = 0.165 + Math.random() * 0.04;
        childSyllable(tt, f0 * (0.97 - i * 0.03), (i === n - 1 && Math.random() < 0.3 ? "e" : "a"), dur, (0.118 - i * 0.008) * (0.9 + Math.random() * 0.2), 1.26, shift);
        tt += dur + 0.05 + Math.random() * 0.035;
      }
      end = tt + 0.08;
    } else if (mode < 0.84) {
      // Kleiner Ruf: "Hal-lo!" oder "Ju-hu!" – kindliche Sprechlage 280–330 Hz
      var cf = (285 + Math.random() * 45) * shift;
      if (Math.random() < 0.5) {
        childSyllable(tt, cf * 1.04, "a", 0.18, 0.108, 1.16, shift);
        childSyllable(tt + 0.235, cf * 1.16, "o", 0.26, 0.104, 1.1, shift);
        end = tt + 0.56;
      } else {
        childSyllable(tt, cf * 1.16, "u", 0.15, 0.108, 1.14, shift);
        childSyllable(tt + 0.2, cf * 1.24, "u", 0.24, 0.098, 1.12, shift);
        end = tt + 0.52;
      }
      n = 2;
    } else {
      // Zwei Kinder durcheinander: Lachen und Kichern versetzt
      var f0b = f0 * (0.95 + Math.random() * 0.12);
      childSyllable(t, f0, "a", 0.18, 0.098, 1.26, shift);
      childSyllable(t + 0.16, f0b * 1.07, "i", 0.13, 0.078, 1.2, 1.05);
      childSyllable(t + 0.28, f0 * 0.97, "a", 0.18, 0.09, 1.25, shift);
      childSyllable(t + 0.4, f0b * 1.03, "e", 0.12, 0.072, 1.2, 1.05);
      childSyllable(t + 0.52, f0 * 0.95, "a", 0.17, 0.08, 1.22, shift);
      n = 5;
      end = t + 0.8;
    }
    ambientUntil = Math.max(ambientUntil, end + 0.1);
  }

  // Kleiner Hund: 1–3 Japsen, F0 ~700–900 Hz mit schnellem Hoch–Runter, Formanten ~2–3 kHz
  function dogBark(t) {
    var n = 1 + Math.floor(Math.random() * 3);
    var base = (700 + Math.random() * 110) * (n === 1 && Math.random() < 0.35 ? 1.12 : 1);
    var tt = t;
    for (var i = 0; i < n; i++) {
      var dur = 0.092 + Math.random() * 0.042; // 92–134 ms
      var f = base * (1 - i * 0.045) * (1 + (Math.random() - 0.5) * 0.07);
      var vol = (i === n - 1 && n > 1 ? 0.088 : 0.108) * (0.9 + Math.random() * 0.2);
      formantVoice({
        t: tt, dur: dur, vol: vol,
        pitch: [[0, f * 0.8], [0.24, f * 1.14], [0.5, f * 1.02], [1, f * 0.64]],
        f1: [2050, 2500], f2: [3000, 3300], f3: 3900,
        q: [2.2, 2.8, 4.2],
        attack: 0.008, hold: true, release: 0.038,
        breath: 0.12, breathHz: 2350, hp: 330, lp: 5400,
        srcGain: 0.55, direct: 0.42, dup: true
      });
      tt += dur + 0.065 + Math.random() * 0.06;
    }
    ambientUntil = Math.max(ambientUntil, tt + 0.1);
  }

  // Katze: freundliches Miauen (520–600 Hz, sanfter Bogen, F1 ~1450, F2 ~3050 Hz),
  // manchmal zweisilbig "mi-aou"
  function catMeow(t) {
    var base = 520 + Math.random() * 70;
    var vol = 0.105;
    if (Math.random() < 0.62) {
      var dur = 0.54 + Math.random() * 0.18; // 540–720 ms
      formantVoice({
        t: t, dur: dur, vol: vol,
        pitch: [[0, base * 0.94], [0.2, base * 1.04], [0.42, base * 1.24], [0.68, base * 1.1], [1, base * 0.84]],
        f1: [[0, 950], [0.4, 1480], [0.75, 1300], [1, 1050]],
        f2: [[0, 3000], [0.45, 2750], [1, 2500]], f3: 3600,
        q: [3.2, 4.5, 6],
        attack: 0.085, hold: true, release: dur * 0.42,
        breath: 0.03, breathHz: 2600, hp: 380, lp: 5300,
        srcGain: 0.5, direct: 0.16, dup: true
      });
      ambientUntil = Math.max(ambientUntil, t + dur + 0.15);
    } else {
      var d1 = 0.2 + Math.random() * 0.05, d2 = 0.42 + Math.random() * 0.1;
      formantVoice({
        t: t, dur: d1, vol: vol * 0.85,
        pitch: [[0, base * 0.98], [0.5, base * 1.12], [1, base * 1.06]],
        f1: [[0, 620], [0.6, 900], [1, 1050]], f2: [[0, 3000], [1, 2750]], f3: 3650,
        q: [3.4, 5, 6],
        attack: 0.055, hold: true, release: d1 * 0.35,
        breath: 0.025, breathHz: 2700, hp: 380, lp: 5300,
        srcGain: 0.5, direct: 0.15
      });
      var t2 = t + d1 + 0.055;
      formantVoice({
        t: t2, dur: d2, vol: vol,
        pitch: [[0, base * 1.08], [0.28, base * 1.26], [0.62, base * 1.12], [1, base * 0.82]],
        f1: [[0, 1000], [0.35, 1480], [0.7, 1250], [1, 780]],
        f2: [[0, 2950], [0.4, 2700], [1, 2250]], f3: 3550,
        q: [3.2, 4.5, 6],
        attack: 0.035, hold: true, release: d2 * 0.45,
        breath: 0.028, breathHz: 2500, hp: 380, lp: 5200,
        srcGain: 0.5, direct: 0.15, dup: true
      });
      ambientUntil = Math.max(ambientUntil, t2 + d2 + 0.15);
    }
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
      if (kind === "dog") { dogBark(t); return true; }
      if (kind === "cat") { catMeow(t); return true; }
      if (kind === "car") { carPass(t); return true; }
      if (kind === "door") { doorClose(t); return true; }
      if (kind === "bird") { birdChirp(t); return true; }
      if (kind === "bell") { cowBell(t); return true; }
    } catch (e) { /* still */ }
    return false;
  }

  /* ---------- Runde 34: Motorengeräusch beim Fahren ----------
     Eigener Synthese-Loop über den Soundeffekt-Regler: tiefer Sägezahn-Kern,
     Sub-Oszillator, leicht verstimmte Oktave, tiefes Rollrauschen und ein
     langsames „Chuggen“ auf dem Tiefpassfilter. Start/Stopp weich geblendet,
     Pegel (0..1) hebt Tonhöhe und Klangfarbe leicht an. */

  var eng = null; // { gain, lp, lfo, oscs, src, level, on, fadeTimer }

  function buildEngine() {
    if (eng) return eng;
    var g = ctx.createGain();
    g.gain.value = 0.0001;
    g.connect(sfxBus);
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 240;
    lp.Q.value = 0.9;
    lp.connect(g);
    var mk = function (type, freq, vol) {
      var o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      var og = ctx.createGain();
      og.gain.value = vol;
      o.connect(og);
      og.connect(lp);
      o.start();
      return o;
    };
    var oscs = [mk("sawtooth", 58, 0.34), mk("triangle", 29, 0.5), mk("sawtooth", 116, 0.12)];
    // unruhiges Nageln: LFO bewegt die Filterfrequenz langsam auf und ab
    var lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 8.5;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 40;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();
    // Rollgeräusch (tiefes Rauschen)
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var nf = ctx.createBiquadFilter();
    nf.type = "lowpass";
    nf.frequency.value = 150;
    nf.Q.value = 0.6;
    var ng = ctx.createGain();
    ng.gain.value = 0.2;
    src.connect(nf);
    nf.connect(ng);
    ng.connect(g);
    src.start(0, 0.3);
    eng = { gain: g, lp: lp, lfo: lfo, lfoGain: lfoGain, src: src, oscs: oscs, level: 0.5, on: false, fadeTimer: null };
    return eng;
  }

  function engineTargetGain(level) {
    return 0.4 * (0.75 + 0.25 * level);
  }

  function applyEngineLevel(level) {
    if (!eng || !ctx) return;
    eng.level = Math.max(0, Math.min(1, Number(level) || 0));
    var f = 42 + eng.level * 38; // 42..80 Hz Grundton
    var t = ctx.currentTime;
    try {
      if (eng.oscs[0].frequency.setTargetAtTime) {
        eng.oscs[0].frequency.setTargetAtTime(f, t, 0.08);
        eng.oscs[1].frequency.setTargetAtTime(f * 0.5, t, 0.08);
        eng.oscs[2].frequency.setTargetAtTime(f * 2.01, t, 0.08);
        eng.lp.frequency.setTargetAtTime(190 + eng.level * 160, t, 0.1);
        eng.lfo.frequency.setTargetAtTime(6.5 + eng.level * 5.5, t, 0.1);
      } else {
        eng.oscs[0].frequency.value = f;
        eng.oscs[1].frequency.value = f * 0.5;
        eng.oscs[2].frequency.value = f * 2.01;
        eng.lp.frequency.value = 190 + eng.level * 160;
        eng.lfo.frequency.value = 6.5 + eng.level * 5.5;
      }
      if (eng.gain.gain.setTargetAtTime) {
        eng.gain.gain.setTargetAtTime(eng.on ? engineTargetGain(eng.level) : 0.0001, t, 0.1);
      }
    } catch (e) { /* still */ }
  }

  function startEngine() {
    if (!ensureCtx()) return false;
    startTimer();
    try {
      if (ctx.state !== "running" && ctx.resume) {
        var pr = ctx.resume();
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) { /* still */ }
    var e = buildEngine();
    e.on = true;
    if (e.fadeTimer) { window.clearTimeout(e.fadeTimer); e.fadeTimer = null; }
    fade(e.gain.gain, engineTargetGain(e.level), 0.35);
    applyEngineLevel(e.level);
    return true;
  }

  function stopEngine() {
    if (!eng || !ctx) return false;
    eng.on = false;
    try { fade(eng.gain.gain, 0.0001, 0.32); } catch (e) { /* still */ }
    applyEngineLevel(eng.level);
    return true;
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
    return DEFS[area].map(function (d) {
      return { name: d.name, key: d.keyName, bpm: d.bpm, groove: d.groove, lead: d.lead, theme: d.theme, loopSeconds: d.loopSeconds };
    });
  }

  // Runde 29: lesbarer Bauplan aller sechs Themesong-Variationen (auch für Tests)
  function plan() {
    function pack(area) {
      return DEFS[area].map(function (d) {
        return {
          name: d.name, key: d.keyName, bpm: d.bpm, groove: d.groove, lead: d.lead, leadVol: d.leadVol,
          theme: d.theme, transpose: d.transpose || 0, reps: d.reps, bars: d.prog.length,
          swing: d.swing || 0, legato: d.legato || 0.92,
          loopSeconds: d.loopSeconds, prog: d.prog.slice(),
          noteCount: d.melody.filter(function (n) { return !!n; }).length,
        };
      });
    }
    return {
      theme: { name: THEME.name, key: THEME.key, bars: THEME.bars.map(function (b) { return b.map(function (n) { return n.slice(); }); }) },
      tracks: { farm: pack("farm"), city: pack("city") },
    };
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
      theme: THEME.name,
      active: cur ? { name: cur.def.name, key: cur.def.keyName, bpm: cur.def.bpm, groove: cur.def.groove, lead: cur.def.lead, loopSeconds: cur.def.loopSeconds } : null,
      tracks: { farm: sel.farm, city: sel.city },
      masterLevel: master && ctx ? master.gain.value : musicTarget,
      musicGain: master && ctx ? master.gain.value : musicTarget,
      sfxGain: sfxBus && ctx ? sfxBus.gain.value : sfxTarget,
      musicTarget: musicTarget,
      sfxTarget: sfxTarget,
      musicVolume: st.musicVolume,
      sfxVolume: st.sfxVolume,
      engine: {
        running: !!(eng && eng.on),
        level: eng ? +eng.level.toFixed(2) : 0,
        gain: eng && ctx ? +eng.gain.gain.value.toFixed(4) : 0,
        target: eng ? +engineTargetGain(eng.level).toFixed(4) : 0,
      },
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
    plan: plan,
    startEngine: function () { return startEngine(); },
    stopEngine: function () { return stopEngine(); },
    setEngineLevel: function (level) { applyEngineLevel(level); return eng ? eng.level : 0; },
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
