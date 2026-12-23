import { test, expect } from "bun:test";
import {
  newState,
  researchLevel,
  coinsMultiplier,
  workCoinsPerMin,
  focusRegenMultiplier,
  focusMax,
  studyReduction,
  researchDurationFor,
  researchNext,
  startResearch,
  pauseResearch,
  toggleAuto,
  settle,
} from "../src/game.js";
import {
  RESEARCH_COSTS,
  RESEARCH_TIMES_MS,
  RESEARCH_MAX_LEVEL,
  WORK_COINS_PER_MIN,
} from "../src/data.js";

function fresh() {
  const s = newState();
  s.animals = [];
  return s;
}

/* ---------- Werte und Boni ---------- */

test("researchLevel defaults to 0 and reads stored levels", () => {
  const s = fresh();
  expect(researchLevel(s, "futterkunde")).toBe(0);
  s.research.levels.futterkunde = 4;
  expect(researchLevel(s, "futterkunde")).toBe(4);
});

test("coinsMultiplier and workCoinsPerMin scale with futterkunde", () => {
  const s = fresh();
  expect(coinsMultiplier(s)).toBe(1);
  expect(workCoinsPerMin(s)).toBe(WORK_COINS_PER_MIN);
  s.research.levels.futterkunde = 3;
  expect(coinsMultiplier(s)).toBeCloseTo(1.18, 10);
  expect(workCoinsPerMin(s)).toBeCloseTo(WORK_COINS_PER_MIN * 1.18, 10);
});

test("focusRegenMultiplier scales with tierpflege", () => {
  const s = fresh();
  expect(focusRegenMultiplier(s)).toBe(1);
  s.research.levels.tierpflege = 5;
  expect(focusRegenMultiplier(s)).toBeCloseTo(1.4, 10);
});

test("focusMax is 3 and grows by 1 only at tierpflege level 6", () => {
  const s = fresh();
  expect(focusMax(s)).toBe(3);
  s.research.levels.tierpflege = 5;
  expect(focusMax(s)).toBe(3);
  s.research.levels.tierpflege = 6;
  expect(focusMax(s)).toBe(4);
});

test("studyReduction is 3 % per studiertempo level", () => {
  const s = fresh();
  expect(studyReduction(s)).toBe(0);
  s.research.levels.studiertempo = 2;
  expect(studyReduction(s)).toBeCloseTo(0.06, 10);
});

/* ---------- Dauer und Vorschau ---------- */

test("researchDurationFor uses base time and study reduction", () => {
  const s = fresh();
  expect(researchDurationFor(s, "futterkunde")).toBe(RESEARCH_TIMES_MS[0]);
  // Stufe 2 von studiertempo: 6 % kürzer, nächste Stufe ist Stufe 1
  s.research.levels.studiertempo = 2;
  expect(researchDurationFor(s, "futterkunde")).toBe(
    Math.round(RESEARCH_TIMES_MS[0] * (1 - 0.06))
  );
});

test("researchDurationFor applies its own effect to studiertempo", () => {
  const s = fresh();
  // Stufe 1 -> Stufe 2: Basis 20 Min, 3 % durch Stufe 1
  s.research.levels.studiertempo = 1;
  expect(researchDurationFor(s, "studiertempo")).toBe(
    Math.round(RESEARCH_TIMES_MS[1] * 0.97)
  );
});

test("researchDurationFor returns 0 at max level", () => {
  const s = fresh();
  s.research.levels.futterkunde = RESEARCH_MAX_LEVEL;
  expect(researchDurationFor(s, "futterkunde")).toBe(0);
});

test("researchNext reports cost, duration and lock state", () => {
  const s = fresh();
  const next = researchNext(s, "futterkunde");
  expect(next.unlocked).toBe(true);
  expect(next.maxed).toBe(false);
  expect(next.cost).toBe(RESEARCH_COSTS[0]);
  expect(next.durationMs).toBe(RESEARCH_TIMES_MS[0]);
  expect(next.fullDurationMs).toBe(RESEARCH_TIMES_MS[0]);
  expect(next.paused).toBeNull();

  const locked = researchNext(s, "kraeuterkunde");
  expect(locked.unlocked).toBe(false);
  expect(locked.cost).toBe(RESEARCH_COSTS[0]);
});

test("researchNext reports maxed lines", () => {
  const s = fresh();
  s.research.levels.futterkunde = RESEARCH_MAX_LEVEL;
  const next = researchNext(s, "futterkunde");
  expect(next.maxed).toBe(true);
  expect(next.cost).toBeNull();
  expect(next.durationMs).toBe(0);
});

test("researchNext uses remaining time when paused", () => {
  const s = fresh();
  s.research.paused.futterkunde = { remainingMs: 12345, totalMs: 300000 };
  const next = researchNext(s, "futterkunde");
  expect(next.paused).toEqual({ remainingMs: 12345, totalMs: 300000 });
  expect(next.durationMs).toBe(12345);
  expect(next.fullDurationMs).toBe(RESEARCH_TIMES_MS[0]);
});

/* ---------- Start, Pause, Auto ---------- */

test("startResearch unlocks, charges coins and fills slot 0", () => {
  const s = fresh();
  s.coins = 100;
  const res = startResearch(s, "futterkunde");
  expect(res.ok).toBe(true);
  expect(res.slotIndex).toBe(0);
  expect(s.coins).toBe(100 - RESEARCH_COSTS[0]);
  expect(s.research.slots[0].lineId).toBe("futterkunde");
  expect(s.research.slots[0].remainingMs).toBe(RESEARCH_TIMES_MS[0]);
  expect(s.research.slots[0].paid).toBe(RESEARCH_COSTS[0]);
});

test("startResearch rejects locked, maxed, running, poor and full cases", () => {
  const s = fresh();
  s.coins = 1000;

  expect(startResearch(s, "kraeuterkunde")).toEqual({
    ok: false,
    msg: "Diese Forschung ist noch gesperrt.",
  });

  s.research.levels.tierpflege = RESEARCH_MAX_LEVEL;
  expect(startResearch(s, "tierpflege")).toEqual({
    ok: false,
    msg: "Diese Forschung ist schon voll ausgebaut.",
  });

  s.coins = RESEARCH_COSTS[0] - 1;
  expect(startResearch(s, "futterkunde").ok).toBe(false);
  expect(s.coins).toBe(RESEARCH_COSTS[0] - 1);

  s.coins = 1000;
  expect(startResearch(s, "futterkunde").ok).toBe(true);
  expect(startResearch(s, "futterkunde")).toEqual({
    ok: false,
    msg: "Diese Forschung läuft bereits.",
  });
});

test("slot 1 stays locked until 3 distinct species and is then used", () => {
  const s = fresh();
  s.coins = 1000;
  s.animals = [{ id: "a", speciesId: "moosrind", name: "Momo", mode: "rest", focus: 3 }];
  expect(startResearch(s, "futterkunde").slotIndex).toBe(0);
  // Nur ein Platz frei, zweite Forschung wird abgelehnt
  expect(startResearch(s, "tierpflege")).toEqual({
    ok: false,
    msg: "Beide Forschungsplätze sind belegt.",
  });

  s.animals.push(
    { id: "b", speciesId: "flaumfuchs", name: "Fips", mode: "rest", focus: 3 },
    { id: "c", speciesId: "kieselkrabbe", name: "Krabbe", mode: "rest", focus: 3 }
  );
  const res = startResearch(s, "tierpflege");
  expect(res.ok).toBe(true);
  expect(res.slotIndex).toBe(1);
});

test("kraeuterkunde unlocks after one won mini-run", () => {
  const s = fresh();
  s.coins = 1000;
  s.miniRunsWon = 1;
  expect(startResearch(s, "kraeuterkunde").ok).toBe(true);
});

test("pauseResearch refunds paid coins and stores remaining time", () => {
  const s = fresh();
  s.coins = 80;
  startResearch(s, "futterkunde");
  expect(s.coins).toBe(30);
  s.research.slots[0].remainingMs = 120000;

  pauseResearch(s, 0);
  expect(s.coins).toBe(80);
  expect(s.research.slots[0].lineId).toBeNull();
  expect(s.research.paused.futterkunde).toEqual({ remainingMs: 120000, totalMs: 300000 });

  // Fortsetzen behält Restzeit und zieht die Kosten erneut ab
  const resumed = startResearch(s, "futterkunde");
  expect(resumed.ok).toBe(true);
  expect(resumed.resumed).toBe(true);
  expect(resumed.slotIndex).toBe(0);
  expect(s.coins).toBe(30);
  expect(s.research.slots[0].remainingMs).toBe(120000);
  expect(s.research.slots[0].totalMs).toBe(300000);
  expect(s.research.paused.futterkunde).toBeUndefined();
});

test("pauseResearch ignores empty slots", () => {
  const s = fresh();
  s.coins = 80;
  pauseResearch(s, 0);
  expect(s.coins).toBe(80);
  expect(s.research.paused).toEqual({});
});

test("toggleAuto flips only occupied slots", () => {
  const s = fresh();
  s.coins = 1000;
  startResearch(s, "futterkunde");
  expect(s.research.slots[0].auto).toBe(false);
  toggleAuto(s, 0);
  expect(s.research.slots[0].auto).toBe(true);
  toggleAuto(s, 0);
  expect(s.research.slots[0].auto).toBe(false);
  toggleAuto(s, 1);
  expect(s.research.slots[1].auto).toBe(false);
});

/* ---------- Abrechnung in settle ---------- */

test("settle finishes research when the remaining time elapses", () => {
  const s = fresh();
  s.coins = 0;
  s.research.slots[0] = {
    lineId: "futterkunde",
    remainingMs: 1000,
    totalMs: RESEARCH_TIMES_MS[0],
    auto: false,
    paid: RESEARCH_COSTS[0],
  };
  const now = 1_000_000;
  s.lastUpdate = now - 2000;
  const report = settle(s, now);

  expect(report.researchDone).toEqual([{ lineId: "futterkunde", level: 1 }]);
  expect(s.research.levels.futterkunde).toBe(1);
  expect(s.research.slots[0].lineId).toBeNull();
});

test("settle keeps research running when time is not yet up", () => {
  const s = fresh();
  s.research.slots[0] = {
    lineId: "futterkunde",
    remainingMs: 5000,
    totalMs: RESEARCH_TIMES_MS[0],
    auto: false,
    paid: RESEARCH_COSTS[0],
  };
  const now = 2_000_000;
  s.lastUpdate = now - 1000;
  const report = settle(s, now);

  expect(report.researchDone).toEqual([]);
  expect(s.research.levels.futterkunde).toBe(0);
  expect(s.research.slots[0].lineId).toBe("futterkunde");
  expect(s.research.slots[0].remainingMs).toBe(4000);
});

// Hinweis: Dieser Test deckt einen vermuteten Fehler in src/game.js auf:
// applyResearchElapsed hält die alte Slot-Referenz fest, sodass die auto-Folgestufe
// sofort als fertig gilt, statt ihre Dauer abzuwarten.
test("settle auto-continue pays the next cost and starts the next level", () => {
  const s = fresh();
  s.coins = 1000;
  s.research.slots[0] = {
    lineId: "futterkunde",
    remainingMs: 1000,
    totalMs: RESEARCH_TIMES_MS[0],
    auto: true,
    paid: RESEARCH_COSTS[0],
  };
  const now = 3_000_000;
  s.lastUpdate = now - 2000;
  const report = settle(s, now);

  expect(report.researchDone).toEqual([{ lineId: "futterkunde", level: 1 }]);
  expect(report.researchStarted).toEqual([
    { lineId: "futterkunde", level: 2, cost: RESEARCH_COSTS[1], auto: true },
  ]);
  expect(report.coinsSpent).toBe(RESEARCH_COSTS[1]);
  expect(s.coins).toBe(1000 - RESEARCH_COSTS[1]);
  expect(s.research.levels.futterkunde).toBe(1);
  expect(s.research.slots[0].lineId).toBe("futterkunde");
  expect(s.research.slots[0].auto).toBe(true);
  expect(s.research.slots[0].paid).toBe(RESEARCH_COSTS[1]);
  expect(s.research.slots[0].remainingMs).toBe(RESEARCH_TIMES_MS[1]);
});

test("settle auto-stop when coins are short", () => {
  const s = fresh();
  s.coins = 100;
  s.research.slots[0] = {
    lineId: "futterkunde",
    remainingMs: 1000,
    totalMs: RESEARCH_TIMES_MS[0],
    auto: true,
    paid: RESEARCH_COSTS[0],
  };
  const now = 4_000_000;
  s.lastUpdate = now - 2000;
  const report = settle(s, now);

  expect(report.researchDone).toEqual([{ lineId: "futterkunde", level: 1 }]);
  expect(report.researchStopped).toEqual([{ lineId: "futterkunde", reason: "coins" }]);
  expect(report.researchStarted).toEqual([]);
  expect(s.coins).toBe(100);
  expect(s.research.levels.futterkunde).toBe(1);
  expect(s.research.slots[0].lineId).toBeNull();
});

test("settle clears the slot when auto finishes the max level", () => {
  const s = fresh();
  s.coins = 100000;
  s.research.levels.futterkunde = RESEARCH_MAX_LEVEL - 1;
  s.research.slots[0] = {
    lineId: "futterkunde",
    remainingMs: 1000,
    totalMs: RESEARCH_TIMES_MS[RESEARCH_MAX_LEVEL - 1],
    auto: true,
    paid: RESEARCH_COSTS[RESEARCH_MAX_LEVEL - 1],
  };
  const now = 5_000_000;
  s.lastUpdate = now - 2000;
  const report = settle(s, now);

  expect(report.researchDone).toEqual([{ lineId: "futterkunde", level: RESEARCH_MAX_LEVEL }]);
  expect(report.researchStarted).toEqual([]);
  expect(s.research.levels.futterkunde).toBe(RESEARCH_MAX_LEVEL);
  expect(s.research.slots[0].lineId).toBeNull();
});

test("settle chains multiple auto levels when enough time passed", () => {
  const s = fresh();
  s.coins = 10000;
  // Level 1 fertig + Level 2 direkt komplett abschließen
  s.research.slots[0] = {
    lineId: "futterkunde",
    remainingMs: 1000,
    totalMs: RESEARCH_TIMES_MS[0],
    auto: true,
    paid: RESEARCH_COSTS[0],
  };
  // Ebenfalls betroffen vom Slot-Referenz-Fehler in applyResearchElapsed.
  const now = 6_000_000;
  s.lastUpdate = now - (1000 + RESEARCH_TIMES_MS[1] + 500);
  const report = settle(s, now);

  expect(report.researchDone.map((r) => r.level)).toEqual([1, 2]);
  expect(report.researchStarted.map((r) => r.level)).toEqual([2, 3]);
  expect(s.research.levels.futterkunde).toBe(2);
  expect(s.research.slots[0].lineId).toBe("futterkunde");
  expect(s.research.slots[0].remainingMs).toBe(RESEARCH_TIMES_MS[2]);
  expect(s.coins).toBe(10000 - RESEARCH_COSTS[1] - RESEARCH_COSTS[2]);
});
