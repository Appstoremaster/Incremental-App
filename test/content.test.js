// Inhalts- und Datenprüfung für Runde 38: neue Tiere, Items, Deko, Brutkasten-Konfiguration.

import { test, expect } from "bun:test";
import {
  SPECIES,
  RARITIES,
  ITEMS,
  DECORATIONS,
  DECO_MAX_PLACED,
  INCUBATOR,
  LEGENDARY_EGG,
  RESEARCH_LINES,
  RUN,
  DUPLICATE_TOKENS,
  EGG_ODDS,
  PITY_RARE,
  PITY_EPIC,
  OFFLINE_CAP_MS,
} from "../src/data.js";
import {
  newState,
  normalizeState,
  getSpecies,
  getItem,
  getDecoration,
  researchNext,
  researchUnlocked,
  startResearch,
  buyItem,
  buyDecoration,
  equipItem,
  unequipItem,
  toggleDecoration,
  buyIncubator,
  buyLegendaryEgg,
  availableRunAnimals,
  combatStatsFor,
} from "../src/game.js";

const ABILITY_TYPES = ["stomp", "windstep", "shield", "rally", "burn", "heal"];
const EFFECT_KEYS = ["workPct", "focusPct", "lootPct", "atk", "hp"];

test("Daten: Tiere sind vollständig und eindeutig", () => {
  const ids = SPECIES.map((sp) => sp.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const sp of SPECIES) {
    expect(typeof sp.id).toBe("string");
    expect(sp.id.length).toBeGreaterThan(0);
    expect(typeof sp.name).toBe("string");
    expect(sp.emoji.length).toBeGreaterThan(0);
    expect(RARITIES[sp.rarity]).toBeTruthy();
    expect(Number.isFinite(sp.hp) && sp.hp > 0).toBe(true);
    expect(Number.isFinite(sp.atk) && sp.atk > 0).toBe(true);
    expect(sp.palette.from).toMatch(/^#[0-9a-f]{6}$/i);
    expect(sp.palette.to).toMatch(/^#[0-9a-f]{6}$/i);
    expect(sp.palette.ink).toMatch(/^#[0-9a-f]{6}$/i);
    expect(ABILITY_TYPES).toContain(sp.ability.type);
    expect(sp.ability.tracks.length).toBe(3);
    for (const track of sp.ability.tracks) {
      expect(typeof track.label).toBe("string");
      expect(Number.isFinite(track.base)).toBe(true);
      expect(Number.isFinite(track.per)).toBe(true);
    }
  }
});

test("Daten: Seltenheitsverteilung und neue legendäre Tiere", () => {
  const count = (rarity) => SPECIES.filter((sp) => sp.rarity === rarity).length;
  expect(count("common")).toBeGreaterThanOrEqual(3);
  expect(count("rare")).toBeGreaterThanOrEqual(2);
  expect(count("epic")).toBeGreaterThanOrEqual(1);
  expect(count("legendary")).toBeGreaterThanOrEqual(3);
  expect(SPECIES.length).toBeGreaterThanOrEqual(9);
  expect(RARITIES.legendary.label).toBe("Legendär");
  expect(DUPLICATE_TOKENS.legendary).toBeGreaterThan(DUPLICATE_TOKENS.epic);
  for (const key of ["common", "rare", "epic"]) expect(EGG_ODDS[key]).toBeGreaterThan(0);
  expect(PITY_RARE).toBeGreaterThan(0);
  expect(PITY_EPIC).toBeGreaterThanOrEqual(PITY_RARE);
});

test("Daten: Items und Dekorationen sind vollständig und eindeutig", () => {
  for (const [list, label] of [
    [ITEMS, "Item"],
    [DECORATIONS, "Deko"],
  ]) {
    expect(list.length).toBeGreaterThanOrEqual(6);
    const ids = list.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of list) {
      expect(typeof entry.name).toBe("string");
      expect(entry.name.length).toBeGreaterThan(0);
      expect(entry.icon.length).toBeGreaterThan(0);
      expect(typeof entry.desc).toBe("string");
      expect(Number.isInteger(entry.price) && entry.price > 0).toBe(true);
      const keys = Object.keys(entry.effects || {});
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) {
        expect(EFFECT_KEYS).toContain(key);
        expect(entry.effects[key]).toBeGreaterThan(0);
      }
      expect(getItem(entry.id)?.name || getDecoration(entry.id)?.name).toBeTruthy();
      expect(label.length).toBeGreaterThan(0);
    }
  }
  expect(DECO_MAX_PLACED).toBe(3);
  expect(getItem("gibt-es-nicht")).toBeNull();
  expect(getDecoration("gibt-es-nicht")).toBeNull();
});

test("Daten: Brutkasten- und Run-Konfiguration ist gültig", () => {
  expect(INCUBATOR.price).toBeGreaterThan(0);
  expect(INCUBATOR.hatchMs).toBeGreaterThanOrEqual(1000);
  expect(INCUBATOR.maxQueue).toBeGreaterThanOrEqual(1);
  expect(LEGENDARY_EGG.price).toBeGreaterThan(INCUBATOR.price);
  expect(LEGENDARY_EGG.hatchMs).toBeGreaterThanOrEqual(INCUBATOR.hatchMs);
  expect(OFFLINE_CAP_MS).toBe(12 * 60 * 60 * 1000);
  expect(RUN.stages.length).toBeGreaterThanOrEqual(1);
  for (const stage of RUN.stages) {
    expect(stage.name.length).toBeGreaterThan(0);
    expect(stage.hp).toBeGreaterThan(0);
    expect(stage.atk).toBeGreaterThan(0);
  }
  for (const line of RESEARCH_LINES) {
    expect(line.name.length).toBeGreaterThan(0);
  }
});

test("Startzustand enthält die neuen Bereiche, bestehende Werte bleiben", () => {
  const s = newState();
  expect(s.version).toBe(1);
  expect(s.coins).toBe(80);
  expect(s.animals).toHaveLength(1);
  expect(s.animals[0].speciesId).toBe("moosrind");
  expect(s.items).toEqual({ owned: [], equipped: {} });
  expect(s.decorations).toEqual({ owned: [], placed: [] });
  expect(s.incubator).toEqual({ owned: false, queue: [] });
  expect(getSpecies("polarhirsch")?.rarity).toBe("legendary");
});

test("Fehlerfälle: unbekannte IDs und gesperrte Aktionen ändern nichts", () => {
  const s = newState();
  const snap = structuredClone(s);

  expect(researchNext(s, "gibt-es-nicht").unlocked).toBe(false);
  expect(researchNext(s, "gibt-es-nicht").cost).toBeNull();
  expect(researchUnlocked(s, undefined)).toBe(false);
  expect(startResearch(s, "gibt-es-nicht").ok).toBe(false);

  expect(buyItem(s, "gibt-es-nicht").ok).toBe(false);
  expect(buyDecoration(s, "gibt-es-nicht").ok).toBe(false);
  expect(equipItem(s, "gibt-es-nicht", "zylinder").ok).toBe(false);
  expect(equipItem(s, s.animals[0].id, "zylinder").ok).toBe(false);
  expect(unequipItem(s, s.animals[0].id).ok).toBe(false);
  expect(toggleDecoration(s, "schneemann").ok).toBe(false);
  expect(buyLegendaryEgg(s).ok).toBe(false);

  expect(s).toEqual(snap);
  expect(availableRunAnimals(s)).toHaveLength(1);
  expect(availableRunAnimals(s)[0].canRun).toBe(true);
  expect(availableRunAnimals(s)[0].reason).toBe("");
  expect(combatStatsFor(s, "gibt-es-nicht")).toBeNull();
});

test("buyIncubator: zu wenig Münzen, Erfolg, Doppelkauf", () => {
  const s = newState();
  s.coins = INCUBATOR.price - 1;
  const poor = buyIncubator(s);
  expect(poor.ok).toBe(false);
  expect(s.incubator.owned).toBe(false);
  expect(s.coins).toBe(INCUBATOR.price - 1);

  s.coins = INCUBATOR.price + 25;
  const ok = buyIncubator(s);
  expect(ok.ok).toBe(true);
  expect(s.incubator).toEqual({ owned: true, queue: [] });
  expect(s.coins).toBe(25);
  expect(buyIncubator(s).ok).toBe(false);
  expect(s.coins).toBe(25);
});

test("normalizeState fängt kaputte neue Felder ab", () => {
  const base = newState();
  const animalId = base.animals[0].id;
  const saved = {
    version: 1,
    coins: -10,
    tokens: -5,
    animals: base.animals,
    items: {
      owned: ["zylinder", "zylinder", "gibt-es-nicht", "zauberstab"],
      equipped: { [animalId]: "zylinder", geist: "zauberstab" },
    },
    decorations: {
      owned: ["schneemann", "schneemann", "gibt-es-nicht", "sonnenblume"],
      placed: ["schneemann", "gibt-es-nicht", "sonnenblume"],
    },
    incubator: {
      owned: true,
      queue: [
        { id: "e1", kind: "normal", speciesId: "moosrind", remainingMs: 2000, totalMs: 30000 },
        { id: "e2", kind: "normal", speciesId: "gibt-es-nicht", remainingMs: 2000, totalMs: 30000 },
        { id: "e3", kind: "legendary", speciesId: "moosrind", remainingMs: 2000, totalMs: 60000 },
        { id: "e4", kind: "normal", speciesId: "flaumfuchs", remainingMs: -5, totalMs: 30000 },
      ],
    },
  };
  const s = normalizeState(saved);
  expect(s.version).toBe(1);
  expect(s.coins).toBe(80);
  expect(s.tokens).toBe(0);
  expect(s.items.owned).toEqual(["zylinder", "zauberstab"]);
  expect(s.items.equipped).toEqual({ [animalId]: "zylinder" });
  expect(s.decorations.owned).toEqual(["schneemann", "sonnenblume"]);
  expect(s.decorations.placed).toEqual(["schneemann", "sonnenblume"]);
  expect(s.incubator.owned).toBe(true);
  expect(s.incubator.queue).toHaveLength(1);
  expect(s.incubator.queue[0].speciesId).toBe("moosrind");
  expect(s.incubator.queue[0].remainingMs).toBe(2000);

  // Ohne Brutkasten wird eine alte Warteschlange verworfen.
  const without = normalizeState({ ...structuredClone(saved), incubator: { owned: false, queue: saved.incubator.queue } });
  expect(without.incubator).toEqual({ owned: false, queue: [] });

  // Auch kaputte Eingaben liefern einen gültigen Startzustand.
  const fallback = normalizeState(null);
  expect(fallback.version).toBe(1);
  expect(fallback.animals[0].speciesId).toBe("moosrind");
});
