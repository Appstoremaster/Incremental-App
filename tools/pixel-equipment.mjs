import { Px, C } from "./pixel-lib.mjs";

/* ============================================================
   Runde 37: Universelle Tier-Ausrüstung
   Vorbild: die Accessoires (Props) aus dem Pokémon-Musical der
   5. Generation (Schwarz/Weiß) – ergänzt um Alltagsgegenstände.
   Jedes Teil passt zu jedem Tier. Werte sind bewusst Min-Max:
   jedes Teil hat mindestens einen Plus- und einen Minuswert.
   ============================================================ */

export const EQUIPMENT_ITEMS = [
  // ---------- Kopf ----------
  { id: "zylinder", name: "Zylinder", desc: "Vornehmer schwarzer Zylinder mit rotem Band – elegant, aber langsam.", style: "Schick", home: "head", price: 2, fx: { defense: 2, speed: -1 } },
  { id: "strohhut", name: "Strohhut", desc: "Breiter Strohhut für sonnige Tage: schützt, drückt aber den Angriff.", style: "Speziell", home: "head", price: 1, fx: { health: 3, defense: 1, attack: -1 } },
  { id: "cowboyhut", name: "Cowboyhut", desc: "Wildlederner Cowboyhut: flink und angriffslustig, kostet Ausdauer.", style: "Cool", home: "head", price: 2, fx: { attack: 1, speed: 1, stamina: -1 } },
  { id: "hexenhut", name: "Hexenhut", desc: "Spitzer Zauberhut mit Stern: stark und wehrhaft, aber schnell müde.", style: "Speziell", home: "head", price: 2, fx: { attack: 2, defense: 1, stamina: -2 } },
  { id: "krone", name: "Krone", desc: "Goldene Krone mit Edelsteinen: würdevoll und stark, dafür schwer.", style: "Schick", home: "head", price: 3, fx: { attack: 2, defense: 2, speed: -2 } },
  { id: "kochmuetze", name: "Kochmütze", desc: "Hohe weiße Kochmütze: gesund und ausdauernd, aber kein Kämpfer.", style: "Cool", home: "head", price: 1, fx: { health: 3, stamina: 1, attack: -1 } },
  { id: "narrenkappe", name: "Narrenkappe", desc: "Bunte Kappe mit drei Zipfeln und Schellen: flink, aber ungeschützt.", style: "Speziell", home: "head", price: 2, fx: { speed: 2, stamina: 1, defense: -1 } },
  { id: "zipfelmuetze", name: "Rote Zipfelmütze", desc: "Rote Zipfelmütze mit Bommel: warm und gesund, ein wenig langsam.", style: "Speziell", home: "head", price: 1, fx: { defense: 1, health: 3, speed: -1 } },
  { id: "helm", name: "Helm", desc: "Schlichter Eisenhelm: zäh und geschützt, aber unbequem langsam.", style: "Speziell", home: "head", price: 2, fx: { defense: 2, health: 2, speed: -2 } },
  { id: "wikingerhelm", name: "Wikingerhelm", desc: "Helm mit Hörnern: kampfstark und zäh, dafür etwas träge.", style: "Cool", home: "head", price: 2, fx: { attack: 2, defense: 1, speed: -1 } },
  { id: "barett", name: "Barett", desc: "Weiches Barett: flink und angriffslustig, aber kaum Schutz.", style: "Speziell", home: "head", price: 1, fx: { attack: 1, speed: 1, defense: -1 } },
  { id: "diadem", name: "Diadem", desc: "Goldenes Diadem mit Juwelen: edel und angriffslustig, kostet Ausdauer.", style: "Schick", home: "head", price: 3, fx: { attack: 2, defense: 1, stamina: -2 } },
  { id: "piratenhut", name: "Piratenhut", desc: "Dreispitziger Piratenhut mit Totenkopf: angriffslustig und ausdauernd.", style: "Cool", home: "head", price: 2, fx: { attack: 2, stamina: 1, defense: -1 } },
  { id: "aufziehschluessel", name: "Aufziehschlüssel", desc: "Goldener Aufziehschlüssel: macht flink und ausdauernd, aber schwach.", style: "Speziell", home: "head", price: 1, fx: { speed: 2, stamina: 2, attack: -1 } },
  { id: "blumenkranz", name: "Blumenkranz", desc: "Kranz aus Blättern und Blumen: gesund und wehrhaft, bremst etwas.", style: "Drollig", home: "head", price: 1, fx: { health: 3, defense: 1, speed: -1 } },

  // ---------- Gesicht ----------
  { id: "sonnenbrille", name: "Sonnenbrille", desc: "Coole dunkle Sonnenbrille: schnell und ausdauernd, aber ungeschützt.", style: "Cool", home: "face", price: 2, fx: { speed: 2, stamina: 1, defense: -1 } },
  { id: "hornbrille", name: "Hornbrille", desc: "Eckige Hornbrille: klug und wehrhaft, bremst aber.", style: "Schick", home: "face", price: 2, fx: { attack: 1, defense: 1, speed: -1 } },
  { id: "monokel", name: "Monokel", desc: "Goldenes Monokel mit Kettchen: angriffslustig und zäh, etwas langsam.", style: "Schick", home: "face", price: 2, fx: { attack: 2, stamina: 1, speed: -1 } },
  { id: "glotzbrille", name: "Glotzbrille", desc: "Brille mit riesigen Kulleraugen: ausdauernd und angriffslustig, ungeschützt.", style: "Speziell", home: "face", price: 2, fx: { attack: 1, stamina: 2, defense: -1 } },
  { id: "clownsnase", name: "Rote Nase", desc: "Rote Clownsnase: flink und angriffslustig, aber sehr ungeschützt.", style: "Speziell", home: "face", price: 1, fx: { attack: 1, speed: 1, defense: -2 } },
  { id: "rauschebart", name: "Rauschebart", desc: "Buschiger Kunstbart: wärmt und schützt, bremst aber.", style: "Schick", home: "face", price: 2, fx: { defense: 2, health: 2, speed: -1 } },
  { id: "weisse-maske", name: "Weiße Maske", desc: "Weiße Maskerade-Maske: angriffslustig und zäh, kostet Leben.", style: "Cool", home: "face", price: 2, fx: { attack: 2, defense: 1, health: -2 } },
  { id: "smiley-maske", name: "Smiley-Maske", desc: "Gelbe Smiley-Maske: gesund und ausdauernd, aber harmlos.", style: "Speziell", home: "face", price: 1, fx: { health: 3, stamina: 1, attack: -1 } },
  { id: "atemschutz", name: "Atemschutzmaske", desc: "Weiß-blaue Atemschutzmaske: schützt und stärkt die Ausdauer.", style: "Speziell", home: "face", price: 1, fx: { defense: 2, stamina: 2, attack: -1 } },

  // ---------- Körper ----------
  { id: "umhang-rot", name: "Roter Umhang", desc: "Schneidiger roter Umhang: angriffslustig und zäh, aber langsamer.", style: "Cool", home: "body", price: 2, fx: { attack: 2, defense: 1, speed: -1 } },
  { id: "umhang-schwarz", name: "Schwarzer Umhang", desc: "Geheimnisvoller schwarzer Umhang: wehrhaft und ausdauernd, bremst.", style: "Schick", home: "body", price: 2, fx: { defense: 2, stamina: 1, speed: -1 } },
  { id: "umhang-weiss", name: "Weißer Umhang", desc: "Heller weißer Umhang: gesund und wehrhaft, aber harmlos.", style: "Schick", home: "body", price: 2, fx: { health: 4, defense: 2, attack: -1 } },
  { id: "fliege", name: "Fliege", desc: "Rote Fliege: schick und angriffslustig, kostet etwas Ausdauer.", style: "Schick", home: "body", price: 1, fx: { attack: 1, defense: 1, stamina: -1 } },
  { id: "krawatte", name: "Schiefe Krawatte", desc: "Schräg gestreifte Krawatte: angriffslustig und ausdauernd, ungeschützt.", style: "Cool", home: "body", price: 2, fx: { attack: 2, stamina: 1, defense: -1 } },
  { id: "schal", name: "Roter Schal", desc: "Warmer roter Schal: gesund und wehrhaft, ein wenig langsam.", style: "Drollig", home: "body", price: 1, fx: { health: 3, defense: 1, speed: -1 } },
  { id: "latz", name: "Lätzchen", desc: "Niedliches Lätzchen: gesund und ausdauernd, aber harmlos.", style: "Drollig", home: "body", price: 1, fx: { health: 3, stamina: 1, attack: -1 } },
  { id: "schuerze", name: "Deko-Schürze", desc: "Rüschenschürze: schützt und wärmt, bremst aber.", style: "Schick", home: "body", price: 2, fx: { defense: 2, health: 3, speed: -1 } },
  { id: "guertel", name: "Brauner Gürtel", desc: "Stabiler Ledergürtel: ausdauernd und wehrhaft, etwas langsam.", style: "Cool", home: "body", price: 1, fx: { defense: 1, stamina: 2, speed: -1 } },
  { id: "schwarze-fluegel", name: "Schwarze Flügel", desc: "Dunkle Flügel: schnell und angriffslustig, aber sehr ungeschützt.", style: "Cool", home: "body", price: 3, fx: { speed: 2, attack: 2, defense: -2 } },
  { id: "weisse-fluegel", name: "Weiße Flügel", desc: "Helle Engelsflügel: sehr schnell und ausdauernd, aber ungeschützt.", style: "Drollig", home: "body", price: 3, fx: { speed: 3, stamina: 1, defense: -2 } },
  { id: "hula-rock", name: "Blätterrock", desc: "Rock aus grünen Blättern: gesund und flink, aber ungeschützt.", style: "Speziell", home: "body", price: 2, fx: { health: 3, speed: 1, defense: -1 } },

  // ---------- Hand & Alltag ----------
  { id: "regenschirm", name: "Regenschirm", desc: "Bunter Regenschirm: schützt vor Regen und stärkt das Leben, bremst.", style: "Drollig", home: "hand", price: 2, fx: { defense: 2, health: 2, speed: -1 } },
  { id: "rose", name: "Rose", desc: "Einzelne rote Rose: angriffslustig und gesund, kostet Tempo.", style: "Schick", home: "hand", price: 1, fx: { attack: 1, health: 2, speed: -1 } },
  { id: "blumenstrauss", name: "Blumenstrauß", desc: "Bunter Blumenstrauß: gesund und wehrhaft, aber harmlos.", style: "Schick", home: "hand", price: 2, fx: { health: 4, defense: 1, attack: -1 } },
  { id: "telefon", name: "Telefon", desc: "Modernes Telefon: flink und ausdauernd, aber ungeschützt.", style: "Cool", home: "hand", price: 2, fx: { speed: 1, stamina: 2, defense: -1 } },
  { id: "laterne", name: "Laterne", desc: "Warme Handlaterne: gesund und wehrhaft, ein wenig langsam.", style: "Cool", home: "hand", price: 1, fx: { health: 2, defense: 1, speed: -1 } },
  { id: "mikrofon", name: "Mikrofon", desc: "Handmikrofon für große Auftritte: angriffslustig und flink, ungeschützt.", style: "Cool", home: "hand", price: 1, fx: { attack: 2, speed: 1, defense: -1 } },
  { id: "e-gitarre", name: "E-Gitarre", desc: "Laute E-Gitarre: sehr angriffslustig und ausdauernd, aber ungeschützt.", style: "Cool", home: "hand", price: 3, fx: { attack: 2, stamina: 2, defense: -2 } },
  { id: "buch", name: "Dicker Wälzer", desc: "Dicker Wälzer: klug und wehrhaft, bremst aber.", style: "Speziell", home: "hand", price: 1, fx: { attack: 1, defense: 1, speed: -1 } },
  { id: "bratpfanne", name: "Bratpfanne", desc: "Schwere Bratpfanne: kräftig und wehrhaft, aber langsam.", style: "Cool", home: "hand", price: 2, fx: { defense: 2, attack: 2, speed: -2 } },
  { id: "handtasche", name: "Handtasche", desc: "Schicke Handtasche: gesund und ausdauernd, ein wenig langsam.", style: "Drollig", home: "hand", price: 1, fx: { stamina: 2, health: 2, speed: -1 } },
  { id: "spazierstock", name: "Spazierstock", desc: "Eleganter Spazierstock: stützt und stärkt die Ausdauer, bremst.", style: "Schick", home: "hand", price: 1, fx: { defense: 1, stamina: 2, speed: -1 } },
  { id: "hammer", name: "Hammer", desc: "Schwerer Hammer: schlägt kräftig zu, macht aber langsam.", style: "Speziell", home: "hand", price: 1, fx: { attack: 2, defense: 1, speed: -2 } },
  { id: "luftballon", name: "Luftballon", desc: "Roter Luftballon: leicht und flink, aber empfindlich.", style: "Drollig", home: "hand", price: 1, fx: { speed: 2, stamina: 1, defense: -1 } },
  { id: "zauberstab", name: "Zauberstab", desc: "Funkelnder Zauberstab: stark und flink, aber schutzlos.", style: "Speziell", home: "hand", price: 2, fx: { attack: 2, speed: 1, defense: -2 } },
];

/* ---------- Zeichenhelfer ---------- */

const OUT = "#2b2118";

function art(w, h, draw, out = OUT) {
  const p = new Px(w, h);
  const r = (x, y, ww, hh, hex) => p.rect(x, y, ww, hh, C(hex));
  const s = (x, y, hex) => p.set(x, y, C(hex));
  const e = (cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, C(hex));
  const l = (x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, C(hex), th);
  draw({ p, r, s, e, l });
  if (out) p.outline(C(out));
  return p;
}

// gemeinsame Form für die drei Umhänge (16 × 15)
function drawCape(pal) {
  return art(16, 15, ({ r, s }) => {
    // Kragen + Brosche
    r(5, 2, 6, 2, pal.collar);
    r(6, 3, 4, 1, pal.collar);
    s(7, 2, pal.clasp);
    s(8, 2, pal.clasp);
    // fallender Stoff in Stufen
    r(6, 4, 4, 2, pal.main);
    r(5, 6, 6, 2, pal.main);
    r(4, 8, 8, 3, pal.main);
    r(3, 11, 10, 2, pal.main);
    // Lichtkante links, Falte in der Mitte, Saum unten
    r(6, 4, 1, 2, pal.hi);
    r(5, 6, 1, 2, pal.hi);
    r(4, 8, 1, 3, pal.hi);
    r(3, 11, 1, 2, pal.hi);
    r(8, 6, 1, 5, pal.shade);
    r(3, 12, 10, 1, pal.shade);
    // kleiner Saum-Akzent
    s(4, 12, pal.clasp);
    s(11, 12, pal.clasp);
  });
}

// gemeinsame Form für die zwei Flügelpaare (20 × 13)
function drawWings(pal) {
  return art(20, 13, ({ r, s, e }) => {
    // linke Schwinge
    e(5.6, 6.2, 3.4, 3.8, pal.main);
    e(3.8, 3.6, 1.9, 2.0, pal.main);
    e(5.0, 9.2, 1.8, 1.5, pal.main);
    e(8.0, 9.5, 1.5, 1.4, pal.main);
    // rechte Schwinge (gespiegelt)
    e(14.4, 6.2, 3.4, 3.8, pal.main);
    e(16.2, 3.6, 1.9, 2.0, pal.main);
    e(15.0, 9.2, 1.8, 1.5, pal.main);
    e(12.0, 9.5, 1.5, 1.4, pal.main);
    // Verbindung am Rücken
    r(9, 6, 2, 3, pal.main);
    // helle Oberseite + dunkle Faltentäler
    s(4, 4, pal.hi);
    s(5, 4, pal.hi);
    s(4, 5, pal.hi);
    s(16, 4, pal.hi);
    s(15, 4, pal.hi);
    s(16, 5, pal.hi);
    e(6.2, 7.4, 1.4, 1.6, pal.shade);
    e(13.8, 7.4, 1.4, 1.6, pal.shade);
    s(9, 7, pal.shade);
  });
}

/* ---------- Sprites (native Pixel, ca. 6–20 px) ---------- */

function buildDrawers() {
  return {
    zylinder: () => art(16, 14, ({ r, s }) => {
      r(4, 2, 8, 2, "#3b3742");
      r(4, 3, 8, 7, "#2b2832");
      r(5, 3, 1, 6, "#4a4656");
      r(4, 8, 8, 2, "#c9483d");
      r(5, 8, 5, 1, "#e8695c");
      r(2, 10, 12, 2, "#26232b");
      r(3, 10, 9, 1, "#3b3742");
      r(2, 11, 12, 1, "#17151c");
      s(10, 3, "#3b3742");
    }),
    strohhut: () => art(20, 14, ({ r, s, e }) => {
      e(10, 10, 8, 2.2, "#d9b879");
      r(6, 4, 8, 6, "#e2c487");
      e(10, 4, 4, 1.6, "#e8cd93");
      r(6, 4, 8, 1, "#c9a566");
      r(6, 8, 8, 2, "#c9483d");
      r(7, 8, 4, 1, "#e8695c");
      r(4, 10, 12, 1, "#c9a566");
      s(10, 8, "#f0cf6a");
      s(10, 9, "#f0cf6a");
    }),
    cowboyhut: () => art(20, 14, ({ r, s, e }) => {
      e(10, 10, 8, 2.1, "#8a5a34");
      r(6, 4, 8, 6, "#a9713f");
      r(6, 4, 8, 1, "#c98f55");
      r(8, 3, 4, 2, "#7d4f2a");
      r(5, 4, 2, 2, "#a9713f");
      r(13, 4, 2, 2, "#a9713f");
      r(6, 8, 8, 2, "#5c3c26");
      s(7, 8, "#e8c268");
      r(5, 10, 10, 1, "#b07a45");
      r(10, 9, 1, 1, "#f0cf6a");
    }),
    hexenhut: () => art(18, 17, ({ r, s, e }) => {
      e(9, 14, 6.4, 1.7, "#3f2b54");
      r(11, 2, 2, 2, "#6b4a8a");
      r(9, 4, 4, 2, "#6b4a8a");
      r(8, 6, 4, 2, "#6b4a8a");
      r(7, 8, 5, 2, "#6b4a8a");
      r(6, 10, 7, 2, "#6b4a8a");
      r(5, 12, 9, 2, "#5a3d75");
      r(7, 8, 1, 2, "#8a62ad");
      r(6, 10, 1, 2, "#8a62ad");
      s(12, 5, "#e8a84a");
      s(11, 6, "#e8a84a");
      s(12, 6, "#e8a84a");
      s(13, 6, "#e8a84a");
      s(12, 7, "#e8a84a");
      r(5, 11, 9, 1, "#e8c268");
      s(9, 11, "#fff1b0");
      r(6, 14, 7, 1, "#2a1c3a");
    }),
    krone: () => art(16, 13, ({ r, s }) => {
      r(3, 9, 10, 2, "#e8c268");
      r(3, 4, 2, 5, "#f0cf6a");
      r(7, 2, 2, 7, "#f0cf6a");
      r(11, 4, 2, 5, "#f0cf6a");
      r(4, 4, 1, 4, "#fff1b0");
      r(7, 3, 1, 5, "#fff1b0");
      r(11, 4, 1, 4, "#fff1b0");
      r(3, 10, 10, 1, "#b8903e");
      s(3, 3, "#fff1b0");
      s(7, 1, "#fff1b0");
      s(12, 3, "#fff1b0");
      s(7, 9, "#d95f6a");
      s(5, 9, "#62abc4");
      s(10, 9, "#62abc4");
      s(8, 9, "#f58a99");
    }),
    kochmuetze: () => art(16, 15, ({ r, s, e }) => {
      e(5.5, 6, 3, 2.9, "#fffaf0");
      e(10.5, 6, 3, 2.9, "#fffaf0");
      e(8, 5, 2.6, 2.6, "#fffaf0");
      e(8, 4.2, 2.2, 1.8, "#ffffff");
      r(5, 10, 7, 3, "#e6dcc9");
      r(5, 12, 7, 1, "#c9bfa8");
      s(6, 5, "#e0d8c6");
      s(10, 5, "#e0d8c6");
      r(8, 10, 1, 3, "#c9bfa8");
    }),
    narrenkappe: () => art(18, 15, ({ s, e }) => {
      e(6, 9, 2.8, 2.8, "#9a5ab5");
      e(4.6, 7, 2.4, 2.4, "#9a5ab5");
      e(3.3, 5, 1.9, 1.9, "#9a5ab5");
      e(2.2, 3.2, 1.2, 1.2, "#f6d56a");
      e(9, 8.6, 2.6, 2.6, "#c9483d");
      e(9, 6.4, 2.2, 2.2, "#c9483d");
      e(9, 4.2, 1.8, 1.8, "#c9483d");
      e(9, 2.2, 1.2, 1.2, "#f6d56a");
      e(12, 9, 2.6, 2.6, "#4f9a5c");
      e(13.4, 7, 2.2, 2.2, "#4f9a5c");
      e(14.7, 5, 1.8, 1.8, "#4f9a5c");
      e(15.6, 3.3, 1.2, 1.2, "#f6d56a");
      s(9, 9, "#f0cf6a");
      s(8, 10, "#f0cf6a");
      s(10, 10, "#f0cf6a");
      s(9, 10, "#fff1b0");
    }),
    zipfelmuetze: () => art(17, 16, ({ r, s, e }) => {
      e(7, 9, 5.4, 4.4, "#d4523e");
      e(11, 8, 2.6, 2.4, "#d4523e");
      e(13, 10, 2.0, 2.0, "#d4523e");
      e(7, 6, 3.6, 2.4, "#e8695c");
      r(3, 11, 10, 3, "#fff6e4");
      r(3, 13, 10, 1, "#d9ceb6");
      e(14.2, 12.5, 1.8, 1.8, "#fffaf0");
      s(13, 12, "#e0d8c6");
      r(5, 3, 1, 2, "#b83a2c");
    }),
    helm: () => art(14, 14, ({ r, s, e }) => {
      e(7, 7, 4.8, 5.0, "#aab4bd");
      e(5.4, 5.2, 2.0, 1.8, "#c9d3dc");
      r(4, 7, 7, 2, "#2f353b");
      r(3, 6, 9, 1, "#7c8791");
      r(4, 9, 7, 1, "#7c8791");
      s(4, 9, "#dce8ee");
      s(7, 3, "#dce8ee");
      s(10, 9, "#dce8ee");
      r(7, 10, 1, 2, "#5b6470");
    }),
    wikingerhelm: () => art(18, 14, ({ r, s, e }) => {
      e(9, 7, 4.4, 4.4, "#9aa7b3");
      e(7.4, 5.6, 1.8, 1.6, "#c9d3dc");
      r(8, 6, 2, 6, "#c9b38a");
      s(8, 6, "#f0dca8");
      r(4, 6, 10, 2, "#5b6470");
      s(5, 6, "#dce8ee");
      s(12, 6, "#dce8ee");
      // Hörner
      e(4.0, 5.2, 2.0, 1.6, "#f2ead8");
      e(2.8, 3.8, 1.5, 1.6, "#f2ead8");
      e(2.2, 2.2, 1.0, 1.2, "#f6f0e2");
      e(14.0, 5.2, 2.0, 1.6, "#f2ead8");
      e(15.2, 3.8, 1.5, 1.6, "#f2ead8");
      e(15.8, 2.2, 1.0, 1.2, "#f6f0e2");
      s(3, 4, "#d9ceb6");
      s(15, 4, "#d9ceb6");
    }),
    barett: () => art(16, 12, ({ r, s, e }) => {
      e(8, 7, 6.0, 2.6, "#9a3f4a");
      e(7, 5.6, 4.6, 1.9, "#b85a66");
      e(8, 9.0, 5.2, 1.2, "#6e2b34");
      r(8, 2, 2, 2, "#5c2a30");
      s(6, 4, "#c97b86");
      s(7, 4, "#c97b86");
      s(4, 8, "#d9a3aa");
    }),
    diadem: () => art(16, 11, ({ r, s }) => {
      r(3, 7, 10, 2, "#e8c268");
      r(3, 4, 2, 4, "#f0cf6a");
      r(7, 2, 2, 6, "#f0cf6a");
      r(11, 4, 2, 4, "#f0cf6a");
      r(4, 4, 1, 3, "#fff1b0");
      r(7, 3, 1, 4, "#fff1b0");
      r(11, 4, 1, 3, "#fff1b0");
      r(3, 8, 10, 1, "#b8903e");
      s(3, 3, "#fff1b0");
      s(8, 1, "#fff1b0");
      s(12, 3, "#fff1b0");
      s(7, 7, "#d95f6a");
      s(8, 7, "#ff9aa2");
      s(4, 7, "#62abc4");
      s(12, 7, "#62abc4");
    }),
    piratenhut: () => art(20, 14, ({ r, s, e }) => {
      e(10, 10, 8, 2.0, "#2f2a33");
      e(10, 7.4, 5.2, 3.4, "#3a3340");
      e(5.2, 7.2, 2.8, 2.0, "#2f2a33");
      e(14.8, 7.2, 2.8, 2.0, "#2f2a33");
      r(9, 5, 3, 2, "#f2ead8");
      s(9, 7, "#f2ead8");
      s(11, 7, "#f2ead8");
      s(10, 6, "#2f2a33");
      s(9, 8, "#f2ead8");
      s(11, 8, "#f2ead8");
      s(10, 8, "#9aa7b3");
      r(6, 9, 9, 1, "#8a5f3c");
      s(9, 4, "#dce8ee");
      s(4, 10, "#575066");
      s(15, 10, "#575066");
    }),
    aufziehschluessel: () => art(14, 13, ({ r, s, e }) => {
      e(6, 4, 3.4, 3.2, "#f0cf6a");
      e(6, 4, 1.7, 1.5, "#8a6a2a");
      s(4.5, 2.5, "#fff1b0");
      e(4, 3, 1, 1, "#fff1b0");
      r(5, 7, 2, 4, "#e8c268");
      r(5, 7, 1, 3, "#fff1b0");
      r(7, 8, 3, 1, "#e8c268");
      r(7, 10, 3, 1, "#e8c268");
      r(7, 8, 1, 1, "#fff1b0");
      r(8, 9, 1, 1, "#c9a24a");
    }),
    blumenkranz: () => art(18, 10, ({ s, e }) => {
      e(3, 6, 1.7, 2.0, "#6f9a4d");
      e(6, 4.4, 2.0, 1.8, "#7aa455");
      e(9, 3.4, 2.0, 1.8, "#5f8a4c");
      e(12, 4.4, 2.0, 1.8, "#7aa455");
      e(15, 6, 1.7, 2.0, "#6f9a4d");
      e(5, 4.2, 1.4, 1.4, "#f58a99");
      s(5, 4, "#ffe17a");
      e(9, 3.2, 1.4, 1.4, "#fff3dc");
      s(9, 3, "#f0cf6a");
      e(13, 4.2, 1.4, 1.4, "#7fb7e0");
      s(13, 4, "#ffffff");
      e(4, 6.6, 1.1, 1.1, "#f6d56a");
      e(14, 6.6, 1.1, 1.1, "#f58a99");
      s(9, 6, "#c9483d");
    }),
    zauberstab: () => art(18, 10, ({ r, s, l }) => {
      l(3, 7, 12, 4, "#5c3c26");
      l(4, 7, 12, 4, "#8a5a3a");
      r(13, 2, 3, 1, "#ffe17a");
      r(14, 1, 1, 3, "#ffe17a");
      s(14, 2, "#fffaf0");
      s(11, 2, "#ffffff");
      s(7, 5, "#ffe17a");
      s(16, 5, "#fff1b0");
      s(3, 3, "#fff1b0");
    }),

    sonnenbrille: () => art(16, 10, ({ r, s }) => {
      r(3, 3, 4, 4, "#1e2228");
      r(9, 3, 4, 4, "#1e2228");
      r(7, 4, 2, 1, "#1e2228");
      r(2, 4, 1, 1, "#1e2228");
      r(13, 4, 1, 1, "#1e2228");
      s(4, 4, "#e8f4ff");
      s(5, 4, "#9db4c8");
      s(10, 4, "#e8f4ff");
      s(11, 4, "#9db4c8");
      r(3, 6, 4, 1, "#111418");
      r(9, 6, 4, 1, "#111418");
      s(3, 3, "#3a4048");
      s(9, 3, "#3a4048");
    }),
    hornbrille: () => art(16, 10, ({ r, s }) => {
      r(3, 3, 4, 4, "#5c3c26");
      r(9, 3, 4, 4, "#5c3c26");
      r(7, 4, 2, 1, "#5c3c26");
      r(2, 4, 1, 1, "#5c3c26");
      r(13, 4, 1, 1, "#5c3c26");
      r(4, 4, 2, 2, "#bfe3f2");
      r(10, 4, 2, 2, "#bfe3f2");
      s(4, 4, "#ffffff");
      s(10, 4, "#ffffff");
      r(3, 3, 4, 1, "#8a5a3a");
      r(9, 3, 4, 1, "#8a5a3a");
      s(4, 6, "#e8f4ff");
      s(10, 6, "#e8f4ff");
    }),
    monokel: () => art(15, 16, ({ s, e }) => {
      e(6.5, 6.5, 3.7, 3.7, "#f0cf6a");
      e(6.5, 6.5, 2.3, 2.3, "#bfe3f2");
      s(5, 5, "#ffffff");
      s(6, 5, "#e8f4ff");
      s(5, 6, "#e8f4ff");
      s(8, 8, "#f0cf6a");
      s(9, 9, "#e8c268");
      s(10, 10, "#e8c268");
      s(9, 11, "#e8c268");
      s(10, 12, "#c9a24a");
      s(9, 13, "#e8c268");
    }),
    glotzbrille: () => art(18, 11, ({ r, s, e }) => {
      r(2, 5, 1, 1, "#2a1d14");
      r(15, 5, 1, 1, "#2a1d14");
      e(6, 5.5, 3.4, 3.5, "#2a1d14");
      e(12, 5.5, 3.4, 3.5, "#2a1d14");
      e(6, 5.5, 2.5, 2.6, "#fffdf4");
      e(12, 5.5, 2.5, 2.6, "#fffdf4");
      r(6, 6, 1, 1, "#1d140e");
      r(12, 5, 1, 1, "#1d140e");
      r(8, 4, 2, 1, "#2a1d14");
      s(5, 4, "#ffffff");
      s(11, 4, "#ffffff");
    }),
    clownsnase: () => art(12, 12, ({ s, e }) => {
      e(6, 6, 4, 4, "#d93b3b");
      e(5, 5, 2.2, 1.9, "#e86969");
      s(4, 4, "#ffd0d0");
      s(5, 4, "#ffb0b0");
      s(6, 4, "#ff9a9a");
      s(8, 8, "#a92a2a");
      s(7, 9, "#a92a2a");
    }),
    rauschebart: () => art(14, 13, ({ r, s, e }) => {
      e(7, 7.4, 4.6, 4.2, "#f2ead8");
      e(4.4, 5.2, 2.7, 1.7, "#fffdf4");
      e(9.6, 5.2, 2.7, 1.7, "#fffdf4");
      r(6, 6, 2, 2, "#e0d2b6");
      s(7, 7, "#b78b7a");
      s(5, 10, "#d9ceb6");
      s(8, 11, "#d9ceb6");
      s(10, 9, "#d9ceb6");
      s(3, 5, "#ffffff");
      s(11, 5, "#ffffff");
    }),
    "weisse-maske": () => art(16, 10, ({ r, s, e }) => {
      e(5, 5.5, 3.2, 2.3, "#f7f2e6");
      e(11, 5.5, 3.2, 2.3, "#f7f2e6");
      r(7, 4, 2, 2, "#f7f2e6");
      e(5, 5.5, 1.6, 1.1, "#2a1d14");
      e(11, 5.5, 1.6, 1.1, "#2a1d14");
      r(4, 4, 2, 1, "#ffffff");
      r(10, 4, 2, 1, "#ffffff");
      s(2, 7, "#d9ceb6");
      s(13, 7, "#d9ceb6");
    }),
    "smiley-maske": () => art(14, 14, ({ r, s, e }) => {
      e(7, 7, 5.0, 5.0, "#f6d56a");
      e(7, 7, 4.0, 4.0, "#f9df86");
      r(5, 5, 1, 2, "#2a1d14");
      r(8, 5, 1, 2, "#2a1d14");
      r(4, 8, 1, 1, "#2a1d14");
      r(5, 9, 1, 1, "#2a1d14");
      r(6, 10, 2, 1, "#2a1d14");
      r(8, 9, 1, 1, "#2a1d14");
      r(9, 8, 1, 1, "#2a1d14");
      s(4, 4, "#fff3c4");
      s(5, 4, "#fff3c4");
      s(6, 10, "#fff1b0");
      s(7, 10, "#fff1b0");
    }),
    atemschutz: () => art(16, 12, ({ r, s, e }) => {
      r(2, 5, 3, 1, "#c9b38a");
      r(11, 5, 3, 1, "#c9b38a");
      e(8, 7, 4.4, 3.7, "#e8f1f6");
      e(8, 8, 2.3, 2.2, "#a7c4d6");
      e(8, 8, 1.2, 1.2, "#5f7f96");
      s(6, 5, "#ffffff");
      s(7, 5, "#ffffff");
      s(9, 5, "#c9d8e2");
      s(10, 6, "#c9d8e2");
      r(6, 10, 4, 1, "#c9d8e2");
    }),

    "umhang-rot": () => drawCape({ main: "#c9483d", hi: "#e8695c", shade: "#9e342d", collar: "#8f2f2a", clasp: "#f0cf6a" }),
    "umhang-schwarz": () => drawCape({ main: "#3a3542", hi: "#575066", shade: "#26232b", collar: "#211e26", clasp: "#c9d3dc" }),
    "umhang-weiss": () => drawCape({ main: "#f2ead8", hi: "#fffaf0", shade: "#cfc5ae", collar: "#b8a98a", clasp: "#e8c268" }),
    fliege: () => art(14, 10, ({ r, s, e }) => {
      e(5, 5, 2.8, 2.2, "#c9483d");
      e(9, 5, 2.8, 2.2, "#c9483d");
      r(6, 4, 2, 3, "#a93a2c");
      s(4, 4, "#e8695c");
      s(9, 4, "#e8695c");
      s(5, 6, "#9e342d");
      s(8, 6, "#9e342d");
      s(6, 4, "#f0cf6a");
    }),
    krawatte: () => art(10, 18, ({ r, s }) => {
      r(4, 2, 2, 2, "#2f4660");
      r(3, 5, 4, 2, "#3f5a7a");
      r(3, 7, 4, 2, "#e8c268");
      r(3, 9, 4, 2, "#3f5a7a");
      r(4, 11, 3, 2, "#3f5a7a");
      r(4, 13, 3, 2, "#e8c268");
      r(5, 15, 2, 1, "#3f5a7a");
      s(6, 16, "#2f4660");
      s(3, 5, "#6f8fb0");
      s(4, 7, "#fff1b0");
      s(4, 9, "#6f8fb0");
      s(5, 13, "#fff1b0");
      s(5, 2, "#6f8fb0");
    }),
    schal: () => art(16, 12, ({ r, s }) => {
      r(3, 4, 10, 3, "#d4523e");
      r(4, 4, 8, 1, "#e8695c");
      r(3, 6, 10, 1, "#a93a2c");
      r(10, 7, 3, 2, "#d4523e");
      r(11, 9, 2, 1, "#c9483d");
      s(11, 7, "#e8695c");
      s(4, 5, "#f0a09a");
      s(7, 5, "#f0a09a");
      s(10, 5, "#f0a09a");
      s(4, 8, "#f6c9c6");
      s(7, 8, "#f6c9c6");
      s(9, 8, "#f6c9c6");
    }),
    latz: () => art(12, 12, ({ r, s }) => {
      r(4, 4, 4, 1, "#f8f2e2");
      r(3, 5, 6, 2, "#f8f2e2");
      r(2, 7, 8, 3, "#f8f2e2");
      r(2, 9, 8, 1, "#c9483d");
      s(4, 3, "#c9483d");
      s(7, 3, "#c9483d");
      s(5, 6, "#e0d6c0");
      s(6, 8, "#e8695c");
      s(7, 8, "#e8695c");
      s(6, 6, "#ffffff");
    }),
    schuerze: () => art(14, 14, ({ r, s }) => {
      r(5, 2, 4, 2, "#f0a3a6");
      r(4, 4, 6, 2, "#fff7e6");
      r(3, 6, 8, 3, "#fff7e6");
      r(2, 9, 10, 3, "#fff7e6");
      r(3, 6, 8, 1, "#8fb3c9");
      r(6, 8, 3, 2, "#f0e0c4");
      s(3, 9, "#f0a3a6");
      s(2, 10, "#f0a3a6");
      s(10, 9, "#f0a3a6");
      s(11, 10, "#f0a3a6");
      r(2, 11, 10, 1, "#e8d8ba");
      s(4, 4, "#e0d2b6");
      s(9, 4, "#e0d2b6");
    }),
    guertel: () => art(14, 9, ({ r, s }) => {
      r(2, 3, 10, 3, "#8a5a3a");
      r(3, 3, 8, 1, "#b07a4e");
      r(2, 5, 10, 1, "#5c3a24");
      r(6, 2, 3, 4, "#e8c268");
      r(7, 3, 1, 2, "#8a5a3a");
      s(3, 4, "#3a2a1c");
      s(10, 4, "#3a2a1c");
      s(6, 2, "#fff1b0");
      s(8, 5, "#b8903e");
    }),
    "schwarze-fluegel": () => drawWings({ main: "#2f2a3a", hi: "#4a435c", shade: "#1f1b28" }),
    "weisse-fluegel": () => drawWings({ main: "#f2ead8", hi: "#ffffff", shade: "#cfc5ae" }),
    "hula-rock": () => art(16, 11, ({ r, s }) => {
      r(4, 2, 8, 2, "#e0b84c");
      r(5, 2, 6, 1, "#fff1b0");
      r(3, 4, 10, 2, "#6f9a4d");
      r(3, 6, 2, 2, "#5f8a4c");
      r(5, 6, 2, 3, "#7aa455");
      r(7, 6, 2, 2, "#5f8a4c");
      r(9, 6, 2, 3, "#7aa455");
      r(11, 6, 2, 2, "#5f8a4c");
      s(6, 8, "#3f6a32");
      s(10, 8, "#3f6a32");
      s(5, 5, "#f6d56a");
      s(10, 5, "#f58a99");
      s(3, 4, "#8ab35e");
    }),

    regenschirm: () => art(18, 17, ({ r, s }) => {
      const rows = [[8, 9, 2], [6, 11, 3], [5, 12, 4], [4, 13, 5], [3, 14, 6], [2, 15, 7]];
      for (const [x0, x1, y] of rows) {
        for (let x = x0; x <= x1; x++) {
          const col = x <= 8 ? "#d95f6a" : "#5fa8c9";
          s(x, y, col);
        }
      }
      // gelber Mittelstreifen
      r(8, 3, 2, 4, "#f6d56a");
      r(7, 2, 4, 1, "#f6d56a");
      s(6, 4, "#ff9aa2");
      s(7, 5, "#ff9aa2");
      s(12, 5, "#8fd0e6");
      s(14, 6, "#8fd0e6");
      // Schirmspitze
      r(8, 1, 2, 1, "#f0cf6a");
      // Schirmrand mit Wellen
      r(2, 8, 4, 1, "#d95f6a");
      r(7, 8, 4, 1, "#f6d56a");
      r(12, 8, 4, 1, "#5fa8c9");
      s(2, 8, "#a93a45");
      s(15, 8, "#3f7f9c");
      // Stock mit Krücke
      r(9, 9, 1, 5, "#8a5a3a");
      s(9, 10, "#b07a4e");
      r(10, 13, 2, 2, "#8a5a3a");
      s(11, 13, "#b07a4e");
      s(9, 14, "#5c3a24");
    }),
    rose: () => art(10, 17, ({ r, s, e }) => {
      e(5, 4, 2.7, 2.7, "#d94a5a");
      e(4.6, 3.6, 1.5, 1.4, "#ff8a95");
      s(3, 4, "#a93345");
      s(4, 6, "#a93345");
      s(6, 5, "#a93345");
      s(6, 3, "#ffb0b8");
      r(5, 7, 1, 7, "#4f8a4c");
      s(4, 10, "#4f8a4c");
      e(7, 11, 1.6, 1.1, "#6faa55");
      s(7, 10, "#8fca75");
      s(5, 12, "#3f6a32");
      s(4, 14, "#3f6a32");
    }),
    blumenstrauss: () => art(14, 14, ({ r, s, e }) => {
      e(5, 5, 2.0, 2.0, "#f58a99");
      s(5, 5, "#ffe17a");
      e(9, 4, 2.0, 2.0, "#7fb7e0");
      s(9, 4, "#ffffff");
      e(7, 7, 1.8, 1.8, "#f6d56a");
      s(7, 7, "#e08f3a");
      s(4, 7, "#5f8a4c");
      s(10, 7, "#5f8a4c");
      s(7, 2, "#8ab35e");
      r(5, 9, 4, 1, "#c9483d");
      r(5, 10, 4, 1, "#f0e0c4");
      r(4, 11, 6, 1, "#e8d4b0");
      r(5, 12, 4, 1, "#d8c09a");
      s(6, 9, "#e8695c");
      s(7, 9, "#e8695c");
    }),
    telefon: () => art(10, 15, ({ r, s }) => {
      r(2, 2, 5, 10, "#2f3a4a");
      r(3, 3, 3, 7, "#7fd1e2");
      r(3, 3, 3, 1, "#d6f6ff");
      s(3, 5, "#ffffff");
      s(5, 6, "#ffd24a");
      s(5, 7, "#ff8a95");
      s(4, 11, "#9aa7b3");
      s(4, 2, "#4a5a70");
      s(2, 2, "#4a5a70");
      s(3, 10, "#bfe3f2");
    }),
    laterne: () => art(12, 16, ({ r, s }) => {
      r(4, 1, 1, 2, "#5b6470");
      r(5, 1, 2, 1, "#5b6470");
      r(7, 1, 1, 2, "#5b6470");
      r(3, 4, 6, 2, "#3a4048");
      r(2, 6, 8, 6, "#f6d56a");
      r(4, 7, 4, 4, "#fff3c4");
      r(2, 6, 1, 6, "#3a4048");
      r(9, 6, 1, 6, "#3a4048");
      r(3, 6, 6, 1, "#f0cf6a");
      r(2, 12, 8, 2, "#3a4048");
      r(3, 13, 6, 1, "#2a2f35");
      s(4, 8, "#ffffff");
      s(5, 8, "#ffffff");
      s(7, 10, "#ffe17a");
    }),
    mikrofon: () => art(10, 16, ({ r, s, e }) => {
      e(4, 4.6, 2.8, 2.8, "#9aa7b3");
      e(3.4, 3.9, 1.4, 1.3, "#c9d3dc");
      s(3, 3, "#e8f1f6");
      s(4, 4, "#5b6470");
      s(5, 5, "#5b6470");
      s(3, 5, "#5b6470");
      s(5, 3, "#5b6470");
      r(3, 7, 2, 1, "#c9a24a");
      r(3, 8, 2, 5, "#3a4048");
      r(3, 8, 1, 4, "#5b6470");
      r(3, 13, 2, 1, "#2a2f35");
    }),
    "e-gitarre": () => art(14, 18, ({ r, s, e, l }) => {
      e(5, 12, 3.7, 3.2, "#c9483d");
      e(4.2, 10.4, 2.5, 2.1, "#c9483d");
      e(5.3, 12.2, 1.9, 1.5, "#fff6e4");
      e(3.8, 11.0, 1.2, 1.2, "#e8695c");
      l(5, 10, 8, 4, "#2b2118", 2);
      l(5, 10, 8, 4, "#8a6a48", 1);
      s(7, 7, "#e8d8b8");
      s(6, 8, "#e8d8b8");
      r(8, 2, 2, 3, "#2f2a33");
      s(10, 2, "#f0cf6a");
      s(10, 3, "#f0cf6a");
      s(11, 2, "#c9a24a");
      s(3, 13, "#f0cf6a");
      s(2, 12, "#f0cf6a");
      s(5, 14, "#8f2f2a");
      s(4, 11, "#f0cf6a");
    }),
    buch: () => art(13, 14, ({ r, s }) => {
      r(2, 2, 7, 10, "#7a4a8a");
      r(2, 2, 1, 10, "#5c3470");
      r(9, 3, 2, 8, "#f6ecd6");
      s(9, 4, "#d8c8a8");
      s(9, 6, "#d8c8a8");
      s(9, 8, "#d8c8a8");
      s(9, 10, "#d8c8a8");
      r(4, 5, 3, 1, "#f0cf6a");
      r(4, 7, 2, 1, "#e8c268");
      r(4, 3, 4, 1, "#9a62aa");
      r(6, 11, 1, 2, "#c9483d");
      s(2, 2, "#a97ab8");
      s(3, 2, "#a97ab8");
      s(4, 11, "#5c3470");
      s(6, 2, "#5c3470");
    }),
    bratpfanne: () => art(17, 11, ({ r, s, e }) => {
      e(7, 5.5, 4.8, 3.3, "#3f474e");
      e(7, 5.5, 3.7, 2.3, "#5b6470");
      e(6.6, 5.0, 1.9, 1.2, "#fff6e4");
      s(6, 5, "#f6c84a");
      s(7, 5, "#f6c84a");
      s(5, 4, "#8a949c");
      r(11, 5, 4, 2, "#8a5a3a");
      r(11, 5, 4, 1, "#b07a4e");
      r(14, 5, 1, 2, "#5c3a24");
      s(4, 3, "#8a949c");
      s(5, 3, "#8a949c");
    }),
    handtasche: () => art(14, 13, ({ r, s }) => {
      r(4, 2, 1, 2, "#8a5a3a");
      r(5, 1, 4, 1, "#8a5a3a");
      r(9, 2, 1, 2, "#8a5a3a");
      r(2, 4, 10, 7, "#c9856a");
      r(2, 4, 10, 3, "#a9604c");
      r(3, 5, 3, 1, "#e8b09a");
      r(6, 6, 2, 2, "#f0cf6a");
      s(6, 6, "#fff1b0");
      r(2, 10, 10, 1, "#8f4f3d");
      s(4, 8, "#e0a08a");
      s(9, 8, "#e0a08a");
      s(10, 3, "#a9604c");
    }),
    spazierstock: () => art(8, 17, ({ r, s }) => {
      r(2, 2, 4, 2, "#8a5a3a");
      r(4, 4, 2, 10, "#8a5a3a");
      r(4, 2, 1, 10, "#b07a4e");
      r(2, 2, 2, 1, "#b07a4e");
      r(2, 1, 2, 1, "#f0cf6a");
      s(2, 1, "#fff1b0");
      r(4, 13, 2, 1, "#5c3a24");
      r(4, 14, 2, 1, "#2f2a33");
    }),
    hammer: () => art(16, 16, ({ r, s }) => {
      r(8, 6, 2, 8, "#8a5a3a");
      r(8, 6, 1, 7, "#b07a4e");
      r(5, 2, 7, 4, "#b07a4e");
      r(5, 2, 1, 4, "#8a5a3a");
      r(11, 2, 1, 4, "#8a5a3a");
      r(6, 2, 5, 1, "#d8b98a");
      r(5, 5, 7, 1, "#5c3a24");
      s(9, 12, "#5c3a24");
      s(9, 2, "#e8c9a0");
    }),
    luftballon: () => art(11, 17, ({ r, s, e }) => {
      e(5.5, 5.2, 3.8, 4.2, "#d94a5a");
      e(4.6, 4.0, 1.8, 2.0, "#ff8a95");
      s(4, 3, "#ffd0d6");
      s(5, 3, "#ffd0d6");
      e(5.5, 9.0, 1.0, 0.9, "#a93345");
      s(5, 10, "#c9b38a");
      s(4, 11, "#c9b38a");
      s(5, 12, "#c9b38a");
      s(4, 13, "#c9b38a");
      s(5, 14, "#c9b38a");
    }),
  };
}

/** Alle Artikel als native Pixel-Sprites: { [id]: Px }. */
export function buildEquipmentSprites() {
  const drawers = buildDrawers();
  const out = {};
  for (const item of EQUIPMENT_ITEMS) {
    const fn = drawers[item.id];
    if (!fn) throw new Error("Sprite fehlt: " + item.id);
    out[item.id] = fn();
  }
  return out;
}

/** Graues, dickes Plus für leere Ausrüstungsfelder (24 × 24). */
export function makePlusSlotIcon() {
  const p = new Px(24, 24);
  const base = "#b7b1a4", lo = "#8f897d", hi = "#d9d3c6", dark = "#6f6a60";
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
  // dicker Balkenkreuz mit abgerundeten Ecken
  r(9, 4, 6, 16, base);
  r(4, 9, 16, 6, base);
  // helle Oberseite / linke Kante
  r(10, 3, 4, 1, base);
  r(3, 10, 1, 4, base);
  r(10, 20, 4, 1, base);
  r(20, 10, 1, 4, base);
  r(9, 4, 6, 1, hi);
  r(4, 9, 6, 1, hi);
  r(9, 5, 1, 6, hi);
  r(4, 10, 5, 1, hi);
  r(10, 4, 3, 1, "#efeadf");
  r(4, 10, 1, 3, "#efeadf");
  // Schatten unten / rechts
  r(9, 18, 6, 2, lo);
  r(18, 9, 2, 6, lo);
  r(9, 19, 6, 1, dark);
  r(19, 9, 1, 6, dark);
  r(13, 19, 2, 1, dark);
  r(19, 13, 1, 2, dark);
  p.outline(C(dark));
  return p;
}
