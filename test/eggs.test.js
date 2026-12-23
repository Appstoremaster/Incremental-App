// Tests für das Ei-System in src/game.js.
// Math.random wird pro Test durch eine feste Werteliste ersetzt.

import { test, expect, afterEach } from "bun:test";
import {
  newState,
  eggPrice,
  pityInfo,
  buyEgg,
  slotUnlocked,
  distinctSpeciesCount,
  focusMax,
} from "../src/game.js";
import {
  EGG_BASE_PRICE,
  DUPLICATE_TOKENS,
  PITY_RARE,
  PITY_EPIC,
  SPECIES,
} from "../src/data.js";

const realRandom = Math.random;
let queue = [];
let stubUsed = false;

// Liefert die Werte der Reihe nach bei jedem Math.random()-Aufruf.
// Ein zusätzlicher Aufruf ohne Wert ist ein Fehler.
function stubRandom(...values) {
  queue = values.slice();
  stubUsed = true;
  Math.random = () => {
    if (queue.length === 0) throw new Error("Math.random wurde unerwartet aufgerufen");
    return queue.shift();
  };
}

afterEach(() => {
  Math.random = realRandom;
  const leftover = queue.length;
  queue = [];
  const used = stubUsed;
  stubUsed = false;
  if (used) expect(leftover).toBe(0);
});

function animal(speciesId, id = `id-${speciesId}`) {
  return { id, speciesId, name: speciesId, mode: "rest", focus: 3 };
}

/* ---------- eggPrice ---------- */

test("eggPrice: Grundpreis und Wachstum pro gekauftem Ei", () => {
  const state = newState();
  expect(eggPrice(state)).toBe(EGG_BASE_PRICE);

  const expected = [100, 135, 182, 246, 332, 448];
  expected.forEach((price, bought) => {
    state.eggsBought = bought;
    expect(eggPrice(state)).toBe(price);
  });
});

test("eggPrice: rundet auf ganze Münzen", () => {
  const state = newState();
  // 100 * 1.35^2 = 182,25 -> 182; 100 * 1.35^4 = 332,150625 -> 332
  state.eggsBought = 2;
  expect(eggPrice(state)).toBe(182);
  state.eggsBought = 4;
  expect(eggPrice(state)).toBe(332);
});

/* ---------- pityInfo ---------- */

test("pityInfo: zählt herunter und bleibt mindestens bei 1", () => {
  const state = newState();
  expect(pityInfo(state)).toEqual({ rareIn: PITY_RARE, epicIn: PITY_EPIC });

  state.sinceRare = PITY_RARE - 3;
  state.sinceEpic = PITY_EPIC - 5;
  expect(pityInfo(state)).toEqual({ rareIn: 3, epicIn: 5 });

  state.sinceRare = PITY_RARE;
  state.sinceEpic = PITY_EPIC;
  expect(pityInfo(state)).toEqual({ rareIn: 1, epicIn: 1 });

  state.sinceRare = PITY_RARE + 7;
  state.sinceEpic = PITY_EPIC + 9;
  expect(pityInfo(state)).toEqual({ rareIn: 1, epicIn: 1 });
});

/* ---------- buyEgg: Fehlerfall ---------- */

test("buyEgg: zu wenig Münzen ändert nichts und zieht keine Zufallszahl", () => {
  const state = newState();
  state.coins = eggPrice(state) - 1;
  stubRandom(); // jeder Math.random()-Aufruf wirft
  const snapshot = structuredClone(state);

  const result = buyEgg(state);

  expect(result.ok).toBe(false);
  expect(typeof result.msg).toBe("string");
  expect(state).toEqual(snapshot);
});

/* ---------- buyEgg: Preis und Zähler ---------- */

test("buyEgg: zieht den Preis ab und erhöht eggsBought", () => {
  const state = newState();
  state.coins = 500;
  // 0.5 -> häufig; 0.1 -> Moosrind (Index 0 von 3) -> Doppelgänger
  stubRandom(0.5, 0.1);

  const result = buyEgg(state);

  expect(result.ok).toBe(true);
  expect(result.price).toBe(100);
  expect(state.coins).toBe(400);
  expect(state.eggsBought).toBe(1);
  expect(eggPrice(state)).toBe(135);
});

test("buyEgg: genau der Preis reicht aus", () => {
  const state = newState();
  state.coins = eggPrice(state);
  stubRandom(0.5, 0.1);

  const result = buyEgg(state);

  expect(result.ok).toBe(true);
  expect(state.coins).toBe(0);
});

/* ---------- buyEgg: neue Art ---------- */

test("buyEgg: neue Art wird mit vollem Fokus und Modus rest angelegt", () => {
  const state = newState();
  state.coins = 500;
  // 0.5 -> häufig; 0.9 -> Kieselkrabbe (Index 2 von 3); 0.42 -> uid()
  stubRandom(0.5, 0.9, 0.42);

  const result = buyEgg(state);

  expect(result.ok).toBe(true);
  expect(result.rarity).toBe("common");
  expect(result.isNew).toBe(true);
  expect(result.tokensGained).toBe(0);
  expect(result.slotUnlockedNow).toBe(false);
  expect(state.animals).toHaveLength(2);
  expect(state.tokens).toBe(0);

  const added = result.animal;
  expect(added).toBeTruthy();
  expect(state.animals[1]).toBe(added);
  expect(added.speciesId).toBe("kieselkrabbe");
  expect(added.name).toBe("Kieselkrabbe");
  expect(added.mode).toBe("rest");
  expect(added.focus).toBe(focusMax(state));
  expect(typeof added.id).toBe("string");
  expect(added.id.length).toBeGreaterThan(0);
});

test("buyEgg: neue Art erhöht Zähler (häufig: sinceRare und sinceEpic +1)", () => {
  const state = newState();
  state.coins = 500;
  state.sinceRare = 2;
  state.sinceEpic = 4;
  stubRandom(0.5, 0.9, 0.42);

  const result = buyEgg(state);

  expect(result.rarity).toBe("common");
  expect(state.sinceRare).toBe(3);
  expect(state.sinceEpic).toBe(5);
});

/* ---------- buyEgg: Doppelgänger ---------- */

test("buyEgg: Doppelgänger (häufig) gibt Marken und kein neues Tier", () => {
  const state = newState();
  state.coins = 500;
  stubRandom(0.5, 0.1); // häufig -> Moosrind

  const result = buyEgg(state);

  expect(result.ok).toBe(true);
  expect(result.rarity).toBe("common");
  expect(result.isNew).toBe(false);
  expect(result.animal).toBeNull();
  expect(result.tokensGained).toBe(DUPLICATE_TOKENS.common);
  expect(state.tokens).toBe(DUPLICATE_TOKENS.common);
  expect(state.animals).toHaveLength(1);
});

test("buyEgg: Doppelgänger (selten) gibt rare-Marken und setzt sinceRare zurück", () => {
  const state = newState();
  state.coins = 500;
  state.animals = [animal("moosrind"), animal("wolkenlama")];
  state.sinceRare = 0;
  state.sinceEpic = 5;
  // 0.1 -> selten (nicht < 0.05, aber < 0.30); 0.1 -> Wolkenlama (Index 0 von 2)
  stubRandom(0.1, 0.1);

  const result = buyEgg(state);

  expect(result.rarity).toBe("rare");
  expect(result.isNew).toBe(false);
  expect(result.tokensGained).toBe(DUPLICATE_TOKENS.rare);
  expect(state.tokens).toBe(DUPLICATE_TOKENS.rare);
  expect(state.animals).toHaveLength(2);
  expect(state.sinceRare).toBe(0);
  expect(state.sinceEpic).toBe(6);
});

test("buyEgg: Doppelgänger (episch) gibt epic-Marken und setzt beide Zähler zurück", () => {
  const state = newState();
  state.coins = 500;
  state.animals = [animal("moosrind"), animal("nebelreiher")];
  state.sinceRare = 4;
  state.sinceEpic = 6;
  // 0.01 < 0.05 -> episch; 0.5 -> Nebelreiher (einzige epische Art)
  stubRandom(0.01, 0.5);

  const result = buyEgg(state);

  expect(result.rarity).toBe("epic");
  expect(result.isNew).toBe(false);
  expect(result.tokensGained).toBe(DUPLICATE_TOKENS.epic);
  expect(state.tokens).toBe(DUPLICATE_TOKENS.epic);
  expect(state.animals).toHaveLength(2);
  expect(state.sinceRare).toBe(0);
  expect(state.sinceEpic).toBe(0);
});

/* ---------- buyEgg: Garantie (Pity) ---------- */

test("buyEgg: seltene Garantie greift bei PITY_RARE", () => {
  const state = newState();
  state.coins = 500;
  state.sinceRare = PITY_RARE - 1;
  state.sinceEpic = 0;
  // 0.99 >= 1/6 -> selten; 0.1 -> Wolkenlama (Index 0 von 2); 0.42 -> uid()
  stubRandom(0.99, 0.1, 0.42);

  const result = buyEgg(state);

  expect(result.ok).toBe(true);
  expect(result.rarity).toBe("rare");
  expect(result.species.id).toBe("wolkenlama");
  expect(result.isNew).toBe(true);
  expect(state.sinceRare).toBe(0);
  expect(state.sinceEpic).toBe(1);
  expect(state.eggsBought).toBe(1);
});

test("buyEgg: seltene Garantie kann mit 1/6 Wahrscheinlichkeit episch sein", () => {
  const state = newState();
  state.coins = 500;
  state.sinceRare = PITY_RARE - 1;
  state.sinceEpic = 0;
  // 0.01 < 0.05/0.30 = 1/6 -> episch; 0.5 -> Nebelreiher; 0.42 -> uid()
  stubRandom(0.01, 0.5, 0.42);

  const result = buyEgg(state);

  expect(result.rarity).toBe("epic");
  expect(result.species.id).toBe("nebelreiher");
  expect(state.sinceRare).toBe(0);
  expect(state.sinceEpic).toBe(0);
});

test("buyEgg: epische Garantie greift bei PITY_EPIC, auch wenn selten fällig ist", () => {
  const state = newState();
  state.coins = 500;
  state.sinceEpic = PITY_EPIC - 1;
  state.sinceRare = PITY_RARE - 1;
  // Keine Raritäts-Auslosung: 0.5 -> Nebelreiher; 0.42 -> uid()
  stubRandom(0.5, 0.42);

  const result = buyEgg(state);

  expect(result.ok).toBe(true);
  expect(result.rarity).toBe("epic");
  expect(result.species.id).toBe("nebelreiher");
  expect(result.isNew).toBe(true);
  expect(state.sinceEpic).toBe(0);
  expect(state.sinceRare).toBe(0);
  expect(state.eggsBought).toBe(1);
});

/* ---------- buyEgg: Platz 2 ---------- */

test("buyEgg: dritte verschiedene Art schaltet Forschungsplatz 2 frei", () => {
  const state = newState();
  state.coins = 500;
  state.animals = [animal("flaumfuchs"), animal("moosrind")];
  expect(distinctSpeciesCount(state)).toBe(2);
  expect(slotUnlocked(state, 1)).toBe(false);

  // 0.5 -> häufig; 0.9 -> Kieselkrabbe (Index 2 von 3); 0.42 -> uid()
  stubRandom(0.5, 0.9, 0.42);

  const result = buyEgg(state);

  expect(result.isNew).toBe(true);
  expect(result.species.id).toBe("kieselkrabbe");
  expect(result.slotUnlockedNow).toBe(true);
  expect(distinctSpeciesCount(state)).toBe(3);
  expect(slotUnlocked(state, 1)).toBe(true);
});

test("buyEgg: zweite Art schaltet Platz 2 noch nicht frei", () => {
  const state = newState();
  state.coins = 500;
  state.animals = [animal("moosrind")];
  // 0.5 -> häufig; 0.5 -> Flaumfuchs (Index 1 von 3); 0.42 -> uid()
  stubRandom(0.5, 0.5, 0.42);

  const result = buyEgg(state);

  expect(result.isNew).toBe(true);
  expect(result.species.id).toBe("flaumfuchs");
  expect(result.slotUnlockedNow).toBe(false);
  expect(distinctSpeciesCount(state)).toBe(2);
  expect(slotUnlocked(state, 1)).toBe(false);
});

/* ---------- Annahmen über die Daten prüfen ---------- */

test("Testdaten: Artenzahl pro Seltenheit stimmt mit den Tests überein", () => {
  const count = (rarity) => SPECIES.filter((sp) => sp.rarity === rarity).length;
  expect(count("common")).toBe(3);
  expect(count("rare")).toBe(2);
  expect(count("epic")).toBe(1);
});
