import { describe, test, expect } from "bun:test";
import fs from "node:fs";
import path from "node:path";
await import("../pixel-progression.js");
const P = globalThis.MoosProgression;
const root = path.resolve(import.meta.dir, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "assets/pixel/animals.json"), "utf8"));
const ANIMALS = manifest.animals;
const byId = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

const NEW_IDS = ["fox", "wolf", "owl", "otter", "turtle", "bat"];
const OLD_IDS = ["cow", "cat", "dog", "chicken", "sheep", "pig", "alpaca", "peacock", "horse", "mosscow", "tiger", "goat"];

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), sig: b.slice(1, 4).toString() };
}

describe("R55 Tierarten & Daten", () => {
  test("18 Tierarten, keine Dubletten, alte 12 bleiben erhalten", () => {
    expect(ANIMALS.length).toBe(18);
    expect(P.ANIMAL_IDS.length).toBe(18);
    expect(new Set(ANIMALS.map((a) => a.id)).size).toBe(18);
    expect(new Set(ANIMALS.map((a) => a.name)).size).toBe(18);
    expect(P.ANIMAL_IDS).toEqual(ANIMALS.map((a) => a.id));
    for (const id of OLD_IDS) expect(byId[id]).toBeTruthy();
    for (const id of NEW_IDS) expect(byId[id]).toBeTruthy();
    // Tiger bleibt der Qualitätsmaßstab: Werte und Seltenheit unverändert
    expect(byId.tiger.rarity).toBe("legendary");
    expect(byId.tiger.stats).toEqual({ attack: 10, defense: 7, health: 84, speed: 9, stamina: 8 });
  });

  test("neue Arten: eigene Werteprofile innerhalb der bestehenden Grenzen", () => {
    const bounds = { attack: [2, 10], defense: [1, 9], health: [22, 100], speed: [2, 10], stamina: [3, 9] };
    const seen = new Set();
    for (const id of NEW_IDS) {
      const a = byId[id];
      expect(Object.keys(a.stats).sort()).toEqual(["attack", "defense", "health", "speed", "stamina"]);
      for (const key of Object.keys(bounds)) {
        const v = a.stats[key];
        expect(v).toBeGreaterThanOrEqual(bounds[key][0]);
        expect(v).toBeLessThanOrEqual(bounds[key][1]);
      }
      seen.add(JSON.stringify(a.stats));
    }
    // jede neue Art hat ein eigenes Profil, das sich von allen anderen 17 unterscheidet
    for (const a of ANIMALS) if (!NEW_IDS.includes(a.id)) expect(seen.has(JSON.stringify(a.stats))).toBe(false);
    expect(seen.size).toBe(NEW_IDS.length);
  });

  test("jede neue Art hat Rolle, Seltenheit, Passiv, Spezialität und Spezialangriff", () => {
    for (const id of NEW_IDS) {
      const a = byId[id];
      expect(["common", "rare", "epic", "legendary"]).toContain(a.rarity);
      expect(a.rarityLabel.length).toBeGreaterThan(2);
      expect(a.role.length).toBeGreaterThan(2);
      expect(a.note.length).toBeGreaterThan(15);
      expect(a.breed.length).toBeGreaterThan(2);
      expect(a.origin.length).toBeGreaterThan(2);
      expect(a.lore.length).toBeGreaterThan(40);
      expect(a.passive && a.passive.name && a.passive.text).toBeTruthy();
      expect(a.discovery && a.discovery.area && a.discovery.how).toBeTruthy();
      expect(P.ANIMAL_SPECIALTIES[id]).toBeTruthy();
      expect(P.ANIMAL_SPECIALTIES[id].name).toBe(a.specialtyName);
      expect(P.ANIMAL_SPECIALTIES[id].stages.length).toBe(3);
      expect(P.ANIMAL_SPECIALTIES[id].stages.map((s) => s.level)).toEqual([1, 3, 6]);
      expect(P.ANIMAL_COMBAT[id]).toBeTruthy();
      expect(typeof a.specialtyName).toBe("string");
    }
    // alte Arten bleiben unverändert: kein Fundort, kein Hof-Passiv
    for (const id of OLD_IDS) {
      expect(byId[id].discovery).toBeUndefined();
      expect(byId[id].passive).toBeUndefined();
    }
  });

  test("keine neue Art startet im Besitz", () => {
    for (const id of NEW_IDS) expect(P.START_DEFAULTS.animals).not.toContain(id);
  });
});

describe("R55 Entdeckung, Passiv-Auren", () => {
  test("Entdeckungsregeln: Wildpfad, Dungeon, NPC und Angeln", () => {
    expect(Object.keys(P.ANIMAL_DISCOVERY).sort()).toEqual(NEW_IDS.slice().sort());
    for (const id of NEW_IDS) expect(P.isDiscoveryAnimal(id)).toBe(true);
    for (const id of OLD_IDS) expect(P.isDiscoveryAnimal(id)).toBe(false);
    expect(P.discoveryUnlocks("runFinish", 0)).toEqual([]);
    expect(P.discoveryUnlocks("runFinish", 1)).toEqual(["fox"]);
    expect(P.discoveryUnlocks("fishCatch", 0)).toEqual([]);
    expect(P.discoveryUnlocks("fishCatch", 1)).toEqual(["otter"]);
    expect(P.discoveryUnlocks("fishCatch", 4)).toEqual(["otter"]);
    expect(P.discoveryUnlocks("fishCatch", 5)).toEqual(["otter", "turtle"]);
    expect(P.discoveryUnlocks("npcSpeakerTalk", 2)).toEqual([]);
    expect(P.discoveryUnlocks("npcSpeakerTalk", 3)).toEqual(["owl"]);
    expect(P.discoveryUnlocks("dungeonWin", 1)).toEqual(["wolf"]);
    expect(P.discoveryUnlocks("dungeonWin", 2)).toEqual(["wolf"]);
    expect(P.discoveryUnlocks("dungeonWin", 3)).toEqual(["wolf", "bat"]);
    expect(P.discoveryUnlocks("unbekannt", 99)).toEqual([]);
    expect(P.discoveryUnlocks("fishCatch", "5")).toEqual(["otter", "turtle"]);
    expect(P.discoveryUnlocks("fishCatch", -3)).toEqual([]);
    // Fundorte passen zu den Regeln
    expect(byId.fox.discovery.area).toBe("Wildpfad");
    expect(byId.wolf.discovery.area).toBe("Dungeon");
    expect(byId.bat.discovery.area).toBe("Dungeon");
    expect(byId.owl.discovery.area).toBe("NPC");
    expect(byId.otter.discovery.area).toBe("Angeln");
    expect(byId.turtle.discovery.area).toBe("Angeln");
  });

  test("Hof-Auren: jedes neue Tier wirkt, ohne Stapeln, ohne Power Creep", () => {
    const base = P.ownedAuraBonus([]);
    expect(base).toEqual({
      workExtraChance: 0, animalXpMult: 1, fishingExtra: 0,
      runDamageTakenMult: 1, runDamageDealtMult: 1, runEvasionBonus: 0,
    });
    expect(P.ownedAuraBonus(["cow", "tiger", "cat"])).toEqual(base);
    expect(P.ownedAuraBonus(["unbekannt"]).workExtraChance).toBe(0);
    expect(P.ownedAuraBonus(["fox"]).workExtraChance).toBe(0.10);
    expect(P.ownedAuraBonus(["owl"]).animalXpMult).toBe(1.10);
    expect(P.ownedAuraBonus(["otter"]).fishingExtra).toBe(1);
    expect(P.ownedAuraBonus(["turtle"]).runDamageTakenMult).toBe(0.90);
    expect(P.ownedAuraBonus(["wolf"]).runDamageDealtMult).toBe(1.08);
    expect(P.ownedAuraBonus(["bat"]).runEvasionBonus).toBe(0.05);
    // doppelte Nennung stapelt nicht
    const all = P.ownedAuraBonus([...NEW_IDS, ...NEW_IDS]);
    expect(all).toEqual({
      workExtraChance: 0.10, animalXpMult: 1.10, fishingExtra: 1,
      runDamageTakenMult: 0.90, runDamageDealtMult: 1.08, runEvasionBonus: 0.05,
    });
    // jede Aura bleibt moderat (kein Power Creep gegenüber den bestehenden Spezialitäten)
    expect(all.workExtraChance).toBeLessThanOrEqual(0.15);
    expect(all.animalXpMult).toBeLessThanOrEqual(1.15);
    expect(all.fishingExtra).toBeLessThanOrEqual(1);
    expect(all.runDamageTakenMult).toBeGreaterThanOrEqual(0.85);
    expect(all.runDamageDealtMult).toBeLessThanOrEqual(1.10);
    expect(all.runEvasionBonus).toBeLessThanOrEqual(0.06);
    expect(base.animalXpMult).toBe(1);
    expect(base.runDamageTakenMult).toBe(1);
    expect(base.runDamageDealtMult).toBe(1);
  });

  test("Spezialitäten der neuen Arten: Stufen, Texte und Mods", () => {
    for (const id of NEW_IDS) {
      const spec = P.ANIMAL_SPECIALTIES[id];
      for (const s of spec.stages) {
        expect(s.text.length).toBeGreaterThan(8);
        expect(s.mods && typeof s.mods === "object").toBe(true);
        expect(Object.keys(s.mods).length).toBeGreaterThan(0);
      }
      expect(P.animalSpecialty(id, 1).stage).toBe(1);
      expect(P.animalSpecialty(id, 3).stage).toBe(2);
      expect(P.animalSpecialty(id, 6).stage).toBe(3);
      expect(P.animalSpecialty(id, 1).next.level).toBe(3);
      expect(P.animalSpecialty(id, 6).next).toBeNull();
    }
    expect(P.animalSpecialty("fox", 1).mods).toEqual({ extraLootChance: 0.08 });
    expect(P.animalSpecialty("wolf", 3).mods).toEqual({ dmgMult: 1.12 });
    expect(P.animalSpecialty("owl", 1).mods).toEqual({ xpMult: 1.15 });
    expect(P.animalSpecialty("otter", 3).mods).toEqual({ evaFlat: 0.05 });
    expect(P.animalSpecialty("turtle", 1).mods).toEqual({ flatReduce: 1, startShield: 4 });
    expect(P.animalSpecialty("bat", 6).mods).toEqual({ evaFlat: 0.08, specialAlwaysHit: true });
  });

  test("Kampfwerte: Genauigkeit/Ausweichen der neuen Arten bleiben im Rahmen", () => {
    for (const id of NEW_IDS) {
      const cm = P.ANIMAL_COMBAT[id];
      expect(cm.aim).toBeGreaterThanOrEqual(-0.16);
      expect(cm.aim).toBeLessThanOrEqual(0.14);
      expect(cm.eva).toBeGreaterThanOrEqual(-0.02);
      expect(cm.eva).toBeLessThanOrEqual(0.09);
      const st = byId[id].stats;
      const acc = P.runPlayerAccuracy({ speed: st.speed, animalId: id, animalLevel: 1 });
      const eva = P.runPlayerEvasion({ speed: st.speed, animalId: id, animalLevel: 1 });
      // Roh-Genauigkeit darf wie bei Katze/Tiger über 0,98 liegen (der Trefferwurf begrenzt selbst)
      expect(acc).toBeLessThanOrEqual(1.1);
      expect(eva).toBeLessThanOrEqual(0.45);
      expect(acc).toBeGreaterThan(0.5);
    }
  });
});

describe("R55 Sprites, Animationen, Kopfporträts", () => {
  test("Streifen, Frame-Zahlen und Clip-Layout für alle 18 Tiere", () => {
    const clipSizes = { idle: 4, walk: 4, eat: 4, sleep: 4, mine: 6, chop: 6, place: 6 };
    for (const a of ANIMALS) {
      const sheetPath = path.join(root, "assets/pixel", a.sheet);
      expect(fs.existsSync(sheetPath)).toBe(true);
      const png = pngSize(sheetPath);
      const clips = [];
      for (const name of ["idle", "walk", "eat", "sleep", "special", "mine", "chop", "place"]) {
        if (a[name]) clips.push(a[name]);
      }
      // Clips liegen lückenlos hintereinander
      let cursor = 0;
      for (const c of clips) {
        expect(c.start).toBe(cursor);
        expect(c.ms).toBeGreaterThan(50);
        cursor += c.count;
      }
      for (const name of Object.keys(clipSizes)) expect(a[name].count).toBe(clipSizes[name]);
      expect(a.idle.ms).toBe(600);
      expect(a.walk.ms).toBe(360);
      expect(a.mine.ms).toBe(165);
      expect(a.chop.ms).toBe(165);
      expect(a.place.ms).toBe(170);
      expect(png.w).toBe(a.frameW * cursor);
      expect(png.h).toBe(a.frameH);
      expect(a.frameW).toBeGreaterThanOrEqual(34);
      expect(a.frameH).toBeGreaterThanOrEqual(30);
    }
    // neue Arten haben einen eigenen Spezial-Clip mit 4 Bildern
    for (const id of NEW_IDS) {
      expect(byId[id].special && byId[id].special.count).toBe(4);
      expect(byId[id].special.ms).toBeGreaterThanOrEqual(290);
    }
  });

  test("jedes der 18 Tiere hat ein eigenes 48×48-Kopfporträt", () => {
    const hashes = new Set();
    const files = new Set();
    for (const a of ANIMALS) {
      expect(a.portrait).toBe("portrait-" + a.id + ".png");
      const p = path.join(root, "assets/pixel", a.portrait);
      expect(fs.existsSync(p)).toBe(true);
      expect(files.has(a.portrait)).toBe(false);
      files.add(a.portrait);
      const sz = pngSize(p);
      expect(sz.sig).toBe("PNG");
      expect(sz.w).toBe(48);
      expect(sz.h).toBe(48);
      const raw = fs.readFileSync(p);
      expect(raw.length).toBeGreaterThan(120);
      const key = raw.toString("base64");
      expect(hashes.has(key)).toBe(false);
      hashes.add(key);
      // jede Art hat genau eine Porträtdatei (keine Waisen im Ordner)
    }
    const dir = path.join(root, "assets/pixel");
    const portraits = fs.readdirSync(dir).filter((f) => /^portrait-.*\.png$/.test(f));
    expect(portraits.length).toBe(ANIMALS.length);
    for (const id of NEW_IDS) expect(portraits).toContain("portrait-" + id + ".png");
    for (const id of OLD_IDS) expect(portraits).toContain("portrait-" + id + ".png");
  });

  test("Runde-55-Bausteine sind im Spiel verdrahtet", () => {
    const js = fs.readFileSync(path.join(root, "pixel-preview.js"), "utf8");
    const html = fs.readFileSync(path.join(root, "pixel-preview.html"), "utf8");
    const css = fs.readFileSync(path.join(root, "pixel-preview.css"), "utf8");
    for (const needle of ["discoveries:", "fishCatches", "playtestOwned", "portraitUrl", "renderPlaytestPanel", "startFishing", "ownedAura()", "P.discoveryUnlocks"]) {
      expect(js).toContain(needle);
    }
    for (const id of NEW_IDS) expect(P.ANIMAL_IDS).toContain(id);
    expect(js).toContain('hasAnimal("owl")');
    expect(js).toContain('hasAnimal("otter")');
    // Playtest-Oberfläche im Debug-Menü, getrennt vom Spielstand
    for (const id of ["playtest-unlock-all", "playtest-reset", "playtest-reset-finds", "playtest-animals"]) expect(html).toContain('id="' + id + '"');
    for (const id of ["meadow-fish-btn", "pet-face", "pet-passive"]) expect(html).toContain('id="' + id + '"');
    expect(js).toContain('PLAYTEST_ANIMALS_KEY = "mooswinkel.playtest.animals.v1"');
    expect(js).not.toMatch(/playtestOwned[\s\S]{0,120}saveProgress/);
    for (const sel of [".toc-grid", ".toc-card", ".book-face", ".pet-face", ".meadow-fish-btn", ".playtest-card", ".disc-toast"]) expect(css).toContain(sel);
  });
});
