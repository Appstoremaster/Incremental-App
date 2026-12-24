import { describe, test, expect } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
await import("../pixel-progression.js");
const P = globalThis.MoosProgression;

// Basiswerte wie in pixel-preview.js (RUN_ENEMIES) – Runde 1 muss identisch bleiben.
const BASE = {
  bramble: { name: "Brombeerwicht", hp: 42, atk: 5, every: 2.0, armor: 0, renown: 1, tier: 0 },
  frog: { name: "Moosfrosch", hp: 52, atk: 5, every: 2.1, armor: 0, renown: 1, tier: 0, healOnce: true },
  crab: { name: "Kieselkrabbe", hp: 56, atk: 7, every: 2.2, armor: 2, renown: 1, tier: 1 },
  crabelite: { name: "Große Kieselkrabbe", hp: 72, atk: 8, every: 2.3, armor: 2, renown: 2, tier: 1, elite: true, scale: 1.16 },
  crow: { name: "Nebelkrähe", hp: 58, atk: 8, every: 1.7, armor: 0, renown: 1, tier: 2, dodgeEvery: 5 },
  crowfrost: { name: "Frostkrähe", hp: 66, atk: 9, every: 1.6, armor: 0, renown: 1, tier: 3, dodgeEvery: 5 },
  warden: { name: "Dornenwächter", hp: 96, atk: 9, every: 2.1, armor: 1, renown: 2, tier: 2, elite: true, thorns: 1, enrageAt: 0.4, enrageEvery: 1.75, scale: 1.08 },
  giant: { name: "Frostriese", hp: 152, atk: 11, every: 2.4, armor: 0, renown: 3, tier: 3, boss: true, phaseAt: 0.5, phaseEvery: 1.85, stormEvery: 3, scale: 1.12 },
};

// Designtabelle (Runde 47, k = n - 1): HP, ATK, every, armor, renown
const TABLE = {
  bramble: {
    1: { hp: 42, atk: 5, every: 2.0, armor: 0, renown: 1 },
    2: { hp: 59, atk: 6, every: 1.94, armor: 0, renown: 1 },
    3: { hp: 77, atk: 7, every: 1.88, armor: 1, renown: 2 },
    5: { hp: 119, atk: 8, every: 1.76, armor: 2, renown: 3 },
    10: { hp: 254, atk: 12, every: 1.46, armor: 4, renown: 5 },
  },
  frog: {
    1: { hp: 52, atk: 5, every: 2.1, armor: 0, renown: 1, heal: 6 },
    2: { hp: 73, atk: 6, every: 2.04, armor: 0, renown: 1, heal: 8 },
    3: { hp: 96, atk: 7, every: 1.97, armor: 1, renown: 2, heal: 10 },
    5: { hp: 148, atk: 8, every: 1.85, armor: 2, renown: 3, heal: 14 },
    10: { hp: 314, atk: 12, every: 1.53, armor: 4, renown: 5, heal: 24 },
  },
  crab: {
    1: { hp: 56, atk: 7, every: 2.2, armor: 2, renown: 1 },
    2: { hp: 78, atk: 8, every: 2.13, armor: 2, renown: 1 },
    3: { hp: 103, atk: 9, every: 2.07, armor: 3, renown: 2 },
    5: { hp: 159, atk: 11, every: 1.94, armor: 4, renown: 3 },
    10: { hp: 338, atk: 17, every: 1.61, armor: 6, renown: 5 },
  },
  crabelite: {
    1: { hp: 72, atk: 8, every: 2.3, armor: 2, renown: 2 },
    2: { hp: 101, atk: 9, every: 2.23, armor: 2, renown: 2 },
    3: { hp: 132, atk: 11, every: 2.16, armor: 3, renown: 3 },
    5: { hp: 204, atk: 13, every: 2.02, armor: 4, renown: 4 },
    10: { hp: 435, atk: 20, every: 1.68, armor: 6, renown: 6 },
  },
  crow: {
    1: { hp: 58, atk: 8, every: 1.7, armor: 0, renown: 1 },
    2: { hp: 81, atk: 9, every: 1.65, armor: 0, renown: 1 },
    3: { hp: 107, atk: 11, every: 1.6, armor: 1, renown: 2 },
    5: { hp: 165, atk: 13, every: 1.5, armor: 2, renown: 3 },
    10: { hp: 350, atk: 20, every: 1.24, armor: 4, renown: 5 },
  },
  crowfrost: {
    1: { hp: 66, atk: 9, every: 1.6, armor: 0, renown: 1 },
    2: { hp: 92, atk: 10, every: 1.55, armor: 0, renown: 1 },
    3: { hp: 121, atk: 12, every: 1.5, armor: 1, renown: 2 },
    5: { hp: 187, atk: 15, every: 1.41, armor: 2, renown: 3 },
    10: { hp: 399, atk: 22, every: 1.2, armor: 4, renown: 5 },
  },
  warden: {
    1: { hp: 96, atk: 9, every: 2.1, armor: 1, renown: 2, thorns: 1 },
    2: { hp: 134, atk: 10, every: 2.04, armor: 1, renown: 2, thorns: 1 },
    3: { hp: 177, atk: 12, every: 1.97, armor: 2, renown: 3, thorns: 1 },
    5: { hp: 273, atk: 15, every: 1.85, armor: 3, renown: 4, thorns: 2 },
    10: { hp: 580, atk: 22, every: 1.53, armor: 5, renown: 6, thorns: 3 },
  },
  giant: {
    1: { hp: 152, atk: 11, every: 2.4, armor: 0, renown: 3 },
    2: { hp: 213, atk: 13, every: 2.33, armor: 0, renown: 3 },
    3: { hp: 280, atk: 15, every: 2.26, armor: 1, renown: 4 },
    5: { hp: 432, atk: 18, every: 2.11, armor: 2, renown: 5 },
    10: { hp: 918, atk: 27, every: 1.75, armor: 4, renown: 7 },
  },
};

describe("Runde 47: Endlos-Run – Runden, Skalierung, Kristalle, XP", () => {
  test("Rundennamen, Bossnamen und Varianten", () => {
    expect(P.runRoundName(1)).toBe("Dämmerpfad");
    expect(P.runRoundName(2)).toBe("Reifpfad");
    expect(P.runRoundName(3)).toBe("Dämmerglut");
    expect(P.runRoundName(4)).toBe("Frostnacht");
    expect(P.runRoundName(5)).toBe("Tiefe 5");
    expect(P.runRoundName(8)).toBe("Tiefe 8");
    expect(P.runRoundName(10)).toBe("Tiefe 10");
    expect(P.runBossName(1)).toBe("Frostriese");
    expect(P.runBossName(2)).toBe("Reifriese");
    expect(P.runBossName(3)).toBe("Dämmerkoloss");
    expect(P.runBossName(4)).toBe("Nachtkoloss");
    expect(P.runBossName(5)).toBe("Frostkoloss · Tiefe 5");
    expect(P.runBossName(8)).toBe("Frostkoloss · Tiefe 8");
    expect(P.runBossName(10)).toBe("Frostkoloss · Tiefe 10");
    expect([1, 2, 3, 4, 5, 8, 10].map((n) => P.runRoundVariant(n))).toEqual(["normal", "reif", "daemmer", "nacht", "normal", "nacht", "reif"]);
    expect(P.RUN_ROUND_NAMES.length).toBe(4);
    expect(P.RUN_BOSS_NAMES.length).toBe(4);
  });

  test("Gegner-Skalierung: alle 8 Gegner für n=1,2,3,5,10 laut Designtabelle", () => {
    for (const id of Object.keys(BASE)) {
      for (const n of [1, 2, 3, 5, 10]) {
        const e = P.runScaleEnemy(BASE[id], n);
        const exp = TABLE[id][n];
        expect({ id, n, hp: e.hp }).toEqual({ id, n, hp: exp.hp });
        expect({ id, n, atk: e.atk }).toEqual({ id, n, atk: exp.atk });
        expect({ id, n, every: e.every }).toEqual({ id, n, every: exp.every });
        expect({ id, n, armor: e.armor }).toEqual({ id, n, armor: exp.armor });
        expect({ id, n, renown: e.renown }).toEqual({ id, n, renown: exp.renown });
        if (exp.heal != null) expect(e.healAmount).toBe(exp.heal);
        if (exp.thorns != null) expect(e.thorns).toBe(exp.thorns);
      }
    }
  });

  test("Gegner-Skalierung: n=1 identisch zur Basis, Flags/Skalierung bleiben erhalten", () => {
    for (const id of Object.keys(BASE)) {
      const base = BASE[id];
      const e = P.runScaleEnemy(base, 1);
      expect(e.hp).toBe(base.hp);
      expect(e.atk).toBe(base.atk);
      expect(e.every).toBe(base.every);
      expect(e.armor).toBe(base.armor);
      expect(e.renown).toBe(base.renown);
      expect(e.name).toBe(base.name);
      expect(e.tier).toBe(base.tier);
      expect(e.elite).toBe(base.elite);
      expect(e.boss).toBe(base.boss);
      expect(e.scale).toBe(base.scale);
      expect(e.dodgeEvery).toBe(base.dodgeEvery);
      expect(e.stormEvery).toBe(base.stormEvery);
      expect(e.enrageAt).toBe(base.enrageAt);
      expect(e.phaseAt).toBe(base.phaseAt);
      expect(base.hp).toBe(BASE[id].hp); // Basisobjekt wird nicht verändert
    }
    const w = P.runScaleEnemy(BASE.warden, 10);
    expect(w.enrageEvery).toBeCloseTo(1.48, 5);
    expect(P.runScaleEnemy(BASE.warden, 2).enrageEvery).toBe(1.72);
    expect(P.runScaleEnemy(BASE.warden, 3).enrageEvery).toBe(1.69);
    expect(P.runScaleEnemy(BASE.warden, 5).enrageEvery).toBe(1.63);
    const g = P.runScaleEnemy(BASE.giant, 10);
    expect(g.phaseEvery).toBeCloseTo(1.58, 5);
    expect(P.runScaleEnemy(BASE.giant, 2).phaseEvery).toBe(1.82);
    expect(P.runScaleEnemy(BASE.giant, 3).phaseEvery).toBe(1.79);
    expect(P.runScaleEnemy(BASE.giant, 5).phaseEvery).toBe(1.73);
    // Untergrenzen (Deckel)
    expect(P.runScaleEnemy(BASE.warden, 40).enrageEvery).toBe(1.35);
    expect(P.runScaleEnemy(BASE.giant, 40).phaseEvery).toBe(1.5);
    expect(P.runScaleEnemy(BASE.crowfrost, 40).every).toBe(1.2);
  });

  test("Goldmünzen: skalierte Bereiche und uniformer Roll", () => {
    expect(P.runCoinRange("normal", 1)).toEqual([1, 3]);
    expect(P.runCoinRange("normal", 2)).toEqual([1, 4]);
    expect(P.runCoinRange("normal", 3)).toEqual([1, 4]);
    expect(P.runCoinRange("normal", 5)).toEqual([2, 5]);
    expect(P.runCoinRange("normal", 10)).toEqual([3, 8]);
    expect(P.runCoinRange("elite", 2)).toEqual([4, 7]);
    expect(P.runCoinRange("elite", 3)).toEqual([4, 8]);
    expect(P.runCoinRange("elite", 5)).toEqual([5, 11]);
    expect(P.runCoinRange("elite", 10)).toEqual([8, 17]);
    expect(P.runCoinRange("boss", 1)).toEqual([8, 14]);
    expect(P.runCoinRange("boss", 2)).toEqual([10, 17]);
    expect(P.runCoinRange("boss", 3)).toEqual([11, 20]);
    expect(P.runCoinRange("boss", 5)).toEqual([14, 25]);
    expect(P.runCoinRange("boss", 10)).toEqual([22, 39]);
    expect(P.runCoinRange("event", 2)).toEqual([2, 6]);
    expect(P.runCoinRange("event", 3)).toEqual([3, 7]);
    expect(P.runCoinRange("event", 5)).toEqual([4, 9]);
    expect(P.runCoinRange("event", 10)).toEqual([6, 14]);
    for (const kind of ["normal", "elite", "boss", "event"]) {
      for (const n of [1, 2, 3, 5, 10]) {
        const [min, max] = P.runCoinRange(kind, n);
        expect(P.runCoinDropScaled(kind, 0, n)).toBe(min);
        expect(P.runCoinDropScaled(kind, 0.999, n)).toBe(max);
        for (let i = 0; i < 100; i++) {
          const v = P.runCoinDropScaled(kind, i / 100, n);
          expect(Number.isInteger(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(min);
          expect(v).toBeLessThanOrEqual(max);
        }
      }
    }
    // Alle Endpunkte kommen im skalierten Bereich vor (n=2 normal: 1..4)
    const seen = new Set();
    for (let i = 0; i < 40; i++) seen.add(P.runCoinDropScaled("normal", i / 40, 2));
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
    // runCoinDrop bleibt unverändert
    expect(P.runCoinDrop("normal", 0)).toBe(1);
    expect(P.runCoinDrop("normal", 0.999)).toBe(3);
    expect(P.runCoinDrop("boss", 0)).toBe(8);
    expect(P.runCoinDrop("boss", 0.999)).toBe(14);
    expect(P.runCoinDrop("event", 0.5)).toBe(4);
  });

  test("Edelsteine: normal, Elite, Boss gesamt (14/17/20/26/41)", () => {
    expect(P.runGemGain({ kind: "normal", roll: 0.44 }, 1)).toBe(1);
    expect(P.runGemGain({ kind: "normal", roll: 0.45 }, 1)).toBe(0);
    expect(P.runGemGain({ kind: "normal", roll: 0.45 }, 3)).toBe(0);
    expect(P.runGemGain({ kind: "normal", roll: 0.44 }, 5)).toBe(2);
    expect(P.runGemGain({ kind: "normal", roll: 0.5 }, 5)).toBe(0);
    expect(P.runGemGain({ kind: "normal", roll: 0.44 }, 10)).toBe(4);
    expect(P.runGemGain("elite", 1)).toBe(1);
    expect(P.runGemGain("elite", 2)).toBe(1);
    expect(P.runGemGain("elite", 3)).toBe(1);
    expect(P.runGemGain("elite", 5)).toBe(2);
    expect(P.runGemGain("elite", 10)).toBe(4);
    expect([1, 2, 3, 5, 10].map((n) => P.runGemGain("boss", n))).toEqual([14, 17, 20, 26, 41]);
    expect([1, 2, 3, 5, 10].map((n) => P.runGemGain("bossBase", n))).toEqual([6, 8, 10, 14, 24]);
    expect([1, 2, 3, 5, 10].map((n) => P.runGemGain("bossBonus", n))).toEqual([8, 9, 10, 12, 17]);
    expect(P.runGemGain("bossBase", 2) + P.runGemGain("bossBonus", 2)).toBe(P.runGemGain("boss", 2));
  });

  test("Loot-Menge: normal mit Chance, Elite, Boss", () => {
    expect(P.runLootCount("normal", 1, 0.44)).toBe(2);
    expect(P.runLootCount("normal", 1, 0.45)).toBe(1);
    expect(P.runLootCount("normal", 2, 0.49)).toBe(2);
    expect(P.runLootCount("normal", 2, 0.5)).toBe(1);
    expect(P.runLootCount("normal", 3, 0.54)).toBe(2);
    expect(P.runLootCount("normal", 3, 0.55)).toBe(1);
    expect(P.runLootCount("normal", 5, 0.64)).toBe(3);
    expect(P.runLootCount("normal", 5, 0.65)).toBe(2);
    expect(P.runLootCount("normal", 10, 0.74)).toBe(5);
    expect(P.runLootCount("normal", 10, 0.75)).toBe(4);
    expect(P.runLootCount("normal", 10, 0.99)).toBe(4); // Chancen-Deckel 0.75
    expect([1, 2, 3, 5, 10].map((n) => P.runLootCount("elite", n, 0.99))).toEqual([2, 2, 3, 4, 6]);
    expect([1, 2, 3, 5, 10].map((n) => P.runLootCount("boss", n, 0.99))).toEqual([3, 4, 5, 7, 12]);
  });

  test("Kristalle: Erstfund, Chance, Elite, Boss-Extra", () => {
    expect([1, 2, 3, 5, 10].map((n) => P.runCrystalFirst(n))).toEqual([1, 1, 2, 3, 5]);
    expect([1, 2, 3, 5, 10].map((n) => P.runCrystalChance(n))).toEqual([0.25, 0.3, 0.35, 0.45, 0.6]);
    expect([1, 2, 3, 5, 10].map((n) => P.runCrystalBossExtra(n))).toEqual([2, 2, 2, 3, 5]);
    // Erstfund garantiert, Elite stapelt dann nicht extra
    expect(P.runCrystalDrop({ firstInArea: true }, 1, 0.99)).toBe(1);
    expect(P.runCrystalDrop({ firstInArea: true, elite: true }, 2, 0.99)).toBe(1);
    expect(P.runCrystalDrop({ firstInArea: true }, 2, 0.99)).toBe(1);
    expect(P.runCrystalDrop({ firstInArea: true }, 3, 0.99)).toBe(2);
    expect(P.runCrystalDrop({ firstInArea: true }, 5, 0.99)).toBe(3);
    expect(P.runCrystalDrop({ firstInArea: true }, 10, 0.99)).toBe(5);
    // Chance-Grenzen (n=1: 0.25; n=5: 0.45; n=10: 0.60 Deckel)
    expect(P.runCrystalDrop({}, 1, 0.249)).toBe(1);
    expect(P.runCrystalDrop({}, 1, 0.25)).toBe(0);
    expect(P.runCrystalDrop({}, 5, 0.449)).toBe(1);
    expect(P.runCrystalDrop({}, 5, 0.45)).toBe(0);
    expect(P.runCrystalDrop({}, 10, 0.599)).toBe(1);
    expect(P.runCrystalDrop({}, 10, 0.6)).toBe(0);
    expect(P.runCrystalDrop({}, 30, 0.599)).toBe(1); // Deckel bleibt 0.60
    expect(P.runCrystalDrop({}, 30, 0.6)).toBe(0);
    // Elite: +1 sicher, aber nur wenn kein Erstfund
    expect(P.runCrystalDrop({ elite: true }, 1, 0.99)).toBe(1);
    expect(P.runCrystalDrop({ elite: true }, 2, 0.99)).toBe(1);
    expect(P.runCrystalDrop({ elite: true }, 5, 0.99)).toBe(1);
    expect(P.runCrystalDrop({ elite: true }, 5, 0.1)).toBe(2);
    // Boss: Extra 2 + floor(k/3), auch wenn Chance nichts bringt
    expect(P.runCrystalDrop({ boss: true }, 1, 0.99)).toBe(2);
    expect(P.runCrystalDrop({ boss: true }, 2, 0.99)).toBe(2);
    expect(P.runCrystalDrop({ boss: true }, 3, 0.99)).toBe(2);
    expect(P.runCrystalDrop({ boss: true }, 5, 0.99)).toBe(3);
    expect(P.runCrystalDrop({ boss: true }, 10, 0.99)).toBe(5);
    expect(P.runCrystalDrop({ boss: true }, 10, 0.1)).toBe(6);
  });

  test("Boss-Bonuszeit: +75 s, Deckel 240 s", () => {
    expect(P.runBossTimeBonus(10)).toBe(85);
    expect(P.runBossTimeBonus(120)).toBe(195);
    expect(P.runBossTimeBonus(165)).toBe(240);
    expect(P.runBossTimeBonus(200)).toBe(240);
    expect(P.runBossTimeBonus(240)).toBe(240);
    expect(P.runBossTimeBonus(0)).toBe(75);
    expect(P.runBossTimeBonus(-20)).toBe(75);
  });

  test("Erfahrung: Runde 1 wie bisher, Rundenbonus +25 je weiterer Runde", () => {
    // Runde 1 ohne Boss: entspricht der alten Formel max(10, round(renown*8 + defeated*15 + 25))
    expect(P.runXpGain({ renownEarned: 3, defeated: 5, bossesDefeated: 0, round: 1 })).toBe(Math.max(10, Math.round(3 * 8 + 5 * 15 + 25)));
    // Runde 1 mit Boss: alter Siegbonus +100
    expect(P.runXpGain({ renownEarned: 12, defeated: 8, bossesDefeated: 1, round: 1 })).toBe(Math.round(12 * 8 + 8 * 15 + 100));
    // Runde 2 nach dem Boss: +100 + 25
    expect(P.runXpGain({ renownEarned: 10, defeated: 16, bossesDefeated: 2, round: 2 })).toBe(10 * 8 + 16 * 15 + 100 + 25);
    // Runde 10: Bonus 25 * 9 = 225
    const xp10 = P.runXpGain({ renownEarned: 20, defeated: 80, bossesDefeated: 9, round: 10 });
    expect(xp10).toBe(20 * 8 + 80 * 15 + 100 + 225);
    // Mindestwert 10
    expect(P.runXpGain({ renownEarned: 0, defeated: 0, bossesDefeated: 0, round: 1 })).toBe(25);
  });

  test("Kristall-Definitionen und Run-Daten", () => {
    expect(P.RUN_CRYSTALS.map((c) => c.id)).toEqual(["beeren", "erz", "moos", "eis"]);
    expect(P.RUN_CRYSTALS.map((c) => c.area)).toEqual(["hain", "klamm", "forst", "frost"]);
    expect(P.runCrystalName("beeren")).toBe("Beerenkristall");
    expect(P.runCrystalName("erz")).toBe("Erzkristall");
    expect(P.runCrystalName("moos")).toBe("Mooskristall");
    expect(P.runCrystalName("eis")).toBe("Eiskristall");
    const runJsonPath = join(import.meta.dir, "..", "assets", "pixel", "run.json");
    if (existsSync(runJsonPath)) {
      const data = JSON.parse(readFileSync(runJsonPath, "utf8"));
      expect(Array.isArray(data.areas)).toBe(true);
      expect(data.areas.length).toBe(4);
      expect(data.areas.map((a) => a.id)).toEqual(["hain", "klamm", "forst", "frost"]);
      expect(Object.keys(data.enemies).sort()).toEqual(Object.keys(BASE).sort());
      for (const id of Object.keys(data.enemies)) expect(data.enemies[id].frames).toBe(8);
      expect(data.cellW).toBe(112);
      expect(data.cellH).toBe(104);
      // Kristall-Liste ist neu und optional (alte run.json bleibt gültig)
      if (data.crystals != null) {
        const list = Array.isArray(data.crystals) ? data.crystals : (data.crystals.defs || data.crystals.list || []);
        if (list.length) {
          const kinds = list.map((c) => c.kind || c.id).sort();
          expect(kinds).toEqual(["beeren", "eis", "erz", "moos"]);
          for (const c of list) {
            const cid = c.kind || c.id;
            expect(c.name).toBe(P.runCrystalName(cid));
            expect(P.RUN_CRYSTALS.some((x) => x.id === cid)).toBe(true);
          }
        }
        if (data.crystals && data.crystals.positions) {
          expect(Object.keys(data.crystals.positions).sort()).toEqual(["forst", "frost", "hain", "klamm"]);
          for (const area of Object.keys(data.crystals.positions)) expect(data.crystals.positions[area].length).toBeGreaterThan(0);
        }
      }
    }
  });
});
