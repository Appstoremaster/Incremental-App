// Langzeittests für Runde 38: Forschung, Eier, Brutkasten, Items, Deko, Runs und Speicher-Normalisierung.

import { test, expect } from "bun:test";
import {
  newState,
  normalizeState,
  settle,
  startResearch,
  pauseResearch,
  toggleAuto,
  researchLevel,
  researchNext,
  startMiniRun,
  finishMiniRun,
  availableRunAnimals,
  combatStatsFor,
  buyEgg,
  eggPrice,
  buyIncubator,
  buyLegendaryEgg,
  buyItem,
  equipItem,
  unequipItem,
  itemBonuses,
  equippedItemId,
  buyDecoration,
  toggleDecoration,
  decoBonus,
  getSpecies,
  focusMax,
  loadState,
  saveState,
  clearSave,
  distinctSpeciesCount,
} from "../src/game.js";
import {
  OFFLINE_CAP_MS,
  FOCUS_REGEN_MS,
  RESEARCH_COSTS,
  RESEARCH_TIMES_MS,
  RESEARCH_MAX_LEVEL,
  RESEARCH_LINES,
  EGG_ODDS,
  PITY_RARE,
  PITY_EPIC,
  DUPLICATE_TOKENS,
  INCUBATOR,
  LEGENDARY_EGG,
  ITEMS,
  DECORATIONS,
  DECO_MAX_PLACED,
  RUN,
  SPECIES,
} from "../src/data.js";

const realRandom = Math.random;

function stubSequence(values) {
  let i = 0;
  Math.random = () => {
    if (i >= values.length) throw new Error("Math.random wurde unerwartet aufgerufen");
    return values[i++];
  };
}

function stubCycle(values) {
  let i = 0;
  Math.random = () => values[i++ % values.length];
}

function stubAlways(value) {
  Math.random = () => value;
}

function emptyStable(now = 1_700_000_000_000) {
  const s = newState();
  s.animals = [];
  s.research.slots = [
    { lineId: null, remainingMs: 0, totalMs: 0, auto: false, paid: 0 },
    { lineId: null, remainingMs: 0, totalMs: 0, auto: false, paid: 0 },
  ];
  s.coins = 0;
  s.lastUpdate = now;
  return s;
}

function stableAnimal(id, speciesId, mode, focus = 3) {
  return { id, speciesId, name: id, mode, focus };
}

/* ============================================================
   Forschung über lange Zeit
   ============================================================ */

test("Langzeit Forschung: Auto-Kette schließt alle 6 Stufen über mehrere 12-h-Fenster ab", () => {
  const T = 1_700_000_000_000;
  const s = emptyStable(T);
  s.coins = 1_000_000;
  expect(startResearch(s, "futterkunde").ok).toBe(true);
  toggleAuto(s, 0);
  expect(s.research.slots[0].auto).toBe(true);

  const done = [];
  const started = [];
  let spent = 0;
  for (let i = 0; i < 4; i++) {
    const report = settle(s, T + (i + 1) * OFFLINE_CAP_MS);
    done.push(...report.researchDone.map((d) => d.level));
    started.push(...report.researchStarted.map((d) => d.level));
    spent += report.coinsSpent;
    expect(s.coins).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(s.coins)).toBe(true);
  }

  expect(done).toEqual([1, 2, 3, 4, 5, 6]);
  expect(started).toEqual([2, 3, 4, 5, 6]);
  expect(s.research.levels.futterkunde).toBe(RESEARCH_MAX_LEVEL);
  expect(s.research.slots[0].lineId).toBeNull();
  expect(spent).toBe(RESEARCH_COSTS.slice(1).reduce((a, b) => a + b, 0));
  expect(s.coins).toBeCloseTo(1_000_000 - RESEARCH_COSTS[0] - spent, 6);

  // Danach ruht die Forschung dauerhaft.
  const idle = settle(s, T + 10 * OFFLINE_CAP_MS);
  expect(idle.researchDone).toEqual([]);
  expect(s.research.slots[0].lineId).toBeNull();
});

test("Langzeit Forschung: Auto stoppt bei zu wenig Münzen sauber und lässt sich fortsetzen", () => {
  const T = 1_700_000_000_000;
  const s = emptyStable(T);
  s.coins = RESEARCH_COSTS[0] + RESEARCH_COSTS[1] + RESEARCH_COSTS[2] + 100;
  expect(startResearch(s, "futterkunde").ok).toBe(true);
  toggleAuto(s, 0);

  const report = settle(s, T + OFFLINE_CAP_MS);
  expect(report.researchDone.map((d) => d.level)).toEqual([1, 2, 3]);
  expect(report.researchStopped).toEqual([{ lineId: "futterkunde", reason: "coins" }]);
  expect(report.coinsSpent).toBe(RESEARCH_COSTS[1] + RESEARCH_COSTS[2]);
  expect(s.coins).toBe(100);
  expect(s.research.levels.futterkunde).toBe(3);
  expect(s.research.slots[0].lineId).toBeNull();

  s.coins = 5000;
  const resumed = startResearch(s, "futterkunde");
  expect(resumed.ok).toBe(true);
  expect(s.coins).toBe(5000 - RESEARCH_COSTS[3]);
  expect(s.research.slots[0].remainingMs).toBe(RESEARCH_TIMES_MS[3]);
  expect(s.research.slots[0].auto).toBe(false);
});

test("Langzeit Forschung: studiertempo verkürzt Auto-Stufen, ohne Restzeit zu verlieren", () => {
  const T = 1_700_000_000_000;
  const s = emptyStable(T);
  s.coins = 1_000_000;
  s.research.levels.studiertempo = 3; // −9 %
  const firstDur = Math.round(RESEARCH_TIMES_MS[0] * 0.91);
  const secondDur = Math.round(RESEARCH_TIMES_MS[1] * 0.91);
  const thirdDur = Math.round(RESEARCH_TIMES_MS[2] * 0.91);

  expect(startResearch(s, "futterkunde").ok).toBe(true);
  expect(s.research.slots[0].remainingMs).toBe(firstDur);
  toggleAuto(s, 0);

  let report = settle(s, T + firstDur);
  expect(report.researchDone).toEqual([{ lineId: "futterkunde", level: 1 }]);
  expect(report.researchStarted.map((r) => r.level)).toEqual([2]);
  expect(s.research.slots[0].remainingMs).toBe(secondDur);

  // Ein kleiner Rest unter der vollen Dauer zieht die frische Auto-Stufe nicht anteilig ab.
  report = settle(s, T + firstDur + secondDur + 500);
  expect(report.researchDone).toEqual([{ lineId: "futterkunde", level: 2 }]);
  expect(report.researchStarted.map((r) => r.level)).toEqual([3]);
  expect(s.research.slots[0].remainingMs).toBe(thirdDur);

  report = settle(s, T + firstDur + secondDur + 500 + thirdDur);
  expect(report.researchDone).toEqual([{ lineId: "futterkunde", level: 3 }]);
  expect(s.research.slots[0].remainingMs).toBe(Math.round(RESEARCH_TIMES_MS[3] * 0.91));
});

test("Langzeit Forschung: Pausieren und Fortsetzen über lange Offline-Pausen erhält den Fortschritt", () => {
  const T = 1_700_000_000_000;
  const s = emptyStable(T);
  s.coins = 80;
  expect(startResearch(s, "futterkunde").ok).toBe(true);
  expect(s.coins).toBe(30);
  s.research.slots[0].remainingMs = 300_000;

  settle(s, T + 2 * 60 * 1000);
  expect(s.research.slots[0].remainingMs).toBe(180_000);

  pauseResearch(s, 0);
  expect(s.coins).toBe(80);
  expect(s.research.slots[0].lineId).toBeNull();

  const idle = settle(s, T + 13 * 60 * 60 * 1000);
  expect(idle.researchDone).toEqual([]);
  expect(s.research.levels.futterkunde).toBe(0);

  const resumed = startResearch(s, "futterkunde");
  expect(resumed.ok).toBe(true);
  expect(resumed.resumed).toBe(true);
  expect(s.research.slots[0].remainingMs).toBe(180_000);

  const done = settle(s, T + 13 * 60 * 60 * 1000 + 180_000);
  expect(done.researchDone).toEqual([{ lineId: "futterkunde", level: 1 }]);
  expect(s.research.slots[0].lineId).toBeNull();
});

test("Langzeit Forschung: beide Plätze forschen unabhängig über 12-h-Fenster", () => {
  const T = 1_700_000_000_000;
  const s = emptyStable(T);
  s.animals = [
    stableAnimal("a", "moosrind", "rest"),
    stableAnimal("b", "flaumfuchs", "rest"),
    stableAnimal("c", "kieselkrabbe", "rest"),
  ];
  s.coins = 1_000_000;
  expect(startResearch(s, "futterkunde").slotIndex).toBe(0);
  expect(startResearch(s, "tierpflege").slotIndex).toBe(1);
  toggleAuto(s, 0);
  toggleAuto(s, 1);

  const report = settle(s, T + OFFLINE_CAP_MS);
  expect(report.researchDone.map((r) => `${r.lineId}:${r.level}`)).toEqual([
    "futterkunde:1",
    "futterkunde:2",
    "futterkunde:3",
    "futterkunde:4",
    "tierpflege:1",
    "tierpflege:2",
    "tierpflege:3",
    "tierpflege:4",
  ]);
  expect(s.research.levels.futterkunde).toBe(4);
  expect(s.research.levels.tierpflege).toBe(4);
  expect(s.research.slots[0].lineId).toBe("futterkunde");
  expect(s.research.slots[1].lineId).toBe("tierpflege");
  expect(s.research.slots[0].remainingMs).toBe(RESEARCH_TIMES_MS[4]);
  expect(s.research.slots[1].remainingMs).toBe(RESEARCH_TIMES_MS[4]);
  expect(s.coins).toBeGreaterThanOrEqual(0);
});

/* ============================================================
   Eier und Pity über hunderte Käufe
   ============================================================ */

test("Langzeit Eier: Pity greift über 500 Käufe bei durchgehend schlechten Würfen", () => {
  let seed = 0x12345678;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    // Immer im schlechten Bereich (kein natürliches Epic, kein natürliches Rare).
    return 0.95 + (seed / 4294967296) * 0.05;
  };
  try {
    const s = newState();
    let lastRarePlus = 0;
    let lastEpic = 0;
    let commonStreak = 0;
    let expectedTokens = 0;
    let prevPrice = 0;
    const rarities = { common: 0, rare: 0, epic: 0 };

    for (let i = 1; i <= 500; i++) {
      const price = eggPrice(s);
      expect(Number.isFinite(price)).toBe(true);
      expect(price).toBeGreaterThanOrEqual(prevPrice);
      prevPrice = price;
      // Jeden Kauf frisch finanzieren (2 × Preis), damit die Abrechnung auch bei großen Zahlen exakt prüfbar bleibt.
      s.coins = price * 2;
      const beforeAnimals = s.animals.length;
      const beforeTokens = s.tokens;
      const beforeSpecies = distinctSpeciesCount(s);
      const beforeCoins = s.coins;

      const result = buyEgg(s);
      expect(result.ok).toBe(true);
      expect(result.rarity === "common" || result.rarity === "rare" || result.rarity === "epic").toBe(true);
      rarities[result.rarity] += 1;
      expect(beforeCoins - s.coins).toBe(price);
      expect(s.coins).toBe(price);
      expect(s.eggsBought).toBe(i);

      if (result.rarity === "common") {
        commonStreak += 1;
        expect(commonStreak).toBeLessThan(PITY_RARE);
      } else {
        commonStreak = 0;
      }
      if (result.rarity === "epic") {
        expect(i - lastEpic).toBeLessThanOrEqual(PITY_EPIC);
        expect(i - lastRarePlus).toBeLessThanOrEqual(PITY_RARE);
        lastEpic = i;
        lastRarePlus = i;
      } else if (result.rarity === "rare") {
        expect(i - lastRarePlus).toBeLessThanOrEqual(PITY_RARE);
        lastRarePlus = i;
      }

      expect(s.sinceRare).toBeLessThan(PITY_RARE);
      expect(s.sinceEpic).toBeLessThan(PITY_EPIC);
      expect(result.species).toBeTruthy();
      expect(getSpecies(result.species.id)).toBeTruthy();
      const matching = SPECIES.filter((sp) => sp.rarity === result.rarity);
      expect(matching).toContainEqual(result.species);

      if (result.isNew) {
        expect(result.tokensGained).toBe(0);
        expect(s.animals.length).toBe(beforeAnimals + 1);
        expect(s.tokens).toBe(beforeTokens);
        expect(s.animals[s.animals.length - 1].focus).toBe(focusMax(s));
        expect(distinctSpeciesCount(s)).toBe(beforeSpecies + 1);
      } else {
        const expected = DUPLICATE_TOKENS[result.rarity];
        expect(result.tokensGained).toBe(expected);
        expect(s.animals.length).toBe(beforeAnimals);
        expect(s.tokens).toBe(beforeTokens + expected);
        expectedTokens += expected;
      }
      expect(result.animal === null).toBe(!result.isNew);
    }

    expect(rarities.epic).toBeGreaterThanOrEqual(Math.floor(500 / PITY_EPIC));
    expect(rarities.rare).toBeGreaterThan(0);
    expect(rarities.common).toBeGreaterThan(0);
    expect(s.tokens).toBe(expectedTokens);
    expect(s.tokens).toBeGreaterThan(0);
    expect(Number.isFinite(s.coins) && s.coins > 0).toBe(true);
    expect(s.animals.length).toBeLessThanOrEqual(SPECIES.length);
    // Der Pity-Zähler steht nach 500 Käufen wieder sauber im erlaubten Bereich.
    expect(s.sinceRare).toBeLessThan(PITY_RARE);
    expect(s.sinceEpic).toBeLessThan(PITY_EPIC);
  } finally {
    Math.random = realRandom;
  }
});

test("Eier: zu wenig Münzen ändert auch bei hohem Preis nichts", () => {
  const s = newState();
  s.eggsBought = 12;
  s.coins = eggPrice(s) - 1;
  const snap = structuredClone(s);
  stubAlways(0.5);
  try {
    const result = buyEgg(s);
    expect(result.ok).toBe(false);
    expect(s).toEqual(snap);
  } finally {
    Math.random = realRandom;
  }
});

/* ============================================================
   Brutkasten
   ============================================================ */

test("Brutkasten: kaufen, Ei einlegen, Fortschritt, Schlupf als neues Tier", () => {
  Math.random = realRandom;
  const s = newState();
  s.coins = 1000;
  expect(buyIncubator(s).ok).toBe(true);
  expect(s.coins).toBe(1000 - INCUBATOR.price);
  expect(s.incubator.owned).toBe(true);

  const price0 = eggPrice(s);
  // 0.5 = häufig, 0.9 = Kieselkrabbe (Index 2), 0.11 = uid Ei, 0.22 = uid Tier beim Schlupf.
  stubSequence([0.5, 0.9, 0.11, 0.22]);
  try {
    const bought = buyEgg(s);
    expect(bought.ok).toBe(true);
    expect(bought.queued).toBe(true);
    expect(bought.animal).toBeNull();
    expect(bought.isNew).toBe(false);
    expect(bought.tokensGained).toBe(0);
    expect(s.animals).toHaveLength(1);
    expect(s.tokens).toBe(0);
    expect(s.coins).toBe(1000 - INCUBATOR.price - price0);
    expect(s.eggsBought).toBe(1);
    expect(s.incubator.queue).toHaveLength(1);
    expect(s.incubator.queue[0]).toMatchObject({
      kind: "normal",
      rarity: "common",
      speciesId: "kieselkrabbe",
      totalMs: INCUBATOR.hatchMs,
      remainingMs: INCUBATOR.hatchMs,
    });

    const T = 2_000_000;
    s.lastUpdate = T;
    const early = settle(s, T + 10_000);
    expect(early.incubatorHatched).toEqual([]);
    expect(s.incubator.queue[0].remainingMs).toBe(INCUBATOR.hatchMs - 10_000);

    const done = settle(s, T + INCUBATOR.hatchMs);
    expect(done.incubatorHatched).toHaveLength(1);
    const hatched = done.incubatorHatched[0];
    expect(hatched).toMatchObject({
      name: "Kieselkrabbe",
      speciesId: "kieselkrabbe",
      rarity: "common",
      isNew: true,
      tokensGained: 0,
      slotUnlockedNow: false,
    });
    expect(hatched.animal).toBeTruthy();
    expect(s.animals).toHaveLength(2);
    expect(s.animals[1].speciesId).toBe("kieselkrabbe");
    expect(s.animals[1].focus).toBe(focusMax(s));
    expect(s.incubator.queue).toEqual([]);
    expect(done.hadActivity).toBe(true);
  } finally {
    Math.random = realRandom;
  }
});

test("Brutkasten: legendäre Eier schlüpfen zu den neuen legendären Tieren", () => {
  const s = newState();
  s.coins = 10_000;
  expect(buyIncubator(s).ok).toBe(true);
  const coinsBefore = s.coins;
  // Drei Käufe: jeweils Artenwahl + uid; danach drei Schlüpfe mit uid.
  stubSequence([0.0, 0.1, 0.5, 0.2, 0.95, 0.3, 0.11, 0.22, 0.33]);
  try {
    const eggs = [buyLegendaryEgg(s), buyLegendaryEgg(s), buyLegendaryEgg(s)];
    for (const egg of eggs) {
      expect(egg.ok).toBe(true);
      expect(egg.queued).toBe(true);
      expect(egg.rarity).toBe("legendary");
      expect(s.incubator.queue.some((q) => q.speciesId === egg.species.id)).toBe(true);
    }
    expect(eggs.map((e) => e.species.id)).toEqual(["polarhirsch", "frostdrache", "mondhase"]);
    expect(s.coins).toBe(coinsBefore - 3 * LEGENDARY_EGG.price);
    expect(s.incubator.queue).toHaveLength(3);
    expect(s.animals).toHaveLength(1);

    s.lastUpdate = 5_000_000;
    const report = settle(s, 5_000_000 + 10 * 60 * 1000);
    expect(report.incubatorHatched).toHaveLength(3);
    expect(report.incubatorHatched.map((h) => h.speciesId)).toEqual(["polarhirsch", "frostdrache", "mondhase"]);
    expect(report.incubatorHatched.every((h) => h.isNew && h.rarity === "legendary")).toBe(true);
    expect(report.incubatorHatched.map((h) => h.slotUnlockedNow)).toEqual([false, true, false]);
    expect(s.animals).toHaveLength(4);
    expect(distinctSpeciesCount(s)).toBe(4);
    expect(s.tokens).toBe(0);
    expect(s.incubator.queue).toEqual([]);
  } finally {
    Math.random = realRandom;
  }
});

test("Brutkasten: volle Warteschlange lehnt Käufe ohne Kosten ab", () => {
  const s = newState();
  s.coins = 1e12;
  expect(buyIncubator(s).ok).toBe(true);
  const cycle = [0.5, 0.2, 0.4, 0.6, 0.9, 0.3, 0.8, 0.1, 0.7];
  stubCycle(cycle);
  try {
    for (let i = 0; i < INCUBATOR.maxQueue; i++) {
      const r = buyEgg(s);
      expect(r.ok).toBe(true);
      expect(r.queued).toBe(true);
    }
    expect(s.incubator.queue).toHaveLength(INCUBATOR.maxQueue);
    const snap = structuredClone(s);
    const full = buyEgg(s);
    expect(full.ok).toBe(false);
    expect(s).toEqual(snap);
    const fullLegendary = buyLegendaryEgg(s);
    expect(fullLegendary.ok).toBe(false);
    expect(s).toEqual(snap);

    // Speichern/Laden mitten in der Warteschlange erhält Reihenfolge und Restzeiten.
    const copy = normalizeState(JSON.parse(JSON.stringify(s)));
    expect(copy.incubator.queue).toEqual(s.incubator.queue);
    copy.lastUpdate = 7_000_000;
    settle(copy, 7_000_000 + 5_000);
    expect(copy.incubator.queue[0].remainingMs).toBe(INCUBATOR.hatchMs - 5_000);

    // Alle 6 Eier schlüpfen; Doppelte geben Marken, Neue kommen als Tiere dazu.
    s.lastUpdate = 7_000_000;
    const report = settle(s, 7_000_000 + 6 * INCUBATOR.hatchMs + 1);
    expect(report.incubatorHatched).toHaveLength(INCUBATOR.maxQueue);
    const newCount = report.incubatorHatched.filter((h) => h.isNew).length;
    expect(s.animals).toHaveLength(1 + newCount);
    const expectedTokens = report.incubatorHatched
      .filter((h) => !h.isNew)
      .reduce((sum, h) => sum + DUPLICATE_TOKENS[h.rarity], 0);
    expect(s.tokens).toBe(expectedTokens);
    expect(s.incubator.queue).toEqual([]);
  } finally {
    Math.random = realRandom;
  }
});

test("Langzeit Brutkasten: 120 Eier über 20 Runden mit Speichern/Laden und 12-h-Fenster", () => {
  const s = newState();
  s.coins = 1e18;
  expect(buyIncubator(s).ok).toBe(true);
  expect(s.coins).toBeLessThan(1e18);
  let now = 1_700_000_000_000;
  s.lastUpdate = now;
  let state = s;
  let totalHatched = 0;
  let legendariesHatched = 0;
  stubCycle([0.5, 0.1, 0.4, 0.6, 0.9, 0.3, 0.8, 0.2, 0.7]);
  try {
    for (let round = 0; round < 20; round++) {
      for (let k = 0; k < INCUBATOR.maxQueue; k++) {
        const result = k % 3 === 0 ? buyLegendaryEgg(state) : buyEgg(state);
        expect(result.ok).toBe(true);
      }
      expect(state.incubator.queue).toHaveLength(INCUBATOR.maxQueue);

      state = normalizeState(JSON.parse(JSON.stringify(state)));
      expect(state.incubator.owned).toBe(true);
      expect(state.incubator.queue).toHaveLength(INCUBATOR.maxQueue);

      now += OFFLINE_CAP_MS;
      const report = settle(state, now);
      expect(report.capped).toBe(false);
      expect(report.creditedMs).toBe(OFFLINE_CAP_MS);
      expect(report.incubatorHatched).toHaveLength(INCUBATOR.maxQueue);
      totalHatched += report.incubatorHatched.length;
      legendariesHatched += report.incubatorHatched.filter((h) => h.rarity === "legendary").length;
      expect(state.incubator.queue).toEqual([]);
      for (const h of report.incubatorHatched) {
        expect(getSpecies(h.speciesId)).toBeTruthy();
        if (h.isNew) expect(h.tokensGained).toBe(0);
        else expect(h.tokensGained).toBe(DUPLICATE_TOKENS[h.rarity]);
      }
      expect(state.tokens).toBeGreaterThanOrEqual(0);
      expect(state.coins).toBeGreaterThan(0);
    }
    expect(totalHatched).toBe(120);
    expect(legendariesHatched).toBe(40);
    expect(state.animals.length).toBeGreaterThan(1);
    expect(state.animals.length).toBeLessThanOrEqual(SPECIES.length);

    // 24 h Abwesenheit werden auf 12 h begrenzt – auch für den Brutkasten.
    for (let k = 0; k < 2; k++) expect(buyEgg(state).ok).toBe(true);
    state.lastUpdate = now;
    const capped = settle(state, now + 24 * 60 * 60 * 1000);
    expect(capped.capped).toBe(true);
    expect(capped.creditedMs).toBe(OFFLINE_CAP_MS);
    expect(capped.incubatorHatched).toHaveLength(2);
  } finally {
    Math.random = realRandom;
  }
});

/* ============================================================
   Items, Deko und ihre Boni
   ============================================================ */

test("Items: kaufen, anlegen, umhängen und ablegen mit Prüfungen", () => {
  const s = newState();
  const momo = s.animals[0];
  const second = { id: "tier-2", speciesId: "flaumfuchs", name: "Fips", mode: "rest", focus: 3 };
  s.animals.push(second);
  s.coins = 2000;

  expect(equipItem(s, momo.id, "zylinder").ok).toBe(false);
  expect(buyItem(s, "gibt-es-nicht").ok).toBe(false);
  expect(buyItem(s, "zylinder").ok).toBe(true);
  expect(s.coins).toBe(2000 - ITEMS.find((it) => it.id === "zylinder").price);
  expect(buyItem(s, "zylinder").ok).toBe(false);

  expect(equipItem(s, "gibt-es-nicht", "zylinder").ok).toBe(false);
  expect(equipItem(s, second.id, "zauberstab").ok).toBe(false);
  expect(itemBonuses(s, momo.id)).toEqual({ workPct: 0, focusPct: 0, lootPct: 0, atk: 0, hp: 0 });

  expect(equipItem(s, second.id, "zylinder").ok).toBe(true);
  expect(itemBonuses(s, second.id).workPct).toBe(14);
  expect(equippedItemId(s, second.id)).toBe("zylinder");

  // Umhängen auf ein anderes Tier entfernt es beim alten Tier.
  expect(equipItem(s, momo.id, "zylinder").ok).toBe(true);
  expect(equippedItemId(s, momo.id)).toBe("zylinder");
  expect(equippedItemId(s, second.id)).toBeNull();
  expect(itemBonuses(s, second.id).workPct).toBe(0);

  // Zweites Item ersetzt das erste auf demselben Tier; das erste bleibt im Besitz.
  expect(buyItem(s, "schal").ok).toBe(true);
  expect(equipItem(s, momo.id, "schal").ok).toBe(true);
  expect(equippedItemId(s, momo.id)).toBe("schal");
  expect(itemBonuses(s, momo.id).focusPct).toBe(15);
  expect(itemBonuses(s, momo.id).workPct).toBe(0);
  expect(s.items.owned).toEqual(["zylinder", "schal"]);
  const equippedValues = Object.values(s.items.equipped);
  expect(new Set(equippedValues).size).toBe(equippedValues.length);

  expect(unequipItem(s, momo.id).ok).toBe(true);
  expect(equippedItemId(s, momo.id)).toBeNull();
  expect(unequipItem(s, momo.id).ok).toBe(false);
});

test("Deko: kaufen, aufstellen, Höchstzahl und Boni", () => {
  const s = newState();
  s.coins = 100000;
  expect(toggleDecoration(s, "schneemann").ok).toBe(false);
  expect(buyDecoration(s, "gibt-es-nicht").ok).toBe(false);

  for (const deco of DECORATIONS) {
    expect(buyDecoration(s, deco.id).ok).toBe(true);
    expect(buyDecoration(s, deco.id).ok).toBe(false);
  }
  expect(s.decorations.owned).toHaveLength(DECORATIONS.length);
  expect(decoBonus(s, "workPct")).toBe(0);

  const firstThree = DECORATIONS.slice(0, DECO_MAX_PLACED);
  for (const deco of firstThree) {
    const res = toggleDecoration(s, deco.id);
    expect(res.ok).toBe(true);
    expect(res.placed).toBe(true);
  }
  expect(s.decorations.placed).toEqual(firstThree.map((d) => d.id));

  const fourth = DECORATIONS[DECO_MAX_PLACED];
  const full = toggleDecoration(s, fourth.id);
  expect(full.ok).toBe(false);
  expect(s.decorations.placed).toHaveLength(DECO_MAX_PLACED);

  const removed = toggleDecoration(s, firstThree[0].id);
  expect(removed.ok).toBe(true);
  expect(removed.placed).toBe(false);
  expect(toggleDecoration(s, fourth.id).ok).toBe(true);
  expect(s.decorations.placed).toHaveLength(DECO_MAX_PLACED);
  expect(s.decorations.placed).toContain(fourth.id);
  for (const id of s.decorations.placed) expect(s.decorations.owned).toContain(id);
  expect(decoBonus(s, "workPct")).toBeGreaterThan(0);

  const copy = normalizeState(JSON.parse(JSON.stringify(s)));
  expect(copy.decorations).toEqual(s.decorations);
});

test("Items und Deko wirken in settle: Münzen, Fokus und Rundkurs", () => {
  const T = 1_700_000_000_000;
  const base = newState();
  base.animals = [stableAnimal("a", "moosrind", "work", 0)];
  base.coins = 0;
  base.lastUpdate = T;
  const baseReport = settle(base, T + 60 * 60 * 1000);
  expect(baseReport.coinsEarned).toBeCloseTo(300, 6);
  expect(base.animals[0].focus).toBeCloseTo(0.25, 6);

  const s = newState();
  s.animals = [stableAnimal("a", "moosrind", "work", 0), stableAnimal("b", "flaumfuchs", "rest", 0)];
  s.coins = 10000;
  expect(buyItem(s, "zylinder").ok).toBe(true); // Arbeit +14 %
  expect(buyItem(s, "schal").ok).toBe(true); // Fokus +15 %
  expect(buyDecoration(s, "sonnenblume").ok).toBe(true); // Arbeit +4 %
  expect(buyDecoration(s, "gartenlaterne").ok).toBe(true); // Arbeit +6 %
  expect(buyDecoration(s, "schneemann").ok).toBe(true); // Fokus +5 %
  expect(equipItem(s, "a", "zylinder").ok).toBe(true);
  expect(equipItem(s, "b", "schal").ok).toBe(true);
  for (const id of ["sonnenblume", "gartenlaterne", "schneemann"]) {
    expect(toggleDecoration(s, id).placed).toBe(true);
  }
  expect(decoBonus(s, "workPct")).toBe(10);
  expect(decoBonus(s, "focusPct")).toBe(5);
  expect(decoBonus(s, "lootPct")).toBe(0);

  s.coins = 0;
  s.lastUpdate = T;
  const report = settle(s, T + 60 * 60 * 1000);
  // a arbeitet: 300 * (1 + (14 + 10) / 100) = 372
  expect(report.coinsEarned).toBeCloseTo(372, 6);
  expect(s.coins).toBeCloseTo(372, 6);
  // a: 0.25 * 1.05 = 0.2625; b: 0.25 * (1 + (15 + 5) / 100) = 0.30
  expect(s.animals[0].focus).toBeCloseTo(0.2625, 6);
  expect(s.animals[1].focus).toBeCloseTo(0.3, 6);
  expect(report.totalFocusGained).toBeCloseTo(0.5625, 6);
});

test("Lange Run-Serie: Zugang, Fokus-Regeneration und Ausrüstung bleiben stabil", () => {
  const s = newState();
  const momo = s.animals[0];
  s.coins = 10000;
  expect(buyItem(s, "zauberstab").ok).toBe(true);
  expect(equipItem(s, momo.id, "zauberstab").ok).toBe(true);
  expect(buyDecoration(s, "vogelhaus").ok).toBe(true);
  expect(buyDecoration(s, "kraeuterbeet").ok).toBe(true);
  expect(toggleDecoration(s, "vogelhaus").placed).toBe(true);
  expect(toggleDecoration(s, "kraeuterbeet").placed).toBe(true);

  const sp = getSpecies("moosrind");
  expect(combatStatsFor(s, momo.id)).toEqual({ hp: sp.hp, atk: sp.atk + 2 });
  s.coins = 0;
  s.tokens = 0;
  s.miniRunsWon = 0;

  // Sieg mit Windschritt-Bonus 10 % und Ausrüstung/Deko 25 % Beute.
  const win = finishMiniRun(s, momo.id, true, 10);
  const expectedWin = Math.round(RUN.winCoins * 1.1 * 1.25);
  expect(win.coins).toBe(expectedWin);
  expect(win.tokens).toBe(RUN.winTokens);
  expect(win.firstWin).toBe(true);
  expect(s.coins).toBe(expectedWin);
  expect(s.tokens).toBe(RUN.winTokens);
  expect(s.miniRunsWon).toBe(1);

  const loss = finishMiniRun(s, momo.id, false, 0);
  expect(loss.coins).toBe(Math.round(RUN.lossCoins * 1.25));
  expect(loss.tokens).toBe(RUN.lossTokens);
  expect(s.miniRunsWon).toBe(1);

  // Ohne Fokus ist der Zugang gesperrt, mit Regeneration wieder offen.
  momo.focus = 0;
  expect(availableRunAnimals(s)[0].canRun).toBe(false);
  expect(availableRunAnimals(s)[0].reason).toContain("Fokus");
  expect(startMiniRun(s, momo.id).ok).toBe(false);
  s.lastUpdate = 1_000_000;
  settle(s, 1_000_000 + FOCUS_REGEN_MS);
  expect(momo.focus).toBeCloseTo(1, 6);
  expect(availableRunAnimals(s)[0].canRun).toBe(true);

  // 40 Läufe über mehrere Tage: Gewinne/Verluste wechseln, Fokus läuft nie negativ.
  s.lastUpdate = 2_000_000;
  let now = 2_000_000;
  for (let i = 0; i < 40; i++) {
    let entry = availableRunAnimals(s).find((e) => e.canRun);
    if (!entry) {
      now += FOCUS_REGEN_MS;
      const report = settle(s, now);
      expect(report.coinsEarned).toBeGreaterThan(0);
      entry = availableRunAnimals(s).find((e) => e.canRun);
    }
    expect(entry).toBeTruthy();
    const beforeWins = s.miniRunsWon;
    const beforeCoins = s.coins;
    const beforeTokens = s.tokens;
    const started = startMiniRun(s, entry.animal.id);
    expect(started.ok).toBe(true);
    expect(entry.animal.focus).toBeGreaterThanOrEqual(0);
    expect(entry.animal.focus).toBeLessThanOrEqual(focusMax(s) + 1e-6);
    const won = i % 2 === 0;
    const outcome = finishMiniRun(s, entry.animal.id, won, 0);
    expect(outcome.coins).toBe(Math.round((won ? RUN.winCoins : RUN.lossCoins) * 1.25));
    expect(outcome.tokens).toBe(won ? RUN.winTokens : RUN.lossTokens);
    expect(s.miniRunsWon).toBe(beforeWins + (won ? 1 : 0));
    expect(s.coins).toBeGreaterThan(beforeCoins);
    expect(s.tokens).toBe(beforeTokens + outcome.tokens);
    now += 60_000;
    settle(s, now);
  }
  expect(s.miniRunsWon).toBe(1 + 20);
  expect(s.tokens).toBeGreaterThanOrEqual(RUN.winTokens + RUN.lossTokens);
});

test("Fokus-Boni beschleunigen die Run-Bereitschaft über die Zeit", () => {
  const s = newState();
  const momo = s.animals[0];
  s.coins = 10000;
  expect(buyItem(s, "schal").ok).toBe(true);
  expect(equipItem(s, momo.id, "schal").ok).toBe(true);
  expect(buyDecoration(s, "schneemann").ok).toBe(true);
  expect(buyDecoration(s, "gartenbank").ok).toBe(true);
  expect(toggleDecoration(s, "schneemann").placed).toBe(true);
  expect(toggleDecoration(s, "gartenbank").placed).toBe(true);
  expect(decoBonus(s, "focusPct")).toBe(13);

  momo.focus = 0;
  momo.mode = "rest";
  s.lastUpdate = 1_000_000;
  settle(s, 1_000_000 + FOCUS_REGEN_MS);
  // 1 Basispunkt * (1 + (15 + 13) / 100) = 1.28
  expect(momo.focus).toBeCloseTo(1.28, 6);
  expect(availableRunAnimals(s)[0].canRun).toBe(true);
});

/* ============================================================
   Speichern / Laden
   ============================================================ */

test("Speichern und Laden erhält Items, Deko, Brutkasten und Forschung", () => {
  const store = new Map();
  const originalStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
  try {
    const s = newState();
    s.coins = 5000;
    s.tokens = 11;
    expect(buyIncubator(s).ok).toBe(true);
    expect(buyItem(s, "regenschirm").ok).toBe(true);
    expect(equipItem(s, s.animals[0].id, "regenschirm").ok).toBe(true);
    expect(buyDecoration(s, "schneemann").ok).toBe(true);
    expect(toggleDecoration(s, "schneemann").placed).toBe(true);
    s.coins = 10000;
    stubSequence([0.5, 0.9, 0.2]);
    try {
      expect(buyEgg(s).queued).toBe(true);
    } finally {
      Math.random = realRandom;
    }
    s.research.levels.futterkunde = 2;
    s.miniRunsWon = 3;

    saveState(s);
    expect(store.has("mooswinkel-save-v1")).toBe(true);
    const loaded = loadState();
    expect(loaded).not.toBe(s);
    expect(loaded.coins).toBeCloseTo(s.coins, 6);
    expect(loaded.tokens).toBe(11);
    expect(loaded.items).toEqual(s.items);
    expect(loaded.decorations).toEqual(s.decorations);
    expect(loaded.incubator).toEqual(s.incubator);
    expect(loaded.research.levels.futterkunde).toBe(2);
    expect(loaded.miniRunsWon).toBe(3);
    expect(itemBonuses(loaded, loaded.animals[0].id).hp).toBe(15);

    clearSave();
    expect(store.has("mooswinkel-save-v1")).toBe(false);
    const fresh = loadState();
    expect(fresh.version).toBe(1);
    expect(fresh.items).toEqual({ owned: [], equipped: {} });
    expect(fresh.incubator).toEqual({ owned: false, queue: [] });
  } finally {
    if (originalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = originalStorage;
    Math.random = realRandom;
  }
});

/* ============================================================
   90-Tage-Gesamtsimulation
   ============================================================ */

test("Langzeit 90 Tage: kompletter Hof mit Forschung, Eiern, Brutkasten, Items, Deko und Runs", () => {
  let seed = 0xc0ffee;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  try {
    let state = newState();
    state.coins = 5000;
    let now = 1_700_000_000_000;
    state.lastUpdate = now;
    let totalHatched = 0;

    for (let day = 0; day < 90; day++) {
      for (let chunk = 0; chunk < 2; chunk++) {
        now += OFFLINE_CAP_MS;
        const report = settle(state, now);
        expect(report.creditedMs).toBe(OFFLINE_CAP_MS);
        expect(Number.isFinite(report.coinsEarned)).toBe(true);
        totalHatched += report.incubatorHatched.length;
      }

      if (!state.incubator.owned && state.coins >= INCUBATOR.price + 200) {
        expect(buyIncubator(state).ok).toBe(true);
      }

      for (let k = 0; k < 2; k++) {
        if (state.incubator.owned && state.incubator.queue.length < INCUBATOR.maxQueue) {
          const price = eggPrice(state);
          if (state.coins > price * 3) {
            const result = buyEgg(state);
            expect(result.ok).toBe(true);
          } else break;
        }
      }

      if (
        day % 10 === 0 &&
        state.incubator.owned &&
        state.incubator.queue.length < INCUBATOR.maxQueue &&
        state.coins > LEGENDARY_EGG.price * 3
      ) {
        const result = buyLegendaryEgg(state);
        expect(result.ok).toBe(true);
      }

      for (const lineId of ["futterkunde", "tierpflege", "kraeuterkunde", "studiertempo"]) {
        const info = researchNext(state, lineId);
        if (info.unlocked && !info.maxed && info.cost != null && state.coins > info.cost * 4) {
          const started = startResearch(state, lineId);
          if (started.ok) {
            toggleAuto(state, started.slotIndex);
            break;
          }
        }
      }

      for (const item of ITEMS) {
        if (!state.items.owned.includes(item.id) && state.coins > item.price * 4) {
          const bought = buyItem(state, item.id);
          if (bought.ok) {
            const target = state.animals.find((a) => !equippedItemId(state, a.id));
            if (target) expect(equipItem(state, target.id, item.id).ok).toBe(true);
          }
          break;
        }
      }

      for (const deco of DECORATIONS) {
        if (!state.decorations.owned.includes(deco.id) && state.coins > deco.price * 4) {
          const bought = buyDecoration(state, deco.id);
          if (bought.ok && state.decorations.placed.length < DECO_MAX_PLACED) {
            expect(toggleDecoration(state, deco.id).ok).toBe(true);
          }
          break;
        }
      }
      for (const deco of DECORATIONS) {
        if (
          state.decorations.owned.includes(deco.id) &&
          !state.decorations.placed.includes(deco.id) &&
          state.decorations.placed.length < DECO_MAX_PLACED
        ) {
          expect(toggleDecoration(state, deco.id).ok).toBe(true);
          break;
        }
      }

      const eligible = availableRunAnimals(state).find((e) => e.canRun);
      if (eligible) {
        expect(startMiniRun(state, eligible.animal.id).ok).toBe(true);
        finishMiniRun(state, eligible.animal.id, day % 2 === 0, 0);
      }

      if (day % 5 === 0) state = normalizeState(JSON.parse(JSON.stringify(state)));

      // Invarianten nach jedem simulierten Tag
      expect(Number.isFinite(state.coins)).toBe(true);
      expect(state.coins).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(state.tokens)).toBe(true);
      expect(state.tokens).toBeGreaterThanOrEqual(0);
      expect(state.animals.length).toBeGreaterThanOrEqual(1);
      const cap = focusMax(state);
      for (const animal of state.animals) {
        expect(getSpecies(animal.speciesId)).toBeTruthy();
        expect(Number.isFinite(animal.focus)).toBe(true);
        expect(animal.focus).toBeGreaterThanOrEqual(0);
        expect(animal.focus).toBeLessThanOrEqual(cap + 1e-6);
        expect(animal.mode === "work" || animal.mode === "rest").toBe(true);
      }
      for (const line of RESEARCH_LINES) {
        const level = researchLevel(state, line.id);
        expect(Number.isInteger(level)).toBe(true);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(RESEARCH_MAX_LEVEL);
      }
      expect(state.incubator.queue.length).toBeLessThanOrEqual(INCUBATOR.maxQueue);
      expect(state.decorations.placed.length).toBeLessThanOrEqual(DECO_MAX_PLACED);
      const equippedValues = Object.values(state.items.equipped);
      expect(new Set(equippedValues).size).toBe(equippedValues.length);
      for (const [animalId, itemId] of Object.entries(state.items.equipped)) {
        expect(state.animals.some((a) => a.id === animalId)).toBe(true);
        expect(state.items.owned).toContain(itemId);
      }
      for (const decoId of state.decorations.placed) {
        expect(state.decorations.owned).toContain(decoId);
      }
      expect(state.eggsBought).toBeGreaterThanOrEqual(0);
      expect(state.sinceRare).toBeLessThan(PITY_RARE);
      expect(state.sinceEpic).toBeLessThan(PITY_EPIC);
    }

    expect(totalHatched).toBeGreaterThan(0);
    expect(state.incubator.owned).toBe(true);
    expect(state.animals.length).toBeGreaterThan(1);
    expect(state.miniRunsWon).toBeGreaterThan(0);
    expect(Object.values(state.research.levels).some((v) => v > 0)).toBe(true);
    expect(state.items.owned.length).toBeGreaterThan(0);
    expect(state.decorations.owned.length).toBeGreaterThan(0);
    expect(state.tokens).toBeGreaterThan(0);
    expect(Number.isFinite(state.coins)).toBe(true);
    expect(EGG_ODDS.common + EGG_ODDS.rare + EGG_ODDS.epic).toBeCloseTo(1, 10);
  } finally {
    Math.random = realRandom;
  }
});
