import { describe, expect, test } from "bun:test";
import {
  newState,
  settle,
  renameAnimal,
  startMiniRun,
  finishMiniRun,
} from "../src/game.js";
import {
  SPECIES,
  RESEARCH_LINES,
  OFFLINE_CAP_MS,
  FOCUS_MAX_BASE,
  FOCUS_REGEN_MS,
  WORK_COINS_PER_MIN,
  RUN,
} from "../src/data.js";

const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;

describe("newState", () => {
  test("starts with 80 coins, no tokens and version 1", () => {
    const s = newState();
    expect(s.version).toBe(1);
    expect(s.coins).toBe(80);
    expect(s.tokens).toBe(0);
    expect(s.lastReport).toBeNull();
    expect(typeof s.lastUpdate).toBe("number");
  });

  test("starts with one working animal named Momo at full focus", () => {
    const s = newState();
    expect(s.animals).toHaveLength(1);
    const [a] = s.animals;
    expect(a.speciesId).toBe("moosrind");
    expect(a.name).toBe("Momo");
    expect(a.mode).toBe("work");
    expect(a.focus).toBe(FOCUS_MAX_BASE);
    expect(typeof a.id).toBe("string");
    expect(a.id.length).toBeGreaterThan(0);
  });

  test("initializes ability levels for every species to zero", () => {
    const s = newState();
    for (const sp of SPECIES) {
      expect(s.abilities[sp.id]).toEqual([0, 0, 0]);
    }
  });

  test("initializes research with level 0 and two empty slots", () => {
    const s = newState();
    for (const line of RESEARCH_LINES) {
      expect(s.research.levels[line.id]).toBe(0);
    }
    expect(s.research.paused).toEqual({});
    expect(s.research.slots).toHaveLength(2);
    for (const slot of s.research.slots) {
      expect(slot).toEqual({ lineId: null, remainingMs: 0, totalMs: 0, auto: false, paid: 0 });
    }
  });

  test("initializes counters to zero", () => {
    const s = newState();
    expect(s.eggsBought).toBe(0);
    expect(s.sinceRare).toBe(0);
    expect(s.sinceEpic).toBe(0);
    expect(s.miniRunsWon).toBe(0);
  });
});

describe("settle: coins and report", () => {
  test("a working animal earns coins for the elapsed time", () => {
    const s = newState();
    const now = s.lastUpdate + MIN;
    const report = settle(s, now);
    expect(report.coinsEarned).toBeCloseTo(WORK_COINS_PER_MIN, 6);
    expect(s.coins).toBeCloseTo(80 + WORK_COINS_PER_MIN, 6);
    expect(report.hadActivity).toBe(true);
    expect(report.at).toBe(now);
    expect(report.awayMs).toBe(MIN);
    expect(report.creditedMs).toBe(MIN);
    expect(report.capped).toBe(false);
    expect(s.lastUpdate).toBe(now);
  });

  test("resting animals earn no coins", () => {
    const s = newState();
    s.animals[0].mode = "rest";
    const report = settle(s, s.lastUpdate + MIN);
    expect(report.coinsEarned).toBe(0);
    expect(s.coins).toBe(80);
    expect(report.hadActivity).toBe(false);
  });

  test("only working animals count when several animals exist", () => {
    const s = newState();
    s.animals.push({ id: "zweites", speciesId: "flaumfuchs", name: "Fips", mode: "rest", focus: 3 });
    const report = settle(s, s.lastUpdate + MIN);
    expect(report.coinsEarned).toBeCloseTo(WORK_COINS_PER_MIN, 6);
  });

  test("report contains all expected fields", () => {
    const s = newState();
    const report = settle(s, s.lastUpdate + MIN);
    for (const key of [
      "at",
      "awayMs",
      "creditedMs",
      "capped",
      "coinsEarned",
      "coinsSpent",
      "focusGained",
      "totalFocusGained",
      "researchDone",
      "researchStarted",
      "researchStopped",
      "running",
      "hadActivity",
    ]) {
      expect(report).toHaveProperty(key);
    }
    expect(Array.isArray(report.focusGained)).toBe(true);
    expect(Array.isArray(report.researchDone)).toBe(true);
    expect(Array.isArray(report.running)).toBe(true);
    expect(report.coinsSpent).toBe(0);
  });

  test("offline time is capped at 12 hours", () => {
    const s = newState();
    const away = 24 * HOUR;
    const report = settle(s, s.lastUpdate + away);
    expect(report.awayMs).toBe(away);
    expect(report.creditedMs).toBe(OFFLINE_CAP_MS);
    expect(report.capped).toBe(true);
    // 12 h = 720 min, one working animal: 720 * 5 coins.
    expect(report.coinsEarned).toBeCloseTo((OFFLINE_CAP_MS / MIN) * WORK_COINS_PER_MIN, 6);
    expect(s.coins).toBeCloseTo(80 + (OFFLINE_CAP_MS / MIN) * WORK_COINS_PER_MIN, 6);
  });

  test("exactly 12 hours away is not flagged as capped", () => {
    const s = newState();
    const report = settle(s, s.lastUpdate + OFFLINE_CAP_MS);
    expect(report.creditedMs).toBe(OFFLINE_CAP_MS);
    expect(report.capped).toBe(false);
  });

  test("lastReport is only stored after 60 seconds or with forceReport", () => {
    const s = newState();
    const short = settle(s, s.lastUpdate + 30 * 1000);
    expect(short.creditedMs).toBe(30 * 1000);
    expect(s.lastReport).toBeNull();

    const forced = settle(s, s.lastUpdate + 30 * 1000, { forceReport: true });
    expect(s.lastReport).toBe(forced);

    const fresh = newState();
    const full = settle(fresh, fresh.lastUpdate + MIN);
    expect(fresh.lastReport).toBe(full);
  });

  test("zero elapsed time does not store a report", () => {
    const s = newState();
    const report = settle(s, s.lastUpdate);
    expect(report.creditedMs).toBe(0);
    expect(report.coinsEarned).toBe(0);
    expect(report.hadActivity).toBe(false);
    expect(s.lastReport).toBeNull();
    expect(s.lastUpdate).toBe(s.lastUpdate);
  });

  test("clock going backwards credits nothing and does not lose coins", () => {
    const s = newState();
    const now = s.lastUpdate - 5 * MIN;
    const report = settle(s, now);
    expect(report.awayMs).toBe(0);
    expect(report.creditedMs).toBe(0);
    expect(report.coinsEarned).toBe(0);
    expect(s.coins).toBe(80);
    expect(s.lastUpdate).toBe(now);
  });
});

describe("settle: focus regeneration", () => {
  test("focus regenerates 1 point per 4 hours and is reported", () => {
    const s = newState();
    s.animals[0].focus = 0;
    const report = settle(s, s.lastUpdate + FOCUS_REGEN_MS);
    expect(s.animals[0].focus).toBeCloseTo(1, 6);
    expect(report.totalFocusGained).toBeCloseTo(1, 6);
    expect(report.focusGained).toHaveLength(1);
    expect(report.focusGained[0].name).toBe("Momo");
    expect(report.focusGained[0].gain).toBeCloseTo(1, 6);
  });

  test("focus is clamped to focusMax", () => {
    const s = newState();
    s.animals[0].focus = 2.9;
    const report = settle(s, s.lastUpdate + FOCUS_REGEN_MS);
    expect(s.animals[0].focus).toBe(FOCUS_MAX_BASE);
    expect(report.totalFocusGained).toBeCloseTo(0.1, 6);
  });

  test("full focus does not add a focus gain entry", () => {
    const s = newState();
    const report = settle(s, s.lastUpdate + FOCUS_REGEN_MS);
    expect(s.animals[0].focus).toBe(FOCUS_MAX_BASE);
    expect(report.focusGained).toEqual([]);
    expect(report.totalFocusGained).toBe(0);
  });

  test("tierpflege raises max focus and regeneration speed", () => {
    const s = newState();
    s.research.levels.tierpflege = 6;
    s.animals[0].focus = 0;
    const report = settle(s, s.lastUpdate + FOCUS_REGEN_MS);
    // multiplier 1 + 0.08 * 6 = 1.48, max focus 3 + 1 = 4
    expect(s.animals[0].focus).toBeCloseTo(1.48, 6);
    expect(report.totalFocusGained).toBeCloseTo(1.48, 6);

    const s2 = newState();
    s2.research.levels.tierpflege = 6;
    s2.animals[0].focus = 3.5;
    settle(s2, s2.lastUpdate + FOCUS_REGEN_MS);
    expect(s2.animals[0].focus).toBe(4);
  });
});

describe("settle: research progress", () => {
  test("running research appears in the report and its timer decreases", () => {
    // Use the settle function to start through the public API is not needed;
    // startResearch is covered by the research test file. Prepare the slot directly.
    const s = newState();
    s.research.slots[0] = {
      lineId: "futterkunde",
      remainingMs: 300000,
      totalMs: 300000,
      auto: false,
      paid: 50,
    };
    const report = settle(s, s.lastUpdate + 10 * 1000);
    expect(s.research.slots[0].remainingMs).toBe(290000);
    expect(report.running).toHaveLength(1);
    expect(report.running[0]).toEqual({
      lineId: "futterkunde",
      name: "Futterkunde",
      targetLevel: 1,
      remainingMs: 290000,
      slot: 0,
    });
    expect(report.researchDone).toEqual([]);
  });

  test("completed research is reported and counts as activity", () => {
    const s = newState();
    s.animals[0].mode = "rest";
    s.research.slots[0] = {
      lineId: "futterkunde",
      remainingMs: 300000,
      totalMs: 300000,
      auto: false,
      paid: 50,
    };
    const report = settle(s, s.lastUpdate + 6 * MIN);
    expect(report.researchDone).toEqual([{ lineId: "futterkunde", level: 1 }]);
    expect(s.research.levels.futterkunde).toBe(1);
    expect(s.research.slots[0].lineId).toBeNull();
    expect(report.coinsEarned).toBe(0);
    expect(report.hadActivity).toBe(true);
  });
});

describe("renameAnimal", () => {
  test("trims and collapses whitespace and saves the new name", () => {
    const s = newState();
    const id = s.animals[0].id;
    const result = renameAnimal(s, id, "  Berta   die   Kuh  ");
    expect(result).toBe("Berta die Kuh");
    expect(s.animals[0].name).toBe("Berta die Kuh");
  });

  test("cuts names to 18 characters", () => {
    const s = newState();
    const id = s.animals[0].id;
    const long = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const result = renameAnimal(s, id, long);
    expect(result).toBe(long.slice(0, 18));
    expect(result).toHaveLength(18);
    expect(s.animals[0].name).toBe(long.slice(0, 18));
  });

  test("falls back to the species name for empty or missing input", () => {
    const s = newState();
    const id = s.animals[0].id;
    expect(renameAnimal(s, id, "   ")).toBe("Moosrind");
    expect(s.animals[0].name).toBe("Moosrind");
    expect(renameAnimal(s, id, null)).toBe("Moosrind");
    expect(renameAnimal(s, id, undefined)).toBe("Moosrind");
  });

  test("returns null for an unknown animal id", () => {
    const s = newState();
    expect(renameAnimal(s, "gibt-es-nicht", "Berta")).toBeNull();
    expect(s.animals[0].name).toBe("Momo");
  });
});

describe("startMiniRun", () => {
  test("deducts one focus point and returns animal and species", () => {
    const s = newState();
    const id = s.animals[0].id;
    s.animals[0].focus = 2.5;
    const result = startMiniRun(s, id);
    expect(result.ok).toBe(true);
    expect(s.animals[0].focus).toBeCloseTo(1.5, 6);
    expect(result.animal).toBe(s.animals[0]);
    expect(result.species.id).toBe("moosrind");
  });

  test("works with exactly one focus point and leaves zero", () => {
    const s = newState();
    const id = s.animals[0].id;
    s.animals[0].focus = 1;
    const result = startMiniRun(s, id);
    expect(result.ok).toBe(true);
    expect(s.animals[0].focus).toBe(0);
    const second = startMiniRun(s, id);
    expect(second.ok).toBe(false);
    expect(s.animals[0].focus).toBe(0);
  });

  test("rejects an animal without enough focus", () => {
    const s = newState();
    const id = s.animals[0].id;
    s.animals[0].focus = 0.5;
    const result = startMiniRun(s, id);
    expect(result.ok).toBe(false);
    expect(typeof result.msg).toBe("string");
    expect(s.animals[0].focus).toBe(0.5);
  });

  test("rejects an unknown animal", () => {
    const s = newState();
    const result = startMiniRun(s, "gibt-es-nicht");
    expect(result.ok).toBe(false);
    expect(typeof result.msg).toBe("string");
  });
});

describe("finishMiniRun", () => {
  test("a win pays win coins and tokens and counts the first win", () => {
    const s = newState();
    const result = finishMiniRun(s, s.animals[0].id, true);
    expect(result.coins).toBe(RUN.winCoins);
    expect(result.tokens).toBe(RUN.winTokens);
    expect(result.firstWin).toBe(true);
    expect(s.coins).toBe(80 + RUN.winCoins);
    expect(s.tokens).toBe(RUN.winTokens);
    expect(s.miniRunsWon).toBe(1);
  });

  test("a second win is not a first win anymore", () => {
    const s = newState();
    s.miniRunsWon = 1;
    const result = finishMiniRun(s, s.animals[0].id, true);
    expect(result.firstWin).toBe(false);
    expect(s.miniRunsWon).toBe(2);
  });

  test("a loss pays loss coins and tokens without changing miniRunsWon", () => {
    const s = newState();
    const result = finishMiniRun(s, s.animals[0].id, false);
    expect(result.coins).toBe(RUN.lossCoins);
    expect(result.tokens).toBe(RUN.lossTokens);
    expect(result.firstWin).toBe(false);
    expect(s.coins).toBe(80 + RUN.lossCoins);
    expect(s.tokens).toBe(RUN.lossTokens);
    expect(s.miniRunsWon).toBe(0);
  });

  test("kraeuterkunde increases the loot", () => {
    const s = newState();
    s.research.levels.kraeuterkunde = 2; // multiplier 1 + 0.05 * 2 = 1.1
    const result = finishMiniRun(s, s.animals[0].id, true);
    expect(result.coins).toBe(Math.round(RUN.winCoins * 1.1));
    expect(s.coins).toBe(80 + Math.round(RUN.winCoins * 1.1));
  });

  test("lootBonusPct increases the coins for wins and losses", () => {
    const win = newState();
    const winResult = finishMiniRun(win, win.animals[0].id, true, 50);
    expect(winResult.coins).toBe(Math.round(RUN.winCoins * 1.5));

    const loss = newState();
    const lossResult = finishMiniRun(loss, loss.animals[0].id, false, 50);
    expect(lossResult.coins).toBe(Math.round(RUN.lossCoins * 1.5));
  });

  test("lootMultiplier and lootBonusPct combine", () => {
    const s = newState();
    s.research.levels.kraeuterkunde = 4; // multiplier 1.2
    const result = finishMiniRun(s, s.animals[0].id, true, 25); // 30 * 1.2 * 1.25 = 45
    expect(result.coins).toBe(45);
  });

  test("negative lootBonusPct does not reduce the payout", () => {
    const s = newState();
    const result = finishMiniRun(s, s.animals[0].id, true, -50);
    expect(result.coins).toBe(RUN.winCoins);
  });

  test("does not change focus", () => {
    const s = newState();
    s.animals[0].focus = 2;
    finishMiniRun(s, s.animals[0].id, true);
    expect(s.animals[0].focus).toBe(2);
  });
});
