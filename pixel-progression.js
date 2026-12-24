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
    fmt,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
