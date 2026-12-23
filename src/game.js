import {
  OFFLINE_CAP_MS,
  FOCUS_MAX_BASE,
  FOCUS_REGEN_MS,
  WORK_COINS_PER_MIN,
  ABILITY_MAX_LEVEL,
  ABILITY_COSTS,
  RESEARCH_MAX_LEVEL,
  RESEARCH_COSTS,
  RESEARCH_TIMES_MS,
  SPECIES,
  RESEARCH_LINES,
  EGG_BASE_PRICE,
  EGG_PRICE_GROWTH,
  EGG_ODDS,
  PITY_RARE,
  PITY_EPIC,
  DUPLICATE_TOKENS,
  RUN,
  INCUBATOR,
  LEGENDARY_EGG,
  ITEMS,
  DECORATIONS,
  DECO_MAX_PLACED,
} from "./data.js";

const SAVE_KEY = "mooswinkel-save-v1";
const speciesById = new Map(SPECIES.map((s) => [s.id, s]));
const lineById = new Map(RESEARCH_LINES.map((l) => [l.id, l]));
const itemById = new Map(ITEMS.map((it) => [it.id, it]));
const decoById = new Map(DECORATIONS.map((d) => [d.id, d]));
const EGG_RARITIES = ["common", "rare", "epic"];

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function getSpecies(id) {
  return speciesById.get(id);
}

export function getLine(id) {
  return lineById.get(id);
}

export function getItem(id) {
  return itemById.get(id) || null;
}

export function getDecoration(id) {
  return decoById.get(id) || null;
}

function emptySlot() {
  return { lineId: null, remainingMs: 0, totalMs: 0, auto: false, paid: 0 };
}

function clampInt(value, min, max, fallback = min) {
  const n = Number.isFinite(value) ? Math.floor(value) : fallback;
  return Math.min(max, Math.max(min, n));
}

export function newState() {
  const abilities = {};
  for (const sp of SPECIES) abilities[sp.id] = [0, 0, 0];
  const levels = {};
  for (const line of RESEARCH_LINES) levels[line.id] = 0;
  return {
    version: 1,
    coins: 80,
    tokens: 0,
    animals: [
      { id: uid(), speciesId: "moosrind", name: "Momo", mode: "work", focus: FOCUS_MAX_BASE },
    ],
    abilities,
    research: { levels, paused: {}, slots: [emptySlot(), emptySlot()] },
    eggsBought: 0,
    sinceRare: 0,
    sinceEpic: 0,
    miniRunsWon: 0,
    items: { owned: [], equipped: {} },
    decorations: { owned: [], placed: [] },
    incubator: { owned: false, queue: [] },
    lastUpdate: Date.now(),
    lastReport: null,
  };
}

export function normalizeState(saved) {
  if (!saved || typeof saved !== "object") return newState();
  const s = saved;
  s.coins = Number.isFinite(s.coins) && s.coins >= 0 ? s.coins : 80;
  s.tokens = clampInt(s.tokens, 0, 1e9, 0);
  s.animals = Array.isArray(s.animals)
    ? s.animals
        .filter((a) => a && speciesById.has(a.speciesId))
        .map((a) => {
          const sp = speciesById.get(a.speciesId);
          return {
            id: typeof a.id === "string" ? a.id : uid(),
            speciesId: a.speciesId,
            name: typeof a.name === "string" && a.name.trim() ? a.name.slice(0, 18) : sp.name,
            mode: a.mode === "work" ? "work" : "rest",
            focus: Number.isFinite(a.focus) ? Math.max(0, a.focus) : FOCUS_MAX_BASE,
          };
        })
    : [];
  if (s.animals.length === 0) {
    s.animals.push({ id: uid(), speciesId: "moosrind", name: "Momo", mode: "work", focus: FOCUS_MAX_BASE });
  }

  const abilities = {};
  for (const sp of SPECIES) {
    const arr = Array.isArray(saved.abilities?.[sp.id]) ? saved.abilities[sp.id] : [];
    abilities[sp.id] = [0, 1, 2].map((i) => clampInt(arr[i], 0, ABILITY_MAX_LEVEL, 0));
  }
  s.abilities = abilities;

  const levels = {};
  for (const line of RESEARCH_LINES) {
    levels[line.id] = clampInt(saved.research?.levels?.[line.id], 0, RESEARCH_MAX_LEVEL, 0);
  }
  const paused = {};
  const rawPaused = saved.research?.paused;
  if (rawPaused && typeof rawPaused === "object") {
    for (const line of RESEARCH_LINES) {
      const p = rawPaused[line.id];
      if (p && Number.isFinite(p.remainingMs) && p.remainingMs > 0) {
        paused[line.id] = {
          remainingMs: p.remainingMs,
          totalMs: Number.isFinite(p.totalMs) && p.totalMs > 0 ? p.totalMs : p.remainingMs,
        };
      }
    }
  }
  const rawSlots = Array.isArray(saved.research?.slots) ? saved.research.slots : [];
  const slots = [0, 1].map((i) => {
    const r = rawSlots[i];
    if (r && lineById.has(r.lineId) && Number.isFinite(r.remainingMs) && r.remainingMs > 0) {
      return {
        lineId: r.lineId,
        remainingMs: r.remainingMs,
        totalMs: Number.isFinite(r.totalMs) && r.totalMs > 0 ? r.totalMs : r.remainingMs,
        auto: !!r.auto,
        paid: Number.isFinite(r.paid) ? r.paid : 0,
      };
    }
    return emptySlot();
  });
  s.research = { levels, paused, slots };

  s.eggsBought = clampInt(saved.eggsBought, 0, 1e9, 0);
  s.sinceRare = clampInt(saved.sinceRare, 0, PITY_RARE, 0);
  s.sinceEpic = clampInt(saved.sinceEpic, 0, PITY_EPIC, 0);
  s.miniRunsWon = clampInt(saved.miniRunsWon, 0, 1e9, 0);

  const rawItems = saved.items && typeof saved.items === "object" ? saved.items : {};
  const ownedItems = [];
  if (Array.isArray(rawItems.owned)) {
    for (const id of rawItems.owned) {
      if (itemById.has(id) && !ownedItems.includes(id)) ownedItems.push(id);
    }
  }
  const equipped = {};
  const usedItems = new Set();
  const animalIds = new Set(s.animals.map((a) => a.id));
  const rawEquipped = rawItems.equipped && typeof rawItems.equipped === "object" ? rawItems.equipped : {};
  for (const [animalId, itemId] of Object.entries(rawEquipped)) {
    if (!animalIds.has(animalId) || !ownedItems.includes(itemId) || usedItems.has(itemId)) continue;
    equipped[animalId] = itemId;
    usedItems.add(itemId);
  }
  s.items = { owned: ownedItems, equipped };

  const rawDeco = saved.decorations && typeof saved.decorations === "object" ? saved.decorations : {};
  const ownedDecos = [];
  if (Array.isArray(rawDeco.owned)) {
    for (const id of rawDeco.owned) {
      if (decoById.has(id) && !ownedDecos.includes(id)) ownedDecos.push(id);
    }
  }
  const placed = [];
  if (Array.isArray(rawDeco.placed)) {
    for (const id of rawDeco.placed) {
      if (ownedDecos.includes(id) && !placed.includes(id) && placed.length < DECO_MAX_PLACED) placed.push(id);
    }
  }
  s.decorations = { owned: ownedDecos, placed };

  const rawInc = saved.incubator && typeof saved.incubator === "object" ? saved.incubator : {};
  const queue = [];
  if (rawInc.owned && Array.isArray(rawInc.queue)) {
    for (const egg of rawInc.queue) {
      if (queue.length >= INCUBATOR.maxQueue) break;
      if (!egg || typeof egg !== "object") continue;
      const kind = egg.kind === "legendary" ? "legendary" : egg.kind === "normal" ? "normal" : null;
      const sp = speciesById.get(egg.speciesId);
      if (!kind || !sp) continue;
      if (kind === "legendary" ? sp.rarity !== "legendary" : !EGG_RARITIES.includes(sp.rarity)) continue;
      if (!Number.isFinite(egg.remainingMs) || egg.remainingMs <= 0) continue;
      const fallbackMs = kind === "legendary" ? LEGENDARY_EGG.hatchMs : INCUBATOR.hatchMs;
      const totalMs = Math.max(egg.remainingMs, Number.isFinite(egg.totalMs) && egg.totalMs > 0 ? egg.totalMs : fallbackMs);
      queue.push({
        id: typeof egg.id === "string" && egg.id ? egg.id : uid(),
        kind,
        rarity: sp.rarity,
        speciesId: sp.id,
        totalMs,
        remainingMs: Math.min(egg.remainingMs, totalMs),
      });
    }
  }
  s.incubator = { owned: !!rawInc.owned, queue };
  s.version = 1;
  if (!Number.isFinite(s.lastUpdate) || s.lastUpdate > Date.now() + 60000) {
    s.lastUpdate = Date.now();
  }
  s.lastReport = saved.lastReport && typeof saved.lastReport === "object" ? saved.lastReport : null;

  const cap = focusMax(s);
  for (const a of s.animals) a.focus = Math.min(cap, Math.max(0, a.focus));
  return s;
}

export function loadState() {
  try {
    if (typeof localStorage === "undefined") return newState();
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return newState();
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 1 || !Array.isArray(saved.animals)) return newState();
    return normalizeState(saved);
  } catch {
    return newState();
  }
}

export function saveState(state) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    /* Speicher voll oder gesperrt: Prototyp läuft ohne Speichern weiter. */
  }
}

export function clearSave() {
  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem(SAVE_KEY);
  } catch {
    /* nichts zu tun */
  }
}

/* ---------- Werte und Effekte ---------- */

export function researchLevel(state, lineId) {
  return state.research.levels[lineId] ?? 0;
}

export function coinsMultiplier(state) {
  return 1 + 0.06 * researchLevel(state, "futterkunde");
}

export function workCoinsPerMin(state) {
  return WORK_COINS_PER_MIN * coinsMultiplier(state);
}

export function focusRegenMultiplier(state) {
  return 1 + 0.08 * researchLevel(state, "tierpflege");
}

export function focusMax(state) {
  return FOCUS_MAX_BASE + (researchLevel(state, "tierpflege") >= 6 ? 1 : 0);
}

export function lootMultiplier(state) {
  return 1 + 0.05 * researchLevel(state, "kraeuterkunde");
}

export function studyReduction(state) {
  return 0.03 * researchLevel(state, "studiertempo");
}

export function distinctSpeciesCount(state) {
  return new Set(state.animals.map((a) => a.speciesId)).size;
}

export function slotUnlocked(state, index) {
  return index === 0 || distinctSpeciesCount(state) >= 3;
}

export function researchUnlocked(state, line) {
  if (!line) return false;
  if (line.unlock.type === "start") return true;
  if (line.unlock.type === "miniWin") return state.miniRunsWon >= 1;
  return false;
}

export function researchDurationFor(state, lineId) {
  const next = researchLevel(state, lineId) + 1;
  if (next > RESEARCH_MAX_LEVEL) return 0;
  const base = RESEARCH_TIMES_MS[next - 1];
  return Math.max(1000, Math.round(base * (1 - studyReduction(state))));
}

export function researchNext(state, lineId) {
  const line = lineById.get(lineId);
  const level = researchLevel(state, lineId);
  const unlocked = researchUnlocked(state, line);
  if (!line) {
    return { lineId, level, unlocked: false, maxed: false, cost: null, durationMs: 0, fullDurationMs: 0, paused: null };
  }
  if (level >= RESEARCH_MAX_LEVEL) {
    return { lineId, level, unlocked, maxed: true, cost: null, durationMs: 0, paused: null };
  }
  const paused = state.research.paused[lineId] || null;
  const fullDurationMs = researchDurationFor(state, lineId);
  return {
    lineId,
    level,
    unlocked,
    maxed: false,
    cost: RESEARCH_COSTS[level],
    durationMs: paused ? paused.remainingMs : fullDurationMs,
    fullDurationMs,
    paused,
  };
}

/* ---------- Forschung ---------- */

export function startResearch(state, lineId) {
  const line = lineById.get(lineId);
  if (!line || !researchUnlocked(state, line)) return { ok: false, msg: "Diese Forschung ist noch gesperrt." };
  const level = researchLevel(state, lineId);
  if (level >= RESEARCH_MAX_LEVEL) return { ok: false, msg: "Diese Forschung ist schon voll ausgebaut." };
  if (state.research.slots.some((s) => s.lineId === lineId)) {
    return { ok: false, msg: "Diese Forschung läuft bereits." };
  }
  const slotIndex = state.research.slots.findIndex((s, i) => slotUnlocked(state, i) && !s.lineId);
  if (slotIndex < 0) return { ok: false, msg: "Beide Forschungsplätze sind belegt." };
  const cost = RESEARCH_COSTS[level];
  if (state.coins + 1e-9 < cost) return { ok: false, msg: "Nicht genug Münzen für diese Stufe." };

  const paused = state.research.paused[lineId];
  const fullDurationMs = researchDurationFor(state, lineId);
  const remainingMs = paused ? paused.remainingMs : fullDurationMs;
  const totalMs = paused ? paused.totalMs : fullDurationMs;
  state.coins = Math.max(0, state.coins - cost);
  delete state.research.paused[lineId];
  state.research.slots[slotIndex] = {
    lineId,
    remainingMs,
    totalMs,
    auto: false,
    paid: cost,
  };
  return { ok: true, slotIndex, resumed: !!paused };
}

export function pauseResearch(state, slotIndex) {
  const slot = state.research.slots[slotIndex];
  if (!slot || !slot.lineId) return;
  state.research.paused[slot.lineId] = { remainingMs: slot.remainingMs, totalMs: slot.totalMs };
  state.coins += slot.paid || 0;
  state.research.slots[slotIndex] = emptySlot();
}

export function toggleAuto(state, slotIndex) {
  const slot = state.research.slots[slotIndex];
  if (slot && slot.lineId) slot.auto = !slot.auto;
}

function applyResearchElapsed(state, elapsedMs, report) {
  if (elapsedMs <= 0) return;
  for (let si = 0; si < state.research.slots.length; si++) {
    if (!slotUnlocked(state, si)) continue;
    let timeLeft = elapsedMs;
    let guard = 0;
    // Ein frisch per Auto gestartetes Folgelevel bekommt die Restzeit nicht anteilig abgezogen.
    // Restzeit schließt es nur ab, wenn sie für die volle Dauer reicht; sonst startet es mit voller Dauer.
    let justAutoStarted = false;
    while (timeLeft > 0 && guard++ < 100) {
      const slot = state.research.slots[si];
      if (!slot || !slot.lineId) break;

      if (slot.remainingMs > timeLeft + 1e-6) {
        if (!justAutoStarted) slot.remainingMs -= timeLeft;
        break;
      }

      timeLeft = Math.max(0, timeLeft - slot.remainingMs);
      const lineId = slot.lineId;
      const newLevel = researchLevel(state, lineId) + 1;
      state.research.levels[lineId] = newLevel;
      report.researchDone.push({ lineId, level: newLevel });
      const continueAuto = slot.auto;

      if (newLevel >= RESEARCH_MAX_LEVEL) {
        state.research.slots[si] = emptySlot();
        break;
      }
      if (!continueAuto) {
        state.research.slots[si] = emptySlot();
        break;
      }
      const nextCost = RESEARCH_COSTS[newLevel];
      if (state.coins + 1e-9 < nextCost) {
        report.researchStopped.push({ lineId, reason: "coins" });
        state.research.slots[si] = emptySlot();
        break;
      }
      state.coins = Math.max(0, state.coins - nextCost);
      report.coinsSpent += nextCost;
      const dur = researchDurationFor(state, lineId);
      state.research.slots[si] = {
        lineId,
        remainingMs: dur,
        totalMs: dur,
        auto: true,
        paid: nextCost,
      };
      report.researchStarted.push({ lineId, level: newLevel + 1, cost: nextCost, auto: true });
      justAutoStarted = true;
    }
  }
}

/* ---------- 12-Stunden-Fenster ---------- */

export function settle(state, now, { forceReport = false } = {}) {
  let raw = now - (Number.isFinite(state.lastUpdate) ? state.lastUpdate : now);
  if (!Number.isFinite(raw) || raw < 0) raw = 0;
  const elapsed = Math.min(raw, OFFLINE_CAP_MS);

  const report = {
    at: now,
    awayMs: raw,
    creditedMs: elapsed,
    capped: raw > OFFLINE_CAP_MS + 500,
    coinsEarned: 0,
    coinsSpent: 0,
    focusGained: [],
    totalFocusGained: 0,
    researchDone: [],
    researchStarted: [],
    researchStopped: [],
    incubatorHatched: [],
    running: [],
    hadActivity: false,
  };

  if (elapsed > 0) {
    const earnedBase = workCoinsPerMin(state);
    const decoWork = decoBonus(state, "workPct");
    let earned = 0;
    for (const animal of state.animals) {
      if (animal.mode !== "work") continue;
      const bonus = 1 + (itemBonuses(state, animal.id).workPct + decoWork) / 100;
      earned += earnedBase * bonus * (elapsed / 60000);
    }
    if (earned > 0) {
      state.coins += earned;
      report.coinsEarned = earned;
    }

    const cap = focusMax(state);
    const regen = (elapsed / FOCUS_REGEN_MS) * focusRegenMultiplier(state);
    const decoFocus = decoBonus(state, "focusPct");
    for (const animal of state.animals) {
      const before = Math.min(cap, Math.max(0, animal.focus));
      const bonus = 1 + (itemBonuses(state, animal.id).focusPct + decoFocus) / 100;
      animal.focus = Math.min(cap, before + regen * bonus);
      const gain = animal.focus - before;
      if (gain > 0.0001) {
        report.focusGained.push({ name: animal.name, gain });
        report.totalFocusGained += gain;
      }
    }

    applyResearchElapsed(state, elapsed, report);
    advanceIncubator(state, elapsed, report);
  }

  report.running = state.research.slots
    .map((s, i) => {
      if (!s.lineId || !slotUnlocked(state, i)) return null;
      return {
        lineId: s.lineId,
        name: lineById.get(s.lineId)?.name || s.lineId,
        targetLevel: researchLevel(state, s.lineId) + 1,
        remainingMs: s.remainingMs,
        slot: i,
      };
    })
    .filter(Boolean);

  report.hadActivity =
    report.coinsEarned > 0.01 ||
    report.totalFocusGained > 0.01 ||
    report.researchDone.length > 0 ||
    report.researchStopped.length > 0 ||
    report.incubatorHatched.length > 0 ||
    report.researchStarted.length > 0;

  state.lastUpdate = now;
  if (elapsed >= 60_000 || forceReport) state.lastReport = report;
  return report;
}

/* ---------- Tier-Fähigkeiten ---------- */

export function trackValue(track, level) {
  return Math.round((track.base + track.per * level) * 1000) / 1000;
}

export function getAbilityLevels(state, speciesId) {
  return state.abilities[speciesId] || [0, 0, 0];
}

export function getAbilityValues(state, speciesId) {
  const sp = speciesById.get(speciesId);
  if (!sp) return [0, 0, 0];
  const lv = getAbilityLevels(state, speciesId);
  return sp.ability.tracks.map((track, i) => trackValue(track, lv[i]));
}

export function abilityTotalLevel(state, speciesId) {
  return getAbilityLevels(state, speciesId).reduce((a, b) => a + b, 0);
}

export function upgradeAbility(state, speciesId, trackIdx) {
  const sp = speciesById.get(speciesId);
  if (!sp || trackIdx < 0 || trackIdx > 2) return { ok: false, msg: "Diese Fähigkeit gibt es nicht." };
  const level = state.abilities[speciesId][trackIdx];
  if (level >= ABILITY_MAX_LEVEL) return { ok: false, msg: "Diese Stufe ist schon maximal." };
  const cost = ABILITY_COSTS[level];
  if (state.tokens < cost.tokens) return { ok: false, msg: "Zu wenig Trainingsmarken." };
  if (state.coins + 1e-9 < cost.coins) return { ok: false, msg: "Zu wenig Münzen." };
  state.tokens -= cost.tokens;
  state.coins = Math.max(0, state.coins - cost.coins);
  state.abilities[speciesId][trackIdx] = level + 1;
  return { ok: true, level: level + 1 };
}

/* ---------- Eier ---------- */

export function eggPrice(state) {
  return Math.round(EGG_BASE_PRICE * Math.pow(EGG_PRICE_GROWTH, state.eggsBought));
}

export function pityInfo(state) {
  return {
    rareIn: Math.max(1, PITY_RARE - state.sinceRare),
    epicIn: Math.max(1, PITY_EPIC - state.sinceEpic),
  };
}

export function buyEgg(state) {
  const queuedMode = !!state.incubator?.owned;
  if (queuedMode && state.incubator.queue.length >= INCUBATOR.maxQueue) {
    return { ok: false, msg: "Der Brutkasten ist voll. Warte, bis ein Ei geschlüpft ist." };
  }
  const price = eggPrice(state);
  if (state.coins + 1e-9 < price) return { ok: false, msg: "Nicht genug Münzen für ein Ei." };
  state.coins = Math.max(0, state.coins - price);

  const beforeSpecies = new Set(state.animals.map((a) => a.speciesId));
  let rarity;
  if (state.sinceEpic >= PITY_EPIC - 1) {
    rarity = "epic";
  } else if (state.sinceRare >= PITY_RARE - 1) {
    const pEpic = EGG_ODDS.epic / (EGG_ODDS.rare + EGG_ODDS.epic);
    rarity = Math.random() < pEpic ? "epic" : "rare";
  } else {
    const roll = Math.random();
    rarity = roll < EGG_ODDS.epic ? "epic" : roll < EGG_ODDS.epic + EGG_ODDS.rare ? "rare" : "common";
  }

  state.eggsBought += 1;
  if (rarity === "epic") {
    state.sinceEpic = 0;
    state.sinceRare = 0;
  } else if (rarity === "rare") {
    state.sinceEpic += 1;
    state.sinceRare = 0;
  } else {
    state.sinceEpic += 1;
    state.sinceRare += 1;
  }

  const pool = SPECIES.filter((sp) => sp.rarity === rarity);
  const species = pool[Math.floor(Math.random() * pool.length)];

  if (queuedMode) {
    const egg = {
      id: uid(),
      kind: "normal",
      rarity,
      speciesId: species.id,
      totalMs: INCUBATOR.hatchMs,
      remainingMs: INCUBATOR.hatchMs,
    };
    state.incubator.queue.push(egg);
    return {
      ok: true,
      price,
      rarity,
      species,
      queued: true,
      egg,
      isNew: false,
      tokensGained: 0,
      animal: null,
      slotUnlockedNow: false,
    };
  }

  const isNew = !beforeSpecies.has(species.id);
  let tokensGained = 0;
  let animal = null;
  let slotUnlockedNow = false;

  if (isNew) {
    animal = { id: uid(), speciesId: species.id, name: species.name, mode: "rest", focus: focusMax(state) };
    state.animals.push(animal);
    const after = distinctSpeciesCount(state);
    slotUnlockedNow = beforeSpecies.size < 3 && after >= 3;
  } else {
    tokensGained = DUPLICATE_TOKENS[rarity];
    state.tokens += tokensGained;
  }

  return { ok: true, price, rarity, species, isNew, tokensGained, animal, slotUnlockedNow };
}

/* ---------- Eierladen: Brutkasten und legendäre Eier ---------- */

export function buyIncubator(state) {
  if (state.incubator?.owned) return { ok: false, msg: "Der Brutkasten ist schon gekauft." };
  if (state.coins + 1e-9 < INCUBATOR.price) return { ok: false, msg: "Nicht genug Münzen für den Brutkasten." };
  state.coins = Math.max(0, state.coins - INCUBATOR.price);
  state.incubator = { owned: true, queue: [] };
  return { ok: true, price: INCUBATOR.price };
}

export function buyLegendaryEgg(state) {
  if (!state.incubator?.owned) return { ok: false, msg: "Kaufe zuerst den Brutkasten." };
  if (state.incubator.queue.length >= INCUBATOR.maxQueue) {
    return { ok: false, msg: "Der Brutkasten ist voll. Warte, bis ein Ei geschlüpft ist." };
  }
  const price = LEGENDARY_EGG.price;
  if (state.coins + 1e-9 < price) return { ok: false, msg: "Nicht genug Münzen für ein legendäres Ei." };
  const pool = SPECIES.filter((sp) => sp.rarity === "legendary");
  if (pool.length === 0) return { ok: false, msg: "Gerade gibt es keine legendären Eier." };
  state.coins = Math.max(0, state.coins - price);
  const species = pool[Math.floor(Math.random() * pool.length)];
  const egg = {
    id: uid(),
    kind: "legendary",
    rarity: "legendary",
    speciesId: species.id,
    totalMs: LEGENDARY_EGG.hatchMs,
    remainingMs: LEGENDARY_EGG.hatchMs,
  };
  state.incubator.queue.push(egg);
  return { ok: true, price, rarity: "legendary", species, queued: true, egg };
}

function hatchQueuedEgg(state, egg) {
  const species = speciesById.get(egg.speciesId);
  if (!species) return null;
  const beforeSpecies = new Set(state.animals.map((a) => a.speciesId));
  const isNew = !beforeSpecies.has(species.id);
  let tokensGained = 0;
  let animal = null;
  let slotUnlockedNow = false;
  if (isNew) {
    animal = { id: uid(), speciesId: species.id, name: species.name, mode: "rest", focus: focusMax(state) };
    state.animals.push(animal);
    const after = distinctSpeciesCount(state);
    slotUnlockedNow = beforeSpecies.size < 3 && after >= 3;
  } else {
    tokensGained = DUPLICATE_TOKENS[species.rarity] ?? 5;
    state.tokens += tokensGained;
  }
  return {
    name: species.name,
    speciesId: species.id,
    rarity: species.rarity,
    isNew,
    tokensGained,
    animal,
    slotUnlockedNow,
  };
}

function advanceIncubator(state, elapsedMs, report) {
  const inc = state.incubator;
  if (!inc?.owned || !Array.isArray(inc.queue) || inc.queue.length === 0) return;
  let timeLeft = elapsedMs;
  let guard = 0;
  while (timeLeft > 0 && inc.queue.length > 0 && guard++ < 1000) {
    const egg = inc.queue[0];
    if (egg.remainingMs > timeLeft + 1e-6) {
      egg.remainingMs -= timeLeft;
      break;
    }
    timeLeft = Math.max(0, timeLeft - egg.remainingMs);
    inc.queue.shift();
    const hatched = hatchQueuedEgg(state, egg);
    if (hatched) report.incubatorHatched.push(hatched);
  }
}

/* ---------- Items und Hof-Deko ---------- */

function emptyBonuses() {
  return { workPct: 0, focusPct: 0, lootPct: 0, atk: 0, hp: 0 };
}

export function itemBonuses(state, animalId) {
  const out = emptyBonuses();
  const itemId = state.items?.equipped?.[animalId];
  const item = itemId ? itemById.get(itemId) : null;
  if (!item) return out;
  for (const key of Object.keys(out)) out[key] += item.effects[key] || 0;
  return out;
}

export function equippedItemId(state, animalId) {
  const itemId = state.items?.equipped?.[animalId];
  return itemId && itemById.has(itemId) ? itemId : null;
}

export function decoBonus(state, key) {
  if (!state.decorations) return 0;
  let total = 0;
  for (const id of state.decorations.placed || []) {
    const deco = decoById.get(id);
    if (deco && deco.effects) total += deco.effects[key] || 0;
  }
  return total;
}

export function buyItem(state, itemId) {
  const item = itemById.get(itemId);
  if (!item) return { ok: false, msg: "Dieses Item gibt es nicht." };
  if (!state.items) state.items = { owned: [], equipped: {} };
  if (state.items.owned.includes(itemId)) return { ok: false, msg: "Dieses Item ist schon im Besitz." };
  if (state.coins + 1e-9 < item.price) return { ok: false, msg: "Nicht genug Münzen für dieses Item." };
  state.coins = Math.max(0, state.coins - item.price);
  state.items.owned.push(itemId);
  return { ok: true, item };
}

export function equipItem(state, animalId, itemId) {
  const animal = state.animals.find((a) => a.id === animalId);
  if (!animal) return { ok: false, msg: "Dieses Tier gibt es nicht mehr." };
  const item = itemById.get(itemId);
  if (!item || !state.items?.owned?.includes(itemId)) return { ok: false, msg: "Dieses Item ist nicht im Besitz." };
  if (!state.items.equipped) state.items.equipped = {};
  for (const [otherAnimalId, otherItemId] of Object.entries(state.items.equipped)) {
    if (otherItemId === itemId) delete state.items.equipped[otherAnimalId];
  }
  state.items.equipped[animalId] = itemId;
  return { ok: true, item };
}

export function unequipItem(state, animalId) {
  if (!state.items?.equipped || !(animalId in state.items.equipped)) return { ok: false, msg: "Hier ist kein Item angelegt." };
  delete state.items.equipped[animalId];
  return { ok: true };
}

export function buyDecoration(state, decoId) {
  const deco = decoById.get(decoId);
  if (!deco) return { ok: false, msg: "Diese Dekoration gibt es nicht." };
  if (!state.decorations) state.decorations = { owned: [], placed: [] };
  if (state.decorations.owned.includes(decoId)) return { ok: false, msg: "Diese Dekoration ist schon im Besitz." };
  if (state.coins + 1e-9 < deco.price) return { ok: false, msg: "Nicht genug Münzen für diese Dekoration." };
  state.coins = Math.max(0, state.coins - deco.price);
  state.decorations.owned.push(decoId);
  return { ok: true, decoration: deco };
}

export function toggleDecoration(state, decoId) {
  const deco = decoById.get(decoId);
  if (!deco || !state.decorations?.owned?.includes(decoId)) return { ok: false, msg: "Diese Dekoration ist nicht im Besitz." };
  const placed = state.decorations.placed || [];
  const idx = placed.indexOf(decoId);
  if (idx >= 0) {
    placed.splice(idx, 1);
    state.decorations.placed = placed;
    return { ok: true, placed: false };
  }
  if (placed.length >= DECO_MAX_PLACED) return { ok: false, msg: `Mehr als ${DECO_MAX_PLACED} Deko-Stücke passen nicht in den Hof.` };
  placed.push(decoId);
  state.decorations.placed = placed;
  return { ok: true, placed: true };
}

/* ---------- Tiere ---------- */

export function renameAnimal(state, animalId, rawName) {
  const animal = state.animals.find((a) => a.id === animalId);
  if (!animal) return null;
  const sp = speciesById.get(animal.speciesId);
  const clean = String(rawName ?? "").replace(/\s+/g, " ").trim().slice(0, 18);
  animal.name = clean || sp.name;
  return animal.name;
}

/* ---------- Mini-Lauf / Wildpfad-Zugang ---------- */

export function availableRunAnimals(state) {
  return state.animals.map((animal) => {
    const species = speciesById.get(animal.speciesId);
    const canRun = animal.focus >= 1 - 1e-9;
    return {
      animal,
      species,
      canRun,
      reason: canRun ? "" : "Kein Fokus – ein Punkt braucht 4 Stunden.",
    };
  });
}

export function combatStatsFor(state, animalId) {
  const animal = state.animals.find((a) => a.id === animalId);
  if (!animal) return null;
  const sp = speciesById.get(animal.speciesId);
  if (!sp) return null;
  const bonus = itemBonuses(state, animalId);
  return { hp: sp.hp + (bonus.hp || 0), atk: sp.atk + (bonus.atk || 0) };
}

export function startMiniRun(state, animalId) {
  const animal = state.animals.find((a) => a.id === animalId);
  if (!animal) return { ok: false, msg: "Dieses Tier gibt es nicht mehr." };
  if (animal.focus < 1 - 1e-9) return { ok: false, msg: "Kein Fokus. Ein Punkt braucht 4 Stunden." };
  animal.focus = Math.max(0, animal.focus - 1);
  return { ok: true, animal, species: speciesById.get(animal.speciesId) };
}

export function finishMiniRun(state, animalId, won, lootBonusPct = 0) {
  const baseCoins = won ? RUN.winCoins : RUN.lossCoins;
  const gearLoot = (itemBonuses(state, animalId).lootPct + decoBonus(state, "lootPct")) / 100;
  const coins = Math.round(baseCoins * lootMultiplier(state) * (1 + Math.max(0, lootBonusPct) / 100) * (1 + Math.max(0, gearLoot)));
  const tokens = won ? RUN.winTokens : RUN.lossTokens;
  state.coins += coins;
  state.tokens += tokens;
  let firstWin = false;
  if (won) {
    state.miniRunsWon += 1;
    firstWin = state.miniRunsWon === 1;
  }
  return { coins, tokens, firstWin };
}
