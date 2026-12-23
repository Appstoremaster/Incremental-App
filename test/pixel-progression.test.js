import { describe, test, expect } from "bun:test";
import { EQUIPMENT_ITEMS } from "../tools/pixel-equipment.mjs";
await import("../pixel-progression.js");
const P = globalThis.MoosProgression;

const TIGER = { attack: 10, defense: 7, health: 84, speed: 9, stamina: 8 };
const GEAR_FX = {
  "weisse-maske": { attack: 2, defense: 1, health: -2 },
  "krone": { attack: 2, defense: 2, speed: -2 },
  "bratpfanne": { defense: 2, attack: 2, speed: -2 },
  "wikingerhelm": { attack: 2, defense: 1, speed: -1 },
  "monokel": { attack: 2, stamina: 1, speed: -1 },
  "umhang-rot": { attack: 2, defense: 1, speed: -1 },
  "piratenhut": { attack: 2, stamina: 1, defense: -1 },
  "hammer": { attack: 2, defense: 1, speed: -2 },
  "hexenhut": { attack: 2, defense: 1, stamina: -2 },
  "diadem": { attack: 2, defense: 1, stamina: -2 },
};
function withGear(base, ids) {
  const st = { ...base };
  for (const id of ids) for (const [k, v] of Object.entries(GEAR_FX[id] || {})) st[k] = (st[k] || 0) + v;
  return st;
}

describe("Runde 39: Langzeitspielwert im Pixel-Prototyp", () => {
  test("Testzustand: 999.000 von allem und Preise für jedes Tier", () => {
    expect(P.TEST_STOCK).toBe(999000);
    expect(P.DEFAULT_GOLD).toBe(999000);
    expect(P.DEFAULT_GEMS).toBe(999000);
    for (const r of ["common", "rare", "epic", "legendary"]) {
      expect(P.RARITY_PRICE[r]).toBeGreaterThan(0);
    }
    expect(P.animalPrice({ rarity: "legendary" })).toBeGreaterThan(P.animalPrice({ rarity: "common" }));
    expect(P.gearGoldPrice({ price: 2 })).toBe(600);
    expect(P.eggGoldPrice({ price: 1 })).toBe(250);
    expect(P.INCUBATOR_GOLD).toBeGreaterThan(0);
  });

  test("Levelsystem: Schwellen, Aufstieg und Fortschritt", () => {
    expect(P.levelFromXp(0)).toBe(1);
    expect(P.levelFromXp(119)).toBe(1);
    expect(P.levelFromXp(120)).toBe(2);
    expect(P.levelFromXp(2700)).toBe(10);
    let r = P.addXp(0, 130);
    expect(r.levelBefore).toBe(1);
    expect(r.levelAfter).toBe(2);
    expect(r.levelsGained).toBe(1);
    const prog = P.xpProgress(300);
    expect(prog.level).toBe(3);
    expect(prog.pct).toBe(0);
    expect(P.xpForLevel(25)).toBeGreaterThan(P.xpForLevel(20));
    expect(P.levelFromXp(P.xpForLevel(20))).toBe(20);
  });

  test("Arena-Stufen schalten mit der Zeit (Spielerstufe) frei", () => {
    const levels = P.ARENA_TIERS.map((t) => t.level);
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeGreaterThan(levels[i - 1]);
    expect(P.ARENA_TIERS.at(-1).level).toBeGreaterThanOrEqual(10);
    for (const t of P.ARENA_TIERS) {
      expect(t.renown).toBeGreaterThan(0);
      expect(t.xp).toBeGreaterThan(0);
    }
  });

  test("Arena-Kampf: stärkere Tiere gewinnen, Erstsiege geben doppelten Ruhm, kein Gold/Gems", () => {
    const tier = P.ARENA_TIERS[0];
    const strong = P.arenaFight({ stats: TIGER, level: 10, tier, roll: 0.01, firstWin: true });
    expect(strong.win).toBe(true);
    expect(strong.renown).toBe(tier.renown * 2);
    expect(strong.gold).toBeUndefined();
    expect(strong.gems).toBeUndefined();
    const weak = { attack: 1, defense: 1, health: 10, speed: 1, stamina: 1 };
    const loss = P.arenaFight({ stats: weak, level: 1, tier, roll: 0.99, firstWin: true });
    expect(loss.win).toBe(false);
    expect(loss.renown).toBe(0);
    expect(loss.xp).toBeGreaterThan(0);
    const repeat = P.arenaFight({ stats: TIGER, level: 10, tier, roll: 0.01, firstWin: false });
    expect(repeat.renown).toBe(tier.renown);
    // Kraft steigt mit Stufe und Ausrüstung
    expect(P.combatPower(TIGER, 10)).toBeGreaterThan(P.combatPower(TIGER, 1));
    expect(P.combatPower(withGear(TIGER, ["krone"]), 10)).toBeGreaterThan(P.combatPower(TIGER, 10));
  });

  test("Dungeon: Level-Gate, Schlüsselpflicht, Boss-Beute und stärkste Items", () => {
    const boss = P.DUNGEON_BOSSES[0];
    expect(P.dungeonFight({ boss, stats: TIGER, level: 5, keys: 3, roll: 0.01 }).reason).toBe("level");
    expect(P.dungeonFight({ boss, stats: TIGER, level: 10, keys: 0, roll: 0.01 }).reason).toBe("key");
    const win = P.dungeonFight({ boss, stats: TIGER, level: 10, keys: 1, roll: 0.01, alreadyBeaten: false });
    expect(win.ok).toBe(true);
    expect(win.win).toBe(true);
    expect(win.drops.length).toBeGreaterThan(0);
    expect(win.gold).toBeGreaterThan(0);
    const again = P.dungeonFight({ boss, stats: TIGER, level: 10, keys: 1, roll: 0.01, alreadyBeaten: true });
    expect(again.drops.length).toBe(0);
    expect(again.gold).toBeGreaterThan(0);
    // alle Bosse sind irgendwann mit Stufe und Top-Items schaffbar
    const top = withGear(TIGER, ["weisse-maske", "krone", "bratpfanne", "wikingerhelm"]);
    for (const b of P.DUNGEON_BOSSES) {
      const res = P.dungeonFight({ boss: b, stats: top, level: 22, keys: 1, roll: 0.01 });
      expect(res.win).toBe(true);
    }
  });

  test("10 besondere Items: 4 im Shop (Stufe + Gold), 6 nur im Dungeon; alle aus den 50 Artikeln", () => {
    const shop = P.specialShopItems();
    expect(shop.length).toBe(4);
    expect(P.DUNGEON_ONLY_GEAR.length).toBe(6);
    expect(shop.length + P.DUNGEON_ONLY_GEAR.length).toBe(10);
    const allIds = new Set(EQUIPMENT_ITEMS.map((i) => i.id));
    for (const e of shop) {
      expect(allIds.has(e.gear)).toBe(true);
      expect(e.level).toBeGreaterThan(0);
      expect(e.gold).toBeGreaterThan(0);
    }
    for (const id of P.DUNGEON_ONLY_GEAR) expect(allIds.has(id)).toBe(true);
    // Dungeon-Beute deckt alle 6 Dungeon-Items ab
    const drops = new Set(P.DUNGEON_BOSSES.flatMap((b) => b.drops));
    for (const id of P.DUNGEON_ONLY_GEAR) expect(drops.has(id)).toBe(true);
    // Laden-Items tauchen nicht im Dungeon auf
    for (const e of shop) expect(drops.has(e.gear)).toBe(false);
    // die ausgewählten Items gehören zu den stärksten (Kraftscore)
    const w = { attack: 2, defense: 1.5, health: 0.35, speed: 0.8, stamina: 1 };
    const scored = EQUIPMENT_ITEMS.map((i) => ({ id: i.id, s: Object.entries(i.fx || {}).reduce((n, [k, v]) => n + v * (w[k] || 1), 0) })).sort((a, b) => b.s - a.s);
    const top10 = new Set(scored.slice(0, 10).map((x) => x.id));
    for (const id of [...P.DUNGEON_ONLY_GEAR, ...shop.map((e) => e.gear)]) expect(top10.has(id)).toBe(true);
    // zusammen genau die 10 stärksten Items
    expect(new Set([...P.DUNGEON_ONLY_GEAR, ...shop.map((e) => e.gear)])).toEqual(top10);
  });

  test("Hasen: Schlüssel erst ab Stufe 10, zufällig, aber spätestens nach 20 Abgaben", () => {
    for (let i = 0; i < 50; i++) {
      const r = P.hareKeyRoll({ level: 9, pity: i % 19, roll: 0 });
      expect(r.key).toBe(false);
      expect(r.eligible).toBe(false);
      expect(r.pityNext).toBe(0);
    }
    const early = P.hareKeyRoll({ level: 10, pity: 0, roll: 0.01 });
    expect(early.key).toBe(true);
    expect(early.pityNext).toBe(0);
    let pity = 0;
    let gotAt = 0;
    for (let i = 1; i <= 20; i++) {
      const r = P.hareKeyRoll({ level: 10, pity, roll: 0.99 });
      pity = r.pityNext;
      if (r.key) { gotAt = i; expect(r.guaranteed).toBe(i === 20); break; }
    }
    expect(gotAt).toBe(20);
    // Langzeit: über 500 Abgaben ist keine Lücke größer als 20
    let gap = 0;
    for (let i = 0; i < 500; i++) {
      const r = P.hareKeyRoll({ level: 10, pity, roll: 0.5 });
      if (r.key) { expect(gap + 1).toBeLessThanOrEqual(20); gap = 0; } else gap += 1;
      pity = r.pityNext;
    }
  });

  test("Marktstand: Gold über Warenverkauf, Aufträge zahlen mehr, Ersatzware viel weniger", () => {
    expect(P.productName("ei")).toBe("Eier");
    expect(P.substituteFor("wolle")).toBe("ei");
    for (const p of P.ORDER_PRODUCTS) {
      expect(P.productPrice(p)).toBeGreaterThan(0);
      expect(P.PRODUCT_NAMES[p]).toBeTruthy();
    }
    let foundSub = false;
    for (let i = 0; i < P.ORDER_PRODUCTS.length; i++) {
      const o = P.orderFor(i);
      expect(o.reward).toBeGreaterThan(P.sellValue(o.product, o.qty));
      expect(o.subReward).toBeLessThan(o.reward * 0.3);
      expect(o.subReward).toBeGreaterThan(0);
      if (o.product === "wolle") {
        expect(o.subProduct).toBe("ei");
        foundSub = true;
      }
    }
    expect(foundSub).toBe(true);
    expect(P.sellValue("ei", 10)).toBe(60);
    expect(P.sellValue("goldhaar", 10)).toBe(320);
  });

  test("Ruhm-Umtausch nur im Rathaus möglich (reine Regel)", () => {
    expect(P.exchangeRenown(5, 1).ok).toBe(false);
    const ex = P.exchangeRenown(25, 1);
    expect(ex.ok).toBe(true);
    expect(ex.renownUsed).toBe(P.RENOWN_EXCHANGE.renown);
    expect(ex.goldGain).toBe(P.RENOWN_EXCHANGE.gold);
    expect(P.exchangeRenown(100, 3).count).toBe(3);
  });

  test("Langzeitsimulation 180 Tage: Fortschritt, Freischaltungen, Keys, Items und Gold", () => {
    // Spieler kauft sich einen Tiger (Testgeld), kämpft Arena, sammelt Hasen-Keys, macht Dungeon und Markt.
    let gold = P.DEFAULT_GOLD;
    let gems = P.DEFAULT_GEMS;
    let xp = 0;
    let renown = 0;
    let keys = 0, pity = 0, gemsFromHares = 0;
    let ordersDone = 0, subs = 0;
    const gear = [];
    const stocked = { wolle: 400, ei: 400, milch: 300, moos: 300, goldhaar: 200, trueffel: 300, feder: 300, maehne: 300, feinwolle: 300, ziegenmilch: 300, fundstueck: 300, stock: 300 };
    let orderSlots = [0, 1, 2], nextOrd = 3;
    const price = P.animalPrice({ rarity: "legendary" });
    gold -= price;
    let rngState = 1234567;
    const rnd = () => { rngState = (rngState * 1103515245 + 12345) & 0x7fffffff; return rngState / 0x80000000; };
    let unlockedFrost = false, gotKey = false, allDrops = false, exchanged = false;
    let keyGap = 0, maxKeyGap = 0;
    for (let day = 1; day <= 180; day++) {
      const lvl = P.levelFromXp(xp);
      // 4 Arena-Kämpfe pro Tag, stärkste freigeschaltete Stufe
      for (let k = 0; k < 4; k++) {
        const tier = [...P.ARENA_TIERS].reverse().find((t) => t.level <= lvl) || P.ARENA_TIERS[0];
        const res = P.arenaFight({ stats: withGear(TIGER, gear.slice(0, 4)), level: lvl, tier, roll: rnd(), firstWin: k === 0 });
        renown += res.renown;
        xp = P.addXp(xp, res.xp).xp;
        if (tier.id === "frostarena" && lvl >= 10) unlockedFrost = true;
      }
      // 2 Hasen-Besuche: je 2 Edelsteine
      for (let h = 0; h < 2; h++) {
        gemsFromHares += 2;
        gems += 6;
        for (let j = 0; j < 2; j++) {
          const kr = P.hareKeyRoll({ level: P.levelFromXp(xp), pity, roll: rnd() });
          if (kr.eligible) {
            pity = kr.pityNext;
            if (kr.key) { keys += 1; gotKey = true; maxKeyGap = Math.max(maxKeyGap, keyGap + 1); keyGap = 0; }
            else keyGap += 1;
          }
        }
      }
      // Markt: drei Kundenaufträge – mit Ersatzware, wenn die bestellte Ware fehlt
      for (let s = 0; s < 3; s++) {
        const o = P.orderFor(orderSlots[s]);
        if (stocked[o.product] >= o.qty) {
          stocked[o.product] -= o.qty;
          gold += o.reward;
        } else if (stocked[o.subProduct] >= o.qty) {
          stocked[o.subProduct] -= o.qty;
          gold += o.subReward;
          subs += 1;
        } else continue;
        ordersDone += 1;
        orderSlots[s] = nextOrd++;
      }
      // freier Verkauf von überschüssigen Eiern
      if (stocked.ei >= 10) { stocked.ei -= 10; gold += P.sellValue("ei", 10); }
      // Dungeon: Schlüssel ausgeben, sobald ein Boss freigeschaltet ist
      for (const boss of P.DUNGEON_BOSSES) {
        if (keys > 0 && P.levelFromXp(xp) >= boss.level && stockOf(gear, boss.drops) === false) {
          const res = P.dungeonFight({ boss, stats: withGear(TIGER, gear.slice(0, 4)), level: P.levelFromXp(xp), keys, roll: rnd(), alreadyBeaten: false });
          keys -= 1;
          xp = P.addXp(xp, res.xp).xp;
          if (res.win) { renown += res.renown; gold += res.gold; for (const d of res.drops) if (!gear.includes(d)) gear.push(d); }
        }
      }
      if (!exchanged && renown >= 30) {
        const ex = P.exchangeRenown(renown, 1);
        renown -= ex.renownUsed; gold += ex.goldGain; exchanged = true;
      }
      if (day >= 60 && P.DUNGEON_ONLY_GEAR.every((id) => gear.includes(id))) allDrops = true;
    }
    function stockOf(arr, ids) { return ids.every((id) => arr.includes(id)); }
    const finalLvl = P.levelFromXp(xp);
    expect(finalLvl).toBeGreaterThanOrEqual(10);
    expect(unlockedFrost).toBe(true);
    expect(gotKey).toBe(true);
    expect(maxKeyGap).toBeLessThanOrEqual(20);
    expect(ordersDone).toBeGreaterThan(150);
    expect(subs).toBeGreaterThan(0);
    expect(exchanged).toBe(true);
    expect(gold).toBeGreaterThan(0);
    expect(gems).toBeGreaterThan(P.DEFAULT_GEMS);
    expect(finalLvl).toBeGreaterThanOrEqual(14);
    expect(allDrops).toBe(true);
    expect(gear.length).toBe(P.DUNGEON_ONLY_GEAR.length);
  });
});
