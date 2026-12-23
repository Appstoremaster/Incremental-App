import { describe, test, expect } from "bun:test";
import {
  uid,
  getSpecies,
  getLine,
  newState,
  trackValue,
  getAbilityLevels,
  getAbilityValues,
  abilityTotalLevel,
  upgradeAbility,
  distinctSpeciesCount,
  slotUnlocked,
} from "../src/game.js";
import { ABILITY_COSTS, ABILITY_MAX_LEVEL, SPECIES, RESEARCH_LINES } from "../src/data.js";

describe("uid", () => {
  test("returns a non-empty string", () => {
    const id = uid();
    expect(typeof id).toBe("string");
    expect(id.length).toBeGreaterThan(0);
  });

  test("returns unique values", () => {
    const ids = new Set();
    for (let i = 0; i < 200; i++) ids.add(uid());
    expect(ids.size).toBe(200);
  });
});

describe("getSpecies / getLine", () => {
  test("getSpecies finds every species by id", () => {
    for (const sp of SPECIES) {
      const found = getSpecies(sp.id);
      expect(found).toBeDefined();
      expect(found.id).toBe(sp.id);
      expect(found.name).toBe(sp.name);
    }
  });

  test("getSpecies returns undefined for unknown id", () => {
    expect(getSpecies("gibt-es-nicht")).toBeUndefined();
  });

  test("getLine finds every research line by id", () => {
    for (const line of RESEARCH_LINES) {
      const found = getLine(line.id);
      expect(found).toBeDefined();
      expect(found.id).toBe(line.id);
      expect(found.name).toBe(line.name);
    }
  });

  test("getLine returns undefined for unknown id", () => {
    expect(getLine("gibt-es-nicht")).toBeUndefined();
  });
});

describe("trackValue", () => {
  test("computes base + per * level", () => {
    const track = { base: 20, per: 5 };
    expect(trackValue(track, 0)).toBe(20);
    expect(trackValue(track, 1)).toBe(25);
    expect(trackValue(track, 5)).toBe(45);
  });

  test("supports negative per values", () => {
    const track = { base: 45, per: -3 };
    expect(trackValue(track, 0)).toBe(45);
    expect(trackValue(track, 5)).toBe(30);
  });

  test("supports fractional tracks", () => {
    const track = { base: 1, per: 0.25 };
    expect(trackValue(track, 0)).toBe(1);
    expect(trackValue(track, 1)).toBe(1.25);
    expect(trackValue(track, 3)).toBe(1.75);
  });

  test("rounds to 3 decimals", () => {
    const track = { base: 0.1, per: 0.2 };
    // 0.1 + 0.2 = 0.30000000000000004 in floating point
    expect(trackValue(track, 1)).toBe(0.3);
    expect(trackValue({ base: 1 / 3, per: 0 }, 0)).toBe(0.333);
    expect(trackValue({ base: 2 / 3, per: 0 }, 0)).toBe(0.667);
  });
});

describe("getAbilityLevels / getAbilityValues / abilityTotalLevel", () => {
  test("newState initializes all species with level 0", () => {
    const state = newState();
    for (const sp of SPECIES) {
      expect(getAbilityLevels(state, sp.id)).toEqual([0, 0, 0]);
      expect(abilityTotalLevel(state, sp.id)).toBe(0);
    }
  });

  test("getAbilityLevels returns the stored levels", () => {
    const state = newState();
    state.abilities.moosrind = [2, 4, 1];
    expect(getAbilityLevels(state, "moosrind")).toEqual([2, 4, 1]);
  });

  test("getAbilityLevels falls back to zeros for unknown species", () => {
    const state = newState();
    expect(getAbilityLevels(state, "unbekannt")).toEqual([0, 0, 0]);
  });

  test("getAbilityValues maps tracks with current levels", () => {
    const state = newState();
    state.abilities.moosrind = [1, 2, 3];
    // moosrind tracks: Wucht 20+5/lvl, Betäubung 1+0.25/lvl, Abklingzeit 45-3/lvl
    expect(getAbilityValues(state, "moosrind")).toEqual([25, 1.5, 36]);
  });

  test("getAbilityValues at max level uses all tracks", () => {
    const state = newState();
    const sp = SPECIES.find((s) => s.id === "flaumfuchs");
    state.abilities.flaumfuchs = [ABILITY_MAX_LEVEL, ABILITY_MAX_LEVEL, ABILITY_MAX_LEVEL];
    const values = getAbilityValues(state, "flaumfuchs");
    expect(values).toEqual(sp.ability.tracks.map((t) => trackValue(t, ABILITY_MAX_LEVEL)));
  });

  test("getAbilityValues returns zeros for unknown species", () => {
    const state = newState();
    expect(getAbilityValues(state, "unbekannt")).toEqual([0, 0, 0]);
  });

  test("abilityTotalLevel sums all three tracks", () => {
    const state = newState();
    state.abilities.moosrind = [2, 4, 1];
    expect(abilityTotalLevel(state, "moosrind")).toBe(7);
    state.abilities.moosrind = [ABILITY_MAX_LEVEL, ABILITY_MAX_LEVEL, ABILITY_MAX_LEVEL];
    expect(abilityTotalLevel(state, "moosrind")).toBe(ABILITY_MAX_LEVEL * 3);
  });
});

describe("upgradeAbility", () => {
  test("upgrades a track and deducts tokens and coins", () => {
    const state = newState();
    state.tokens = 100;
    state.coins = 100000;
    const res = upgradeAbility(state, "moosrind", 0);
    expect(res).toEqual({ ok: true, level: 1 });
    expect(state.abilities.moosrind[0]).toBe(1);
    expect(state.tokens).toBe(100 - ABILITY_COSTS[0].tokens);
    expect(state.coins).toBe(100000 - ABILITY_COSTS[0].coins);
  });

  test("charges the cost of the current level for each step", () => {
    const state = newState();
    state.tokens = 1000;
    state.coins = 1000000;
    for (let lvl = 0; lvl < ABILITY_MAX_LEVEL; lvl++) {
      const beforeTokens = state.tokens;
      const beforeCoins = state.coins;
      const res = upgradeAbility(state, "moosrind", 1);
      expect(res).toEqual({ ok: true, level: lvl + 1 });
      expect(state.tokens).toBe(beforeTokens - ABILITY_COSTS[lvl].tokens);
      expect(state.coins).toBe(beforeCoins - ABILITY_COSTS[lvl].coins);
    }
    expect(state.abilities.moosrind[1]).toBe(ABILITY_MAX_LEVEL);
  });

  test("rejects upgrade beyond max level and leaves state unchanged", () => {
    const state = newState();
    state.tokens = 1000;
    state.coins = 1000000;
    state.abilities.moosrind[2] = ABILITY_MAX_LEVEL;
    const snapshot = JSON.stringify(state);
    const res = upgradeAbility(state, "moosrind", 2);
    expect(res.ok).toBe(false);
    expect(res.msg).toContain("maximal");
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  test("rejects insufficient tokens and leaves state unchanged", () => {
    const state = newState();
    state.tokens = ABILITY_COSTS[0].tokens - 1;
    state.coins = 1000000;
    const snapshot = JSON.stringify(state);
    const res = upgradeAbility(state, "moosrind", 0);
    expect(res.ok).toBe(false);
    expect(res.msg).toContain("Trainingsmarken");
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  test("rejects insufficient coins and leaves state unchanged", () => {
    const state = newState();
    state.tokens = 1000;
    state.coins = ABILITY_COSTS[0].coins - 1;
    const snapshot = JSON.stringify(state);
    const res = upgradeAbility(state, "moosrind", 0);
    expect(res.ok).toBe(false);
    expect(res.msg).toContain("Münzen");
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  test("rejects unknown species", () => {
    const state = newState();
    state.tokens = 1000;
    state.coins = 1000000;
    const snapshot = JSON.stringify(state);
    const res = upgradeAbility(state, "unbekannt", 0);
    expect(res.ok).toBe(false);
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  test("rejects invalid track indexes", () => {
    const state = newState();
    state.tokens = 1000;
    state.coins = 1000000;
    for (const idx of [-1, 3, 99]) {
      const snapshot = JSON.stringify(state);
      const res = upgradeAbility(state, "moosrind", idx);
      expect(res.ok).toBe(false);
      expect(JSON.stringify(state)).toBe(snapshot);
    }
  });

  test("abilities of different species are independent", () => {
    const state = newState();
    state.tokens = 1000;
    state.coins = 1000000;
    upgradeAbility(state, "moosrind", 0);
    expect(state.abilities.moosrind[0]).toBe(1);
    for (const sp of SPECIES) {
      if (sp.id !== "moosrind") expect(getAbilityLevels(state, sp.id)).toEqual([0, 0, 0]);
    }
  });
});

describe("distinctSpeciesCount", () => {
  test("counts distinct species, not animals", () => {
    const state = newState();
    expect(distinctSpeciesCount(state)).toBe(1);
    state.animals.push({ id: "a2", speciesId: "moosrind", name: "Momo 2", mode: "rest", focus: 0 });
    expect(distinctSpeciesCount(state)).toBe(1);
    state.animals.push({ id: "a3", speciesId: "flaumfuchs", name: "Fuchs", mode: "rest", focus: 0 });
    expect(distinctSpeciesCount(state)).toBe(2);
    state.animals.push({ id: "a4", speciesId: "moosrind", name: "Momo 3", mode: "rest", focus: 0 });
    expect(distinctSpeciesCount(state)).toBe(2);
  });

  test("returns 0 for empty animal list", () => {
    const state = newState();
    state.animals = [];
    expect(distinctSpeciesCount(state)).toBe(0);
  });
});

describe("slotUnlocked", () => {
  test("slot 0 is always unlocked", () => {
    const state = newState();
    state.animals = [];
    expect(slotUnlocked(state, 0)).toBe(true);
  });

  test("slot 1 needs at least 3 distinct species", () => {
    const state = newState();
    expect(slotUnlocked(state, 1)).toBe(false);

    state.animals.push({ id: "a2", speciesId: "flaumfuchs", name: "Fuchs", mode: "rest", focus: 0 });
    expect(slotUnlocked(state, 1)).toBe(false);

    state.animals.push({ id: "a3", speciesId: "kieselkrabbe", name: "Krabbe", mode: "rest", focus: 0 });
    expect(slotUnlocked(state, 1)).toBe(true);
  });

  test("duplicate species do not unlock slot 1", () => {
    const state = newState();
    state.animals.push({ id: "a2", speciesId: "moosrind", name: "Momo 2", mode: "rest", focus: 0 });
    state.animals.push({ id: "a3", speciesId: "moosrind", name: "Momo 3", mode: "rest", focus: 0 });
    expect(slotUnlocked(state, 1)).toBe(false);
  });
});
