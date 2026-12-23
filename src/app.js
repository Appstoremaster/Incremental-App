import {
  SPECIES,
  RESEARCH_LINES,
  RUN,
  RARITIES,
  OFFLINE_CAP_MS,
  ABILITY_COSTS,
  ABILITY_MAX_LEVEL,
  RESEARCH_MAX_LEVEL,
  REPORT_MIN_MS,
  ITEMS,
  DECORATIONS,
  DECO_MAX_PLACED,
  INCUBATOR,
  LEGENDARY_EGG,
} from "./data.js";
import * as G from "./game.js";

/* ---------- Grundlagen ---------- */

const app = document.getElementById("app");
const modalRoot = document.getElementById("modal-root");
const overlayRoot = document.getElementById("overlay-root");
const toastRoot = document.getElementById("toast-root");
const reportBtn = document.getElementById("report-btn");

let state = G.loadState();
const openAbilities = new Set();
let battle = null;
let pendingReport = null;
let toastTimer = null;
let resetting = false;

const nfInt = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
const nfOne = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nfTrack = (decimals) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: decimals });

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fmtInt(value) {
  return nfInt.format(Math.max(0, Math.floor(value + 1e-9)));
}

function fmtFocus(value) {
  return nfOne.format(Math.max(0, Math.floor(value * 10 + 1e-9) / 10));
}

function fmtNum(value) {
  return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value);
}

function fmtTrackValue(track, value) {
  return nfTrack(track.decimals ?? 1).format(value) + track.suffix;
}

function fmtDuration(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d} Tg. ${h} Std.`;
  if (h > 0) return `${h} Std. ${m} Min.`;
  if (m > 0) return s > 0 ? `${m} Min. ${s} s` : `${m} Min.`;
  return `${s} s`;
}

function getLine(lineId) {
  return RESEARCH_LINES.find((l) => l.id === lineId);
}

function toast(message) {
  if (!toastRoot) return;
  toastRoot.textContent = message;
  toastRoot.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastRoot.classList.remove("show"), 2600);
}

function hasResearchNews(report) {
  return (
    report &&
    (report.researchDone.length > 0 || report.researchStarted.length > 0 || report.researchStopped.length > 0)
  );
}

function effectText(effects = {}) {
  const parts = [];
  if (effects.workPct) parts.push(`+${effects.workPct} % Münzen bei Arbeit`);
  if (effects.focusPct) parts.push(`+${effects.focusPct} % Fokus-Regeneration`);
  if (effects.lootPct) parts.push(`+${effects.lootPct} % Beute im Wildpfad`);
  if (effects.atk) parts.push(`+${effects.atk} Angriff`);
  if (effects.hp) parts.push(`+${effects.hp} Herz`);
  return parts.join(" · ");
}

/* ---------- Forschungstexte ---------- */

function researchEffectText(lineId, level) {
  switch (lineId) {
    case "futterkunde":
      return level === 0 ? "kein Bonus" : `+${level * 6} % Münzen`;
    case "tierpflege":
      return level === 0
        ? "kein Bonus"
        : `+${level * 8} % Fokus-Regeneration${level >= 6 ? " · +1 max. Fokus" : ""}`;
    case "studiertempo":
      return level === 0 ? "keine Verkürzung" : `−${level * 3} % Forschungszeit`;
    case "kraeuterkunde":
      return level === 0 ? "kein Bonus" : `+${level * 5} % Beute`;
    default:
      return "";
  }
}

/* ---------- Hauptansicht ---------- */

function renderIntro() {
  return `
    <section class="intro">
      <div class="intro-copy">
        <p class="eyebrow">Kleiner Hof · großes Wachsen</p>
        <h1>Dein Hof in Mooswinkel.</h1>
        <p class="lead">Deine Tiere arbeiten, während du weg bist – höchstens 12 Stunden lang. Danach ruht der Hof, bis du zurückkommst. Nichts geht verloren.</p>
      </div>
      <div class="loop-steps" aria-label="Der Kreislauf">
        <div class="loop-step"><span>🌾</span><strong>Arbeiten</strong><small>Münzen sammeln</small></div>
        <div class="loop-arrow" aria-hidden="true">→</div>
        <div class="loop-step"><span>📖</span><strong>Forschen</strong><small>Dauerhaft stärker</small></div>
        <div class="loop-arrow" aria-hidden="true">→</div>
        <div class="loop-step"><span>🌲</span><strong>Wildpfad</strong><small>Loot &amp; Marken</small></div>
      </div>
    </section>`;
}

function renderEggStation() {
  const price = G.eggPrice(state);
  const distinct = G.distinctSpeciesCount(state);
  const pity = G.pityInfo(state);
  const found = new Set(state.animals.map((a) => a.speciesId));
  const rareText = pity.rareIn <= 1 ? "im nächsten Ei" : `in ${pity.rareIn} Eiern`;
  const epicText = pity.epicIn <= 1 ? "im nächsten Ei" : `in ${pity.epicIn} Eiern`;
  const dots = SPECIES.map(
    (sp) =>
      `<span class="species-dot ${found.has(sp.id) ? "found" : ""} ${sp.rarity === "legendary" ? "legendary" : ""}" title="${esc(sp.name)}${
        found.has(sp.id) ? " – entdeckt" : " – noch nicht entdeckt"
      }">${found.has(sp.id) ? sp.emoji : "·"}</span>`
  ).join("");
  return `
    <section class="egg-panel">
      <div class="egg-art" aria-hidden="true">🥚</div>
      <div class="egg-info">
        <div class="eyebrow">Eierladen</div>
        <h2>Ein neues Ei?</h2>
        <p class="egg-copy">Jedes Ei kostet mehr als das letzte. Doppelte Tiere geben Trainingsmarken.${
          state.incubator?.owned ? " Eier wandern zuerst in den Brutkasten." : ""
        }</p>
        <div class="egg-meta">
          <span><strong>${distinct} / ${SPECIES.length}</strong> Arten entdeckt</span>
          <span class="dot-sep">·</span>
          <span>Selten+ spätestens ${rareText}</span>
          <span class="dot-sep">·</span>
          <span>Episch spätestens ${epicText}</span>
        </div>
        <div class="species-dots" aria-label="Entdeckte Arten">${dots}</div>
      </div>
      <div class="egg-buy">
        <button class="btn gold" data-action="buy-egg" data-need-coins="${price}" ${
          state.coins + 1e-9 < price ? "disabled" : ""
        }><span>Ei kaufen</span><span class="btn-price">${fmtInt(price)} 🪙</span></button>
        <span class="odds">70 % häufig · 25 % selten · 5 % episch</span>
      </div>
    </section>`;
}

function renderIncubatorPanel() {
  const owned = !!state.incubator?.owned;
  const queue = state.incubator?.queue || [];
  const legendaries = SPECIES.filter((sp) => sp.rarity === "legendary");
  const legendaryNames = legendaries.map((sp) => sp.name).join(", ");
  let body = "";
  if (!owned) {
    body = `
      <p class="egg-copy">Der Brutkasten brütet gekaufte Eier in Echtzeit aus – auch offline. Ohne Brutkasten schlüpft ein Ei sofort.</p>
      <div class="incubator-buy">
        <button class="btn primary" data-action="buy-incubator" data-need-coins="${INCUBATOR.price}" ${
          state.coins + 1e-9 < INCUBATOR.price ? "disabled" : ""
        }><span>🪺 Brutkasten kaufen</span><span class="btn-price">${fmtInt(INCUBATOR.price)} 🪙</span></button>
        <span class="odds">Bis zu ${INCUBATOR.maxQueue} Eier · ${fmtDuration(INCUBATOR.hatchMs)} pro Ei</span>
      </div>`;
  } else {
    const queueFull = queue.length >= INCUBATOR.maxQueue;
    const rows = queue.length
      ? `<ul class="queue-list">${queue
          .map((egg, i) => {
            const label = egg.kind === "legendary" ? "Legendäres Ei" : `${RARITIES[egg.rarity].label}es Ei`;
            const pct = i === 0 ? Math.max(0, Math.min(100, 100 * (1 - egg.remainingMs / Math.max(1, egg.totalMs)))) : 0;
            return `<li class="queue-row ${i === 0 ? "active" : ""}">
              <span class="queue-icon" aria-hidden="true">${egg.kind === "legendary" ? "✨" : "🥚"}</span>
              <div class="queue-main">
                <div class="queue-top"><strong>${label}</strong><span class="queue-state">${
                  i === 0 ? `<span data-incubator-remaining>noch ${fmtDuration(egg.remainingMs)}</span>` : "wartet"
                }</span></div>
                ${i === 0 ? `<div class="bar"><div class="bar-fill" data-incubator-fill style="width:${pct.toFixed(1)}%"></div></div>` : ""}
              </div>
            </li>`;
          })
          .join("")}</ul>`
      : `<p class="egg-copy">Gerade brütet kein Ei. Kaufe ein Ei oben oder ein legendäres Ei darunter.</p>`;
    body = `
      ${rows}
      <div class="incubator-foot">
        <button class="btn gold" data-action="buy-legendary-egg" ${
          queueFull ? "" : `data-need-coins="${LEGENDARY_EGG.price}"`
        } ${
          queueFull || state.coins + 1e-9 < LEGENDARY_EGG.price ? "disabled" : ""
        }><span>✨ Legendäres Ei kaufen</span><span class="btn-price">${fmtInt(LEGENDARY_EGG.price)} 🪙</span></button>
        <span class="odds">${
          queueFull ? `Brutkasten voll (${queue.length}/${INCUBATOR.maxQueue})` : `Schlüpft nach ${fmtDuration(LEGENDARY_EGG.hatchMs)}`
        } · ${esc(legendaryNames)}</span>
      </div>`;
  }
  return `
    <section class="incubator-panel ${owned ? "is-owned" : ""}" aria-labelledby="incubator-title">
      <div class="incubator-icon" aria-hidden="true">🪺</div>
      <div class="incubator-info">
        <div class="eyebrow">Im Eierladen</div>
        <h2 id="incubator-title">Brutkasten <span class="status-chip ${owned ? "running" : "locked"}">${
          owned ? (queue.length ? `${queue.length} ${queue.length === 1 ? "Ei" : "Eier"} im Kasten` : "bereit") : "noch nicht gekauft"
        }</span></h2>
        ${body}
      </div>
    </section>`;
}

function renderRunDock() {
  const entries = G.availableRunAnimals(state);
  const ready = entries.filter((e) => e.canRun).length;
  return `
    <section class="run-dock" aria-labelledby="run-dock-title">
      <div class="run-dock-icon" aria-hidden="true">🌲</div>
      <div class="run-dock-copy">
        <div class="eyebrow">Roguelite-Run</div>
        <h2 id="run-dock-title">Wildpfad</h2>
        <p>Drei Kämpfe, Beute und Trainingsmarken. ${ready} von ${entries.length} ${
          entries.length === 1 ? "Tier ist" : "Tieren sind"
        } bereit (1 Fokus pro Lauf).</p>
      </div>
      <button class="btn gold" data-action="open-run-hub">Run-Zugang öffnen</button>
    </section>`;
}

function renderPips(animal, cap) {
  let html = "";
  for (let i = 0; i < cap; i++) {
    const v = animal.focus - i;
    const cls = v >= 0.999 ? "on" : v > 0.001 ? "half" : "";
    html += `<span class="pip ${cls}" data-focus-pip="${animal.id}"></span>`;
  }
  return html;
}

function renderTrack(sp, trackIdx) {
  const level = G.getAbilityLevels(state, sp.id)[trackIdx];
  const track = sp.ability.tracks[trackIdx];
  const current = G.trackValue(track, level);
  if (level >= ABILITY_MAX_LEVEL) {
    return `
      <div class="track-row maxed">
        <div class="track-info">
          <span class="track-label">${esc(track.label)}</span>
          <span class="track-val">${esc(fmtTrackValue(track, current))}</span>
        </div>
        <div class="track-side">
          <span class="lv-dots small">${Array.from({ length: ABILITY_MAX_LEVEL }, () => '<span class="lv-dot on"></span>').join("")}</span>
          <span class="mini-max">Max</span>
        </div>
      </div>`;
  }
  const next = G.trackValue(track, level + 1);
  const cost = ABILITY_COSTS[level];
  const poor = state.coins + 1e-9 < cost.coins || state.tokens < cost.tokens;
  const dots = Array.from(
    { length: ABILITY_MAX_LEVEL },
    (_, i) => `<span class="lv-dot ${i < level ? "on" : ""}"></span>`
  ).join("");
  return `
    <div class="track-row">
      <div class="track-info">
        <span class="track-label">${esc(track.label)}</span>
        <span class="track-val">${esc(fmtTrackValue(track, current))} <span class="arrow">→</span> ${esc(
          fmtTrackValue(track, next)
        )}</span>
      </div>
      <div class="track-side">
        <span class="lv-dots small">${dots}</span>
        <button class="btn tiny upgrade-btn" data-action="upgrade-ability" data-species="${sp.id}" data-track="${trackIdx}" data-need-coins="${cost.coins}" data-need-tokens="${cost.tokens}" ${
          poor ? "disabled" : ""
        } title="Kostet ${cost.tokens} Trainingsmarken und ${fmtInt(cost.coins)} Münzen">🎟️ ${cost.tokens} · 🪙 ${fmtInt(
          cost.coins
        )}</button>
      </div>
    </div>`;
}

function renderAnimalCard(animal) {
  const sp = G.getSpecies(animal.speciesId);
  const cap = G.focusMax(state);
  const levels = G.getAbilityLevels(state, sp.id);
  const total = levels.reduce((a, b) => a + b, 0);
  const canRun = animal.focus >= 1 - 1e-9;
  const isOpen = openAbilities.has(animal.id);
  const name = esc(animal.name);
  const stats = G.combatStatsFor(state, animal.id) || { hp: sp.hp, atk: sp.atk };
  const ownedItems = state.items?.owned || [];
  const equippedId = G.equippedItemId(state, animal.id);
  const equipped = equippedId ? G.getItem(equippedId) : null;
  const itemOptions = ownedItems
    .map((id) => {
      const item = G.getItem(id);
      if (!item) return "";
      return `<option value="${item.id}" ${equippedId === item.id ? "selected" : ""}>${item.icon} ${esc(item.name)}</option>`;
    })
    .join("");
  return `
    <article class="animal-card" style="--c1:${sp.palette.from};--c2:${sp.palette.to};--ink:${sp.palette.ink}">
      <div class="animal-top">
        <div class="animal-portrait" aria-hidden="true">${sp.emoji}</div>
        <div class="animal-title">
          <div class="name-row">
            <h3>${name}</h3>
            <button class="icon-btn" data-action="rename" data-animal="${animal.id}" title="Umbenennen" aria-label="${name} umbenennen">✎</button>
          </div>
          <div class="tags">
            <span class="rarity-tag ${sp.rarity}">${RARITIES[sp.rarity].label}</span>
            <span class="species-tag">${esc(sp.name)}</span>
          </div>
        </div>
        <div class="status-badge ${animal.mode}">${animal.mode === "work" ? "🌾 arbeitet" : "🌙 ruht"}</div>
      </div>
      <div class="stat-row">
        <span>❤️ Herz <strong>${stats.hp}</strong>${
          stats.hp !== sp.hp ? `<small class="stat-bonus">+${stats.hp - sp.hp}</small>` : ""
        }</span>
        <span>⚔️ Biss <strong>${stats.atk}</strong>${
          stats.atk !== sp.atk ? `<small class="stat-bonus">+${stats.atk - sp.atk}</small>` : ""
        }</span>
        <span>🍀 Art <strong>${esc(RARITIES[sp.rarity].label.toLowerCase())}</strong></span>
      </div>
      <div class="focus-row">
        <span class="focus-label">✨ Fokus</span>
        <div class="pips" data-focus-pips="${animal.id}">${renderPips(animal, cap)}</div>
        <span class="focus-text" data-focus-text="${animal.id}">${fmtFocus(animal.focus)} / ${cap}</span>
      </div>
      <div class="mode-row" role="group" aria-label="Beschäftigung von ${name}">
        <button class="mode-btn ${animal.mode === "work" ? "active" : ""}" data-action="set-mode" data-animal="${animal.id}" data-mode="work" aria-pressed="${animal.mode === "work"}">🌾 Arbeiten</button>
        <button class="mode-btn ${animal.mode === "rest" ? "active" : ""}" data-action="set-mode" data-animal="${animal.id}" data-mode="rest" aria-pressed="${animal.mode === "rest"}">☕ Ruhen</button>
      </div>
      <div class="item-row">
        <label class="item-row-label" for="item-${animal.id}">🎒 Item</label>
        <select class="item-select" id="item-${animal.id}" data-animal-item="${animal.id}" ${
          ownedItems.length ? "" : "disabled"
        }>
          <option value="">Kein Item</option>${itemOptions}
        </select>
      </div>
      <p class="item-effect-line ${equipped ? "" : "muted"}">${
        equipped ? `${equipped.icon} ${esc(effectText(equipped.effects))}` : ownedItems.length ? "Kein Item angelegt." : "Items im Ausstatter unten kaufen."
      }</p>
      <button class="btn run-btn" data-action="start-run" data-animal="${animal.id}" data-run-animal="${animal.id}" ${
        canRun ? "" : "disabled"
      }>
        <span>🌲 Wildpfad starten</span><small>1 Fokus</small>
      </button>
      <details class="ability-box" data-ability-for="${animal.id}" ${isOpen ? "open" : ""}>
        <summary>
          <span class="ability-icon" aria-hidden="true">${sp.ability.icon}</span>
          <span class="ability-summary-text"><strong>${esc(sp.ability.name)}</strong><small>Fähigkeit · Stufe ${total} / ${
            ABILITY_MAX_LEVEL * 3
          }</small></span>
          <span class="chev" aria-hidden="true">▾</span>
        </summary>
        <p class="ability-desc">${esc(sp.ability.desc)} Gilt für alle Tiere dieser Art.</p>
        <div class="ability-tracks">${[0, 1, 2].map((i) => renderTrack(sp, i)).join("")}</div>
      </details>
    </article>`;
}

function renderSlot(index) {
  if (!G.slotUnlocked(state, index)) {
    const distinct = G.distinctSpeciesCount(state);
    return `
      <div class="slot-card locked">
        <div class="slot-top"><span class="slot-kicker">Platz ${index + 1}</span><span class="status-chip locked">🔒 gesperrt</span></div>
        <p class="slot-empty">Öffnet sich bei <strong>3 verschiedenen Tierarten</strong> (${distinct} / 3).</p>
      </div>`;
  }
  const slot = state.research.slots[index];
  const line = slot.lineId ? getLine(slot.lineId) : null;
  if (!line) {
    return `
      <div class="slot-card">
        <div class="slot-top"><span class="slot-kicker">Platz ${index + 1}</span><span class="status-chip idle">frei</span></div>
        <p class="slot-empty">Wähle unten eine Forschung.</p>
      </div>`;
  }
  const level = G.researchLevel(state, line.id);
  const pct = Math.max(0, Math.min(100, 100 * (1 - slot.remainingMs / Math.max(1, slot.totalMs))));
  return `
    <div class="slot-card active">
      <div class="slot-top">
        <span class="slot-title">${line.icon} ${esc(line.name)}</span>
        <span class="slot-level">Stufe ${level + 1}</span>
      </div>
      <div class="bar" role="progressbar" aria-label="Fortschritt ${esc(line.name)}"><div class="bar-fill" data-slot-bar="${index}" style="width:${pct.toFixed(
        1
      )}%"></div></div>
      <div class="slot-meta"><span data-slot-remaining="${index}">noch ${fmtDuration(slot.remainingMs)}</span><span>${
        slot.auto ? "Auto an" : "Auto aus"
      }</span></div>
      <div class="slot-actions">
        <button class="btn tiny ${slot.auto ? "toggle-on" : "ghost"}" data-action="toggle-auto" data-slot="${index}" aria-pressed="${slot.auto}">⏱ Auto ${
    slot.auto ? "an" : "aus"
  }</button>
        <button class="btn tiny ghost" data-action="pause-research" data-slot="${index}">Pausieren</button>
      </div>
      <p class="auto-hint">${
        slot.auto
          ? "Startet die nächste Stufe automatisch, wenn genug Münzen da sind."
          : "Ohne Auto wartet die nächste Stufe auf dich."
      }</p>
    </div>`;
}

function renderResearchLine(line, freeSlot) {
  const info = G.researchNext(state, line.id);
  const unlocked = G.researchUnlocked(state, line);
  const active = state.research.slots.some((s) => s.lineId === line.id);
  const level = info.level;
  const levelDots = Array.from(
    { length: RESEARCH_MAX_LEVEL },
    (_, i) => `<span class="lv-dot ${i < level ? "on" : ""}"></span>`
  ).join("");
  const current = researchEffectText(line.id, level);
  let actionHtml = "";
  let effectHtml = "";
  let extraHtml = "";

  if (!unlocked) {
    actionHtml = `<span class="status-chip locked">🔒 Gesperrt</span>`;
    effectHtml = `<span class="effect-line muted">Gewinne einen Mini-Lauf, um diese Forschung freizuschalten.</span>`;
  } else if (info.maxed) {
    actionHtml = `<span class="status-chip done">✓ Maximal</span>`;
    effectHtml = `<span class="effect-line"><strong>${esc(current)}</strong></span>`;
  } else if (active) {
    actionHtml = `<span class="status-chip running">läuft</span>`;
    effectHtml = `<span class="effect-line">Jetzt: <strong>${esc(current)}</strong> · danach: ${esc(
      researchEffectText(line.id, level + 1)
    )}</span>`;
  } else {
    effectHtml = `<span class="effect-line">Jetzt: <strong>${esc(current)}</strong> <span class="arrow">→</span> ${esc(
      researchEffectText(line.id, level + 1)
    )}</span>`;
    if (!freeSlot) {
      actionHtml = `<button class="btn small ghost" disabled>Kein Platz</button>`;
    } else {
      const paused = info.paused;
      const label = paused ? "Fortsetzen" : "Forschen";
      const timeMs = paused ? paused.remainingMs : info.durationMs;
      const disabled = state.coins + 1e-9 < info.cost;
      actionHtml = `<button class="btn small primary research-btn" data-action="start-research" data-line="${
        line.id
      }" data-need-coins="${info.cost}" ${disabled ? "disabled" : ""}><span>${label}</span><span class="btn-sub">${fmtInt(
        info.cost
      )} 🪙 · ${paused ? "noch " : ""}${fmtDuration(timeMs)}</span></button>`;
      if (paused) extraHtml = `<span class="paused-note">Pausiert – Restzeit bleibt erhalten.</span>`;
    }
  }

  return `
    <div class="research-row ${unlocked ? "" : "locked"}">
      <div class="research-main">
        <div class="research-title">
          <span class="research-icon" aria-hidden="true">${line.icon}</span>
          <div>
            <strong>${esc(line.name)}</strong>
            <div class="lv-dots">${levelDots}<span class="lv-label">${level} / ${RESEARCH_MAX_LEVEL}</span></div>
          </div>
        </div>
        <p class="research-desc">${esc(line.desc)}</p>
        ${effectHtml}
        ${extraHtml}
      </div>
      <div class="research-action">${actionHtml}</div>
    </div>`;
}

function renderStudy() {
  const distinct = G.distinctSpeciesCount(state);
  const freeSlot = state.research.slots.some((s, i) => G.slotUnlocked(state, i) && !s.lineId);
  return `
    <section class="panel study-panel">
      <div class="section-head">
        <div>
          <h2>📖 Studierstube</h2>
          <p>Forschung läuft in Echtzeit, auch offline. Pro Stufe höchstens 12 Stunden.</p>
        </div>
      </div>
      <div class="slots">
        ${renderSlot(0)}
        ${renderSlot(1)}
      </div>
      <div class="research-list">
        ${RESEARCH_LINES.map((line) => renderResearchLine(line, freeSlot)).join("")}
      </div>
      <p class="fineprint">Pausieren erstattet die Münzen und behält den Zeitfortschritt. ${
        distinct < 3 ? `Zweiter Platz bei 3 Tierarten (${distinct} / 3).` : "Zweiter Platz ist offen."
      }</p>
    </section>`;
}

function renderItemShop() {
  const owned = state.items?.owned || [];
  const rows = ITEMS.map((item) => {
    const has = owned.includes(item.id);
    const wornByAnimalId = has
      ? Object.entries(state.items.equipped || {}).find(([, itemId]) => itemId === item.id)?.[0]
      : null;
    const wearer = wornByAnimalId ? state.animals.find((a) => a.id === wornByAnimalId) : null;
    return `
      <div class="shop-row ${has ? "is-owned" : ""}">
        <span class="shop-icon" aria-hidden="true">${item.icon}</span>
        <div class="shop-main">
          <strong>${esc(item.name)}</strong>
          <span class="shop-desc">${esc(item.desc)}</span>
          <span class="shop-effect">${esc(effectText(item.effects))}</span>
        </div>
        <div class="shop-side">${
          has
            ? `<span class="status-chip ${wearer ? "running" : "idle"}">${wearer ? `bei ${esc(wearer.name)}` : "im Lager"}</span>`
            : `<button class="btn small gold" data-action="buy-item" data-item="${item.id}" data-need-coins="${item.price}" ${
                state.coins + 1e-9 < item.price ? "disabled" : ""
              }><span>Kaufen</span><span class="btn-sub">${fmtInt(item.price)} 🪙</span></button>`
        }</div>
      </div>`;
  }).join("");
  return `
    <section class="panel shop-panel" aria-labelledby="item-shop-title">
      <div class="section-head">
        <div>
          <h2 id="item-shop-title">🛍️ Ausstatter · Items</h2>
          <p>Items einmal kaufen und in der Tierkarte anlegen. Sie wirken nur beim Träger.</p>
        </div>
        <span class="count-chip">${owned.length} / ${ITEMS.length}</span>
      </div>
      <div class="shop-list">${rows}</div>
    </section>`;
}

function renderDecoShop() {
  const owned = state.decorations?.owned || [];
  const placed = state.decorations?.placed || [];
  const rows = DECORATIONS.map((deco) => {
    const has = owned.includes(deco.id);
    const isPlaced = placed.includes(deco.id);
    const full = !isPlaced && placed.length >= DECO_MAX_PLACED;
    return `
      <div class="shop-row ${has ? "is-owned" : ""}">
        <span class="shop-icon" aria-hidden="true">${deco.icon}</span>
        <div class="shop-main">
          <strong>${esc(deco.name)}</strong>
          <span class="shop-desc">${esc(deco.desc)}</span>
          <span class="shop-effect">${esc(effectText(deco.effects))}</span>
        </div>
        <div class="shop-side">${
          has
            ? `<button class="btn small ${isPlaced ? "toggle-on" : "ghost"}" data-action="toggle-decoration" data-deco="${deco.id}" ${
                full ? "disabled" : ""
              } title="${full ? `Höchstens ${DECO_MAX_PLACED} Stücke aufgestellt` : ""}">${
                isPlaced ? "Aufgestellt ✓" : full ? "Hof voll" : "Aufstellen"
              }</button>`
            : `<button class="btn small gold" data-action="buy-decoration" data-deco="${deco.id}" data-need-coins="${deco.price}" ${
                state.coins + 1e-9 < deco.price ? "disabled" : ""
              }><span>Kaufen</span><span class="btn-sub">${fmtInt(deco.price)} 🪙</span></button>`
        }</div>
      </div>`;
  }).join("");
  return `
    <section class="panel shop-panel" aria-labelledby="deco-shop-title">
      <div class="section-head">
        <div>
          <h2 id="deco-shop-title">🌼 Hof-Deko</h2>
          <p>Bis zu ${DECO_MAX_PLACED} Stücke aufstellen. Jedes aufgestellte Stück gibt einen kleinen Hofbonus.</p>
        </div>
        <span class="count-chip">${placed.length} / ${DECO_MAX_PLACED} aufgestellt</span>
      </div>
      <div class="shop-list">${rows}</div>
    </section>`;
}

function renderProtoBar() {
  return `
    <footer class="proto-bar">
      <div class="proto-copy">
        <strong>Prototyp-Werkzeuge</strong>
        <span>Alles liegt lokal im Browser. Kein Server, keine Werbung.</span>
      </div>
      <div class="proto-actions">
        <button class="btn small ghost" data-action="simulate-offline">🌙 12 h offline simulieren</button>
        <button class="btn small ghost" data-action="reset-game">🧹 Neu starten</button>
      </div>
    </footer>`;
}

function renderApp() {
  app.innerHTML =
    renderIntro() +
    `<div class="layout">
      <section class="farm-col">
        ${renderEggStation()}
        ${renderIncubatorPanel()}
        ${renderRunDock()}
        <div class="section-head">
          <div>
            <h2>Dein Hof</h2>
            <p>Arbeit bringt Münzen. Ruhen ist immer in Ordnung – nichts geht verloren.</p>
          </div>
          <span class="count-chip">${state.animals.length} ${state.animals.length === 1 ? "Tier" : "Tiere"}</span>
        </div>
        <div class="animal-grid">${state.animals.map(renderAnimalCard).join("")}</div>
      </section>
      <aside class="study-col">${renderStudy()}</aside>
    </div>
    <div class="extra-grid">${renderItemShop()}${renderDecoShop()}</div>` +
    renderProtoBar();
}

/* ---------- Live-Anzeige ---------- */

function updateLive() {
  document.querySelectorAll("[data-coins]").forEach((el) => {
    el.textContent = fmtInt(Math.floor(state.coins + 1e-9));
  });
  document.querySelectorAll("[data-tokens]").forEach((el) => {
    el.textContent = fmtInt(state.tokens);
  });
  if (reportBtn) reportBtn.hidden = !state.lastReport;

  const cap = G.focusMax(state);
  for (const animal of state.animals) {
    const text = document.querySelector(`[data-focus-text="${animal.id}"]`);
    if (text) text.textContent = `${fmtFocus(animal.focus)} / ${cap}`;
    document.querySelectorAll(`[data-focus-pip="${animal.id}"]`).forEach((pip, i) => {
      const v = animal.focus - i;
      pip.classList.toggle("on", v >= 0.999);
      pip.classList.toggle("half", v > 0.001 && v < 0.999);
    });
  }

  state.research.slots.forEach((slot, i) => {
    if (!slot.lineId) return;
    const bar = document.querySelector(`[data-slot-bar="${i}"]`);
    const rem = document.querySelector(`[data-slot-remaining="${i}"]`);
    if (bar) {
      const pct = Math.max(0, Math.min(100, 100 * (1 - slot.remainingMs / Math.max(1, slot.totalMs))));
      bar.style.width = pct.toFixed(2) + "%";
    }
    if (rem) rem.textContent = `noch ${fmtDuration(slot.remainingMs)}`;
  });

  document.querySelectorAll("[data-need-coins]").forEach((btn) => {
    const needCoins = Number(btn.dataset.needCoins || 0);
    const needTokens = Number(btn.dataset.needTokens || 0);
    btn.disabled = state.coins + 1e-9 < needCoins || state.tokens < needTokens;
  });

  document.querySelectorAll("[data-run-animal]").forEach((btn) => {
    const animal = state.animals.find((a) => a.id === btn.dataset.runAnimal);
    btn.disabled = !animal || animal.focus < 1 - 1e-9;
  });

  const frontEgg = state.incubator?.queue?.[0];
  if (frontEgg) {
    const fill = document.querySelector("[data-incubator-fill]");
    const rem = document.querySelector("[data-incubator-remaining]");
    if (fill) {
      const pct = Math.max(0, Math.min(100, 100 * (1 - frontEgg.remainingMs / Math.max(1, frontEgg.totalMs))));
      fill.style.width = pct.toFixed(2) + "%";
    }
    if (rem) rem.textContent = `noch ${fmtDuration(frontEgg.remainingMs)}`;
  }
}

/* ---------- Modale ---------- */

function openModal(html, className = "") {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="modal-backdrop"><div class="modal ${className}" role="dialog" aria-modal="true">${html}</div></div>`;
  document.body.classList.add("modal-open");
  const focusEl = modalRoot.querySelector("input, [data-autofocus], button");
  if (focusEl) focusEl.focus({ preventScroll: true });
}

function closeModal() {
  modalRoot.innerHTML = "";
  if (!battle) document.body.classList.remove("modal-open");
  if (pendingReport && !battle) {
    const report = pendingReport;
    pendingReport = null;
    showReportModal(report);
    return;
  }
  updateLive();
}

function queueReport(report) {
  if (battle || modalRoot.hasChildNodes()) {
    if (!pendingReport || report.creditedMs >= pendingReport.creditedMs) pendingReport = report;
    return;
  }
  showReportModal(report);
}

function showReportModal(report, opts = {}) {
  state.lastReport = report;
  G.saveState(state);
  const away = report.awayMs ?? report.creditedMs ?? 0;
  const credited = report.creditedMs ?? 0;
  const capped = report.capped || away > OFFLINE_CAP_MS + 500;

  const focusRows = (report.focusGained || []).filter((r) => r.gain > 0.005);
  const researchRows = [];
  for (const done of report.researchDone || []) {
    researchRows.push(`${getLine(done.lineId)?.icon || "📖"} ${getLine(done.lineId)?.name || done.lineId} Stufe ${done.level} fertig`);
  }
  for (const stopped of report.researchStopped || []) {
    researchRows.push(
      `${getLine(stopped.lineId)?.icon || "📖"} ${getLine(stopped.lineId)?.name || stopped.lineId} gestoppt – zu wenig Münzen`
    );
  }
  for (const run of report.running || []) {
    researchRows.push(`${getLine(run.lineId)?.icon || "📖"} ${run.name} läuft weiter → Stufe ${run.targetLevel}`);
  }
  let shownRows = researchRows.slice(0, 5);
  let moreRows = researchRows.length - shownRows.length;
  const researchHtml = shownRows.length
    ? `<ul class="report-list">${shownRows.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>${
        moreRows > 0 ? `<span class="report-more">… und ${moreRows} weitere</span>` : ""
      }`
    : `<span class="report-empty">Keine Forschung aktiv.</span>`;

  const focusDetails = focusRows.length
    ? `<span class="report-sub">${focusRows.map((r) => `${esc(r.name)} +${fmtFocus(r.gain)}`).join(" · ")}</span>`
    : "";

  const hatchRows = (report.incubatorHatched || []).map((h) =>
    h.isNew
      ? `🥚 ${h.name} ist geschlüpft – neue Art!`
      : `🥚 ${h.name} ist geschlüpft – doppelt, +${h.tokensGained} Trainingsmarken`
  );
  const hatchShown = hatchRows.slice(0, 5);
  const hatchMore = hatchRows.length - hatchShown.length;
  const hatchHtml = hatchRows.length
    ? `<div class="report-card research-card">
        <span class="report-icon" aria-hidden="true">🪺</span>
        <small>Brutkasten</small>
        <ul class="report-list">${hatchShown.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
        ${hatchMore > 0 ? `<span class="report-more">… und ${hatchMore} weitere</span>` : ""}
      </div>`
    : "";

  const timeLine = capped
    ? `Du warst ${fmtDuration(away)} weg. Angerechnet wurden <strong>12 Std. 0 Min.</strong> – mehr gibt das Offline-Fenster nicht her.`
    : `Du warst ${fmtDuration(away)} weg. Der Hof hat in dieser Zeit ruhig weitergemacht.`;

  openModal(
    `
      <div class="report-head">
        <div class="moon-badge" aria-hidden="true">🌙</div>
        <div>
          <div class="eyebrow">${opts.demo ? "Demo · 12 Stunden" : "Offline-Bericht"}</div>
          <h2>Willkommen zurück!</h2>
          <p class="report-lead">${timeLine}</p>
        </div>
      </div>
      ${capped ? `<p class="report-hint">Nach 12 Stunden pausiert der Hof. Es geht nichts verloren – er wartet einfach auf dich.</p>` : ""}
      <div class="report-stats">
        <div class="report-card">
          <span class="report-icon" aria-hidden="true">🪙</span>
          <small>Münzen verdient</small>
          <strong>+${fmtInt(report.coinsEarned || 0)}</strong>
          ${
            (report.coinsSpent || 0) > 0.5
              ? `<span class="report-sub">davon −${fmtInt(report.coinsSpent)} für Auto-Forschung</span>`
              : `<span class="report-sub">${report.coinsEarned > 0 ? "von arbeitenden Tieren" : "niemand hat gearbeitet"}</span>`
          }
        </div>
        <div class="report-card">
          <span class="report-icon" aria-hidden="true">✨</span>
          <small>Fokus getankt</small>
          <strong>+${fmtFocus(report.totalFocusGained || 0)}</strong>
          ${focusDetails || `<span class="report-sub">${credited > 0 ? "Fokus ist aufgefrischt" : ""}</span>`}
        </div>
      </div>
      <div class="report-card research-card">
        <span class="report-icon" aria-hidden="true">📖</span>
        <small>Forschung</small>
        ${researchHtml}
      </div>
      ${hatchHtml}
      <p class="muted center report-foot">Nichts geht verloren. Was als Nächstes passiert, entscheidest du jetzt.</p>
      <button class="btn primary wide" data-action="close-modal" data-autofocus>Zum Hof</button>
    `,
    "report-modal"
  );
  updateLive();
}

function showQueuedEggModal(result) {
  const rarity = RARITIES[result.rarity];
  const waitMs = result.egg?.remainingMs ?? (result.rarity === "legendary" ? LEGENDARY_EGG.hatchMs : INCUBATOR.hatchMs);
  openModal(
    `
      <div class="eyebrow">Im Brutkasten</div>
      <div class="big-emoji egg-glow ${result.rarity}" aria-hidden="true">${result.rarity === "legendary" ? "✨" : "🥚"}</div>
      <h2>${result.rarity === "legendary" ? "Legendäres Ei" : `${rarity.label}es Ei`}</h2>
      <div class="tag-row center"><span class="rarity-tag ${result.rarity}">${rarity.label}</span></div>
      <p class="ability-lead">Das Ei liegt im Brutkasten – Schlupf in <strong>${fmtDuration(waitMs)}</strong></p>
      <p class="small-note">${
        result.rarity === "legendary"
          ? "Daraus schlüpft eines der legendären Tiere."
          : "Der Brutkasten brütet die Eier nacheinander aus – auch offline."
      }</p>
      ${result.rarity !== "legendary" ? `<p class="price-note">Nächstes Ei: <strong>${fmtInt(G.eggPrice(state))} 🪙</strong></p>` : ""}
      <button class="btn primary wide" data-action="close-modal" data-autofocus>Alles klar!</button>`,
    "egg-modal"
  );
}

function showEggModal(result) {
  if (result.queued) {
    showQueuedEggModal(result);
    return;
  }
  const sp = result.species;
  const rarity = RARITIES[result.rarity];
  let body = "";
  if (result.isNew) {
    body = `
      <div class="eyebrow">Aus dem Ei geschlüpft</div>
      <div class="big-emoji egg-glow ${result.rarity}" aria-hidden="true">${sp.emoji}</div>
      <h2>${esc(sp.name)}</h2>
      <div class="tag-row center">
        <span class="rarity-tag ${result.rarity}">${rarity.label}</span>
        <span class="species-tag">${sp.hp} Herz · ${sp.atk} Biss</span>
      </div>
      <p class="ability-lead">${sp.ability.icon} <strong>${esc(sp.ability.name)}</strong><br><span class="muted">${esc(
        sp.ability.desc
      )}</span></p>
      <p class="small-note">Es ruht sich erst einmal aus. Du entscheidest, ob es arbeitet.</p>
      ${
        result.slotUnlockedNow
          ? `<div class="unlock-banner">📖 Drittes Tier! Der zweite Forschungsplatz ist jetzt offen.</div>`
          : ""
      }`;
  } else {
    body = `
      <div class="eyebrow">Schon in deiner Sammlung</div>
      <div class="big-emoji egg-glow ${result.rarity}" aria-hidden="true">${sp.emoji}</div>
      <h2>${esc(sp.name)} doppelt</h2>
      <div class="tag-row center"><span class="rarity-tag ${result.rarity}">${rarity.label}</span></div>
      <p class="ability-lead">Als Dank für das doppelte Tier bekommst du <strong>+${
        result.tokensGained
      } Trainingsmarken</strong>.</p>
      <p class="small-note">Mit Marken baust du die Fähigkeiten deiner Tierarten aus.</p>`;
  }
  openModal(
    `${body}
      <p class="price-note">Nächstes Ei: <strong>${fmtInt(G.eggPrice(state))} 🪙</strong></p>
      <button class="btn primary wide" data-action="close-modal" data-autofocus>Schön!</button>`,
    "egg-modal"
  );
}

function openRenameModal(animalId) {
  const animal = state.animals.find((a) => a.id === animalId);
  if (!animal) return;
  const sp = G.getSpecies(animal.speciesId);
  openModal(
    `<form id="rename-form" data-animal="${animal.id}" class="rename-form">
      <div class="eyebrow">${sp.emoji} ${esc(sp.name)}</div>
      <h2>Wie soll dein Tier heißen?</h2>
      <p class="muted">Bis zu 18 Zeichen. Leer lassen setzt den Artnamen.</p>
      <input id="rename-input" name="name" maxlength="18" value="${esc(animal.name)}" placeholder="${esc(
      sp.name
    )}" autocomplete="off">
      <div class="modal-actions">
        <button type="button" class="btn ghost" data-action="close-modal">Abbrechen</button>
        <button type="submit" class="btn primary">Speichern</button>
      </div>
    </form>`,
    "rename-modal"
  );
  const input = document.getElementById("rename-input");
  if (input) {
    input.focus();
    input.select();
  }
}

function openResetModal() {
  openModal(
    `<div class="confirm-box">
      <div class="big-emoji small" aria-hidden="true">🧹</div>
      <h2>Neu anfangen?</h2>
      <p class="muted">Dein Hof, alle Tiere und die Forschung werden gelöscht. Das lässt sich nicht rückgängig machen.</p>
      <div class="modal-actions">
        <button class="btn ghost" data-action="close-modal" data-autofocus>Abbrechen</button>
        <button class="btn danger" data-action="confirm-reset">Alles löschen</button>
      </div>
    </div>`,
    "confirm-modal"
  );
}

/* ---------- Aktionen ---------- */

function demoOffline() {
  if (battle) return;
  const now = Date.now();
  state.lastUpdate = now - OFFLINE_CAP_MS;
  const report = G.settle(state, now, { forceReport: true });
  G.saveState(state);
  renderApp();
  updateLive();
  showReportModal(report, { demo: true });
}

function handleBuyEgg() {
  const result = G.buyEgg(state);
  if (!result.ok) {
    toast(result.msg);
    return;
  }
  G.saveState(state);
  renderApp();
  updateLive();
  showEggModal(result);
}

function openRunHub() {
  const entries = G.availableRunAnimals(state);
  const rows = entries
    .map(({ animal, species, canRun, reason }) => {
      const stats = G.combatStatsFor(state, animal.id) || { hp: species.hp, atk: species.atk };
      const itemId = G.equippedItemId(state, animal.id);
      const item = itemId ? G.getItem(itemId) : null;
      return `
        <div class="run-entry ${canRun ? "" : "is-tired"}">
          <span class="run-entry-icon" aria-hidden="true">${species.emoji}</span>
          <div class="run-entry-main">
            <strong>${esc(animal.name)}</strong>
            <span class="run-entry-meta">${esc(species.name)} · ❤️ ${stats.hp} · ⚔️ ${stats.atk} · ✨ ${fmtFocus(animal.focus)}${
              item ? ` · ${item.icon} ${esc(item.name)}` : ""
            }</span>
            ${canRun ? "" : `<span class="run-entry-reason">${esc(reason)}</span>`}
          </div>
          <button class="btn small gold" data-action="start-run" data-animal="${animal.id}" data-run-animal="${animal.id}" ${
            canRun ? "" : "disabled"
          }>🌲 Starten</button>
        </div>`;
    })
    .join("");
  openModal(
    `
      <div class="eyebrow">Roguelite-Run · Zugang</div>
      <h2>🌲 Wildpfad</h2>
      <p class="muted">Wähle ein Tier mit mindestens 1 Fokus. Drei Kämpfe warten auf dich. Sieg und Niederlage bringen Münzen und Trainingsmarken; der erste Sieg schaltet die Forschung „Kräuterkunde“ frei.</p>
      <div class="run-entry-list">${rows}</div>
      <p class="small-note">Tipp: Items und Hof-Deko erhöhen Werte und Beute. Fokus lädt sich mit der Zeit wieder auf.</p>
      <div class="modal-actions"><button class="btn ghost" data-action="close-modal">Schließen</button></div>`,
    "run-hub-modal"
  );
}

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;

  if (action === "modal-backdrop") {
    if (event.target === el) closeModal();
    return;
  }
  if (el.disabled) return;

  switch (action) {
    case "close-modal":
      closeModal();
      break;
    case "show-report":
      if (state.lastReport) showReportModal(state.lastReport);
      break;
    case "set-mode": {
      const animal = state.animals.find((a) => a.id === el.dataset.animal);
      if (!animal) break;
      animal.mode = el.dataset.mode === "work" ? "work" : "rest";
      G.saveState(state);
      renderApp();
      updateLive();
      break;
    }
    case "rename":
      openRenameModal(el.dataset.animal);
      break;
    case "start-run":
      handleStartRun(el.dataset.animal);
      break;
    case "toggle-auto":
      G.toggleAuto(state, Number(el.dataset.slot));
      G.saveState(state);
      renderApp();
      updateLive();
      break;
    case "pause-research":
      G.pauseResearch(state, Number(el.dataset.slot));
      G.saveState(state);
      renderApp();
      updateLive();
      toast("Forschung pausiert – Zeit und Münzen bleiben erhalten.");
      break;
    case "start-research": {
      const result = G.startResearch(state, el.dataset.line);
      if (!result.ok) {
        toast(result.msg);
        break;
      }
      G.saveState(state);
      renderApp();
      updateLive();
      break;
    }
    case "upgrade-ability": {
      const result = G.upgradeAbility(state, el.dataset.species, Number(el.dataset.track));
      if (!result.ok) {
        toast(result.msg);
        break;
      }
      G.saveState(state);
      renderApp();
      updateLive();
      break;
    }
    case "buy-egg":
      handleBuyEgg();
      break;
    case "open-run-hub":
      openRunHub();
      break;
    case "buy-incubator": {
      const result = G.buyIncubator(state);
      if (!result.ok) {
        toast(result.msg);
        break;
      }
      G.saveState(state);
      renderApp();
      updateLive();
      toast("Brutkasten gekauft – Eier schlüpfen jetzt im Brutkasten.");
      break;
    }
    case "buy-legendary-egg": {
      const result = G.buyLegendaryEgg(state);
      if (!result.ok) {
        toast(result.msg);
        break;
      }
      G.saveState(state);
      renderApp();
      updateLive();
      showQueuedEggModal(result);
      break;
    }
    case "buy-item": {
      const result = G.buyItem(state, el.dataset.item);
      if (!result.ok) {
        toast(result.msg);
        break;
      }
      G.saveState(state);
      renderApp();
      updateLive();
      toast(`${result.item.icon} ${result.item.name} gekauft – lege es in der Tierkarte an.`);
      break;
    }
    case "buy-decoration": {
      const result = G.buyDecoration(state, el.dataset.deco);
      if (!result.ok) {
        toast(result.msg);
        break;
      }
      G.saveState(state);
      renderApp();
      updateLive();
      toast(`${result.decoration.icon} ${result.decoration.name} gekauft – jetzt aufstellen.`);
      break;
    }
    case "toggle-decoration": {
      const result = G.toggleDecoration(state, el.dataset.deco);
      if (!result.ok) {
        toast(result.msg);
        break;
      }
      G.saveState(state);
      renderApp();
      updateLive();
      break;
    }
    case "simulate-offline":
      demoOffline();
      break;
    case "reset-game":
      openResetModal();
      break;
    case "confirm-reset":
      resetting = true;
      G.clearSave();
      location.reload();
      break;
    default:
      break;
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("#rename-form");
  if (!form) return;
  event.preventDefault();
  const input = form.querySelector("#rename-input");
  G.renameAnimal(state, form.dataset.animal, input ? input.value : "");
  G.saveState(state);
  closeModal();
  renderApp();
  updateLive();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modalRoot.hasChildNodes() && !battle) closeModal();
});

app.addEventListener(
  "toggle",
  (event) => {
    const details = event.target.closest ? event.target.closest("details[data-ability-for]") : null;
    if (!details) return;
    if (details.open) openAbilities.add(details.dataset.abilityFor);
    else openAbilities.delete(details.dataset.abilityFor);
  },
  true
);

app.addEventListener("change", (event) => {
  const select = event.target.closest ? event.target.closest("[data-animal-item]") : null;
  if (!select) return;
  const animalId = select.dataset.animalItem;
  const itemId = select.value;
  const result = itemId ? G.equipItem(state, animalId, itemId) : G.unequipItem(state, animalId);
  if (!result.ok) toast(result.msg);
  G.saveState(state);
  renderApp();
  updateLive();
});

/* ---------- Mini-Lauf ---------- */

function handleStartRun(animalId) {
  if (battle) return;
  const result = G.startMiniRun(state, animalId);
  if (!result.ok) {
    toast(result.msg);
    return;
  }
  G.saveState(state);
  if (modalRoot.hasChildNodes()) modalRoot.innerHTML = "";
  renderApp();
  updateLive();
  beginBattle(result.animal, result.species);
}

function beginBattle(animal, species) {
  const values = G.getAbilityValues(state, species.id);
  const stats = G.combatStatsFor(state, animal.id) || { hp: species.hp, atk: species.atk };
  battle = {
    animalId: animal.id,
    animalName: animal.name,
    species,
    atk: stats.atk,
    values,
    stageIndex: 0,
    combatTime: 0,
    hero: {
      hp: stats.hp,
      maxHp: stats.hp,
      shield: 0,
      shieldUntil: 0,
      buffPct: 0,
      buffUntil: 0,
      hasteUntil: 0,
      hotRate: 0,
      hotUntil: 0,
      lootBonus: 0,
    },
    enemy: null,
    abilityCd: 0,
    heroTimer: 0,
    transitionMs: 0,
    pendingWin: false,
    ended: false,
    log: [],
    lastFrame: performance.now(),
    timer: null,
  };
  document.body.classList.add("modal-open");
  overlayRoot.innerHTML = `
    <div class="battle-overlay" role="dialog" aria-modal="true" aria-label="Mini-Lauf Wildpfad">
      <div class="battle-panel">
        <div class="battle-head">
          <div>
            <div class="eyebrow">Mini-Lauf</div>
            <h2>🌲 Wildpfad</h2>
          </div>
          <div class="battle-head-right">
            <div class="stage-dots" id="stage-dots"></div>
            <span class="speed-chip" title="Im Mini-Lauf läuft die Kampfzeit schneller.">Zeit ×${RUN.speed}</span>
          </div>
        </div>
        <div id="battle-content"></div>
        <div class="battle-log" id="battle-log" aria-live="polite"></div>
      </div>
    </div>`;
  startStage(0);
  battle.timer = setInterval(battleTick, 100);
}

function updateStageDots(won = null) {
  const dots = document.getElementById("stage-dots");
  if (!dots || !battle) return;
  dots.innerHTML = RUN.stages
    .map((stage, i) => {
      let cls = "stage-dot";
      if (won === true) cls += " done";
      else if (won === false && battle.stageIndex === i) cls += " lost";
      else if (i < battle.stageIndex) cls += " done";
      else if (i === battle.stageIndex) cls += " active";
      return `<span class="${cls}" title="${esc(stage.name)}"></span>`;
    })
    .join("");
}

function renderLog() {
  const logEl = document.getElementById("battle-log");
  if (!logEl || !battle) return;
  logEl.innerHTML = battle.log.map((line) => `<div class="log-line">${esc(line)}</div>`).join("");
  logEl.scrollTop = logEl.scrollHeight;
}

function addLog(message) {
  if (!battle) return;
  battle.log.push(message);
  if (battle.log.length > 5) battle.log.shift();
  renderLog();
}

function startStage(index) {
  battle.stageIndex = index;
  const def = RUN.stages[index];
  battle.enemy = {
    ...def,
    hp: def.hp,
    maxHp: def.hp,
    attackTimer: def.attackEvery,
    stunUntil: 0,
    burnUntil: 0,
    burnDps: 0,
  };
  battle.combatTime = 0;
  battle.abilityCd = 0;
  battle.heroTimer = 0.9;
  battle.transitionMs = 0;
  battle.pendingWin = false;
  const hero = battle.hero;
  hero.shield = 0;
  hero.shieldUntil = 0;
  hero.buffPct = 0;
  hero.buffUntil = 0;
  hero.hasteUntil = 0;
  hero.hotRate = 0;
  hero.hotUntil = 0;
  battle.log = [];
  renderStageView();
  addLog(`Abschnitt ${index + 1}: ${def.name} stellt sich dir in den Weg.`);
}

function renderStageView() {
  const content = document.getElementById("battle-content");
  if (!content || !battle) return;
  const sp = battle.species;
  const enemy = battle.enemy;
  content.innerHTML = `
    <div class="battle-arena">
      <div class="fighter hero">
        <div class="fighter-emoji" aria-hidden="true">${sp.emoji}</div>
        <div class="fighter-name">${esc(battle.animalName)}</div>
        <div class="hp-bar"><div class="hp-fill hero-fill" id="hero-hp-fill"></div></div>
        <div class="hp-text" id="hero-hp-text"></div>
        <div class="status-row" id="hero-status"></div>
      </div>
      <div class="battle-vs" aria-hidden="true">⚔️</div>
      <div class="fighter enemy">
        <div class="fighter-emoji" aria-hidden="true">${enemy.emoji}</div>
        <div class="fighter-name">${esc(enemy.name)}</div>
        <div class="hp-bar"><div class="hp-fill enemy-fill" id="enemy-hp-fill"></div></div>
        <div class="hp-text" id="enemy-hp-text"></div>
        <div class="status-row" id="enemy-status"></div>
      </div>
    </div>
    <div class="ability-strip">
      <div class="ability-strip-icon" aria-hidden="true">${sp.ability.icon}</div>
      <div class="ability-strip-main">
        <div class="ability-strip-top"><strong>${esc(sp.ability.name)}</strong><span class="ability-state" id="ability-text"></span></div>
        <div class="ability-bar"><div class="ability-fill" id="ability-fill"></div></div>
      </div>
    </div>`;
  updateStageDots();
  updateBattleDom();
}

function updateBattleDom() {
  if (!battle || !battle.enemy) return;
  const hero = battle.hero;
  const enemy = battle.enemy;
  const t = battle.combatTime;
  const setBar = (id, value, max) => {
    const el = document.getElementById(id);
    if (el) el.style.width = `${Math.max(0, Math.min(100, (100 * value) / Math.max(1, max)))}%`;
  };
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setBar("hero-hp-fill", hero.hp, hero.maxHp);
  setText("hero-hp-text", `${Math.ceil(hero.hp)} / ${hero.maxHp} Herz`);
  setBar("enemy-hp-fill", enemy.hp, enemy.maxHp);
  setText("enemy-hp-text", `${Math.ceil(enemy.hp)} / ${enemy.maxHp} Herz`);

  let heroChips = "";
  if (hero.shield > 0.5 && hero.shieldUntil > t) heroChips += `<span class="chip shield">🛡 ${Math.ceil(hero.shield)}</span>`;
  if (hero.buffUntil > t && hero.buffPct > 0) heroChips += `<span class="chip buff">💪 +${Math.round(hero.buffPct)} %</span>`;
  if (hero.hasteUntil > t) heroChips += `<span class="chip buff">💨 schnell</span>`;
  if (hero.hotUntil > t && hero.hotRate > 0) heroChips += `<span class="chip heal">🌿 +${hero.hotRate}/s</span>`;
  const heroStatus = document.getElementById("hero-status");
  if (heroStatus) heroStatus.innerHTML = heroChips;

  let enemyChips = "";
  if (enemy.stunUntil > t) enemyChips += `<span class="chip stun">💫 betäubt</span>`;
  if (enemy.burnUntil > t) enemyChips += `<span class="chip burn">🔥 ${enemy.burnDps}/s</span>`;
  const enemyStatus = document.getElementById("enemy-status");
  if (enemyStatus) enemyStatus.innerHTML = enemyChips;

  const cdTotal = Math.max(1, battle.values[2]);
  const abilityText = document.getElementById("ability-text");
  if (abilityText) {
    abilityText.textContent = battle.abilityCd <= 0.01 ? "bereit" : `Abklingzeit ${Math.ceil(battle.abilityCd)} s`;
  }
  const abilityFill = document.getElementById("ability-fill");
  if (abilityFill) {
    abilityFill.style.width = `${Math.max(0, Math.min(100, 100 * (1 - battle.abilityCd / cdTotal)))}%`;
  }
}

function damageEnemy(amount) {
  if (!battle || battle.ended || battle.transitionMs > 0) return;
  battle.enemy.hp = Math.max(0, battle.enemy.hp - amount);
  if (battle.enemy.hp <= 0) handleEnemyDown();
}

function handleEnemyDown() {
  if (!battle || battle.transitionMs > 0 || battle.ended) return;
  const last = battle.stageIndex >= RUN.stages.length - 1;
  const hero = battle.hero;
  const before = hero.hp;
  if (RUN.healBetween > 0) hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * RUN.healBetween);
  const healed = Math.round(hero.hp - before);
  if (last) addLog(`${battle.enemy.name} ist besiegt! Der Weg ist frei.`);
  else if (healed > 0) addLog(`${battle.enemy.name} ist besiegt! Du holst Luft: +${healed} Herz.`);
  else addLog(`${battle.enemy.name} ist besiegt!`);
  battle.pendingWin = last;
  battle.transitionMs = last ? 1300 : 1100;
  updateBattleDom();
}

function castAbility() {
  const [v1, v2, v3] = battle.values;
  const type = battle.species.ability.type;
  const t = battle.combatTime;
  const hero = battle.hero;
  const enemy = battle.enemy;
  const name = battle.species.ability.name;
  const icon = battle.species.ability.icon;
  const who = battle.animalName;
  battle.abilityCd = v3;
  switch (type) {
    case "stomp":
      enemy.stunUntil = Math.max(enemy.stunUntil, t + v2);
      addLog(`${icon} ${who} wirkt ${name}: ${Math.round(v1)} Schaden, ${fmtNum(v2)} s betäubt.`);
      damageEnemy(v1);
      break;
    case "windstep":
      hero.lootBonus = Math.max(hero.lootBonus, v1);
      hero.hasteUntil = Math.max(hero.hasteUntil, t + v2);
      addLog(`${icon} ${who} wirkt ${name}: +${Math.round(v1)} % Beute, schnelle Angriffe für ${fmtNum(v2)} s.`);
      break;
    case "shield":
      hero.shield = Math.max(hero.shield, v1);
      hero.shieldUntil = Math.max(hero.shieldUntil, t + v2);
      addLog(`${icon} ${who} wirkt ${name}: ${Math.round(v1)} Schild für ${fmtNum(v2)} s.`);
      break;
    case "rally":
      hero.buffPct = Math.max(hero.buffPct, v1);
      hero.buffUntil = Math.max(hero.buffUntil, t + v2);
      addLog(`${icon} ${who} wirkt ${name}: +${Math.round(v1)} % Schaden für ${fmtNum(v2)} s.`);
      break;
    case "burn":
      enemy.burnDps = Math.max(enemy.burnDps, v1);
      enemy.burnUntil = Math.max(enemy.burnUntil, t + v2);
      addLog(`${icon} ${who} wirkt ${name}: ${Math.round(v1)} Brandschaden/s für ${fmtNum(v2)} s.`);
      break;
    case "heal":
      hero.hotRate = Math.max(hero.hotRate, v1);
      hero.hotUntil = Math.max(hero.hotUntil, t + v2);
      addLog(`${icon} ${who} wirkt ${name}: +${Math.round(v1)} Herz/s für ${fmtNum(v2)} s.`);
      break;
    default:
      break;
  }
}

function battleTick() {
  if (!battle || battle.ended) return;
  const now = performance.now();
  const dtReal = Math.min(0.25, Math.max(0.001, (now - battle.lastFrame) / 1000));
  battle.lastFrame = now;

  if (battle.transitionMs > 0) {
    battle.transitionMs -= dtReal * 1000;
    if (battle.transitionMs <= 0) {
      if (battle.pendingWin) finishBattle(true);
      else startStage(battle.stageIndex + 1);
    }
    return;
  }

  const dt = dtReal * RUN.speed;
  battle.combatTime += dt;
  const t = battle.combatTime;
  const hero = battle.hero;
  const enemy = battle.enemy;

  if (enemy.burnUntil > t) {
    damageEnemy(enemy.burnDps * dt);
    if (battle.transitionMs > 0 || battle.ended) {
      updateBattleDom();
      return;
    }
  }
  if (hero.hotUntil > t && hero.hotRate > 0) {
    hero.hp = Math.min(hero.maxHp, hero.hp + hero.hotRate * dt);
  }
  if (hero.shieldUntil <= t) hero.shield = 0;

  if (battle.abilityCd > 0) battle.abilityCd = Math.max(0, battle.abilityCd - dt);
  if (battle.abilityCd <= 0.001) {
    castAbility();
    if (battle.transitionMs > 0 || battle.ended) {
      updateBattleDom();
      return;
    }
  }

  battle.heroTimer -= dt;
  if (battle.heroTimer <= 0) {
    const every = RUN.heroAttackEvery * (hero.hasteUntil > t ? 0.7 : 1);
    battle.heroTimer += every;
    if (battle.heroTimer < 0) battle.heroTimer = every;
    const mult = hero.buffUntil > t ? 1 + hero.buffPct / 100 : 1;
    const dmg = Math.max(1, Math.round(battle.atk * mult));
    addLog(`${battle.animalName} greift an: ${dmg} Schaden.`);
    damageEnemy(dmg);
    if (battle.transitionMs > 0 || battle.ended) {
      updateBattleDom();
      return;
    }
  }

  if (!(enemy.stunUntil > t)) {
    enemy.attackTimer -= dt;
    if (enemy.attackTimer <= 0) {
      enemy.attackTimer += enemy.attackEvery;
      if (enemy.attackTimer < 0) enemy.attackTimer = enemy.attackEvery;
      let dmg = enemy.atk;
      let absorbed = 0;
      if (hero.shield > 0 && hero.shieldUntil > t) {
        absorbed = Math.min(hero.shield, dmg);
        hero.shield -= absorbed;
        dmg -= absorbed;
      }
      hero.hp = Math.max(0, hero.hp - dmg);
      addLog(
        `${enemy.name} trifft dich: ${enemy.atk} Schaden${
          absorbed > 0 ? `, ${Math.round(absorbed)} fängt dein Schild ab` : ""
        }.`
      );
      if (hero.hp <= 0) {
        updateBattleDom();
        finishBattle(false);
        return;
      }
    }
  }

  updateBattleDom();
}

function finishBattle(won) {
  if (!battle || battle.ended) return;
  battle.ended = true;
  if (battle.timer) clearInterval(battle.timer);
  const result = G.finishMiniRun(state, battle.animalId, won, battle.hero.lootBonus);
  G.saveState(state);

  const content = document.getElementById("battle-content");
  const logEl = document.getElementById("battle-log");
  if (logEl) logEl.style.display = "none";
  updateStageDots(won);
  if (content) {
    content.innerHTML = `
      <div class="battle-result">
        <div class="big-emoji" aria-hidden="true">${won ? battle.species.emoji : "🍃"}</div>
        <h2>${won ? "Geschafft!" : "Diesmal nicht geschafft."}</h2>
        <p class="result-lead">${
          won
            ? `${esc(battle.animalName)} kommt zufrieden aus dem Wildpfad zurück.`
            : `${esc(battle.animalName)} kommt müde zurück – aber mit Beute. Beim nächsten Mal klappt es.`
        }</p>
        <div class="reward-row">
          <div class="reward-tile"><span aria-hidden="true">🪙</span><strong>+${fmtInt(result.coins)}</strong><small>Münzen</small></div>
          <div class="reward-tile"><span aria-hidden="true">🎟️</span><strong>+${result.tokens}</strong><small>Trainingsmarken</small></div>
          <div class="reward-tile"><span aria-hidden="true">✨</span><strong>−1</strong><small>Fokus</small></div>
        </div>
        ${battle.hero.lootBonus > 0 ? `<p class="reward-note">🍂 Windschritt-Bonus: +${Math.round(battle.hero.lootBonus)} % Beute</p>` : ""}
        ${result.firstWin ? `<div class="unlock-banner light">🌿 Neue Forschung freigeschaltet: Kräuterkunde</div>` : ""}
        <button class="btn gold wide" id="battle-return" data-autofocus>Zurück zum Hof</button>
      </div>`;
    const btn = document.getElementById("battle-return");
    if (btn) btn.focus({ preventScroll: true });
  }
  renderApp();
  updateLive();
}

function closeBattle() {
  if (!battle || !battle.ended) return;
  if (battle.timer) clearInterval(battle.timer);
  battle = null;
  overlayRoot.innerHTML = "";
  document.body.classList.remove("modal-open");
  renderApp();
  updateLive();
  G.saveState(state);
  if (pendingReport) {
    const report = pendingReport;
    pendingReport = null;
    showReportModal(report);
  }
}

overlayRoot.addEventListener("click", (event) => {
  if (event.target.closest("#battle-return")) closeBattle();
});

/* ---------- Zeit und Speichern ---------- */

function announceHatches(report) {
  const hatched = report?.incubatorHatched || [];
  if (!hatched.length) return;
  const last = hatched[hatched.length - 1];
  toast(last.isNew ? `🥚 ${last.name} ist geschlüpft – neue Art!` : `🥚 ${last.name} doppelt · +${last.tokensGained} Marken`);
}

function onTick() {
  if (document.hidden) return;
  const report = G.settle(state, Date.now());
  if (report.creditedMs >= REPORT_MIN_MS) queueReport(report);
  const hatched = (report.incubatorHatched || []).length > 0;
  if (hasResearchNews(report) || hatched) renderApp();
  announceHatches(report);
  updateLive();
}

function onVisibility() {
  if (resetting) return;
  if (document.hidden) {
    G.settle(state, Date.now());
    G.saveState(state);
    return;
  }
  const report = G.settle(state, Date.now());
  if (report.creditedMs >= REPORT_MIN_MS) queueReport(report);
  const hatched = (report.incubatorHatched || []).length > 0;
  if (hasResearchNews(report) || hatched) renderApp();
  announceHatches(report);
  updateLive();
  G.saveState(state);
}

function init() {
  const bootReport = G.settle(state, Date.now());
  G.saveState(state);
  renderApp();
  updateLive();
  if (bootReport.creditedMs >= REPORT_MIN_MS) showReportModal(bootReport);

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", () => {
    if (resetting) return;
    G.settle(state, Date.now());
    G.saveState(state);
  });
  window.addEventListener("beforeunload", () => {
    if (resetting) return;
    G.settle(state, Date.now());
    G.saveState(state);
  });
  setInterval(onTick, 250);
  setInterval(() => {
    if (!resetting && !document.hidden) G.saveState(state);
  }, 5000);
}

init();
