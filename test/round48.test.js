import { describe, test, expect } from "bun:test";
await import("../pixel-progression.js");
const P = globalThis.MoosProgression;

// Runde 48: reine Regeln – Pfade, Wellen, Trefferchance, Tier-Level, Ökonomie, Hof.
const BASE = {
  bramble: { hp: 42, atk: 5, armor: 0, acc: 0.80, eva: 0.00, renown: 1 },
  frog: { hp: 52, atk: 5, armor: 0, acc: 0.80, eva: 0.03, renown: 1, healOnce: true },
  crab: { hp: 56, atk: 7, armor: 2, acc: 0.82, eva: 0.02, renown: 1 },
  crabelite: { hp: 72, atk: 8, armor: 2, acc: 0.85, eva: 0.03, renown: 2, elite: true },
  crow: { hp: 58, atk: 8, armor: 0, acc: 0.82, eva: 0.28, renown: 1 },
  warden: { hp: 96, atk: 9, armor: 1, acc: 0.80, eva: 0.05, renown: 2, elite: true, thorns: 1, enrageAt: 0.4 },
  crowfrost: { hp: 66, atk: 9, armor: 0, acc: 0.85, eva: 0.30, renown: 1 },
  giant: { hp: 152, atk: 11, armor: 0, acc: 0.55, eva: 0.05, renown: 3, boss: true, phaseAt: 0.5, stormEvery: 3 },
};

describe("R48 Pfade und Unlocks", () => {
  test("vier Pfade mit Grad, Startstufe, Startgebiet und Boni", () => {
    expect(P.RUN_PATHS.length).toBe(4);
    expect(P.RUN_PATHS.map((p) => p.id)).toEqual(["daemmer", "reif", "daemmerglut", "nacht"]);
    expect(P.RUN_PATHS.map((p) => p.name)).toEqual(["Dämmerpfad", "Reifpfad", "Dämmerglut", "Frostnacht"]);
    expect(P.RUN_PATHS.map((p) => p.unlockBosses)).toEqual([0, 1, 3, 6]);
    expect(P.RUN_PATHS.map((p) => p.startLevel)).toEqual([1, 2, 3, 4]);
    expect(P.RUN_PATHS.map((p) => p.areaStart)).toEqual([0, 1, 2, 3]);
    expect(P.RUN_PATHS.map((p) => p.goldMult)).toEqual([1.0, 1.3, 1.6, 2.0]);
    expect(P.RUN_PATHS.map((p) => p.lootBonus)).toEqual([0, 0.10, 0.20, 0.30]);
    expect(P.RUN_PATHS.map((p) => p.gemBonus)).toEqual([0, 0, 0, 1]);
    for (const p of P.RUN_PATHS) {
      expect(p.desc.length).toBeGreaterThan(10);
      expect(p.orderText).toContain("→");
    }
  });
  test("Fallback und Unlock-Schwellen", () => {
    expect(P.runPath("gibtsnicht").id).toBe("daemmer");
    expect(P.runPath(undefined).id).toBe("daemmer");
    expect(P.runPathUnlocked("daemmer", 0)).toBe(true);
    expect(P.runPathUnlocked("reif", 0)).toBe(false);
    expect(P.runPathUnlocked("reif", 1)).toBe(true);
    expect(P.runPathUnlocked("daemmerglut", 2)).toBe(false);
    expect(P.runPathUnlocked("daemmerglut", 3)).toBe(true);
    expect(P.runPathUnlocked("nacht", 5)).toBe(false);
    expect(P.runPathUnlocked("nacht", 6)).toBe(true);
    expect(P.runPathUnlocked("quatsch", 99)).toBe(false);
  });
  test("runPathsWithState liefert unlocked und remaining", () => {
    const s = P.runPathsWithState(2);
    expect(s.map((p) => p.unlocked)).toEqual([true, true, false, false]);
    expect(s.map((p) => p.remaining)).toEqual([0, 0, 1, 4]);
    expect(P.runPathsWithState(0).map((p) => p.unlocked)).toEqual([true, false, false, false]);
    expect(P.runPathsWithState(99).every((p) => p.unlocked)).toBe(true);
  });
});

describe("R48 Wellen: jeder 5. Kampf ist ein Boss", () => {
  test("Knotenfolge und Boss-Erkennung", () => {
    expect(P.RUN_WAVE_NODES).toEqual(["fight", "fight", "event", "fight", "fight", "boss"]);
    expect(P.runFightIsBoss(5)).toBe(true);
    expect(P.runFightIsBoss(10)).toBe(true);
    expect(P.runFightIsBoss(25)).toBe(true);
    expect(P.runFightIsBoss(1)).toBe(false);
    expect(P.runFightIsBoss(4)).toBe(false);
    expect(P.runFightIsBoss(6)).toBe(false);
    expect(P.runFightIsBoss(0)).toBe(false);
    expect(P.runFightIsBoss(-5)).toBe(false);
  });
  test("Gegner je Gebiet", () => {
    expect(P.RUN_AREA_FOES.hain).toEqual(["bramble", "frog", "bramble", "frog"]);
    expect(P.RUN_AREA_FOES.klamm).toEqual(["crab", "crab", "crabelite", "crab"]);
    expect(P.RUN_AREA_FOES.forst).toEqual(["crow", "crow", "warden", "crow"]);
    expect(P.RUN_AREA_FOES.frost).toEqual(["crowfrost", "crowfrost", "warden", "crowfrost"]);
    expect(P.runWaveFoe("daemmer", 1, 1)).toBe("bramble");
    expect(P.runWaveFoe("daemmer", 1, 4)).toBe("frog");
    expect(P.runWaveFoe("daemmer", 1, 5)).toBe("giant");
    expect(P.runWaveFoe("daemmer", 2, 3)).toBe("crabelite");
    expect(P.runWaveFoe("daemmer", 3, 3)).toBe("warden");
    expect(P.runWaveFoe("daemmer", 4, 4)).toBe("crowfrost");
  });
  test("Wellenplan Dämmerpfad Welle 1 bis 5", () => {
    const w1 = P.runWavePlan("daemmer", 1);
    expect(w1.areaIndex).toBe(0);
    expect(w1.areaId).toBe("hain");
    expect(w1.foes).toEqual(["bramble", "frog", "bramble", "frog"]);
    expect(w1.boss).toBe("giant");
    expect(w1.bossName).toBe("Frostriese");
    expect(w1.variant).toBe("normal");
    expect(w1.enemyLevel).toBe(1);
    expect(w1.bossFightNo).toBe(5);
    const w2 = P.runWavePlan("daemmer", 2);
    expect(w2.areaId).toBe("klamm");
    expect(w2.bossName).toBe("Reifriese");
    expect(w2.variant).toBe("reif");
    expect(w2.enemyLevel).toBe(2);
    expect(w2.bossFightNo).toBe(10);
    const w3 = P.runWavePlan("daemmer", 3);
    expect(w3.areaId).toBe("forst");
    expect(w3.bossName).toBe("Dämmerkoloss");
    expect(w3.variant).toBe("daemmer");
    expect(w3.enemyLevel).toBe(3);
    const w4 = P.runWavePlan("daemmer", 4);
    expect(w4.areaId).toBe("frost");
    expect(w4.bossName).toBe("Nachtkoloss");
    expect(w4.variant).toBe("nacht");
    expect(w4.enemyLevel).toBe(4);
    const w5 = P.runWavePlan("daemmer", 5);
    expect(w5.areaId).toBe("hain");
    expect(w5.bossName).toBe("Frostkoloss · Tiefe 5");
    expect(w5.variant).toBe("normal");
    expect(w5.enemyLevel).toBe(5);
    expect(w5.bossFightNo).toBe(25);
  });
  test("Pfade starten in anderem Gebiet und auf anderer Gegnerstufe", () => {
    expect(P.runWavePlan("reif", 1).areaId).toBe("klamm");
    expect(P.runWavePlan("reif", 1).enemyLevel).toBe(2);
    expect(P.runWavePlan("reif", 4).areaId).toBe("hain");
    expect(P.runWavePlan("reif", 4).enemyLevel).toBe(5);
    expect(P.runWavePlan("daemmerglut", 1).areaId).toBe("forst");
    expect(P.runWavePlan("daemmerglut", 1).enemyLevel).toBe(3);
    expect(P.runWavePlan("nacht", 1).areaId).toBe("frost");
    expect(P.runWavePlan("nacht", 1).enemyLevel).toBe(4);
    expect(P.runWavePlan("nacht", 2).areaId).toBe("hain");
    expect(P.runWavePlan("nacht", 2).enemyLevel).toBe(5);
    expect(P.runEnemyLevel("reif", 1)).toBe(2);
    expect(P.runEnemyLevel("daemmer", 7)).toBe(7);
    expect(P.runWavePlan("unbekannt", 1).areaId).toBe("hain");
  });
});

describe("R48 Skalierung nach Gegnerstufe", () => {
  test("Bramble und Frostriese: Beispiele L1/L2/L3/L5/L10", () => {
    const b = (l) => P.runScaleEnemyLevel(BASE.bramble, l);
    expect(b(1)).toMatchObject({ hp: 42, atk: 5, armor: 0, renown: 1, acc: 0.8, eva: 0 });
    expect(b(2)).toMatchObject({ hp: 52, atk: 5, armor: 0, renown: 1 });
    expect(b(3)).toMatchObject({ hp: 63, atk: 6, armor: 1, renown: 2 });
    expect(b(5)).toMatchObject({ hp: 89, atk: 7, armor: 2, renown: 3 });
    const g = (l) => P.runScaleEnemyLevel(BASE.giant, l);
    expect(g(1)).toMatchObject({ hp: 152, atk: 11, armor: 0, renown: 3, acc: 0.55, eva: 0.05 });
    expect(g(2)).toMatchObject({ hp: 188, atk: 12, armor: 0, renown: 3 });
    expect(g(3)).toMatchObject({ hp: 228, atk: 13, armor: 1, renown: 4 });
    expect(g(5)).toMatchObject({ hp: 322, atk: 15, armor: 2, renown: 5 });
    expect(g(10)).toMatchObject({ hp: 638, atk: 20, armor: 4, renown: 7, acc: 0.63, eva: 0.09 });
  });
  test("Rüstung, Dornen, Heilung und Original bleibt unverändert", () => {
    const before = JSON.stringify(BASE.bramble);
    expect(P.runScaleEnemyLevel(BASE.crab, 3).armor).toBe(3);
    expect(P.runScaleEnemyLevel(BASE.crab, 10).armor).toBe(6);
    expect(P.runScaleEnemyLevel(BASE.frog, 2).healAmount).toBe(8);
    expect(P.runScaleEnemyLevel(BASE.frog, 3).healAmount).toBe(10);
    expect(P.runScaleEnemyLevel(BASE.warden, 2).thorns).toBe(1);
    expect(P.runScaleEnemyLevel(BASE.warden, 4).thorns).toBe(2);
    expect(P.runScaleEnemyLevel(BASE.warden, 10).thorns).toBe(3);
    P.runScaleEnemyLevel(BASE.bramble, 8);
    expect(JSON.stringify(BASE.bramble)).toBe(before);
  });
  test("acc- und eva-Deckel", () => {
    expect(P.runEnemyAccuracy({ acc: 0.55 }, 11)).toBe(0.63);
    expect(P.runEnemyAccuracy({ acc: 0.90 }, 50)).toBe(0.92);
    expect(P.runEnemyEvasion({ eva: 0.05 }, 11)).toBe(0.09);
    expect(P.runEnemyEvasion({ eva: 0.30 }, 9)).toBe(0.34);
    expect(P.runEnemyEvasion({ eva: 0.44 }, 3)).toBe(0.45);
    const c = P.runScaleEnemyLevel({ hp: 10, atk: 1, acc: 0.9, eva: 0.44 }, 30);
    expect(c.acc).toBe(0.92);
    expect(c.eva).toBe(0.45);
  });
});

describe("R48 Trefferchance, Genauigkeit, Ausweichen", () => {
  test("Grenzen der Trefferchance", () => {
    expect(P.runHitChance(1.5, 0)).toBe(0.98);
    expect(P.runHitChance(0.1, 0.5)).toBe(0.35);
    expect(P.runHitChance(1.085, 0.28)).toBe(0.805);
    expect(P.runHitChance(0.685, 0.28)).toBe(0.405);
    expect(P.runEnemyHitChance(0.55, 0.168)).toBe(0.382);
    expect(P.runEnemyHitChance(1.2, 0)).toBe(0.95);
    expect(P.runEnemyHitChance(0.1, 0.5)).toBe(0.2);
  });
  test("Katze: präzise trotz Tempo", () => {
    const acc = P.runPlayerAccuracy({ speed: 9, animalId: "cat", animalLevel: 1 });
    expect(acc).toBe(1.085);
    expect(P.runHitChance(acc, BASE.crow.eva)).toBe(0.805);
    expect(P.runHitChance(acc, BASE.bramble.eva)).toBe(0.98);
    expect(P.runPlayerEvasion({ speed: 9, animalId: "cat", animalLevel: 1 })).toBe(0.168);
    expect(P.runEnemyHitChance(P.runEnemyAccuracy(BASE.giant, 1), 0.168)).toBe(0.382);
  });
  test("Huhn: schnell, aber unpräzise", () => {
    const acc = P.runPlayerAccuracy({ speed: 5, animalId: "chicken", animalLevel: 1 });
    expect(acc).toBe(0.685);
    expect(P.runHitChance(acc, BASE.crow.eva)).toBe(0.405);
    expect(P.runPlayerAccuracy({ speed: 10, animalId: "horse", animalLevel: 1 })).toBe(0.89);
    expect(P.runPlayerAccuracy({ speed: 9, animalId: "tiger", animalLevel: 1 })).toBe(0.985);
  });
  test("Bonus, Level-Boni, Mods und Deckel", () => {
    expect(P.runPlayerAccuracy({ speed: 9, animalId: "cat", animalLevel: 1, bonusAim: 0.15 })).toBe(1.235);
    expect(P.runPlayerAccuracy({ speed: 9, animalId: "cat", animalLevel: 3 })).toBe(1.105);
    expect(P.runPlayerAccuracy({ speed: 9, animalId: "cat", animalLevel: 10 })).toBe(1.175);
    expect(P.runPlayerEvasion({ speed: 9, animalId: "cat", animalLevel: 10 })).toBe(0.204);
    expect(P.runPlayerEvasion({ speed: 9, animalId: "cat", animalLevel: 1, evaFlat: 0.05, bonusEva: 0.05 })).toBe(0.268);
    expect(P.runPlayerEvasion({ speed: 10, animalId: "horse", animalLevel: 1, evaFlat: 0.5 })).toBe(0.45);
    expect(P.runPlayerAccuracy({ speed: 5, animalId: "unbekannt", animalLevel: 1 })).toBe(0.845);
    expect(P.runPlayerEvasion({ speed: 0, animalId: "unbekannt", animalLevel: 1 })).toBe(0);
  });
});

describe("R48 Tier-Level und Spezialitäten", () => {
  test("12 Tiere, Schwellen und Aufstieg", () => {
    // Runde 55: 6 neue Tierarten erweitern den Bestand auf 18 (die 12 bisherigen bleiben unverändert)
    expect(P.ANIMAL_IDS.length).toBe(18);
    for (const id of ["cow", "cat", "dog", "chicken", "sheep", "pig", "alpaca", "peacock", "horse", "mosscow", "tiger", "goat"]) expect(P.ANIMAL_IDS).toContain(id);
    expect(P.ANIMAL_MAX_LEVEL).toBe(10);
    expect(P.ANIMAL_XP_LEVELS).toEqual([0, 50, 130, 260, 430, 650, 920, 1240, 1620, 2060]);
    expect(P.animalXpForLevel(1)).toBe(0);
    expect(P.animalXpForLevel(5)).toBe(430);
    expect(P.animalXpForLevel(10)).toBe(2060);
    expect(P.animalXpForLevel(99)).toBe(2060);
    expect(P.animalXpForLevel(0)).toBe(0);
    expect(P.animalLevelFromXp(0)).toBe(1);
    expect(P.animalLevelFromXp(49)).toBe(1);
    expect(P.animalLevelFromXp(50)).toBe(2);
    expect(P.animalLevelFromXp(129)).toBe(2);
    expect(P.animalLevelFromXp(130)).toBe(3);
    expect(P.animalLevelFromXp(260)).toBe(4);
    expect(P.animalLevelFromXp(650)).toBe(6);
    expect(P.animalLevelFromXp(2060)).toBe(10);
    expect(P.animalLevelFromXp(99999)).toBe(10);
  });
  test("animalXpInfo und addAnimalXp", () => {
    const i = P.animalXpInfo(63);
    expect(i).toEqual({ level: 2, xp: 63, base: 50, next: 130, into: 13, need: 80, pct: 16, max: 10 });
    const max = P.animalXpInfo(2060);
    expect(max.level).toBe(10);
    expect(max.need).toBe(0);
    expect(max.pct).toBe(100);
    expect(P.animalXpInfo(0)).toMatchObject({ level: 1, base: 0, next: 50, into: 0, need: 50, pct: 0 });
    expect(P.addAnimalXp(40, 30)).toEqual({ xp: 70, levelBefore: 1, levelAfter: 2, levelsGained: 1 });
    expect(P.addAnimalXp(120, 20)).toEqual({ xp: 140, levelBefore: 2, levelAfter: 3, levelsGained: 1 });
    expect(P.addAnimalXp(0, 0)).toEqual({ xp: 0, levelBefore: 1, levelAfter: 1, levelsGained: 0 });
  });
  test("Level-Boni", () => {
    expect(P.animalLevelBonus(1)).toEqual({ hpMult: 1, dmgMult: 1, aim: 0, eva: 0 });
    expect(P.animalLevelBonus(2)).toEqual({ hpMult: 1.035, dmgMult: 1.025, aim: 0.01, eva: 0.004 });
    expect(P.animalLevelBonus(10)).toEqual({ hpMult: 1.315, dmgMult: 1.225, aim: 0.09, eva: 0.036 });
    expect(P.animalLevelBonus(99)).toEqual(P.animalLevelBonus(10));
  });
  test("Tier-XP aus Kämpfen", () => {
    expect(P.runAnimalXpGain("normal", 1)).toBe(8);
    expect(P.runAnimalXpGain("normal", 3)).toBe(12);
    expect(P.runAnimalXpGain("elite", 1)).toBe(13);
    expect(P.runAnimalXpGain("elite", 3)).toBe(19);
    expect(P.runAnimalXpGain("boss", 1)).toBe(31);
    expect(P.runAnimalXpGain("boss", 3)).toBe(43);
    expect(P.runAnimalXpGain("boss", 5)).toBe(55);
    // Welle 1 Hain (L1): 4 normale + Boss = 63 XP
    expect(4 * P.runAnimalXpGain("normal", 1) + P.runAnimalXpGain("boss", 1)).toBe(63);
  });
  test("alle 12 Spezialitäten haben 3 Stufen (Level 1/3/6) mit Text", () => {
    for (const id of P.ANIMAL_IDS) {
      const sp = P.ANIMAL_SPECIALTIES[id];
      expect(sp).toBeTruthy();
      expect(sp.name.length).toBeGreaterThan(2);
      expect(sp.stages.length).toBe(3);
      expect(sp.stages.map((s) => s.level)).toEqual([1, 3, 6]);
      for (const s of sp.stages) expect(s.text.length).toBeGreaterThan(8);
      expect(P.animalSpecialty(id, 1).stage).toBe(1);
      expect(P.animalSpecialty(id, 2).stage).toBe(1);
      expect(P.animalSpecialty(id, 3).stage).toBe(2);
      expect(P.animalSpecialty(id, 5).stage).toBe(2);
      expect(P.animalSpecialty(id, 6).stage).toBe(3);
      expect(P.animalSpecialty(id, 10).stage).toBe(3);
    }
    expect(P.animalSpecialty("unbekannt", 6).stage).toBe(3);
    expect(P.animalSpecialty("unbekannt", 6).mods).toEqual({});
  });
  test("Spezialitäten: Stufen, Texte, next und Mods", () => {
    const cat1 = P.animalSpecialty("cat", 1);
    expect(cat1.name).toBe("Luchtaugen");
    expect(cat1.stageLevel).toBe(1);
    expect(cat1.mods).toEqual({});
    expect(cat1.next.level).toBe(3);
    expect(cat1.text).toContain("+14 %");
    const cat3 = P.animalSpecialty("cat", 3);
    expect(cat3.mods).toEqual({ specialMult: 1.25 });
    expect(cat3.next.level).toBe(6);
    const cat6 = P.animalSpecialty("cat", 6);
    expect(cat6.mods).toEqual({ specialMult: 1.25, extraLootChance: 0.15 });
    expect(cat6.next).toBeNull();

    expect(P.animalSpecialty("dog", 1).mods).toEqual({ firstHitReduce: 0.3 });
    expect(P.animalSpecialty("dog", 3).mods).toEqual({ firstHitReduce: 0.3, goldMult: 1.1 });
    expect(P.animalSpecialty("dog", 6).mods).toEqual({ firstHitReduce: 0.3, goldMult: 1.1, startShield: 6 });

    expect(P.animalSpecialty("chicken", 1).mods).toEqual({ incubatorSpeed: 0.1 });
    expect(P.animalSpecialty("chicken", 3).mods).toEqual({ incubatorSpeed: 0.25 });
    expect(P.animalSpecialty("chicken", 6).mods).toEqual({ incubatorSpeed: 0.4, hatchFeder: 1 });
    expect(P.animalSpecialty("chicken", 6).name).toBe("Bruthenne");

    expect(P.animalSpecialty("pig", 1).mods).toEqual({ eventLootBonus: 1 });
    expect(P.animalSpecialty("pig", 3).mods).toEqual({ eventLootBonus: 1, goldMult: 1.1 });
    expect(P.animalSpecialty("pig", 6).mods).toEqual({ eventLootBonus: 1, goldMult: 1.1, eliteLootBonus: 1 });

    expect(P.animalSpecialty("cow", 1).mods).toEqual({ healOnWin: 0.05 });
    expect(P.animalSpecialty("cow", 3).mods).toEqual({ healOnWin: 0.1 });
    expect(P.animalSpecialty("cow", 6).mods).toEqual({ healOnWin: 0.1, hpMult: 1.1 });

    expect(P.animalSpecialty("sheep", 1).mods).toEqual({ startShield: 4 });
    expect(P.animalSpecialty("sheep", 3).mods).toEqual({ startShield: 9 });
    expect(P.animalSpecialty("sheep", 6).mods).toEqual({ startShield: 14 });

    expect(P.animalSpecialty("alpaca", 1).mods).toEqual({ healMult: 1.25 });
    expect(P.animalSpecialty("alpaca", 3).mods).toEqual({ healMult: 1.25, weakenSec: 8 });
    expect(P.animalSpecialty("alpaca", 6).mods).toEqual({ healMult: 1.25, weakenSec: 8, evaFlat: 0.05 });

    expect(P.animalSpecialty("peacock", 1).mods).toEqual({ eliteGemChance: 0.15 });
    expect(P.animalSpecialty("peacock", 3).mods).toEqual({ eliteGemChance: 0.25 });
    expect(P.animalSpecialty("peacock", 6).mods).toEqual({ eliteGemChance: 0.25, bossGemBonus: 1 });

    expect(P.animalSpecialty("horse", 1).mods).toEqual({ travelMult: 0.8, evaFlat: 0.03 });
    expect(P.animalSpecialty("horse", 3).mods).toEqual({ travelMult: 0.6, evaFlat: 0.06 });
    expect(P.animalSpecialty("horse", 6).mods).toEqual({ travelMult: 0.6, evaFlat: 0.06, specialAlwaysHit: true });

    expect(P.animalSpecialty("mosscow", 1).mods).toEqual({ flatReduce: 1, dmgMult: 1.15 });
    expect(P.animalSpecialty("mosscow", 3).mods).toEqual({ flatReduce: 2, dmgMult: 1.25 });
    expect(P.animalSpecialty("mosscow", 6).mods).toEqual({ flatReduce: 3, dmgMult: 1.35 });

    expect(P.animalSpecialty("tiger", 1).mods).toEqual({ executeBonus: 0.2, executeBelow: 0.35 });
    expect(P.animalSpecialty("tiger", 3).mods).toEqual({ executeBonus: 0.3, executeBelow: 0.5 });
    expect(P.animalSpecialty("tiger", 6).mods).toEqual({ executeBonus: 0.3, executeBelow: 0.5, evaFlat: 0.05 });

    expect(P.animalSpecialty("goat", 1).mods).toEqual({ armorPierce: 1 });
    expect(P.animalSpecialty("goat", 3).mods).toEqual({ armorPierce: 2 });
    expect(P.animalSpecialty("goat", 6).mods).toEqual({ armorPierce: 99, bossMult: 1.15 });
  });
  test("Basen der Tiere", () => {
    expect(P.ANIMAL_COMBAT.cat).toEqual({ aim: 0.14, eva: 0.06 });
    expect(P.ANIMAL_COMBAT.chicken).toEqual({ aim: -0.16, eva: 0.05 });
    expect(P.ANIMAL_COMBAT.horse).toEqual({ aim: -0.08, eva: 0.05 });
    expect(P.ANIMAL_COMBAT.mosscow).toEqual({ aim: 0.02, eva: -0.02 });
    for (const id of P.ANIMAL_IDS) expect(P.ANIMAL_COMBAT[id]).toBeTruthy();
  });
});

describe("R48 Beute, Gold, Edelsteine, XP", () => {
  test("Gebiets-Pools: nur Waren, Hain nur Stock und Wolle", () => {
    expect(P.runAreaLoot("hain")).toEqual(["stock", "wolle"]);
    expect(P.runAreaLoot("klamm")).toEqual(["milch", "ziegenmilch", "fundstueck"]);
    expect(P.runAreaLoot("forst")).toEqual(["feder", "moos", "feinwolle"]);
    expect(P.runAreaLoot("frost")).toEqual(["trueffel", "maehne", "goldhaar"]);
    const all = P.RUN_AREA_IDS.flatMap((a) => P.runAreaLoot(a));
    for (const bad of ["stein", "holz", "erz", "ei"]) expect(all.includes(bad)).toBe(false);
    expect(new Set(all).size).toBe(11);
    const copy = P.runAreaLoot("hain");
    copy.push("stein");
    expect(P.runAreaLoot("hain")).toEqual(["stock", "wolle"]);
    expect(P.runAreaLoot("gibtsnicht")).toEqual(["stock", "wolle"]);
  });
  test("Beutemenge: früh knapp, später mehr", () => {
    expect(P.runLootAmount({ kind: "normal", level: 1, roll: 0.99 })).toBe(1);
    expect(P.runLootAmount({ kind: "normal", level: 1, roll: 0 })).toBe(1);
    expect(P.runLootAmount({ kind: "elite", level: 1, roll: 0.99 })).toBe(2);
    expect(P.runLootAmount({ kind: "elite", level: 1, roll: 0.19 })).toBe(3);
    expect(P.runLootAmount({ kind: "boss", level: 1, roll: 0.99 })).toBe(3);
    expect(P.runLootAmount({ kind: "boss", level: 4, roll: 0.99 })).toBe(4);
    expect(P.runLootAmount({ kind: "boss", level: 10, roll: 0.99 })).toBe(6);
    expect(P.runLootAmount({ kind: "normal", level: 3, roll: 0.04 })).toBe(2);
    expect(P.runLootAmount({ kind: "normal", level: 3, roll: 0.06 })).toBe(1);
    expect(P.runLootAmount({ kind: "normal", level: 1, lootBonus: 0.3, roll: 0.2 })).toBe(2);
    expect(P.runLootAmount({ kind: "normal", level: 1, lootBonus: 0.3, roll: 0.31 })).toBe(1);
    expect(P.runLootAmount({ kind: "elite", level: 1, eliteLootBonus: 1, roll: 0.99 })).toBe(3);
    expect(P.runLootAmount({ kind: "boss", level: 1, eliteLootBonus: 1, roll: 0.99 })).toBe(4);
    expect(P.runLootAmount({ kind: "normal", level: 1, eliteLootBonus: 1, roll: 0.99 })).toBe(1);
    expect(P.runLootAmount({ kind: "elite", level: 1, lootBonus: 0.8, roll: 0.89 })).toBe(3);
    expect(P.runLootAmount({ kind: "elite", level: 1, lootBonus: 0.8, roll: 0.91 })).toBe(2);
  });
  test("Gold: Bereiche, Stufe, Multiplikatoren", () => {
    expect(P.RUN_GOLD_RANGES).toEqual({ normal: [1, 3], elite: [3, 6], boss: [12, 18], event: [0, 2] });
    expect(P.runGoldAmount({ kind: "normal", level: 1, roll: 0 })).toBe(1);
    expect(P.runGoldAmount({ kind: "normal", level: 1, roll: 0.9999 })).toBe(3);
    expect(P.runGoldAmount({ kind: "elite", level: 1, roll: 0 })).toBe(3);
    expect(P.runGoldAmount({ kind: "elite", level: 1, roll: 0.9999 })).toBe(6);
    expect(P.runGoldAmount({ kind: "boss", level: 1, roll: 0 })).toBe(12);
    expect(P.runGoldAmount({ kind: "boss", level: 1, roll: 0.9999 })).toBe(18);
    expect(P.runGoldAmount({ kind: "event", level: 1, roll: 0 })).toBe(0);
    expect(P.runGoldAmount({ kind: "event", level: 1, roll: 0.9999 })).toBe(2);
    expect(P.runGoldAmount({ kind: "normal", level: 2, goldMult: 1.3, roll: 0 })).toBe(2);
    expect(P.runGoldAmount({ kind: "boss", level: 2, goldMult: 1.3, roll: 0.5 })).toBe(23);
    expect(P.runGoldAmount({ kind: "normal", level: 1, goldMult: 2, roll: 0.9999 })).toBe(6);
    expect(P.runGoldMult({ pathId: "daemmer" })).toBe(1);
    expect(P.runGoldMult({ pathId: "reif" })).toBe(1.3);
    expect(P.runGoldMult({ pathId: "reif", researchGold: 2, animalGoldMult: 1.1, gearGoldMult: 1.1 })).toBe(2.0449);
    expect(P.runGoldMult({ pathId: "nacht", researchGold: 3 })).toBe(2.9);
    // Welle 1 gesamt grob 20–28 Gold (4 normale + Ereignis + Boss)
    const min = 4 * 1 + 0 + 12, max = 4 * 3 + 2 + 18;
    expect(min).toBe(16);
    expect(max).toBe(32);
  });
  test("Boss-Edelsteine: knapp, nur Bosse", () => {
    expect(P.runBossGems({ level: 1, pathId: "daemmer" })).toBe(2);
    expect(P.runBossGems({ level: 2, pathId: "daemmer" })).toBe(2);
    expect(P.runBossGems({ level: 3, pathId: "daemmer" })).toBe(3);
    expect(P.runBossGems({ level: 4, pathId: "daemmer" })).toBe(3);
    expect(P.runBossGems({ level: 5, pathId: "daemmer" })).toBe(4);
    expect(P.runBossGems({ level: 1, pathId: "nacht" })).toBe(3);
    expect(P.runBossGems({ level: 1, pathId: "daemmer", researchGems: 2 })).toBe(4);
    expect(P.runBossGems({ level: 1, pathId: "daemmer", extra: 1 })).toBe(3);
    expect(P.runBossGems({ level: 3, pathId: "nacht", researchGems: 3, extra: 1 })).toBe(8);
  });
  test("Spieler-XP", () => {
    expect(P.runPlayerXp({ renown: 6, defeated: 5, bosses: 1, level: 1 })).toBe(116);
    expect(P.runPlayerXp({ renown: 0, defeated: 0, bosses: 0, level: 1 })).toBe(8);
    expect(P.runPlayerXp({ renown: 0, defeated: 0, bosses: 0, level: 3 })).toBe(30);
    expect(P.runPlayerXp({ renown: 4, defeated: 5, bosses: 1, level: 3 })).toBe(Math.round(24 + 50 + 30 + 30));
  });
  test("Ausrüstungsbonus", () => {
    expect(P.GEAR_RUN_BONUS.handtasche.lootChance).toBe(0.1);
    expect(P.GEAR_RUN_BONUS.buch.goldMult).toBe(1.1);
    expect(P.GEAR_RUN_BONUS.handtasche.text).toContain("Beutestück");
    expect(P.GEAR_RUN_BONUS.buch.text).toContain("Gold");
  });
});

describe("R48 Forschung", () => {
  test("drei Linien, max 3, Kosten steigen", () => {
    expect(P.RESEARCH_MAX).toBe(3);
    expect(P.RESEARCH_LINES.map((l) => l.id)).toEqual(["loot", "gold", "gems"]);
    expect(P.RESEARCH_LINES.map((l) => l.name)).toEqual(["Beutekunde", "Münzkunde", "Glücksblick"]);
    for (const line of P.RESEARCH_LINES) {
      expect(line.max).toBe(3);
      expect(line.costs.length).toBe(3);
      expect(line.costs[0].gold).toBeLessThan(line.costs[1].gold);
      expect(line.costs[1].gold).toBeLessThan(line.costs[2].gold);
      expect(line.effectText(0)).toBeTruthy();
    }
  });
  test("researchCost liefert Kopien oder null", () => {
    expect(P.researchCost("loot", 0)).toEqual({ gold: 30, goods: { stock: 2, wolle: 1 } });
    expect(P.researchCost("gold", 1)).toEqual({ gold: 120, goods: { milch: 3, ziegenmilch: 2 } });
    expect(P.researchCost("gems", 2)).toEqual({ gold: 350, goods: { goldhaar: 2, maehne: 2, trueffel: 2 } });
    expect(P.researchCost("loot", 3)).toBeNull();
    expect(P.researchCost("loot", 9)).toBeNull();
    expect(P.researchCost("quatsch", 0)).toBeNull();
    const c = P.researchCost("loot", 0);
    c.goods.stock = 999;
    expect(P.researchCost("loot", 0).goods.stock).toBe(2);
  });
  test("researchBonus", () => {
    expect(P.emptyResearch()).toEqual({ loot: 0, gold: 0, gems: 0 });
    expect(P.researchBonus(P.emptyResearch())).toEqual({ lootChance: 0, goldMult: 1, bossGemBonus: 0 });
    expect(P.researchBonus(undefined)).toEqual({ lootChance: 0, goldMult: 1, bossGemBonus: 0 });
    expect(P.researchBonus({ loot: 2, gold: 3, gems: 1 })).toEqual({ lootChance: 0.16, goldMult: 1.45, bossGemBonus: 1 });
    expect(P.researchBonus({ loot: 99, gold: 99, gems: 99 })).toEqual({ lootChance: 0.24, goldMult: 1.45, bossGemBonus: 3 });
    expect(P.RESEARCH_LINES[0].effectText(2)).toContain("16");
    expect(P.RESEARCH_LINES[1].effectText(3)).toContain("45");
    expect(P.RESEARCH_LINES[2].effectText(1)).toContain("1 Boss-Edelstein");
    expect(P.RESEARCH_LINES[2].effectText(2)).toContain("2 Boss-Edelsteine");
  });
});

describe("R48 Lagerstufe (Haus)", () => {
  test("Kapazität 40 bis 400", () => {
    expect(P.STORAGE_LEVELS).toBe(10);
    expect(P.storageCapacityFor(1)).toBe(40);
    expect(P.storageCapacityFor(5)).toBe(200);
    expect(P.storageCapacityFor(10)).toBe(400);
    expect(P.storageCapacityFor(0)).toBe(40);
    expect(P.storageCapacityFor(99)).toBe(400);
  });
  test("Kosten und Zeiten je Stufe", () => {
    expect(P.storageUpgradeCost(1)).toEqual({ holz: 30, stein: 25, erz: 10 });
    expect(P.storageUpgradeCost(5)).toEqual({ holz: 150, stein: 125, erz: 50 });
    expect(P.storageUpgradeCost(9)).toEqual({ holz: 270, stein: 225, erz: 90 });
    expect(P.storageUpgradeCost(10)).toBeNull();
    expect(P.storageUpgradeCost(0)).toBeNull();
    expect(P.STORAGE_BUILD_MINUTES).toEqual([2, 5, 10, 20, 40, 60, 120, 180, 240]);
    expect(P.STORAGE_BUILD_MINUTES.length).toBe(9);
    expect(P.storageUpgradeMinutes(1)).toBe(2);
    expect(P.storageUpgradeMinutes(2)).toBe(5);
    expect(P.storageUpgradeMinutes(9)).toBe(240);
    expect(P.storageUpgradeMinutes(10)).toBe(0);
  });
  test("Edelstein-Abkürzung: 1 je angefangene 10 Minuten", () => {
    expect(P.storageSkipGems(-5)).toBe(0);
    expect(P.storageSkipGems(0)).toBe(0);
    expect(P.storageSkipGems(1000)).toBe(1);
    expect(P.storageSkipGems(600000)).toBe(1);
    expect(P.storageSkipGems(600001)).toBe(2);
    expect(P.storageSkipGems(2100000)).toBe(4);
    expect(P.storageSkipGems(14400000)).toBe(24);
  });
});

describe("R48 Startwerte und Brutkasten", () => {
  test("START_DEFAULTS", () => {
    expect(P.START_DEFAULTS).toEqual({
      gold: 0, gems: 0, xp: 0, animals: ["cat", "chicken"], favorite: null,
      storageLevel: 1, research: { loot: 0, gold: 0, gems: 0 },
    });
    const r = P.emptyResearch();
    r.loot = 2;
    expect(P.START_DEFAULTS.research.loot).toBe(0);
    expect(P.emptyResearch().loot).toBe(0);
  });
  test("Huhn-Brutzeit", () => {
    expect(P.incubatorHatchSeconds(25, 0)).toBe(25);
    expect(P.incubatorHatchSeconds(25, 0.10)).toBe(23);
    expect(P.incubatorHatchSeconds(25, 0.25)).toBe(19);
    expect(P.incubatorHatchSeconds(25, 0.40)).toBe(15);
    expect(P.incubatorHatchSeconds(25, undefined)).toBe(25);
    expect(P.incubatorHatchSeconds(25, 0.99)).toBe(2);
    expect(P.incubatorHatchSeconds(1, 0.5)).toBe(1);
  });
  test("Schlupf-Belohnungen", () => {
    expect(P.EGG_HATCH_REWARDS.winter).toEqual({ name: "Winterei", xp: 20, goods: { feder: 1 } });
    expect(P.EGG_HATCH_REWARDS.glueck).toEqual({ name: "Glücksei", xp: 20, goods: { ei: 1 } });
    expect(P.EGG_HATCH_REWARDS.wunder).toEqual({ name: "Wunderei", xp: 20, goods: { moos: 1 } });
    const w = P.eggHatchReward("winter");
    expect(w).toEqual({ name: "Winterei", xp: 20, goods: { feder: 1 } });
    w.goods.feder = 99;
    expect(P.eggHatchReward("winter").goods.feder).toBe(1);
    expect(P.eggHatchReward("unbekannt")).toEqual({ name: "unbekannt", xp: 20, goods: {} });
  });
});
