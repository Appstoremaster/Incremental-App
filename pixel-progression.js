/* Runde 39: Langzeitspielwert – reine Regeln (ohne DOM), damit sie testbar und im Browser nutzbar sind. */
(function (root) {
  "use strict";

  const TEST_STOCK = 999000;
  const DEFAULT_GOLD = TEST_STOCK;
  const DEFAULT_GEMS = TEST_STOCK;

  // ---------- Spielerstufe ----------
  // XP, die man insgesamt braucht, um Stufe n zu erreichen (Index = Stufe).
  const LEVEL_XP = [0, 0, 120, 300, 520, 780, 1080, 1420, 1800, 2220, 2700, 3240, 3840, 4500, 5220, 6000, 6840, 7740, 8700, 9720, 10800];
  function xpForLevel(level) {
    const l = Math.max(1, Math.floor(Number(level) || 1));
    if (l < LEVEL_XP.length) return LEVEL_XP[l];
    // Ab Stufe 20: je weitere Stufe 1.200 XP mehr als die vorige Steigerung.
    let xp = LEVEL_XP[LEVEL_XP.length - 1];
    let need = 1200;
    for (let i = 20; i < l; i++) {
      need += 200;
      xp += need;
    }
    return xp;
  }
  function levelFromXp(xp) {
    const v = Math.max(0, Math.floor(Number(xp) || 0));
    let l = 1;
    while (l < 60 && v >= xpForLevel(l + 1)) l++;
    return l;
  }
  function addXp(xp, gain) {
    const before = Math.max(0, Math.floor(Number(xp) || 0));
    const after = before + Math.max(0, Math.floor(Number(gain) || 0));
    const beforeLevel = levelFromXp(before);
    const afterLevel = levelFromXp(after);
    return { xp: after, levelBefore: beforeLevel, levelAfter: afterLevel, levelsGained: afterLevel - beforeLevel };
  }
  function xpProgress(xp) {
    const v = Math.max(0, Math.floor(Number(xp) || 0));
    const level = levelFromXp(v);
    const base = xpForLevel(level);
    const next = xpForLevel(level + 1);
    return { level, xp: v, base, next, into: v - base, need: next - base, pct: Math.min(100, Math.round(((v - base) / Math.max(1, next - base)) * 100)) };
  }

  // ---------- Preise ----------
  const RARITY_PRICE = { common: 600, rare: 1800, epic: 5000, legendary: 12000 };
  const RARITY_NAME = { common: "Häufig", rare: "Selten", epic: "Episch", legendary: "Legendär" };
  function animalPrice(meta) {
    if (!meta) return 600;
    return RARITY_PRICE[meta.rarity] || 600;
  }
  function gearGoldPrice(item) {
    return Math.max(100, Math.round(((item && item.price) || 1) * 300));
  }
  function eggGoldPrice(egg) {
    return Math.max(100, ((egg && egg.price) || 1) * 250);
  }
  const INCUBATOR_GOLD = 750;

  // ---------- Waren & Tauschstand (Tauschwert in Waren, kein Geld) ----------
  const PRODUCT_PRICES = {
    ei: 6, milch: 9, fundstueck: 16, stock: 5, wolle: 13, trueffel: 22,
    feinwolle: 19, feder: 16, maehne: 18, moos: 24, goldhaar: 32, ziegenmilch: 10,
  };
  const PRODUCT_NAMES = {
    ei: "Eier", milch: "Milch", fundstueck: "Fundstück", stock: "Stock", wolle: "Wolle", trueffel: "Trüffel",
    feinwolle: "Feinwolle", feder: "Pfauenfeder", maehne: "Mähnenhaar", moos: "Moos", goldhaar: "Goldhaar", ziegenmilch: "Ziegenmilch",
  };
  // Ersatzware: Eier ersetzen jede andere Ware, für Eier-Aufträge springt Milch ein.
  // Ersatzware liefert nur einen Bruchteil der Tauschware (kein Geld im Markt).
  const SUBSTITUTE_RATE = 0.2;
  function substituteFor(product) {
    return product === "ei" ? "milch" : "ei";
  }
  function productPrice(product) {
    return PRODUCT_PRICES[product] || 5;
  }
  function productName(product) {
    return PRODUCT_NAMES[product] || product;
  }
  const ORDER_PRODUCTS = ["wolle", "milch", "ei", "trueffel", "feder", "maehne", "moos", "goldhaar", "feinwolle", "ziegenmilch", "fundstueck", "stock"];
  // Kundenauftrag: Ware gegen eine andere Ware. rewardProduct/rewardQty ist die Tauschware,
  // subRewardQty ist die deutlich kleinere Menge bei Ersatzware.
  function orderFor(index) {
    const i = Math.max(0, Math.floor(Number(index) || 0));
    const product = ORDER_PRODUCTS[(i * 5 + 1) % ORDER_PRODUCTS.length];
    const qty = 10 + (i % 3) * 5;
    const subProduct = substituteFor(product);
    let rp = ORDER_PRODUCTS[(i * 7 + 3) % ORDER_PRODUCTS.length];
    let guard = 0;
    while ((rp === product || rp === subProduct) && guard < ORDER_PRODUCTS.length) {
      rp = ORDER_PRODUCTS[(ORDER_PRODUCTS.indexOf(rp) + 1) % ORDER_PRODUCTS.length];
      guard++;
    }
    const rewardValue = productPrice(product) * qty * 1.6;
    const rewardQty = Math.max(2, Math.round(rewardValue / productPrice(rp)));
    const subRewardQty = Math.max(1, Math.min(rewardQty - 1, Math.floor(rewardQty * SUBSTITUTE_RATE)));
    return {
      id: "order-" + i, index: i, product, qty,
      rewardProduct: rp, rewardQty,
      subProduct, subQty: qty, subRewardProduct: rp, subRewardQty,
      title: qty + " " + productName(product),
      subTitle: qty + " " + productName(subProduct),
      rewardTitle: rewardQty + " " + productName(rp),
      subRewardTitle: subRewardQty + " " + productName(rp),
    };
  }
  // Feste Tauschangebote der Tauschbörse: nur Ware gegen Ware, nie Gold.
  const TRADES = [
    { id: "eier-milch", give: "ei", giveQty: 8, get: "milch", getQty: 4 },
    { id: "milch-wolle", give: "milch", giveQty: 6, get: "wolle", getQty: 3 },
    { id: "wolle-trueffel", give: "wolle", giveQty: 6, get: "trueffel", getQty: 3 },
    { id: "feder-moos", give: "feder", giveQty: 6, get: "moos", getQty: 3 },
    { id: "trueffel-goldhaar", give: "trueffel", giveQty: 6, get: "goldhaar", getQty: 3 },
    { id: "ziegenmilch-feinwolle", give: "ziegenmilch", giveQty: 8, get: "feinwolle", getQty: 3 },
  ].map((t) => Object.assign({}, t, {
    giveValue: productPrice(t.give) * t.giveQty,
    getValue: productPrice(t.get) * t.getQty,
    title: t.giveQty + " " + productName(t.give) + " → " + t.getQty + " " + productName(t.get),
  }));
  function tradeFor(id) {
    return TRADES.find((t) => t.id === id) || null;
  }
  function applyTrade(trade) {
    const t = typeof trade === "string" ? tradeFor(trade) : trade;
    if (!t) return { ok: false, reason: "angebot", text: "Dieses Tauschangebot gibt es nicht." };
    const giveQty = t.giveQty, getQty = t.getQty;
    const giveName = productName(t.give), getName = productName(t.get);
    return {
      ok: true, id: t.id, giveProduct: t.give, giveQty, getProduct: t.get, getQty,
      text: giveQty + " " + giveName + " → " + getQty + " " + getName,
    };
  }

  // ---------- Arena ----------
  const ARENA_TIERS = [
    { id: "hofduell", name: "Hofduell", foe: "Streunender Hahn", level: 1, power: 26, renown: 3, xp: 45, desc: "Ein aufgeregter Hahn verteidigt die Futterkrippe. Der Einstieg für jedes frische Tier." },
    { id: "kiesgrube", name: "Kiesgruben-Duell", foe: "Kieselkrabbe", level: 3, power: 48, renown: 5, xp: 75, desc: "In der Kiesgrube wartet eine gepanzerte Krabbe mit harter Schale." },
    { id: "nebelturnier", name: "Nebelturnier", foe: "Nebelkrähe", level: 5, power: 72, renown: 8, xp: 110, desc: "Die Krähe weicht gern aus – hier zählt Tempo mehr als rohe Kraft." },
    { id: "dornenring", name: "Dornenring", foe: "Dornenwächter", level: 7, power: 98, renown: 12, xp: 150, desc: "Ein knorriger Wächter mit Dornenpanzer. Nur gut ausgerüstete Tiere bestehen hier." },
    { id: "frostarena", name: "Frostarena", foe: "Frostriese", level: 10, power: 118, renown: 18, xp: 210, desc: "Der Frostriese schlägt hart zurück. Belohnt wird mit viel Ruhm und Erfahrung." },
    { id: "meisterrunde", name: "Meisterrunde", foe: "Schatten-Champion", level: 14, power: 150, renown: 28, xp: 300, desc: "Die Meisterrunde der Arena. Nur die stärksten Hoftiere mit den besten Items kommen weiter." },
  ];
  const ARENA_FIRST_WIN_FACTOR = 2; // Erstsiege geben doppelten Ruhm

  function combatPower(st, level) {
    const s = st || {};
    const base = (Number(s.attack) || 0) * 2 + (Number(s.defense) || 0) * 1.5 + (Number(s.health) || 0) * 0.35 + (Number(s.speed) || 0) * 0.8 + (Number(s.stamina) || 1) * 1;
    const lvlBonus = Math.max(0, (Math.floor(Number(level) || 1) - 1) * 3);
    return Math.round(base + lvlBonus);
  }
  function winChance(power, foePower) {
    const p = Math.max(1, Number(power) || 1);
    const f = Math.max(1, Number(foePower) || 1);
    const c = 0.5 + ((p - f) / f) * 2.2;
    return Math.max(0.05, Math.min(0.95, c));
  }
  function battleReport(win, power, foePower, foeName, rounds, hpLeftPct) {
    const r = Math.max(3, Math.min(9, rounds));
    if (win) {
      return "Sieg in " + r + " Runden! Kraft " + power + " gegen " + foePower + ". " + foeName + " gibt auf, dein Tier behält " + hpLeftPct + " % Leben.";
    }
    return "Niederlage nach " + r + " Runden. Kraft " + power + " gegen " + foePower + ". " + foeName + " ist zu stark – stärke dein Tier mit Items oder Levelaufstiegen.";
  }
  function arenaFight(opts) {
    const o = opts || {};
    const tier = o.tier || ARENA_TIERS[0];
    const power = combatPower(o.stats, o.level);
    const chance = winChance(power, tier.power);
    const roll = Math.max(0, Math.min(0.9999, Number.isFinite(o.roll) ? o.roll : Math.random()));
    const win = roll < chance;
    const rounds = 3 + Math.round(Math.abs(power - tier.power) / Math.max(8, tier.power * 0.25));
    const hpLeftPct = win ? Math.max(8, Math.min(96, Math.round(20 + (o.rollFreeHp != null ? o.rollFreeHp : 0.55) * 60 + (power - tier.power) * 0.2))) : 0;
    const firstWin = !!(o.firstWin && win);
    const renown = win ? tier.renown * (firstWin ? ARENA_FIRST_WIN_FACTOR : 1) : 0;
    const xp = win ? tier.xp : Math.round(tier.xp * 0.25);
    return {
      win, power, enemyPower: tier.power, chance: +chance.toFixed(2), roll, renown, xp, firstWin,
      rounds, hpLeftPct,
      text: battleReport(win, power, tier.power, tier.foe, rounds, hpLeftPct),
    };
  }

  // ---------- Dungeon ----------
  const HARE_KEY_LEVEL = 10;
  const HARE_KEY_PITY = 20;
  const HARE_KEY_CHANCE = 0.12;
  function hareKeyRoll(opts) {
    const o = opts || {};
    const level = Math.max(1, Math.floor(Number(o.level) || 1));
    const pity = Math.max(0, Math.floor(Number(o.pity) || 0));
    if (level < HARE_KEY_LEVEL) return { key: false, pityNext: 0, guaranteed: false, eligible: false };
    const next = pity + 1;
    const roll = Math.max(0, Math.min(0.9999, Number.isFinite(o.roll) ? o.roll : Math.random()));
    const guaranteed = next >= HARE_KEY_PITY;
    const key = guaranteed || roll < HARE_KEY_CHANCE;
    return { key, pityNext: key ? 0 : next, guaranteed, eligible: true };
  }

  // Dungeon-Beute: die stärksten der 50 Ausrüstungsitems (Kraft = Angriff×2 + Verteidigung×1,5 + Tempo×0,8 + Ausdauer + Leben×0,35).
  const DUNGEON_BOSSES = [
    {
      id: "rottweiler", name: "Blutiger Rottweiler", level: 10, power: 104, xp: 260, renown: 10,
      drops: ["weisse-maske"], goods: { wolle: 4, trueffel: 2 }, desc: "Ein muskulöser Rottweiler mit Narbe und Stachelhalsband. Der Wächter der ersten Luke.",
    },
    {
      id: "wyvern", name: "Sumpfwyvern", level: 12, power: 126, xp: 360, renown: 14,
      drops: ["hammer"], goods: { feder: 4, goldhaar: 2 }, desc: "Eine schuppige Fantasiekreatur aus den Kanälen unter der Stadt. Schnell und giftig.",
    },
    {
      id: "knochenmagier", name: "Knochenmagier", level: 15, power: 148, xp: 500, renown: 20,
      drops: ["krone", "hexenhut"], goods: { goldhaar: 4, moos: 3 }, desc: "Ein untoter Zauberer, der Knochen tanzen lässt. Seine Schätze sind legendär.",
    },
    {
      id: "schattenfuerst", name: "Schattenfürst", level: 18, power: 165, xp: 700, renown: 30,
      drops: ["bratpfanne", "diadem"], goods: { goldhaar: 6, moos: 4, trueffel: 3 }, desc: "Der Herr der Dunkelheit unter Moosstadt. Der härteste Boss im Dungeon.",
    },
  ];
  function bossUnlocked(boss, level) {
    return !!boss && Math.max(1, Math.floor(Number(level) || 1)) >= boss.level;
  }
  function dungeonFight(opts) {
    const o = opts || {};
    const boss = o.boss || DUNGEON_BOSSES[0];
    if (!bossUnlocked(boss, o.level)) return { ok: false, reason: "level", text: "Diese Luke öffnet sich erst ab Stufe " + boss.level + "." };
    if ((Number(o.keys) || 0) < 1) return { ok: false, reason: "key", text: "Kein Dungeonschlüssel. Sammle bei den Hasen ab Stufe 10 Edelsteine – spätestens nach 20 Abgaben gibt es einen Schlüssel." };
    const power = combatPower(o.stats, o.level);
    const chance = winChance(power, boss.power);
    const roll = Math.max(0, Math.min(0.9999, Number.isFinite(o.roll) ? o.roll : Math.random()));
    const win = roll < chance;
    const firstWin = win && !o.alreadyBeaten;
    const rounds = 4 + Math.round(Math.abs(power - boss.power) / Math.max(8, boss.power * 0.22));
    const hpLeftPct = win ? Math.max(6, Math.min(94, Math.round(16 + (o.rollFreeHp != null ? o.rollFreeHp : 0.5) * 55 + (power - boss.power) * 0.2))) : 0;
    return {
      ok: true, win, power, enemyPower: boss.power, chance: +chance.toFixed(2), roll, firstWin,
      renown: win ? boss.renown : 0, xp: win ? boss.xp : Math.round(boss.xp * 0.2),
      drops: firstWin ? boss.drops.slice() : [],
      goods: win && !firstWin ? Object.assign({}, boss.goods) : {},
      rounds, hpLeftPct,
      text: win
        ? "Boss besiegt in " + rounds + " Runden! Kraft " + power + " gegen " + boss.power + ". " + (firstWin ? "Beute: " + boss.drops.join(", ") + ". " : "Die Beute ist schon geborgen, es gibt Waren und Erfahrung. ")
        : "Der Boss war zu stark (" + power + " gegen " + boss.power + "). Der Schlüssel ist verbraucht – stärke dein Tier und komm wieder.",
    };
  }

  // ---------- Roguelite-Run: Goldmünzen werden nur hier gefunden ----------
  // Runde 40: Eintritt frei. Münzen liegen im Run (Kämpfe, Elite, Boss, Ereignisse)
  // und werden am Ende auf das Goldkonto in der Stadt eingezahlt.
  const RUN_ENTRY_COST = 0;
  const RUN_COIN_DROPS = { normal: [1, 3], elite: [3, 6], boss: [8, 14], event: [2, 5] };
  function runCoinDrop(kind, roll) {
    const range = RUN_COIN_DROPS[kind] || RUN_COIN_DROPS.normal;
    const r = Math.max(0, Math.min(0.9999, Number.isFinite(roll) ? roll : Math.random()));
    const span = range[1] - range[0] + 1;
    return range[0] + Math.min(span - 1, Math.floor(r * span));
  }

  // ---------- Runde 47: Endlos-Run (Runden, Skalierung) und Kristalle ----------
  // Alle Formeln sind rein und nehmen die Runde n (1, 2, 3, …); k = n - 1.
  function runRoundN(n) {
    const v = Math.floor(Number(n) || 1);
    return Math.max(1, v);
  }
  function runRound2(v) {
    return Math.round(Number(v) * 100) / 100;
  }
  const RUN_ROUND_NAMES = ["Dämmerpfad", "Reifpfad", "Dämmerglut", "Frostnacht"];
  const RUN_BOSS_NAMES = ["Frostriese", "Reifriese", "Dämmerkoloss", "Nachtkoloss"];
  function runRoundName(n) {
    const nn = runRoundN(n);
    return nn <= RUN_ROUND_NAMES.length ? RUN_ROUND_NAMES[nn - 1] : "Tiefe " + nn;
  }
  function runBossName(n) {
    const nn = runRoundN(n);
    return nn <= RUN_BOSS_NAMES.length ? RUN_BOSS_NAMES[nn - 1] : "Frostkoloss · Tiefe " + nn;
  }
  function runRoundVariant(n) {
    const i = (runRoundN(n) - 1) % 4;
    return ["normal", "reif", "daemmer", "nacht"][i];
  }
  function runScaleEnemy(base, n) {
    const nn = runRoundN(n), k = nn - 1;
    const o = Object.assign({}, base || {});
    const b = base || {};
    o.hp = Math.round((b.hp || 0) * (1 + 0.38 * k + 0.02 * k * k));
    o.atk = Math.round((b.atk || 0) * (1 + 0.16 * k));
    o.every = Math.max(1.2, runRound2((b.every || 1) * (1 - 0.03 * k)));
    o.armor = (b.armor || 0) + Math.min(4, Math.floor(k / 2));
    if (b.thorns != null) o.thorns = Math.min(3, 1 + Math.floor(k / 3));
    if (b.healOnce) o.healAmount = 6 + 2 * k;
    if (b.enrageAt) o.enrageEvery = Math.max(1.35, runRound2(1.75 - 0.03 * k));
    if (b.phaseAt) o.phaseEvery = Math.max(1.5, runRound2(1.85 - 0.03 * k));
    o.renown = (b.renown || 0) + Math.floor(k / 2);
    return o;
  }
  function runCoinRange(kind, n) {
    const nn = runRoundN(n), k = nn - 1;
    const range = RUN_COIN_DROPS[kind] || RUN_COIN_DROPS.normal;
    const factor = 1 + 0.2 * k;
    const min = Math.max(1, Math.round(range[0] * factor));
    const max = Math.max(min, Math.round(range[1] * factor));
    return [min, max];
  }
  function runCoinDropScaled(kind, roll, n) {
    const range = runCoinRange(kind, n);
    const r = Math.max(0, Math.min(0.9999, Number.isFinite(roll) ? roll : Math.random()));
    const span = range[1] - range[0] + 1;
    return range[0] + Math.min(span - 1, Math.floor(r * span));
  }
  // kind: "normal" | "elite" | "boss" (Gesamt) | "bossBase" | "bossBonus"
  function runGemGain(opts, n) {
    const o = typeof opts === "string" ? { kind: opts } : (opts || {});
    const kind = o.kind || "normal";
    const nn = runRoundN(n), k = nn - 1;
    const bonus = Math.floor(k / 3);
    if (kind === "bossBase") return 6 + 2 * k;
    if (kind === "bossBonus") return 8 + k;
    if (kind === "boss") return (6 + 2 * k) + (8 + k);
    if (kind === "elite") return 1 + bonus;
    const roll = Number.isFinite(o.roll) ? o.roll : Math.random();
    return roll < 0.45 ? 1 + bonus : 0;
  }
  function runLootCount(kind, n, roll) {
    const nn = runRoundN(n), k = nn - 1;
    if (kind === "boss") return 3 + k;
    if (kind === "elite") return 2 + Math.floor(k / 2);
    const r = Math.max(0, Math.min(0.9999, Number.isFinite(roll) ? roll : Math.random()));
    return 1 + Math.floor(k / 3) + (r < Math.min(0.75, 0.45 + 0.05 * k) ? 1 : 0);
  }
  function runCrystalFirst(n) {
    return 1 + Math.floor((runRoundN(n) - 1) / 2);
  }
  function runCrystalChance(n) {
    return Math.min(0.6, 0.25 + 0.05 * (runRoundN(n) - 1));
  }
  function runCrystalBossExtra(n) {
    return 2 + Math.floor((runRoundN(n) - 1) / 3);
  }
  // flags: { firstInArea, elite, boss }
  function runCrystalDrop(flags, n, roll) {
    const f = flags || {};
    const nn = runRoundN(n), k = nn - 1;
    const r = Math.max(0, Math.min(0.9999, Number.isFinite(roll) ? roll : Math.random()));
    let c = f.firstInArea
      ? 1 + Math.floor(k / 2)
      : (r < Math.min(0.6, 0.25 + 0.05 * k) ? 1 : 0);
    if (f.elite && !f.firstInArea) c += 1;
    if (f.boss) c += 2 + Math.floor(k / 3);
    return c;
  }
  function runBossTimeBonus(timeLeft) {
    const t = Math.max(0, Number(timeLeft) || 0);
    return Math.min(240, t + 75);
  }
  // opts: { renownEarned, defeated, bossesDefeated, round }
  function runXpGain(opts) {
    const o = opts || {};
    const nn = runRoundN(o.round);
    const renown = Math.max(0, Number(o.renownEarned) || 0);
    const defeated = Math.max(0, Number(o.defeated) || 0);
    const bosses = Math.max(0, Number(o.bossesDefeated) || 0);
    return Math.max(10, Math.round(renown * 8 + defeated * 15 + (bosses > 0 ? 100 : 25) + 25 * (nn - 1)));
  }
  const RUN_CRYSTALS = [
    { id: "beeren", name: "Beerenkristall", area: "hain" },
    { id: "erz", name: "Erzkristall", area: "klamm" },
    { id: "moos", name: "Mooskristall", area: "forst" },
    { id: "eis", name: "Eiskristall", area: "frost" },
  ];
  function runCrystalName(id) {
    const c = RUN_CRYSTALS.find((x) => x.id === id);
    return c ? c.name : String(id || "");
  }

  // ---------- Besondere Items: 10 aus den 50 Ausrüstungsitems ----------
  // 4 im Laden (Gold, ab Stufe freigeschaltet), 6 nur als Dungeon-Beute.
  const SPECIAL_SHOP = [
    { gear: "wikingerhelm", level: 2, gold: 900 },
    { gear: "monokel", level: 4, gold: 1500 },
    { gear: "umhang-rot", level: 6, gold: 2400 },
    { gear: "piratenhut", level: 8, gold: 3600 },
  ];
  // Genau die 6 stärksten Artikel, die nicht im Laden verkauft werden (Top 10 insgesamt).
  const DUNGEON_ONLY_GEAR = ["krone", "bratpfanne", "weisse-maske", "hammer", "hexenhut", "diadem"];
  function specialShopItems() {
    return SPECIAL_SHOP.map((e) => Object.assign({ source: "shop" }, e));
  }

  // ---------- Ruhm-Umtausch (nur Rathaus): Ruhm gegen Waren, kein Gold ----------
  const RENOWN_EXCHANGE = { renown: 10, goods: { trueffel: 5, goldhaar: 3 } };
  function exchangeRenown(renown, times) {
    const have = Math.max(0, Math.floor(Number(renown) || 0));
    const n = Math.max(0, Math.floor(Number(times) || 0));
    const use = Math.min(have, n * RENOWN_EXCHANGE.renown);
    const count = Math.floor(use / RENOWN_EXCHANGE.renown);
    const goodsGain = {};
    if (count > 0) {
      for (const k of Object.keys(RENOWN_EXCHANGE.goods)) goodsGain[k] = RENOWN_EXCHANGE.goods[k] * count;
    }
    return { ok: count > 0, renownUsed: count * RENOWN_EXCHANGE.renown, goodsGain, count };
  }

  // ========================================================================
  // Runde 48: Endloser Run in Wellen, Pfade, Trefferchance, Tier-Level,
  // knappe Ökonomie, Forschung, Lager-Upgrade, Startwerte, Brutkasten.
  // Reine Regeln – alte R47-Exporte oben bleiben unverändert (Legacy).
  // ========================================================================
  function r48Round4(v) {
    return Math.round(Number(v) * 10000) / 10000;
  }

  // ---------- Pfade (Schwierigkeitsgrade, wie alternative Wege) ----------
  const RUN_AREA_IDS = ["hain", "klamm", "forst", "frost"];
  const RUN_PATHS = [
    { id: "daemmer", name: "Dämmerpfad", grade: 1, unlockBosses: 0, startLevel: 1, areaStart: 0, goldMult: 1.0, lootBonus: 0.00, gemBonus: 0, desc: "Der Einstieg: ruhige Gegner, kleine Belohnungen.", orderText: "Hain → Klamm → Forst → Frost" },
    { id: "reif", name: "Reifpfad", grade: 2, unlockBosses: 1, startLevel: 2, areaStart: 1, goldMult: 1.3, lootBonus: 0.10, gemBonus: 0, desc: "+1 Gegnerstufe, +30 % Gold, +10 % Beutechance.", orderText: "Klamm → Forst → Frost → Hain" },
    { id: "daemmerglut", name: "Dämmerglut", grade: 3, unlockBosses: 3, startLevel: 3, areaStart: 2, goldMult: 1.6, lootBonus: 0.20, gemBonus: 0, desc: "+2 Gegnerstufen, +60 % Gold, +20 % Beutechance.", orderText: "Forst → Frost → Hain → Klamm" },
    { id: "nacht", name: "Frostnacht", grade: 4, unlockBosses: 6, startLevel: 4, areaStart: 3, goldMult: 2.0, lootBonus: 0.30, gemBonus: 1, desc: "+3 Gegnerstufen, doppeltes Gold, +1 Boss-Edelstein.", orderText: "Frost → Hain → Klamm → Forst" },
  ];
  function runPath(id) {
    return RUN_PATHS.find((p) => p.id === id) || RUN_PATHS[0];
  }
  function runPathUnlocked(id, bossKills) {
    const p = RUN_PATHS.find((x) => x.id === id);
    if (!p) return false;
    const kills = Math.max(0, Math.floor(Number(bossKills) || 0));
    return kills >= p.unlockBosses;
  }
  function runPathsWithState(bossKills) {
    const kills = Math.max(0, Math.floor(Number(bossKills) || 0));
    return RUN_PATHS.map((p) => Object.assign({}, p, { unlocked: kills >= p.unlockBosses, remaining: Math.max(0, p.unlockBosses - kills) }));
  }

  // ---------- Wellen: 5 Kämpfe je Welle, der 5. ist der Boss ----------
  const RUN_WAVE_NODES = ["fight", "fight", "event", "fight", "fight", "boss"];
  const RUN_AREA_FOES = {
    hain: ["bramble", "frog", "bramble", "frog"],
    klamm: ["crab", "crab", "crabelite", "crab"],
    forst: ["crow", "crow", "warden", "crow"],
    frost: ["crowfrost", "crowfrost", "warden", "crowfrost"],
  };
  function runWaveN(wave) {
    return Math.max(1, Math.floor(Number(wave) || 1));
  }
  function runWaveAreaIndex(pathId, wave) {
    const p = runPath(pathId);
    return (p.areaStart + runWaveN(wave) - 1) % RUN_AREA_IDS.length;
  }
  function runWaveFoe(pathId, wave, fightInWave) {
    const f = Math.max(1, Math.min(5, Math.floor(Number(fightInWave) || 1)));
    if (f === 5) return "giant";
    const areaId = RUN_AREA_IDS[runWaveAreaIndex(pathId, wave)];
    return RUN_AREA_FOES[areaId][f - 1];
  }
  function runWavePlan(pathId, wave) {
    const p = runPath(pathId);
    const w = runWaveN(wave);
    const areaIndex = runWaveAreaIndex(p.id, w);
    const areaId = RUN_AREA_IDS[areaIndex];
    return {
      pathId: p.id, wave: w, areaIndex, areaId,
      foes: RUN_AREA_FOES[areaId].slice(), boss: "giant",
      bossName: runBossName(w), variant: runRoundVariant(w),
      enemyLevel: p.startLevel + w - 1, bossFightNo: w * 5,
    };
  }
  function runFightIsBoss(fightNo) {
    const f = Math.floor(Number(fightNo) || 0);
    return f > 0 && f % 5 === 0;
  }
  function runEnemyLevel(pathId, wave) {
    return runPath(pathId).startLevel + runWaveN(wave) - 1;
  }

  // ---------- Trefferchance, Genauigkeit, Ausweichen ----------
  const RUN_ENEMY_COMBAT = {
    bramble: { acc: 0.80, eva: 0.00 },
    frog: { acc: 0.80, eva: 0.03 },
    crab: { acc: 0.82, eva: 0.02 },
    crabelite: { acc: 0.85, eva: 0.03 },
    crow: { acc: 0.82, eva: 0.28 },
    warden: { acc: 0.80, eva: 0.05 },
    crowfrost: { acc: 0.85, eva: 0.30 },
    giant: { acc: 0.55, eva: 0.05 },
  };
  function runEnemyAccuracy(combat, level) {
    const c = combat || {};
    const d = Math.max(0, Math.floor(Number(level) || 1) - 1);
    return r48Round4(Math.min(0.92, (Number(c.acc) || 0) + Math.min(0.08, 0.01 * d)));
  }
  function runEnemyEvasion(combat, level) {
    const c = combat || {};
    const d = Math.max(0, Math.floor(Number(level) || 1) - 1);
    return r48Round4(Math.min(0.45, (Number(c.eva) || 0) + Math.min(0.04, 0.005 * d)));
  }
  function runHitChance(acc, eva) {
    const a = Number(acc) || 0, e = Number(eva) || 0;
    return r48Round4(Math.max(0.35, Math.min(0.98, a - e)));
  }
  function runEnemyHitChance(acc, eva) {
    const a = Number(acc) || 0, e = Number(eva) || 0;
    return r48Round4(Math.max(0.20, Math.min(0.95, a - e)));
  }
  function runScaleEnemyLevel(base, level) {
    const b = base || {};
    const l = Math.max(1, Math.floor(Number(level) || 1));
    const d = l - 1;
    const o = Object.assign({}, b);
    o.hp = Math.round((Number(b.hp) || 0) * (1 + 0.22 * d + 0.015 * d * d));
    o.atk = Math.round((Number(b.atk) || 0) * (1 + 0.09 * d));
    o.armor = (Number(b.armor) || 0) + Math.min(4, Math.floor(d / 2));
    o.acc = runEnemyAccuracy({ acc: b.acc, eva: b.eva }, l);
    o.eva = runEnemyEvasion({ acc: b.acc, eva: b.eva }, l);
    if (b.thorns != null) o.thorns = Math.min(3, 1 + Math.floor(d / 3));
    if (b.healOnce) o.healAmount = (Number(b.healAmount) || 6) + 2 * d;
    o.renown = (Number(b.renown) || 0) + Math.floor(d / 2);
    return o;
  }

  // ---------- Tiere: Basen, Level, Spezialitäten (Passives) ----------
  const ANIMAL_IDS = ["cow", "cat", "dog", "chicken", "sheep", "pig", "alpaca", "peacock", "horse", "mosscow", "tiger", "goat", "fox", "wolf", "owl", "otter", "turtle", "bat"];
  const ANIMAL_MAX_LEVEL = 10;
  const ANIMAL_XP_LEVELS = [0, 50, 130, 260, 430, 650, 920, 1240, 1620, 2060];
  const ANIMAL_COMBAT = {
    cow: { aim: 0.00, eva: 0.00 },
    cat: { aim: 0.14, eva: 0.06 },
    dog: { aim: 0.06, eva: 0.03 },
    chicken: { aim: -0.16, eva: 0.05 },
    sheep: { aim: 0.00, eva: 0.00 },
    pig: { aim: -0.04, eva: 0.00 },
    alpaca: { aim: 0.02, eva: 0.02 },
    peacock: { aim: -0.06, eva: 0.07 },
    horse: { aim: -0.08, eva: 0.05 },
    mosscow: { aim: 0.02, eva: -0.02 },
    tiger: { aim: 0.04, eva: 0.04 },
    goat: { aim: 0.06, eva: 0.03 },
    fox: { aim: 0.10, eva: 0.06 },
    wolf: { aim: 0.05, eva: 0.02 },
    owl: { aim: 0.04, eva: 0.04 },
    otter: { aim: 0.02, eva: 0.07 },
    turtle: { aim: -0.04, eva: -0.02 },
    bat: { aim: 0.06, eva: 0.09 },
  };
  function animalXpForLevel(level) {
    const l = Math.max(1, Math.min(ANIMAL_MAX_LEVEL, Math.floor(Number(level) || 1)));
    return ANIMAL_XP_LEVELS[l - 1];
  }
  function animalLevelFromXp(xp) {
    const v = Math.max(0, Math.floor(Number(xp) || 0));
    let l = 1;
    while (l < ANIMAL_MAX_LEVEL && v >= ANIMAL_XP_LEVELS[l]) l++;
    return l;
  }
  function animalXpInfo(xp) {
    const v = Math.max(0, Math.floor(Number(xp) || 0));
    const level = animalLevelFromXp(v);
    const base = animalXpForLevel(level);
    const isMax = level >= ANIMAL_MAX_LEVEL;
    const next = isMax ? base : animalXpForLevel(level + 1);
    const into = Math.max(0, v - base);
    const need = isMax ? 0 : Math.max(1, next - base);
    const pct = isMax ? 100 : Math.max(0, Math.min(100, Math.round((into / need) * 100)));
    return { level, xp: v, base, next, into, need, pct, max: ANIMAL_MAX_LEVEL };
  }
  function addAnimalXp(xp, gain) {
    const before = Math.max(0, Math.floor(Number(xp) || 0));
    const after = before + Math.max(0, Math.floor(Number(gain) || 0));
    const levelBefore = animalLevelFromXp(before);
    const levelAfter = animalLevelFromXp(after);
    return { xp: after, levelBefore, levelAfter, levelsGained: levelAfter - levelBefore };
  }
  function animalLevelBonus(level) {
    const l = Math.max(1, Math.min(ANIMAL_MAX_LEVEL, Math.floor(Number(level) || 1)));
    const k = l - 1;
    return { hpMult: r48Round4(1 + 0.035 * k), dmgMult: r48Round4(1 + 0.025 * k), aim: r48Round4(0.01 * k), eva: r48Round4(0.004 * k) };
  }
  function runPlayerAccuracy(opts) {
    const o = opts || {};
    const sp = Math.max(0, Number(o.speed) || 0);
    const cm = ANIMAL_COMBAT[o.animalId] || { aim: 0, eva: 0 };
    const l = Math.max(1, Math.min(ANIMAL_MAX_LEVEL, Math.floor(Number(o.animalLevel) || 1)));
    return r48Round4(0.72 + 0.025 * sp + cm.aim + 0.01 * (l - 1) + (Number(o.bonusAim) || 0));
  }
  function runPlayerEvasion(opts) {
    const o = opts || {};
    const sp = Math.max(0, Number(o.speed) || 0);
    const cm = ANIMAL_COMBAT[o.animalId] || { aim: 0, eva: 0 };
    const l = Math.max(1, Math.min(ANIMAL_MAX_LEVEL, Math.floor(Number(o.animalLevel) || 1)));
    const v = 0.012 * sp + cm.eva + 0.004 * (l - 1) + (Number(o.evaFlat) || 0) + (Number(o.bonusEva) || 0);
    return r48Round4(Math.min(0.45, Math.max(0, v)));
  }
  const ANIMAL_SPECIALTIES = {
    cat: { name: "Luchtaugen", stages: [
      { level: 1, text: "Luchtaugen: +14 % Genauigkeit – trifft präzise, obwohl sie schnell ist.", mods: {} },
      { level: 3, text: "Krallenblick: Katzenkrallen +25 % Schaden.", mods: { specialMult: 1.25 } },
      { level: 6, text: "Beuteinstinkt: +15 % Chance auf +1 Beutestück.", mods: { specialMult: 1.25, extraLootChance: 0.15 } },
    ] },
    dog: { name: "Wachsam", stages: [
      { level: 1, text: "Wachsam: Der erste Treffer je Kampf macht 30 % weniger Schaden.", mods: { firstHitReduce: 0.30 } },
      { level: 3, text: "Spürnase: +10 % Gold aus Kämpfen.", mods: { firstHitReduce: 0.30, goldMult: 1.10 } },
      { level: 6, text: "Beschützer: +6 Schild zu Kampfbeginn.", mods: { firstHitReduce: 0.30, goldMult: 1.10, startShield: 6 } },
    ] },
    chicken: { name: "Bruthenne", stages: [
      { level: 1, text: "Bruthenne: Brutkasten −10 % Brutzeit, solange das Huhn auf dem Hof ist.", mods: { incubatorSpeed: 0.10 } },
      { level: 3, text: "Bruthenne: Brutkasten −25 % Brutzeit, solange das Huhn auf dem Hof ist.", mods: { incubatorSpeed: 0.25 } },
      { level: 6, text: "Bruthenne: Brutkasten −40 % Brutzeit; jedes geschlüpfte Ei gibt +1 Feder.", mods: { incubatorSpeed: 0.40, hatchFeder: 1 } },
    ] },
    pig: { name: "Wühltruhe", stages: [
      { level: 1, text: "Wühltruhe: Fundkiste und Wunsch bringen +1 Beute-Stück.", mods: { eventLootBonus: 1 } },
      { level: 3, text: "Glücksschwein: +10 % Gold aus Kämpfen (und Fundkiste/Wunsch +1 Beute).", mods: { eventLootBonus: 1, goldMult: 1.10 } },
      { level: 6, text: "Trüffelnase: Elite- und Boss-Beute +1 Stück.", mods: { eventLootBonus: 1, goldMult: 1.10, eliteLootBonus: 1 } },
    ] },
    cow: { name: "Sanftmütig", stages: [
      { level: 1, text: "Sanftmütig: Heilt nach jedem Sieg 5 % Leben.", mods: { healOnWin: 0.05 } },
      { level: 3, text: "Sanftmütig: Heilt nach jedem Sieg 10 % Leben.", mods: { healOnWin: 0.10 } },
      { level: 6, text: "Standhaft: Heilt nach jedem Sieg 10 % Leben und +10 % max. Leben im Run.", mods: { healOnWin: 0.10, hpMult: 1.10 } },
    ] },
    sheep: { name: "Wollkleid", stages: [
      { level: 1, text: "Wollkleid: 4 Schild zu Kampfbeginn.", mods: { startShield: 4 } },
      { level: 3, text: "Wollkleid: 9 Schild zu Kampfbeginn.", mods: { startShield: 9 } },
      { level: 6, text: "Wollkleid: 14 Schild zu Kampfbeginn.", mods: { startShield: 14 } },
    ] },
    alpaca: { name: "Weiche Wolle", stages: [
      { level: 1, text: "Weiche Wolle: Heilung +25 %.", mods: { healMult: 1.25 } },
      { level: 3, text: "Alpaka-Wut schwächt den Gegner 8 s.", mods: { healMult: 1.25, weakenSec: 8 } },
      { level: 6, text: "Weiche Wolle: Ausweichen +5 % (Heilung +25 %, Alpaka-Wut 8 s).", mods: { healMult: 1.25, weakenSec: 8, evaFlat: 0.05 } },
    ] },
    peacock: { name: "Glanzgefieder", stages: [
      { level: 1, text: "Glanzgefieder: Elite-Gegner lassen mit 15 % Chance 1 Edelstein fallen.", mods: { eliteGemChance: 0.15 } },
      { level: 3, text: "Glanzgefieder: Elite-Gegner lassen mit 25 % Chance 1 Edelstein fallen.", mods: { eliteGemChance: 0.25 } },
      { level: 6, text: "Glanzgefieder: Elite 25 % Edelstein-Chance und Bosse geben +1 Edelstein.", mods: { eliteGemChance: 0.25, bossGemBonus: 1 } },
    ] },
    horse: { name: "Sturmgalopp", stages: [
      { level: 1, text: "Sturmgalopp: Reisezeit −20 %, Ausweichen +3 %.", mods: { travelMult: 0.8, evaFlat: 0.03 } },
      { level: 3, text: "Sturmgalopp: Reisezeit −40 %, Ausweichen +6 %.", mods: { travelMult: 0.6, evaFlat: 0.06 } },
      { level: 6, text: "Sturmgalopp: Reisezeit −40 %, Ausweichen +6 %, der Spezialangriff trifft immer.", mods: { travelMult: 0.6, evaFlat: 0.06, specialAlwaysHit: true } },
    ] },
    mosscow: { name: "Mooshemd", stages: [
      { level: 1, text: "Mooshemd: Jeder Treffer richtet 1 Schaden weniger an; wuchtig: +15 % Schaden.", mods: { flatReduce: 1, dmgMult: 1.15 } },
      { level: 3, text: "Mooshemd: −2 Schaden je Treffer; wuchtig: +25 % Schaden.", mods: { flatReduce: 2, dmgMult: 1.25 } },
      { level: 6, text: "Mooshemd: −3 Schaden je Treffer; wuchtig: +35 % Schaden.", mods: { flatReduce: 3, dmgMult: 1.35 } },
    ] },
    tiger: { name: "Raubtier", stages: [
      { level: 1, text: "Raubtier: +20 % Schaden gegen Gegner unter 35 % Leben.", mods: { executeBonus: 0.20, executeBelow: 0.35 } },
      { level: 3, text: "Raubtier: +30 % Schaden gegen Gegner unter 50 % Leben.", mods: { executeBonus: 0.30, executeBelow: 0.50 } },
      { level: 6, text: "Raubtier: +30 % Schaden unter 50 % Leben und Ausweichen +5 %.", mods: { executeBonus: 0.30, executeBelow: 0.50, evaFlat: 0.05 } },
    ] },
    goat: { name: "Kletterkünstler", stages: [
      { level: 1, text: "Kletterkünstler: Ignoriert 1 Rüstung des Gegners.", mods: { armorPierce: 1 } },
      { level: 3, text: "Kletterkünstler: Ignoriert 2 Rüstung des Gegners.", mods: { armorPierce: 2 } },
      { level: 6, text: "Kopfstoß durchbricht die Rüstung ganz und macht +15 % Schaden gegen Bosse.", mods: { armorPierce: 99, bossMult: 1.15 } },
    ] },
    // Runde 55: Spezialitäten der neu entdeckten Arten
    fox: { name: "Spürsinn", stages: [
      { level: 1, text: "Spürsinn: +8 % Chance auf +1 Beutestück.", mods: { extraLootChance: 0.08 } },
      { level: 3, text: "Spürsinn: +14 % Chance auf +1 Beutestück.", mods: { extraLootChance: 0.14 } },
      { level: 6, text: "Spürsinn: +14 % Chance auf +1 Beutestück und +6 % Gold aus Kämpfen.", mods: { extraLootChance: 0.14, goldMult: 1.06 } },
    ] },
    wolf: { name: "Jägerinstinkt", stages: [
      { level: 1, text: "Jägerinstinkt: +6 % Schaden im Run.", mods: { dmgMult: 1.06 } },
      { level: 3, text: "Jägerinstinkt: +12 % Schaden im Run.", mods: { dmgMult: 1.12 } },
      { level: 6, text: "Jägerinstinkt: +12 % Schaden im Run und +10 % Gold aus Kämpfen.", mods: { dmgMult: 1.12, goldMult: 1.10 } },
    ] },
    owl: { name: "Nachtschlau", stages: [
      { level: 1, text: "Nachtschlau: +15 % Tier-XP im Run.", mods: { xpMult: 1.15 } },
      { level: 3, text: "Nachtschlau: +25 % Tier-XP und +2 % Ausweichen.", mods: { xpMult: 1.25, evaFlat: 0.02 } },
      { level: 6, text: "Nachtschlau: +35 % Tier-XP, +2 % Ausweichen und 4 Schild zu Kampfbeginn.", mods: { xpMult: 1.35, evaFlat: 0.02, startShield: 4 } },
    ] },
    otter: { name: "Flinke Pfote", stages: [
      { level: 1, text: "Flinke Pfote: Ausweichen +3 %.", mods: { evaFlat: 0.03 } },
      { level: 3, text: "Flinke Pfote: Ausweichen +5 %.", mods: { evaFlat: 0.05 } },
      { level: 6, text: "Flinke Pfote: Ausweichen +7 % und +10 % Gold aus Kämpfen.", mods: { evaFlat: 0.07, goldMult: 1.10 } },
    ] },
    turtle: { name: "Panzerhaut", stages: [
      { level: 1, text: "Panzerhaut: Jeder Treffer richtet 1 Schaden weniger an; 4 Schild zu Kampfbeginn.", mods: { flatReduce: 1, startShield: 4 } },
      { level: 3, text: "Panzerhaut: −2 Schaden je Treffer; 8 Schild zu Kampfbeginn.", mods: { flatReduce: 2, startShield: 8 } },
      { level: 6, text: "Panzerhaut: −3 Schaden je Treffer; 12 Schild zu Kampfbeginn und +8 % max. Leben.", mods: { flatReduce: 3, startShield: 12, hpMult: 1.08 } },
    ] },
    bat: { name: "Echoortung", stages: [
      { level: 1, text: "Echoortung: Ausweichen +4 %.", mods: { evaFlat: 0.04 } },
      { level: 3, text: "Echoortung: Ausweichen +6 %.", mods: { evaFlat: 0.06 } },
      { level: 6, text: "Echoortung: Ausweichen +8 %; der Spezialangriff trifft immer.", mods: { evaFlat: 0.08, specialAlwaysHit: true } },
    ] },
  };
  function animalSpecialty(id, level) {
    const def = ANIMAL_SPECIALTIES[id];
    const l = Math.max(1, Math.min(ANIMAL_MAX_LEVEL, Math.floor(Number(level) || 1)));
    const stage = l >= 6 ? 3 : l >= 3 ? 2 : 1;
    if (!def) return { id, name: "", stage, stageLevel: 1, text: "", mods: {}, next: null, stages: [] };
    const cur = def.stages[stage - 1];
    const nx = stage < 3 ? def.stages[stage] : null;
    return {
      id, name: def.name, stage, stageLevel: cur.level, text: cur.text, mods: Object.assign({}, cur.mods),
      next: nx ? { level: nx.level, text: nx.text } : null, stages: def.stages,
    };
  }

  // Runde 55: Tier-Entdeckungen und Hof-Auren (Passivboni aller Tiere auf dem Hof)
  const ANIMAL_DISCOVERY = {
    fox: { trigger: "runFinish", need: 1, area: "Wildpfad" },
    wolf: { trigger: "dungeonWin", need: 1, area: "Dungeon" },
    owl: { trigger: "npcSpeakerTalk", need: 3, area: "NPC" },
    otter: { trigger: "fishCatch", need: 1, area: "Angeln" },
    turtle: { trigger: "fishCatch", need: 5, area: "Angeln" },
    bat: { trigger: "dungeonWin", need: 3, area: "Dungeon" },
  };
  function isDiscoveryAnimal(id) {
    return Object.prototype.hasOwnProperty.call(ANIMAL_DISCOVERY, id);
  }
  /** Which discovery animals a counter unlocks: trigger = runFinish | dungeonWin | npcSpeakerTalk | fishCatch. */
  function discoveryUnlocks(trigger, count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    const out = [];
    for (const id of Object.keys(ANIMAL_DISCOVERY)) {
      const rule = ANIMAL_DISCOVERY[id];
      if (rule.trigger === trigger && n >= rule.need) out.push(id);
    }
    return out;
  }
  function ownedAuraBonus(ids) {
    const has = (id) => Array.isArray(ids) && ids.indexOf(id) !== -1;
    return {
      workExtraChance: has("fox") ? 0.10 : 0,
      animalXpMult: has("owl") ? 1.10 : 1,
      fishingExtra: has("otter") ? 1 : 0,
      runDamageTakenMult: has("turtle") ? 0.90 : 1,
      runDamageDealtMult: has("wolf") ? 1.08 : 1,
      runEvasionBonus: has("bat") ? 0.05 : 0,
    };
  }

  // ---------- Beute, Gold, Edelsteine, XP (knapp) ----------
  const RUN_AREA_LOOT = {
    hain: ["stock", "wolle"],
    klamm: ["milch", "ziegenmilch", "fundstueck"],
    forst: ["feder", "moos", "feinwolle"],
    frost: ["trueffel", "maehne", "goldhaar"],
  };
  function runAreaLoot(areaId) {
    return (RUN_AREA_LOOT[areaId] || RUN_AREA_LOOT.hain).slice();
  }
  const RUN_GOLD_RANGES = { normal: [1, 3], elite: [3, 6], boss: [12, 18], event: [0, 2] };
  function runLootAmount(opts) {
    const o = opts || {};
    const kind = o.kind === "elite" || o.kind === "boss" ? o.kind : "normal";
    const level = Math.max(1, Math.floor(Number(o.level) || 1));
    const d = level - 1;
    let n = kind === "boss" ? 3 : kind === "elite" ? 2 : 1;
    const b = Math.max(0, Number(o.lootBonus) || 0) + (kind === "elite" ? 0.20 : 0) + Math.min(0.30, 0.05 * Math.floor(d / 2));
    const r = Math.max(0, Math.min(0.9999, Number.isFinite(o.roll) ? o.roll : Math.random()));
    if (r < Math.min(0.9, b)) n += 1;
    if (kind === "boss") n += Math.floor(d / 3);
    if ((kind === "elite" || kind === "boss") && Number(o.eliteLootBonus) > 0) n += Math.floor(Number(o.eliteLootBonus));
    return n;
  }
  function runGoldMult(opts) {
    const o = opts || {};
    const p = runPath(o.pathId);
    const res = Math.max(0, Math.min(RESEARCH_MAX, Math.floor(Number(o.researchGold) || 0)));
    const am = Number(o.animalGoldMult) > 0 ? Number(o.animalGoldMult) : 1;
    const gm = Number(o.gearGoldMult) > 0 ? Number(o.gearGoldMult) : 1;
    return r48Round4(p.goldMult * (1 + 0.15 * res) * am * gm);
  }
  function runGoldAmount(opts) {
    const o = opts || {};
    const kind = RUN_GOLD_RANGES[o.kind] ? o.kind : "normal";
    const range = RUN_GOLD_RANGES[kind];
    const level = Math.max(1, Math.floor(Number(o.level) || 1));
    const mult = Number.isFinite(Number(o.goldMult)) && Number(o.goldMult) > 0 ? Number(o.goldMult) : 1;
    const r = Math.max(0, Math.min(0.9999, Number.isFinite(o.roll) ? o.roll : Math.random()));
    const span = range[1] - range[0] + 1;
    const base = range[0] + Math.min(span - 1, Math.floor(r * span));
    const v = Math.round(base * (1 + 0.20 * (level - 1)) * mult);
    return kind === "event" ? Math.max(0, v) : Math.max(1, v);
  }
  function runBossGems(opts) {
    const o = opts || {};
    const level = Math.max(1, Math.floor(Number(o.level) || 1));
    const p = runPath(o.pathId);
    const res = Math.max(0, Math.min(RESEARCH_MAX, Math.floor(Number(o.researchGems) || 0)));
    const extra = Math.max(0, Math.floor(Number(o.extra) || 0));
    return 2 + Math.floor((level - 1) / 2) + (p.gemBonus || 0) + res + extra;
  }
  function runPlayerXp(opts) {
    const o = opts || {};
    const level = Math.max(1, Math.floor(Number(o.level) || 1));
    const renown = Math.max(0, Number(o.renown) || 0);
    const defeated = Math.max(0, Number(o.defeated) || 0);
    const bosses = Math.max(0, Number(o.bosses) || 0);
    return Math.max(8, Math.round(renown * 6 + defeated * 10 + bosses * 30 + 15 * (level - 1)));
  }
  function runAnimalXpGain(kind, level) {
    const l = Math.max(1, Math.floor(Number(level) || 1));
    if (kind === "boss") return 25 + 6 * l;
    if (kind === "elite") return 10 + 3 * l;
    return 6 + 2 * l;
  }
  const GEAR_RUN_BONUS = {
    handtasche: { lootChance: 0.10, text: "Sammlertasche: +10 % Chance auf +1 Beutestück." },
    buch: { goldMult: 1.10, text: "Wälzer: +10 % Gold aus Kämpfen." },
  };

  // ---------- Forschung (Rathaus): 3 Linien, je max. 3 Stufen ----------
  const RESEARCH_MAX = 3;
  const RESEARCH_LINES = [
    { id: "loot", name: "Beutekunde", max: 3,
      effectText(level) { return "+" + (8 * (Number(level) || 0)) + " Prozentpunkte Chance auf +1 Beutestück"; },
      costs: [
        { gold: 30, goods: { stock: 2, wolle: 1 } },
        { gold: 90, goods: { wolle: 4, moos: 2 } },
        { gold: 200, goods: { moos: 4, feinwolle: 2 } },
      ] },
    { id: "gold", name: "Münzkunde", max: 3,
      effectText(level) { return "+" + (15 * (Number(level) || 0)) + " % Gold aus Runs"; },
      costs: [
        { gold: 40, goods: { stock: 3 } },
        { gold: 120, goods: { milch: 3, ziegenmilch: 2 } },
        { gold: 260, goods: { feinwolle: 3, trueffel: 2 } },
      ] },
    { id: "gems", name: "Glücksblick", max: 3,
      effectText(level) { const n = Number(level) || 0; return "+" + n + " Boss-Edelstein" + (n === 1 ? "" : "e") + " pro Boss"; },
      costs: [
        { gold: 60, goods: { wolle: 2, feder: 1 } },
        { gold: 150, goods: { moos: 2, feder: 2, goldhaar: 1 } },
        { gold: 350, goods: { goldhaar: 2, maehne: 2, trueffel: 2 } },
      ] },
  ];
  function emptyResearch() {
    return { loot: 0, gold: 0, gems: 0 };
  }
  function researchCost(lineId, currentLevel) {
    const line = RESEARCH_LINES.find((l) => l.id === lineId);
    if (!line) return null;
    const lvl = Math.max(0, Math.floor(Number(currentLevel) || 0));
    if (lvl >= RESEARCH_MAX) return null;
    const c = line.costs[lvl];
    return { gold: c.gold, goods: Object.assign({}, c.goods) };
  }
  function researchBonus(research) {
    const r = research || {};
    const loot = Math.max(0, Math.min(RESEARCH_MAX, Math.floor(Number(r.loot) || 0)));
    const gold = Math.max(0, Math.min(RESEARCH_MAX, Math.floor(Number(r.gold) || 0)));
    const gems = Math.max(0, Math.min(RESEARCH_MAX, Math.floor(Number(r.gems) || 0)));
    return { lootChance: r48Round4(0.08 * loot), goldMult: r48Round4(1 + 0.15 * gold), bossGemBonus: gems };
  }

  // ---------- Lagerstufe (Haus): 10 Stufen, Bauzeit, Edelstein-Abkürzung ----------
  const STORAGE_LEVELS = 10;
  const STORAGE_BUILD_MINUTES = [2, 5, 10, 20, 40, 60, 120, 180, 240];
  function storageCapacityFor(level) {
    const l = Math.max(1, Math.min(STORAGE_LEVELS, Math.floor(Number(level) || 1)));
    return 40 * l;
  }
  function storageUpgradeCost(level) {
    const l = Math.floor(Number(level) || 0);
    if (l < 1 || l >= STORAGE_LEVELS) return null;
    return { holz: 30 * l, stein: 25 * l, erz: 10 * l };
  }
  function storageUpgradeMinutes(level) {
    const l = Math.floor(Number(level) || 0);
    if (l < 1 || l >= STORAGE_LEVELS) return 0;
    return STORAGE_BUILD_MINUTES[l - 1];
  }
  function storageSkipGems(remainingMs) {
    const ms = Number(remainingMs);
    if (!Number.isFinite(ms) || ms <= 0) return 0;
    return Math.max(1, Math.ceil(ms / 600000));
  }

  // ---------- Startwerte & Brutkasten ----------
  const START_DEFAULTS = {
    gold: 0, gems: 0, xp: 0, animals: ["cat", "chicken"], favorite: null, storageLevel: 1,
    research: { loot: 0, gold: 0, gems: 0 },
  };
  const EGG_HATCH_REWARDS = {
    winter: { name: "Winterei", xp: 20, goods: { feder: 1 } },
    glueck: { name: "Glücksei", xp: 20, goods: { ei: 1 } },
    wunder: { name: "Wunderei", xp: 20, goods: { moos: 1 } },
  };
  function eggHatchReward(eggId) {
    const r = EGG_HATCH_REWARDS[eggId];
    return r ? { name: r.name, xp: r.xp, goods: Object.assign({}, r.goods) } : { name: String(eggId || ""), xp: 20, goods: {} };
  }
  function incubatorHatchSeconds(baseSec, bonus) {
    const base = Math.max(1, Number(baseSec) || 25);
    const b = Math.max(0, Math.min(0.9, Number(bonus) || 0));
    return Math.max(1, Math.round(base * (1 - b)));
  }

  function fmt(n) {
    const v = Math.round(Number(n) || 0);
    try {
      return v.toLocaleString("de-DE");
    } catch (e) {
      return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
  }

  root.MoosProgression = {
    TEST_STOCK, DEFAULT_GOLD, DEFAULT_GEMS,
    LEVEL_XP, xpForLevel, levelFromXp, addXp, xpProgress,
    RARITY_PRICE, RARITY_NAME, animalPrice, gearGoldPrice, eggGoldPrice, INCUBATOR_GOLD,
    PRODUCT_PRICES, PRODUCT_NAMES, SUBSTITUTE_RATE, substituteFor, productPrice, productName, ORDER_PRODUCTS, orderFor,
    TRADES, tradeFor, applyTrade,
    ARENA_TIERS, ARENA_FIRST_WIN_FACTOR, combatPower, winChance, arenaFight,
    HARE_KEY_LEVEL, HARE_KEY_PITY, HARE_KEY_CHANCE, hareKeyRoll,
    DUNGEON_BOSSES, bossUnlocked, dungeonFight,
    RUN_ENTRY_COST, RUN_COIN_DROPS, runCoinDrop,
    RUN_ROUND_NAMES, RUN_BOSS_NAMES, runRoundName, runBossName, runRoundVariant, runScaleEnemy,
    runCoinRange, runCoinDropScaled, runGemGain, runLootCount,
    runCrystalFirst, runCrystalChance, runCrystalBossExtra, runCrystalDrop, runBossTimeBonus, runXpGain,
    RUN_CRYSTALS, runCrystalName,
    SPECIAL_SHOP, DUNGEON_ONLY_GEAR, specialShopItems,
    RENOWN_EXCHANGE, exchangeRenown,
    // Runde 48
    RUN_AREA_IDS, RUN_PATHS, runPath, runPathUnlocked, runPathsWithState,
    RUN_WAVE_NODES, RUN_AREA_FOES, runWaveAreaIndex, runWaveFoe, runWavePlan, runFightIsBoss, runEnemyLevel,
    RUN_ENEMY_COMBAT, runScaleEnemyLevel, runHitChance, runEnemyHitChance, runEnemyAccuracy, runEnemyEvasion,
    runPlayerAccuracy, runPlayerEvasion,
    RUN_AREA_LOOT, runAreaLoot, RUN_GOLD_RANGES, runLootAmount, runGoldMult, runGoldAmount, runBossGems,
    runPlayerXp, runAnimalXpGain, GEAR_RUN_BONUS,
    RESEARCH_LINES, RESEARCH_MAX, researchCost, researchBonus, emptyResearch,
    ANIMAL_IDS, ANIMAL_MAX_LEVEL, ANIMAL_XP_LEVELS, animalXpForLevel, animalLevelFromXp, animalXpInfo, addAnimalXp,
    ANIMAL_COMBAT, ANIMAL_SPECIALTIES, animalSpecialty, animalLevelBonus,
    ANIMAL_DISCOVERY, isDiscoveryAnimal, discoveryUnlocks, ownedAuraBonus,
    START_DEFAULTS, STORAGE_LEVELS, STORAGE_BUILD_MINUTES, storageCapacityFor, storageUpgradeCost, storageUpgradeMinutes, storageSkipGems,
    EGG_HATCH_REWARDS, eggHatchReward, incubatorHatchSeconds,
    fmt,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
