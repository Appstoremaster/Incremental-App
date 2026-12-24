(() => {
  "use strict";
  // Runde 39: Langzeitspielwert-Regeln (Stufe, Gold, Arena, Dungeon, Markt) aus pixel-progression.js
  const P = window.MoosProgression;

  const SW = 640, SH = 360;
  // pixels per scene pixel; fitStage() picks the best integer value for the current screen
  let SCALE = 2, CW = SW * SCALE, CH = SH * SCALE;
  const BASE = "assets/pixel/";
  const canvas = document.getElementById("ranch-canvas");
  const ctx = canvas.getContext("2d");
  const bookLink = document.getElementById("open-book-link");
  const modal = document.getElementById("animal-modal");
  const closeBtn = modal.querySelector(".modal__close");
  const bookLeft = document.getElementById("book-left");
  const bookRight = document.getElementById("book-right");
  const bookLeaf = document.getElementById("book-leaf");
  const bookPrev = document.getElementById("book-prev");
  const bookNext = document.getElementById("book-next");
  const bookInfo = document.getElementById("book-info");
  const bookSearch = document.getElementById("book-search");
  const bookSuggest = document.getElementById("book-suggest");
  const errorEl = document.getElementById("stage-error");
  const stageEl = document.getElementById("stage");
  const fsBtn = document.getElementById("stage-fs");
  const rotateGate = document.getElementById("rotate-gate");
  const gameMq = window.matchMedia ? window.matchMedia("(orientation: landscape) and (max-height: 540px)") : { matches: false };
  const portraitMq = window.matchMedia ? window.matchMedia("(orientation: portrait) and (max-width: 600px)") : { matches: false };
  let fitTimer = 0;

  // Runde 43: globale Farm-Skalierung – alles auf der Farm (Gebäude, Gegenstände, Tiere) wird ein Tucken kleiner.
  // Hasen und Pfützen bleiben unverändert; die Hasen bleiben das kleinste Tier.
  const FARM_SCALE = 0.875;
  const FS = FARM_SCALE;
  const LANTERN_W = 22 * FS, LANTERN_H = 48 * FS, LANTERN_HEAD = 37 * FS;
  const BUILD_TOP = { house: 122 * FS, shed: 64 * FS, pen: 50 * FS };

  // Provisorische Funktionen – jeder Schalter lässt sich einzeln entfernen.
  const TENTATIVE = { jobs: true, markers: true, pet: true, snow: true, debug: true, layout: true };

  const petModal = document.getElementById("pet-modal");
  const petCanvas = document.getElementById("pet-canvas");
  const petTitle = document.getElementById("pet-title");
  const petBadge = document.getElementById("pet-badge");
  const petRole = document.getElementById("pet-role");
  const petNote = document.getElementById("pet-note");
  const petName = document.getElementById("pet-name");
  const petStatsEl = document.getElementById("pet-stats");
  const petJobsEl = document.getElementById("pet-jobs");
  const petJobHint = document.getElementById("pet-jobhint");
  const petHeart = document.getElementById("pet-heart");
  const petCloseBtn = petModal.querySelector(".modal__close");
  const petPets = document.getElementById("pet-pets");
  // Runde 31: vier Ausrüstungsplätze + Inventar im Tier-Fenster
  const petGearSlotsEl = document.getElementById("pet-gear-slots");
  const petGearInvEl = document.getElementById("pet-gear-inv");
  const petGearCountEl = document.getElementById("pet-gear-count");
  const petGearHintEl = document.querySelector("#pet-gear .pet__gear-hint");
  // Runde 37: oben Platz für hohe Artikel (Regenschirm, Ballon) über dem Kopf
  const PET_ART_PAD = 6, PET_ART_TOP = 16, PET_ART_S = 4;
  // Runde 37: Karten in Buch, Arbeit, Gehege und Stadt bekommen denselben Kopfraum
  const CARD_PAD_X = 6, CARD_PAD_TOP = 16, CARD_PAD_BOTTOM = 16, CARD_S = 2;
  // Runde 31: Haus-Menü
  const houseModal = document.getElementById("house-modal");
  const housePlayerInput = document.getElementById("house-player-name");
  const houseNameSave = document.getElementById("house-name-save");
  const houseNameNote = document.getElementById("house-name-note");
  const houseCharacterBtn = document.getElementById("house-character-btn");
  const houseOpenSettings = document.getElementById("house-open-settings");
  const houseInventoryEl = document.getElementById("house-inventory");
  const houseInvCountEl = document.getElementById("house-inv-count");
  // Runde 43: Haus-Ausbau, Bau-Katalog, Zuneigung und Futtertrog
  const houseMatsEl = document.getElementById("house-mats");
  const houseLevelNoteEl = document.getElementById("house-level-note");
  const houseLevelsEl = document.getElementById("house-levels");
  const houseBuildNoteEl = document.getElementById("house-build-note");
  const houseBuildEl = document.getElementById("house-build");
  // Runde 48: Lagerstufe im Haus-Menü, Tier-Level im Tier-Fenster, Brutkasten-Fenster
  const houseStorageNoteEl = document.getElementById("house-storage-note");
  const houseStorageEl = document.getElementById("house-storage");
  const incubatorModal = document.getElementById("incubator-modal");
  const incubatorHint = document.getElementById("incubator-hint");
  const incubatorBody = document.getElementById("incubator-body");
  const incubatorShopBtn = document.getElementById("incubator-shop-btn");
  const incubatorCloseBtn = incubatorModal ? incubatorModal.querySelector(".modal__close") : null;
  const petLevelMeta = document.getElementById("pet-level-meta");
  const petLevelFill = document.getElementById("pet-level-fill");
  const petLevelSpec = document.getElementById("pet-level-spec");
  const petLevelNext = document.getElementById("pet-level-next");
  const petAffFill = document.getElementById("pet-affection-fill");
  const petAffMeta = document.getElementById("pet-affection-meta");
  const petAffHint = document.getElementById("pet-affection-hint");
  const feedModal = document.getElementById("feed-modal");
  const feedTitle = document.getElementById("feed-title");
  const feedHint = document.getElementById("feed-hint");
  const feedList = document.getElementById("feed-list");
  const feedCloseBtn = feedModal ? feedModal.querySelector(".modal__close") : null;

  const debugModal = document.getElementById("debug-modal");
  const debugOpenBtn = document.getElementById("debug-open");
  const debugTable = document.getElementById("debug-table");
  const debugStatus = document.getElementById("debug-status");
  const debugCopy = document.getElementById("debug-copy");
  const debugReset = document.getElementById("debug-reset");
  const debugJson = document.getElementById("debug-json");
  const debugCloseBtn = debugModal.querySelector(".modal__close");

  const hudEl = document.getElementById("ranch-hud");
  // Runde 21: Oben links steht nur noch die freie Lagerkapazität (plus Edelsteine)
  const hudStorageEl = document.getElementById("hud-storage");
  const resLagerEl = document.getElementById("res-lager");
  // Runde 33: Erste HUD-Reihe mit Stein, Holz, Erz (Hover: Ertrag pro Minute) und Kiste (Lager)
  const hudRawRow = document.getElementById("hud-raw");
  const hudRawEls = {
    stein: document.getElementById("hud-stein"),
    holz: document.getElementById("hud-holz"),
    erz: document.getElementById("hud-erz"),
  };
  const resRawEls = {
    stein: document.getElementById("res-stein"),
    holz: document.getElementById("res-holz"),
    erz: document.getElementById("res-erz"),
  };
  const hudGemsEl = document.getElementById("hud-gems");
  // Runde 39: Gold und Spielerstufe oben links
  const hudGoldEl = document.getElementById("hud-gold");
  const resGoldEl = document.getElementById("res-gold");
  const hudLevelEl = document.getElementById("hud-level");
  const resLevelEl = document.getElementById("res-level");
  const debugLevelBtn = document.getElementById("debug-level");
  const debugKeyBtn = document.getElementById("debug-key");
  const hudHaresEl = document.getElementById("hud-hares");
  const gemEls = Array.from(document.querySelectorAll("#ranch-hud .hud__gem"));
  const debugHaresBtn = document.getElementById("debug-hares");
  const hubTitle = document.getElementById("hub-title");
  const areaUi = document.getElementById("area-ui");
  const areaBack = document.getElementById("area-back");
  const areaExitBtn = document.getElementById("area-exit");
  const siteBtns = Array.from(document.querySelectorAll(".area-ui .site"));
  const siteSubEls = {
    quarry: document.getElementById("site-sub-quarry"),
    ore: document.getElementById("site-sub-ore"),
    wood: document.getElementById("site-sub-wood"),
  };
  const workModal = document.getElementById("work-modal");
  const workTitle = document.getElementById("work-title");
  const workTotal = document.getElementById("work-total");
  const workSlots = document.getElementById("work-slots");
  const workList = document.getElementById("work-list");
  const workCount = document.getElementById("work-count");
  const workCloseBtn = workModal ? workModal.querySelector(".modal__close") : null;
  // Runde 11: Stadt Moosstadt, Truck-Fahrt, Edelsteine und Vögel (Runde 13: eigene Zeile unter den Ressourcen)
  const resGemsEl = document.getElementById("res-gems");
  const cityUi = document.getElementById("city-ui");
  const cityHome = document.getElementById("city-home"); // Runde 14: roter Truck unten am Stadteingang
  const cityBtns = Array.from(document.querySelectorAll(".city-site"));
  const cityModal = document.getElementById("city-modal");
  const cityTitle = document.getElementById("city-title");
  const cityHint = document.getElementById("city-hint");
  const cityBody = document.getElementById("city-body");
  const cityPurse = document.getElementById("city-purse");
  const cityNote = document.getElementById("city-note");
  const travelEl = document.getElementById("travel");
  const travelTitle = document.getElementById("travel-title");
  const cityCloseBtn = cityModal ? cityModal.querySelector(".modal__close") : null;
  const debugReadBtn = document.getElementById("debug-read");
  const debugCityBtn = document.getElementById("debug-city");
  const debugGemBtn = document.getElementById("debug-gem");
  // Runde 12: Stallgehege und Roster (max. 10 Tiere auf dem Hof)
  const penModal = document.getElementById("pen-modal");
  const penHint = document.getElementById("pen-hint");
  const penList = document.getElementById("pen-list");
  const penCount = document.getElementById("pen-count");
  const penCloseBtn = penModal ? penModal.querySelector(".modal__close") : null;
  // Runde 16: Futter-Knopf und Deko-Kiste
  const feedBtn = document.getElementById("feed-btn");
  // Runde 17: Musik-Auswahl (Hof/Stadt, je 3 Stücke) und An/Aus
  const musicPickerEl = document.getElementById("music-picker");
  const musicToggle = document.getElementById("music-toggle");
  const musicTrackEls = { farm: document.getElementById("music-tracks-farm"), city: document.getElementById("music-tracks-city") };
  const decoModal = document.getElementById("deco-modal");
  const decoHint = document.getElementById("deco-hint");
  const decoList = document.getElementById("deco-list");
  const decoCloseBtn = decoModal ? decoModal.querySelector(".modal__close") : null;
  // Runde 21: Lager, Laden-Seiten, Tiere entfernen
  const storageModal = document.getElementById("storage-modal");
  const storageHint = document.getElementById("storage-hint");
  const storageMeter = document.getElementById("storage-meter");
  const storageList = document.getElementById("storage-list");
  const storageCloseBtn = storageModal ? storageModal.querySelector(".modal__close") : null;
  // Runde 24: Briefkasten-Fenster (altmodischer Kasten mit Zeitschrift, Fähnchen und Post)
  const mailModal = document.getElementById("mail-modal");
  const mailTabs = document.getElementById("mail-tabs");
  const mailSheet = document.getElementById("mail-sheet");
  const mailFlagBtn = document.getElementById("mail-flag");
  const mailHint = document.getElementById("mail-hint");
  const mailCloseBtn = mailModal ? mailModal.querySelector(".modal__close") : null;
  const shopTabs = document.getElementById("shop-tabs");
  const debugRemoveEl = document.getElementById("debug-remove");
  const debugRestoreBtn = document.getElementById("debug-restore");
  // Runde 22: Layout-Werkstatt (Grafiken aufstellen, Objekte verschieben, Stadt verschieben, Wege bauen)
  const layoutOpenBtn = document.getElementById("layout-open");
  const layoutPanel = document.getElementById("layout-panel");
  const layoutCloseBtn = document.getElementById("layout-close");
  const layoutTabFarm = document.getElementById("layout-tab-farm");
  const layoutTabCity = document.getElementById("layout-tab-city");
  const layoutFarmPane = document.getElementById("layout-farm-pane");
  const layoutCityPane = document.getElementById("layout-city-pane");
  const layoutHintEl = document.getElementById("layout-hint");
  const layoutPickBtn = document.getElementById("layout-pick-btn");
  const layoutPickThumb = document.getElementById("layout-pick-thumb");
  const layoutPickLabel = document.getElementById("layout-pick-label");
  const layoutPickList = document.getElementById("layout-pick-list");
  const layoutPathTools = document.getElementById("layout-path-tools");
  const layoutPathDone = document.getElementById("layout-path-done");
  const layoutPathCancel = document.getElementById("layout-path-cancel");
  const layoutCustomTools = document.getElementById("layout-custom-tools");
  const layoutCustomCount = document.getElementById("layout-custom-count");
  const layoutPathDel = document.getElementById("layout-path-del");
  const layoutCityHint = document.getElementById("layout-city-hint");
  const layoutCityRange = document.getElementById("layout-city-range");
  const layoutCityLeft = document.getElementById("layout-city-left");
  const layoutCityRight = document.getElementById("layout-city-right");
  const layoutCityVal = document.getElementById("layout-city-val");
  const layoutCityGo = document.getElementById("layout-city-go");
  const layoutCityReset = document.getElementById("layout-city-reset");
  const layoutSaveBtn = document.getElementById("layout-save");
  const layoutResetBtn = document.getElementById("layout-reset");
  const layoutSavedEl = document.getElementById("layout-saved");
  const layoutJsonEl = document.getElementById("layout-json");
  const layoutCopyBtn = document.getElementById("layout-copy");
  const layoutDownloadBtn = document.getElementById("layout-download");
  const layoutImportBtn = document.getElementById("layout-import-btn");
  const layoutImportInput = document.getElementById("layout-import");
  const debugLayoutBtn = document.getElementById("debug-layout");
  // Runde 28: Einstellungen (Sprechblasen, Musik- und Soundeffekt-Lautstärke)
  const settingsOpenBtn = document.getElementById("settings-open");
  const settingsPanel = document.getElementById("settings-panel");
  const settingsCloseBtn = document.getElementById("settings-close");
  const settingsMusicRange = document.getElementById("settings-music");
  const settingsSfxRange = document.getElementById("settings-sfx");
  const settingsMusicVal = document.getElementById("settings-music-val");
  const settingsSfxVal = document.getElementById("settings-sfx-val");
  const settingsTabOptions = document.getElementById("settings-tab-options");
  const settingsTabHelp = document.getElementById("settings-tab-help");
  const settingsPaneOptions = document.getElementById("settings-pane-options");
  const settingsPaneHelp = document.getElementById("settings-pane-help");

  const JOBS = [
    { id: "work", label: "Arbeiten", desc: "Sammelt langsam Material – auch offline.", hint: "Arbeitet: Bringt langsam Material, auch wenn du weg bist.", icon: "work" },
    { id: "rest", label: "Ruhen", desc: "Chillt und erholt sich. Verliert nichts.", hint: "Ruht sich aus. Dabei verliert das Tier nichts.", icon: "rest" },
    { id: "run", label: "Mini-Lauf", desc: "Kurzer aktiver Einsatz mit Loot.", hint: "Bereit für einen kurzen Mini-Lauf.", icon: "run" },
  ];
  // Feste Werte pro Tier. Angriff, Verteidigung, Geschwindigkeit und Ausdauer gehen von 1 bis 10, Leben von 1 bis 100.
  // Runde 54: Jeder Wert trägt sein eigenes Symbol aus der Steinplatten-Familie.
  const STAT_DEFS = [
    { key: "attack", label: "Angriff", min: 1, max: 10, icon: "attack" },
    { key: "defense", label: "Verteidigung", min: 1, max: 10, icon: "defense" },
    { key: "health", label: "Leben", min: 1, max: 100, icon: "health" },
    { key: "speed", label: "Geschwindigkeit", min: 1, max: 10, icon: "speed" },
    { key: "stamina", label: "Ausdauer", min: 1, max: 10, icon: "stamina" },
  ];
  // Runde 54: Symbol aus der Steinplatten-Familie als Bildelement (24×24, pixelig).
  function uiIcon(name, title) {
    const im = document.createElement("img");
    im.className = "ui-ico ui-ico--sm";
    im.src = BASE + "ui-" + name + ".png";
    im.alt = "";
    im.width = 24;
    im.height = 24;
    im.draggable = false;
    if (title) im.title = title;
    return im;
  }
  // Runde 54: Beschriftung eines Run-Knopfes setzen, ohne das Symbol zu verlieren.
  function setBtnLabel(btn, iconName, text) {
    if (!btn) return;
    let lab = btn.querySelector(".run-btn__label");
    if (!lab) {
      const ico = btn.querySelector("img.ui-ico");
      btn.textContent = "";
      btn.append(ico || uiIcon(iconName));
      lab = document.createElement("span");
      lab.className = "run-btn__label";
      btn.append(lab);
    }
    lab.textContent = text;
  }
  // Runde 54: kleines Rohstoff-/Produkt-Symbol (14×14) für kompakte Zeilen.
  function resIcon(file, cls) {
    const im = document.createElement("img");
    im.className = "res-mini" + (cls ? " " + cls : "");
    im.src = BASE + file;
    im.alt = "";
    im.width = 14;
    im.height = 14;
    im.draggable = false;
    return im;
  }
  const STAT_BY_KEY = Object.fromEntries(STAT_DEFS.map((s) => [s.key, s]));
  const STAT_STORE_KEY = "mooswinkel.preview.stats.v1";

  let manifest = null;
  let bg = null, front = null, shadowImg = null;
  let shedImg = null;
  let shedAlpha = null;
  let shedAlphaW = 0, shedAlphaH = 0;
  let shedGlow = null;
  let shedHovered = false;
  let houseHovered = false; // Runde 32: Haus, Lager, Brutkasten und Briefkasten leuchten mit derselben Umrandung wie die Scheune
  // depth-sorted props (house, shed, trough, lanterns) and the live sky
  const propImgs = {};
  const houseLevelImgs = {}; // Runde 43: Bilder der drei Hausstufen
  let incubatorGlassImg = null; // Runde 43: Glasebene über dem Brutkasten-Fenster
  let props = [];
  let skyMaskImg = null, cloudsSheet = null, cloudShadowsSheet = null, lightPoolImg = null, lightHaloImg = null;
  let clouds = [];
  let cloudShadows = [];
  let cloudBuf = null, cloudBufCtx = null;
  const images = {};
  const alphas = {};
  const animals = [];
  let bookCanvases = [];
  let bookPage = 0;
  let bookFlipBusy = false;
  let bookFlipId = 0;
  let modalOpen = false;
  let petOpen = false;
  let debugOpen = false;
  let currentPetId = null;
  let hoveredId = null;
  // current press/drag on the scene: { kind: "animal" | "ground", a?, pointerId, startX, startY, offX, offY, moved }
  let dragGesture = null;
  const DRAG_PX = 5;
  // Runde 35: Beim Hochheben baumeln die Beine langsamer, der Körper wiegt sich sanfter
  const HELD_FRAME_MS = 130;
  const HELD_SWING_HZ = 9;
  // Runde 36: sanftes Herunterfallen nach dem Loslassen (unten ankommen, kleiner Hüpfer)
  const FALL_DUR = 0.4;
  const FALL_LAND_AT = 0.62;
  const petState = { names: {}, jobs: {}, pets: {} };
  const statOverrides = {};
  const debugCells = [];
  const hearts = [];
  const flakes = [];
  const smokePuffs = []; // Runde 32: bewegter Schornsteinrauch am Haus
  let smokeSeeded = false;
  let smokeSpawnT = 0;
  const splashes = [];
  // extra idle actions: how often, how long and what a species can do
  // Runde 26: Tiere ruhen öfter, schlafen länger und laufen weniger weit umher
  const ACT_ODDS = 0.72;
  const ACT_TIME = { eat: [3.4, 6], sleep: [9, 15], special: [3.2, 5.2] };
  // Runde 9: Außenstellen, Ressourcen und Arbeits-Animationen
  let sceneMode = "farm";
  let gateHovered = false;
  let wildGateHovered = false; // Runde 41: rechtes Hoftor zum Wildpfad
  // Runde 41: Brunnenwiese (Y-Kreuzung) – Fische zeigen sich nach einer Weile
  let meadowClock = 0;
  let meadowHint = "";
  let meadowHintT = 0;
  const MEADOW_FISH_DELAY = 20;
  let outsideBgImg = null, blockImg = null, logImg = null;
  let outsideInfo = null;
  // Runde 44: Ressourcen-Gruppen (voll/abgeerntet) und Kleintiere der Rohstoffgebiete
  const outsideResImgs = {};
  const RES_GROUP_KEY = { quarry: "stone", wood: "wood", ore: "ore" };
  let squirrelSheet = null, moleSheet = null;
  let faunaInfo = null;
  let faunaInited = false;
  const fauna = { squirrels: [], moles: [] };
  // Runde 45: Steintafeln an den Farm-Ausgängen, Brunnenwiese-/Wildpfad-Leben
  // (Wolken, Frösche, Eichhörnchen, Vögel, Blätter, Wegweiser-Texte bei Hover)
  const TABLET_POS = { city: { cx: 78, y: 92 }, wild: { cx: 556, y: 86 }, mine: { cx: 306, y: 250 } };
  const TABLET_FALLBACK = {
    city: { src: "sign-tablet-city.png", w: 120, h: 48, text: "Zur Stadt" },
    wild: { src: "sign-tablet-wild.png", w: 132, h: 48, text: "Zum Wildpfad" },
    mine: { src: "sign-tablet-mine.png", w: 190, h: 48, text: "Zu den Rohstoffgebieten" },
  };
  let tabletDefs = null;
  const tabletImgs = { city: null, wild: null, mine: null };
  const tabletState = { city: { on: false, t: 0 }, wild: { on: false, t: 0 }, mine: { on: false, t: 0 } };
  const TABLET_IN = 0.22, TABLET_OUT = 0.14;
  let meadowMetaRaw = null, wildMetaRaw = null;
  let meadowLife = null, wildLife = null;
  let meadowSignHover = null;
  let angelnHovered = false;
  let frogHoverIdx = -1;
  // Runde 46: Wildfahrtlichtung – Hover-Plakette & Lieblingstier (Haupttier)
  let wildSignHover = null;
  let favoriteAnimal = null;
  let workStations = [];
  let workOpen = false;
  let workStationId = null;
  let workCards = [];
  const resources = { stein: 0, holz: 0, erz: 0 };
  // Runde 10: Hasen als zufällige Begegnung und sechs Edelsteine
  const HARE_EVERY = 900; // 15 Minuten zwischen zwei Besuchen
  const HARE_FIRST = 0; // Runde 24: nach dem Neuladen sind die Hasen sofort da
  const HARE_FAST = 60; // Runde 24: zwei kurze Test-Besuche nach je 1 Minute
  // Runde 19: Hasen kommen aus einem kleinen Loch, das sich zufällig auf der Wiese auftut
  const HARE_HOLE_DIG = 0.95; // so lange baut sich das Loch auf (Erde fliegt, Loch öffnet sich)
  const HARE_HOLE_RISE = 0.8; // so lange klettert der Hase aus dem Loch
  // Runde 32: Der Zaun steht am Bildrand, die Hasen nutzen die ganze Wiese bis an den neuen Zaun.
  const HARE_X0 = 30, HARE_X1 = 606, HARE_Y0 = 178, HARE_Y1 = 332;
  const HARE_GATE_X = 320, HARE_GATE_Y = 344;
  // Runde 48: Jeder Hasen-Edelstein ist 1 Edelstein wert (Edelsteine sind knapp) und wird erst gutgeschrieben, wenn er in der Leiste ankommt.
  const GEM_VALUE = 1;
  const GEM_POP = 0.36; // Aufploppen über dem Hasen
  const GEM_FLY = 0.72; // Flug zur Leiste oben links
  let hares = [];
  let hareHoles = []; // Runde 19: { x, y, t, seed, closing, closeT, chipT }
  let hareState = "away"; // away | here | seek | meet | gate | exit
  let hareTimer = HARE_FIRST;
  let hareMeetT = 0;
  let hareHeartT = 0;
  let hareNextId = 0;
  let hoveredHare = null;
  let hareSheet = null;
  let hareInfo = null;
  let gemsCollected = 0;
  // Runde 11: Stadt Moosstadt, Truck-Fahrt, Beutel & Vögel
  // Runde 48: Echter Start statt Teststand – 0 Edelsteine, 0 Gold; Testvorrat nur noch per Debug-Hook fillTestGoods().
  let gemsWallet = 0; // ausgebare Edelsteine: Hasen (+1), Bosse im Run, Pfau; Senken: Skins, Deko, Lager-Abkürzung
  let gemsSpent = 0; // Runde 48: ausgegebene Edelsteine (Rathaus-Fakt)
  let gemFlies = []; // Runde 18: Edelsteine, die gerade aufploppen oder zur Leiste fliegen
  let hareDelivered = 0; // wie viele Hasen-Edelsteine im aktuellen Besuch schon angekommen sind
  const owned = { skins: [], gear: [], decos: [], eggs: [] };
  // Runde 39: Fortschritt (gespeichert unter PROGRESS_STORE_KEY)
  const PROGRESS_STORE_KEY = "mooswinkel-preview-progress-v1";
  let gold = 0; // Runde 48: Gold kommt nur aus Runs (Goldkonto)
  // Runde 40: Gold kommt nur aus Roguelite-Runs und liegt auf dem Goldkonto (Stadtbank).
  let goldFromRuns = 0; // Goldmünzen, die insgesamt aus Runs eingezahlt wurden
  let bankLog = []; // letzte Einzahlungen: { amount, balance, at }
  let xp = 0;
  let dungeonKeys = 0;
  let keyPity = 0; // Edelstein-Abgaben seit dem letzten Dungeonschlüssel
  let hareKeysFound = 0;
  let arenaWins = {};
  let dungeonWins = {};
  let orders = [0, 1, 2];
  let orderNext = 3;
  let ordersDone = 0;
  const ownedAnimals = new Set();
  let progressLoaded = false;
  let arenaReport = null;
  let dungeonReport = null;
  // Runde 16: Ausrüstung (Sattel/Geschirr/Schuhe), bewegliche Gebäude, Gras, Deko
  // Runde 37: animalId -> [{ id, x, y }, ...] – höchstens vier frei platzierte Artikel
  const gearEquipped = {};
  let dragGearId = null;
  let equipSheetImg = null; // Sprite-Sheet aller Artikel (equipment.png)
  let placeDrag = null; // Pointer-Zug eines angelegten Artikels auf der Pet-Vorschau
  let gearNotice = "";
  let gearNoticeTimer = 0;
  const layout = { house: null, shed: null, pen: null, lanterns: [], storage: null, incubator: null }; // Runde 20: Laternen; Runde 21: Lager & Brutkasten
  const staticBlocked = [];
  let groundCanvas = null;
  let groundDirty = true;
  let groundPaths = []; // aktuelle Wege (Punkte) für Gras- und Pfützen-Checks
  let groundSil = {}; // Silhouetten (alpha) von Haus und Schuppen für Schatten
  let grassImg = null, grassInfo = null;
  const grass = []; // { x, y, v, stage, grow, bite }
  let grassTimer = 0;
  let feedCooldown = 0;
  let feedCount = 0;
  const decoDefs = [];
  const decoImgs = {};
  const placedDecos = []; // { uid, id, x, y, baseY }
  let decoUid = 1;
  let decoOpen = false;
  let decoHover = null;
  let crateImg = null, crateInfo = null;
  let crateHovered = false;
  let penShowIds = []; // leer = automatisch die zwei stärksten Gehegetiere
  let hareVisits = 0;
  let hareScheduled = false; // Runde 24: nächster Besuch schon geplant
  let hareNominalAt = 0; // Runde 24: nominaler 15-Minuten-Takt in elapsed-Sekunden
  let hareQuickLeft = 2; // Runde 24: wie viele 1-Minuten-Testbesuche noch fällig sind
  let hareHintT = 0;
  let cityOpen = false; // Fenster eines Stadt-Ortes offen
  let cityPlace = null; // townhall | arena | shop | saddler | eggs
  let cityPage = 0; // Runde 21: Seite im Laden (z. B. Skins/Deko, Eier/Brutkasten)
  // Runde 21: Lager (Kisten), Tier-Produkte und Brutkasten
  let storageOpen = false;
  let mailOpen = false;
  let mailSelected = 0;
  let mailFlagUp = true;
  const mailRead = new Set();
  let storageDef = null; // { src, w, h, baseY, capacity, rate, x, y }
  let storageHover = false;
  // Runde 48: Lagerstufe 1..10 (Kapazität 40×Stufe) mit zeitbasiertem Ausbau und Edelstein-Abkürzung
  const storageState = { level: 1, upgradeTo: 0, endsAt: 0 };
  let storageMsg = ""; // kurze Rückmeldung im Haus-Menü (Erfolg/Fehler)
  let storageMsgShort = false;
  let storageLiveT = 0;
  let prodDefs = []; // Produkte aus dem Manifest
  let prodByAnimal = {}; // Tier-ID -> Produkt
  const prodAcc = {}; // Tier-ID -> gesammelte Sekunden
  let fullWarnT = 0;
  const incubator = { owned: false, price: 2, hatchSec: 25, def: null, progress: {}, hatched: [], flare: 0 };
  let incubatorProgressSec = 0; // Runde 48: laufender Fortschritt am nächsten Ei (Sekunden, wird gespeichert)
  let incubatorSaveT = 0;
  let incubatorHover = false;
  let incubatorModalOpen = false;
  let incubatorModalT = 0;
  let incModalSig = "";
  let breederLiveT = 0;
  // Runde 48: Forschungsstand (Rathaus): Beutekunde, Münzkunde, Glücksblick – je 0..3
  let researchState = P.emptyResearch();
  // Runde 43: Hausstufen, Bau-Katalog, Zuneigung und Futtertrog
  const HOUSE_COST = { 1: null, 2: null, 3: { holz: 260, stein: 200, erz: 90 } };
  const HOUSE_DESC = { 1: "Klein und abgewohnt", 2: "Gemütlich – unser Zuhause", 3: "Groß und vornehm" };
  const houseState = { skin: 2, unlocked: { 1: true, 2: true, 3: false }, def: null };
  const buildState = { trog: false, laterne: false };
  let feedOpen = false;
  let troughHover = false;
  const pendingLanternPos = {};
  const AFFECTION_STEPS = [3, 6, 8, 11, 14, 17, 20, 22, 25, 28];
  // Runde 48: Tier-Level bleibt persistent in animalXpState (siehe Run-Abschnitt).
  const AFFECTION_MAX = 28;
  const AFFECTION_COOLDOWN_MS = 12 * 60 * 60 * 1000;
  const affection = { points: {}, lastGain: {} };
  // Runde 21: Vögel, die auf Dächern sitzen, und weit entfernte Schwärme in V-Form
  const perched = [];
  const farFlocks = [];
  let perchTimer = 14;
  let farTimer = 9;
  let skyColMask = null;
  // Runde 21: Tiere entfernen (nur Debug-Menü)
  const removedIds = new Set();

  /* ============================================================
     Runde 55: Tier-Entdeckungen, Angeln am Brunnen und Playtest
     Echte Funde liegen im normalen Spielstand (discoveries, fishCatches,
     speakerTalks). Playtest-Freischaltungen liegen getrennt unter einem
     eigenen localStorage-Schlüssel und werden nie in den Spielstand geschrieben.
     ============================================================ */
  const PLAYTEST_ANIMALS_KEY = "mooswinkel.playtest.animals.v1";
  let animalDiscoveries = {};
  let fishCatches = 0;
  let speakerTalks = 0;
  let playtestOwned = new Set();
  let fishBusy = false;
  let fishTimer = 0;
  let discToastTimer = 0;
  function loadPlaytestAnimals() {
    try {
      const raw = localStorage.getItem(PLAYTEST_ANIMALS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      playtestOwned = new Set(Array.isArray(arr) ? arr.filter((id) => typeof id === "string" && metaOf(id)) : []);
    } catch (err) { playtestOwned = new Set(); }
  }
  function savePlaytestAnimals() {
    try { localStorage.setItem(PLAYTEST_ANIMALS_KEY, JSON.stringify([...playtestOwned])); } catch (err) { /* optional */ }
  }
  function hasAnimal(id) { return ownedAnimals.has(id) || playtestOwned.has(id); }
  function visibleAnimals() { return manifest ? manifest.animals.filter((m) => !m.discovery || hasAnimal(m.id)) : []; }
  function portraitUrl(id) { const m = metaOf(id); return BASE + ((m && m.portrait) || "portrait-" + id + ".png"); }
  function ownedAura() {
    const ids = manifest ? manifest.animals.filter((m) => hasAnimal(m.id)).map((m) => m.id) : [];
    return P.ownedAuraBonus(ids);
  }
  function notifyDiscovery(meta) {
    if (!meta) return;
    let t = document.getElementById("disc-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "disc-toast";
      t.className = "disc-toast";
      t.setAttribute("role", "status");
      document.body.append(t);
    }
    t.textContent = "";
    const img = document.createElement("img");
    img.src = portraitUrl(meta.id);
    img.alt = "";
    img.width = 48;
    img.height = 48;
    img.className = "disc-toast__face";
    const txt = document.createElement("span");
    txt.className = "disc-toast__text";
    txt.append(el("b", null, "Neues Tier entdeckt: " + meta.name + "!"), el("span", null, (meta.passive ? meta.passive.name + " – " + meta.passive.text + " · " : "") + "Schau ins Tier-Buch!"));
    t.append(img, txt);
    t.classList.add("is-on");
    window.clearTimeout(discToastTimer);
    discToastTimer = window.setTimeout(() => t.classList.remove("is-on"), 4600);
  }
  function discoverAnimal(id, via) {
    const meta = metaOf(id);
    if (!meta || hasAnimal(id)) return false;
    ownedAnimals.add(id);
    animalDiscoveries[id] = { at: Date.now(), via: via || (meta.discovery ? meta.discovery.area : "") };
    saveProgress();
    spawnOwnedAnimals();
    updateHud();
    redrawNow();
    notifyDiscovery(meta);
    return true;
  }
  function pruneUnavailableAnimals() {
    if (!Array.isArray(animals)) return;
    for (let i = animals.length - 1; i >= 0; i--) {
      const a = animals[i];
      if (!a || hasAnimal(a.id)) continue;
      animals.splice(i, 1);
      const idx = hoveredId === a.id ? null : hoveredId;
      if (hoveredId === a.id) hoveredId = null;
      for (const k of Object.keys(assignments || {})) {
        const list = assignments[k];
        const j = Array.isArray(list) ? list.indexOf(a.id) : -1;
        if (j >= 0) list.splice(j, 1);
      }
      if (Array.isArray(penIds)) penIds = penIds.filter((x) => x !== a.id);
      if (Array.isArray(penShowIds)) penShowIds = penShowIds.filter((x) => x !== a.id);
      if (favoriteAnimal === a.id) favoriteAnimal = null;
      void idx;
    }
    if (typeof groundDirty !== "undefined") groundDirty = true;
  }
  const removedPenIds = new Set(); // Runde 21: merkt sich, welche entfernten Tiere im Gehege wohnten
  const REMOVE_STORE_KEY = "mooswinkel-preview-removed-v1";
  // Runde 22: Layout-Werkstatt
  const LAYOUT_STORE_KEY = "mooswinkel-preview-layout-v1";
  const layoutEdit = { open: false, tab: "farm", armed: null, pulled: null, cursor: null, pathDraft: null, dragRow: null, savedAt: 0 };
  let sceneDecoDefs = []; // Baum, Tanne, Busch, Schneefleck aus dem Manifest
  const sceneDecoImgs = {};
  let sceneItems = []; // frei aufgestellte Szene-Grafiken { uid, id, x, y }
  let sceneItemUid = 1;
  let cityShiftX = 0; // Runde 22: Stadt horizontal verschoben (Szenenpixel)
  let editorHover = null;
  let cityCards = []; // Vorschau-Animationen im Stadt-Fenster
  let cityFlash = 0; // kurzer weißer Übergang nach der Ankunft
  let cityGateHovered = false;
  const drive = { active: false, to: "city", t: 0, dur: 4.2 };
  let cityBgImg = null, truckImg = null, birdSheet = null;
  // Runde 41: Wildpfad-Lager als eigene 2,5D-Szene
  let wildBgImg = null;
  let meadowBgImg = null;
  let cityDepthImg = null, cityDepthMap = null; // Runde 34: Tiefenkarte der Stadt (Verdeckung)
  let cityInfo = null, birdInfo = null;
  const birds = [];
  let birdTimer = 8;
  let birdFlocks = 0;
  // Runde 12: Stallgehege und Roster (max. 10 Tiere auf dem Hof)
  let penOpen = false;
  let penHovered = false;
  let lampHover = null; // Runde 20: Laterne unter dem Zeiger
  let hoverStorage = false; // Runde 21: Lager unter dem Zeiger
  let penCards = [];
  let penIds = []; // Tiere, die im Gehege wohnen (nicht im Roster auf dem Hof)
  let rosterMax = 10;
  let penInfo = null;
  let penBackImg = null, penFrontImg = null;
  // Runde 24: Wanted-Schild komplett entfernt; Briefkasten und Pfützen mit Phasen (in/on/out/hidden)
  let puddleImg = null, mailboxImg = null, mailboxHovered = false;
  const PUDDLE_SPOTS = [
    { x: 284, y: 266 }, { x: 494, y: 280 }, { x: 152, y: 250 }, { x: 124, y: 208 },
    { x: 236, y: 214 }, { x: 442, y: 226 }, { x: 570, y: 292 }, { x: 424, y: 302 },
    { x: 216, y: 300 }, { x: 330, y: 216 }, { x: 92, y: 304 }, { x: 534, y: 308 },
    { x: 178, y: 318 },
  ];
  const puddleState = { list: [] }; // { x, y, phase: "on"|"out"|"hidden"|"in", t, dur, wait }
  const assignments = { quarry: [], ore: [], wood: [] };
  const workTimers = { quarry: [], ore: [], wood: { t: 0, hit: false } };
  const chips = [];
  const floaters = [];
  // Runde 28/31: Einstellungen (Musik- und Soundeffekt-Lautstärke; Sprechblasen sind entfernt)
  const UI_SETTINGS_KEY = "mooswinkel-preview-settings-v1";
  const DEFAULT_UI_SETTINGS = { music: 0.8, sfx: 0.8 };
  function clamp01(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
  }
  function loadUiSettings() {
    const d = { ...DEFAULT_UI_SETTINGS };
    try {
      const raw = localStorage.getItem(UI_SETTINGS_KEY);
      if (!raw) return d;
      const p = JSON.parse(raw);
      return {
        music: p && p.music != null ? clamp01(p.music, d.music) : d.music,
        sfx: p && p.sfx != null ? clamp01(p.sfx, d.sfx) : d.sfx,
      };
    } catch (err) {
      return d;
    }
  }
  function saveUiSettings() {
    try {
      localStorage.setItem(UI_SETTINGS_KEY, JSON.stringify({ music: uiSettings.music, sfx: uiSettings.sfx }));
    } catch (err) { /* still */ }
  }
  let uiSettings = loadUiSettings();
  let settingsOpen = false;
  // Runde 31: Spielername und Haus-Menü
  const PLAYER_NAME_KEY = "mooswinkel-preview-player-v1";
  let playerName = "";
  let houseOpen = false;
  const WORK_MS = { mine: 165, chop: 165, place: 170 };
  const WOOD_REST = 0.35;
  let snowSeeded = false;
  let lastT = 0;
  let elapsed = 0;
  let failed = false;
  let ready = false;

  const loadImage = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Bild fehlt: " + src));
      img.src = src;
    });

  /* ---------- Auflösung & Layout: passt sich an Bildschirm und Handy an ---------- */
  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function updateLayoutMode() {
    const full = fsElement() === stageEl;
    const game = !!gameMq.matches;
    if (stageEl) stageEl.classList.toggle("stage--fill", full || game);
    document.body.classList.toggle("game-mode", game);
    if (fsBtn && !fsBtn.hidden) {
      fsBtn.setAttribute("aria-pressed", full ? "true" : "false");
      fsBtn.setAttribute("aria-label", full ? "Vollbild beenden" : "Vollbild öffnen");
      const lab = fsBtn.querySelector(".stage__fs-label");
      if (lab) lab.textContent = full ? "Vollbild beenden" : "Vollbild";
    }
  }

  // Sizes the drawing buffer to the screen: every art pixel becomes S x S device pixels.
  // Normal page: S = 2 on a 1920 screen (1280 x 720 in the page, exact 1:1).
  // Fullscreen on 1920 x 1080: S = 3 (1920 x 1080, exact 1:1). Phones with DPR 3 get S = 3 too.
  function fitStage() {
    if (!stageEl) return;
    const dpr = Math.max(1, Math.min(4, window.devicePixelRatio || 1));
    const fill = stageEl.classList.contains("stage--fill");
    let cssW, cssH;
    if (fill) {
      const availW = Math.max(200, stageEl.clientWidth);
      const availH = Math.max(120, stageEl.clientHeight);
      cssW = Math.round(Math.min(availW, (availH * 16) / 9));
      cssH = Math.round((cssW * 9) / 16);
      if (cssH > availH) {
        cssH = availH;
        cssW = Math.round((cssH * 16) / 9);
      }
    } else {
      cssW = Math.max(200, Math.round(stageEl.clientWidth || 640));
      cssH = Math.round((cssW * 9) / 16);
    }
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    const S = Math.max(1, Math.min(6, Math.round((cssW * dpr) / SW) || 1));
    if (S !== SCALE || canvas.width !== SW * S || canvas.height !== SH * S) {
      SCALE = S;
      CW = SW * S;
      CH = SH * S;
      canvas.width = CW;
      canvas.height = CH;
      glowCache.clear();
      shedGlow = null;
      if (ready && !failed) {
        drawScene();
        if (modalOpen) for (const card of bookCanvases) drawCard(card);
        if (petOpen) drawPetCanvas();
      }
    }
  }

  function scheduleFit() {
    updateLayoutMode();
    fitStage();
    if (fitTimer) clearTimeout(fitTimer);
    fitTimer = setTimeout(() => {
      fitTimer = 0;
      updateLayoutMode();
      fitStage();
    }, 90);
  }

  function viewInfo() {
    const r = canvas.getBoundingClientRect();
    const s = stageEl ? stageEl.getBoundingClientRect() : null;
    return {
      innerW: window.innerWidth,
      innerH: window.innerHeight,
      dpr: +(window.devicePixelRatio || 1).toFixed(2),
      scale: SCALE,
      canvasW: canvas.width,
      canvasH: canvas.height,
      cssW: Math.round(r.width),
      cssH: Math.round(r.height),
      left: Math.round(r.left),
      top: Math.round(r.top),
      stageW: s ? Math.round(s.width) : 0,
      stageH: s ? Math.round(s.height) : 0,
      fill: !!stageEl && stageEl.classList.contains("stage--fill"),
      game: !!gameMq.matches,
      portraitGate: !!portraitMq.matches,
      gateShown: !!rotateGate && getComputedStyle(rotateGate).display !== "none",
      fsActive: fsElement() === stageEl,
      fsSupported: !!fsBtn && !fsBtn.hidden,
      bodyClass: document.body.className,
    };
  }

  function bindViewport() {
    window.addEventListener("resize", scheduleFit);
    window.addEventListener("orientationchange", () => setTimeout(scheduleFit, 140));
    if (window.visualViewport) window.visualViewport.addEventListener("resize", scheduleFit);
    if (window.screen && screen.orientation && screen.orientation.addEventListener) {
      screen.orientation.addEventListener("change", scheduleFit);
    }
    [gameMq, portraitMq].forEach((mq) => {
      if (mq && mq.addEventListener) mq.addEventListener("change", scheduleFit);
    });
    if (fsBtn) {
      const canFs = !!(document.fullscreenEnabled && stageEl && (stageEl.requestFullscreen || stageEl.webkitRequestFullscreen));
      if (!canFs) fsBtn.hidden = true;
      else {
        fsBtn.addEventListener("click", () => {
          if (fsElement()) {
            const exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) {
              try {
                const p = exit.call(document);
                if (p && p.catch) p.catch(() => {});
              } catch (err) { /* ignore */ }
            }
          } else {
            const req = stageEl.requestFullscreen || stageEl.webkitRequestFullscreen;
            try {
              const p = req.call(stageEl);
              if (p && p.then) p.then(scheduleFit, () => {});
            } catch (err) { /* ignore */ }
          }
        });
        document.addEventListener("fullscreenchange", scheduleFit);
        document.addEventListener("webkitfullscreenchange", scheduleFit);
      }
    }
    scheduleFit();
  }

  // solid things in the yard: rectangular footprints (house, shed, trough) and round posts (lanterns)
  function isBlocked(x, y, extra = 0) {
    for (const b of roamBlocked()) {
      if (b.x0 != null) {
        if (x >= b.x0 - extra && x <= b.x1 + extra && y >= b.y0 - extra && y <= b.y1 + extra) return true;
      } else {
        const dx = (x - b.cx) / (b.rx + extra);
        const dy = (y - b.cy) / (b.ry + extra);
        if (dx * dx + dy * dy < 1) return true;
      }
    }
    return false;
  }

  function pathBlocked(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (isBlocked(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 9)) return true;
    }
    return false;
  }

  /* ---------- Runde 26: Wegfindung auf einem kleinen Raster (A*) ---------- */
  // Runde 32: Das Wegfindungsraster reicht bis an den neuen Zaun (x 24..616, y 88..344).
  const NAV_X0 = 24, NAV_Y0 = 88, NAV_CELL = 8, NAV_COLS = 74, NAV_ROWS = 32;
  let navCache = { sig: "", blocked: null };
  function navGrid() {
    let sig = "";
    for (const b of roamBlocked()) sig += b.x0 != null ? `r${b.x0},${b.y0},${b.x1},${b.y1};` : `c${b.cx},${b.cy},${b.rx},${b.ry};`;
    if (navCache.sig === sig) return navCache.blocked;
    const blocked = new Uint8Array(NAV_COLS * NAV_ROWS);
    for (let r = 0; r < NAV_ROWS; r++) for (let c = 0; c < NAV_COLS; c++) {
      const x = NAV_X0 + c * NAV_CELL + NAV_CELL / 2;
      const y = NAV_Y0 + r * NAV_CELL + NAV_CELL / 2;
      if (isBlocked(x, y, 10)) blocked[r * NAV_COLS + c] = 1;
    }
    navCache = { sig, blocked };
    return blocked;
  }
  function lineClear(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / 6));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (isBlocked(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 10)) return false;
    }
    return true;
  }
  function nearestFreeCell(x, y, blocked) {
    const c0 = Math.max(0, Math.min(NAV_COLS - 1, Math.floor((x - NAV_X0) / NAV_CELL)));
    const r0 = Math.max(0, Math.min(NAV_ROWS - 1, Math.floor((y - NAV_Y0) / NAV_CELL)));
    const idx0 = r0 * NAV_COLS + c0;
    if (!blocked[idx0]) return idx0;
    for (let rad = 1; rad <= 4; rad++) {
      let best = -1, bestD = Infinity;
      for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= NAV_ROWS || c < 0 || c >= NAV_COLS) continue;
        const idx = r * NAV_COLS + c;
        if (blocked[idx]) continue;
        const d = Math.hypot(NAV_X0 + c * NAV_CELL + 4 - x, NAV_Y0 + r * NAV_CELL + 4 - y);
        if (d < bestD) { bestD = d; best = idx; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  function findPath(sx, sy, tx, ty) {
    if (Math.hypot(tx - sx, ty - sy) < 1) return [];
    if (lineClear(sx, sy, tx, ty)) return [{ x: tx, y: ty }];
    const blocked = navGrid();
    const start = nearestFreeCell(sx, sy, blocked);
    const goal = nearestFreeCell(tx, ty, blocked);
    if (start < 0 || goal < 0 || start === goal) return null;
    const n = NAV_COLS * NAV_ROWS;
    const gScore = new Float32Array(n).fill(Infinity);
    const came = new Int32Array(n).fill(-1);
    const closed = new Uint8Array(n);
    const heap = [];
    const push = (f, idx) => {
      heap.push([f, idx]);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp; i = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp; i = m;
        }
      }
      return top;
    };
    const gc = goal % NAV_COLS, gr = (goal / NAV_COLS) | 0;
    const heur = (idx) => {
      const dc = Math.abs((idx % NAV_COLS) - gc), dr = Math.abs(((idx / NAV_COLS) | 0) - gr);
      return (Math.max(dc, dr) + 0.4142 * Math.min(dc, dr)) * NAV_CELL;
    };
    gScore[start] = 0;
    push(heur(start), start);
    let found = false;
    while (heap.length) {
      const [, cur] = pop();
      if (closed[cur]) continue;
      if (cur === goal) { found = true; break; }
      closed[cur] = 1;
      const cc = cur % NAV_COLS, cr = (cur / NAV_COLS) | 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dc && !dr) continue;
        const nr = cr + dr, nc = cc + dc;
        if (nr < 0 || nr >= NAV_ROWS || nc < 0 || nc >= NAV_COLS) continue;
        const ni = nr * NAV_COLS + nc;
        if (blocked[ni] || closed[ni]) continue;
        if (dc && dr && (blocked[cr * NAV_COLS + nc] || blocked[nr * NAV_COLS + cc])) continue;
        const ng = gScore[cur] + (dc && dr ? 1.4142 : 1);
        if (ng < gScore[ni]) {
          gScore[ni] = ng;
          came[ni] = cur;
          push(ng + heur(ni), ni);
        }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let c = goal; c >= 0; c = came[c]) { cells.push(c); if (c === start) break; }
    if (cells[cells.length - 1] !== start) return null;
    cells.reverse();
    const chain = [{ x: sx, y: sy }];
    for (const idx of cells) {
      const px = NAV_X0 + (idx % NAV_COLS) * NAV_CELL + NAV_CELL / 2;
      const py = NAV_Y0 + ((idx / NAV_COLS) | 0) * NAV_CELL + NAV_CELL / 2;
      if (Math.hypot(px - chain[chain.length - 1].x, py - chain[chain.length - 1].y) > 1) chain.push({ x: px, y: py });
    }
    chain.push({ x: tx, y: ty });
    const out = [];
    let i = 0, guard = 0;
    while (i < chain.length - 1 && guard++ < 400) {
      let j = chain.length - 1;
      while (j > i + 1 && !lineClear(chain[i].x, chain[i].y, chain[j].x, chain[j].y)) j--;
      out.push({ x: chain[j].x, y: chain[j].y });
      i = j;
    }
    const last = out[out.length - 1];
    return last && Math.hypot(last.x - tx, last.y - ty) < 0.01 ? out : null;
  }
  function pathLen(a, path) {
    let len = 0, px = a.x, py = a.y;
    for (const p of path) { len += Math.hypot(p.x - px, p.y - py); px = p.x; py = p.y; }
    return len;
  }
  function setAnimalPath(a, path) {
    a.path = path && path.length ? path : null;
    a.pathIdx = 0;
    const len = a.path ? pathLen(a, a.path) : Math.hypot(a.tx - a.x, a.ty - a.y);
    a.maxWalk = len / Math.max(1, a.speed) + 3;
  }

  function pickTarget(a) {
    const r = manifest.roam;
    const left = Math.max(r.xMin, r.fenceLeft || r.xMin);
    const right = Math.min(r.xMax, r.fenceRight || r.xMax);
    const others = animals.filter((o) => o !== a && !stationOfAnimal(o.id) && !inPen(o.id));
    const cands = [];
    for (let i = 0; i < 56; i++) {
      // Runde 32: Ziele bis nah an den neuen Zaun zulassen (clampRoam hält den Tierkörper im Zaun)
      const x = left + 16 + Math.random() * Math.max(20, right - left - 32);
      const y = r.yMin + 12 + Math.random() * (r.yMax - r.yMin - 24);
      if (isBlocked(x, y, 14)) continue;
      const d = Math.hypot(x - a.x, y - a.y);
      if (d < 24 || d > 115) continue;
      let nearest = 180, bad = false;
      for (const o of others) {
        const dd = Math.hypot(o.x - x, o.y - y);
        if (dd < a.r + o.r + 26) { bad = true; break; }
        if (dd < nearest) nearest = dd;
        if (o.mode === "walk" && o.tx != null && Math.hypot(o.tx - x, o.ty - y) < 36) { bad = true; break; }
      }
      if (bad) continue;
      // Runde 26: nahe, freie Plätze mit viel Abstand zu den anderen Tieren bevorzugen
      cands.push({ x, y, score: Math.min(nearest, 150) + Math.random() * 24 - d * 0.24 });
    }
    cands.sort((u, v) => v.score - u.score);
    for (let i = 0; i < Math.min(cands.length, 8); i++) {
      const c = cands[i];
      const path = findPath(a.x, a.y, c.x, c.y);
      if (path && path.length) return { x: c.x, y: c.y, path };
    }
    return null;
  }

  // keep animals inside the meadow, inside the side fences and outside solid things
  // (house, shed, trough, lantern posts). The side limits respect how far the current
  // facing sprite reaches, so noses and tails never poke through the side fences.
  function clampRoam(a) {
    const r = manifest.roam;
    let lo = r.xMin, hi = r.xMax - 4;
    const e = a.meta && a.meta.ext;
    if (e && r.fenceLeft != null && r.fenceRight != null) {
      const fl = (a.dir < 0 ? e.right : e.left) * FS;
      const fr = (a.dir < 0 ? e.left : e.right) * FS;
      lo = Math.max(lo, r.fenceLeft + fl + 2);
      hi = Math.min(hi, r.fenceRight - fr - 2);
      if (lo > hi) lo = hi = (r.fenceLeft + r.fenceRight) / 2;
    }
    a.x = Math.min(hi, Math.max(lo, a.x));
    a.y = Math.min(r.yMax, Math.max(r.yMin, a.y));
    // is a point inside any obstacle, using the same body padding as the push-out logic?
    const blocks = roamBlocked();
    const insideAny = (x, y) => blocks.some((bb) => bb.x0 != null
      ? (x > bb.x0 - 11 && x < bb.x1 + 11 && y > bb.y0 - 11 && y < bb.y1 + 11)
      : Math.hypot((x - bb.cx) / (bb.rx + 11), (y - bb.cy) / (bb.ry + 11)) < 1);
    const freeAt = (x, y) => x >= lo - 0.01 && x <= hi + 0.01 && y >= r.yMin - 0.01 && y <= r.yMax + 0.01 && !insideAny(x, y);
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const b of blocks) {
        if (b.x0 != null) {
          const x0 = b.x0 - 11, x1 = b.x1 + 11, y0 = b.y0 - 11, y1 = b.y1 + 11;
          if (a.x > x0 && a.x < x1 && a.y > y0 && a.y < y1) {
            moved = true;
            // nearest edge that lands on free meadow (house and shed zones overlap when padded)
            const cands = [];
            if (x0 >= lo - 0.01) cands.push([x0, a.y, a.x - x0]);
            if (x1 <= hi + 0.01) cands.push([x1, a.y, x1 - a.x]);
            if (y0 >= r.yMin - 0.01) cands.push([a.x, y0, a.y - y0]);
            if (y1 <= r.yMax + 0.01) cands.push([a.x, y1, y1 - a.y]);
            cands.sort((u, v) => u[2] - v[2]);
            let done = false;
            for (const c of cands) {
              if (freeAt(c[0], c[1])) {
                a.x = c[0];
                a.y = c[1];
                done = true;
                break;
              }
            }
            if (!done) {
              // fallback: nearest free point on rings around the current spot
              let best = null, bestD = Infinity;
              for (let rad = 6; rad <= 60; rad += 4) {
                for (let k = 0; k < 24; k++) {
                  const ang = (k / 24) * Math.PI * 2;
                  const nx = a.x + Math.cos(ang) * rad;
                  const ny = a.y + Math.sin(ang) * rad;
                  if (freeAt(nx, ny)) {
                    const dd = Math.hypot(nx - a.x, ny - a.y);
                    if (dd < bestD) { bestD = dd; best = [nx, ny]; }
                  }
                }
                if (best) break;
              }
              if (best) { a.x = best[0]; a.y = best[1]; }
            }
          }
        } else {
          const rx = b.rx + 11;
          const ry = b.ry + 11;
          const dx = (a.x - b.cx) / rx;
          const dy = (a.y - b.cy) / ry;
          const d = Math.hypot(dx, dy);
          if (d < 1 && d > 0.0001) {
            a.x = b.cx + (dx / d) * rx;
            a.y = b.cy + (dy / d) * ry;
            a.y = Math.min(r.yMax, Math.max(r.yMin, a.y));
            a.x = Math.min(hi, Math.max(lo, a.x));
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  }

  // the animal that is currently held and moved by the pointer, if any
  function draggedAnimal() {
    return dragGesture && dragGesture.kind === "animal" && dragGesture.moved ? dragGesture.a : null;
  }

  // Runde 36: Höhe über dem Boden während des Fallens (9 = noch in der Hand, 0 = gelandet)
  function fallLift(k) {
    if (!(k > 0)) return 9;
    if (k >= 1) return 0;
    if (k < FALL_LAND_AT) {
      const t = k / FALL_LAND_AT;
      return Math.round(9 * (1 - t * t));
    }
    if (k < 0.8) {
      const t = (k - FALL_LAND_AT) / (0.8 - FALL_LAND_AT);
      return Math.round(2 * Math.sin(t * Math.PI));
    }
    return 0;
  }

  // soft separation so animals do not walk through each other
  function separate() {
    const Y = 0.55;
    const held = draggedAnimal();
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < animals.length; i++) {
        if (stationOfAnimal(animals[i].id) || inPen(animals[i].id)) continue;
        for (let j = i + 1; j < animals.length; j++) {
          const a = animals[i];
          const b = animals[j];
          if (stationOfAnimal(b.id) || inPen(b.id)) continue;
          // Runde 36: Wer gerade fällt, bleibt beim Aufkommen ungestört stehen
          if (a.fall || b.fall) continue;
          let dx = b.x - a.x;
          let dy = (b.y - a.y) / Y;
          let d = Math.hypot(dx, dy);
          const minD = a.r + b.r;
          if (d >= minD) continue;
          if (d < 0.001) {
            dx = i % 2 ? 1 : -1;
            dy = 0;
            d = 1;
          }
          const nx = dx / d;
          const ny = dy / d;
          const overlap = minD - d;
          // Runde 26: Wer schläft und angestupst wird, wacht auf
          const aSleep = a.mode === "act" && a.act === "sleep";
          const bSleep = b.mode === "act" && b.act === "sleep";
          if (aSleep !== bSleep) {
            const sleeper = aSleep ? a : b;
            const other = aSleep ? b : a;
            if (other.mode === "walk") {
              startIdle(sleeper);
              sleeper.idleFor = 0.7 + Math.random() * 0.9;
              sleeper.dir = other.x >= sleeper.x ? 1 : -1;
            }
          }
          // a dragged animal stays under the pointer; an animal in the middle of an action stays planted; a walking animal steps aside
          let wa;
          if (a === held) wa = 0;
          else if (b === held) wa = 1;
          else if (a.mode === "act") wa = 0;
          else if (b.mode === "act") wa = 1;
          else wa = a.mode === "walk" ? (b.mode === "walk" ? 0.5 : 1) : b.mode === "walk" ? 0 : 0.5;
          const wb = 1 - wa;
          a.x -= nx * overlap * wa;
          a.y -= ny * overlap * wa * Y;
          b.x += nx * overlap * wb;
          b.y += ny * overlap * wb * Y;
        }
      }
      // Runde 26: Das hochgehobene Tier bleibt frei unter dem Finger und wird nicht aus dem Gehege geschoben
      for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id) && a !== held) clampRoam(a);
    }
  }

  function startIdle(a, first) {
    if (typeof releaseGrass === "function") releaseGrass(a);
    a.mode = "idle";
    a.act = null;
    a.goal = null;
    a.puddle = -1;
    a.path = null;
    a.pathIdx = 0;
    a.t = 0;
    a.idleFor = first ? 1.6 + Math.random() * 2 : 2.2 + Math.random() * 2.6;
  }

  function startWalk(a) {
    const target = pickTarget(a);
    if (!target) {
      startIdle(a);
      return;
    }
    a.tx = target.x;
    a.ty = target.y;
    a.mode = "walk";
    a.act = null;
    a.goal = null;
    a.dir = a.tx >= a.x ? 1 : -1;
    a.t = 0;
    setAnimalPath(a, target.path);
  }

  // which clip is on screen right now (walk, eat, sleep, special or normal idle)
  function clipOf(a) {
    const m = a.meta;
    if (a.mode === "walk") return { name: "walk", clip: m.walk };
    if (a.mode === "act") {
      if (a.act === "eat" && m.eat) return { name: "eat", clip: m.eat };
      if (a.act === "sleep" && m.sleep) return { name: "sleep", clip: m.sleep };
      if (a.act === "special" && m.special) return { name: "special", clip: m.special };
      if (a.act === "special" && m.eat) return { name: "eat", clip: m.eat };
    }
    return { name: "idle", clip: m.idle };
  }

  function frameOf(a) {
    const clip = clipOf(a).clip;
    return clip.start + (Math.floor((a.t * 1000) / clip.ms) % clip.count);
  }

  function beginAct(a, act, dur) {
    a.mode = "act";
    a.act = act;
    a.goal = null;
    a.path = null;
    a.pathIdx = 0;
    a.t = 0;
    a.actFor = dur;
    if (act !== "special") a.puddle = -1;
  }

  function startActivity(a, act) {
    if (act === "special" && a.id === "pig") {
      startPigWallow(a);
      return;
    }
    if (act === "eat") {
      // Runde 16: Tiere gehen zu gewachsenem Gras und fressen es ab
      if (startGraze(a)) return;
      startIdle(a, true);
      return;
    }
    const span = ACT_TIME[act] || ACT_TIME.eat;
    beginAct(a, act, span[0] + Math.random() * (span[1] - span[0]));
  }

  // pig: trots to one of the puddles, then wallows in it (Runde 15: live positions, die Pfützen wandern)
  function startPigWallow(a) {
    const list = puddleList();
    if (!list.length) {
      if (!startGraze(a)) startIdle(a, true);
      return;
    }
    // Runde 24: nur Pfützen wählen, die gerade ruhig und voll sichtbar sind
    const sorted = list
      .map((p, i) => ({ p, i, d: Math.hypot(p.x - a.x, p.y - a.y), ready: p.phase === "on" }))
      .filter((s) => s.ready)
      .sort((u, v) => u.d - v.d);
    if (!sorted.length) {
      if (!startGraze(a)) startIdle(a, true);
      return;
    }
    // Runde 26: mit Wegfindung um Hindernisse herum zur Pfütze laufen
    const order = sorted.slice();
    if (Math.random() >= 0.7) order.reverse();
    let target = null, targetPath = null;
    for (const s of order) {
      const path = findPath(a.x, a.y, s.p.x, s.p.y);
      if (path) { target = s; targetPath = path; break; }
    }
    if (!target) {
      if (!startGraze(a)) startIdle(a, true);
      return;
    }
    if (target.d < 5) {
      a.x = target.p.x;
      a.y = target.p.y;
      a.dir = 1;
      beginAct(a, "special", 5 + Math.random() * 3);
      a.puddle = target.i;
      return;
    }
    a.tx = target.p.x;
    a.ty = target.p.y;
    a.goal = "wallow";
    a.puddle = target.i;
    a.mode = "walk";
    a.act = null;
    a.dir = a.tx >= a.x ? 1 : -1;
    a.t = 0;
    setAnimalPath(a, targetPath);
  }

  function pickActivity(a) {
    // Runde 26: mehr Schlaf statt ständigem Umherlaufen
    const table = a.meta.special ? [["eat", 0.42], ["sleep", 0.26], ["special", 0.32]] : [["eat", 0.68], ["sleep", 0.32]];
    let r = Math.random() * table.reduce((s, t) => s + t[1], 0);
    for (const [name, w] of table) {
      r -= w;
      if (r <= 0) return name;
    }
    return "eat";
  }

  function startNext(a) {
    if (Math.random() < ACT_ODDS) startActivity(a, pickActivity(a));
    else startWalk(a);
  }

  function spawnSplash(a) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const r = Math.random();
    splashes.push({
      x: a.x + side * (9 + Math.random() * 10),
      y: a.y - 2 - Math.random() * 2,
      vx: side * (9 + Math.random() * 17),
      vy: -(25 + Math.random() * 23),
      t: 0,
      life: 0.52 + Math.random() * 0.32,
      col: r < 0.34 ? "#a47c54" : r < 0.68 ? "#7a5a3d" : "#c7dedb",
    });
  }

  function update(dt) {
    updateExitTablets(dt); // Runde 45: Steintafeln an den Farm-Ausgängen (Auf-/Zuklappen)
    if (sceneMode === "meadow") updateMeadow(dt);
    else if (sceneMode === "wild") updateWildLife(dt);
    updateSky(dt);
    updateCityLife(dt); // Runde 14: Stadtleben (Zeit, Streuner; Runde 49: Kinder auf dem Platz)
    if (cityFlash > 0) cityFlash = Math.max(0, cityFlash - dt);
    if (drive.active) updateDrive(dt);
    const held = draggedAnimal();
    updatePenAnimals(dt);
    updatePuddles(dt);
    updateGrass(dt);
    if (feedCooldown > 0) feedCooldown = Math.max(0, feedCooldown - dt);
    for (const a of animals) {
      if (a === held || stationOfAnimal(a.id) || inPen(a.id)) continue;
      a.t += dt;
      if (a.jobFlash > 0) a.jobFlash = Math.max(0, a.jobFlash - dt);
      if (a.fall) {
        // Runde 36: Tier fällt sanft zu Boden, landet mit kleinem Hüpfer und bekommt dann sein Herzchen
        a.fall.t += dt;
        if (!a.fall.landed && a.fall.t >= a.fall.dur * FALL_LAND_AT) {
          a.fall.landed = true;
          spawnDropHeart(a);
          spawnLandDust(a);
        }
        if (a.fall.t >= a.fall.dur) a.fall = null;
      }
      if (a.mode === "walk") {
        // Runde 26: Wegpunkten folgen, statt gerade durch Hindernisse zu laufen
        const lastWp = !a.path || a.pathIdx >= a.path.length - 1;
        const wp = a.path && a.pathIdx < a.path.length ? a.path[a.pathIdx] : null;
        const gx = wp ? wp.x : a.tx;
        const gy = wp ? wp.y : a.ty;
        const dx = gx - a.x;
        const dy = gy - a.y;
        const dist = Math.hypot(dx, dy);
        const step = a.speed * dt;
        if ((dist <= step && lastWp) || a.t > a.maxWalk + 6) {
          if (dist <= step && lastWp) {
            a.x = gx;
            a.y = gy;
          }
          const endDist = Math.hypot(a.tx - a.x, a.ty - a.y);
          if (a.goal === "graze" && endDist <= Math.max(step, 3)) {
            const g = grassByUid(a.grassUid);
            if (g && g.stage >= 1) {
              a.dir = g.x >= a.x ? 1 : -1;
              beginAct(a, "eat", 30);
              a.grassUid = g.uid;
              a.biteT = 0.55;
              a.puddle = -1;
            } else {
              startIdle(a);
            }
          } else if (a.goal === "wallow" && endDist <= Math.max(step, 3)) {
            const pd = a.puddle;
            a.dir = 1;
            beginAct(a, "special", 5 + Math.random() * 3);
            a.puddle = pd;
          } else {
            startIdle(a);
          }
        } else if (dist <= step) {
          a.x = gx;
          a.y = gy;
          a.pathIdx++;
          if (Math.abs(dx) > 0.6) a.dir = dx > 0 ? 1 : -1;
        } else {
          a.x += (dx / dist) * step;
          a.y += (dy / dist) * step;
          if (Math.abs(dx) > 0.6) a.dir = dx > 0 ? 1 : -1;
        }
      } else if (a.mode === "act") {
        if (a.id === "pig" && a.act === "special") {
          a.splashT = (a.splashT || 0) + dt;
          while (a.splashT > 0.11) {
            a.splashT -= 0.11;
            spawnSplash(a);
          }
        }
        if (a.act === "eat" && a.grassUid != null && a.grassUid >= 0) {
          // Runde 16: Gras in Bissen abfressen
          const g = grassByUid(a.grassUid);
          if (!g || g.stage <= 0) {
            startIdle(a);
          } else {
            a.biteT = (a.biteT || 0) - dt;
            if (a.biteT <= 0) {
              a.biteT = 0.62;
              g.stage -= 1;
              spawnGrassBits(g);
              if (g.stage <= 0) {
                removeGrass(g);
                startIdle(a);
              }
            }
            if (a.mode === "act" && a.t > 14) startIdle(a);
          }
        } else if (a.t >= a.actFor) startIdle(a);
      } else if (a.t >= a.idleFor) {
        startNext(a);
      }
    }
    separate();
    updateWork(dt);
    updateFauna(dt);
    updateProduction(dt);
    // Runde 48: Lager-Ausbau (Zeitstempel) und Brutkasten-Fenster live aktualisieren
    storageLiveT -= dt;
    if (storageLiveT <= 0) {
      storageLiveT = 0.25;
      syncStorageUpgrade();
      if (houseOpen) updateHouseStorageLive();
    }
    updateIncubator(dt);
    if (incubator.owned) {
      incubatorSaveT -= dt;
      if (incubatorSaveT <= 0) {
        incubatorSaveT = 2;
        if (incubatingEgg() || incubatorProgressSec > 0) saveProgress();
      }
    }
    updateIncubatorModalLive(dt);
    updateBreederLive(dt);
    updateHareHoles(dt);
    updateHares(dt);
    updateGemFlies(dt);
    updateBirds(dt);
    if (TENTATIVE.snow) updateSnow(dt);
    updateSmoke(dt); // Runde 32: Schornsteinrauch steigt und driftet mit dem Wind
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.t += dt;
      sp.vy += 95 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.t > sp.life || sp.y > SH) splashes.splice(i, 1);
    }
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.t += dt;
      if (h.t < 0) continue;
      h.x += h.vx * dt;
      h.y -= h.vy * dt;
      // Runde 35: Absetz-Herzchen leben nur 0,5 s, die alten Herzen weiter 1,4 s
      if (h.t > (h.life || 1.4)) hearts.splice(i, 1);
    }
  }

  function drawShadow(c, x, y, w, scale) {
    const sw = Math.max(14, w);
    const sh = Math.max(6, Math.round(sw * 0.3));
    c.drawImage(
      shadowImg,
      Math.round((x - sw / 2) * scale),
      Math.round((y - 1 - sh / 2) * scale),
      Math.round(sw * scale),
      Math.round(sh * scale)
    );
  }

  function drawFrame(c, img, meta, frame, x, y, dir, scale) {
    const fw = meta.frameW, fh = meta.frameH, ax = meta.axisX, fy = meta.footY;
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(Math.round(x * scale), Math.round((y - fy) * scale));
    if (dir < 0) c.scale(-1, 1);
    c.drawImage(img, frame * fw, 0, fw, fh, -Math.round(ax * scale), 0, fw * scale, fh * scale);
    c.restore();
  }

  /* ---------- Hover-Glanz (provisorisch) ---------- */
  const GLOW_PAD = 5;
  const glowCache = new Map();

  function glowSprite(a, frame, dir) {
    const key = a.id + ":" + frame + ":" + dir;
    if (glowCache.has(key)) return glowCache.get(key);
    const m = a.meta, fw = m.frameW, fh = m.frameH, S = SCALE * FARM_SCALE;
    const sil = document.createElement("canvas");
    sil.width = fw;
    sil.height = fh;
    const sg = sil.getContext("2d");
    sg.imageSmoothingEnabled = false;
    sg.drawImage(images[a.id], frame * fw, 0, fw, fh, 0, 0, fw, fh);
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = "#ffffff";
    sg.fillRect(0, 0, fw, fh);

    const c = document.createElement("canvas");
    c.width = (fw + GLOW_PAD * 2) * S;
    c.height = (fh + GLOW_PAD * 2) * S;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const put = (dx, dy, alpha) => {
      g.save();
      g.globalAlpha = alpha;
      if (dir < 0) {
        g.translate(c.width, 0);
        g.scale(-1, 1);
      }
      g.drawImage(sil, Math.round((GLOW_PAD + dx) * S), Math.round((GLOW_PAD + dy) * S), fw * S, fh * S);
      g.restore();
    };
    // weicher äußerer Schein
    for (const [dx, dy] of [[-3.5, 0], [3.5, 0], [0, -3.5], [0, 3.5], [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) put(dx, dy, 0.15);
    for (const [dx, dy] of [[-2.4, 0], [2.4, 0], [0, -2.4], [0, 2.4], [-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) put(dx, dy, 0.27);
    // feste, leicht dicke weiße Linie direkt um das Model
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      put(Math.cos(ang) * 1.5, Math.sin(ang) * 1.5, 0.92);
      put(Math.cos(ang + 0.5) * 1.95, Math.sin(ang + 0.5) * 1.95, 0.5);
    }
    glowCache.set(key, c);
    return c;
  }

  function drawGlow(a, frame) {
    const gl = glowSprite(a, frame, a.dir);
    const m = a.meta;
    const S = SCALE * FARM_SCALE; // Runde 43: Glanz passt zur skalierten Tiergröße
    const left = a.dir < 0 ? a.x - (m.frameW - m.axisX) - GLOW_PAD : a.x - m.axisX - GLOW_PAD;
    ctx.drawImage(gl, Math.round(left * S), Math.round((a.y - m.footY - GLOW_PAD) * S));
  }

  /* ---------- Scheune als Tier-Buch (Hover-Glanz + Klick) ---------- */
  function shedHitTest(pt) {
    if (!manifest || !manifest.scene.shed || !shedAlpha) return false;
    const s = mainShed();
    const aw = shedAlphaW || Math.round(s.w), ah = shedAlphaH || Math.round(s.h);
    const sx = Math.round((pt.x - s.x) * (aw / s.w));
    const sy = Math.round((pt.y - s.y) * (ah / s.h));
    if (sx >= -2 && sy >= -2 && sx < aw + 2 && sy < ah + 2) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const px = sx + dx, py = sy + dy;
          if (px < 0 || py < 0 || px >= aw || py >= ah) continue;
          if (shedAlpha[py * aw + px] > 40) return true;
        }
      }
    }
    // Futtertrog vor der Scheune zählt mit (wandert mit der Scheune)
    const tp = props.find((p) => p.id === "trough");
    if (tp && !tp.hidden) return pt.x >= tp.x - 2 && pt.x <= tp.x + tp.w + 2 && pt.y >= tp.y - 2 && pt.y <= tp.baseY + 2;
    return false;
  }

  function getShedGlow() {
    if (shedGlow) return shedGlow;
    const s = manifest.scene.shed;
    const S = SCALE, pad = GLOW_PAD;
    const sil = document.createElement("canvas");
    sil.width = s.w;
    sil.height = s.h;
    const sg = sil.getContext("2d");
    sg.imageSmoothingEnabled = false;
    sg.drawImage(shedImg, 0, 0, s.w, s.h);
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = "#ffffff";
    sg.fillRect(0, 0, s.w, s.h);

    const c = document.createElement("canvas");
    c.width = (s.w + pad * 2) * S;
    c.height = (s.h + pad * 2) * S;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const put = (dx, dy, alpha) => {
      g.globalAlpha = alpha;
      g.drawImage(sil, Math.round((pad + dx) * S), Math.round((pad + dy) * S), s.w * S, s.h * S);
    };
    for (const [dx, dy] of [[-3.5, 0], [3.5, 0], [0, -3.5], [0, 3.5], [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) put(dx, dy, 0.15);
    for (const [dx, dy] of [[-2.4, 0], [2.4, 0], [0, -2.4], [0, 2.4], [-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) put(dx, dy, 0.27);
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      put(Math.cos(ang) * 1.5, Math.sin(ang) * 1.5, 0.92);
      put(Math.cos(ang + 0.5) * 1.95, Math.sin(ang + 0.5) * 1.95, 0.5);
    }
    shedGlow = c;
    return c;
  }

  function drawShedHover() {
    const s = manifest.scene.shed;
    if (!s || !shedImg) return;
    ctx.drawImage(getShedGlow(), Math.round((s.x - GLOW_PAD) * SCALE), Math.round((s.y - GLOW_PAD) * SCALE));
    // Scheune danach sauber darüber zeichnen, damit sie nicht weiß überzogen wird
    ctx.drawImage(shedImg, Math.round(s.x * SCALE), Math.round(s.y * SCALE), s.w * SCALE, s.h * SCALE);
  }

  /* ---------- Runde 32: einheitliche Hover-Umrandung für Haus, Lager, Brutkasten, Briefkasten und Gehege ---------- */
  const spriteGlowCache = new Map();
  function spriteGlowFor(key, img) {
    if (spriteGlowCache.has(key)) return spriteGlowCache.get(key);
    if (!img) return null;
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (!w || !h) return null;
    const S = SCALE, pad = GLOW_PAD;
    const sil = document.createElement("canvas");
    sil.width = w; sil.height = h;
    const sg = sil.getContext("2d");
    sg.imageSmoothingEnabled = false;
    sg.drawImage(img, 0, 0, w, h);
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = "#ffffff";
    sg.fillRect(0, 0, w, h);
    const c = document.createElement("canvas");
    c.width = (w + pad * 2) * S;
    c.height = (h + pad * 2) * S;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const put = (dx, dy, alpha) => {
      g.globalAlpha = alpha;
      g.drawImage(sil, Math.round((pad + dx) * S), Math.round((pad + dy) * S), w * S, h * S);
    };
    for (const [dx, dy] of [[-3.5, 0], [3.5, 0], [0, -3.5], [0, 3.5], [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) put(dx, dy, 0.15);
    for (const [dx, dy] of [[-2.4, 0], [2.4, 0], [0, -2.4], [0, 2.4], [-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) put(dx, dy, 0.27);
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      put(Math.cos(ang) * 1.5, Math.sin(ang) * 1.5, 0.92);
      put(Math.cos(ang + 0.5) * 1.95, Math.sin(ang + 0.5) * 1.95, 0.5);
    }
    spriteGlowCache.set(key, c);
    return c;
  }
  function drawOutlineHover(key, img, x, y, w, h) {
    const gl = spriteGlowFor(key, img);
    const pad = GLOW_PAD * FARM_SCALE;
    ctx.imageSmoothingEnabled = false;
    if (gl) ctx.drawImage(gl, Math.round((x - pad) * SCALE), Math.round((y - pad) * SCALE), Math.round((w + pad * 2) * SCALE), Math.round((h + pad * 2) * SCALE));
    ctx.drawImage(img, Math.round(x * SCALE), Math.round(y * SCALE), w * SCALE, h * SCALE);
  }
  function overlayQuiet() {
    return modalOpen || petOpen || houseOpen || debugOpen || workOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen || cityOpen;
  }

  // Dynamische Gehege-Umrandung: Gehege-Silhouette plus nur die Pixel der sichtbaren Gehegetiere,
  // die über die Gehegegrenze hinausragen (z. B. der Kopf des Pfaus, nicht das Huhn im Gehege).
  let penHoverScratch = null;
  function penHoverMask() {
    if (!penInfo || !penBackImg || !penFrontImg) return null;
    // oben mehr Platz lassen, damit hohe Gehegetiere (Pferd, Pfau) ueber den Gehegerand hinauspassen
    const w = penInfo.w, h = penInfo.h, pad = GLOW_PAD, padTop = 28;
    const W2 = w + pad * 2, H2 = h + padTop + pad;
    if (!penHoverScratch || penHoverScratch.c.width !== W2 || penHoverScratch.c.height !== H2) {
      const mk = () => { const c = document.createElement("canvas"); c.width = W2; c.height = H2; return c; };
      penHoverScratch = { c: mk(), d: mk(), sil: mk() };
    }
    const sc = penHoverScratch;
    const cg = sc.c.getContext("2d", { willReadFrequently: true });
    cg.imageSmoothingEnabled = false;
    cg.clearRect(0, 0, W2, H2);
    cg.drawImage(penBackImg, pad, padTop, w, h);
    cg.drawImage(penFrontImg, pad, padTop, w, h);
    const base = cg.getImageData(0, 0, W2, H2).data;
    const union = new Uint8Array(W2 * H2);
    for (let i = 0; i < union.length; i++) if (base[i * 4 + 3] > 40) union[i] = 1;
    let protruding = 0;
    const dg = sc.d.getContext("2d", { willReadFrequently: true });
    dg.imageSmoothingEnabled = false;
    for (const a of animals) {
      if (!inPen(a.id) || !penShown(a.id)) continue;
      const m = a.meta;
      const dir = a.dir < 0 ? -1 : 1;
      const frame = frameOf(a);
      // Runde 43: Tiere im Gehege werden mit FARM_SCALE gezeichnet – die Maske passt dazu
      const left = pad + (dir > 0 ? a.x - m.axisX * FS : a.x - (m.frameW - m.axisX) * FS) - penInfo.x;
      const top = padTop + (a.y - m.footY * FS) - penInfo.y;
      dg.clearRect(0, 0, W2, H2);
      dg.save();
      dg.translate(Math.round(left), Math.round(top));
      if (dir < 0) { dg.translate(m.frameW * FS, 0); dg.scale(-FS, FS); } else dg.scale(FS, FS);
      dg.drawImage(animalSheet(a.id), frame * m.frameW, 0, m.frameW, m.frameH, 0, 0, m.frameW, m.frameH);
      dg.restore();
      const ad = dg.getImageData(0, 0, W2, H2).data;
      for (let i = 0; i < union.length; i++) {
        if (union[i] || ad[i * 4 + 3] <= 60) continue;
        union[i] = 1;
        protruding++;
      }
    }
    let staticCount = 0;
    for (let i = 0; i < union.length; i++) if (union[i]) staticCount++;
    return { w: W2, h: H2, pad, padTop, union, protruding, staticCount };
  }
  function drawPenHoverGlow() {
    const info = penHoverMask();
    if (!info) return;
    const sc = penHoverScratch;
    const S = SCALE, W2 = info.w, H2 = info.h;
    const sg = sc.sil.getContext("2d");
    const img = sg.createImageData(W2, H2);
    for (let i = 0; i < info.union.length; i++) {
      if (!info.union[i]) continue;
      img.data[i * 4] = 255; img.data[i * 4 + 1] = 255; img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = 255;
    }
    sg.putImageData(img, 0, 0);
    const c = document.createElement("canvas");
    c.width = W2 * S; c.height = H2 * S;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const put = (dx, dy, alpha) => {
      g.globalAlpha = alpha;
      g.drawImage(sc.sil, Math.round(dx * S), Math.round(dy * S), W2 * S, H2 * S);
    };
    for (const [dx, dy] of [[-3.5, 0], [3.5, 0], [0, -3.5], [0, 3.5], [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) put(dx, dy, 0.15);
    for (const [dx, dy] of [[-2.4, 0], [2.4, 0], [0, -2.4], [0, 2.4], [-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) put(dx, dy, 0.27);
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      put(Math.cos(ang) * 1.5, Math.sin(ang) * 1.5, 0.92);
      put(Math.cos(ang + 0.5) * 1.95, Math.sin(ang + 0.5) * 1.95, 0.5);
    }
    ctx.drawImage(c, Math.round((penInfo.x - info.pad) * SCALE), Math.round((penInfo.y - info.padTop) * SCALE));
  }

  /* ---------- Runde 32: Ausgangs-Schilder (nur beim Drüberfahren) ---------- */
  function drawSignBoard(text, cx, y, pointer) {
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.font = "bold " + Math.round(7 * S) + "px ui-monospace, Menlo, Consolas, monospace";
    const tw = ctx.measureText(text).width / S;
    const w = Math.ceil(tw) + 14, h = 17;
    const bx = Math.max(8, Math.min(SW - w - 8, Math.round(cx - w / 2)));
    const by = Math.max(6, y);
    // Schatten
    ctx.fillStyle = "rgba(20, 14, 8, 0.32)";
    ctx.fillRect(Math.round((bx + 1.5) * S), Math.round((by + 2) * S), w * S, h * S);
    // Pfosten (verbindet das Schild mit dem Ausgang)
    if (pointer === "down") {
      ctx.fillStyle = "#3a2a1c";
      ctx.fillRect(Math.round((bx + w / 2 - 2.5) * S), Math.round((by + h) * S), 5 * S, 7 * S);
      ctx.fillStyle = "#8b6a4d";
      ctx.fillRect(Math.round((bx + w / 2 - 1.5) * S), Math.round((by + h) * S), 2 * S, 6 * S);
    } else if (pointer === "left") {
      ctx.fillStyle = "#3a2a1c";
      ctx.fillRect(Math.round((bx + 7) * S), Math.round((by + h) * S), 5 * S, 9 * S);
      ctx.fillStyle = "#8b6a4d";
      ctx.fillRect(Math.round((bx + 8) * S), Math.round((by + h) * S), 2 * S, 8 * S);
    } else if (pointer === "right") {
      ctx.fillStyle = "#3a2a1c";
      ctx.fillRect(Math.round((bx + w - 12) * S), Math.round((by + h) * S), 5 * S, 9 * S);
      ctx.fillStyle = "#8b6a4d";
      ctx.fillRect(Math.round((bx + w - 11) * S), Math.round((by + h) * S), 2 * S, 8 * S);
    }
    // Holzbrett
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(Math.round((bx - 1) * S), Math.round((by - 1) * S), (w + 2) * S, (h + 2) * S);
    ctx.fillStyle = "#b98f5e";
    ctx.fillRect(Math.round(bx * S), Math.round(by * S), w * S, h * S);
    ctx.fillStyle = "#d7b17c";
    ctx.fillRect(Math.round(bx * S), Math.round(by * S), w * S, S);
    ctx.fillRect(Math.round(bx * S), Math.round(by * S), S, h * S);
    ctx.fillStyle = "#8a6540";
    ctx.fillRect(Math.round(bx * S), Math.round((by + h - 1) * S), w * S, S);
    ctx.fillRect(Math.round((bx + w - 1) * S), Math.round(by * S), S, h * S);
    // Schneehaube
    ctx.fillStyle = "#eef6fb";
    ctx.fillRect(Math.round((bx + 2) * S), Math.round((by - 2) * S), Math.round((w - 4) * S), 2 * S);
    ctx.fillStyle = "#ffffff";
    for (let k = 2; k < w - 4; k += 5) ctx.fillRect(Math.round((bx + 2 + k) * S), Math.round((by - 2) * S), 3 * S, S);
    // Pfeil zum Ausgang
    ctx.fillStyle = "#3a2a1c";
    ctx.beginPath();
    if (pointer === "left") {
      ctx.moveTo(Math.round((bx - 8) * S), Math.round((by + h / 2) * S));
      ctx.lineTo(Math.round((bx - 1) * S), Math.round((by + 3) * S));
      ctx.lineTo(Math.round((bx - 1) * S), Math.round((by + h - 3) * S));
    } else if (pointer === "right") {
      ctx.moveTo(Math.round((bx + w + 8) * S), Math.round((by + h / 2) * S));
      ctx.lineTo(Math.round((bx + w + 1) * S), Math.round((by + 3) * S));
      ctx.lineTo(Math.round((bx + w + 1) * S), Math.round((by + h - 3) * S));
    } else {
      ctx.moveTo(Math.round((bx + w / 2) * S), Math.round((by + h + 8) * S));
      ctx.lineTo(Math.round((bx + w / 2 - 5) * S), Math.round((by + h + 1) * S));
      ctx.lineTo(Math.round((bx + w / 2 + 5) * S), Math.round((by + h + 1) * S));
    }
    ctx.closePath();
    ctx.fill();
    // Text
    ctx.fillStyle = "#2e2013";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, Math.round((bx + w / 2) * S), Math.round((by + h / 2 + 0.5) * S));
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.restore();
  }
  function exitSignShown() {
    if (overlayQuiet()) return null;
    if (cityGateHovered) return { text: "Zur Stadt", cx: 46, y: 148, pointer: "left" };
    if (wildGateHovered) return { text: "Zum Wildpfad", cx: 544, y: 142, pointer: "right" };
    if (gateHovered) return { text: "Zu den Rohstoffgebieten", cx: 306, y: 296, pointer: "down" };
    return null;
  }
  // Runde 45: Statt der Holzschilder ploppt an jedem Ausgang eine gravierte Steintafel auf.
  function exitTabletKind() {
    if (sceneMode !== "farm" || overlayQuiet()) return null;
    if (cityGateHovered) return "city";
    if (wildGateHovered) return "wild";
    if (gateHovered) return "mine";
    return null;
  }
  function updateExitTablets(dt) {
    const step = Math.max(0, Number(dt) || 0);
    const target = exitTabletKind();
    for (const k of ["city", "wild", "mine"]) {
      const st = tabletState[k];
      if (k === target) {
        st.on = true;
        st.t = Math.min(1, st.t + step / TABLET_IN);
      } else {
        st.on = false;
        st.t = Math.max(0, st.t - step / TABLET_OUT);
      }
    }
  }
  function tabletLook(kind) {
    const st = tabletState[kind];
    if (!st || st.t <= 0.001) return null;
    const fb = TABLET_FALLBACK[kind];
    const def = Object.assign({}, fb, (tabletDefs && tabletDefs[kind]) || {});
    const pos = TABLET_POS[kind];
    const w = Math.max(40, Number(def.w) || fb.w);
    const h = Math.max(20, Number(def.h) || fb.h);
    let alpha, scale, off;
    if (st.on) {
      const k = Math.min(1, st.t);
      alpha = Math.min(1, k * 3.2);
      const e = 1 - Math.pow(1 - Math.min(1, k / 0.72), 3);
      const settle = Math.max(0, (k - 0.72) / 0.28);
      scale = k < 0.72 ? 0.82 + 0.24 * e : 1.06 - 0.06 * (1 - Math.pow(1 - settle, 2));
      off = (1 - e) * 8;
    } else {
      alpha = st.t;
      scale = 1 - 0.14 * (1 - st.t);
      off = (1 - st.t) * 6;
    }
    const cx = Math.max(w / 2 + 4, Math.min(SW - w / 2 - 4, pos.cx));
    return { kind, def, w, h, cx, top: pos.y, alpha, scale, off, phase: st.on ? "in" : "out" };
  }
  function drawTabletPlaceholder(look) {
    const S = SCALE;
    const x = look.cx - look.w / 2, y = look.top + look.off, w = look.w, h = look.h;
    const B = (bx, by, bw, bh, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(bx * S), Math.round(by * S), Math.max(1, Math.round(bw * S)), Math.max(1, Math.round(bh * S))); };
    B(x + 3, y + h - 4, w - 4, 5, "rgba(20, 14, 8, 0.3)");
    B(x + 1, y + 1, w - 2, h - 5, "#333a40");
    B(x + 2, y + 2, w - 4, h - 7, "#9aa0a3");
    B(x + 2, y + 2, w - 4, 2, "#c9ced0");
    B(x + 2, y + h - 7, w - 4, 2, "#6f767c");
    B(x + 4, y + 1, w - 10, 2, "#eef6fb");
    const text = look.def.text || TABLET_FALLBACK[look.kind].text;
    ctx.save();
    ctx.font = "bold " + Math.round(7.5 * S) + "px ui-monospace, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const cxT = (x + w / 2) * S, cyT = (y + (h - 3) / 2) * S;
    ctx.fillStyle = "#e6ecef";
    ctx.fillText(text, cxT + S * 0.6, cyT + S * 0.7);
    ctx.fillStyle = "#2b3036";
    ctx.fillText(text, cxT, cyT);
    ctx.restore();
  }
  function drawExitSigns() {
    for (const kind of ["city", "wild", "mine"]) {
      const look = tabletLook(kind);
      if (!look) continue;
      const S = SCALE;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = Math.max(0, Math.min(1, look.alpha));
      const img = tabletImgs[kind];
      const dw = look.w * S * look.scale, dh = look.h * S * look.scale;
      const cx = look.cx * S, bottom = (look.top + look.h + look.off) * S;
      // Fußpunkt (unten mittig) bleibt stehen: die Tafel wächst beim Aufploppen nach oben
      const dx = Math.round(cx - dw / 2), dy = Math.round(bottom - dh);
      if (img) ctx.drawImage(img, dx, dy, Math.round(dw), Math.round(dh));
      else drawTabletPlaceholder(look);
      ctx.restore();
    }
  }
  function exitTabletSnapshot() {
    let best = null;
    const all = {};
    for (const kind of ["city", "wild", "mine"]) {
      const st = tabletState[kind];
      const look = tabletLook(kind);
      all[kind] = { on: st.on, t: +st.t.toFixed(3) };
      if (look && (!best || st.t > best.t)) best = Object.assign({ t: st.t }, look);
    }
    if (!best) return { visible: false, kind: null, phase: "hidden", alpha: 0, scale: 0, x: 0, y: 0, w: 0, h: 0, all };
    return {
      visible: true, kind: best.kind, phase: best.phase, alpha: +best.alpha.toFixed(3), scale: +best.scale.toFixed(3),
      x: Math.round(best.cx - best.w / 2), y: Math.round(best.top + best.off), w: best.w, h: best.h, all,
    };
  }

  /* ---------- Runde 32: bewegter Schornsteinrauch mit dem Wind der Schneeflocken ---------- */
  function smokeWind() {
    return Math.sin(elapsed * 0.21) * 14 + Math.sin(elapsed * 0.09 + 1.3) * 6;
  }
  // Runde 43: Rauch an den Schornsteinen der aktuellen Hausstufe (Stufe 3 hat zwei)
  function houseChimneyAnchors() {
    const hp = props.find((p) => p.id === "house");
    if (!hp) return [];
    const lv = houseState.def || houseLevelDef(houseState.skin);
    const list = lv && Array.isArray(lv.chimneys) && lv.chimneys.length ? lv.chimneys : [{ x: 108, y: 8 }];
    const rawW = lv && lv.w ? lv.w : 150, rawH = lv && lv.h ? lv.h : 124;
    return list.map((c) => ({ x: hp.x + (c.x / rawW) * hp.w, y: hp.y + (c.y / rawH) * hp.h }));
  }
  function smokeAnchor() {
    const list = houseChimneyAnchors();
    return list.length ? list[0] : null;
  }
  function newSmokePuff() {
    const list = houseChimneyAnchors();
    if (!list.length) return null;
    const a = list[(Math.random() * list.length) | 0];
    return {
      age: 0,
      life: 3.6 + Math.random() * 1.6,
      x: a.x + (Math.random() - 0.5) * 2,
      y: a.y + (Math.random() - 0.5) * 1.5,
      rise: 8 + Math.random() * 5,
      phase: Math.random() * Math.PI * 2,
      drift: (Math.random() - 0.5) * 2,
      size: Math.random(),
    };
  }
  function stepSmokePuff(p, dt) {
    p.age += dt;
    const wind = smokeWind();
    p.x += (wind * 0.42 + Math.sin(elapsed * 0.8 + p.phase) * 4 + p.drift) * dt;
    p.y -= p.rise * dt;
  }
  function seedSmoke() {
    smokeSeeded = true;
    smokePuffs.length = 0;
    for (let i = 0; i < 8; i++) {
      const p = newSmokePuff();
      if (!p) continue;
      const target = i * 0.48;
      const steps = Math.max(1, Math.round(target / 0.1));
      for (let k = 0; k < steps && target > 0; k++) stepSmokePuff(p, target / steps);
      smokePuffs.push(p);
    }
    smokeSpawnT = 0.2;
  }
  function updateSmoke(dt) {
    if (!smokeSeeded) seedSmoke();
    smokeSpawnT -= dt;
    if (smokeSpawnT <= 0) {
      const p = newSmokePuff();
      if (p) smokePuffs.push(p);
      smokeSpawnT = 0.32 + Math.random() * 0.16;
    }
    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const p = smokePuffs[i];
      stepSmokePuff(p, dt);
      if (p.age >= p.life || p.y < -10 || p.x < -10 || p.x > SW + 10) smokePuffs.splice(i, 1);
    }
  }
  function drawSmoke() {
    if (!smokeSeeded) return;
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const p of smokePuffs) {
      const fadeIn = Math.min(1, p.age / 0.4);
      const fadeOut = Math.max(0, 1 - p.age / p.life);
      const alpha = 0.88 * fadeIn * fadeOut;
      if (alpha <= 0.01) continue;
      const sz = Math.max(2, Math.round(1.5 + p.age * 0.75));
      const x = Math.round(p.x), y = Math.round(p.y);
      // dunklerer Rand unten/rechts, damit der Rauch auch vor hellem Himmel und Schnee sichtbar ist
      ctx.globalAlpha = alpha * 0.75;
      ctx.fillStyle = "#8f8a80";
      ctx.fillRect(x * S, y * S, sz * S, sz * S);
      ctx.fillRect((x - 1) * S, (y - 1) * S, sz * S, sz * S);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#e9e2d5";
      ctx.fillRect((x - 1) * S, (y - 1) * S, (sz - 1) * S, (sz - 1) * S);
      ctx.fillRect(x * S, y * S, (sz - 1) * S, (sz - 1) * S);
      ctx.fillStyle = "#fffaf0";
      const hi = Math.max(1, Math.round(sz * 0.45));
      ctx.fillRect((x - 1) * S, (y - 1) * S, hi * S, hi * S);
    }
    ctx.restore();
  }

  /* ---------- Job-Marker, Herzen, Schneeflocken (provisorisch) ---------- */
  const metaOf = (id) => manifest.animals.find((m) => m.id === id);
  const nameOf = (id) => {
    const n = petState.names[id];
    return n && n.trim() ? n.trim() : metaOf(id).name;
  };
  const jobOf = (id) => petState.jobs[id] || metaOf(id).defaultJob || "rest";
  const petCount = (id) => petState.pets[id] || 0;

  function statsOf(id) {
    const meta = metaOf(id);
    const base = (meta && meta.stats) || { attack: 3, defense: 3, health: 50, speed: 5, stamina: 5 };
    const ov = statOverrides[id] || {};
    const out = {};
    for (const def of STAT_DEFS) {
      const v = ov[def.key];
      out[def.key] = Number.isFinite(v) ? Math.max(def.min, Math.min(def.max, Math.round(v))) : base[def.key];
    }
    // Runde 16: ausgerüstete Teile verbessern und verschlechtern Werte
    // Runde 37: erst alle Boni und Malusse zusammenrechnen, dann einmal begrenzen –
    // sonst hängt das Ergebnis von der Reihenfolge der Artikel ab.
    const sum = {};
    for (const g of equippedGearList(id)) {
      const fx = (g.def && g.def.fx) || g.fx || {};
      for (const key of Object.keys(fx)) {
        if (!STAT_BY_KEY[key]) continue;
        sum[key] = (sum[key] || 0) + fx[key];
      }
    }
    for (const def of STAT_DEFS) {
      const add = sum[def.key] || 0;
      out[def.key] = Math.max(def.min, Math.min(def.max, Math.round(out[def.key] + add)));
    }
    return out;
  }

  // Stärke/Level eines Tieres aus den aktuellen Werten (für die zwei Gehegetiere)
  function levelOf(id) {
    const st = statsOf(id);
    const score = st.attack * 2 + st.defense * 2 + st.speed * 1.5 + st.stamina + st.health * 0.25;
    return Math.max(1, Math.round(score / 10));
  }

  // Job symbol: only a short flash after closing the animal window, never permanently.
  // (The old permanent markers looked like red flags, yellow boxes and a lingering "z z".)
  function drawMarker(a, idx, alpha) {
    if (!TENTATIVE.jobs) return;
    if (!(a.jobFlash > 0)) return;
    if (a.mode === "act" && a.act === "sleep") return; // ZZZ replaces the rest marker
    const job = jobOf(a.id);
    const bob = Math.round(Math.sin(elapsed * 2.2 + idx * 1.7) * 1.1);
    const x = Math.round(a.x) - 5;
    const y = Math.round(a.y - a.meta.footY - 14) + bob;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha == null ? 1 : alpha));
    const R = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect((x + dx) * SCALE, (y + dy) * SCALE, w * SCALE, h * SCALE);
    };
    if (job === "work") {
      // kleines Stroh-Bündel
      R(3, 0, 4, 2, "#4a3622");
      R(1, 2, 8, 7, "#4a3622");
      R(2, 3, 6, 5, "#e8bd52");
      R(2, 7, 6, 1, "#b98a3a");
      R(3, 4, 2, 2, "#f7dc86");
      R(3, 5, 1, 1, "#8a6a3a");
    } else if (job === "run") {
      // kleine rote Fahne
      R(2, 0, 1, 10, "#3f2f22");
      R(3, 1, 7, 6, "#4a2a22");
      R(4, 2, 5, 4, "#d9573f");
      R(4, 2, 3, 1, "#f08b72");
    } else {
      // ruhiges „z z“ beim Ruhen
      const z = (zx, zy, w, col) => {
        R(zx, zy + 1, w, 1, "rgba(40, 58, 74, 0.75)");
        R(zx + 1, zy + 2, w - 2, 1, "rgba(40, 58, 74, 0.75)");
        R(zx, zy + 3, w, 1, "rgba(40, 58, 74, 0.75)");
        R(zx, zy, w, 1, col);
        R(zx + 1, zy + 1, w - 2, 1, col);
        R(zx, zy + 2, w, 1, col);
      };
      z(2, 4, 4, "#f6fbff");
      z(7, 0, 3, "#eaf4fb");
    }
    ctx.restore();
  }

  const HEART = ["01010", "11111", "11111", "01110", "00100"];
  // Runde 35: kleines Herzchen fürs sanfte Ablegen (3 × 3 Pixel)
  const HEART_MINI = ["101", "111", "010"];

  function drawHearts() {
    if (!hearts.length) return;
    for (const h of hearts) {
      if (h.t < 0) continue;
      const life = h.life || 1.4;
      const k = Math.max(0, h.t) / life;
      ctx.save();
      if (h.mini) {
        // Runde 35: kurz aufploppen, sanft nach oben schweben und schnell verblassen
        const alpha = h.t < 0.05 ? h.t / 0.05 : k > 0.55 ? Math.max(0, 1 - (k - 0.55) / 0.45) : 1;
        const hx = Math.round(h.x + Math.sin(h.t * 7 + h.seed) * 1.4) - 1;
        const hy = Math.round(h.y) - 3;
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        for (let ry = 0; ry < HEART_MINI.length; ry++) {
          for (let cx = 0; cx < 3; cx++) {
            if (HEART_MINI[ry][cx] !== "1") continue;
            ctx.fillStyle = ry === 0 && cx === 0 ? "#ffe1e6" : ry === 1 && cx === 1 ? "#ffb3bd" : "#f58a99";
            ctx.fillRect((hx + cx) * SCALE, (hy + ry) * SCALE, SCALE, SCALE);
          }
        }
        ctx.restore();
        continue;
      }
      const alpha = k < 0.12 ? k / 0.12 : k > 0.6 ? Math.max(0, 1 - (k - 0.6) / 0.4) : 1;
      const hx = Math.round(h.x + Math.sin(h.t * 4 + h.seed) * 2.5) - 2;
      const hy = Math.round(h.y) - 2;
      ctx.globalAlpha = alpha;
      for (let ry = 0; ry < HEART.length; ry++) {
        for (let cx = 0; cx < 5; cx++) {
          if (HEART[ry][cx] !== "1") continue;
          ctx.fillStyle = ry === 1 && cx === 1 ? "#ffd9dc" : h.big ? "#f0667a" : "#f58a99";
          ctx.fillRect((hx + cx) * SCALE, (hy + ry) * SCALE, SCALE, SCALE);
        }
      }
      ctx.restore();
    }
  }

  function seedFlakes() {
    let s = 987654321;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    // stronger snowfall: many more flakes, bigger and brighter ones mixed in
    for (let i = 0; i < 84; i++) {
      const r = rnd();
      const big = r > 0.78;
      const mid = !big && r > 0.28;
      const depth = 0.5 + rnd() * 0.85;
      flakes.push({
        x: rnd() * SW,
        y: rnd() * SH,
        fall: (11 + rnd() * 9) * (0.72 + depth * 0.36),
        size: big ? 3 : mid ? 2 : 1,
        depth,
        phase: rnd() * Math.PI * 2,
        alpha: 0.64 + rnd() * 0.34,
      });
    }
    snowSeeded = true;
  }

  function updateSnow(dt) {
    if (!snowSeeded) seedFlakes();
    // der Wind dreht sich langsam: mal nach links, mal nach rechts
    const wind = Math.sin(elapsed * 0.21) * 14 + Math.sin(elapsed * 0.09 + 1.3) * 6;
    for (const f of flakes) {
      f.x += (wind * f.depth + Math.sin(elapsed * 0.8 + f.phase) * 4) * dt;
      f.y += f.fall * dt;
      if (f.y > SH + 3) {
        f.y = -3;
        f.x = (f.x + 197 * (0.37 + f.depth)) % SW;
      }
      if (f.x < -6) f.x += SW + 12;
      else if (f.x > SW + 6) f.x -= SW + 12;
    }
  }

  function drawSnow() {
    if (!snowSeeded) return;
    for (const f of flakes) {
      ctx.fillStyle = "rgba(250, 252, 255, " + f.alpha.toFixed(2) + ")";
      const x = Math.round(f.x), y = Math.round(f.y);
      if (f.size >= 3) {
        // big flakes are little snow stars so they do not look like square blocks
        ctx.fillRect((x + 1) * SCALE, y * SCALE, SCALE, 3 * SCALE);
        ctx.fillRect(x * SCALE, (y + 1) * SCALE, 3 * SCALE, SCALE);
      } else {
        ctx.fillRect(x * SCALE, y * SCALE, f.size * SCALE, f.size * SCALE);
      }
    }
  }

  /* ---------- small effects for the extra idle actions ---------- */
  const Z_BIG = ["11111", "00010", "00100", "01000", "11111"];
  const Z_SMALL = ["1111", "0010", "0100", "1111"];
  const GLYPH_M = ["101", "111", "101", "101", "101"];
  const GLYPH_A = ["010", "101", "111", "101", "101"];
  const GLYPH_H = ["101", "101", "111", "101", "101"];
  const topCache = {};

  // topmost opaque row of a clip in sprite coordinates (for placing ZZZ)
  function clipTop(a, name) {
    const key = a.id + ":" + name;
    if (topCache[key] != null) return topCache[key];
    const clip = a.meta[name];
    const al = alphas[a.id];
    let top = 0;
    if (clip && al) {
      const fx = clip.start * a.meta.frameW;
      let found = -1;
      for (let y = 0; y < a.meta.frameH && found < 0; y++) {
        for (let x = 0; x < a.meta.frameW; x++) {
          if (al.a[y * al.w + fx + x] > 40) {
            found = y;
            break;
          }
        }
      }
      top = Math.max(0, found);
    }
    topCache[key] = top;
    return top;
  }

  function drawPixGlyph(rows, x, y, color, shadow) {
    if (shadow) {
      ctx.fillStyle = shadow;
      for (let ry = 0; ry < rows.length; ry++) {
        for (let cx = 0; cx < rows[ry].length; cx++) {
          if (rows[ry][cx] === "1") ctx.fillRect((x + cx + 1) * SCALE, (y + ry + 1) * SCALE, SCALE, SCALE);
        }
      }
    }
    ctx.fillStyle = color;
    for (let ry = 0; ry < rows.length; ry++) {
      for (let cx = 0; cx < rows[ry].length; cx++) {
        if (rows[ry][cx] === "1") ctx.fillRect((x + cx) * SCALE, (y + ry) * SCALE, SCALE, SCALE);
      }
    }
  }

  // floating ZZZ over a sleeping animal: slowly fades out and comes back
  function drawSleepZ(a) {
    const top = Math.round(a.y - a.meta.footY + clipTop(a, "sleep"));
    const dir = a.dir > 0 ? 1 : -1;
    const bx = Math.round(a.x + dir * 4 - 2);
    const by = top - 9;
    const drift = Math.round(Math.sin(elapsed * 0.9 + a.x * 0.05) * 1.2);
    const phase = elapsed * 1.9 + a.x * 0.03;
    ctx.globalAlpha = 0.12 + 0.88 * (0.5 + 0.5 * Math.sin(phase));
    drawPixGlyph(Z_BIG, bx, by + 5 + drift, "#f8fcff", "rgba(38,52,66,0.8)");
    ctx.globalAlpha = 0.12 + 0.88 * (0.5 + 0.5 * Math.sin(phase + 1.4));
    drawPixGlyph(Z_SMALL, bx + 6, by + 1 - Math.round(drift * 0.6), "#eef7fd", "rgba(38,52,66,0.8)");
    ctx.globalAlpha = 1;
  }

  // what an eating animal finds on the ground in front of its mouth
  function drawSnack(a, clip) {
    const m = a.meta;
    const idx = Math.floor((a.t * 1000) / clip.ms) % clip.count;
    const dir = a.dir;
    const localX = m.frameW + 1;
    const gx = Math.round(a.x + (dir > 0 ? localX - m.axisX : -(localX - m.axisX)));
    const gy = Math.round(a.y);
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect((gx + dx) * SCALE, (gy + dy) * SCALE, w * SCALE, h * SCALE);
    };
    if (a.id === "chicken" || a.id === "peacock") {
      // seeds and a little grass tuft; seeds vanish one by one
      px(-2, -1, 1, 2, "#4f7a40");
      px(-1, -2, 1, 3, "#6f9c55");
      px(1, -1, 1, 2, "#4f7a40");
      px(0, -2, 1, 3, "#8fbe6e");
      const seeds = [[-5, 0], [-8, 1], [5, 0]];
      seeds.forEach(([sx, sy], i) => {
        if (i < idx) return;
        px(sx, sy, 2, 1, "#f4d581");
        px(sx + 1, sy + 1, 1, 1, "#7a5a2f");
      });
    } else if (a.id === "pig") {
      // roots in the grass: a small patch of earth
      px(-3, -1, 6, 2, "#6b523a");
      px(-2, -2, 3, 1, "#8a6a4b");
      px(-1, -1, 1, 1, "#cbb895");
      px(4, -2, 1, 2, "#6f9c55");
      px(3, -3, 1, 2, "#8fbe6e");
    } else {
      // grass tuft with a dark rim so it stands out; gets nibbled shorter
      const ht = [4, 3, 4, 3][idx];
      px(-4, -ht + 1, 1, ht, "#33502e");
      px(-3, -ht + 1, 1, ht, "#5f8a4c");
      px(-2, -ht, 1, ht + 1, "#7fae5c");
      px(-1, -ht + 1, 1, ht, "#33502e");
      px(0, -ht - 1, 1, ht + 2, "#a5cc79");
      px(0, -ht - 1, 1, 1, "#c9e49b");
      px(1, -ht, 1, ht + 1, "#6f9c55");
      px(2, -ht + 1, 1, ht, "#33502e");
      px(3, -ht, 1, ht + 1, "#8fbe6e");
      px(4, -ht + 1, 1, ht, "#33502e");
      if (idx === 2 || idx === 3) {
        px(-8, -2, 1, 1, "#a5cc79");
        px(-9, -1, 1, 1, "#5f8a4c");
      }
    }
  }

  // little speech bubble "MÄH" over the bleating sheep
  function drawBleat(a) {
    const top = Math.round(a.y - a.meta.footY + clipTop(a, "special"));
    const bx = Math.round(a.x + (a.dir > 0 ? 3 : -18));
    const by = top - 16 + Math.round(Math.sin(elapsed * 6 + a.x) * 1.0);
    ctx.globalAlpha = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(elapsed * 3.4 + a.x * 0.05));
    const B = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect((bx + dx) * SCALE, (by + dy) * SCALE, w * SCALE, h * SCALE);
    };
    B(1, 0, 13, 10, "#4a3622");
    B(0, 1, 15, 8, "#4a3622");
    B(1, 1, 13, 8, "#fbf4e2");
    B(5, 10, 3, 1, "#4a3622");
    B(6, 11, 1, 1, "#4a3622");
    B(6, 10, 1, 1, "#fbf4e2");
    drawPixGlyph(GLYPH_M, bx + 2, by + 3, "#3b2a1c");
    drawPixGlyph(GLYPH_A, bx + 6, by + 3, "#3b2a1c");
    drawPixGlyph(GLYPH_H, bx + 10, by + 3, "#3b2a1c");
    ctx.fillStyle = "#3b2a1c";
    ctx.fillRect((bx + 6) * SCALE, (by + 1) * SCALE, SCALE, SCALE);
    ctx.fillRect((bx + 8) * SCALE, (by + 1) * SCALE, SCALE, SCALE);
    ctx.globalAlpha = 1;
  }

  /* ---------- Run-Symbole (Runde 28, seit Runde 31 nur noch für Run-Karten und Wunsch-Blase) ---------- */
  const RUN_SYMBOLS = [
    {
      id: "feed", label: "Futter",
      pal: { D: "#8a4519", O: "#e57a26", o: "#ffae52", G: "#3f7f3a", g: "#7fbf5c" },
      rows: [
        ".....g.G...",
        "....gGGGg..",
        ".....GGg...",
        "....DDOO...",
        "...DOoOO...",
        "...DOoOD...",
        "..DOoOD....",
        "..DOoD.....",
        ".DOoD......",
        ".DOD.......",
        "..D........",
      ],
    },
    {
      id: "sleep", label: "Schlafen",
      pal: { D: "#2f446e", L: "#b9cff0" },
      rows: [
        "...........",
        "..DDDDDDD..",
        "..DLLLLLD..",
        "......DDD..",
        ".....DDD...",
        "....DDD....",
        "...DDD.....",
        "..DDD......",
        "..DDDDDDD..",
        "..DDDDDDD..",
        "...........",
      ],
    },
    {
      id: "work", label: "Arbeit",
      pal: { H: "#4b5560", W: "#a9b3bd", B: "#a8733f", D: "#63421f" },
      rows: [
        "...........",
        "...HHHHH...",
        "..HWWWWWH..",
        "..HWWWWWH..",
        "..HHHHHHH..",
        ".....BD....",
        ".....BD....",
        "....BBD....",
        "....BD.....",
        "...BBD.....",
        "...........",
      ],
    },
    {
      id: "gift", label: "Geschenk",
      pal: { D: "#7d302d", R: "#d24f45", r: "#ef8375", Y: "#c8861c", y: "#f7d36b" },
      rows: [
        "...Yy.Yy...",
        "....YyY....",
        "..DDDDDDD..",
        ".DRRRYRRRD.",
        ".DRRRYRRRD.",
        ".DDDDYDDDD.",
        "..DRrYrRD..",
        "..DRrYrRD..",
        "..DRrYrRD..",
        "..DDDDDDD..",
        "...........",
      ],
    },
    {
      id: "heart", label: "Herz",
      pal: { D: "#7d2a35", R: "#e85c70", r: "#ffb3be" },
      rows: [
        "...........",
        "..DD...DD..",
        ".DRRD.DRRD.",
        ".DRrRDDRRD.",
        ".DRRRRRRRD.",
        ".DRRRRRRRD.",
        "..DRRRRRD..",
        "...DRRRD...",
        "....DRD....",
        ".....D.....",
        "...........",
      ],
    },
    {
      id: "play", label: "Spielen",
      pal: { D: "#38425c", W: "#fff7e8", B: "#4f93cc", R: "#e45d58" },
      rows: [
        "...........",
        "...DDDDD...",
        "..DWWBBRD..",
        ".DWWWBBRRD.",
        ".DWWBBRRRD.",
        ".DWBBRRRRD.",
        ".DBBRRRRRD.",
        ".DBBRRRRRD.",
        "..DBRRRRD..",
        "...DDDDD...",
        "...........",
      ],
    },
  ];

  function drawSplashes() {
    if (!splashes.length) return;
    for (const s of splashes) {
      const k = s.t / s.life;
      ctx.globalAlpha = k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1;
      ctx.fillStyle = s.col;
      const sz = k > 0.5 ? 1 : 2;
      ctx.fillRect(Math.round(s.x) * SCALE, Math.round(s.y) * SCALE, sz * SCALE, sz * SCALE);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Runde 9: Außenstellen, Ressourcen und Arbeit ---------- */
  const RES_FLOAT = { stein: "+1 STEIN", holz: "+1 HOLZ", erz: "+1 ERZ" };
  const CHIP_COLS = {
    stein: ["#d6dadd", "#b7bcc0", "#8e949a", "#6b7077"],
    erz: ["#a8f0ea", "#5fd0d8", "#8b8496", "#f6cf86", "#e8a04f", "#6f6878"],
    holz: ["#e0b87a", "#c99a5e", "#8a6544", "#f0d5a4"],
  };
  // tiny 3x5 pixel font for the floating "+1 ..." texts
  const FONT3 = {
    "+": ["000", "010", "111", "010", "000"],
    "1": ["010", "110", "010", "010", "111"],
    S: ["011", "100", "010", "001", "110"],
    T: ["111", "010", "010", "010", "010"],
    E: ["111", "100", "110", "100", "111"],
    I: ["111", "010", "010", "010", "111"],
    N: ["101", "111", "111", "101", "101"],
    H: ["101", "101", "111", "101", "101"],
    O: ["010", "101", "101", "101", "010"],
    L: ["100", "100", "100", "100", "111"],
    Z: ["111", "001", "010", "100", "111"],
    R: ["110", "101", "110", "101", "101"],
    A: ["010", "101", "111", "101", "101"],
    B: ["110", "101", "110", "101", "110"],
    C: ["011", "100", "100", "100", "011"],
    D: ["110", "101", "101", "101", "110"],
    F: ["111", "100", "110", "100", "100"],
    G: ["011", "100", "101", "101", "011"],
    J: ["001", "001", "001", "101", "010"],
    K: ["101", "101", "110", "101", "101"],
    M: ["101", "111", "111", "101", "101"],
    P: ["110", "101", "110", "100", "100"],
    Q: ["010", "101", "101", "111", "011"],
    U: ["101", "101", "101", "101", "111"],
    V: ["101", "101", "101", "101", "010"],
    W: ["101", "101", "111", "111", "101"],
    X: ["101", "101", "010", "101", "101"],
    Y: ["101", "101", "010", "010", "010"],
  };

  function stationById(id) {
    return workStations.find((s) => s.id === id) || null;
  }

  function animalById(id) {
    return animals.find((a) => a.id === id) || null;
  }

  // which station an animal currently works at (or null on the farm)
  function stationOfAnimal(id) {
    for (const st of workStations) {
      const list = assignments[st.id];
      const i = list ? list.indexOf(id) : -1;
      if (i >= 0) return { station: st, slot: i };
    }
    return null;
  }

  function gateHitTest(pt) {
    // Runde 32: Das untere Tor sitzt jetzt direkt am unteren Bildrand (Latten y 344/351).
    return pt.x >= 260 && pt.x <= 380 && pt.y >= 326 && pt.y <= 360;
  }

  /* ---------- Runde 21/31: Lager (Kisten), Tier-Produkte und separates Außenlager ---------- */
  const RAW_KEYS = ["stein", "holz", "erz"];
  const RAW_MAX = 999999;
  const RAW_DAILY_LIMIT = 300; // Runde 44: nur noch Kompatibilität – die Stationen haben jetzt einen regenerierenden Vorrat
  const RAW_YIELD_SEC = 20;
  // Runde 44: Vorrat je Rohstoffgebiet (300) mit Regeneration in 25-%-Schritten alle 3 Stunden
  const WORK_CAPACITY = 300;
  const WORK_REGEN_STEP_MS = 3 * 60 * 60 * 1000;
  const WORK_KEY_STAT = { quarry: "stamina", wood: "attack", ore: "speed" };
  const WORK_NAME_FALLBACK = { quarry: "Steinbruch", wood: "Holzfällerlager", ore: "Erzgrube" };
  let rawDayKey = "";
  let rawLimitNoteT = 0;
  const rawDaily = { stein: 0, holz: 0, erz: 0 };
  const rawYield = { quarry: 0, ore: 0, wood: 0 };
  const workCycles = {
    quarry: { used: 0, regenAt: 0 },
    wood: { used: 0, regenAt: 0 },
    ore: { used: 0, regenAt: 0 },
  };
  function cycleOf(st) {
    const id = st && typeof st === "object" ? st.id : st;
    if (!workCycles[id]) workCycles[id] = { used: 0, regenAt: 0 };
    return workCycles[id];
  }
  function syncWorkCycle(st, now) {
    const c = cycleOf(st);
    const t = now == null ? Date.now() : now;
    if (c.regenAt > 0) {
      const k = Math.floor((t - c.regenAt) / WORK_REGEN_STEP_MS);
      if (k > 0) {
        c.used = Math.max(0, c.used - 75 * k);
        c.regenAt = c.used > 0 ? c.regenAt + k * WORK_REGEN_STEP_MS : 0;
      }
      if (c.used <= 0) c.regenAt = 0;
    }
    c.used = Math.max(0, Math.min(WORK_CAPACITY, Math.round(Number(c.used) || 0)));
    return c;
  }
  function stationKeyStat(st) {
    if (!st) return "stamina";
    return st.keyStat || WORK_KEY_STAT[st.id] || "stamina";
  }
  function cycleStage(st) {
    const c = syncWorkCycle(st);
    return Math.min(4, Math.floor(c.used / 75));
  }
  function standingGroups(st) {
    return 4 - cycleStage(st);
  }
  function workShortStat(key) {
    return { attack: "Angriff", defense: "Verteid.", health: "Leben", speed: "Geschw.", stamina: "Ausdauer" }[key] || key;
  }
  function workStatLong(key) {
    return { attack: "Angriff", defense: "Verteidigung", health: "Leben", speed: "Geschwindigkeit", stamina: "Ausdauer" }[key] || key;
  }
  function rawDayStamp() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function ensureRawDay() {
    const k = rawDayStamp();
    if (k === rawDayKey) return;
    rawDayKey = k;
    for (const key of RAW_KEYS) rawDaily[key] = 0;
    for (const key of Object.keys(rawYield)) rawYield[key] = 0;
  }
  function storageCapacity() {
    // Runde 48: Lagerstufe 1..10 – anfangs wenig Platz (40), Ausbau im Haus-Menü bis 400.
    return P.storageCapacityFor(storageState.level);
  }
  // Runde 48: Lager-Upgrade – Kosten nur aus Rohstoffen (Holz/Stein/Erz), Bauzeit per Zeitstempel, Abkürzung mit Edelsteinen
  function storageUpgradeActive() {
    return storageState.endsAt > 0 && storageState.upgradeTo > storageState.level;
  }
  function storageRemainingMs() {
    return storageUpgradeActive() ? Math.max(0, storageState.endsAt - Date.now()) : 0;
  }
  function fmtStorageTime(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    if (h > 0) return h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    return m + ":" + String(s).padStart(2, "0");
  }
  function finishStorageUpgrade(silent) {
    if (!storageUpgradeActive()) return false;
    const to = Math.min(P.STORAGE_LEVELS, Math.max(storageState.level + 1, storageState.upgradeTo || storageState.level + 1));
    storageState.level = to;
    storageState.upgradeTo = 0;
    storageState.endsAt = 0;
    updateHud();
    saveProgress();
    if (storageOpen) renderStorageModal();
    if (houseOpen) renderHouseMenu();
    if (!silent) hatchToastNow("Lagerstufe " + to + " erreicht: " + storageCapacity() + " Plätze!");
    return true;
  }
  function syncStorageUpgrade() {
    if (!storageUpgradeActive()) return false;
    if (Date.now() < storageState.endsAt) return false;
    finishStorageUpgrade(false);
    storageMsg = "Lagerstufe " + storageState.level + " erreicht: " + storageCapacity() + " Plätze.";
    storageMsgShort = false;
    if (houseOpen) renderHouseMenu();
    return true;
  }
  function buyStorageUpgrade() {
    const lvl = storageState.level;
    if (lvl >= P.STORAGE_LEVELS) {
      storageMsg = "Maximalstufe erreicht – das Lager ist voll ausgebaut (" + storageCapacity() + " Plätze).";
      storageMsgShort = true;
      if (houseOpen) renderHouseMenu();
      return { ok: false, reason: "max" };
    }
    if (storageUpgradeActive()) {
      storageMsg = "Der Ausbau läuft schon – du kannst ihn mit Edelsteinen abkürzen.";
      storageMsgShort = true;
      if (houseOpen) renderHouseMenu();
      return { ok: false, reason: "busy" };
    }
    const cost = P.storageUpgradeCost(lvl);
    if (!cost || !canAffordCost(cost)) {
      storageMsg = "Nicht genug Material – es fehlt: " + rawCostMissing(cost) + ". Die Rohstoffe kommen aus Steinbruch, Holzfällerlager und Erzgrube.";
      storageMsgShort = true;
      if (houseOpen) renderHouseMenu();
      return { ok: false, reason: "material" };
    }
    payCost(cost);
    const mins = P.storageUpgradeMinutes(lvl);
    storageState.upgradeTo = lvl + 1;
    storageState.endsAt = Date.now() + Math.max(0, mins) * 60000;
    storageMsg = "Ausbau auf Lagerstufe " + (lvl + 1) + " läuft (" + mins + " Min.). Mit Edelsteinen lässt er sich abkürzen.";
    storageMsgShort = false;
    saveProgress();
    updateHud();
    if (houseOpen) renderHouseMenu();
    return { ok: true, level: lvl + 1, minutes: mins };
  }
  function skipStorageUpgrade() {
    if (!storageUpgradeActive()) return { ok: false, reason: "idle" };
    const gems = P.storageSkipGems(Math.max(1, storageState.endsAt - Date.now()));
    if (gemsWallet < gems) {
      storageMsg = "Nicht genug Edelsteine – es fehlen " + (gems - gemsWallet) + " ◆.";
      storageMsgShort = true;
      if (houseOpen) renderHouseMenu();
      return { ok: false, reason: "gems", gems };
    }
    gemsWallet -= gems;
    gemsSpent += gems;
    const to = Math.min(P.STORAGE_LEVELS, storageState.upgradeTo || storageState.level + 1);
    storageState.level = to;
    storageState.upgradeTo = 0;
    storageState.endsAt = 0;
    storageMsg = "Ausbau mit " + gems + " ◆ abgekürzt: Lagerstufe " + to + " erreicht (" + storageCapacity() + " Plätze).";
    storageMsgShort = false;
    saveProgress();
    updateHud();
    updatePurse(true);
    hatchToastNow("Lagerstufe " + to + " erreicht: " + storageCapacity() + " Plätze!");
    if (storageOpen) renderStorageModal();
    if (houseOpen) renderHouseMenu();
    return { ok: true, gems, level: to };
  }
  // Runde 31: Ins Lager zählen nur Tier-Produkte; Stein, Holz und Erz liegen separat.
  function storageTotal() {
    let n = 0;
    for (const pr of prodDefs) n += resources[pr.id] || 0;
    return n;
  }
  function storageFree() {
    return Math.max(0, storageCapacity() - storageTotal());
  }

  // Runde 44: Tempofaktor aus dem passenden Wert (1 → 0,6×, 5 → 1,0×, 10 → 1,5×); Grundrate 1 Rohstoff pro 20 s.
  function workStatMult(st, id) {
    const key = stationKeyStat(st);
    const s = statsOf(id) || {};
    const v = Math.max(1, Math.min(10, Number(s[key]) || 1));
    return 0.5 + 0.1 * v;
  }
  // Runde 44: Empfehlungsstern – der passende Wert ist der höchste Arbeitswert des Tieres (Gleichstand zählt).
  function isRecommended(st, id) {
    const key = stationKeyStat(st);
    const s = statsOf(id) || {};
    const val = Number(s[key]) || 0;
    const best = Math.max(Number(s.attack) || 0, Number(s.defense) || 0, Number(s.speed) || 0, Number(s.stamina) || 0);
    return val > 0 && val >= best;
  }
  function workRateFor(st, id) {
    if (!st || !id) return 0;
    if ((resources[st.res] || 0) >= RAW_MAX) return 0;
    const c = syncWorkCycle(st);
    if (c.used >= WORK_CAPACITY) return 0;
    return (60 / RAW_YIELD_SEC) * workStatMult(st, id);
  }
  function fmtRate(n) {
    const v = Math.max(0, Number(n) || 0);
    return (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");
  }
  // Runde 44: Wie viel ein Rohstoffgebiet gerade pro Minute sammelt (Summe der Tiere, 0 bei leerem Vorrat).
  function rawRatePerMinute(st) {
    const list = assignments[st.id] || [];
    if (!list.length) return 0;
    if ((resources[st.res] || 0) >= RAW_MAX) return 0;
    const c = syncWorkCycle(st);
    if (c.used >= WORK_CAPACITY) return 0;
    let sum = 0;
    for (const id of list) sum += workStatMult(st, id);
    return (60 / RAW_YIELD_SEC) * sum;
  }
  function workCycleInfo(stId) {
    const st = stationById(stId);
    if (!st) return null;
    const now = Date.now();
    const c = syncWorkCycle(st, now);
    const used = c.used;
    const left = Math.max(0, WORK_CAPACITY - used);
    const exhausted = used >= WORK_CAPACITY;
    const stage = Math.min(4, Math.floor(used / 75));
    const since = c.regenAt > 0 ? Math.max(0, now - c.regenAt) : 0;
    const stepsLeft = Math.ceil(used / 75);
    const regenLeftMs = c.regenAt > 0 ? Math.max(0, WORK_REGEN_STEP_MS - (since % WORK_REGEN_STEP_MS)) : 0;
    const regenFullMs = c.regenAt > 0 && used > 0 ? Math.max(0, stepsLeft * WORK_REGEN_STEP_MS - since) : 0;
    const list = (assignments[st.id] || []).slice();
    const keyStat = stationKeyStat(st);
    const workers = list.map((id) => {
      const s = statsOf(id) || {};
      return {
        id, name: nameOf(id),
        stat: Math.max(1, Math.min(10, Number(s[keyStat]) || 1)),
        mult: Math.round(workStatMult(st, id) * 100) / 100,
        rate: Math.round(workRateFor(st, id) * 100) / 100,
        recommended: isRecommended(st, id),
      };
    });
    const slotIds = [0, 1].map((i) => list[i] || null);
    const total = rawRatePerMinute(st);
    return {
      id: st.id, name: st.name || WORK_NAME_FALLBACK[st.id] || st.id, res: st.res, resName: st.resName,
      keyStat, rate: Math.round(total * 100) / 100, totalRate: Math.round(total * 100) / 100,
      capacity: WORK_CAPACITY, used, left, stage, standing: 4 - stage, exhausted,
      regenStepMs: WORK_REGEN_STEP_MS, regenLeftMs, regenFullMs, workers,
      slots: slotIds.map((id) => ({ id, rate: id ? Math.round(workRateFor(st, id) * 100) / 100 : 0, recommended: id ? isRecommended(st, id) : false })),
    };
  }
  function setWorkCycleState(stId, used, regenAgoMs) {
    const st = stationById(stId);
    if (!st) return null;
    const c = cycleOf(st);
    c.used = Math.max(0, Math.min(WORK_CAPACITY, Math.floor(Number(used) || 0)));
    const ago = Number(regenAgoMs);
    c.regenAt = Number.isFinite(ago) && ago >= 0 ? Date.now() - ago : 0;
    if (c.used >= WORK_CAPACITY && !c.regenAt) c.regenAt = Date.now();
    syncWorkCycle(st);
    updateSiteTags();
    if (workOpen) renderWorkModal();
    return workCycleInfo(stId);
  }
  // Runde 33: Oben links stehen Stein, Holz und Erz, daneben die Kiste (Lager) und darunter die Edelsteine.
  function updateHud() {
    ensureRawDay();
    const rawNames = { stein: "Stein", holz: "Holz", erz: "Erz" };
    for (const st of workStations) {
      const key = st.res;
      const itemEl = hudRawEls[key], valueEl = resRawEls[key];
      if (!itemEl || !valueEl) continue;
      const count = resources[key] || 0;
      valueEl.textContent = P.fmt(count);
      const workers = (assignments[st.id] || []).length;
      const rate = rawRatePerMinute(st);
      const cyc = syncWorkCycle(st);
      const exhausted = cyc.used >= WORK_CAPACITY;
      let note;
      if (count >= RAW_MAX) note = "Maximum erreicht";
      else if (exhausted) note = "Vorrat erschöpft – regeneriert";
      else if (!workers) note = "kein Tier eingeteilt";
      else note = workers + " von " + ((manifest && manifest.work && manifest.work.maxPerStation) || 2) + " Tieren eingeteilt";
      const rateTxt = "aktuell +" + fmtRate(rate) + " pro Minute";
      const stockTxt = "Vorrat " + Math.max(0, WORK_CAPACITY - cyc.used) + "/" + WORK_CAPACITY;
      itemEl.title = rawNames[key] + ": " + P.fmt(count) + " · " + rateTxt + " (" + note + ") · " + stockTxt;
      itemEl.setAttribute("aria-label", rawNames[key] + ": " + P.fmt(count) + " · " + rateTxt + " (" + note + ") · " + stockTxt);
    }
    const cap = storageCapacity();
    const used = storageTotal();
    const free = Math.max(0, cap - used);
    const full = free <= 0;
    // Runde 33: Die Kiste zeigt belegte Plätze („0 von 1440“) und bei vollem Lager zusätzlich „Lager voll“.
    if (resLagerEl) resLagerEl.textContent = P.fmt(used) + "/" + P.fmt(cap) + (full ? " voll" : "");
    if (hudStorageEl) {
      hudStorageEl.classList.toggle("is-full", full);
      hudStorageEl.title = "Lager (Tier-Produkte): " + P.fmt(used) + " von " + P.fmt(cap) + " belegt – " + (full ? "Lager voll" : P.fmt(free) + " frei");
      hudStorageEl.setAttribute("aria-label", "Kiste (Lager für Tier-Produkte): " + P.fmt(used) + " von " + P.fmt(cap) + (full ? ", Lager voll" : ", " + P.fmt(free) + " frei"));
    }
    updateProgressHud();
  }

  function updateSiteTags() {
    ensureRawDay();
    for (const st of workStations) {
      const n = siteSubEls[st.id];
      if (!n) continue;
      const cyc = syncWorkCycle(st);
      const left = Math.max(0, WORK_CAPACITY - cyc.used);
      const exhausted = cyc.used >= WORK_CAPACITY;
      n.textContent = st.resName + " · " + ((assignments[st.id] || []).length) + "/2 Tiere · Vorrat " + left + "/" + WORK_CAPACITY + (exhausted ? " · regeneriert" : "");
    }
    updateHud(); // Runde 33: HUD-Zahlen und Tooltips (Ertrag pro Minute) mit auffrischen
  }

  function productOf(animalId) {
    return prodByAnimal[animalId] || null;
  }

  function addResource(key, x, y) {
    if (RAW_KEYS.includes(key)) return addRaw(key, x, y);
    // Runde 21/31: Tier-Produkte landen im Lager. Ist es voll, geht nichts mehr rein.
    if (storageFree() <= 0) {
      if (fullWarnT <= 0) {
        fullWarnT = 2.4;
        floaters.push({ text: "VOLL", x, y, t: 0, life: 1.1 });
      }
      return false;
    }
    resources[key] = (resources[key] || 0) + 1;
    updateHud();
    floaters.push({ text: RES_FLOAT[key] || "+1", x, y, t: 0, life: 1.2 });
    if (storageOpen) renderStorageModal();
    saveProgress(); // Runde 48: Tier-Produkte werden jetzt wirklich gespeichert
    return true;
  }

  // Runde 31/44: Stein, Holz und Erz liegen separat in den Rohstoffgebieten (bis 999.999).
  // Der Vorrat (300) wird in updateWork hochgezählt; addRaw prüft nur noch das Maximum.
  function addRaw(key, x, y) {
    if (!RAW_KEYS.includes(key)) return false;
    ensureRawDay();
    if ((resources[key] || 0) >= RAW_MAX) {
      if (rawLimitNoteT <= 0) {
        rawLimitNoteT = 2.4;
        floaters.push({ text: "MAX", x, y, t: 0, life: 1.1 });
      }
      updateHud(); // Runde 33: Tooltip zeigt +0 pro Minute und „Maximum erreicht“
      return false;
    }
    resources[key] = (resources[key] || 0) + 1;
    rawDaily[key] = (rawDaily[key] || 0) + 1;
    // Runde 55: Fuchs-Aura – 10 % Chance auf +1 Rohstoff beim Arbeiten
    const workAura = ownedAura();
    if (workAura.workExtraChance > 0 && (resources[key] || 0) < RAW_MAX && Math.random() < workAura.workExtraChance) {
      resources[key] = (resources[key] || 0) + 1;
      rawDaily[key] = (rawDaily[key] || 0) + 1;
      floaters.push({ text: "+1 Fuchs", x, y: (y || 0) - 12, t: 0, life: 1.3, col: "#ffd27a" });
    }
    updateSiteTags(); // Runde 33: aktualisiert auch die HUD-Tooltips
    floaters.push({ text: RES_FLOAT[key] || "+1", x, y, t: 0, life: 1.2 });
    if (storageOpen) renderStorageModal();
    saveProgress(); // Runde 48: Rohstoffe werden jetzt wirklich gespeichert
    return true;
  }

  // Jedes Tier sammelt beim Arbeiten seinen eigenen Rohstoff (im Test 1 pro Sekunde).
  function isProducingAnimal(a) {
    if (!a) return false;
    if (stationOfAnimal(a.id)) return true;
    if (inPen(a.id)) return false;
    return jobOf(a.id) === "work";
  }

  function updateProduction(dt) {
    if (!ready || !manifest) return;
    fullWarnT = Math.max(0, fullWarnT - dt);
    rawLimitNoteT = Math.max(0, rawLimitNoteT - dt);
    const rate = (storageDef && storageDef.rate) || 1 / 60;
    for (const a of animals) {
      const prod = productOf(a.id);
      if (!prod) continue;
      if (!isProducingAnimal(a)) { prodAcc[a.id] = 0; continue; }
      prodAcc[a.id] = (prodAcc[a.id] || 0) + dt * rate;
      while (prodAcc[a.id] >= 1) {
        prodAcc[a.id] -= 1;
        const st = stationOfAnimal(a.id);
        let fx = a.x, fy = a.y - 32;
        if (st) {
          const slot = (st.station.slots && st.station.slots[st.slot]) || { x: a.x, y: a.y };
          fx = slot.x + (st.slot === 0 ? 4 : 14);
          fy = slot.y - (st.slot === 0 ? 44 : 50);
        }
        if (!addResource(prod.id, fx, fy)) break;
      }
    }
  }

  function spawnChips(key, x, y, n) {
    const cols = CHIP_COLS[key] || CHIP_COLS.stein;
    const count = n || 6;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.16 + Math.random() * 0.68);
      const sp = 24 + Math.random() * 34;
      chips.push({
        x: x + (Math.random() - 0.5) * 9,
        y: y + (Math.random() - 0.5) * 5,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        t: 0,
        life: 0.45 + Math.random() * 0.4,
        col: cols[(Math.random() * cols.length) | 0],
        size: Math.random() < 0.32 ? 2 : 1,
      });
    }
  }

  function resetStationTimers(stId) {
    const st = stationById(stId);
    if (!st) return;
    if (st.kind === "wood") {
      workTimers.wood.t = 0;
      workTimers.wood.hit = false;
    } else {
      workTimers[stId] = (assignments[stId] || []).map((_, i) => ({ t: i * 0.48, hit: false }));
    }
  }

  function assignAnimal(stId, animalId) {
    const st = stationById(stId);
    const a = animalById(animalId);
    if (!st || !a) return false;
    const list = assignments[stId];
    const max = (manifest && manifest.work && manifest.work.maxPerStation) || 2;
    if (!list || list.length >= max) return false;
    if (stationOfAnimal(animalId)) return false;
    if (inPen(animalId)) return false;
    list.push(animalId);
    // the animal leaves the farm and its current action stops
    dragGesture = null;
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    penHovered = false;
    canvas.style.cursor = "default";
    a.splashT = 0;
    startIdle(a);
    resetStationTimers(stId);
    updateSiteTags();
    if (workOpen) renderWorkModal();
    redrawNow();
    return true;
  }

  function unassignAnimal(stId, animalId) {
    const list = assignments[stId];
    if (!list) return false;
    const i = list.indexOf(animalId);
    if (i < 0) return false;
    list.splice(i, 1);
    const a = animalById(animalId);
    if (a) {
      a.mode = "idle";
      a.act = null;
      a.goal = null;
      a.puddle = -1;
      a.t = 0;
      a.idleFor = 1.4 + Math.random() * 2;
      clampRoam(a);
    }
    resetStationTimers(stId);
    updateSiteTags();
    if (workOpen) renderWorkModal();
    redrawNow();
    return true;
  }

  function updateWork(dt) {
    if (!manifest || !workStations.length) return;
    const now = Date.now();
    for (const st of workStations) {
      const list = assignments[st.id] || [];
      const cyc = syncWorkCycle(st, now);
      if (!list.length) {
        if (st.kind === "wood") workTimers.wood.t = 0;
        rawYield[st.id] = 0;
        continue;
      }
      // Runde 44: 1 Rohstoff pro 20 Arbeitssekunden × Tempofaktor (Ausdauer/Angriff/Geschwindigkeit),
      // gedeckelt durch den regenerierenden Vorrat (300) statt eines Tageslimits.
      let mult = 0;
      for (const id of list) mult += workStatMult(st, id);
      if (cyc.used < WORK_CAPACITY && (resources[st.res] || 0) < RAW_MAX) {
        rawYield[st.id] = (rawYield[st.id] || 0) + dt * mult;
      } else {
        rawYield[st.id] = 0;
      }
      let yieldGuard = 0;
      while (cyc.used < WORK_CAPACITY && rawYield[st.id] >= RAW_YIELD_SEC && yieldGuard++ < 100000) {
        let fx, fy;
        if (st.kind === "wood") {
          const im = st.blockImpact || { x: 322, y: 254 };
          fx = im.x + 2; fy = im.y - 40;
        } else {
          const slot = st.slots[0] || { x: 130, y: 240 };
          fx = slot.x + 10; fy = slot.y - 52;
        }
        if (!addRaw(st.res, fx, fy)) { rawYield[st.id] = 0; break; }
        rawYield[st.id] -= RAW_YIELD_SEC;
        cyc.used = Math.min(WORK_CAPACITY, cyc.used + 1);
        if (cyc.used >= WORK_CAPACITY) { cyc.regenAt = now; rawYield[st.id] = 0; break; }
      }
      if (st.kind === "wood") {
        const wt = workTimers.wood;
        const placeDur = (6 * WORK_MS.place) / 1000;
        const chopDur = (6 * WORK_MS.chop) / 1000;
        const total = placeDur + chopDur + WOOD_REST;
        const tImpact = placeDur + (4 * WORK_MS.chop) / 1000;
        const prev = wt.t;
        wt.t += dt;
        if (prev < tImpact && wt.t >= tImpact) {
          const im = st.blockImpact || { x: 322, y: 254 };
          spawnChips(st.res, im.x, im.y, 7);
          // a couple of split log pieces jump off the block
          for (const off of [-10, 9]) {
            chips.push({ x: im.x + off, y: im.y - 2, vx: off * 1.8, vy: -46 - Math.random() * 12, t: 0, life: 0.6, col: "#e0b87a", size: 2 });
          }
        }
        if (wt.t >= total) wt.t -= total;
      } else {
        const timers = workTimers[st.id] || (workTimers[st.id] = []);
        const cyc = (6 * WORK_MS.mine) / 1000;
        const tImpact = (4 * WORK_MS.mine) / 1000;
        for (let i = 0; i < list.length; i++) {
          const w = timers[i] || (timers[i] = { t: i * 0.48, hit: false });
          w.t += dt;
          if (w.t >= cyc) {
            w.t -= cyc;
            w.hit = false;
          }
          if (!w.hit && w.t >= tImpact) {
            w.hit = true;
            const slot = st.slots[i];
            const im = slot.impact || { x: slot.x + slot.dir * 22, y: slot.y - 6 };
            spawnChips(st.res, im.x, im.y, 6);
          }
          if (w.t < tImpact * 0.5) w.hit = false;
        }
      }
    }
    for (let i = chips.length - 1; i >= 0; i--) {
      const c = chips[i];
      c.t += dt;
      c.vy += 150 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.t >= c.life) chips.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.t += dt;
      if (f.t >= f.life) floaters.splice(i, 1);
    }
  }

  function workerView(st, slot, a) {
    const m = a.meta;
    const idleIdx = (f) => Math.floor((f * 1000) / m.idle.ms) % m.idle.count;
    if (st.kind === "wood") {
      const t = workTimers.wood.t;
      const placeDur = (6 * WORK_MS.place) / 1000;
      const chopDur = (6 * WORK_MS.chop) / 1000;
      const two = (assignments.wood || []).length > 1;
      if (slot === 0) {
        if (t < placeDur) {
          const clip = m.place || m.idle;
          return { name: m.place ? "place" : "idle", clip, idx: Math.min(clip.count - 1, Math.floor((t * 1000) / WORK_MS.place)) };
        }
        if (!two && m.chop && t < placeDur + chopDur) {
          return { name: "chop", clip: m.chop, idx: Math.min(m.chop.count - 1, Math.floor(((t - placeDur) * 1000) / WORK_MS.chop)) };
        }
        return { name: "idle", clip: m.idle, idx: idleIdx(elapsed + slot * 0.37) };
      }
      if (m.chop && t >= placeDur && t < placeDur + chopDur) {
        return { name: "chop", clip: m.chop, idx: Math.min(m.chop.count - 1, Math.floor(((t - placeDur) * 1000) / WORK_MS.chop)) };
      }
      return { name: "idle", clip: m.idle, idx: idleIdx(elapsed + slot * 0.37) };
    }
    const clip = m.mine || m.idle;
    const timer = (workTimers[st.id] && workTimers[st.id][slot]) || { t: 0 };
    const ms = m.mine ? WORK_MS.mine : clip.ms;
    return { name: m.mine ? "mine" : "idle", clip, idx: Math.floor((timer.t * 1000) / ms) % clip.count };
  }

  function woodLogOnBlock() {
    if (!(assignments.wood || []).length) return false;
    const t = workTimers.wood.t;
    const placeDur = (6 * WORK_MS.place) / 1000;
    const tImpact = placeDur + (4 * WORK_MS.chop) / 1000;
    // Runde 37: Das Mundholz verschwindet in Frame 5 des place-Clips (nach 5/6 der Dauer);
    // erst dann liegt der Stamm auf dem Hackklotz – kein doppeltes Holz.
    return t >= placeDur * (5 / 6) && t < tImpact;
  }

  function drawFloatText(text, cx, y, alpha, col) {
    const glyphs = [];
    let w = 0;
    for (const ch of text) {
      if (ch === " ") {
        glyphs.push(null);
        w += 3;
        continue;
      }
      const g = FONT3[ch];
      if (!g) continue;
      glyphs.push(g);
      w += 4;
    }
    w -= 1;
    const x0 = Math.round(cx - w / 2);
    const yy = Math.round(y);
    ctx.save();
    ctx.globalAlpha = alpha;
    // small dark plaque so the text stays readable over snow and stone
    ctx.fillStyle = "rgba(28, 20, 14, 0.78)";
    ctx.fillRect((x0 - 3) * SCALE, (yy - 2) * SCALE, (w + 6) * SCALE, 9 * SCALE);
    ctx.fillStyle = "#2a1e15";
    let ox = x0;
    for (const g of glyphs) {
      if (!g) {
        ox += 3;
        continue;
      }
      for (let ry = 0; ry < 5; ry++) for (let rx = 0; rx < 3; rx++) if (g[ry][rx] === "1") ctx.fillRect((ox + rx + 1) * SCALE, (yy + ry + 1) * SCALE, SCALE, SCALE);
      ox += 4;
    }
    ctx.fillStyle = col || "#fff3cf";
    ox = x0;
    for (const g of glyphs) {
      if (!g) {
        ox += 3;
        continue;
      }
      for (let ry = 0; ry < 5; ry++) for (let rx = 0; rx < 3; rx++) if (g[ry][rx] === "1") ctx.fillRect((ox + rx) * SCALE, (yy + ry) * SCALE, SCALE, SCALE);
      ox += 4;
    }
    ctx.restore();
  }

  function drawChips() {
    if (!chips.length) return;
    for (const c of chips) {
      const k = c.t / c.life;
      ctx.globalAlpha = k > 0.72 ? Math.max(0, 1 - (k - 0.72) / 0.28) : 1;
      const s = c.size;
      ctx.fillStyle = c.col;
      ctx.fillRect(Math.round(c.x) * SCALE, Math.round(c.y) * SCALE, s * SCALE, s * SCALE);
      if (s > 1) {
        ctx.fillStyle = "rgba(30, 22, 16, 0.55)";
        ctx.fillRect(Math.round(c.x) * SCALE, (Math.round(c.y) + s - 1) * SCALE, s * SCALE, SCALE);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    for (const f of floaters) {
      const k = f.t / f.life;
      const alpha = k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1;
      const y = f.y - Math.round(Math.min(1, k * 1.15) * 16);
      drawFloatText(f.text, f.x, y, alpha, f.col);
    }
  }

  /* ============================================================
     Runde 11: Stadt Moosstadt, Truck-Fahrt, Beutel & Vögel
     ============================================================ */

  function updateProgressHud() {
    if (!P) return;
    const pr = P.xpProgress(xp);
    if (resGoldEl) resGoldEl.textContent = P.fmt(gold);
    if (resLevelEl) resLevelEl.textContent = String(pr.level);
    if (hudGoldEl) {
      const gt = "Goldkonto (Stadtbank): " + P.fmt(gold) + " · aus Runs eingezahlt: " + P.fmt(goldFromRuns) + " · Stufe " + pr.level + " · " + pr.into + "/" + pr.need + " XP bis Stufe " + (pr.level + 1) + (dungeonKeys ? " · Dungeonschlüssel: " + dungeonKeys : "");
      hudGoldEl.title = gt;
      hudGoldEl.setAttribute("aria-label", "Goldkonto: " + P.fmt(gold));
    }
    if (hudLevelEl) {
      const lt = "Spielerstufe " + pr.level + " – " + pr.into + " von " + pr.need + " XP bis Stufe " + (pr.level + 1);
      hudLevelEl.title = lt;
      hudLevelEl.setAttribute("aria-label", lt);
    }
  }

  function progressSnapshot() {
    const now = Date.now();
    const cycleSnap = {};
    for (const id of Object.keys(workCycles)) {
      const c = syncWorkCycle(id, now);
      cycleSnap[id] = { used: c.used, regenAt: c.regenAt };
    }
    const resSnap = {};
    for (const k of RAW_KEYS) resSnap[k] = resources[k] || 0;
    for (const pr of prodDefs) resSnap[pr.id] = resources[pr.id] || 0;
    return {
      v: 3, gold, goldFromRuns, bankLog: bankLog.map((e) => Object.assign({}, e)), gems: gemsWallet, gemsSpent, xp, keys: dungeonKeys, keyPity, hareKeysFound,
      arenaWins: Object.assign({}, arenaWins), dungeonWins: Object.assign({}, dungeonWins),
      orders: orders.slice(), orderNext, ordersDone, ownedAnimals: [...ownedAnimals], penIds: penIds.slice(),
      owned: { skins: owned.skins.slice(), gear: owned.gear.slice(), decos: owned.decos.slice(), eggs: owned.eggs.slice() },
      incubatorOwned: !!incubator.owned,
      incubatorHatched: incubator.hatched.slice(),
      incubatorProgressSec: Math.max(0, Number(incubatorProgressSec) || 0),
      resources: resSnap,
      research: { loot: researchState.loot || 0, gold: researchState.gold || 0, gems: researchState.gems || 0 },
      storage: { level: storageState.level, upgradeTo: storageState.upgradeTo, endsAt: storageState.endsAt },
      // Runde 43: Hausstufe, Bauzustand und Zuneigung mitspeichern
      house: { skin: houseState.skin, unlocked: [1, 2, 3].filter((id) => houseState.unlocked[id]) },
      built: { trog: !!buildState.trog, laterne: !!buildState.laterne },
      affection: { points: { ...affection.points }, lastGain: { ...affection.lastGain } },
      // Runde 44: Vorrat und Regenerationsanker der Rohstoffgebiete
      workCycles: cycleSnap,
      // Runde 46: Lieblingstier (Haupttier), das an der Wildfahrtlichtung am Feuer wartet
      favorite: favoriteAnimal || null,
      // Runde 48: Tier-XP (Level 1..10 je Tier); der Hof-Umbau ergänzt hier Forschung, Lager und Brutkasten.
      animalXp: Object.assign({}, animalXpState),
      // Runde 55: echte Tier-Entdeckungen, Fischfänge und Bürgermeister-Gespräche (Playtest bleibt draußen)
      discoveries: Object.assign({}, animalDiscoveries),
      fishCatches,
      speakerTalks,
    };
  }
  function saveProgress() {
    if (!progressLoaded) return;
    try { localStorage.setItem(PROGRESS_STORE_KEY, JSON.stringify(progressSnapshot())); } catch (err) { /* Speichern ist optional */ }
  }
  // Runde 48: Nur noch Debug-Hook (fillTestGoods) – beim Laden wird nichts mehr aufgefüllt.
  function applyTestGoods() {
    for (const k of RAW_KEYS) resources[k] = P.TEST_STOCK;
    for (const pr of prodDefs) resources[pr.id] = P.TEST_STOCK;
    rawDaily.stein = 0; rawDaily.holz = 0; rawDaily.erz = 0;
  }
  // Runde 48: Wirtschaft auf Startwerte zurücksetzen (für neues Spiel und alte Teststand-Spielstände)
  function resetRound48Economy() {
    for (const k of RAW_KEYS) resources[k] = 0;
    for (const pr of prodDefs) resources[pr.id] = 0;
    storageState.level = P.START_DEFAULTS.storageLevel || 1;
    storageState.upgradeTo = 0;
    storageState.endsAt = 0;
    researchState = P.emptyResearch();
    animalXpState = {};
    incubator.hatched = [];
    incubatorProgressSec = 0;
    storageMsg = "";
    storageMsgShort = false;
  }
  function loadProgress() {
    loadPlaytestAnimals();
    let data = null;
    try {
      const raw = localStorage.getItem(PROGRESS_STORE_KEY);
      if (raw) data = JSON.parse(raw);
    } catch (err) { data = null; }
    const num = (v, d) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : d);
    const ids = new Set(manifest.animals.map((m) => m.id));
    const strList = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === "string") : []);
    // Runde 48: Ressourcen immer sauber starten; alter Teststand (Gold und Edelsteine je 999.000) wird erkannt.
    for (const k of RAW_KEYS) resources[k] = 0;
    for (const pr of prodDefs) resources[pr.id] = 0;
    const isLegacyTest = !!(data && typeof data === "object" && Number(data.gold) >= 999000 && Number(data.gems) >= 999000);
    if (data && typeof data === "object") {
      gold = num(data.gold, 0);
      goldFromRuns = num(data.goldFromRuns, 0);
      bankLog = Array.isArray(data.bankLog)
        ? data.bankLog.filter((e) => e && typeof e === "object").slice(0, 5).map((e) => ({
          amount: num(e.amount, 0), balance: num(e.balance, 0), at: Math.max(0, Number(e.at) || 0),
        }))
        : [];
      gemsWallet = num(data.gems, 0);
      gemsSpent = num(data.gemsSpent, 0);
      xp = num(data.xp, 0);
      dungeonKeys = num(data.keys, 0);
      keyPity = Math.min(P.HARE_KEY_PITY - 1, num(data.keyPity, 0));
      hareKeysFound = num(data.hareKeysFound, 0);
      arenaWins = data.arenaWins && typeof data.arenaWins === "object" ? Object.assign({}, data.arenaWins) : {};
      dungeonWins = data.dungeonWins && typeof data.dungeonWins === "object" ? Object.assign({}, data.dungeonWins) : {};
      orders = Array.isArray(data.orders) && data.orders.length === 3 ? data.orders.map((n) => Math.max(0, Math.floor(Number(n) || 0))) : [0, 1, 2];
      orderNext = Math.max(3, num(data.orderNext, 3), ...orders.map((n) => n + 1));
      ordersDone = num(data.ordersDone, 0);
      ownedAnimals.clear();
      for (const id of strList(data.ownedAnimals)) if (ids.has(id)) ownedAnimals.add(id);
      // Runde 55: echte Funde laden (alte Spielstände: noch keine Funde)
      animalDiscoveries = {};
      if (data.discoveries && typeof data.discoveries === "object") {
        for (const did of Object.keys(data.discoveries)) {
          const dm = metaOf(did);
          if (!dm || !dm.discovery || !ownedAnimals.has(did)) continue;
          const rec = data.discoveries[did] && typeof data.discoveries[did] === "object" ? data.discoveries[did] : {};
          animalDiscoveries[did] = { at: Math.max(0, Number(rec.at) || 0), via: String(rec.via || dm.discovery.area || "") };
        }
      }
      fishCatches = Math.max(0, Math.floor(Number(data.fishCatches) || 0));
      speakerTalks = Math.max(0, Math.floor(Number(data.speakerTalks) || 0));
      const o = data.owned && typeof data.owned === "object" ? data.owned : {};
      const setOwned = (key, valid) => { owned[key].length = 0; for (const id of strList(o[key])) if (!valid || valid(id)) owned[key].push(id); };
      const gearIds = new Set(cityCatalogue().gear.map((g) => g.id));
      const skinIds = new Set(cityCatalogue().skins.map((s) => s.id));
      const decoIds = new Set(cityCatalogue().decos.map((d) => d.id));
      const eggIds = new Set(cityCatalogue().eggs.map((e) => e.id));
      setOwned("skins", (id) => skinIds.has(id));
      setOwned("gear", (id) => gearIds.has(id) || DUNGEON_ONLY_GEAR_SET.has(id));
      setOwned("decos", (id) => decoIds.has(id));
      setOwned("eggs", (id) => eggIds.has(id));
      incubator.owned = !!data.incubatorOwned;
      // Runde 43: Hausstufe, Bauzustand und Zuneigung laden (alte Spielstände: Stufe 2, nichts gebaut)
      const hs = data.house && typeof data.house === "object" ? data.house : null;
      houseState.unlocked = { 1: true, 2: true, 3: false };
      if (hs && Array.isArray(hs.unlocked)) for (const n of hs.unlocked) if (n === 1 || n === 2 || n === 3) houseState.unlocked[n] = true;
      const skin = hs ? Math.floor(Number(hs.skin)) : 2;
      houseState.skin = houseState.unlocked[skin] ? skin : 2;
      const bt = data.built && typeof data.built === "object" ? data.built : {};
      buildState.trog = !!bt.trog;
      buildState.laterne = !!bt.laterne;
      affection.points = {};
      affection.lastGain = {};
      const af = data.affection && typeof data.affection === "object" ? data.affection : null;
      if (af) {
        if (af.points && typeof af.points === "object") for (const id of Object.keys(af.points)) if (ids.has(id)) affection.points[id] = Math.min(AFFECTION_MAX, Math.max(0, Math.floor(Number(af.points[id]) || 0)));
        if (af.lastGain && typeof af.lastGain === "object") for (const id of Object.keys(af.lastGain)) if (ids.has(id)) { const t = Number(af.lastGain[id]); if (Number.isFinite(t) && t > 0) affection.lastGain[id] = t; }
      }
      // Runde 44: Vorrat/Regeneration laden (alte Spielstände: voller Vorrat, keine Regeneration)
      const nowMs = Date.now();
      for (const id of Object.keys(workCycles)) { workCycles[id].used = 0; workCycles[id].regenAt = 0; }
      const wc = data.workCycles && typeof data.workCycles === "object" ? data.workCycles : null;
      if (wc) {
        for (const id of Object.keys(workCycles)) {
          const e = wc[id];
          if (!e || typeof e !== "object") continue;
          const used = Math.max(0, Math.min(WORK_CAPACITY, Math.floor(Number(e.used) || 0)));
          const ra = Number(e.regenAt);
          workCycles[id].used = used;
          workCycles[id].regenAt = used > 0 && Number.isFinite(ra) && ra > 0 ? Math.min(nowMs, ra) : 0;
          if (used >= WORK_CAPACITY && !workCycles[id].regenAt) workCycles[id].regenAt = nowMs;
          syncWorkCycle(id, nowMs);
        }
      }
      if (Array.isArray(data.penIds)) penIds = data.penIds.filter((id) => ownedAnimals.has(id) && ids.has(id));
      favoriteAnimal = typeof data.favorite === "string" && ids.has(data.favorite) && ownedAnimals.has(data.favorite) ? data.favorite : null;
      // Runde 48: Tier-XP laden (alte Spielstände: Level 1)
      animalXpState = {};
      if (data.animalXp && typeof data.animalXp === "object") {
        for (const id of Object.keys(data.animalXp)) {
          if (!ids.has(id)) continue;
          animalXpState[id] = Math.max(0, Math.floor(Number(data.animalXp[id]) || 0));
        }
      }
      // Runde 48: Forschung, Lagerstufe, Brutkasten-Fortschritt und Ressourcen laden
      researchState = P.emptyResearch();
      if (data.research && typeof data.research === "object") {
        for (const line of P.RESEARCH_LINES) researchState[line.id] = Math.min(P.RESEARCH_MAX, Math.max(0, Math.floor(Number(data.research[line.id]) || 0)));
      }
      storageState.level = 1; storageState.upgradeTo = 0; storageState.endsAt = 0;
      if (data.storage && typeof data.storage === "object") {
        const lv = Math.floor(Number(data.storage.level) || 1);
        storageState.level = Math.min(P.STORAGE_LEVELS, Math.max(1, lv));
        const to = Math.floor(Number(data.storage.upgradeTo) || 0);
        const ends = Number(data.storage.endsAt) || 0;
        if (to === storageState.level + 1 && to <= P.STORAGE_LEVELS && Number.isFinite(ends) && ends > 0) {
          storageState.upgradeTo = to;
          storageState.endsAt = ends;
        }
      }
      incubator.hatched = [];
      if (Array.isArray(data.incubatorHatched)) {
        for (const id of data.incubatorHatched) if (eggIds.has(id)) incubator.hatched.push(id);
      }
      incubatorProgressSec = Math.max(0, Number(data.incubatorProgressSec) || 0);
      if (data.resources && typeof data.resources === "object") {
        for (const k of RAW_KEYS) resources[k] = Math.min(RAW_MAX, Math.max(0, Math.floor(Number(data.resources[k]) || 0)));
        for (const pr of prodDefs) resources[pr.id] = Math.min(RAW_MAX, Math.max(0, Math.floor(Number(data.resources[pr.id]) || 0)));
      }
      if (isLegacyTest) {
        // Alter Teststand: Wirtschaft auf Start zurücksetzen; Tiere, Lieblingstier, Brutkasten-Besitz, Haus, XP und Rekorde bleiben.
        gold = 0; goldFromRuns = 0; bankLog = [];
        gemsWallet = 0; gemsSpent = 0;
        owned.eggs.length = 0;
        resetRound48Economy();
      }
    } else {
      // Runde 48: Echter Start – Katze und Huhn, 0 Gold/Edelsteine, leeres Lager, Lagerstufe 1 (40 Plätze).
      gold = 0; goldFromRuns = 0; bankLog = [];
      gemsWallet = 0; gemsSpent = 0;
      xp = 0; dungeonKeys = 0; keyPity = 0; hareKeysFound = 0;
      arenaWins = {}; dungeonWins = {}; orders = [0, 1, 2]; orderNext = 3; ordersDone = 0;
      ownedAnimals.clear();
      animalDiscoveries = {}; fishCatches = 0; speakerTalks = 0;
      for (const id of P.START_DEFAULTS.animals) if (ids.has(id)) ownedAnimals.add(id);
      owned.skins.length = 0; owned.gear.length = 0; owned.decos.length = 0; owned.eggs.length = 0;
      favoriteAnimal = null;
      penIds = [];
      incubator.owned = false;
      houseState.skin = 2; houseState.unlocked = { 1: true, 2: true, 3: false };
      buildState.trog = false; buildState.laterne = false;
      affection.points = {}; affection.lastGain = {};
      for (const id of Object.keys(workCycles)) { workCycles[id].used = 0; workCycles[id].regenAt = 0; }
      resetRound48Economy();
    }
    progressLoaded = true;
    syncStorageUpgrade();
  }
  function spawnOwnedAnimals() {
    for (const m of manifest.animals) {
      if (!hasAnimal(m.id) || removedIds.has(m.id) || animalById(m.id)) continue;
      const a = spawnAnimal(m);
      if (inPen(m.id)) {
        const s = penSpot(a);
        const mid = (s.lo + s.hi) / 2;
        a.x = mid + (Math.random() - 0.5) * (s.hi - s.lo) * 0.6;
        a.penTX = a.x;
      }
    }
  }
  function grantXp(amount) {
    const res = P.addXp(xp, amount);
    xp = res.xp;
    updateProgressHud();
    return res;
  }
  function levelNote(res) {
    return res && res.levelsGained > 0 ? " Stufenaufstieg: Stufe " + res.levelAfter + "!" : "";
  }
  const DUNGEON_ONLY_GEAR_SET = new Set(P.DUNGEON_ONLY_GEAR);

  function updatePurse(pulse) {
    if (resGemsEl) resGemsEl.textContent = String(gemsWallet);
    updateProgressHud();
    if (gemsWallet === 1) {
      if (resGemsEl && resGemsEl.parentElement) resGemsEl.parentElement.setAttribute("aria-label", "Edelsteine: 1");
    } else if (resGemsEl && resGemsEl.parentElement) resGemsEl.parentElement.setAttribute("aria-label", "Edelsteine: " + gemsWallet);
    if (cityPurse && cityOpen) renderCityPurse();
    if (hudGemsEl) {
      const kinds = gemDefs().length || 6;
      hudGemsEl.title = "Edelsteine: " + gemsWallet + " · Sorten in der Sammlung: " + Math.min(gemsCollected, kinds) + " von " + kinds;
    }
    if (pulse) {
      if (hudEl) {
        const item = hudEl.querySelector('[data-res="gems"]');
        if (item) {
          item.classList.remove("hud__item--gain");
          void item.offsetWidth;
          item.classList.add("hud__item--gain");
        }
      }
    }
  }

  function cityGateHitTest(pt) {
    // Runde 32: Das linke Stadttor sitzt am linken Bildrand (Pfoesten y 172..268).
    return pt.x >= 0 && pt.x <= 76 && pt.y >= 160 && pt.y <= 272;
  }

  function wildGateHitTest(pt) {
    // Runde 41: Das rechte Tor führt hinaus zum Wildpfad (Zaunöffnung y 206..234, Weg davor).
    return pt.x >= 564 && pt.x <= 640 && pt.y >= 178 && pt.y <= 274;
  }

  /* ---------- Skins (Fellfarbe) & Sättel ---------- */
  const skinCache = new Map();

  function skinDefFor(animalId) {
    const list = cityCatalogue().skins;
    for (const id of owned.skins) {
      const def = list.find((d) => d.id === id && d.animal === animalId);
      if (def) return def;
    }
    return null;
  }

  /* ---------- Runde 37: freie Ausrüstung – Artikel für alle Tiere, höchstens vier, frei platzierbar ---------- */
  function gearDef(id) {
    return cityCatalogue().gear.find((g) => g.id === id) || null;
  }

  // Liste der angelegten Artikel eines Tieres (mit Definition und lokaler Position x/y)
  function equippedGear(animalId) {
    const list = gearEquipped[animalId];
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const entry of list) {
      if (!entry || !entry.id) continue;
      const def = gearDef(entry.id);
      if (!def) continue;
      out.push({ id: entry.id, x: Number(entry.x) || 0, y: Number(entry.y) || 0, def, name: def.name, fx: def.fx });
    }
    return out;
  }

  function equippedGearList(animalId) {
    return equippedGear(animalId);
  }

  // Standardflächen pro Tier in lokalen Pixeln (Nullpunkt = Standfläche):
  // head = Oberkante Kopf (für Hüte), face = Augenmitte, body = Rumpfmitte, hand = vor dem Maul.
  // Runde 37: an die echten Kopf- und Augenpositionen der Sprites angepasst.
  const GEAR_HOME_RECTS = {
    cow:     { head: { x: 16, y: -31, w: 14, h: 4 }, face: { x: 19, y: -25, w: 8, h: 6 }, body: { x: -10, y: -26, w: 22, h: 12 }, hand: { x: 28, y: -18, w: 8, h: 8 } },
    cat:     { head: { x: 4, y: -28, w: 14, h: 4 }, face: { x: 7, y: -22, w: 8, h: 6 }, body: { x: -7, y: -23, w: 14, h: 10 }, hand: { x: 14, y: -17, w: 8, h: 8 } },
    dog:     { head: { x: 9, y: -26, w: 14, h: 4 }, face: { x: 12, y: -25, w: 8, h: 6 }, body: { x: -8, y: -24, w: 17, h: 11 }, hand: { x: 21, y: -17, w: 8, h: 8 } },
    chicken: { head: { x: 3, y: -24, w: 9, h: 3 }, face: { x: 4, y: -23, w: 8, h: 6 }, body: { x: -5, y: -18, w: 10, h: 9 }, hand: { x: 11, y: -22, w: 8, h: 8 } },
    sheep:   { head: { x: 6, y: -24, w: 12, h: 4 }, face: { x: 8, y: -21, w: 8, h: 6 }, body: { x: -9, y: -23, w: 17, h: 11 }, hand: { x: 16, y: -17, w: 8, h: 8 } },
    pig:     { head: { x: 8, y: -24, w: 12, h: 4 }, face: { x: 10, y: -21, w: 8, h: 6 }, body: { x: -9, y: -22, w: 18, h: 10 }, hand: { x: 20, y: -16, w: 8, h: 8 } },
    alpaca:  { head: { x: -1, y: -38, w: 12, h: 4 }, face: { x: 1, y: -35, w: 8, h: 6 }, body: { x: -11, y: -29, w: 14, h: 15 }, hand: { x: 9, y: -29, w: 8, h: 8 } },
    peacock: { head: { x: 7, y: -39, w: 10, h: 4 }, face: { x: 8, y: -34, w: 8, h: 6 }, body: { x: -8, y: -31, w: 15, h: 16 }, hand: { x: 18, y: -32, w: 8, h: 8 } },
    horse:   { head: { x: 20, y: -45, w: 14, h: 5 }, face: { x: 23, y: -40, w: 8, h: 6 }, body: { x: -14, y: -36, w: 24, h: 14 }, hand: { x: 35, y: -31, w: 8, h: 8 } },
    mosscow: { head: { x: 44, y: -39, w: 15, h: 5 }, face: { x: 47, y: -22, w: 8, h: 6 }, body: { x: 16, y: -36, w: 27, h: 14 }, hand: { x: 53, y: -17, w: 8, h: 8 } },
    tiger:   { head: { x: 18, y: -39, w: 14, h: 5 }, face: { x: 21, y: -34, w: 8, h: 6 }, body: { x: -8, y: -33, w: 18, h: 12 }, hand: { x: 31, y: -26, w: 8, h: 8 } },
    goat:    { head: { x: 11, y: -35, w: 13, h: 4 }, face: { x: 14, y: -29, w: 8, h: 6 }, body: { x: -9, y: -28, w: 17, h: 11 }, hand: { x: 23, y: -23, w: 8, h: 8 } },
  };
  const GEAR_HOME_FALLBACK = { head: { x: -6, y: -32, w: 12, h: 4 }, face: { x: -4, y: -26, w: 8, h: 6 }, body: { x: -8, y: -26, w: 16, h: 10 }, hand: { x: 6, y: -20, w: 8, h: 8 } };

  function clampGearPos(animalId, def, x, y) {
    const meta = metaOf(animalId);
    const fw = (meta && meta.frameW) || 64;
    const fh = (meta && meta.frameH) || 48;
    const axisX = (meta && meta.axisX) || fw / 2;
    const footY = (meta && meta.footY) || fh;
    const w = (def && def.w) || 12;
    const h = (def && def.h) || 12;
    // Runde 37: Der Artikel bleibt innerhalb der sichtbaren Vorschau (inkl. Kopfraum),
    // damit er weder abgeschnitten noch ungreifbar außerhalb liegt.
    const minX = -(axisX + PET_ART_PAD);
    const maxX = fw - axisX + PET_ART_PAD - w;
    const minY = -(footY + PET_ART_TOP);
    const maxY = fh - footY + PET_ART_TOP - h;
    return {
      x: Math.round(clampNum(x, minX, Math.max(minX, maxX))),
      y: Math.round(clampNum(y, minY, Math.max(minY, maxY))),
    };
  }

  function defaultGearPos(animalId, def) {
    const rects = GEAR_HOME_RECTS[animalId] || GEAR_HOME_FALLBACK;
    const home = def.home || "head";
    const r = rects[home] || rects.head;
    const w = def.w || 12;
    const h = def.h || 12;
    // Hüte sitzen auf der Kopfoberkante, alles andere mittig in seiner Fläche
    const x = Math.round(r.x + r.w / 2 - w / 2);
    const y = home === "head" ? r.y + 1 - h : Math.round(r.y + r.h / 2 - h / 2);
    return clampGearPos(animalId, def, x, y);
  }

  // Runde 37: Artikel anlegen/ablegen; ohne Tier-ID gilt das offene Tier-Fenster
  function equipGear(id, on, animalId) {
    const target = animalId || currentPetId;
    const def = gearDef(id);
    if (!def || !target || !metaOf(target) || !owned.gear.includes(id)) return false;
    const list = gearEquipped[target] || (gearEquipped[target] = []);
    if (on === false) {
      const i = list.findIndex((e) => e && e.id === id);
      if (i < 0) return false;
      list.splice(i, 1);
      return true;
    }
    if (list.some((e) => e && e.id === id)) return true;
    if (list.length >= 4) return false;
    const pos = defaultGearPos(target, def);
    list.push({ id, x: pos.x, y: pos.y });
    return true;
  }

  // Runde 37: angelegten Artikel auf dem Tier verschieben (cx/cy = Mitte in lokalen Pixeln)
  function moveGearOnAnimal(animalId, id, cx, cy) {
    const def = gearDef(id);
    const list = gearEquipped[animalId];
    if (!def || !Array.isArray(list)) return false;
    const entry = list.find((e) => e && e.id === id);
    if (!entry) return false;
    const pos = clampGearPos(animalId, def, cx - (def.w || 12) / 2, cy - (def.h || 12) / 2);
    entry.x = pos.x;
    entry.y = pos.y;
    return true;
  }

  function removeGearAt(animalId, index) {
    const list = gearEquipped[animalId];
    if (!Array.isArray(list) || index < 0 || index >= list.length) return false;
    list.splice(index, 1);
    return true;
  }

  function gearFxText(fx) {
    const parts = [];
    for (const def of STAT_DEFS) {
      const v = fx && fx[def.key];
      if (!v) continue;
      const short = { attack: "Angriff", defense: "Verteid.", health: "Leben", speed: "Tempo", stamina: "Ausdauer" }[def.key];
      parts.push((v > 0 ? "+" : "−") + Math.abs(v) + " " + short);
    }
    return parts.join(", ");
  }

  // malt die angelegten Artikel als Sprite-Ausschnitte aus equipment.png an ihre freie Position
  function drawGearAt(c, id, list, ax, ay, dir, sc) {
    if (!c || !list || !list.length) return;
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(Math.round(ax * sc), Math.round(ay * sc));
    if (dir < 0) c.scale(-1, 1);
    for (const g of list) {
      if (!g) continue;
      const def = g.def || gearDef(g.id);
      if (!def) continue;
      const ex = Number(g.x) || 0, ey = Number(g.y) || 0;
      if (equipSheetImg && Number.isFinite(def.sx)) {
        c.drawImage(equipSheetImg, def.sx, def.sy, def.w, def.h, Math.round(ex * sc), Math.round(ey * sc), Math.round(def.w * sc), Math.round(def.h * sc));
      } else {
        // Rückfall, falls das Sheet (noch) fehlt: kleiner neutraler Block
        c.fillStyle = "#b9aa8c";
        c.fillRect(Math.round(ex * sc), Math.round(ey * sc), Math.round((def.w || 10) * sc), Math.round((def.h || 10) * sc));
      }
    }
    c.restore();
  }

  /* ---------- Runde 35: erschrockene Gesichter beim Hochheben ---------- */
  // Koordinaten in Frame-Pixeln: [linke obere Ecke, Größe] für die beiden großen Augen,
  // [x, y, w, h] für den kleinen offenen Mund und [x, y] für den Schweißtropfen.
  const SCARED_FACES = {
    cow:     { eyes: [[40, 18, 5], [48, 18, 5]], mouth: [48, 27, 3, 3], sweat: [37, 10] },
    cat:     { eyes: [[20, 12, 5], [26, 12, 5]], mouth: [25, 18, 2, 2], sweat: [18, 7] },
    dog:     { eyes: [[27, 12, 5], [33, 12, 5]], mouth: [35, 21, 3, 3], sweat: [26, 6] },
    chicken: { eyes: [[17, 7, 4], [21, 7, 4]], mouth: null, sweat: [14, 4] },
    sheep:   { eyes: [[25, 15, 5], [30, 15, 5]], mouth: [30, 20, 3, 3], sweat: [24, 10], brow: "#e6d8bc" },
    pig:     { eyes: [[30, 13, 4], [34, 13, 4]], mouth: [37, 19, 3, 2], sweat: [28, 9] },
    alpaca:  { eyes: [[19, 9, 5], [25, 9, 5]], mouth: [25, 14, 3, 2], sweat: [17, 4] },
    peacock: { eyes: [[36, 11, 4], [40, 11, 4]], mouth: [44, 15, 2, 2], sweat: [35, 8] },
    horse:   { eyes: [[51, 10, 5], [56, 10, 5]], mouth: [60, 18, 3, 2], sweat: [50, 5], brow: "#a6a6c6" },
    mosscow: { eyes: [[44, 25, 5], [54, 25, 5]], mouth: [51, 33, 3, 3], sweat: [42, 17] },
    goat:    { eyes: [[37, 10, 4], [41, 10, 4]], mouth: [43, 16, 3, 2], sweat: [34, 5] },
    tiger:   { eyes: [[48, 14, 5], [53, 14, 5]], mouth: [55, 21, 3, 3], sweat: [44, 6] },
  };

  // malt das erschrockene Gesicht im selben lokalen Raster wie drawFrame (Achse am Fußpunkt)
  function drawScaredFace(c, a, ax, ay, dir, sc, kick, elapsed) {
    const m = a.meta, face = SCARED_FACES[a.id];
    if (!m || !face) return;
    const wc = m.walk || m.idle;
    const f = ((((kick - wc.start) % wc.count) + wc.count) % wc.count) % 4;
    // der Walk-Frame wippt um 1 px (by); das Huhn nickt zusätzlich im dritten Frame
    const dy = [0, -1, 0, -1][f] + (a.id === "chicken" ? [0, 0, 1, 0][f] : 0);
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(Math.round(ax * sc), Math.round(ay * sc));
    if (dir < 0) c.scale(-1, 1);
    const put = (x, y, w, h, col, alpha) => {
      if (alpha != null) c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.fillStyle = col;
      c.fillRect(Math.round((x - m.axisX) * sc), Math.round((y - m.footY) * sc), Math.max(1, Math.round(w * sc)), Math.max(1, Math.round(h * sc)));
      if (alpha != null) c.globalAlpha = 1;
    };
    const dark = "#2a1d14", white = "#fffdf4", pupilCol = "#1d140e";
    const browCol = face.brow || dark;
    const pd = [0, 1, 0, -1][f];
    face.eyes.forEach(([ex0, ey0, n], i) => {
      const ex = ex0, ey = ey0 + dy;
      // großer weißer Augapfel mit dunkler, abgerundeter Umrandung
      for (let yy = 0; yy < n; yy++) {
        for (let xx = 0; xx < n; xx++) {
          if ((xx === 0 || xx === n - 1) && (yy === 0 || yy === n - 1)) continue;
          put(ex + xx, ey + yy, 1, 1, dark);
        }
      }
      for (let yy = 1; yy < n - 1; yy++) for (let xx = 1; xx < n - 1; xx++) put(ex + xx, ey + yy, 1, 1, white);
      // winzige Pupille, die ängstlich hin und her zuckt
      if (n >= 5) put(ex + 2 + pd, ey + 2, 1, 1, pupilCol);
      else put(ex + 1 + (pd > 0 ? 1 : 0), ey + 2, 1, 1, pupilCol);
      // sorgenvoll hochgezogene Braue: außen tief, innen hoch
      const len = n - 2;
      for (let k = 0; k <= len; k++) {
        const yo = -1 - Math.round(k * 0.7);
        const xo = i === 0 ? k - 1 : n - k;
        put(ex + xo, ey + yo, 1, 1, browCol);
      }
    });
    if (face.mouth) {
      const [mx0, my0, mw, mh] = face.mouth;
      const mx = mx0, my = my0 + dy;
      for (let yy = 0; yy < mh; yy++) {
        for (let xx = 0; xx < mw; xx++) {
          if (mw >= 3 && mh >= 3 && (xx === 0 || xx === mw - 1) && (yy === 0 || yy === mh - 1)) continue;
          put(mx + xx, my + yy, 1, 1, dark);
        }
      }
      if (mw >= 3 && mh >= 3) put(mx + 1, my + 1, 1, 1, "#8f3f3f");
      else put(mx + mw - 1, my + mh - 1, 1, 1, "#8f3f3f");
    }
    // kleiner Schweißtropfen, der seitlich wegspritzt (darf komisch aussehen)
    if (face.sweat) {
      const [sx0, sy0] = face.sweat;
      const prog = (elapsed % 0.9) / 0.9;
      const alpha = prog < 0.75 ? 0.95 : Math.max(0, (1 - prog) / 0.25) * 0.95;
      const sx = sx0 - prog * 4, sy = sy0 + dy - prog * 3;
      put(sx, sy, 2, 2, "#bfeaff", alpha);
      put(sx, sy, 1, 1, "#ffffff", alpha);
    }
    c.restore();
  }

  function tintedSheet(animalId, skin) {
    const key = animalId + ":" + skin.id;
    if (skinCache.has(key)) return skinCache.get(key);
    const src = images[animalId];
    const c = document.createElement("canvas");
    c.width = src.naturalWidth || src.width;
    c.height = src.naturalHeight || src.height;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = skin.alpha;
    g.fillStyle = skin.tint;
    g.fillRect(0, 0, c.width, c.height);
    skinCache.set(key, c);
    return c;
  }

  function animalSheet(id) {
    const sk = skinDefFor(id);
    return sk ? tintedSheet(id, sk) : images[id];
  }

  /* ---------- Katalog & Geldbeutel ---------- */
  function cityCatalogue() {
    const c = cityInfo || {};
    return { skins: c.skins || [], gear: c.gear || [], decos: c.decos || [], eggs: c.eggs || [] };
  }

  function cityHotspot(id) {
    if (!id || id === "markt") return null; // Runde 42: Tauschstand kommt raus
    const list = (cityInfo && cityInfo.hotspots) || [];
    const hit = list.find((h) => h.id === id);
    if (hit) return hit;
    const g = cityScene().hotspots[id];
    if (!g) return null;
    const names = { townhall: "Rathaus", arena: "Arena", shop: "Laden", saddler: "Ausstatter", eggs: "Eierladen", tiere: "Tierladen", dungeon: "Dungeon-Luke" };
    return { id, x: g.x, y: g.y, w: g.w, h: g.h, name: names[id] || id, sub: "" };
  }

  function purseText() {
    const pr = P.xpProgress(xp);
    return "Stufe " + pr.level + " · Goldkonto: " + P.fmt(gold) + " · " + P.fmt(gemsWallet) + " Edelsteine" + (dungeonKeys ? " · " + dungeonKeys + " Dungeonschlüssel" : "");
  }
  // Runde 54: Stadtkasse als Symbol-Chips (Stern = Stufe, Münze = Gold, Rubin = Edelsteine, Schloss = Schlüssel).
  function renderCityPurse() {
    if (!cityPurse) return;
    const full = purseText();
    cityPurse.textContent = "";
    cityPurse.title = full;
    cityPurse.setAttribute("aria-label", full);
    const add = (ico, val, title, cls) => {
      const chip = el("span", "purse-chip" + (cls ? " " + cls : ""));
      chip.title = title;
      const im = document.createElement("img");
      im.src = BASE + ico;
      im.alt = "";
      im.width = 14;
      im.height = 14;
      im.draggable = false;
      chip.append(im, el("b", null, P.fmt(val)));
      cityPurse.append(chip);
    };
    add("ui-star.png", P.xpProgress(xp).level, "Spielerstufe", "purse-chip--lv");
    add("icon-gold.png", gold, "Goldkonto", "purse-chip--gold");
    add("icon-gem-rubin.png", gemsWallet, "Edelsteine", "purse-chip--gem");
    if (dungeonKeys) add("ui-lock.png", dungeonKeys, "Dungeonschlüssel", "purse-chip--key");
  }

  function setCityNote(text) {
    if (cityNote) cityNote.textContent = text;
  }

  /* ---------- Stadt-Fenster: Rathaus, Arena, Läden ---------- */
  // Runde 37: Karten-Canvas mit Kopfraum, damit hohe Ausrüstung nicht oben abgeschnitten wird
  function sizeCardCanvas(cv, meta) {
    cv.width = (meta.frameW + CARD_PAD_X * 2) * CARD_S;
    cv.height = (meta.frameH + CARD_PAD_TOP + CARD_PAD_BOTTOM) * CARD_S;
    return cv;
  }

  function makeCityCard(cv, meta, opts) {
    sizeCardCanvas(cv, meta);
    const card = {
      canvas: cv,
      meta,
      img: (opts && opts.img) || animalSheet(meta.id),
      clip: meta.idle,
      // Runde 37: ohne eigene Liste zeigt die Karte die angelegte Ausrüstung des Tieres
      gear: (opts && opts.gear) || equippedGear(meta.id),
    };
    cityCards.push(card);
    drawCityCard(card);
    return card;
  }

  function drawCityCard(card) {
    card.drawn = (card.drawn || 0) + 1;
    const c = card.canvas.getContext("2d");
    const { meta, img, clip } = card;
    const fw = meta.frameW, fh = meta.frameH;
    const S = CARD_S, ox = CARD_PAD_X * S, oy = CARD_PAD_TOP * S;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, card.canvas.width, card.canvas.height);
    const sw = Math.max(14, meta.shadowW);
    const sh = Math.max(6, Math.round(sw * 0.3));
    c.drawImage(shadowImg, ox + Math.round((meta.axisX - sw / 2) * S), oy + Math.round((meta.footY - 1 - sh / 2) * S), Math.round(sw * S), Math.round(sh * S));
    const idx = Math.floor((elapsed * 1000) / clip.ms) % clip.count;
    const frame = clip.start + idx;
    c.drawImage(img, frame * fw, 0, fw, fh, ox, oy, fw * S, fh * S);
    if (card.gear && card.gear.length) drawGearAt(c, meta.id, card.gear, CARD_PAD_X + meta.axisX, CARD_PAD_TOP + meta.footY, 1, S);
  }

  function cityFacts(parent, title, rows) {
    parent.append(el("h3", "city-sec", title));
    const dl = el("dl", "city-facts");
    for (const [k, v] of rows) {
      const row = el("div", "city-fact");
      row.append(el("dt", null, k), el("dd", null, String(v)));
      dl.append(row);
    }
    parent.append(dl);
  }

  // Runde 40: Hilfen für Warenlisten (Tauschware aus Aufträgen, Dungeon und Ruhm).
  function goodsText(goods) {
    const g = goods || {};
    return Object.keys(g).filter((k) => (Number(g[k]) || 0) > 0)
      .map((k) => P.fmt(g[k]) + " " + P.productName(k)).join(" + ");
  }
  function addGoodsToStock(goods) {
    const g = goods || {};
    for (const k of Object.keys(g)) {
      const n = Math.max(0, Math.floor(Number(g[k]) || 0));
      if (n > 0) resources[k] = (resources[k] || 0) + n;
    }
  }

  function renderTownhall() {
    ensureRawDay();
    if (cityHint) cityHint.textContent = "Dein ganzer Fortschritt auf einen Blick. Das Goldkonto (Stadtbank) füllt sich nur durch Roguelite-Runs. Ruhm tauschst du hier im Rathaus gegen Waren – nicht gegen Gold.";
    const pr = P.xpProgress(xp);
    const lastDeposits = bankLog.length
      ? bankLog.slice(0, 5).map((e) => "+" + P.fmt(e.amount) + " (Kontostand " + P.fmt(e.balance) + ")").join(" · ")
      : "noch keine – starte einen Wildpfad-Run";
    cityFacts(cityBody, "Stadtbank – Goldkonto", [
      ["Kontostand", P.fmt(gold)],
      ["Goldmünzen aus Runs (gesamt)", P.fmt(goldFromRuns)],
      ["Letzte Einzahlungen", lastDeposits],
      ["Herkunft", "Nur Roguelite-Runs (Wildpfad): Kämpfe, Elitetiere, Boss und Ereignisse. Bezahlt wird aus diesem Konto."],
    ]);
    cityFacts(cityBody, "Spielerfortschritt", [
      ["Stufe", pr.level + " · " + pr.into + "/" + pr.need + " XP bis Stufe " + (pr.level + 1)],
      ["Edelsteine (Konto)", P.fmt(gemsWallet)],
      ["Dungeonschlüssel", dungeonKeys + (pr.level < P.HARE_KEY_LEVEL ? " · Hasen-Schlüssel ab Stufe " + P.HARE_KEY_LEVEL : " · nächster Schlüssel spätestens nach " + (P.HARE_KEY_PITY - keyPity) + " Edelstein-Abgaben")],
      ["Arena-Erstsiege", Object.keys(arenaWins).filter((k) => arenaWins[k] > 0).length + " von " + P.ARENA_TIERS.length],
      ["Dungeon-Bosse besiegt", Object.keys(dungeonWins).filter((k) => dungeonWins[k] > 0).length + " von " + P.DUNGEON_BOSSES.length + " (" + dungeonKeys + " Schlüssel übrig)"],
    ]);
    const ex = P.RENOWN_EXCHANGE;
    const exGoods = goodsText(ex.goods);
    const exWrap = el("div", "lt-exchange");
    exWrap.append(el("p", "lt-desc", "Ruhm-Umtausch (nur Rathaus, gegen Waren): " + ex.renown + " Ruhm → " + exGoods + ". Kein Gold. Du hast " + runRecord.renown + " Ruhm."));
    const exBtn = el("button", "city-buy lt-renown-btn", ex.renown + " Ruhm → " + exGoods);
    exBtn.type = "button";
    exBtn.disabled = runRecord.renown < ex.renown;
    exBtn.addEventListener("click", () => exchangeRenownGoods(1));
    exWrap.append(exBtn);
    cityBody.append(exWrap);
    const cat = cityCatalogue();
    const total = manifest.animals.length;
    const working = workStations.reduce((s, st) => s + ((assignments[st.id] || []).length), 0);
    const pets = Object.values(petState.pets || {}).reduce((s, n) => s + (Number(n) || 0), 0);
    cityFacts(cityBody, "Hof", [
      ["Tiere auf dem Hof", rosterCount() + " von " + total],
      ["Im Stallgehege", penIds.length],
      ["Tiere bei der Arbeit", working + " von " + rosterCount()],
      ["Streicheleinheiten", pets],
      ["Hasen-Besuche", hareVisits],
    ]);
    // Runde 46: Lieblingstier (Haupttier) – genau dieses Tier wartet an der Wildfahrtlichtung am Feuer
    const favId = favoriteValidId(favoriteAnimal) ? favoriteAnimal : null;
    const favName = favId ? nameOf(favId) : null;
    cityFacts(cityBody, "Wildpfad-Run (endlos)", [
      ["Ruhm", runRecord.renown],
      ["Beste Welle", runRecord.bestWave > 0 ? String(runRecord.bestWave) : "–"],
      ["Bosse gesamt", runRecord.bossKills || 0],
      ["Touren", runRecord.runs],
      ["Freigeschaltete Pfade", P.runPathsWithState(runRecord.bossKills || 0).filter((p) => p.unlocked).length + " von " + P.RUN_PATHS.length],
      ["Kristalle", runCrystalRecordText()],
      ["Lieblingstier", favName || "–"],
    ]);
    renderFavoritePicker(favId);
    renderResearchSection();
    cityFacts(cityBody, "Lager (Tier-Produkte)", [
      ["Lagerstufe", storageState.level + " von " + P.STORAGE_LEVELS + (storageUpgradeActive() ? " · Ausbau auf Stufe " + storageState.upgradeTo + " läuft" : "")],
      ["Tier-Produkte", prodDefs.reduce((n, pr) => n + (resources[pr.id] || 0), 0)],
      ["Lager belegt", storageTotal() + " von " + storageCapacity() + " (" + storageFree() + " frei)"],
    ]);
    cityFacts(cityBody, "Rohstoffgebiete (separat, je bis 999.999)", workStations.length
      ? workStations.map((st) => {
        const cyc = syncWorkCycle(st);
        const left = Math.max(0, WORK_CAPACITY - cyc.used);
        return [st.name, P.fmt(resources[st.res] || 0) + " · Vorrat " + left + "/" + WORK_CAPACITY + (cyc.used >= WORK_CAPACITY ? " · regeneriert" : "")];
      })
      : [["Stein", P.fmt(resources.stein || 0)], ["Holz", P.fmt(resources.holz || 0)], ["Erz", P.fmt(resources.erz || 0)]]);
    cityFacts(cityBody, "Edelsteine", [
      ["Edelsteine (Konto)", P.fmt(gemsWallet)],
      ["Edelsteine ausgegeben", P.fmt(gemsSpent)],
      ["Sorten in der Sammlung", Math.min(gemsCollected, gemDefs().length) + " von " + gemDefs().length],
    ]);
    cityFacts(cityBody, "Ausstattung aus der Stadt", [
      ["Skins", owned.skins.length + " von " + cat.skins.length],
      ["Ausrüstung", owned.gear.length + " von " + cat.gear.length],
      ["Deko", owned.decos.length + " von " + cat.decos.length + " (auf dem Hof: " + placedDecos.length + ")"],
      ["Eier im Korb", owned.eggs.length + " von " + cat.eggs.length],
      ["Brutkasten", incubator.owned ? "freigeschaltet – steht auf dem Hof" : "noch nicht gekauft (Eierladen)"],
      ["Eier im Brutkasten", currentEggOrder().length],
      ["Eier geschlüpft", incubator.hatched.length],
    ]);
    if (workStations.length) {
      cityFacts(cityBody, "Rohstoffgebiete", workStations.map((st) => [st.name, (assignments[st.id] || []).length + " von 2 Tieren"]));
    }
    if (owned.eggs.length) {
      const basket = el("p", "city-basket");
      basket.append(el("span", "city-basket__label", "Dein Eierkorb:"));
      for (const id of owned.eggs) {
        const item = cat.eggs.find((d) => d.id === id);
        if (!item) continue;
        const tag = el("span", "city-basket__egg");
        const im = document.createElement("img");
        im.src = BASE + item.icon;
        im.alt = "";
        im.width = 24;
        im.height = 24;
        tag.append(im, el("span", null, item.name));
        basket.append(tag);
      }
      cityBody.append(basket);
    }
  }

  /* ---------- Runde 48: Forschung im Rathaus – Beutekunde, Münzkunde, Glücksblick ---------- */
  function researchGoodsText(goods) {
    const parts = [];
    for (const k of Object.keys(goods || {})) {
      const n = Math.max(0, Math.floor(Number(goods[k]) || 0));
      if (n > 0) parts.push(n + " " + P.productName(k));
    }
    return parts.join(" + ");
  }
  function researchCostText(cost) {
    return P.fmt(cost.gold) + " Gold · " + researchGoodsText(cost.goods);
  }
  function researchMissing(cost) {
    const parts = [];
    if (gold < cost.gold) parts.push((cost.gold - gold) + " Gold");
    for (const k of Object.keys(cost.goods || {})) {
      const need = Math.max(0, Math.floor(Number(cost.goods[k]) || 0));
      const have = resources[k] || 0;
      if (have < need) parts.push((need - have) + " " + P.productName(k));
    }
    return parts;
  }
  function buyResearch(lineId) {
    const line = P.RESEARCH_LINES.find((l) => l.id === lineId);
    if (!line) return { ok: false, reason: "unknown" };
    const lvl = Math.round(Number(researchState[lineId]) || 0);
    const cost = P.researchCost(lineId, lvl);
    if (!cost) {
      setCityNote(line.name + " ist bereits vollständig erforscht.");
      renderCityPlace();
      return { ok: false, reason: "max" };
    }
    const missing = researchMissing(cost);
    if (missing.length) {
      setCityNote("Für " + line.name + " fehlt: " + missing.join(", ") + ".");
      renderCityPlace();
      return { ok: false, reason: "poor" };
    }
    gold -= cost.gold;
    for (const k of Object.keys(cost.goods || {})) {
      const n = Math.max(0, Math.floor(Number(cost.goods[k]) || 0));
      if (n > 0) resources[k] = Math.max(0, (resources[k] || 0) - n);
    }
    researchState[lineId] = Math.min(P.RESEARCH_MAX, lvl + 1);
    saveProgress();
    updateHud();
    renderCityPlace();
    setCityNote("Forschung " + line.name + " Stufe " + researchState[lineId] + " erforscht: " + line.effectText(researchState[lineId]) + ".");
    updatePurse();
    redrawNow();
    return { ok: true, level: researchState[lineId] };
  }
  function renderResearchSection() {
    if (!cityBody) return;
    const wrap = el("div", "lt-exchange research");
    wrap.append(el("h3", "city-sec", "Forschung"));
    wrap.append(el("p", "lt-desc", "Forschung verbessert deine Belohnungen aus Wildpfad-Runs. Bezahlt wird mit Gold vom Goldkonto und Waren aus dem Lager – sofort, ohne Wartezeit. Jede Linie hat drei Stufen."));
    const bonus = P.researchBonus(researchState);
    wrap.append(el("p", "lt-desc", "Aktuell: +" + Math.round(bonus.lootChance * 100) + " Prozentpunkte Chance auf +1 Beutestück · Gold ×" + bonus.goldMult.toFixed(2).replace(".", ",") + " · +" + bonus.bossGemBonus + " Boss-Edelsteine."));
    for (const line of P.RESEARCH_LINES) {
      const lvl = Math.round(Number(researchState[line.id]) || 0);
      const cost = P.researchCost(line.id, lvl);
      const row = el("div", "research-row");
      row.dataset.research = line.id;
      const head = el("div", "research-row__head");
      head.append(el("b", "research-row__name", line.name), el("span", "research-row__lvl", "Stufe " + lvl + "/" + P.RESEARCH_MAX));
      row.append(head);
      row.append(el("p", "research-row__eff", "Jetzt: " + line.effectText(lvl) + (cost ? " · Nächste Stufe: " + line.effectText(lvl + 1) : " · Maximalstufe erreicht.")));
      if (cost) {
        const missing = researchMissing(cost);
        row.append(el("p", "research-row__cost" + (missing.length ? " is-short" : ""), "Kosten: " + researchCostText(cost) + (missing.length ? " · Es fehlt: " + missing.join(", ") : "")));
        const btn = el("button", "city-buy research-row__btn", "Erforschen");
        btn.type = "button";
        btn.dataset.researchBuy = line.id;
        btn.disabled = missing.length > 0;
        btn.addEventListener("click", () => buyResearch(line.id));
        row.append(btn);
      } else {
        row.append(el("p", "research-row__cost is-max", "Maximalstufe erreicht."));
      }
      wrap.append(row);
    }
    cityBody.append(wrap);
  }

  // Runde 46: Auswahl des Lieblingstiers im Rathaus
  function renderFavoritePicker(favId) {
    if (!cityBody || !manifest) return;
    const ownedIds = manifest.animals.filter((m) => ownedAnimals.has(m.id) && !removedIds.has(m.id)).map((m) => m.id);
    const wrap = el("div", "lt-favorite");
    wrap.append(el("p", "lt-desc", "Dein Lieblingstier kommt draußen an der Wildfahrtlichtung mit zum Lagerfeuer. Genau ein Tier – dein Haupttier."));
    if (ownedIds.length) {
      const grid = el("div", "lt-fav-grid");
      for (const id of ownedIds) {
        const b = runBuild(id);
        const on = favId === id;
        const btn = el("button", "lt-fav-btn" + (on ? " is-on" : ""));
        btn.type = "button";
        btn.dataset.animal = id;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.append(el("b", null, nameOf(id)), el("small", null, b ? "Level " + b.animalLevel : ""));
        btn.addEventListener("click", () => { setFavoriteAnimal(id); });
        grid.append(btn);
      }
      wrap.append(grid);
      const cur = el("p", "lt-desc", favId
        ? "Am Feuer wartet: " + nameOf(favId) + "."
        : "Kein Lieblingstier gewählt – dann kommt automatisch das Tier mit, das für den Run gewählt ist.");
      cur.id = "lt-fav-current";
      wrap.append(cur);
      if (favId) {
        const clear = el("button", "lt-fav-btn lt-fav-clear", "Auswahl aufheben");
        clear.type = "button";
        clear.addEventListener("click", () => { setFavoriteAnimal(null); });
        wrap.append(clear);
      }
    } else {
      wrap.append(el("p", "lt-desc", "Noch kein eigenes Tier – kaufe eins im Tierladen, dann kannst du es hier zum Lieblingstier machen."));
    }
    cityBody.append(wrap);
  }

  function renderArena() {
    if (cityHint) cityHint.textContent = "Arena-Kämpfe geben Ruhm und Erfahrung und werden über deine Spielerstufe freigeschaltet. Gold gibt es in der Arena nicht. Goldmünzen findest du nur im Wildpfad-Run; sie wandern auf dein Goldkonto in der Stadt. Bezahlt wird nicht mit Edelsteinen.";
    renderArenaPanel(cityBody);
    const wildNote = el("p", "lt-hint", "Wildpfad-Runs startest du draußen am Waldrand: Nimm den Truck zurück zum Hof, geh rechts durch das Tor („Zum Wildpfad“) und folge der Brunnenwiese rechts bis zur Wildfahrtlichtung. Dort wählst du am Anschlagbrett dein Tier und startest den Run. Der Wildpfad ist endlos: Mit jeder überstandenen Runde werden die Gegner stärker, die Beute größer und die Abendglocke bekommt +75 s. In jedem Gebiet findest du eigene Kristalle.");
    wildNote.id = "arena-wild-note";
    cityBody.append(wildNote);
    cityBody.append(el("h3", "city-sec", "Rangliste der Tiere"));
    const rows = manifest.animals
      .map((m) => {
        const st = statsOf(m.id);
        const score = Math.round(st.attack * 2 + st.defense * 2 + st.speed * 1.5 + st.stamina + st.health * 0.25);
        return { m, st, score };
      })
      .sort((a, b) => b.score - a.score || a.m.name.localeCompare(b.m.name, "de"));
    const ol = el("ol", "city-rank");
    rows.forEach((r, i) => {
      const meta = r.m;
      const li = el("li", "city-rank__row" + (i < 3 ? " city-rank__row--top city-rank__row--p" + (i + 1) : ""));
      li.append(el("span", "city-rank__place", String(i + 1)));
      const art = el("div", "city-rank__art");
      const cv = document.createElement("canvas");
      art.append(cv);
      makeCityCard(cv, meta);
      const who = el("div", "city-rank__who");
      who.append(el("span", "city-rank__name", nameOf(meta.id)), el("span", "city-rank__sub", meta.breed || meta.role));
      const line = el("span", "city-rank__stats", "Angriff " + r.st.attack + " · Verteid. " + r.st.defense + " · Leben " + r.st.health + " · Tempo " + r.st.speed + " · Ausdauer " + r.st.stamina);
      li.append(art, who, line, el("span", "city-rank__score", String(r.score)));
      ol.append(li);
    });
    cityBody.append(ol);
  }

  const CITY_SHOP_TEXT = {
    shop: "Skins für deine Tiere und Deko für den Hof – bezahlt wird mit Edelsteinen. Edelsteine gibt es bei den Hasen und von Bossen im Wildpfad-Run.",
    saddler: "Ausrüstung für alle Tiere – bezahlt wird mit Gold vom Goldkonto (nur aus Runs). Sechs der stärksten Artikel gibt es nur im Dungeon; vier weitere besondere Items findest du im Laden unter „Besondere“.",
    eggs: "Eier für deinen Korb und den Brutkasten – bezahlt wird mit Gold vom Goldkonto (nur aus Runs).",
  };

  function priceTag(currency, amount) {
    const price = el("span", "city-item__price");
    const label = currency === "gold" ? P.fmt(amount) + " Gold" : P.fmt(amount) + (amount === 1 ? " Edelstein" : " Edelsteine");
    price.title = "Preis: " + label;
    price.setAttribute("aria-label", "Preis: " + label);
    const im = document.createElement("img");
    im.src = BASE + (currency === "gold" ? "icon-gold.png" : "icon-gem-rubin.png");
    im.alt = "";
    im.width = 16;
    im.height = 16;
    price.append(im, el("b", null, P.fmt(amount)));
    return price;
  }

  const GEAR_STAT_WORD = { attack: "Angriff", defense: "Verteidigung", health: "Leben", speed: "Tempo", stamina: "Ausdauer" };

  function renderGearShop(items) {
    const ul = el("ul", "city-items gear-shop");
    for (const item of items) {
      const isOwned = owned.gear.includes(item.id);
      const li = el("li", "city-item city-item--gear" + (isOwned ? " is-owned" : ""));
      const priceGold = P.gearGoldPrice(item);
      li.dataset.item = item.id;
      li.dataset.kind = "gear";
      li.dataset.price = String(priceGold);
      const art = el("div", "city-item__art city-item__art--gear");
      const im = document.createElement("img");
      im.className = "gear-icon gear-icon--big";
      im.src = BASE + item.icon;
      im.alt = "";
      im.width = 42;
      im.height = 42;
      im.draggable = false;
      art.append(im);
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", item.name), el("span", "city-item__desc", item.desc));
      text.append(el("span", "city-item__for", (item.style ? "Stil: " + item.style + " · " : "") + "für alle Tiere"));
              const fxEl = el("span", "gear-fx");
      for (const def of STAT_DEFS) {
        const v = item.fx && item.fx[def.key];
        if (!v) continue;
        const word = GEAR_STAT_WORD[def.key] || def.label;
        const chip = el("b", "gear-fx__t " + (v > 0 ? "gear-fx__plus" : "gear-fx__minus"));
        chip.title = (v > 0 ? "+" : "−") + Math.abs(v) + " " + word;
        chip.setAttribute("aria-label", chip.title);
        chip.append(uiIcon(def.icon, word), el("span", null, (v > 0 ? "+" : "−") + Math.abs(v)));
        fxEl.append(chip);
      }
      text.append(fxEl);
      const price = priceTag("gold", priceGold);
      const btn = el("button", "city-buy");
      btn.type = "button";
      if (isOwned) {
        btn.textContent = "Im Besitz ✓";
        btn.disabled = true;
        btn.classList.add("city-buy--owned");
      } else if (gold < priceGold) {
        btn.textContent = "Zu wenig Gold";
        btn.disabled = true;
      } else {
        btn.textContent = "Kaufen";
        btn.dataset.buy = "1";
        btn.addEventListener("click", () => buyCityItem("gear", item.id));
      }
      li.append(art, text, price, btn);
      ul.append(li);
    }
    cityBody.append(ul);
    cityBody.append(el("p", "city-note", "Gekaufte Artikel liegen in deiner Ausrüstungs-Kiste. Im Tier-Fenster ziehst du sie auf das Tier und bestimmst so den Platz – höchstens vier Artikel pro Tier. Gold für Einkäufe kommt von deinem Goldkonto (Stadtbank) und damit nur aus den Roguelite-Runs."));
  }

  function renderShop(kind, place) {
    if (cityHint) cityHint.textContent = CITY_SHOP_TEXT[place] || "";
    const cat = cityCatalogue();
    if (kind === "gear") {
      renderGearShop((cat.gear || []).filter((g) => !DUNGEON_ONLY_GEAR_SET.has(g.id)));
      return;
    }
    const items = cat[kind] || [];
    const ul = el("ul", "city-items");
    for (const item of items) {
      const isOwned = owned[kind].includes(item.id);
      const priceAmount = kind === "eggs" ? P.eggGoldPrice(item) : item.price;
      const currency = kind === "eggs" ? "gold" : "gems";
      const wallet = currency === "gold" ? gold : gemsWallet;
      const li = el("li", "city-item" + (isOwned ? " is-owned" : ""));
      li.dataset.item = item.id;
      li.dataset.kind = kind;
      li.dataset.price = String(priceAmount);
      const art = el("div", "city-item__art");
      if (kind === "eggs") {
        const im = document.createElement("img");
        im.src = BASE + item.icon;
        im.alt = "";
        im.width = 48;
        im.height = 48;
        art.append(im);
      } else {
        const cv = document.createElement("canvas");
        art.append(cv);
        const meta = metaOf(item.animal);
        if (meta) makeCityCard(cv, meta, { img: tintedSheet(item.animal, item) });
      }
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", item.name), el("span", "city-item__desc", item.desc));
      const meta = item.animal ? metaOf(item.animal) : null;
      text.append(el("span", "city-item__for", kind === "eggs" ? "Für deinen Eierkorb" : meta ? meta.role : ""));
      const price = priceTag(currency, priceAmount);
      const btn = el("button", "city-buy");
      btn.type = "button";
      if (isOwned) {
        btn.textContent = kind === "eggs" ? "Im Korb ✓" : "Angelegt ✓";
        btn.disabled = true;
        btn.classList.add("city-buy--owned");
      } else if (wallet < priceAmount) {
        btn.textContent = currency === "gold" ? "Zu wenig Gold" : "Zu wenig Edelsteine";
        btn.disabled = true;
      } else {
        btn.textContent = "Kaufen";
        btn.dataset.buy = "1";
        btn.addEventListener("click", () => buyCityItem(kind, item.id));
      }
      li.append(art, text, price, btn);
      ul.append(li);
    }
    cityBody.append(ul);
    if (kind === "eggs" && owned.eggs.length) {
      const basket = el("p", "city-basket");
      basket.append(el("span", "city-basket__label", "Dein Korb:"));
      for (const id of owned.eggs) {
        const it = items.find((d) => d.id === id);
        if (!it) continue;
        const tag = el("span", "city-basket__egg");
        const im = document.createElement("img");
        im.src = BASE + it.icon;
        im.alt = "";
        im.width = 24;
        im.height = 24;
        tag.append(im, el("span", null, it.name));
        basket.append(tag);
      }
      cityBody.append(basket);
    }
  }

  // Runde 21: Deko hat im Laden eine eigene Seite (Skins | Deko)
  function renderDecoShop() {
    {
      const cat = cityCatalogue();
      cityBody.append(el("h3", "city-sec", "Deko für den Hof"));
      const du = el("ul", "city-items");
      for (const item of cat.decos) {
        const ownedN = owned.decos.filter((x) => x === item.id).length;
        const li = el("li", "city-item city-item--deco" + (ownedN ? " is-owned" : ""));
        li.dataset.item = item.id;
        li.dataset.kind = "decos";
        li.dataset.price = String(item.price);
        const art = el("div", "city-item__art");
        const im = document.createElement("img");
        im.src = BASE + item.src;
        im.alt = "";
        im.width = item.w * 2;
        im.height = item.h * 2;
        art.append(im);
        const text = el("div", "city-item__text");
        text.append(el("span", "city-item__name", item.name), el("span", "city-item__desc", item.desc));
        text.append(el("span", "city-item__for", ownedN ? "Im Besitz: " + ownedN + " · liegt in der Deko-Kiste" : "Deko für den Hof · landet in der Deko-Kiste"));
        const price = priceTag("gem", item.price);
        const btn = el("button", "city-buy");
        btn.type = "button";
        if (gemsWallet < item.price) {
          btn.textContent = "Zu wenig Edelsteine";
          btn.disabled = true;
        } else {
          btn.textContent = "Kaufen";
          btn.dataset.buy = "1";
          btn.addEventListener("click", () => buyCityItem("decos", item.id));
        }
        li.append(art, text, price, btn);
        du.append(li);
      }
      cityBody.append(du);
    }
  }

  // Runde 21: Seiten zum Rüberblättern im Laden
  const CITY_PAGES = {
    shop: [{ id: "skins", label: "Skins" }, { id: "deco", label: "Deko" }, { id: "special", label: "Besondere" }],
    eggs: [{ id: "eggs", label: "Eier kaufen" }, { id: "breeder", label: "Brutkasten" }],
  };
  function cityPagesFor(place) {
    return CITY_PAGES[place] || [];
  }
  function renderShopTabs() {
    if (!shopTabs) return;
    shopTabs.textContent = "";
    const pages = cityPagesFor(cityPlace);
    if (pages.length < 2) { shopTabs.hidden = true; return; }
    shopTabs.hidden = false;
    if (cityPage < 0) cityPage = 0;
    if (cityPage >= pages.length) cityPage = pages.length - 1;
    const prev = el("button", "shop-arrow", "‹");
    prev.type = "button";
    prev.setAttribute("aria-label", "Vorherige Seite");
    prev.disabled = cityPage <= 0;
    prev.addEventListener("click", () => { if (cityPage > 0) { cityPage -= 1; renderCityPlace(); } });
    const tabs = el("div", "shop-tabs__list");
    tabs.setAttribute("role", "tablist");
    pages.forEach((pg, i) => {
      const b = el("button", "shop-tab" + (i === cityPage ? " is-active" : ""));
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === cityPage ? "true" : "false");
      b.textContent = pg.label + (pg.id === "breeder" && incubator.owned ? " (" + (currentEggOrder().length) + ")" : "");
      b.addEventListener("click", () => { cityPage = i; renderCityPlace(); });
      tabs.append(b);
    });
    const next = el("button", "shop-arrow", "›");
    next.type = "button";
    next.setAttribute("aria-label", "Nächste Seite");
    next.disabled = cityPage >= pages.length - 1;
    next.addEventListener("click", () => { if (cityPage < pages.length - 1) { cityPage += 1; renderCityPlace(); } });
    shopTabs.append(prev, tabs, next);
  }

  function buyIncubator() {
    if (!cityOpen || cityPlace !== "eggs" || cityPage !== 1) return { ok: false, reason: "place" };
    if (incubator.owned) return { ok: false, reason: "owned" };
    if (gold < incubator.price) {
      setCityNote("Zu wenig Gold auf dem Goldkonto – Goldmünzen gibt es nur in den Roguelite-Runs.");
      return { ok: false, reason: "poor" };
    }
    gold -= incubator.price;
    incubator.owned = true;
    saveProgress();
    syncIncubatorProps();
    for (const a of animals) {
      const I = layout.incubator;
      if (I && !inPen(a.id) && !stationOfAnimal(a.id) && Math.hypot(a.x - I.x, a.y - I.y) < 26) clampRoam(a);
    }
    renderCityPlace();
    updatePurse(true);
    setCityNote("Brutkasten gekauft! Er steht jetzt auf dem Hof und brütet deine Eier aus.");
    redrawNow();
    return { ok: true };
  }

  function renderBreederPage() {
    const price = incubator.price;
    if (cityHint) cityHint.textContent = incubator.owned
      ? "Der Brutkasten steht auf dem Hof. Hier siehst du, welche Eier gerade ausbrüten."
      : "Der Brutkasten ist noch nicht freigeschaltet. Kaufe ihn hier einmalig, dann brüten deine Eier auf dem Hof aus.";
    if (!incubator.owned) {
      const card = el("div", "breeder-intro");
      const art = el("div", "breeder-intro__art");
      const im = document.createElement("img");
      im.src = BASE + "incubator.png";
      im.alt = "";
      im.width = 76;
      im.height = 68;
      art.append(im);
      const text = el("div", "breeder-intro__text");
      text.append(el("b", "breeder-intro__name", "Brutkasten"), el("span", "city-item__desc", "Ein Holzkasten mit Glasfenster und warmem Lämpchen. Einmal gekauft, steht er auf dem Hof und brütet gekaufte Eier nacheinander aus. Jedes geschlüpfte Ei bringt Erfahrung und eine kleine Belohnung; ein Huhn auf dem Hof verkürzt die Brutzeit. Klick auf den Brutkasten am Hof öffnet sein Fenster."));
      const buy = el("button", "city-buy breeder-buy");
      buy.type = "button";
      if (gold < price) { buy.textContent = "Zu wenig Gold"; buy.disabled = true; }
      else { buy.textContent = "Brutkasten kaufen"; buy.dataset.buyIncubator = "1"; buy.addEventListener("click", () => buyIncubator()); }
      const pr = priceTag("gold", price);
      card.append(art, text, pr, buy);
      cityBody.append(card);
      return;
    }
    const order = currentEggOrder();
    const effSec = incubatorEffectiveSec();
    const bonus = chickenHatchBonus();
    cityBody.append(el("p", "breeder-chicken" + (bonus > 0 ? " is-on" : ""), bonus > 0
      ? "Huhn hilft: −" + Math.round(bonus * 100) + " % Brutzeit (Brutzeit " + effSec + " s statt " + (incubator.hatchSec || 25) + " s). Klick auf den Brutkasten am Hof öffnet das Brutkasten-Fenster."
      : "Tipp: Ein Huhn auf dem Hof beschleunigt den Brutkasten. Klick auf den Brutkasten am Hof öffnet das Brutkasten-Fenster."));
    cityBody.append(el("h3", "city-sec", "Eier im Brutkasten (" + order.length + ")"));
    if (!order.length) {
      cityBody.append(el("p", "breeder-empty", "Gerade brütet kein Ei. Kaufe auf der Seite „Eier kaufen“ ein Ei – es wandert dann hierher."));
    } else {
      const ul = el("ul", "breeder-list");
      order.forEach((eggId, idx) => {
        const it = eggDefById(eggId);
        if (!it) return;
        const li = el("li", "breeder-row" + (idx === 0 ? " is-active" : ""));
        li.dataset.eggRow = eggId;
        const im = document.createElement("img");
        im.src = BASE + it.icon;
        im.alt = "";
        im.width = 40;
        im.height = 40;
        const info = el("div", "breeder-row__info");
        info.append(el("span", "breeder-row__name", it.name));
        const pr = Math.min(1, idx === 0 ? (incubatorProgressSec || 0) / effSec : 0);
        const status = el("span", "breeder-row__status", idx === 0 ? "Brütet · noch " + Math.max(0, Math.ceil(effSec - (incubatorProgressSec || 0))) + " s" : "Wartet in der Reihe");
        if (idx === 0) status.dataset.eggStatus = "1";
        info.append(status);
        if (idx === 0) {
          const bar = el("div", "breeder-row__bar");
          const fill = el("span", "breeder-row__fill");
          fill.style.width = Math.round(pr * 100) + "%";
          fill.dataset.eggFill = "1";
          bar.append(fill);
          info.append(bar);
        }
        li.append(im, info);
        ul.append(li);
      });
      cityBody.append(ul);
    }
    if (incubator.hatched.length) {
      cityBody.append(el("h3", "city-sec", "Geschlüpft (" + incubator.hatched.length + ")"));
      const done = el("p", "breeder-done");
      for (const eggId of incubator.hatched) {
        const it = eggDefById(eggId);
        if (!it) continue;
        const tag = el("span", "breeder-done__egg");
        const im = document.createElement("img");
        im.src = BASE + it.icon;
        im.alt = "";
        im.width = 24;
        im.height = 24;
        tag.append(im, el("span", null, it.name));
        done.append(tag);
      }
      cityBody.append(done);
    }
  }

  function updateBreederLive(dt) {
    if (!(cityOpen && cityPlace === "eggs" && cityPage === 1 && incubator.owned) || !cityBody) { breederLiveT = 0; return; }
    breederLiveT -= dt;
    if (breederLiveT > 0) return;
    breederLiveT = 0.12;
    const row = cityBody.querySelector("[data-egg-row]");
    if (!row) return;
    const id = row.getAttribute("data-egg-row");
    if (currentEggOrder()[0] !== id) return;
    const effSec = incubatorEffectiveSec();
    const pr = Math.min(1, (incubatorProgressSec || 0) / Math.max(1, effSec));
    const fill = row.querySelector("[data-egg-fill]");
    if (fill) fill.style.width = Math.round(pr * 100) + "%";
    const st = row.querySelector("[data-egg-status]");
    if (st) st.textContent = "Brütet · noch " + Math.max(0, Math.ceil(effSec - (incubatorProgressSec || 0))) + " s";
  }

  /* ---------- Runde 39: Langzeitspielwert – Arena, Dungeon, Markt, Tierladen, besondere Items ---------- */
  const ARENA_FOE_ART = { hofduell: "hahn", kiesgrube: "krabbe", nebelturnier: "kraehe", dornenring: "waechter", frostarena: "riese", meisterrunde: "champion" };
  function foeArtEl(id, boss) {
    const box = el("div", "lt-foe" + (boss ? " lt-foe--boss" : ""));
    const im = document.createElement("img");
    im.src = BASE + "icon-foe-" + id + ".png";
    im.alt = "";
    im.width = 40;
    im.height = 40;
    im.draggable = false;
    box.append(im);
    return box;
  }
  function gearNameOf(id) {
    const g = cityCatalogue().gear.find((x) => x.id === id);
    return g ? g.name : id;
  }
  function petPowerNow(id) {
    if (!id) return 0;
    return P.combatPower(statsOf(id), P.xpProgress(xp).level);
  }
  function arenaPetLine() {
    const pick = runEnsurePick();
    if (!pick) return "Kein Tier – kaufe zuerst eines im Tierladen.";
    return "Kämpft für dich: " + nameOf(pick) + " · Kraft " + petPowerNow(pick) + " (mit Ausrüstung und Stufe)";
  }

  function fightArena(tierId, roll) {
    if (!P) return { ok: false, reason: "rules" };
    const tier = P.ARENA_TIERS.find((t) => t.id === tierId);
    if (!tier) return { ok: false, reason: "unknown" };
    const pr = P.xpProgress(xp);
    if (pr.level < tier.level) {
      setCityNote(tier.name + " öffnet sich ab Stufe " + tier.level + " (du bist Stufe " + pr.level + ").");
      return { ok: false, reason: "level" };
    }
    const pick = runEnsurePick();
    if (!pick) {
      setCityNote("Kein Tier für den Arena-Kampf – kaufe zuerst eines im Tierladen.");
      return { ok: false, reason: "pet" };
    }
    const already = (arenaWins[tier.id] || 0) > 0;
    const res = P.arenaFight({ stats: statsOf(pick), level: pr.level, tier, firstWin: !already, roll });
    const xpRes = grantXp(res.xp);
    if (res.win) {
      runRecord.renown += res.renown;
      arenaWins[tier.id] = (arenaWins[tier.id] || 0) + 1;
      saveRunRecord();
    }
    arenaReport = {
      tierId: tier.id, foe: tier.foe, pet: nameOf(pick), win: res.win, text: res.text,
      renown: res.renown, xp: res.xp, levelAfter: xpRes.levelAfter, levelsGained: xpRes.levelsGained, firstWin: res.firstWin,
    };
    saveProgress();
    updateHud();
    updatePurse(false);
    if (cityOpen && cityPlace === "arena") renderCityPlace();
    setCityNote((res.win ? "Sieg! +" + res.renown + " Ruhm, +" + res.xp + " XP" : "Niederlage – +" + res.xp + " XP als Trost") + levelNote(xpRes));
    redrawNow();
    return { ok: true, win: res.win, renown: res.renown, xp: res.xp, text: res.text, levelsGained: xpRes.levelsGained };
  }

  function renderArenaPanel(parent) {
    const pr = P.xpProgress(xp);
    parent.append(el("h3", "city-sec", "Arena-Kämpfe · Stufe " + pr.level));
    const p = el("p", "lt-hint", "Arena-Kämpfe werden mit der Zeit über deine Spielerstufe frei. Sie geben Ruhm und Erfahrung – kein Gold und keine Edelsteine. " + arenaPetLine());
    parent.append(p);
    if (arenaReport) {
      const rep = el("div", "lt-report" + (arenaReport.win ? " is-win" : " is-loss"));
      rep.append(el("b", null, arenaReport.win ? "Sieg gegen " + arenaReport.foe : "Niederlage gegen " + arenaReport.foe), el("span", null, arenaReport.text));
      parent.append(rep);
    }
    const ul = el("ul", "city-items lt-arena");
    for (const tier of P.ARENA_TIERS) {
      const unlocked = pr.level >= tier.level;
      const wins = arenaWins[tier.id] || 0;
      const li = el("li", "city-item lt-arena__card" + (unlocked ? "" : " is-locked"));
      li.dataset.arenaTier = tier.id;
      const art = foeArtEl(ARENA_FOE_ART[tier.id] || "hahn", false);
      if (!unlocked) art.classList.add("is-locked");
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", tier.name + (wins > 0 ? " · " + wins + " Siege" : "")));
      text.append(el("span", "city-item__desc", tier.foe + " · Kraft " + tier.power + " · Stufe " + tier.level + " nötig"));
      text.append(el("span", "lt-desc", tier.desc));
      const reward = el("span", "lt-reward", "+" + tier.renown + " Ruhm" + (wins > 0 ? "" : " (Erstsieg ×2: +" + tier.renown * P.ARENA_FIRST_WIN_FACTOR + ")") + " · +" + tier.xp + " XP");
      text.append(reward);
      const btn = el("button", "city-buy");
      btn.type = "button";
      if (!unlocked) { btn.textContent = "Ab Stufe " + tier.level; btn.disabled = true; }
      else if (!runEnsurePick()) { btn.textContent = "Kein Tier"; btn.disabled = true; }
      else { btn.textContent = "Kämpfen"; btn.dataset.arenaFight = tier.id; btn.addEventListener("click", () => fightArena(tier.id)); }
      li.append(art, text, btn);
      ul.append(li);
    }
    parent.append(ul);
  }

  function fightBoss(bossId, roll) {
    if (!P) return { ok: false, reason: "rules" };
    const boss = P.DUNGEON_BOSSES.find((b) => b.id === bossId);
    if (!boss) return { ok: false, reason: "unknown" };
    const pr = P.xpProgress(xp);
    const pick = runEnsurePick();
    const result = P.dungeonFight({ boss, stats: pick ? statsOf(pick) : {}, level: pr.level, keys: dungeonKeys, alreadyBeaten: (dungeonWins[boss.id] || 0) > 0, roll });
    if (!result.ok) { setCityNote(result.text); return result; }
    dungeonKeys -= 1;
    const xpRes = grantXp(result.xp);
    const got = [];
    const goods = result.goods ? Object.assign({}, result.goods) : {};
    if (result.win) {
      dungeonWins[boss.id] = (dungeonWins[boss.id] || 0) + 1;
      runRecord.renown += result.renown;
      saveRunRecord();
      // Runde 55: Dungeon-Funde – erster Sieg bringt den Wolf, drei Siege die Fledermaus
      const totalDungeonWins = Object.keys(dungeonWins).reduce((n, k) => n + Math.max(0, Math.floor(Number(dungeonWins[k]) || 0)), 0);
      for (const found of P.discoveryUnlocks("dungeonWin", totalDungeonWins)) discoverAnimal(found, "Dungeon");
      for (const gid of result.drops) {
        if (!owned.gear.includes(gid)) { owned.gear.push(gid); got.push(gid); }
      }
      // Runde 40: Wiederholungssiege geben Waren statt Gold. Gold gibt es nur in Runs.
      addGoodsToStock(goods);
    }
    const extra = got.length ? " Beute: " + got.map(gearNameOf).join(", ") + "." : "";
    const goodsExtra = goodsText(goods) ? " Waren: " + goodsText(goods) + "." : "";
    let reportText = result.text;
    for (const gid of boss.drops) reportText = reportText.split(gid).join(gearNameOf(gid));
    dungeonReport = {
      bossId: boss.id, boss: boss.name, pet: pick ? nameOf(pick) : "", win: result.win, text: reportText + extra + goodsExtra,
      renown: result.renown, xp: result.xp, goods, drops: got, levelsGained: xpRes.levelsGained,
    };
    saveProgress();
    updateHud();
    updatePurse(false);
    if (cityOpen && cityPlace === "dungeon") renderCityPlace();
    setCityNote((result.win ? "Boss besiegt!" : "Niederlage im Dungeon.") + extra + goodsExtra + levelNote(xpRes));
    redrawNow();
    return { ok: true, win: result.win, text: result.text, drops: got, goods, xp: result.xp, renown: result.renown, keysLeft: dungeonKeys };
  }

  function renderDungeon() {
    const pr = P.xpProgress(xp);
    if (cityHint) cityHint.textContent = "Die Dungeon-Luke führt zu Bosskämpfen. Jeder Versuch kostet 1 Dungeonschlüssel; Erstsiege bringen die stärksten Items aus dem Dungeon, Wiederholungssiege Waren. Gold gibt es im Dungeon nicht – Goldmünzen findest du nur in den Roguelite-Runs.";
    const info = el("p", "lt-hint", "Dungeonschlüssel: " + dungeonKeys + " · Stufe " + pr.level + ". " + (pr.level < P.HARE_KEY_LEVEL
      ? "Hasen lassen ab Stufe " + P.HARE_KEY_LEVEL + " Schlüssel fallen (du bist Stufe " + pr.level + ")."
      : "Jede Edelstein-Abgabe der Hasen ist ein Versuch: spätestens nach " + P.HARE_KEY_PITY + " Abgaben gibt es sicher einen Schlüssel (aktuell " + keyPity + "/" + P.HARE_KEY_PITY + ").") + " " + arenaPetLine());
    cityBody.append(info);
    if (dungeonReport) {
      const rep = el("div", "lt-report" + (dungeonReport.win ? " is-win" : " is-loss"));
      rep.append(el("b", null, dungeonReport.win ? "Sieg über " + dungeonReport.boss : "Gescheitert an " + dungeonReport.boss), el("span", null, dungeonReport.text));
      cityBody.append(rep);
    }
    const ul = el("ul", "city-items lt-dungeon");
    for (const boss of P.DUNGEON_BOSSES) {
      const unlocked = pr.level >= boss.level;
      const beaten = (dungeonWins[boss.id] || 0) > 0;
      const li = el("li", "city-item lt-dungeon__card" + (unlocked ? "" : " is-locked"));
      li.dataset.boss = boss.id;
      const art = foeArtEl(boss.id, true);
      if (!unlocked) art.classList.add("is-locked");
      if (beaten) art.classList.add("is-beaten");
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", boss.name + (beaten ? " · besiegt" : "")));
      text.append(el("span", "city-item__desc", "Boss · Kraft " + boss.power + " · Stufe " + boss.level + " nötig"));
      text.append(el("span", "lt-desc", boss.desc));
      text.append(el("span", "lt-reward", "Beute: " + boss.drops.map((g) => gearNameOf(g) + (owned.gear.includes(g) ? " ✓" : "")).join(", ") + " · danach: " + goodsText(boss.goods) + " · +" + boss.xp + " XP · +" + boss.renown + " Ruhm · kein Gold"));
      const btn = el("button", "city-buy");
      btn.type = "button";
      if (!unlocked) { btn.textContent = "Ab Stufe " + boss.level; btn.disabled = true; }
      else if (dungeonKeys < 1) { btn.textContent = "Kein Schlüssel"; btn.disabled = true; }
      else if (!runEnsurePick()) { btn.textContent = "Kein Tier"; btn.disabled = true; }
      else { btn.textContent = "Luke öffnen (1 Schlüssel)"; btn.dataset.bossFight = boss.id; btn.addEventListener("click", () => fightBoss(boss.id)); }
      li.append(art, text, btn);
      ul.append(li);
    }
    cityBody.append(ul);
  }

  function buySpecialItem(gearId) {
    const entry = P.SPECIAL_SHOP.find((e) => e.gear === gearId);
    if (!entry) return { ok: false, reason: "unknown" };
    const pr = P.xpProgress(xp);
    if (owned.gear.includes(gearId)) { setCityNote("Das hast du schon."); return { ok: false, reason: "owned" }; }
    if (pr.level < entry.level) { setCityNote("Dieses besondere Item gibt es ab Stufe " + entry.level + "."); return { ok: false, reason: "level" }; }
    if (gold < entry.gold) { setCityNote("Zu wenig Gold für dieses besondere Item."); return { ok: false, reason: "poor" }; }
    gold -= entry.gold;
    owned.gear.push(gearId);
    saveProgress();
    updateHud();
    updatePurse(true);
    if (cityOpen && cityPlace === "shop") renderCityPlace();
    setCityNote(gearNameOf(gearId) + " gekauft! Es liegt in deiner Ausrüstungs-Kiste (" + gearFxText((gearDef(gearId) || {}).fx || {}) + ").");
    redrawNow();
    return { ok: true, gear: gearId };
  }

  function renderSpecialShop() {
    if (cityHint) cityHint.textContent = "Die 10 besten Ausrüstungsitems: 4 gibt es hier ab einer bestimmten Stufe für Gold, 6 nur als Dungeon-Beute.";
    const pr = P.xpProgress(xp);
    cityBody.append(el("h3", "city-sec", "Im Laden – Gold, ab Stufe freigeschaltet"));
    const ul = el("ul", "city-items");
    for (const entry of P.specialShopItems()) {
      const def = gearDef(entry.gear);
      if (!def) continue;
      const isOwned = owned.gear.includes(entry.gear);
      const unlocked = pr.level >= entry.level;
      const li = el("li", "city-item city-item--gear" + (isOwned ? " is-owned" : "") + (unlocked ? "" : " is-locked"));
      li.dataset.item = def.id;
      li.dataset.kind = "special";
      li.dataset.price = String(entry.gold);
      const art = el("div", "city-item__art city-item__art--gear");
      const im = document.createElement("img");
      im.className = "gear-icon gear-icon--big";
      im.src = BASE + def.icon;
      im.alt = "";
      im.width = 42;
      im.height = 42;
      art.append(im);
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", def.name), el("span", "city-item__desc", def.desc));
      text.append(el("span", "city-item__for", "Besonderes Item · ab Stufe " + entry.level));
      const fxEl = el("span", "gear-fx");
      for (const sd of STAT_DEFS) {
        const v = def.fx && def.fx[sd.key];
        if (!v) continue;
        const word = GEAR_STAT_WORD[sd.key] || sd.label;
        const chip = el("b", "gear-fx__t " + (v > 0 ? "gear-fx__plus" : "gear-fx__minus"));
        chip.title = (v > 0 ? "+" : "−") + Math.abs(v) + " " + word;
        chip.setAttribute("aria-label", chip.title);
        chip.append(uiIcon(sd.icon, word), el("span", null, (v > 0 ? "+" : "−") + Math.abs(v)));
        fxEl.append(chip);
      }
      text.append(fxEl);
      const btn = el("button", "city-buy");
      btn.type = "button";
      if (isOwned) { btn.textContent = "Im Besitz ✓"; btn.disabled = true; btn.classList.add("city-buy--owned"); }
      else if (!unlocked) { btn.textContent = "Ab Stufe " + entry.level; btn.disabled = true; }
      else if (gold < entry.gold) { btn.textContent = "Zu wenig Gold"; btn.disabled = true; }
      else { btn.textContent = "Kaufen"; btn.dataset.buySpecial = def.id; btn.addEventListener("click", () => buySpecialItem(def.id)); }
      li.append(art, text, priceTag("gold", entry.gold), btn);
      ul.append(li);
    }
    cityBody.append(ul);
    cityBody.append(el("h3", "city-sec", "Nur im Dungeon – Boss-Beute"));
    const du = el("ul", "city-items");
    for (const gearId of P.DUNGEON_ONLY_GEAR) {
      const def = gearDef(gearId);
      if (!def) continue;
      const isOwned = owned.gear.includes(gearId);
      const boss = P.DUNGEON_BOSSES.find((b) => b.drops.includes(gearId));
      const li = el("li", "city-item city-item--gear" + (isOwned ? " is-owned" : " is-locked"));
      li.dataset.item = def.id;
      li.dataset.kind = "dungeon-gear";
      const art = el("div", "city-item__art city-item__art--gear");
      const im = document.createElement("img");
      im.className = "gear-icon gear-icon--big";
      im.src = BASE + def.icon;
      im.alt = "";
      im.width = 42;
      im.height = 42;
      art.append(im);
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", def.name), el("span", "city-item__desc", def.desc));
      text.append(el("span", "city-item__for", boss ? "Dungeon-Beute von " + boss.name + " (Stufe " + boss.level + ")" : "Dungeon-Beute"));
      const fxEl = el("span", "gear-fx");
      for (const sd of STAT_DEFS) {
        const v = def.fx && def.fx[sd.key];
        if (!v) continue;
        const word = GEAR_STAT_WORD[sd.key] || sd.label;
        const chip = el("b", "gear-fx__t " + (v > 0 ? "gear-fx__plus" : "gear-fx__minus"));
        chip.title = (v > 0 ? "+" : "−") + Math.abs(v) + " " + word;
        chip.setAttribute("aria-label", chip.title);
        chip.append(uiIcon(sd.icon, word), el("span", null, (v > 0 ? "+" : "−") + Math.abs(v)));
        fxEl.append(chip);
      }
      text.append(fxEl);
      const btn = el("button", "city-buy");
      btn.type = "button";
      btn.textContent = isOwned ? "Aus dem Dungeon ✓" : "Nur im Dungeon";
      btn.disabled = true;
      if (isOwned) btn.classList.add("city-buy--owned");
      li.append(art, text, btn);
      du.append(li);
    }
    cityBody.append(du);
  }

  function buyAnimal(id) {
    const meta = metaOf(id);
    if (!meta) return { ok: false, reason: "unknown" };
    if (ownedAnimals.has(id) && !removedIds.has(id)) { setCityNote(meta.name + " ist schon auf dem Hof."); return { ok: false, reason: "owned" }; }
    const price = P.animalPrice(meta);
    if (gold < price) { setCityNote("Zu wenig Gold – " + meta.name + " kostet " + P.fmt(price) + " Gold."); return { ok: false, reason: "poor" }; }
    gold -= price;
    removedIds.delete(id);
    saveRemovedIds();
    ownedAnimals.add(id);
    const goPen = rosterCount() >= rosterMax;
    if (goPen) { if (!penIds.includes(id)) penIds.push(id); }
    else penIds = penIds.filter((x) => x !== id);
    const a = spawnAnimal(meta);
    if (goPen) { placeInPen(a, true); const s = penSpot(a); const mid = (s.lo + s.hi) / 2; a.x = mid; a.penTX = a.x; }
    saveProgress();
    updateHud();
    updatePurse(true);
    if (cityOpen && cityPlace === "tiere") renderCityPlace();
    setCityNote(meta.name + " gekauft für " + P.fmt(price) + " Gold! " + (goPen ? "Der Hof ist voll, darum wohnt es im Stallgehege." : "Es läuft jetzt auf dem Hof."));
    redrawNow();
    return { ok: true, animal: id, price, inPen: goPen };
  }

  function renderAnimalShop() {
    if (cityHint) cityHint.textContent = "Jedes Tier ist jederzeit frei kaufbar – bezahlt wird mit Gold vom Goldkonto (nur aus Runs). Häufig 600, selten 1.800, episch 5.000, legendär 12.000 Gold.";
    const info = el("p", "lt-hint", "Auf dem Hof: " + rosterCount() + "/" + rosterMax + " · im Stallgehege: " + penIds.length + ". Ist der Hof voll, zieht ein neues Tier automatisch ins Gehege. Dein Goldkonto: " + P.fmt(gold) + ".");
    cityBody.append(info);
    const ul = el("ul", "city-items lt-animals");
    for (const meta of manifest.animals) {
      if (meta.discovery) continue; // Runde 55: Entdeckungstiere gibt es nicht im Laden
      const ownedNow = ownedAnimals.has(meta.id) && !removedIds.has(meta.id);
      const wasRemoved = ownedAnimals.has(meta.id) && removedIds.has(meta.id);
      const price = P.animalPrice(meta);
      const li = el("li", "city-item lt-animal" + (ownedNow ? " is-owned" : ""));
      li.dataset.item = meta.id;
      li.dataset.kind = "animal";
      li.dataset.price = String(price);
      const art = el("div", "city-item__art");
      const cv = document.createElement("canvas");
      art.append(cv);
      makeCityCard(cv, meta);
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", meta.name + " · " + (P.RARITY_NAME[meta.rarity] || meta.rarityLabel || "")));
      text.append(el("span", "city-item__desc", meta.note));
      text.append(el("span", "city-item__for", "Produkt: " + ((productOf(meta.id) || {}).name || "–") + " · Kraft " + P.combatPower(meta.stats, 1)));
      const btn = el("button", "city-buy");
      btn.type = "button";
      if (ownedNow) { btn.textContent = "Im Besitz ✓"; btn.disabled = true; btn.classList.add("city-buy--owned"); }
      else if (wasRemoved) { btn.textContent = "Zurückholen"; btn.dataset.buyAnimal = meta.id; btn.addEventListener("click", () => { if (restoreAnimal(meta.id)) { saveProgress(); updateHud(); if (cityOpen && cityPlace === "tiere") renderCityPlace(); setCityNote(meta.name + " ist zurück auf dem Hof."); redrawNow(); } }); }
      else if (gold < price) { btn.textContent = "Zu wenig Gold"; btn.disabled = true; }
      else { btn.textContent = "Kaufen"; btn.dataset.buyAnimal = meta.id; btn.addEventListener("click", () => buyAnimal(meta.id)); }
      li.append(art, text, priceTag("gold", price), btn);
      ul.append(li);
    }
    cityBody.append(ul);
  }

  // Runde 40: Tauschstand – Ware gegen Ware, niemals Gold.
  function deliverOrder(slot, useSub) {
    const idx = Math.max(0, Math.min(2, slot | 0));
    const ord = P.orderFor(orders[idx]);
    const product = useSub ? ord.subProduct : ord.product;
    const qty = ord.qty;
    const rewardProduct = ord.rewardProduct;
    const rewardQty = useSub ? ord.subRewardQty : ord.rewardQty;
    if ((resources[product] || 0) < qty) {
      setCityNote("Zu wenig " + P.productName(product) + " für diesen Tausch.");
      return { ok: false, reason: "stock" };
    }
    resources[product] -= qty;
    resources[rewardProduct] = (resources[rewardProduct] || 0) + rewardQty;
    orders[idx] = orderNext;
    orderNext += 1;
    ordersDone += 1;
    const xpRes = grantXp(useSub ? 8 : 20);
    saveProgress();
    updateHud();
    updatePurse(true);
    if (cityOpen && cityPlace === "markt") renderCityPlace();
    setCityNote("Getauscht: " + qty + " " + P.productName(product) + (useSub ? " als Ersatzware" : "") + " → +" + P.fmt(rewardQty) + " " + P.productName(rewardProduct) + "." + levelNote(xpRes));
    redrawNow();
    return { ok: true, product, qty, rewardProduct, rewardQty, usedSub: !!useSub };
  }

  function tradeGoods(offerId) {
    const res = P.applyTrade(offerId);
    if (!res.ok) { setCityNote(res.text); return res; }
    if ((resources[res.giveProduct] || 0) < res.giveQty) {
      setCityNote("Zu wenig " + P.productName(res.giveProduct) + " für dieses Tauschangebot.");
      return { ok: false, reason: "stock" };
    }
    resources[res.giveProduct] -= res.giveQty;
    resources[res.getProduct] = (resources[res.getProduct] || 0) + res.getQty;
    saveProgress();
    updateHud();
    updatePurse(true);
    if (cityOpen && cityPlace === "markt") renderCityPlace();
    setCityNote("Getauscht: " + res.giveQty + " " + P.productName(res.giveProduct) + " → +" + res.getQty + " " + P.productName(res.getProduct) + ".");
    redrawNow();
    return res;
  }

  function renderMarkt() {
    if (cityHint) cityHint.textContent = "Tauschstand: Tausche Tier-Produkte gegen andere Waren – hier gibt es kein Gold. Kundenaufträge geben eine andere Ware; Ersatzware (Eier, bei Eier-Aufträgen Milch) gibt nur ein Fünftel davon.";
    const info = el("p", "lt-hint", "Goldkonto (Stadtbank): " + P.fmt(gold) + " · Erfüllte Tausch-Aufträge: " + ordersDone + ". Goldmünzen bekommst du nur in den Roguelite-Runs; sie liegen auf dem Goldkonto in der Stadt.");
    cityBody.append(info);
    cityBody.append(el("h3", "city-sec", "Kundenaufträge (Ware gegen Ware)"));
    const ol = el("ul", "city-items lt-orders");
    orders.forEach((seed, slot) => {
      const ord = P.orderFor(seed);
      const have = resources[ord.product] || 0;
      const haveSub = resources[ord.subProduct] || 0;
      const li = el("li", "city-item lt-order");
      li.dataset.order = String(slot);
      li.dataset.product = ord.product;
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", "Auftrag: " + ord.title + " → " + ord.rewardTitle));
      text.append(el("span", "city-item__desc", "Der Kunde tauscht " + ord.rewardTitle + " gegen " + ord.title + ". Im Lager: " + P.fmt(have) + " " + P.productName(ord.product) + "."));
      const subPct = Math.round(P.SUBSTITUTE_RATE * 100);
      text.append(el("span", "lt-desc", "Ohne die Ware: Ersatzware " + ord.subTitle + " → nur " + ord.subRewardTitle + " (" + subPct + " %). Im Lager: " + P.fmt(haveSub) + "."));
      const btn = el("button", "city-buy");
      btn.type = "button";
      btn.dataset.deliver = String(slot);
      if (have < ord.qty) { btn.textContent = "Zu wenig " + P.productName(ord.product); btn.disabled = true; }
      else { btn.textContent = "Tauschen: " + ord.title + " → " + ord.rewardTitle; btn.addEventListener("click", () => deliverOrder(slot, false)); }
      const sub = el("button", "city-buy lt-sub");
      sub.type = "button";
      sub.dataset.deliverSub = String(slot);
      if (haveSub < ord.qty) { sub.textContent = "Ersatz: zu wenig " + P.productName(ord.subProduct); sub.disabled = true; }
      else { sub.textContent = "Ersatz: " + ord.subTitle + " → " + ord.subRewardTitle; sub.addEventListener("click", () => deliverOrder(slot, true)); }
      li.append(text, btn, sub);
      ol.append(li);
    });
    cityBody.append(ol);
    cityBody.append(el("h3", "city-sec", "Tauschbörse (feste Angebote)"));
    const ul = el("ul", "city-items lt-goods");
    for (const t of P.TRADES) {
      const stock = resources[t.give] || 0;
      const li = el("li", "city-item lt-good lt-trade" + (stock >= t.giveQty ? "" : " is-locked"));
      li.dataset.trade = t.id;
      const giveDef = prodDefs.find((p) => p.id === t.give) || {};
      const getDef = prodDefs.find((p) => p.id === t.get) || {};
      const art = el("div", "city-item__art lt-good__art lt-trade__art");
      const im = document.createElement("img");
      im.src = BASE + (giveDef.icon || "");
      im.alt = "";
      im.width = 28;
      im.height = 28;
      const imGet = document.createElement("img");
      imGet.src = BASE + (getDef.icon || "");
      imGet.alt = "";
      imGet.width = 28;
      imGet.height = 28;
      art.append(im, el("span", "lt-trade__arrow", "→"), imGet);
      const text = el("div", "city-item__text");
      text.append(el("span", "city-item__name", t.title));
      text.append(el("span", "city-item__desc", "Im Lager: " + P.fmt(stock) + " " + P.productName(t.give) + " · Tauschwert " + P.fmt(t.giveValue) + " → " + P.fmt(t.getValue) + " (nur Waren)."));
      const btn = el("button", "city-buy lt-sell");
      btn.type = "button";
      btn.dataset.tradeBtn = t.id;
      btn.disabled = stock < t.giveQty;
      btn.textContent = stock < t.giveQty ? "Zu wenig " + P.productName(t.give) : "Tauschen";
      btn.addEventListener("click", () => tradeGoods(t.id));
      li.append(art, text, btn);
      ul.append(li);
    }
    cityBody.append(ul);
  }

  function exchangeRenownGoods(times) {
    const r = P.exchangeRenown(runRecord.renown, times || 1);
    if (!r.ok) { setCityNote("Nicht genug Ruhm für den Umtausch (" + P.RENOWN_EXCHANGE.renown + " Ruhm nötig)."); return { ok: false, reason: "renown" }; }
    runRecord.renown -= r.renownUsed;
    addGoodsToStock(r.goodsGain);
    saveRunRecord();
    saveProgress();
    updateHud();
    updatePurse(true);
    if (cityOpen && cityPlace === "townhall") renderCityPlace();
    setCityNote("Ruhm eingetauscht: " + r.renownUsed + " Ruhm → +" + goodsText(r.goodsGain) + ". Kein Gold – der Umtausch ist nur im Rathaus, nicht in der Arena.");
    redrawNow();
    return { ok: true, renownUsed: r.renownUsed, goodsGain: r.goodsGain, count: r.count };
  }

  function renderCityPlace() {
    const spot = cityHotspot(cityPlace);
    if (!spot || !cityBody) return;
    if (cityTitle) cityTitle.textContent = spot.name;
    const placeIco = document.getElementById("city-place-ico");
    if (placeIco) {
      const icoMap = { townhall: "townhall", arena: "arena", shop: "shop", saddler: "saddler", eggs: "eggs", tiere: "tiere", dungeon: "dungeon" };
      placeIco.src = BASE + "icon-city-" + (icoMap[cityPlace] || "townhall") + ".png";
    }
    cityBody.textContent = "";
    cityCards = [];
    const pages = cityPagesFor(cityPlace);
    if (pages.length) {
      if (cityPage >= pages.length) cityPage = 0;
      renderShopTabs();
    } else if (shopTabs) {
      shopTabs.hidden = true;
      shopTabs.textContent = "";
    }
    const pg = pages.length ? pages[cityPage].id : null;
    if (cityPlace === "townhall") renderTownhall();
    else if (cityPlace === "arena") renderArena();
    else if (cityPlace === "shop") { if (pg === "deco") renderDecoShop(); else if (pg === "special") renderSpecialShop(); else renderShop("skins", "shop"); }
    else if (cityPlace === "saddler") renderShop("gear", "saddler");
    else if (cityPlace === "eggs") { if (pg === "breeder") renderBreederPage(); else renderShop("eggs", "eggs"); }
    else if (cityPlace === "markt") renderMarkt();
    else if (cityPlace === "tiere") renderAnimalShop();
    else if (cityPlace === "dungeon") renderDungeon();
    renderCityPurse();
    const dlg = cityModal ? cityModal.querySelector(".modal__dialog") : null;
    if (dlg) dlg.scrollTop = 0;
  }

  function openCityPlace(id) {
    if (!ready || sceneMode !== "city" || !cityModal) return false;
    if (id === "markt") return false; // Runde 42: Tauschstand ist raus
    if (houseOpen) closeHouseMenu(true);
    if (incubatorModalOpen) closeIncubator(true);
    const spot = cityHotspot(id);
    if (!spot) return false;
    if (npcDialog) closeNpcDialog();
    clearCityHover();
    if (cityPlace !== id) cityPage = 0;
    if (modalOpen) closeBookSilent();
    if (petOpen) {
      petOpen = false;
      petModal.hidden = true;
      currentPetId = null;
    }
    if (debugOpen) {
      debugOpen = false;
      debugModal.hidden = true;
    }
    if (workOpen) closeWorkSilent();
    if (penOpen) closePenSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    cityPlace = id;
    cityOpen = true;
    cityHoverDoor = null; // Runde 14: offene Tür schließt mit dem Fenster
    if (id === "eggs") playDoorBell(); // Runde 14: Klingel beim Betreten des Eierladens
    cityModal.hidden = false;
    setCityNote("");
    renderCityPlace();
    syncBodyLock();
    if (cityCloseBtn) cityCloseBtn.focus({ preventScroll: true });
    return true;
  }

  function closeCityPlace(silent) {
    if (!cityOpen) return;
    cityOpen = false;
    cityPlace = null;
    cityCards = [];
    if (cityModal) cityModal.hidden = true;
    syncBodyLock();
    if (!silent && cityHome) cityHome.focus({ preventScroll: true });
  }

  function buyCityItem(kind, id) {
    if (!cityOpen) return { ok: false, reason: "closed" };
    if (kind === "saddles") kind = "gear";
    const expect = kind === "skins" || kind === "decos" ? "shop" : kind === "gear" ? "saddler" : kind === "eggs" ? "eggs" : null;
    if (cityPlace !== expect) return { ok: false, reason: "place" };
    const items = cityCatalogue()[kind] || [];
    const item = items.find((d) => d.id === id);
    if (!item) return { ok: false, reason: "unknown" };
    if (kind === "gear" && DUNGEON_ONLY_GEAR_SET.has(id)) {
      setCityNote("Diesen Artikel gibt es nur als Dungeon-Beute.");
      return { ok: false, reason: "dungeon" };
    }
    if (kind !== "decos" && owned[kind].includes(id)) {
      setCityNote("Das hast du schon.");
      return { ok: false, reason: "owned" };
    }
    const useGold = kind === "gear" || kind === "eggs";
    const cost = kind === "gear" ? P.gearGoldPrice(item) : kind === "eggs" ? P.eggGoldPrice(item) : item.price;
    const purse = useGold ? gold : gemsWallet;
    if (purse < cost) {
      setCityNote(useGold ? "Zu wenig Gold auf dem Goldkonto – Goldmünzen gibt es nur in den Roguelite-Runs." : "Zu wenig Edelsteine – sammle erst mehr bei den Hasen oder besieg Bosse im Wildpfad-Run.");
      return { ok: false, reason: "poor" };
    }
    if (useGold) gold -= cost; else { gemsWallet -= cost; gemsSpent += cost; }
    owned[kind].push(id);
    saveProgress();
    updateHud();
    let extra = "";
    if (kind === "eggs") extra = incubator.owned ? " Das Ei liegt in deinem Korb und wandert in den Brutkasten." : " Das Ei liegt in deinem Korb. Mit einem Brutkasten (Seite „Brutkasten“) brütet es auf dem Hof aus.";
    else if (kind === "skins") {
      const meta = metaOf(item.animal);
      extra = meta ? " " + meta.name + " trägt jetzt den neuen Skin." : "";
    } else if (kind === "gear") {
      extra = " Es liegt jetzt in deiner Ausrüstungs-Kiste. Im Tier-Fenster ziehst du es auf ein Tier (" + gearFxText(item.fx) + ").";
    } else if (kind === "decos") {
      extra = " Es liegt jetzt in der Deko-Kiste auf dem Hof.";
    }
    renderCityPlace();
    updatePurse(true);
    setCityNote(item.name + " gekauft!" + extra);
    redrawNow();
    return { ok: true, item };
  }

  /* ---------- Truck-Fahrt (Hof <-> Stadt) ---------- */
  const TRAVEL_SKY = [
    [0, "#7ba9cf"], [30, "#8fb9d8"], [58, "#aecde0"], [82, "#cfe0e8"], [102, "#e6eef0"], [120, "#eef3f1"],
  ];
  function wrapMod(a, n) {
    return ((a % n) + n) % n;
  }

  // Runde 34: Motorengeräusch über MoosMusic (eigener Soundeffekt-Loop)
  function syncEngine(on) {
    const M = musicApi();
    if (!M) return;
    try {
      if (on) {
        if (M.startEngine) M.startEngine();
        if (M.setEngineLevel) M.setEngineLevel(0.4);
      } else if (M.stopEngine) {
        M.stopEngine();
      }
    } catch (err) { /* Der Motor ist optional – die Fahrt geht auch ohne Ton. */ }
  }
  function syncEngineLevel(level) {
    const M = musicApi();
    if (!M || !M.setEngineLevel) return;
    try { M.setEngineLevel(level); } catch (err) { /* still */ }
  }

  function startDrive(to) {
    if (!ready || drive.active) return false;
    if (houseOpen) closeHouseMenu(true);
    if (to === "city" && sceneMode !== "farm") return false;
    if (to === "farm" && sceneMode !== "city") return false;
    if (npcDialog) closeNpcDialog();
    clearCityHover();
    if (cityOpen) closeCityPlace(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) {
      petOpen = false;
      petModal.hidden = true;
      currentPetId = null;
    }
    if (debugOpen) {
      debugOpen = false;
      debugModal.hidden = true;
    }
    if (workOpen) closeWorkSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    // Runde 21: Voegel, die gerade fliegen oder sitzen, bleiben beim Fahrtwechsel zurueck
    birds.length = 0;
    perched.length = 0;
    farFlocks.length = 0;
    drive.active = true;
    drive.to = to;
    drive.t = 0;
    drive.dur = to === "city" ? 4.2 : 2.8;
    sceneMode = "drive";
    syncMusicArea();
    syncEngine(true);
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    wildGateHovered = false;
    cityHoverDoor = null;
    dragGesture = null;
    canvas.style.cursor = "pointer";
    if (areaUi) areaUi.hidden = true;
    if (cityUi) cityUi.hidden = true;
    if (wildUi) wildUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
    if (travelEl) {
      travelEl.hidden = false;
      travelEl.classList.toggle("travel--back", to === "farm");
    }
    if (travelTitle) travelTitle.textContent = to === "city" ? "Unterwegs nach Moosstadt …" : "Zurück nach Mooswinkel …";
    if (hubTitle) hubTitle.textContent = to === "city" ? "Unterwegs nach Moosstadt" : "Zurück zum Hof";
    syncBodyLock();
    redrawNow();
    return true;
  }

  function updateDrive(dt) {
    if (!drive.active) return;
    drive.t += dt;
    const prog = Math.min(1, drive.t / drive.dur);
    // Runde 34: Motor dreht beim Anfahren hoch und geht kurz vor der Ankunft etwas zurück
    const rev = Math.sin(Math.min(1, prog * 3) * Math.PI / 2);
    const rollOut = Math.max(0, (prog - 0.72) / 0.28);
    syncEngineLevel(0.32 + 0.4 * rev - 0.22 * rollOut);
    if (drive.t >= drive.dur) finishDrive();
  }

  function finishDrive() {
    if (!drive.active) return;
    const to = drive.to;
    drive.active = false;
    drive.t = 0;
    if (travelEl) travelEl.hidden = true;
    syncEngine(false);
    if (to === "city") enterCity();
    else arriveFarm();
  }

  function skipDrive() {
    if (!drive.active) return false;
    drive.t = drive.dur;
    finishDrive();
    redrawNow();
    return true;
  }

  function enterCity() {
    sceneMode = "city";
    syncMusicArea();
    cityFlash = 0.45;
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    wildGateHovered = false;
    cityHoverDoor = null;
    canvas.style.cursor = "default";
    if (cityUi) cityUi.hidden = false;
    if (areaUi) areaUi.hidden = true;
    if (wildUi) wildUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
    if (hubTitle) hubTitle.textContent = "Moosstadt – die Stadt";
    updatePurse(false);
    syncBodyLock();
    redrawNow();
  }

  function arriveFarm() {
    sceneMode = "farm";
    syncMusicArea();
    cityFlash = 0.35;
    cityHoverDoor = null;
    wildGateHovered = false;
    if (cityUi) cityUi.hidden = true;
    if (wildUi) wildUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
    if (hubTitle) hubTitle.textContent = "Der Hof – animiert";
    canvas.style.cursor = "default";
    updatePurse(false);
    syncBodyLock();
    redrawNow();
  }

  function leaveCity() {
    if (sceneMode !== "city") return;
    if (cityOpen) closeCityPlace(true);
    startDrive("farm");
  }

  /* ---------- Runde 14: Stadtleben, Türen, Klingel, geparkter Truck (Laufzeit) ---------- */
  let cityTime = 0;
  let cityHoverDoor = null;
  let cityHoverBuilding = null; // Runde 42: Gebäude unter dem Zeiger (weiße Umrandung + offene Tür)
  let cityNpcHover = null;      // Runde 42: NPC unter dem Zeiger
  let bellPlays = 0;
  let cityOutlines = {};        // Runde 42: weiße Hover-Outlines (aus dem Manifest geladen)
  let npcDialog = null;         // Runde 42: offener NPC-Dialog (id) oder null
  let npcDialogOpenedAt = 0;
  let cityClouds = null;        // Runde 42: ziehende Wolken am Himmel
  let truckSil = null;          // Runde 42: weiße Truck-Silhouette für die Umrandung
  // Runde 42: Szenenmaße der neuen Stadt (tools/pixel-city.mjs → Manifest scene.city.scene),
  // mit Rückfall auf die zuletzt abgestimmten Werte, damit die App auch ohne Manifest-Update läuft.
  const CITY_SCENE_FALLBACK = {
    lake: { cx: 284, cy: 114, rx: 64, ry: 15, benches: [{ x: 238, y: 132 }, { x: 330, y: 132 }] },
    clock: { x: 124, y: 116, r: 10 },
    flag: { x: 124, y: 42, w: 20, h: 12 },
    doors: {
      townhall: { x0: 110, y0: 188, x1: 138, y1: 236, arch: true, archCy: 200, archRy: 12 },
      arena: { x0: 416, y0: 188, x1: 444, y1: 232, arch: true, archCy: 200, archRy: 12 },
      shop: { x0: 553, y0: 196, x1: 566, y1: 222, arch: false },
      saddler: { x0: 48, y0: 287, x1: 63, y1: 317, arch: false },
      eggs: { x0: 567, y0: 289, x1: 582, y1: 322, arch: true, archCy: 293, archRy: 4 },
      tierladen: { x0: 268, y0: 236, x1: 282, y1: 250, arch: false },
    },
    npcs: { speaker: { x: 206, y: 265 }, saddler: { x: 124, y: 332 }, fighter: { x: 412, y: 272 } },
    truck: { cx: 388, groundY: 352 },
    manhole: { x: 312, y: 344, rx: 13, ry: 5 },
    hotspots: {
      townhall: { x: 46, y: 36, w: 158, h: 224 },
      arena: { x: 350, y: 122, w: 160, h: 126 },
      shop: { x: 496, y: 132, w: 108, h: 98 },
      saddler: { x: 4, y: 226, w: 110, h: 104 },
      eggs: { x: 530, y: 218, w: 94, h: 120 },
      tiere: { x: 216, y: 192, w: 86, h: 68 },
      dungeon: { x: 272, y: 285, w: 66, h: 32 },
      home: { x: 334, y: 300, w: 110, h: 60 },
    },
  };
  const CITY_FALLBACK_NAMES = { townhall: "Rathaus", arena: "Arena", shop: "Laden", saddler: "Ausstatter", eggs: "Eierladen", tiere: "Tierladen", dungeon: "Dungeon-Luke", home: "Zurück zum Hof" };
  let citySceneCache = null;
  function resetCityScene() { citySceneCache = null; }
  function cityScene() {
    if (citySceneCache) return citySceneCache;
    const fb = CITY_SCENE_FALLBACK, src = (cityInfo && cityInfo.scene) || {};
    const merge = (a, b) => Object.assign({}, a, b || {});
    const out = {
      lake: merge(fb.lake, src.lake),
      clock: merge(fb.clock, src.clock),
      flag: merge(fb.flag, src.flag),
      doors: {},
      npcs: {
        speaker: merge(fb.npcs.speaker, src.npcs && src.npcs.speaker),
        saddler: merge(fb.npcs.saddler, src.npcs && src.npcs.saddler),
        fighter: merge(fb.npcs.fighter, src.npcs && src.npcs.fighter),
      },
      truck: merge(fb.truck, src.truck),
      manhole: merge(fb.manhole, src.manhole),
      hotspots: merge(fb.hotspots, src.hotspots),
    };
    if (src.lake && Array.isArray(src.lake.benches) && src.lake.benches.length >= 2) out.lake.benches = src.lake.benches;
    for (const k of Object.keys(fb.doors)) out.doors[k] = merge(fb.doors[k], src.doors && src.doors[k]);
    citySceneCache = out;
    return out;
  }
  function cityDoor(id) {
    const d = cityScene().doors[id];
    return d && typeof d.x0 === "number" ? d : null;
  }

  /* ---------- Runde 42: die drei Haupt-NPCs (nur Redner, Ausstatterin, Arena-Kämpfer) ---------- */
  const NPC_DATA = {
    speaker: { id: "speaker", name: "Bürgermeister Aldo", role: "Rathaus Moosstadt", text: "Willkommen in Moosstadt! Ich halte gerade eine Rede – schau dich ruhig in der Stadt um.", quest: null },
    saddler: { id: "saddler", name: "Lena", role: "Ausstatterin", text: "Hallo! Ich sattle gerade das Pferd. Im Ausstatter nebenan findest du Hüte, Umhänge und Pflegezeug für deine Tiere.", quest: null },
    fighter: { id: "fighter", name: "Ritter Falk", role: "Arena-Kämpfer", text: "Meine Klinge ist scharf! Bald habe ich eine Aufgabe für dich – dann gibt es hier einen echten Auftrag.", quest: null },
  };
  // Klickflächen in Szenenkoordinaten (großzügig, damit die Figuren mit Maus und Finger gut treffen)
  const NPC_HITS = {
    speaker: { x0: 188, y0: 208, x1: 224, y1: 268 },
    saddler: { x0: 111, y0: 276, x1: 142, y1: 334 },
    fighter: { x0: 398, y0: 214, x1: 444, y1: 275 },
  };
  function npcAt(x, y) {
    for (const id of ["fighter", "saddler", "speaker"]) {
      const b = NPC_HITS[id];
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return id;
    }
    return null;
  }
  function npcList() {
    const s = cityScene().npcs;
    return ["speaker", "saddler", "fighter"].map((id) => ({
      id, name: NPC_DATA[id].name, role: NPC_DATA[id].role, text: NPC_DATA[id].text,
      x: s[id].x, y: s[id].y, box: Object.assign({}, NPC_HITS[id]),
    }));
  }
  function setCityHoverBuilding(id) {
    id = id || null;
    if (id === "markt") id = null;
    if (cityHoverBuilding === id) return;
    cityHoverBuilding = id;
    cityHoverDoor = id && cityDoor(id) ? id : null;
    redrawNow();
  }
  function setCityNpcHover(id) {
    id = id && NPC_DATA[id] ? id : null;
    if (cityNpcHover === id) return;
    cityNpcHover = id;
    if (cityUi) cityUi.classList.toggle("is-npc-hover", !!id);
    if (id) { cityHoverBuilding = null; cityHoverDoor = null; }
    redrawNow();
  }
  function clearCityHover() {
    let changed = false;
    if (canvas && canvas.style.cursor === "pointer") canvas.style.cursor = "default";
    if (cityNpcHover) { cityNpcHover = null; if (cityUi) cityUi.classList.remove("is-npc-hover"); changed = true; }
    if (cityHoverBuilding) { cityHoverBuilding = null; cityHoverDoor = null; changed = true; }
    if (changed) redrawNow();
  }
  function npcSetHoverFromPoint(x, y) { const id = npcAt(x, y); setCityNpcHover(id); return id; }
  // Runde 42: Hover-/Klick-Verdrahtung für NPCs, Dialog und Stadt-Hotspots (einmalig, robust bei fehlendem Markup)
  function initCityUiExtras() {
    const sv = document.getElementById("stage-view");
    if (sv && !sv.dataset.cityHoverBound) {
      sv.dataset.cityHoverBound = "1";
      sv.addEventListener("pointermove", onCityPointerMove, true);
      sv.addEventListener("pointerleave", clearCityHover, true);
      sv.addEventListener("click", (ev) => {
        if (sceneMode !== "city" || cityOpen || drive.active) return;
        const sp = cityPointerScene(ev);
        if (!sp) return;
        // Runde 49: Klick auf ein Kind lässt es ausrutschen und hinfallen
        const kid = kidAt(sp.x, sp.y);
        if (kid >= 0) {
          ev.preventDefault();
          ev.stopPropagation();
          slipCityKid(kid);
          return;
        }
        const id = npcAt(sp.x, sp.y);
        if (!id) return;
        ev.preventDefault();
        ev.stopPropagation();
        openNpcDialog(id);
      }, true);
    }
    const dlg = document.getElementById("npc-dialog");
    if (dlg && !dlg.dataset.npcBound) {
      dlg.dataset.npcBound = "1";
      const ok = document.getElementById("npc-dialog-ok");
      if (ok) ok.addEventListener("click", closeNpcDialog);
      const cl = document.getElementById("npc-dialog-close");
      if (cl) cl.addEventListener("click", closeNpcDialog);
    }
    if (!initCityUiExtras._docBound) {
      initCityUiExtras._docBound = true;
      document.addEventListener("click", (ev) => {
        if (!npcDialog) return;
        const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        if (now - npcDialogOpenedAt < 260) return;
        const t = ev.target;
        if (t instanceof Element && t.closest("#npc-dialog")) return;
        closeNpcDialog();
      });
    }
    // Truck-Klickfläche an den neuen Parkplatz anpassen (überstimmt alte CSS-Werte)
    if (cityHome) {
      const h = cityScene().hotspots.home;
      if (h) {
        cityHome.style.left = ((h.x / SW) * 100).toFixed(2) + "%";
        cityHome.style.top = ((h.y / SH) * 100).toFixed(2) + "%";
        cityHome.style.width = ((h.w / SW) * 100).toFixed(2) + "%";
        cityHome.style.height = ((h.h / SH) * 100).toFixed(2) + "%";
        cityHome.style.bottom = "auto";
      }
    }
    resetCityScene();
  }

  function npcDom(id) { return document.getElementById(id); }
  function openNpcDialog(id) {
    const n = NPC_DATA[id];
    if (!n) return false;
    if (sceneMode !== "city" || drive.active) return false;
    const dlg = npcDom("npc-dialog");
    if (!dlg) return false;
    if (cityOpen) closeCityPlace(true);
    if (cityNpcHover) { cityNpcHover = null; if (cityUi) cityUi.classList.remove("is-npc-hover"); }
    if (cityHoverBuilding) { cityHoverBuilding = null; cityHoverDoor = null; }
    npcDialog = id;
    npcDialogOpenedAt = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    // Runde 55: Beim Bürgermeister mitzählen – nach drei Gesprächen zeigt sich die Eule
    if (id === "speaker") {
      speakerTalks += 1;
      for (const found of P.discoveryUnlocks("npcSpeakerTalk", speakerTalks)) discoverAnimal(found, "NPC");
      saveProgress();
    }
    const role = npcDom("npc-dialog-role"), name = npcDom("npc-dialog-name"), text = npcDom("npc-dialog-text"), quest = npcDom("npc-dialog-quest");
    if (role) role.textContent = n.role;
    if (name) name.textContent = n.name;
    if (text) text.textContent = id === "speaker" && hasAnimal("owl") ? n.text + " Übrigens: Die Eule auf dem Rathausgiebel mag dich – sie hat es mir heute Morgen verraten." : n.text;
    if (quest) {
      const q = n.quest && (n.quest.title || n.quest.text) ? n.quest : null;
      if (q) { quest.textContent = (q.title ? q.title + ": " : "") + (q.text || ""); quest.hidden = false; }
      else { quest.textContent = ""; quest.hidden = true; }
    }
    dlg.hidden = false;
    dlg.classList.add("is-open");
    drawNpcPortrait();
    const ok = npcDom("npc-dialog-ok");
    if (ok && typeof ok.focus === "function") { try { ok.focus({ preventScroll: true }); } catch (err) { ok.focus(); } }
    redrawNow();
    return true;
  }
  function closeNpcDialog() {
    if (!npcDialog) return false;
    npcDialog = null;
    const dlg = npcDom("npc-dialog");
    if (dlg) { dlg.hidden = true; dlg.classList.remove("is-open"); }
    const pc = npcDom("npc-dialog-portrait");
    if (pc && pc.getContext) { const g = pc.getContext("2d"); g.clearRect(0, 0, pc.width, pc.height); }
    redrawNow();
    return true;
  }

  /* ---------- Runde 42: Feinpixel-Sprites (1 Feinpixel = 0,5 Szenenpixel) für NPCs, Pferd, Porträt ---------- */
  const FINE = 0.5;
  const NPC_SPRITES = {
    speaker: { w: 80, h: 116, fx: 38, fy: 112 },
    saddler: { w: 80, h: 116, fx: 36, fy: 112 },
    fighter: { w: 124, h: 134, fx: 48, fy: 122 },
  };
  const HORSE_SPRITE = { w: 148, h: 122 };
  const npcSpriteCache = {};
  function makeFineSprite(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    return { c, g, w, h };
  }
  function ensureNpcSprite(id) {
    let s = npcSpriteCache[id];
    if (s) return s;
    const def = NPC_SPRITES[id];
    const base = makeFineSprite(def.w, def.h);
    s = npcSpriteCache[id] = { base, fx: def.fx, fy: def.fy, sil: null, disp: null };
    return s;
  }
  let horseSpriteCache = null;
  function ensureHorseSprite() {
    if (!horseSpriteCache) horseSpriteCache = { base: makeFineSprite(HORSE_SPRITE.w, HORSE_SPRITE.h), sil: null, disp: null };
    return horseSpriteCache;
  }
  function fx(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function fxLine(g, x0, y0, x1, y1, th, col) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      fx(g, x0 + (x1 - x0) * t - th / 2, y0 + (y1 - y0) * t - th / 2, th, th, col);
    }
  }
  function fxEll(g, cx, cy, rx, ry, col) {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  function silhouetteCanvas(src, color) {
    const c = document.createElement("canvas");
    c.width = src.width; c.height = src.height;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  // dunkler Umriss (1 Feinpixel) um das Sprite, wie bei den Tieren
  function compositeOutlined(src, sil, pad) {
    const w = src.width + pad * 2, h = src.height + pad * 2;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    for (let dy = -pad; dy <= pad; dy++) {
      for (let dx = -pad; dx <= pad; dx++) {
        if (!dx && !dy) continue;
        g.drawImage(sil, pad + dx, pad + dy);
      }
    }
    g.drawImage(src, pad, pad);
    return c;
  }
  const NPC_OUTLINE_OFFSETS = [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, -2], [-2, 2], [2, 2], [-2, -1], [-2, 1], [2, -1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2]];
  // zeichnet ein Feinsprite (mit dunklem Umriss) an Szenenkoordinate (left, top); optional mit weißer Hover-Umrandung
  function drawFineSprite(targetCtx, base, sil, disp, left, top, hoverAlpha) {
    const S = SCALE;
    const fw = FINE * S;
    const dw = base.w * fw, dh = base.h * fw;
    const x = left * S, y = top * S;
    targetCtx.save();
    targetCtx.imageSmoothingEnabled = false;
    if (hoverAlpha) {
      targetCtx.globalAlpha = hoverAlpha;
      for (const o of NPC_OUTLINE_OFFSETS) targetCtx.drawImage(sil, x + o[0] * fw, y + o[1] * fw, dw, dh);
      targetCtx.globalAlpha = 1;
    }
    targetCtx.drawImage(disp, x - fw, y - fw, dw + fw * 2, dh + fw * 2);
    targetCtx.restore();
  }

  /* ---------- Runde 42: Geräusche für Hund und Katze (gedrosselt, leise über MoosMusic) ---------- */
  const petSoundAt = { dog: -99, cat: -99 };
  function petPlaySound(kind, chance) {
    if (chance !== undefined && Math.random() > chance) return false;
    const gap = kind === "dog" ? 22 : 24;
    if (cityTime - petSoundAt[kind] < gap) return false;
    const M = window.MoosMusic;
    if (!M || !M.ambient) return false;
    try {
      const ok = M.ambient(kind);
      if (ok) petSoundAt[kind] = cityTime;
      return !!ok;
    } catch (err) { return false; }
  }

  // Runde 49: Keine Schlittschuhläufer mehr auf dem See. Zwei Kinder laufen auf dem Platz vor der Arena
  // umher; ein Klick lässt sie ausrutschen, hinfallen und kurz benommen sitzen.
  const CITY_KIDS = [
    { name: "Mila", coat: "#e6bb58", coatD: "#b98d3e", coatHi: "#f6d680", hat: "#c7584b", hatD: "#9c4036", scarf: "#fff6e2", hair: "#7a4a2c",
      x0: 352, x1: 392, y: 293.5, dir: 1, speed: 19, x: 364, pause: 0, walkT: 0, slipT: -1, fromX: 0, slideDir: 1, slideA: 0, slipCool: 0, turn: 0 },
    { name: "Fritz", coat: "#9a78c8", coatD: "#7352a0", coatHi: "#b79be0", hat: "#f6ead0", hatD: "#cdbfa2", scarf: "#f2cf5b", hair: "#4a3020",
      x0: 402, x1: 442, y: 295.5, dir: -1, speed: 22, x: 428, pause: 0.5, walkT: 1.2, slipT: -1, fromX: 0, slideDir: -1, slideA: 0, slipCool: 0, turn: 0 },
  ];
  const KID_SLIP_END = 1.78;
  function kidBox(k) {
    if (k.slipT >= 0) {
      if (k.slipT < 0.14) return { x0: k.x - 10, y0: k.y - 17, x1: k.x + 10, y1: k.y + 2 };
      return { x0: k.x - 14, y0: k.y - 13, x1: k.x + 14, y1: k.y + 2 };
    }
    return { x0: k.x - 9, y0: k.y - 16, x1: k.x + 9, y1: k.y + 2 };
  }
  function kidAt(sx, sy) {
    for (let i = CITY_KIDS.length - 1; i >= 0; i--) {
      const b = kidBox(CITY_KIDS[i]);
      if (sx >= b.x0 && sx <= b.x1 && sy >= b.y0 && sy <= b.y1) return i;
    }
    return -1;
  }
  function slipCityKid(i) {
    const k = CITY_KIDS[i];
    if (!k || k.slipT >= 0 || k.slipCool > 0) return false;
    k.slipT = 0;
    k.fromX = k.x;
    k.slideDir = k.dir;
    k.slideA = 0;
    k.pause = 0;
    k.slipCool = 0.3;
    redrawNow();
    return true;
  }
  function updateCityKids(dt) {
    for (const k of CITY_KIDS) {
      if (k.slipCool > 0) k.slipCool = Math.max(0, k.slipCool - dt);
      if (k.slipT >= 0) {
        k.slipT += dt;
        // Rutschstrecke: erst zügig, dann ausrollend (0,14 s bis 0,85 s nach dem Klick)
        const a = Math.max(0, Math.min(1, (k.slipT - 0.14) / 0.71));
        const dist = 28 * (a - 0.5 * a * a);
        k.x += k.slideDir * (dist - k.slideA);
        k.slideA = dist;
        if (k.x < k.x0 - 5) k.x = k.x0 - 5;
        if (k.x > k.x1 + 5) k.x = k.x1 + 5;
        if (k.slipT >= KID_SLIP_END) {
          k.slipT = -1; k.slideA = 0;
          k.dir = k.x > (k.x0 + k.x1) / 2 ? -1 : 1; // wieder aufstehen und umdrehen
          k.pause = 0.5; k.walkT = 0;
        }
        continue;
      }
      if (k.pause > 0) { k.pause -= dt; continue; }
      k.walkT += dt;
      k.x += k.dir * k.speed * dt;
      if (k.x >= k.x1) { k.x = k.x1; k.dir = -1; k.turn++; k.pause = k.turn % 2 ? 0.4 : 0.9; }
      else if (k.x <= k.x0) { k.x = k.x0; k.dir = 1; k.turn++; k.pause = k.turn % 2 ? 0.4 : 0.9; }
    }
  }
  function cityKidsInfo() {
    return CITY_KIDS.map((k, i) => ({ i, name: k.name, x: +k.x.toFixed(1), y: k.y, dir: k.dir, slipT: +k.slipT.toFixed(2), box: kidBox(k) }));
  }
  // Runde 42: Die Streuner folgen keinem festen Rundkurs mehr. Sie wandern frei über ein
  // Wegenetz aus sicheren Pflaster-Knoten (Platz, Straße, Gassen) und wählen ihre Aktivitäten
  // zufällig: Hund streift/schnüffelt/sitzt/bellt, Katze streift/sitzt/putzt sich/jagt die Maus,
  // Maus kommt aus dem Gullydeckel und verschwindet dort wieder (Jagd: Katze jagt sie bis zum Gully).
  // Knoten: [x, y, Nachbarn]; s1/s2 sind die unteren Bildrand-Einstiege, g2 der Gullydeckel.
  // Knoten liegen auf dem Pflaster der neuen Stadt (Platz, Vorplätze, Gassen, Hauptstraße) und
  // meiden Bänke, Laternen, Poller, Pferd, Pult, Kämpfer, Truck, Gebäude und Grasflächen.
  // Runde 42b: Wegenetz an das endgültige Pflaster angepasst (Hauptstraße jetzt durchgehend bis
  // auf den Platz, neuer Fußweg zum Eierladen). Knoten liegen auf Stein, meiden Bank, Laterne,
  // Gully-Luke, Pult, Pferd, Kämpfer, Truck, Parkbucht und Gras. s1/e4 sind Einstiege am Rand.
  const PET_GRAPH = {
    r1: [118, 272, ["r2", "r4"]],
    r2: [166, 270, ["r1", "r3"]],
    r3: [196, 272, ["r2", "r4"]],
    r4: [198, 298, ["r1", "r3", "r5"]],
    r5: [236, 303, ["r4", "p2"]],
    p2: [266, 303, ["r5", "p4"]],
    p4: [274, 277, ["p2", "c1"]],
    c1: [306, 282, ["p4", "c2", "c0"]],
    c2: [350, 268, ["c1", "a1", "c0"]],
    a1: [386, 270, ["c2", "aLow"]],
    aLow: [440, 284, ["a1", "aX"]],
    aX: [454, 260, ["aLow", "nE", "nE2"]],
    nE: [488, 258, ["aX", "nE2"]],
    nE2: [522, 256, ["aX", "nE"]],
    c0: [342, 300, ["c1", "c2", "g1", "f0"]],
    g1: [312, 324, ["c0", "g2"]],
    g2: [312, 352, ["g1", "s1"]],
    s1: [294, 354, ["g2"]],
    f0: [466, 304, ["c0", "f1"]],
    f1: [480, 322, ["f0", "f2"]],
    f2: [488, 338, ["f1", "e3"]],
    e3: [554, 341, ["f2", "e4"]],
    e4: [598, 341, ["e3"]],
  };
  const PET_EDGE_NODES = { s1: true, e4: true };
  const PET_GRAPH_NODES = Object.keys(PET_GRAPH).filter((n) => !PET_EDGE_NODES[n] && n !== "g2");
  const PET_SPAWNS = ["s1", "e4"];
  const PET_TOUR_SNIFF = { dog: ["e3", "r3", "p2", "nE2", "aX", "c1", "aLow", "r1"], cat: ["nE2", "r3", "e3", "c2", "aX", "r4"] };
  const PET_TOUR_SIT = { dog: ["p2", "aLow", "e3", "r3", "r1"], cat: ["p2", "e3", "aX", "r3", "nE2", "c2"] };
  const MOUSE_TOUR_NODES = ["r5", "p2", "p4", "c1", "c2", "a1", "aLow", "aX", "nE", "nE2", "f0", "f1", "f2", "e3", "r4", "r3", "r2", "r1", "c0"];
  const petHunt = { active: false, phase: "", t: 0, sniff: 0, pending: false, shown: false };
  // Sitzplätze für Stadtvögel (Dachfirste, Laternen, Arena-Rand)
  const CITY_PERCHES = [
    [106, 121], [140, 121], [428, 150], [450, 154],
    [536, 146], [550, 150], [60, 244], [74, 246], [512, 233], [152, 247],
  ];
  const PET_LANES = {
    dog: { speed: 30, min: 7, max: 15 },
    cat: { speed: 22, min: 6, max: 13 },
    mouse: { speed: 36, min: 6, max: 12 },
  };
  function makePet(key) {
    return {
      key, timer: 0, active: false, x: 300, y: 357, dir: 1, speed: PET_LANES[key].speed, t: 0, route: [], routeId: 0, idx: 0, wait: 0, walked: 0, frozen: false,
      node: null, path: null, pathDest: null, plan: null, activity: "hidden", mode: "hidden", pose: "", alpha: 1, dest: null,
      emergeT: 0, diveT: 0, huntCooldown: 0,
    };
  }
  const cityPets = { dog: makePet("dog"), cat: makePet("cat"), mouse: makePet("mouse") };
  cityPets.dog.timer = 3 + Math.random() * 3;
  cityPets.cat.timer = 5 + Math.random() * 3;
  cityPets.mouse.timer = 4 + Math.random() * 3;

  function petGraphPath(from, to) {
    if (from === to && PET_GRAPH[from]) return [to];
    if (!PET_GRAPH[from] || !PET_GRAPH[to]) return [to];
    const q = [from], prev = {};
    prev[from] = null;
    while (q.length) {
      const cur = q.shift();
      for (const nb of PET_GRAPH[cur][2]) {
        if (nb in prev) continue;
        prev[nb] = cur;
        if (nb === to) {
          const path = [to];
          let n = cur;
          while (n) { path.unshift(n); n = prev[n]; }
          return path;
        }
        q.push(nb);
      }
    }
    return [from];
  }
  function petNearestNode(x, y) {
    let best = null, bd = Infinity;
    for (const n of Object.keys(PET_GRAPH)) {
      const d = Math.pow(PET_GRAPH[n][0] - x, 2) + Math.pow(PET_GRAPH[n][1] - y, 2);
      if (d < bd) { bd = d; best = n; }
    }
    return best || "g1";
  }
  function petGoto(p, toNode) {
    const from = p.node && PET_GRAPH[p.node] ? p.node : toNode;
    const names = petGraphPath(from, toNode);
    p.path = names.map((n) => ({ x: PET_GRAPH[n][0], y: PET_GRAPH[n][1], node: n }));
    p.idx = 0;
    p.dest = toNode;
    if (p.path.length > 1 && Math.abs(p.x - p.path[0].x) < 0.02 && Math.abs(p.y - p.path[0].y) < 0.02) p.idx = 1;
    return p.path.length;
  }
  function petWalk(p, dt, speed) {
    if (!p.path || p.idx >= p.path.length) return true;
    const n = p.path[p.idx];
    const dx = n.x - p.x, dy = n.y - p.y;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;
    if (dist > 0.3 && Math.abs(dx) > 0.4) p.dir = dx > 0 ? 1 : -1;
    if (dist <= step || dist < 0.05) {
      p.x = n.x; p.y = n.y;
      if (n.node) p.node = n.node;
      p.idx += 1;
      p.walked += dist;
      return p.idx >= p.path.length;
    }
    p.x += (dx / dist) * step;
    p.y += (dy / dist) * step;
    p.walked += step;
    return false;
  }
  // Planschritte: goto (Knoten anlaufen), pause (stehen/sitzen/schnuppern), alpha (ein-/ausblenden), call (Aktion)
  function petPlanStep(p, dt, speed) {
    if (!p.plan || !p.plan.length) return true;
    const step = p.plan[0];
    if (step.type === "goto") {
      p.mode = "walk";
      p.activity = step.activity || "walk";
      p.pose = "";
      p.wait = 0;
      if (p.pathDest !== step.node || !p.path) { petGoto(p, step.node); p.pathDest = step.node; }
      if (petWalk(p, dt, step.speed || speed)) {
        p.path = null; p.pathDest = null;
        p.plan.shift();
      }
    } else if (step.type === "pause") {
      p.mode = "pause";
      p.activity = step.activity || "pause";
      p.pose = step.pose || "";
      if (!step._on) {
        step._on = true;
        step._left = step.dur;
        if (step.sound) petPlaySound(step.sound, step.chance === undefined ? 1 : step.chance);
      }
      step._left -= dt;
      p.wait = Math.max(0, step._left);
      p.t += 0;
      if (step._left <= 0) { p.pose = ""; p.wait = 0; p.plan.shift(); }
    } else if (step.type === "alpha") {
      p.mode = step.dir < 0 ? "leave" : "enter";
      p.pose = "";
      p.alpha = Math.max(0, Math.min(1, p.alpha + dt * step.rate * (step.dir < 0 ? -1 : 1)));
      if ((step.dir < 0 && p.alpha <= 0) || (step.dir > 0 && p.alpha >= 1)) p.plan.shift();
    } else if (step.type === "call") {
      step.fn();
      if (p.plan && p.plan[0] === step) p.plan.shift();
    } else {
      p.plan.shift();
    }
    return !p.plan || !p.plan.length;
  }
  function petHide(p, min, max) {
    p.active = false; p.frozen = false; p.mode = "hidden"; p.activity = "hidden"; p.pose = "";
    p.plan = null; p.path = null; p.pathDest = null; p.alpha = 1; p.wait = 0; p.pose = "";
    p.timer = min + Math.random() * (max - min);
  }
  function petTourSteps(key, count, opts) {
    const steps = [];
    if (opts.withAlphaIn) steps.push({ type: "alpha", dir: 1, rate: 2.6 });
    let last = opts.start;
    for (let i = 0; i < count; i++) {
      let next = last, guard = 0;
      do { next = PET_GRAPH_NODES[Math.floor(Math.random() * PET_GRAPH_NODES.length)]; guard++; } while ((next === last || next === opts.start) && guard < 30);
      steps.push({ type: "goto", node: next, speed: opts.speed * (0.9 + Math.random() * 0.25), activity: opts.walkActivity });
      const pause = opts.pauseFor ? opts.pauseFor(next) : null;
      if (pause) steps.push(pause);
      last = next;
    }
    const d1 = Math.abs(PET_GRAPH[last][0] - PET_GRAPH.s1[0]), d2 = Math.abs(PET_GRAPH[last][0] - PET_GRAPH.e4[0]);
    const leave = d1 <= d2 ? "s1" : "e4";
    steps.push({ type: "goto", node: leave, speed: opts.speed, activity: opts.walkActivity });
    steps.push({ type: "alpha", dir: -1, rate: 1.9 });
    steps.push({ type: "call", fn: () => petHide(cityPets[key], opts.hideMin, opts.hideMax) });
    return steps;
  }
  function dogPauseFor(node) {
    const fav = PET_TOUR_SNIFF.dog.includes(node) || PET_TOUR_SIT.dog.includes(node);
    const r = Math.random();
    if (r < (fav ? 0.4 : 0.18)) return { type: "pause", dur: 1.6 + Math.random() * 1.5, activity: "sniff", pose: "sniff" };
    if (r < 0.52) return { type: "pause", dur: 1.5, activity: "bark", pose: "bark", sound: "dog" };
    if (r < (fav ? 0.72 : 0.54)) return { type: "pause", dur: 3.5 + Math.random() * 3.5, activity: "sit", pose: "sit" };
    return null;
  }
  function catPauseFor(node) {
    const fav = PET_TOUR_SIT.cat.includes(node) || PET_TOUR_SNIFF.cat.includes(node);
    const r = Math.random();
    if (r < (fav ? 0.34 : 0.16)) return { type: "pause", dur: 5 + Math.random() * 4, activity: "sit", pose: "sit", sound: "cat", chance: 0.45 };
    if (r < 0.58) return { type: "pause", dur: 4 + Math.random() * 3, activity: "wash", pose: "wash", sound: "cat", chance: 0.35 };
    if (r < (fav ? 0.8 : 0.7)) return { type: "pause", dur: 1.5 + Math.random() * 1.2, activity: "sniff", pose: "sniff" };
    return null;
  }
  function petPickNode(list, not) {
    for (let i = 0; i < 20; i++) { const n = list[Math.floor(Math.random() * list.length)]; if (n !== not) return n; }
    return list[0];
  }
  function dogSpawn() {
    const p = cityPets.dog;
    const start = PET_SPAWNS[Math.floor(Math.random() * PET_SPAWNS.length)];
    p.node = start; p.x = PET_GRAPH[start][0]; p.y = PET_GRAPH[start][1];
    p.active = true; p.frozen = false; p.alpha = 0; p.dir = 1; p.walked = 0; p.t = 0; p.wait = 0; p.pose = "";
    p.path = null; p.pathDest = null; p.plan = null; p.idx = 0; p.routeId = 0; p.mode = "enter"; p.activity = "trot";
    p.speed = PET_LANES.dog.speed * (0.92 + Math.random() * 0.18);
    p.plan = petTourSteps("dog", 3 + Math.floor(Math.random() * 3), { start, speed: p.speed, withAlphaIn: true, pauseFor: dogPauseFor, walkActivity: "trot", hideMin: 7, hideMax: 15 });
  }
  function catSpawn() {
    const p = cityPets.cat;
    const start = PET_SPAWNS[Math.floor(Math.random() * PET_SPAWNS.length)];
    p.node = start; p.x = PET_GRAPH[start][0]; p.y = PET_GRAPH[start][1];
    p.active = true; p.frozen = false; p.alpha = 0; p.dir = 1; p.walked = 0; p.t = 0; p.wait = 0; p.pose = "";
    p.path = null; p.pathDest = null; p.plan = null; p.idx = 0; p.routeId = 0; p.mode = "enter"; p.activity = "stroll";
    p.speed = PET_LANES.cat.speed * (0.92 + Math.random() * 0.2);
    p.plan = petTourSteps("cat", 3 + Math.floor(Math.random() * 3), { start, speed: p.speed, withAlphaIn: true, pauseFor: catPauseFor, walkActivity: "stroll", hideMin: 6, hideMax: 13 });
  }
  function updatePetDog(dt) {
    const p = cityPets.dog;
    if (p.frozen) return;
    if (!p.active) {
      p.timer -= dt;
      if (p.timer <= 0) dogSpawn();
      return;
    }
    p.t += dt;
    const done = petPlanStep(p, dt, p.speed);
    if (done && p.active) dogSpawn();
  }
  function updatePetCat(dt) {
    const p = cityPets.cat;
    p.huntCooldown = Math.max(0, p.huntCooldown - dt);
    if (p.frozen) return;
    if (petHunt.active) return; // wird von der Jagd gesteuert
    if (!p.active) {
      p.timer -= dt;
      if (p.timer <= 0) catSpawn();
      return;
    }
    p.t += dt;
    const done = petPlanStep(p, dt, p.speed);
    if (done && p.active) catSpawn();
  }
  function mouseEmerge() {
    const p = cityPets.mouse, m = cityScene().manhole;
    p.active = true; p.frozen = false; p.mode = "emerge"; p.activity = "emerge"; p.pose = "";
    p.emergeT = 0; p.t = 0; p.walked = 0; p.wait = 0; p.alpha = 1; p.dir = 1;
    p.x = m.x; p.y = m.y + 2; p.node = "g2"; p.path = null; p.pathDest = null; p.plan = null;
    petHunt.pending = Math.random() < 0.72 || !petHunt.shown;
    if (petHunt.pending) {
      const c = cityPets.cat;
      if (!c.active) c.timer = Math.min(c.timer, 1.2);
    }
  }
  function mousePlanTour(p) {
    const steps = [];
    const count = 2 + Math.floor(Math.random() * 3);
    let last = p.node;
    for (let i = 0; i < count; i++) {
      let next = last, guard = 0;
      do { next = MOUSE_TOUR_NODES[Math.floor(Math.random() * MOUSE_TOUR_NODES.length)]; guard++; } while ((next === last || next === "g1") && guard < 30);
      steps.push({ type: "goto", node: next, speed: 36 * (0.9 + Math.random() * 0.3), activity: "scurry" });
      if (Math.random() < 0.45) steps.push({ type: "pause", dur: 0.5 + Math.random() * 0.7, activity: "sniff", pose: "sniff" });
      last = next;
    }
    steps.push({ type: "goto", node: "g1", speed: 40, activity: "scurry" });
    steps.push({ type: "goto", node: "g2", speed: 44, activity: "scurry" });
    p.plan = steps; p.path = null; p.pathDest = null; p.pathDest = null; p.mode = "out"; p.activity = "scurry"; p.pose = "";
  }
  function updatePetMouse(dt) {
    const p = cityPets.mouse;
    const m = cityScene().manhole;
    if (p.frozen) return;
    p.t += dt;
    if (!p.active || p.mode === "hidden") {
      if (petHunt.active) return;
      p.timer -= dt;
      if (p.timer <= 0) mouseEmerge();
      return;
    }
    if (p.mode === "emerge") {
      p.emergeT += dt;
      const k = Math.min(1, p.emergeT / 0.65);
      p.x = m.x; p.y = m.y + 2 - k * 20;
      p.dir = 1; p.walked += dt * 40; p.activity = "emerge"; p.pose = "";
      if (k >= 1) {
        p.mode = "out"; p.node = "g1"; p.x = PET_GRAPH.g1[0]; p.y = PET_GRAPH.g1[1];
        mousePlanTour(p);
      }
      return;
    }
    if (p.mode === "dive") {
      p.diveT -= dt;
      const k = Math.max(0, p.diveT / 0.42);
      p.x = m.x; p.y = m.y + 2 - k * 12;
      p.walked += dt * 50;
      if (p.diveT <= 0) {
        p.active = false; p.mode = "hidden"; p.activity = "hidden"; p.pose = ""; p.plan = null; p.path = null; p.pathDest = null; p.alpha = 1;
        p.timer = 7 + Math.random() * 7; p.node = "g2";
      }
      return;
    }
    if (p.mode === "flee") {
      p.activity = "flee"; p.pose = "";
      const arrived = petWalk(p, dt, 58);
      if (arrived && p.node === "g2") { p.mode = "dive"; p.diveT = 0.42; p.x = m.x; p.y = m.y - 10; }
      return;
    }
    const done = petPlanStep(p, dt, 36);
    if (done) {
      if (p.active && p.node === "g2") {
        p.mode = "dive"; p.diveT = 0.42; p.x = m.x; p.y = m.y - 10; p.activity = "dive"; p.plan = null; p.path = null; p.pathDest = null;
      } else if (p.active) mousePlanTour(p);
    }
  }
  function startHunt() {
    const cat = cityPets.cat, mouse = cityPets.mouse;
    petHunt.active = true; petHunt.phase = "chase"; petHunt.t = 0; petHunt.sniff = 0;
    cat.mode = "chase"; cat.activity = "chase"; cat.pose = ""; cat.plan = null; cat.path = null; cat.pathDest = null;
    cat.alpha = 1;
    mouse.mode = "flee"; mouse.activity = "flee"; mouse.pose = ""; mouse.plan = null; mouse.path = null; mouse.pathDest = null; mouse.wait = 0;
    if (!mouse.node || !PET_GRAPH[mouse.node]) mouse.node = petNearestNode(mouse.x, mouse.y);
    cat.node = petNearestNode(cat.x, cat.y);
    petGoto(mouse, "g2");
    petPlaySound("cat", 1);
    petGoto(cat, "g1");
    cat.pathDest = "g1";
  }
  function endHunt() {
    const cat = cityPets.cat;
    petHunt.active = false; petHunt.phase = ""; petHunt.t = 0; petHunt.sniff = 0; petHunt.pending = false; petHunt.shown = true;
    cat.huntCooldown = 16 + Math.random() * 10;
    cat.pose = ""; cat.path = null; cat.pathDest = null;
    if (cat.active) {
      const start = cat.node && PET_GRAPH[cat.node] ? cat.node : "c2";
      cat.mode = "walk"; cat.activity = "walk";
      cat.plan = petTourSteps("cat", 2 + Math.floor(Math.random() * 2), { start, speed: PET_LANES.cat.speed, withAlphaIn: false, pauseFor: catPauseFor, walkActivity: "stroll", hideMin: 6, hideMax: 13 });
    }
  }
  function updatePetHunt(dt) {
    const cat = cityPets.cat, mouse = cityPets.mouse, m = cityScene().manhole;
    if (!petHunt.active) {
      const mouseOut = mouse.active && !mouse.frozen && (mouse.mode === "walk" || mouse.mode === "pause" || mouse.mode === "out") && mouse.node && mouse.node !== "g2";
      const catReady = cat.active && !cat.frozen && cat.alpha >= 0.99 && (cat.mode === "walk" || cat.mode === "pause") && cat.node && cat.huntCooldown <= 0;
      if (petHunt.pending && mouseOut && catReady) startHunt();
      return;
    }
    petHunt.t += dt;
    if (petHunt.phase === "chase") {
      if (mouse.active && mouse.mode === "flee") {
        const mArrived = petWalk(mouse, dt, 58);
        if (mArrived && mouse.node === "g2") {
          mouse.mode = "dive"; mouse.diveT = 0.42; mouse.x = m.x; mouse.y = m.y - 10; mouse.activity = "dive"; mouse.plan = null; mouse.path = null; mouse.pathDest = null;
        }
      }
      if (cat.mode === "chase") {
        const cArrived = petWalk(cat, dt, 44);
        if (cArrived) {
          cat.mode = "sniff"; cat.pose = "sniff"; cat.activity = "sniff"; cat.plan = null; cat.path = null; cat.pathDest = null;
          petHunt.phase = "sniff"; petHunt.sniff = 2.4;
          petPlaySound("cat", 0.5);
        }
      }
      if (petHunt.t > 16) endHunt();
    } else if (petHunt.phase === "sniff") {
      cat.mode = "pause"; cat.activity = "sniff"; cat.pose = "sniff";
      petHunt.sniff -= dt;
      if (petHunt.sniff <= 0) endHunt();
    }
  }
  function updateCityLife(dt) {
    cityTime += dt;
    if (sceneMode !== "city") return;
    if (!cityClouds) initCityClouds();
    updateCityClouds(dt);
    updatePetDog(dt);
    updatePetCat(dt);
    updatePetMouse(dt);
    updatePetHunt(dt);
    updateCityKids(dt);
  }

  function petPoint(p) {
    if (p.path && p.path.length) {
      const n = p.path[Math.min(p.idx, p.path.length - 1)];
      return { x: n.x, y: n.y, wait: 0 };
    }
    return { x: p.x, y: p.y, wait: 0 };
  }

  // Wie stark ist das Tier gerade von Stadtobjekten verdeckt? (0..1, für Prüfung/Hook)
  function petOcclusion(p) {
    if (!p.active || !cityDepthMap) return 0;
    let n = 0, hid = 0;
    const x = Math.round(p.x), y = Math.round(p.y);
    for (let yy = y - 9; yy <= y - 1; yy += 2) {
      for (let xx = x - 6; xx <= x + 6; xx += 2) {
        const gx = xx, gy = yy;
        if (gx < 0 || gx >= SW || gy < 0 || gy >= SH) continue;
        const d = cityDepthMap[gy * SW + gx];
        if (!d) continue;
        n++;
        if (d > p.y) hid++;
      }
    }
    for (let yy = y; yy <= y + 1; yy++) {
      const gx = Math.max(0, Math.min(SW - 1, x)), gy = Math.max(0, Math.min(SH - 1, yy));
      const d = cityDepthMap[gy * SW + gx];
      if (d) { n++; if (d > p.y) hid++; }
    }
    return n ? +(hid / n).toFixed(2) : 0;
  }

  // Runde 34: Tiefenkarte laden (R/G = 16-Bit-Grundlinie, 0 = Hintergrund)
  function setupCityDepth() {
    cityDepthMap = null;
    if (!cityDepthImg) return;
    try {
      const c = document.createElement("canvas");
      c.width = SW; c.height = SH;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.imageSmoothingEnabled = false;
      g.drawImage(cityDepthImg, 0, 0, SW, SH);
      const d = g.getImageData(0, 0, SW, SH).data;
      const m = new Uint16Array(SW * SH);
      for (let i = 0; i < m.length; i++) m[i] = d[i * 4] * 256 + d[i * 4 + 1];
      cityDepthMap = m;
    } catch (err) {
      cityDepthMap = null;
    }
  }

  // kleiner Pixel-Rechteck-Pinsel in Szenenkoordinaten
  function pxr(x, y, w, h, col) {
    const S = SCALE;
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x) * S, Math.round(y) * S, Math.round(w) * S, Math.round(h) * S);
  }

  function playDoorBell() {
    bellPlays += 1;
    // Runde 28: Die Kuhglocke läuft über den Soundeffekt-Regler von MoosMusic.
    const M = window.MoosMusic;
    if (!M || !M.playDoorBell) return;
    try {
      M.playDoorBell();
    } catch (err) {
      // Der Ton ist optional – die Stadt funktioniert auch ohne Audio.
    }
  }

  function cityDoorHit(id, sx, sy) {
    const d = cityDoor(id);
    if (!d) return false;
    return sx >= d.x0 && sx <= d.x1 && sy >= d.y0 && sy <= d.y1;
  }

  // Runde 42: Hover wird über den Zeiger im Bühnenbereich bestimmt (NPC hat Vorrang vor Gebäuden),
  // damit die weiße Umrandung, die offene Tür und der Zeiger immer zusammenpassen.
  function cityButtonId(el) {
    if (!el || !el.closest) return null;
    const b = el.closest(".city-site, .city-home");
    if (!b) return null;
    if (b.classList.contains("city-home")) return "home";
    const id = b.dataset.city || b.dataset.place || null;
    return id === "markt" ? null : id;
  }
  function cityPointerScene(ev) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    if (ev.clientX < rect.left - 1 || ev.clientX > rect.right + 1 || ev.clientY < rect.top - 1 || ev.clientY > rect.bottom + 1) return null;
    const pt = scenePoint(ev);
    return { x: pt.x - cityShiftX, y: pt.y };
  }
  function onCityPointerMove(ev) {
    if (sceneMode !== "city" || cityOpen || drive.active || npcDialog || modalOpen || petOpen || workOpen || penOpen || debugOpen || houseOpen || mailOpen || storageOpen || feedOpen || decoOpen) { clearCityHover(); return; }
    const sp = cityPointerScene(ev);
    if (!sp) { clearCityHover(); return; }
    // Runde 49: Kinder zeigen den Zeigefinger und haben Vorrang vor NPCs/Gebäuden
    if (kidAt(sp.x, sp.y) >= 0) {
      if (cityNpcHover) setCityNpcHover(null);
      setCityHoverBuilding(null);
      canvas.style.cursor = "pointer";
      return;
    }
    if (canvas.style.cursor === "pointer") canvas.style.cursor = "default";
    const npc = npcAt(sp.x, sp.y);
    if (npc) { setCityNpcHover(npc); return; }
    if (cityNpcHover) setCityNpcHover(null);
    setCityHoverBuilding(cityButtonId(ev.target));
  }
  function bindCityDoor(btn) {
    const id = btn.dataset.city || btn.dataset.place || null;
    btn.addEventListener("focus", () => {
      if (sceneMode === "city" && !cityOpen && !drive.active && !cityNpcHover && id) setCityHoverBuilding(id);
    });
    btn.addEventListener("blur", () => { if (cityHoverBuilding === id) setCityHoverBuilding(null); });
  }

  // Runde 49: Kinder auf dem Platz – Laufen, Erschrecken, Kippen, Ausrutschen (mit Schneestaub), Liegen mit Sternchen, Aufstehen
  function drawKidShadow(x, y, w) {
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = "#16303f";
    ctx.beginPath();
    ctx.ellipse(x * SCALE, (y + 1) * SCALE, w * SCALE, 1.5 * SCALE, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function drawKidUpright(k, mode) {
    const x = Math.round(k.x), y = Math.round(k.y);
    const dir = k.dir;
    const walking = mode === "walk";
    const startle = mode === "startle";
    const frame = walking ? Math.floor(k.walkT * 9) % 4 : 0;
    const swing = walking ? [0, 1, 0, -1][frame] : 0;
    const bob = walking && (frame === 1 || frame === 3) ? 1 : 0;
    const top = y - 11 - bob;
    drawKidShadow(x, y, 5.5);
    if (startle) {
      // Füße rutschen nach vorn weg, Arme fliegen hoch
      pxr(x - 2, y - 3, 2, 3, "#3d4b5c"); pxr(x + 1, y - 3, 2, 3, "#33404f");
      pxr(dir > 0 ? x + 2 : x - 4, y, 3, 1, "#3a2a1c");
      pxr(dir > 0 ? x - 4 : x + 1, y, 3, 1, "#3a2a1c");
      pxr(x - 5, top + 2, 2, 3, k.coatD); pxr(x + 3, top + 2, 2, 3, k.coat);
      pxr(x - 5, top + 1, 2, 2, "#f0c9a4"); pxr(x + 3, top + 1, 2, 2, "#f0c9a4");
    } else {
      // Beine + Schuhe (Laufzyklus)
      pxr(x - 2, y - 2, 2, 2, "#3d4b5c"); pxr(x + 1, y - 2, 2, 2, "#33404f");
      pxr(x - 3 + swing, y, 3, 1, "#3a2a1c"); pxr(x + 1 + swing, y, 3, 1, "#3a2a1c");
      // Arme schwingen gegenläufig
      const aSw = walking ? -swing : 0;
      pxr(x - 5, top + 5 + aSw, 2, 2, k.coatD); pxr(x + 3, top + 5 - aSw, 2, 2, k.coat);
    }
    // Mantel (mit Schattenseite und zwei Knöpfen)
    pxr(x - 3, top + 4, 6, 6, k.coat);
    pxr(dir > 0 ? x + 1 : x - 3, top + 4, 2, 6, k.coatD);
    pxr(dir > 0 ? x - 2 : x + 1, top + 6, 1, 1, k.scarf);
    pxr(dir > 0 ? x - 2 : x + 1, top + 8, 1, 1, k.scarf);
    // Schal mit flatterndem Ende
    pxr(x - 3, top + 4, 6, 1, k.scarf);
    pxr(x - dir * 4 - 1, top + 5, 3, 1, k.scarf);
    pxr(x - dir * 5 - 1, top + 6, 2, 1, k.scarf);
    // Kopf, Haar, Auge, Mütze mit Bommel
    pxr(x - 2, top + 1, 4, 3, "#f0c9a4");
    pxr(dir > 0 ? x - 2 : x + 1, top + 1, 1, 3, k.hair);
    pxr(dir > 0 ? x + 1 : x - 2, top + 2, 1, 1, "#3a2a1c");
    pxr(x - 3, top - 1, 6, 3, k.hat);
    pxr(dir > 0 ? x + 1 : x - 3, top - 1, 2, 3, k.hatD);
    pxr(x - 3, top + 1, 6, 1, k.hatD);
    pxr(x - 1, top - 2, 2, 1, "#ffffff");
  }
  function drawKidLeaning(k, lean, dir, t) {
    const x = Math.round(k.x), y = Math.round(k.y);
    const back = -dir;
    drawKidShadow(x + dir, y, 7);
    // Füße und Beine: Füße rutschen in Rutschrichtung weg, der Körper kippt nach hinten
    pxr(dir > 0 ? x + 1 : x - 4, y, 3, 1, "#3a2a1c");
    pxr(dir > 0 ? x - 3 : x, y, 3, 1, "#3a2a1c");
    for (let r = 0; r < 3; r++) {
      const sh = back * Math.round((lean * r) / 6) + dir * Math.round((lean * r) / 12);
      pxr(x - 2 + sh, y - 3 + r, 2, 1, "#3d4b5c");
      pxr(x + 1 + sh, y - 3 + r, 2, 1, "#33404f");
    }
    // Mantel: untere Reihen bleiben bei den Hüften, obere kippen zum Kopf hin
    for (let r = 0; r < 6; r++) {
      const sh = back * Math.round((lean * (6 - r)) / 6);
      pxr(x - 3 + sh, y - 9 + r, 6, 1, k.coat);
      pxr(x + (dir > 0 ? 1 : -3) + sh, y - 9 + r, 2, 1, k.coatD);
    }
    // Arme rudern nach oben, Schal weht zur Seite
    const shTop = back * lean;
    pxr(x - 5 + shTop, y - 11, 2, 3, k.coatD);
    pxr(x + 3 + shTop, y - 11, 2, 3, k.coat);
    pxr(x - 5 + shTop, y - 12, 2, 2, "#f0c9a4");
    pxr(x + 3 + shTop, y - 12, 2, 2, "#f0c9a4");
    pxr(x - 3 + shTop, y - 10, 6, 1, k.scarf);
    pxr(x - 3 + shTop - dir * 4, y - 10, 3, 1, k.scarf);
    // Kopf + Mütze (am stärksten geneigt)
    const hx = x - 2 + back * (lean + 1);
    pxr(hx, y - 13, 4, 3, "#f0c9a4");
    pxr(back > 0 ? hx : hx + 3, y - 13, 1, 2, k.hair);
    pxr(back > 0 ? hx : hx + 2, y - 12, 1, 1, "#3a2a1c");
    pxr(hx - 1, y - 15, 6, 3, k.hat);
    pxr(back > 0 ? hx - 1 : hx + 3, y - 15, 2, 3, k.hatD);
    pxr(hx + 1, y - 16, 2, 1, "#ffffff");
    // Schneestaub an den Füßen beim Rutschen
    if (t !== undefined && t > 0.1 && t < 0.9) {
      for (let j = 0; j < 3; j++) {
        const p = (t - 0.1) / 0.8 + j * 0.16;
        if (p <= 0 || p >= 1) continue;
        pxr(Math.round(x + dir * (5 + p * 7) + (j - 1) * 2), Math.round(y - 1 - Math.sin(p * Math.PI) * (3 + j)), 1, 1, j === 1 ? "#ffffff" : "#e3eef5");
      }
    }
  }
  function drawKidLying(k, dir, t) {
    const x = Math.round(k.x), y = Math.round(k.y);
    drawKidShadow(x, y, 9);
    // Balken entlang der Körperachse: Position a..b gemessen ab Körpermitte in Rutschrichtung
    const bar = (a, b, yy, hh, col) => pxr(Math.min(x + dir * a, x + dir * b), yy, Math.abs(b - a) + 1, hh, col);
    // Füße vorn (in Rutschrichtung), ein Bein hochgerissen
    bar(6, 8, y - 5, 2, "#3a2a1c");
    bar(5, 6, y - 4, 2, "#3d4b5c");
    bar(5, 8, y - 1, 2, "#3a2a1c");
    bar(4, 5, y - 2, 3, "#33404f");
    // Mantel liegt flach: helle Oberkante, Schatten unten
    bar(-1, 3, y - 4, 1, k.coatHi);
    bar(-1, 3, y - 3, 2, k.coat);
    bar(-1, 3, y - 1, 1, k.coatD);
    // Ein Arm ragt hoch, der andere liegt neben dem Körper
    bar(1, 2, y - 6, 2, k.coatD);
    bar(1, 2, y - 7, 1, "#f0c9a4");
    bar(-1, 0, y - 2, 1, k.coatD);
    // Schal
    bar(-2, -1, y - 4, 4, k.scarf);
    // Kopf + Mütze hinten (entgegen der Rutschrichtung)
    bar(-6, -3, y - 4, 3, "#f0c9a4");
    pxr(x - dir * 5, y - 3, 1, 1, "#3a2a1c");
    bar(-7, -4, y - 6, 2, k.hat);
    bar(-8, -8, y - 6, 2, "#ffffff");
    bar(-7, -4, y - 4, 1, k.hatD);
    bar(-7, -6, y - 6, 2, k.hatD);
    // Sternchen kreisen über dem Kopf, solange das Kind benommen liegt
    if (t < 1.4) {
      const st = t * 5.2;
      for (let j = 0; j < 2; j++) {
        const ph = st + j * Math.PI;
        const sx = Math.round(x - dir * (4 + j * 2) + Math.cos(ph) * 3);
        const sy = Math.round(y - 11 - j * 1.5 + Math.sin(ph) * 1.6);
        const col = j ? "#fff3c4" : "#f2cf5b";
        pxr(sx - 1, sy, 3, 1, col); pxr(sx, sy - 1, 1, 3, col);
        if (j === 0) pxr(sx, sy, 1, 1, "#ffffff");
      }
    }
    // Schnee-/Staubwirbel beim Ausrutschen
    if (t < 0.95) {
      for (let j = 0; j < 3; j++) {
        const p = (t - 0.12) / 0.8 + j * 0.2;
        if (p <= 0 || p >= 1) continue;
        pxr(Math.round(x + dir * (5 + p * 8) + (j - 1) * 2), Math.round(y - 1 - Math.sin(p * Math.PI) * (3 + j)), 1, 1, j === 1 ? "#ffffff" : "#e3eef5");
      }
    }
  }
  function drawCityKids() {
    for (const k of CITY_KIDS) {
      if (k.slipT < 0) drawKidUpright(k, k.pause > 0 ? "idle" : "walk");
      else if (k.slipT < 0.14) drawKidUpright(k, "startle");
      else if (k.slipT < 0.38) drawKidLeaning(k, Math.round(1 + ((k.slipT - 0.14) / 0.24) * 5), k.slideDir, k.slipT);
      else if (k.slipT < 1.35) drawKidLying(k, k.slideDir, k.slipT);
      else if (k.slipT < 1.72) drawKidLeaning(k, Math.max(1, Math.round((1 - (k.slipT - 1.35) / 0.37) * 6)), k.slideDir);
      else drawKidUpright(k, "idle");
    }
  }

  /* ============================================================
     Runde 42: NPCs & Pferd in Feinpixel-Qualität (1 Feinpixel = 0,5 Szenenpixel)
     Alle drei Figuren behalten Design, Farben und Pose; dazu kommen Umriss,
     Schattierungen, Highlights, Gesichter, Hände und kleine Details.
     ============================================================ */
  // ---- Pferd beim Ausstatter (Feinsprite 148×122, Szene x 120..194, y 274..335) ----
  const HORSE_POS = { left: 120, top: 274 };
  function paintHorse(g, t) {
    const r = (x, y, w, h, c) => fx(g, x, y, w, h, c);
    const line = (x0, y0, x1, y1, th, c) => fxLine(g, x0, y0, x1, y1, th, c);
    const swish = Math.sin(t * 2.1) * 2.2;
    const headBob = Math.round(Math.sin(t * 1.3) * 1.5);
    // ---- Schweif (hinter dem Rumpf) ----
    line(23, 44, 15 + swish * 0.3, 66, 10, "#3a281c");
    line(15 + swish * 0.3, 66, 9 + swish * 0.7, 90, 8, "#3a281c");
    line(9 + swish * 0.7, 90, 8 + swish, 108, 6, "#2e2018");
    line(20, 48, 13 + swish * 0.3, 68, 4, "#4a3424");
    line(13 + swish * 0.3, 68, 8 + swish * 0.6, 88, 3, "#5a3c26");
    fx(g, 5 + swish, 104, 3, 10, "#2e2018"); fx(g, 9 + swish, 106, 3, 9, "#3a281c"); fx(g, 13 + swish * 0.8, 104, 3, 8, "#2e2018");
    r(17 + swish * 0.4, 52, 3, 12, "#5a3c26"); r(11 + swish * 0.6, 72, 3, 14, "#4a3424");
    // ---- Hinterbeine (fern, dunkler) ----
    r(48, 60, 14, 28, "#6b4a2f"); r(51, 86, 9, 24, "#5a3c26"); r(49, 108, 13, 6, "#5a3c26"); r(47, 113, 16, 7, "#2a1e16"); r(48, 113, 11, 2, "#4a382a"); r(47, 119, 16, 1, "#1f1610"); r(52, 64, 3, 20, "#5a3c26");
    r(86, 58, 13, 28, "#6b4a2f"); r(88, 84, 9, 26, "#5a3c26"); r(86, 108, 13, 6, "#5a3c26"); r(84, 113, 16, 7, "#2a1e16"); r(85, 113, 11, 2, "#4a382a"); r(84, 119, 16, 1, "#1f1610"); r(89, 62, 3, 20, "#5a3c26");
    r(46, 108, 4, 7, "#4a3424"); r(84, 108, 4, 7, "#4a3424");
    // ---- Rumpf ----
    r(22, 46, 9, 24, "#8a6340"); r(20, 52, 4, 15, "#8a6340");
    r(26, 40, 66, 36, "#8a6340"); r(86, 42, 11, 30, "#8a6340"); r(90, 46, 8, 24, "#8a6340");
    r(30, 38, 58, 5, "#a1774d"); r(26, 42, 9, 4, "#a1774d"); r(88, 42, 10, 4, "#a1774d");
    r(36, 39, 18, 2, "#b68c5e"); r(62, 39, 12, 1, "#b68c5e");
    r(30, 68, 58, 8, "#6f4f32"); r(26, 64, 8, 8, "#6f4f32"); r(84, 66, 11, 8, "#6a4a2f"); r(34, 73, 50, 3, "#5f4229");
    r(82, 48, 8, 18, "#7a5636"); r(28, 52, 8, 16, "#7a5636");
    r(44, 50, 6, 3, "#966d47"); r(58, 56, 5, 3, "#966d47"); r(70, 48, 5, 3, "#966d47"); r(50, 62, 6, 2, "#7a5636"); r(66, 64, 5, 2, "#7a5636");
    // ---- Hals und Brust ----
    r(92, 24, 18, 36, "#8a6340"); r(100, 16, 16, 28, "#8a6340"); r(106, 14, 12, 24, "#966d47");
    r(94, 24, 5, 30, "#a1774d"); r(102, 18, 5, 20, "#ad8256"); r(106, 32, 8, 18, "#7a5636"); r(114, 28, 8, 16, "#966d47");
    r(96, 50, 14, 22, "#8a6340"); r(96, 52, 4, 16, "#a1774d"); r(104, 56, 6, 14, "#7a5636"); r(97, 70, 10, 3, "#6a4a2f");
    // ---- Mähne (weht leicht) ----
    for (let i = 0; i < 8; i++) {
      const mx = 106 - i * 3.1 + Math.sin(t * 2.4 + i * 0.7) * 1.3;
      const my = 8 + i * 3.9;
      r(mx - 3, my - 2, 9, 7, "#3a281c"); r(mx - 2, my - 2, 5, 3, "#5a3c26"); r(mx - 6, my + 1, 4, 4, "#2e2018");
    }
    // ---- Kopf (mit ruhigem Nicken) ----
    const dy = headBob;
    r(114, 2 + dy, 6, 12, "#8a6340"); r(116, 4 + dy, 3, 6, "#6b4a2f"); r(115, 2 + dy, 4, 3, "#5a3c26"); // Ohr hinten
    r(123, 1 + dy, 6, 12, "#966d47"); r(125, 3 + dy, 3, 6, "#7a5636"); r(124, 1 + dy, 4, 3, "#5a3c26"); // Ohr vorn
    r(110, 12 + dy, 24, 18, "#966d47"); r(114, 12 + dy, 16, 4, "#ad8256"); r(122, 22 + dy, 8, 4, "#7a5636");
    r(118, 20 + dy, 18, 18, "#966d47"); r(118, 22 + dy, 5, 10, "#a1774d"); r(128, 26 + dy, 6, 8, "#7a5636");
    r(126, 12 + dy, 3, 8, "#d9c6b0"); r(127, 13 + dy, 1, 5, "#c2ab92"); // Blesse
    r(130, 28 + dy, 14, 12, "#ad8256"); r(130, 28 + dy, 14, 3, "#c29a6c"); r(131, 38 + dy, 9, 2, "#966d47");
    r(138, 31 + dy, 3, 3, "#3a281c"); r(138, 31 + dy, 1, 1, "#5a3c26"); r(133, 37 + dy, 10, 1, "#3a281c");
    r(131, 28 + dy, 14, 2, "#3a281c"); r(132, 28 + dy, 9, 1, "#5a3c26"); r(135, 28 + dy, 2, 2, "#e6bb58"); // Nasenriemen
    fxLine(g, 118, 14 + dy, 130, 30 + dy, 2, "#3a281c"); fxLine(g, 124, 26 + dy, 130, 30 + dy, 1, "#5a3c26"); // Backenriemen
    r(112, 12 + dy, 18, 2, "#3a281c"); r(119, 12 + dy, 2, 2, "#e6bb58"); // Stirnband
    r(122, 21 + dy, 4, 4, "#2e2018"); r(122, 21 + dy, 2, 2, "#ffffff"); r(121, 20 + dy, 6, 1, "#3a281c"); // Auge
    r(112, 10 + dy, 8, 7, "#3a281c"); r(113, 10 + dy, 5, 3, "#5a3c26"); // Schopf
    // Zügel vom Gebiss zum Sattel
    fxLine(g, 134, 35 + dy, 112, 47 + dy * 0.4, 2, "#3a281c"); fxLine(g, 112, 47 + dy * 0.4, 94, 52, 2, "#3a281c"); fxLine(g, 112, 46 + dy * 0.4, 94, 51, 1, "#5a3c26");
    // ---- Satteldecke (rot mit Goldborte), Sattel, Gurt, Steigbügel ----
    r(44, 34, 40, 22, "#c2483d"); r(44, 34, 40, 2, "#e6bb58"); r(44, 54, 40, 3, "#e6bb58"); r(44, 52, 40, 2, "#9c3a32");
    r(46, 38, 4, 14, "#d9573f"); r(76, 38, 8, 14, "#9c3a32"); r(54, 42, 3, 3, "#f2cf5b"); r(64, 46, 3, 3, "#f2cf5b"); r(72, 42, 3, 3, "#f2cf5b"); r(58, 42, 1, 1, "#9c3a32"); r(68, 46, 1, 1, "#9c3a32");
    r(44, 57, 2, 4, "#e6bb58"); r(82, 57, 2, 4, "#e6bb58");
    r(50, 28, 28, 9, "#5a3a22"); r(52, 28, 22, 2, "#8a6544"); r(54, 33, 20, 4, "#4a2e1a");
    r(46, 24, 8, 12, "#5a3a22"); r(46, 24, 6, 2, "#8a6544"); r(46, 34, 8, 2, "#3a2418"); // Hinterzwiesel
    r(76, 22, 8, 14, "#5a3a22"); r(76, 22, 6, 2, "#8a6544"); r(78, 19, 4, 4, "#e6bb58"); r(79, 19, 2, 1, "#fff3c4"); // Vorderzwiesel + Horn
    r(60, 56, 6, 22, "#5a3a22"); r(60, 56, 2, 22, "#7a5434"); r(60, 66, 6, 4, "#e6bb58"); r(62, 67, 2, 2, "#8a6a2a");
    r(62, 48, 2, 26, "#3a281c"); r(58, 74, 10, 2, "#c9ced6"); r(58, 74, 2, 8, "#c9ced6"); r(66, 74, 2, 8, "#8a8f98"); r(58, 82, 10, 2, "#8a8f98"); r(58, 74, 4, 1, "#ffffff");
    fxLine(g, 82, 44, 98, 52, 2, "#5a3a22"); r(92, 51, 5, 5, "#e6bb58"); r(94, 53, 1, 1, "#b98a2e"); r(90, 55, 3, 4, "#c2483d");
    // ---- Vorderbeine (nah) ----
    r(86, 58, 16, 30, "#8a6340"); r(86, 60, 5, 24, "#a1774d"); r(97, 64, 5, 20, "#7a5636");
    r(88, 84, 11, 8, "#7a5636"); r(89, 88, 4, 4, "#966d47");
    r(89, 92, 9, 18, "#8a6340"); r(89, 92, 3, 16, "#a1774d"); r(86, 108, 4, 7, "#5a3c26"); r(88, 108, 12, 5, "#7a5636");
    r(87, 113, 14, 7, "#2e2018"); r(88, 113, 9, 2, "#5a4a40"); r(87, 119, 14, 1, "#1f1610");
    // ---- Hinterbein (nah) ----
    r(28, 58, 18, 26, "#8a6340"); r(28, 58, 6, 22, "#a1774d"); r(40, 64, 6, 18, "#7a5636");
    r(32, 82, 10, 8, "#7a5636"); r(33, 84, 4, 4, "#966d47");
    r(33, 88, 9, 22, "#8a6340"); r(33, 88, 3, 20, "#a1774d"); r(30, 110, 4, 6, "#5a3c26"); r(32, 108, 11, 5, "#7a5636");
    r(31, 113, 14, 7, "#2e2018"); r(32, 113, 9, 2, "#5a4a40"); r(31, 119, 14, 1, "#1f1610");
  }

  // ---- Bürgermeister Aldo (Redner am Pult, Anker 206,265; Sprite 80×116) ----
  function paintSpeaker(g, t, talking) {
    const O = 4;
    const r = (x, y, w, h, c) => fx(g, x + O, y, w, h, c);
    const line = (x0, y0, x1, y1, th, c) => fxLine(g, x0 + O, y0, x1 + O, y1, th, c);
    const hb = Math.round(Math.sin(t * 1.25) * 0.9);
    const talk = talking || (Math.sin(t * 6.3) * Math.sin(t * 1.9) > 0.12);
    // Mantel
    r(18, 36, 34, 48, "#2f4f86"); r(18, 36, 4, 46, "#3f66a6"); r(46, 40, 6, 42, "#24406e"); r(40, 44, 4, 30, "#2a477a"); r(32, 40, 2, 40, "#1f3963");
    r(16, 36, 4, 8, "#2f4f86"); r(50, 36, 4, 8, "#24406e"); r(26, 36, 3, 13, "#24406e"); r(39, 36, 3, 13, "#24406e");
    r(33, 48, 2, 2, "#f2cf5b"); r(33, 57, 2, 2, "#e6bb58"); r(33, 66, 2, 2, "#e6bb58"); r(22, 64, 8, 1, "#24406e");
    // linker Arm auf dem Pult
    line(19, 43, 13, 58, 7, "#2f4f86"); line(18, 44, 13, 57, 2, "#3f66a6");
    r(10, 58, 7, 8, "#2f4f86"); r(10, 58, 2, 8, "#3f66a6"); r(10, 64, 8, 3, "#f6ead0");
    r(9, 67, 9, 5, "#f0c9a4"); r(9, 67, 3, 4, "#f8d9b8"); r(9, 71, 9, 1, "#d9a87f"); r(12, 69, 1, 3, "#d9a87f"); r(15, 69, 1, 3, "#d9a87f");
    // Schal
    r(24, 31, 20, 8, "#e6bb58"); r(24, 31, 20, 2, "#f6d67e"); r(24, 37, 20, 2, "#c9973f"); r(27, 33, 2, 5, "#c9973f"); r(33, 33, 2, 5, "#c9973f"); r(39, 33, 2, 5, "#c9973f");
    r(43, 38, 7, 16, "#e6bb58"); r(43, 38, 7, 2, "#f6d67e"); r(43, 44, 7, 2, "#c9973f"); r(43, 50, 7, 2, "#c9973f"); r(43, 54, 2, 3, "#c9973f"); r(46, 54, 2, 3, "#e6bb58"); r(49, 54, 1, 3, "#c9973f");
    // Rednerpult
    r(4, 72, 60, 3, "#c99662"); r(4, 72, 60, 1, "#e6bb8a"); r(4, 75, 60, 4, "#a87447"); r(4, 78, 60, 2, "#5a3a22");
    r(6, 80, 56, 30, "#8a5a38"); r(6, 80, 2, 30, "#a87447"); r(58, 80, 4, 30, "#74492c"); r(6, 108, 56, 4, "#5a3a22");
    r(12, 82, 1, 26, "#7a4c2e"); r(50, 82, 1, 26, "#7a4c2e"); r(56, 82, 1, 26, "#6b4226");
    r(16, 84, 34, 22, "#96643f"); r(17, 85, 32, 20, "#8a5a38");
    r(25, 86, 16, 22, "#c2483d"); r(25, 86, 16, 2, "#e07868"); r(37, 88, 4, 20, "#9c3a32");
    r(26, 91, 14, 2, "#f2cf5b"); r(26, 99, 14, 2, "#f2cf5b");
    r(32, 94, 3, 3, "#f2cf5b"); r(33, 93, 1, 1, "#f2cf5b"); r(33, 97, 1, 1, "#f2cf5b"); r(31, 95, 1, 1, "#f2cf5b"); r(35, 95, 1, 1, "#f2cf5b");
    r(26, 106, 2, 2, "#f2cf5b"); r(30, 106, 2, 2, "#f6d67e"); r(34, 106, 2, 2, "#f2cf5b"); r(38, 106, 2, 2, "#c9973f");
    // Mikrofon und Manuskript
    r(17, 68, 13, 5, "#f6ead0"); r(17, 68, 13, 3, "#fff8ec"); r(18, 70, 10, 1, "#c9b28a"); r(18, 72, 7, 1, "#d9c6a0");
    r(33, 62, 2, 10, "#3a3f47"); r(33, 62, 1, 10, "#5b6470"); r(30, 56, 7, 6, "#5b6470"); r(31, 56, 5, 2, "#8a95a3"); r(30, 61, 7, 1, "#3a3f47");
    // Kopf
    r(30, 31, 8, 4, "#e2b48c");
    r(25, 11 + hb, 18, 20, "#f0c9a4"); r(26, 13 + hb, 3, 13, "#f8d9b8"); r(39, 13 + hb, 4, 15, "#e2b48c"); r(28, 29 + hb, 12, 2, "#d9a87f");
    r(23, 18 + hb, 2, 5, "#e8b992"); r(43, 18 + hb, 2, 5, "#d9a87f");
    r(24, 6 + hb, 20, 8, "#d8dde2"); r(26, 5 + hb, 12, 2, "#eef2f5"); r(38, 10 + hb, 6, 4, "#b4bcc4"); r(22, 10 + hb, 3, 11, "#c9d0d6"); r(43, 10 + hb, 3, 10, "#b4bcc4"); r(30, 7 + hb, 9, 2, "#f2f5f7"); r(28, 12 + hb, 1, 2, "#b4bcc4"); r(36, 12 + hb, 1, 2, "#b4bcc4"); r(41, 12 + hb, 1, 3, "#b4bcc4");
    r(28, 17 + hb, 4, 1, "#8f979f"); r(36, 17 + hb, 4, 1, "#8f979f");
    r(29, 19 + hb, 3, 2, "#2e2018"); r(29, 19 + hb, 1, 1, "#ffffff"); r(37, 19 + hb, 3, 2, "#2e2018"); r(37, 19 + hb, 1, 1, "#ffffff");
    r(33, 20 + hb, 2, 4, "#dba67c"); r(32, 23 + hb, 4, 1, "#d9a87f"); r(27, 23 + hb, 3, 2, "#eab596"); r(39, 23 + hb, 3, 2, "#e0a588");
    r(30, 26 + hb, 4, 1, "#c9d0d6"); r(36, 26 + hb, 4, 1, "#c9d0d6");
    if (talk) { r(31, 28 + hb, 7, 3, "#6b3328"); r(33, 30 + hb, 3, 1, "#b5523b"); r(31, 28 + hb, 7, 1, "#f6ead0"); }
    else { r(31, 28 + hb, 7, 1, "#8a4b3a"); }
    // winkender Arm (rechts)
    const waveA = -1.02 + Math.sin(t * 3.4) * 0.36;
    const shX = 50, shY = 44;
    const elX = 56 + Math.round(Math.sin(t * 1.6) * 1.2), elY = 36 + Math.round(Math.sin(t * 1.6 + 0.8) * 1.2);
    line(shX, shY, elX, elY, 8, "#24406e"); line(shX + 1, shY - 1, elX, elY - 1, 3, "#3f66a6");
    const wrX = elX + Math.cos(waveA) * 11.5, wrY = elY + Math.sin(waveA) * 11.5;
    line(elX, elY, wrX, wrY, 6, "#2f4f86"); line(elX + 0.5, elY - 0.5, wrX, wrY - 0.5, 2, "#4a72b4");
    const hx = Math.round(wrX + Math.cos(waveA) * 3), hy = Math.round(wrY + Math.sin(waveA) * 3);
    r(wrX - 3, wrY - 3, 6, 3, "#f6ead0");
    r(hx - 4, hy - 3, 8, 8, "#f0c9a4"); r(hx - 4, hy - 3, 3, 6, "#f8d9b8"); r(hx + 2, hy - 1, 3, 6, "#e2b48c"); r(hx - 5, hy, 3, 4, "#f0c9a4");
    r(hx - 2, hy + 4, 1, 2, "#d9a87f"); r(hx, hy + 4, 1, 2, "#d9a87f"); r(hx + 2, hy + 4, 1, 2, "#d9a87f");
  }

  // ---- Ausstatterin Lena (Anker 124,332; Sprite 80×116) ----
  function paintSaddler(g, t, talking) {
    const r = (x, y, w, h, c) => fx(g, x, y, w, h, c);
    const line = (x0, y0, x1, y1, th, c) => fxLine(g, x0, y0, x1, y1, th, c);
    const hb = Math.round(Math.sin(t * 1.1) * 0.9);
    const talk = talking || (Math.sin(t * 4.6) * Math.sin(t * 1.3) > 0.3);
    // Stiefel
    r(22, 99, 12, 12, "#3b2f2a"); r(38, 99, 12, 12, "#3b2f2a"); r(21, 108, 14, 4, "#2a211d"); r(37, 108, 14, 4, "#2a211d");
    r(23, 100, 7, 2, "#5a4a40"); r(39, 100, 7, 2, "#5a4a40"); r(28, 102, 2, 6, "#2e2520"); r(44, 102, 2, 6, "#2e2520");
    // Hosenbeine
    r(24, 85, 9, 16, "#5a5148"); r(39, 85, 9, 16, "#504840"); r(24, 85, 2, 14, "#6b6056"); r(32, 86, 2, 14, "#463f38");
    // Schürze (Rock)
    r(22, 73, 28, 14, "#f2e6d0"); r(44, 73, 6, 14, "#d9cbb4"); r(22, 85, 28, 2, "#d9cbb4"); r(29, 75, 1, 10, "#d9cbb4"); r(35, 75, 1, 10, "#d9cbb4"); r(41, 75, 1, 10, "#d9cbb4");
    // Jacke
    r(20, 38, 32, 36, "#4f7a45"); r(20, 38, 4, 34, "#6a9a5b"); r(46, 40, 6, 32, "#3f6537"); r(42, 46, 4, 24, "#456d3b");
    r(28, 36, 16, 5, "#6a9a5b"); r(28, 40, 2, 5, "#3f6537"); r(42, 40, 2, 5, "#3f6537");
    // Schürzenlatz mit Werkzeug
    r(29, 48, 16, 27, "#f2e6d0"); r(41, 48, 4, 27, "#d9cbb4"); r(29, 66, 16, 1, "#d9cbb4"); r(30, 40, 3, 9, "#f2e6d0"); r(41, 38, 3, 11, "#e6d9c1");
    r(31, 58, 10, 8, "#e6d9c1"); r(31, 58, 10, 1, "#c9b89e"); r(33, 53, 2, 5, "#b9c0c8"); r(33, 52, 2, 2, "#e6bb58"); r(37, 54, 2, 4, "#c9b89e");
    r(25, 50, 2, 2, "#e6bb58"); r(25, 60, 2, 2, "#e6bb58"); r(25, 70, 2, 2, "#e6bb58");
    r(20, 70, 32, 3, "#3f6537"); r(34, 69, 5, 5, "#e6bb58"); r(36, 70, 1, 3, "#8a6a2a");
    // linker Arm mit Lederriemen
    line(23, 43, 16, 57, 7, "#4f7a45"); line(22, 43, 16, 56, 2, "#6a9a5b");
    r(13, 55, 8, 8, "#4f7a45"); r(13, 55, 2, 8, "#6a9a5b"); r(13, 61, 8, 3, "#f2e6d0");
    r(14, 64, 9, 6, "#f0c9a4"); r(14, 64, 3, 4, "#f8d9b8"); r(14, 69, 9, 1, "#d9a87f");
    r(17, 67, 10, 4, "#8a5c38"); r(17, 67, 10, 1, "#b27e51"); r(23, 67, 3, 4, "#e6bb58"); r(24, 68, 1, 2, "#8a6a2a");
    // rechter Arm (greift zum Sattel)
    const shX = 48, shY = 44;
    const elX = 57 + Math.round(Math.sin(t * 1.7) * 1.0), elY = 51 + Math.round(Math.sin(t * 1.7 + 0.6) * 1.0);
    const wrX = 65 + Math.round(Math.sin(t * 1.7 + 0.3) * 1.6), wrY = 58 + Math.round(Math.sin(t * 2.3) * 2.6);
    line(shX, shY, elX, elY, 8, "#456d3b"); line(shX, shY - 1, elX, elY - 1, 3, "#6a9a5b");
    line(elX, elY, wrX, wrY, 6, "#4f7a45"); line(elX, elY - 0.5, wrX, wrY - 0.5, 2, "#6a9a5b");
    r(wrX - 3, wrY - 3, 6, 3, "#f2e6d0");
    const hx = Math.round(wrX + 3), hy = Math.round(wrY - 1);
    r(hx, hy, 8, 7, "#f0c9a4"); r(hx, hy, 8, 2, "#f8d9b8"); r(hx + 5, hy + 2, 3, 5, "#e2b48c"); r(hx + 2, hy + 5, 1, 2, "#d9a87f"); r(hx + 4, hy + 5, 1, 2, "#d9a87f");
    r(hx + 3, hy - 4, 5, 5, "#e6bb58"); r(hx + 4, hy - 3, 3, 3, "#b98a2e"); r(hx + 5, hy - 2, 1, 1, "#fff3c4");
    // Hals, Halstuch, Kopf
    r(31, 32, 10, 6, "#e2b48c"); r(31, 32, 10, 2, "#c99a78");
    r(27, 37, 18, 4, "#c2483d"); r(28, 37, 14, 1, "#e07868"); r(40, 38, 5, 3, "#9c3a32");
    r(27, 14 + hb, 18, 20, "#f0c9a4"); r(28, 16 + hb, 3, 13, "#f8d9b8"); r(41, 16 + hb, 4, 14, "#e2b48c"); r(30, 31 + hb, 12, 2, "#d9a87f");
    r(25, 20 + hb, 2, 5, "#e8b992"); r(25, 24 + hb, 2, 2, "#e6bb58");
    r(23, 16 + hb, 5, 17, "#6b4a2f"); r(23, 18 + hb, 2, 10, "#8a6340"); r(20, 25 + hb, 5, 15, "#6b4a2f"); r(20, 27 + hb, 2, 9, "#8a6340"); r(21, 26 + hb, 4, 2, "#c2483d"); r(21, 38 + hb, 1, 3, "#5a3c26"); r(23, 38 + hb, 1, 3, "#5a3c26");
    r(26, 6 + hb, 20, 9, "#7a5636"); r(28, 6 + hb, 14, 2, "#a1774d"); r(26, 13 + hb, 20, 2, "#5a3a22"); r(44, 13 + hb, 11, 3, "#5a3a22"); r(44, 13 + hb, 11, 1, "#7a5636"); r(30, 9 + hb, 2, 3, "#6b4a2f"); r(35, 9 + hb, 2, 3, "#6b4a2f");
    r(30, 19 + hb, 5, 1, "#6b4a2f"); r(38, 19 + hb, 5, 1, "#6b4a2f");
    r(31, 21 + hb, 3, 2, "#2e2018"); r(31, 21 + hb, 1, 1, "#ffffff"); r(39, 21 + hb, 3, 2, "#2e2018"); r(39, 21 + hb, 1, 1, "#ffffff");
    r(36, 23 + hb, 2, 3, "#dba67c"); r(35, 25 + hb, 3, 1, "#d9a87f"); r(29, 25 + hb, 3, 2, "#eab596"); r(41, 25 + hb, 3, 2, "#e0a588");
    if (talk) { r(33, 28 + hb, 6, 3, "#6b3328"); r(34, 30 + hb, 3, 1, "#b5523b"); }
    else { r(33, 28 + hb, 6, 1, "#8a4b3a"); r(38, 27 + hb, 2, 1, "#8a4b3a"); }
  }

  // ---- Ritter Falk (Arena-Kämpfer, Anker 412,272; Sprite 124×134, Zeichnung in Planmaßen + Versatz) ----
  function paintFighter(g, t, talking, ox, oy) {
    const OX = ox === undefined ? 14 : ox, OY = oy === undefined ? 8 : oy;
    const r = (x, y, w, h, c) => fx(g, x + OX, y + OY, w, h, c);
    const line = (x0, y0, x1, y1, th, c) => fxLine(g, x0 + OX, y0 + OY, x1 + OX, y1 + OY, th, c);
    const talk = talking || (Math.sin(t * 3.1) * Math.sin(t * 0.7) > 0.5);
    const bob = Math.round(Math.sin(t * 1.8) * 0.8);
    // Beine, Knieplatten, Stiefel
    r(22, 82, 12, 22, "#4a3a2c"); r(38, 82, 12, 22, "#4a3a2c"); r(22, 84, 3, 17, "#5e4a38"); r(39, 84, 3, 17, "#5e4a38"); r(32, 84, 2, 18, "#3a2c20");
    r(22, 92, 10, 5, "#8a8f98"); r(23, 92, 6, 1, "#b9c0c8"); r(22, 96, 10, 1, "#6f757e"); r(40, 92, 10, 5, "#8a8f98"); r(41, 92, 6, 1, "#b9c0c8"); r(40, 96, 10, 1, "#6f757e");
    r(22, 90, 10, 1, "#3a2c20"); r(40, 90, 10, 1, "#3a2c20");
    r(20, 103, 16, 10, "#2e2018"); r(38, 103, 16, 10, "#2e2018"); r(20, 103, 16, 2, "#4a3a2c"); r(38, 103, 16, 2, "#4a3a2c");
    r(18, 108, 4, 6, "#2e2018"); r(52, 108, 3, 6, "#2e2018"); r(21, 107, 13, 1, "#5a4632"); r(39, 107, 13, 1, "#5a4632");
    // Tunika
    r(18, 48 + bob, 32, 38, "#c2483d"); r(18, 48 + bob, 4, 34, "#e07868"); r(44, 54 + bob, 6, 30, "#9c3a32"); r(33, 52 + bob, 2, 30, "#a8342b");
    r(18, 82 + bob, 32, 3, "#e6bb58"); r(18, 85 + bob, 32, 2, "#b98a2e"); r(22, 84 + bob, 2, 2, "#fff3c4"); r(30, 84 + bob, 2, 2, "#fff3c4"); r(38, 84 + bob, 2, 2, "#fff3c4"); r(46, 84 + bob, 2, 2, "#fff3c4");
    // Lederriemen + Sonnenemblem
    line(22, 50 + bob, 42, 74 + bob, 3, "#6b4a2f"); r(31, 60 + bob, 5, 5, "#e6bb58"); r(32, 59 + bob, 3, 1, "#fff3c4"); r(32, 65 + bob, 3, 1, "#fff3c4"); r(30, 61 + bob, 1, 3, "#fff3c4"); r(36, 61 + bob, 1, 3, "#fff3c4"); r(33, 62 + bob, 1, 1, "#8a6a2a");
    // Gürtel
    r(17, 72 + bob, 34, 6, "#6b4a2f"); r(17, 72 + bob, 34, 1, "#8a6544"); r(31, 71 + bob, 8, 8, "#e6bb58"); r(32, 72 + bob, 6, 1, "#fff3c4"); r(33, 73 + bob, 4, 4, "#8a6a2a");
    // Schulterschutz + Halsberge
    r(12, 44 + bob, 14, 11, "#8a8f98"); r(13, 44 + bob, 10, 2, "#c9d0d8"); r(14, 52 + bob, 12, 2, "#6f757e"); r(12, 55 + bob, 14, 1, "#e6bb58"); r(14, 47 + bob, 1, 5, "#e6bb58");
    r(42, 44 + bob, 14, 11, "#8a8f98"); r(43, 44 + bob, 10, 2, "#c9d0d8"); r(44, 52 + bob, 12, 2, "#6f757e"); r(42, 55 + bob, 14, 1, "#e6bb58"); r(55, 47 + bob, 1, 5, "#e6bb58");
    r(26, 44 + bob, 16, 6, "#8a8f98"); r(28, 44 + bob, 10, 1, "#c9d0d8"); r(26, 49 + bob, 16, 1, "#e6bb58");
    // linker Arm (Hand an der Hüfte)
    line(16, 53 + bob, 9, 64 + bob, 7, "#c2483d"); line(16, 53 + bob, 10, 63 + bob, 2, "#e07868");
    line(9, 64 + bob, 14, 73 + bob, 6, "#6b4a2f"); line(9, 64 + bob, 13, 72 + bob, 2, "#8a6544");
    r(13, 72 + bob, 7, 6, "#f0c9a4"); r(13, 72 + bob, 2, 4, "#f8d9b8"); r(13, 77 + bob, 7, 1, "#d9a87f");
    // Kopf mit Helm
    r(28, 40 + bob, 12, 6, "#e2b48c"); r(28, 40 + bob, 12, 2, "#c99a78");
    r(24, 18 + bob, 20, 21, "#f0c9a4"); r(25, 20 + bob, 3, 15, "#f8d9b8"); r(40, 20 + bob, 4, 16, "#e2b48c"); r(27, 37 + bob, 14, 2, "#d9a87f");
    r(22, 26 + bob, 2, 5, "#e8b992"); r(44, 26 + bob, 2, 5, "#d9a87f");
    r(22, 28 + bob, 3, 8, "#6b4a2f"); r(43, 28 + bob, 3, 8, "#5a3c26");
    r(21, 8 + bob, 26, 14, "#8a8f98"); r(23, 8 + bob, 18, 3, "#b9c0c8"); r(25, 9 + bob, 6, 2, "#e6edf3"); r(42, 10 + bob, 5, 12, "#6f757e");
    r(20, 20 + bob, 28, 3, "#6f757e"); r(20, 20 + bob, 28, 1, "#aab1ba"); r(22, 21 + bob, 2, 2, "#e6bb58"); r(33, 21 + bob, 2, 2, "#e6bb58"); r(44, 21 + bob, 2, 2, "#e6bb58");
    r(32, 21 + bob, 4, 11, "#8a8f98"); r(32, 22 + bob, 1, 9, "#c9d0d8");
    r(20, 22 + bob, 3, 7, "#8a8f98"); r(45, 22 + bob, 3, 7, "#6f757e");
    // Federbusch
    r(30, 2 + bob, 6, 6, "#c2483d"); r(26, 3 + bob, 6, 4, "#c2483d"); r(22, 5 + bob, 6, 4, "#9c3a32"); r(19, 8 + bob, 5, 3, "#9c3a32"); r(29, 2 + bob, 3, 3, "#e07868");
    // Augen, Brauen, Narbe, Nase, Mund
    r(27, 24 + bob, 5, 1, "#6b4a2f"); r(37, 24 + bob, 5, 1, "#6b4a2f");
    r(28, 26 + bob, 3, 2, "#2e2018"); r(28, 26 + bob, 1, 1, "#ffffff"); r(37, 26 + bob, 3, 2, "#2e2018"); r(37, 26 + bob, 1, 1, "#ffffff");
    r(26, 23 + bob, 1, 2, "#ecd0c0"); r(25, 25 + bob, 1, 1, "#ecd0c0");
    r(33, 28 + bob, 3, 4, "#dba67c"); r(32, 31 + bob, 4, 1, "#d9a87f"); r(27, 31 + bob, 3, 2, "#e8b09a"); r(40, 31 + bob, 3, 2, "#e0a588");
    if (talk) { r(30, 35 + bob, 8, 3, "#6b3328"); r(32, 37 + bob, 4, 1, "#b5523b"); }
    else { r(30, 35 + bob, 8, 1, "#8a4b3a"); }
    // Schwertarm (schwingt auf und ab)
    const a = -1.12 + Math.sin(t * 2.2) * 0.52 + Math.sin(t * 0.9) * 0.16;
    const sx = 50, sy = 58 + bob;
    const bx = Math.cos(a), by = Math.sin(a);
    const px = -by, py = bx;
    const handX = sx + bx * 16, handY = sy + by * 16;
    const elX = sx + bx * 8, elY = sy + by * 8;
    line(sx, sy, elX, elY, 8, "#c2483d"); line(sx + 0.5, sy - 0.5, elX, elY - 0.5, 2, "#e07868");
    line(elX, elY, handX, handY, 6, "#6b4a2f"); line(elX, elY - 0.5, handX, handY - 0.5, 2, "#8a6544");
    // Knauf, Griff, Parierstange
    for (let i = -9; i <= 5; i++) r(handX + bx * i - 2, handY + by * i - 2, 4, 4, i < -5 ? "#8a6a2a" : (i % 3 === 0 ? "#e6bb58" : "#6b4a2f"));
    for (let k = -9; k <= 9; k++) {
      const col = k < -3 ? "#ffe58c" : k > 4 ? "#b98a2e" : "#e6bb58";
      r(handX + bx * 7 + px * k - 1.5, handY + by * 7 + py * k - 1.5, 3, 3, col);
    }
    r(handX + bx * 7 + px * 11 - 2, handY + by * 7 + py * 11 - 2, 4, 4, "#e6bb58");
    r(handX + bx * 7 - px * 11 - 2, handY + by * 7 - py * 11 - 2, 4, 4, "#e6bb58");
    // Klinge
    const bEnd = 43;
    for (let i = 9; i <= bEnd; i++) {
      for (let k = -2; k <= 2; k++) {
        if (i > bEnd - 4 && Math.abs(k) > Math.round((bEnd - i) * 0.9)) continue;
        let col = k < 0 ? "#eef4f9" : k === 0 ? "#d9e2ea" : k === 1 ? "#b9c4cf" : "#8a939c";
        if (k === -2) col = "#ffffff";
        if (i % 9 === 0 && k === -1) col = "#ffffff";
        r(handX + bx * i + px * k, handY + by * i + py * k, 2, 2, col);
      }
    }
    r(handX + bx * 8 - 2, handY + by * 8 - 2, 4, 4, "#8a6544");
    // Hand über dem Griff
    r(handX - 3, handY - 3, 7, 7, "#f0c9a4"); r(handX - 3, handY - 3, 3, 3, "#f8d9b8"); r(handX + 2, handY, 2, 4, "#e2b48c"); r(handX - 1, handY + 3, 1, 1, "#d9a87f"); r(handX + 1, handY + 3, 1, 1, "#d9a87f");
    // Funkeln an der Schwertspitze
    const tipX = Math.round(handX + bx * (bEnd + 1)) + OX, tipY = Math.round(handY + by * (bEnd + 1)) + OY;
    const tw = 0.5 + 0.5 * Math.sin(t * 6.5);
    if (tw > 0.35) {
      fx(g, tipX - 1, tipY - 1, 3, 3, "#ffffff");
      if (tw > 0.7) {
        fx(g, tipX - 5, tipY, 2, 2, "#fff3c4"); fx(g, tipX + 4, tipY, 2, 2, "#fff3c4"); fx(g, tipX, tipY - 5, 2, 2, "#fff3c4"); fx(g, tipX, tipY + 4, 2, 2, "#fff3c4");
      }
    }
  }

  function paintNpcSprite(id) {
    const s = ensureNpcSprite(id);
    const def = NPC_SPRITES[id];
    const g = s.base.g;
    g.clearRect(0, 0, def.w, def.h);
    const talking = npcDialog === id;
    if (id === "speaker") paintSpeaker(g, cityTime, talking);
    else if (id === "saddler") paintSaddler(g, cityTime, talking);
    else paintFighter(g, cityTime, talking);
    s.sil = silhouetteCanvas(s.base.c, "#ffffff");
    s.disp = compositeOutlined(s.base.c, silhouetteCanvas(s.base.c, "#2b2118"), 1);
    return s;
  }

  // Sattler: Pferd (Feinsprite) mit Bodenschatten
  function drawCitySattler() {
    const S = SCALE;
    ctx.save();
    ctx.fillStyle = "rgba(31, 42, 51, 0.24)";
    ctx.beginPath();
    ctx.ellipse(156 * S, 333 * S, 29 * S, 3.2 * S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const hs = ensureHorseSprite();
    hs.base.g.clearRect(0, 0, HORSE_SPRITE.w, HORSE_SPRITE.h);
    paintHorse(hs.base.g, cityTime);
    hs.sil = silhouetteCanvas(hs.base.c, "#ffffff");
    hs.disp = compositeOutlined(hs.base.c, silhouetteCanvas(hs.base.c, "#2b2118"), 1);
    drawFineSprite(ctx, hs.base, hs.sil, hs.disp, HORSE_POS.left, HORSE_POS.top, 0);
  }

  // zeichnet die drei Haupt-NPCs (Bürgermeister, Ausstatterin, Arena-Kämpfer) inkl. Hover-Umrandung
  function drawCityNpcs() {
    const S = SCALE, s = cityScene().npcs;
    const pulse = 0.8 + 0.2 * Math.sin(cityTime * 6.4);
    ctx.save();
    ctx.fillStyle = "rgba(31, 42, 51, 0.24)";
    ctx.beginPath(); ctx.ellipse(s.saddler.x * S, (s.saddler.y + 1) * S, 14 * S, 2.6 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.speaker.x * S, s.speaker.y * S, 18 * S, 2.8 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse((s.fighter.x + 2) * S, (s.fighter.y + 1) * S, 13 * S, 2.6 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    for (const id of ["saddler", "speaker", "fighter"]) {
      const def = NPC_SPRITES[id];
      const sp = paintNpcSprite(id);
      const left = s[id].x - def.fx * FINE, top = s[id].y - def.fy * FINE;
      drawFineSprite(ctx, sp.base, sp.sil, sp.disp, left, top, cityNpcHover === id ? pulse : 0);
    }
  }

  // Porträt im kleinen NPC-Dialog (Canvas 96×96, Ausschnitt aus dem Feinsprite)
  const NPC_PORTRAIT = {
    speaker: { sx: 14, sy: 0, sw: 50, sh: 50, bg: ["#e3cfa6", "#b99c6e", "#8f7454"], accent: "#c2483d" },
    saddler: { sx: 8, sy: 4, sw: 50, sh: 50, bg: ["#d6dfc8", "#a9bd97", "#7f9a70"], accent: "#4f7a45" },
    fighter: { sx: 22, sy: 6, sw: 52, sh: 52, bg: ["#ecd3b0", "#c99578", "#9c5a46"], accent: "#c2483d" },
  };
  function drawNpcPortrait() {
    if (!npcDialog) return;
    const pc = npcDom("npc-dialog-portrait");
    if (!pc || !pc.getContext) return;
    const cfg = NPC_PORTRAIT[npcDialog];
    if (!cfg) return;
    const g = pc.getContext("2d");
    g.imageSmoothingEnabled = false;
    const W = pc.width || 96, H = pc.height || 96;
    g.clearRect(0, 0, W, H);
    g.fillStyle = cfg.bg[0]; g.fillRect(0, 0, W, H);
    g.fillStyle = cfg.bg[1]; g.fillRect(0, Math.round(H * 0.55), W, Math.round(H * 0.3));
    g.fillStyle = cfg.bg[2]; g.fillRect(0, Math.round(H * 0.85), W, Math.round(H * 0.15));
    g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(0, Math.round(H * 0.16), Math.round(W * 0.14), Math.round(H * 0.5));
    g.fillStyle = cfg.accent; g.fillRect(Math.round(W * 0.82), Math.round(H * 0.08), Math.round(W * 0.08), Math.round(H * 0.3));
    g.fillStyle = "#f2cf5b"; g.fillRect(Math.round(W * 0.82), Math.round(H * 0.13), Math.round(W * 0.08), Math.max(2, Math.round(H * 0.035)));
    const sp = paintNpcSprite(npcDialog);
    g.drawImage(sp.base.c, cfg.sx, cfg.sy, cfg.sw, cfg.sh, 0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(0, 0, W, 2);
  }

  // Runde 34: Hilfsebene in Szenengröße für pixelgenaue Verdeckung
  let occCanvas = null, occCtx = null;
  function ensureOccCanvas() {
    if (occCanvas) return;
    occCanvas = document.createElement("canvas");
    occCanvas.width = SW;
    occCanvas.height = SH;
    occCtx = occCanvas.getContext("2d", { willReadFrequently: true });
  }
  // Zeichnet paint(g) in Szenenpixeln, löscht Pixel hinter Objekten (Tiefe > Grundlinie)
  // und kopiert das Ergebnis pixelgenau auf die Haupt-Leinwand.
  function drawDepthMasked(bx, by, bw, bh, baseline, paint) {
    ensureOccCanvas();
    bx = Math.max(0, Math.floor(bx)); by = Math.max(0, Math.floor(by));
    bw = Math.min(SW - bx, Math.ceil(bw)); bh = Math.min(SH - by, Math.ceil(bh));
    if (bw <= 0 || bh <= 0 || !occCtx) return;
    occCtx.clearRect(bx, by, bw, bh);
    occCtx.save();
    occCtx.imageSmoothingEnabled = false;
    paint(occCtx);
    occCtx.restore();
    if (cityDepthMap) {
      const img = occCtx.getImageData(bx, by, bw, bh);
      const d = img.data;
      for (let yy = 0; yy < bh; yy++) {
        const row = (by + yy) * SW + bx;
        for (let xx = 0; xx < bw; xx++) {
          const i = (yy * bw + xx) * 4;
          if (d[i + 3] === 0) continue;
          const dep = cityDepthMap[row + xx];
          if (dep && dep > baseline) d[i + 3] = 0;
        }
      }
      occCtx.putImageData(img, bx, by);
    }
    ctx.drawImage(occCanvas, bx, by, bw, bh, bx * SCALE, by * SCALE, bw * SCALE, bh * SCALE);
  }

  // malt das Tier in Szenenpixeln (1 px = 1 Einheit) auf eine beliebige Zeichenfläche
  function paintPet(g, key, p, x, y) {
    const moving = p.active && (p.mode === "walk" || p.mode === "chase" || p.mode === "flee" || p.mode === "enter" || p.mode === "leave");
    const frame = moving ? Math.floor(p.walked / 2.4) % 2 : 0;
    const d = p.dir;
    // weicher, pixeliger Schatten
    g.fillStyle = "rgba(31, 42, 51, 0.25)";
    const sw = key === "dog" ? 6 : key === "cat" ? 5 : 3;
    g.fillRect(x - sw, y, sw * 2, 1);
    g.fillRect(x - sw + 2, y + 1, sw * 2 - 4, 1);
    const mir = (dx, w, yy, h, col) => {
      g.fillStyle = col;
      g.fillRect(d > 0 ? x + dx : x - dx - w + 1, yy, w, h);
    };
    if (key === "dog") {
      mir(-5, 10, y - 6, 4, "#9a6a3f");
      mir(-5, 10, y - 6, 1, "#b5834f");
      mir(-1, 4, y - 7, 4, "#9a6a3f");
      mir(-1, 4, y - 4, 2, "#f2e6d0");
      mir(2, 4, y - 9, 4, "#9a6a3f");
      mir(5, 3, y - 8, 2, "#b5834f");
      mir(7, 1, y - 8, 1, "#2e241a");
      mir(2, 1, y - 10, 2, "#6f4826");
      mir(3, 1, y - 9, 1, "#2e241a");
      mir(3, 2, y - 5, 1, "#c94f4f");
      if (frame === 0) {
        mir(-5, 2, y - 2, 2, "#6f4826");
        mir(2, 2, y - 2, 2, "#6f4826");
      } else {
        mir(-6, 2, y - 3, 2, "#6f4826");
        mir(3, 2, y - 3, 2, "#6f4826");
      }
      mir(-7, 2, y - 8 - frame, 2, "#b5834f");
      mir(-8, 1, y - 7 - frame, 2, "#9a6a3f");
    } else if (key === "cat") {
      mir(-4, 8, y - 5, 3, "#8a8f98");
      mir(-4, 8, y - 5, 1, "#a9aeb6");
      mir(3, 3, y - 7, 3, "#8a8f98");
      mir(3, 1, y - 8, 1, "#8a8f98");
      mir(5, 1, y - 8, 1, "#8a8f98");
      mir(5, 1, y - 6, 1, "#4a4f57");
      mir(6, 1, y - 5, 1, "#f4c7c0");
      mir(-4, 6, y - 4, 1, "#c9ced6");
      if (frame === 0) {
        mir(-3, 2, y - 2, 2, "#71767f");
        mir(2, 2, y - 2, 2, "#71767f");
      } else {
        mir(-4, 2, y - 3, 2, "#71767f");
        mir(3, 2, y - 3, 2, "#71767f");
      }
      mir(-6, 2, y - 7 + frame, 1, "#8a8f98");
      mir(-7, 1, y - 9 + frame, 2, "#8a8f98");
      mir(3, 1, y - 4, 1, "#c94f4f");
    } else {
      mir(-2, 5, y - 3, 3, "#9a9fa8");
      mir(2, 3, y - 4, 3, "#b2b7bf");
      mir(2, 1, y - 5, 2, "#d9a2a2");
      mir(5, 1, y - 3, 1, "#2e241a");
      mir(3, 1, y - 3, 1, "#1f1a18");
      if (frame === 0) mir(-1, 2, y, 1, "#c9a2a2");
      else mir(0, 2, y, 1, "#c9a2a2");
      mir(-4, 2, y - 2, 1, "#d9a2a2");
    }
    // Runde 42: kleine Posen für Sitzen, Putzen, Schnüffeln und Bellen
    const pose = p.pose || "";
    if (pose === "sit") {
      if (key === "cat") { mir(-7, 4, y - 1, 1, "#71767f"); mir(-9, 2, y - 2, 1, "#8a8f98"); mir(1, 2, y - 3, 1, "#71767f"); mir(-3, 2, y - 1, 2, "#71767f"); }
      else if (key === "dog") { mir(-7, 3, y - 1, 1, "#6f4826"); mir(-9, 2, y - 2, 1, "#9a6a3f"); mir(1, 3, y - 3, 1, "#6f4826"); mir(-5, 2, y - 1, 2, "#6f4826"); }
    } else if (pose === "wash" && key === "cat") {
      const lick = Math.floor(p.t * 7) % 2;
      mir(4, 2, y - 10 - lick, 3, "#a9aeb6");
      mir(5, 1, y - 8 - lick, 1, "#f4c7c0");
      mir(-8, 2, y - 2 + lick, 2, "#8a8f98");
    } else if (pose === "sniff") {
      if (key === "dog") { mir(6, 2, y - 7, 1, "#2e241a"); mir(5, 1, y - 8, 1, "#f2e6d0"); }
      else if (key === "cat") { mir(5, 2, y - 6, 1, "#4a4f57"); mir(6, 1, y - 5, 1, "#f4c7c0"); }
      else { mir(5, 1, y - 2, 1, "#2e241a"); }
    } else if (key === "dog" && (pose === "bark" || p.activity === "bark") && Math.sin(p.t * 16) > 0) {
      mir(6, 2, y - 7, 1, "#9a6a3f");
      mir(7, 1, y - 6, 2, "#5a2a22");
    }
  }

  // Hund, Katze, Maus (2-Frame-Trab) – Runde 34 mit Tiefenverdeckung
  function drawPet(key) {
    const p = cityPets[key];
    if (!p || !p.active) return;
    const x = Math.round(p.x), y = Math.round(p.y);
    const a = p.alpha === undefined ? 1 : Math.max(0, Math.min(1, p.alpha));
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= a;
    drawDepthMasked(x - 11, y - 13, 23, 18, p.y, (g) => paintPet(g, key, p, x, y));
    ctx.restore();
  }

  // Runde 42: offene Türen (nur bei Hover/Fokus des Gebäudes). Jede Tür zeigt dunkles Inneres und
  // DASSELBE Türblatt-Modell wie die geschlossene Tür (Holz, Bretter, Fenster, Herz, Beschläge),
  // nur nach innen geklappt; der Rahmen bleibt stehen. Die Arena bekommt einen freien Bogen ohne Gitter.
  function drawCityDoorOverlay() {
    const id = cityOpen ? null : cityHoverBuilding;
    if (!id || id === "home") return;
    const d = cityDoor(id);
    if (!d) return;
    const S = SCALE;
    const fr = (x, y, w, h, col) => pxr(x, y, w, h, col);
    const pathDoor = () => {
      ctx.beginPath();
      if (d.arch) {
        const cx = (d.x0 + d.x1) / 2, rx = (d.x1 - d.x0) / 2;
        const cy = d.archCy || d.y0, ry = Math.max(1, d.archRy || rx);
        ctx.moveTo(d.x0 * S, d.y1 * S);
        ctx.lineTo(d.x0 * S, cy * S);
        ctx.ellipse(cx * S, cy * S, rx * S, ry * S, 0, Math.PI, 0, false);
        ctx.lineTo(d.x1 * S, d.y1 * S);
      } else {
        ctx.rect(d.x0 * S, d.y0 * S, (d.x1 - d.x0) * S, (d.y1 - d.y0) * S);
      }
      ctx.closePath();
    };
    const fillDoor = (col) => { ctx.fillStyle = col; pathDoor(); ctx.fill(); };
    const clipDoor = () => { ctx.save(); pathDoor(); ctx.clip(); };
    const poly = (pts, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * S, pts[0][1] * S);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * S, pts[i][1] * S);
      ctx.closePath();
      ctx.fill();
    };
    const quad = (x0, y0, x1, y1, x2, y2, x3, y3, col) => poly([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], col);
    if (id === "townhall") {
      fillDoor("#140e0a");
      clipDoor();
      poly([[d.x0 + 4, d.y1], [d.x1 - 4, d.y1], [d.x1 - 9, d.y1 - 10], [d.x0 + 9, d.y1 - 10]], "#2a1c14");
      poly([[d.x0 + 8, d.y1], [d.x1 - 8, d.y1], [d.x1 - 11, d.y1 - 5], [d.x0 + 11, d.y1 - 5]], "#3a2618");
      fr((d.x0 + d.x1) / 2 - 1, d.y0, 2, (d.y1 - d.y0) * 0.5, "#241712");
      // linker Flügel (Angel links, nach innen geklappt)
      quad(d.x0 + 0.5, d.archCy - 1, d.x0 + 9, d.archCy + 4, d.x0 + 9, d.y1 - 6, d.x0 + 0.5, d.y1, "#8a5c3c");
      quad(d.x0 + 1.5, d.archCy + 1, d.x0 + 7.5, d.archCy + 5.5, d.x0 + 7.5, d.y1 - 7, d.x0 + 1.5, d.y1 - 1.5, "#b07b4e");
      fr(d.x0 + 3.5, d.y1 - 7, 1, 4, "#d09c6e"); fr(d.x0 + 5, d.y1 - 6, 1, 5, "#8a5c38");
      fr(d.x0 + 2, d.archCy + 14, 5, 1, "#3a2f28"); fr(d.x0 + 2, d.archCy + 26, 5, 1, "#3a2f28");
      // rechter Flügel (Angel rechts)
      quad(d.x1 - 0.5, d.archCy - 1, d.x1 - 9, d.archCy + 4, d.x1 - 9, d.y1 - 6, d.x1 - 0.5, d.y1, "#7a4e32");
      quad(d.x1 - 1.5, d.archCy + 1, d.x1 - 7.5, d.archCy + 5.5, d.x1 - 7.5, d.y1 - 7, d.x1 - 1.5, d.y1 - 1.5, "#a5713f");
      fr(d.x1 - 6, d.y1 - 7, 1, 4, "#8a5c38"); fr(d.x1 - 4.5, d.y1 - 6, 1, 5, "#7a4c2e");
      fr(d.x1 - 7, d.archCy + 14, 5, 1, "#3a2f28"); fr(d.x1 - 7, d.archCy + 26, 5, 1, "#3a2f28");
      // Ringgriffe an den freien Kanten + Kranz am linken Flügel
      fr(d.x0 + 7, d.y1 - 26, 2, 2, "#e3b341"); fr(d.x0 + 7, d.y1 - 24, 1, 3, "#c9973f");
      fr(d.x1 - 9, d.y1 - 26, 2, 2, "#e3b341"); fr(d.x1 - 9, d.y1 - 24, 1, 3, "#c9973f");
      fr(d.x0 + 4, d.archCy + 9, 4, 5, "#3f6a32"); fr(d.x0 + 4, d.archCy + 9, 3, 1, "#7fae5c"); fr(d.x0 + 7, d.archCy + 12, 1, 1, "#d9573f");
      ctx.restore();
      fr(d.x0, d.y1 - 1, d.x1 - d.x0, 1, "#e6d0a4");
    } else if (id === "arena") {
      // offener Bogen: Gitter komplett weg, dunkles Inneres mit warmem Licht
      fillDoor("#1a120e");
      clipDoor();
      const cx = (d.x0 + d.x1) / 2;
      poly([[cx - 4, d.y1], [cx + 4, d.y1], [cx + 2, d.y0 + 4], [cx - 2, d.y0 + 4]], "#120c09");
      const gy = d.y1;
      poly([[d.x0 + 2, gy], [d.x1 - 2, gy], [d.x1 - 8, gy - 9], [d.x0 + 8, gy - 9]], "#8a5c38");
      poly([[d.x0 + 6, gy], [d.x1 - 6, gy], [d.x1 - 10, gy - 6], [d.x0 + 10, gy - 6]], "#c9863f");
      poly([[cx - 6, gy], [cx + 6, gy], [cx + 4, gy - 3], [cx - 4, gy - 3]], "#f2c45f");
      poly([[cx - 11, d.archCy + 2], [cx - 6, d.archCy + 2], [cx - 9, gy - 8], [cx - 16, gy - 8]], "rgba(255,224,150,0.16)");
      poly([[cx + 5, d.archCy + 2], [cx + 10, d.archCy + 2], [cx + 15, gy - 8], [cx + 8, gy - 8]], "rgba(255,224,150,0.13)");
      fr(d.x0 + 2, d.archCy + 6, 2, 14, "#3a2a20"); fr(d.x1 - 4, d.archCy + 6, 2, 14, "#3a2a20");
      fr(d.x0 + 4, d.archCy + 4, d.x1 - d.x0 - 8, 1, "#33241c");
      ctx.restore();
      fr(d.x0, d.y1 - 1, d.x1 - d.x0, 1, "#e8d6a8");
    } else if (id === "shop") {
      fillDoor("#0e0a08");
      clipDoor();
      poly([[d.x0 + 2, d.y1], [d.x1 - 2, d.y1], [d.x1 - 4, d.y1 - 8], [d.x0 + 4, d.y1 - 8]], "#241a12");
      // linkes Türblatt (Angel links), Holz wie die geschlossene Tür + kleines Fenster
      quad(d.x0 + 0.5, d.y0 + 0.5, d.x0 + 6, d.y0 + 3, d.x0 + 6, d.y1 - 3, d.x0 + 0.5, d.y1, "#8a5c34");
      quad(d.x0 + 1.5, d.y0 + 2, d.x0 + 5, d.y0 + 4, d.x0 + 5, d.y1 - 4.5, d.x0 + 1.5, d.y1 - 1.5, "#b98352");
      fr(d.x0 + 1.5, d.y0 + 2, 3.5, 1, "#d9a879");
      fr(d.x0 + 3, d.y0 + 11, 1, 14, "#96663d");
      quad(d.x0 + 2, d.y0 + 6, d.x0 + 4.5, d.y0 + 7, d.x0 + 4.5, d.y0 + 14, d.x0 + 2, d.y0 + 13.5, "#8fbcd6");
      fr(d.x0 + 2, d.y0 + 6, 2.5, 1, "#cfe8f4");
      fr(d.x0 + 4.5, d.y1 - 15, 1.5, 2, "#e8c268"); fr(d.x0 + 4.5, d.y1 - 15, 1, 1, "#fff3c4");
      ctx.restore();
      fr(d.x0, d.y1 - 1, d.x1 - d.x0, 1, "#b8ad9b");
    } else if (id === "saddler") {
      fillDoor("#0e0a08");
      clipDoor();
      poly([[d.x0 + 2, d.y1], [d.x1 - 2, d.y1], [d.x1 - 4, d.y1 - 8], [d.x0 + 4, d.y1 - 8]], "#2a1c12");
      quad(d.x0 + 0.5, d.y0 + 0.5, d.x0 + 6.5, d.y0 + 3, d.x0 + 6.5, d.y1 - 3, d.x0 + 0.5, d.y1, "#8a5c38");
      quad(d.x0 + 1.5, d.y0 + 2, d.x0 + 5.5, d.y0 + 4, d.x0 + 5.5, d.y1 - 4, d.x0 + 1.5, d.y1 - 1.5, "#b98352");
      fr(d.x0 + 1.5, d.y0 + 2, 4, 1, "#d9a879");
      fr(d.x0 + 3.2, d.y0 + 8, 1, 16, "#8a5c38");
      quad(d.x0 + 2, d.y0 + 4.5, d.x0 + 5, d.y0 + 5.5, d.x0 + 5, d.y0 + 12, d.x0 + 2, d.y0 + 11.5, "#8fbcd6");
      fr(d.x0 + 2, d.y0 + 4.5, 3, 1, "#cfe8f4");
      fr(d.x0 + 5, d.y1 - 14, 1.5, 2, "#e8c268"); fr(d.x0 + 5, d.y1 - 14, 1, 1, "#fff3c4");
      ctx.restore();
      fr(d.x0, d.y1 - 1, d.x1 - d.x0, 1, "#b8ad9b");
    } else if (id === "eggs") {
      fillDoor("#170f0c");
      clipDoor();
      poly([[d.x0 + 2, d.y1], [d.x1 - 2, d.y1], [d.x1 - 4, d.y1 - 9], [d.x0 + 4, d.y1 - 9]], "#33201a");
      poly([[d.x0 + 4, d.y1], [d.x1 - 4, d.y1], [d.x1 - 6, d.y1 - 4], [d.x0 + 6, d.y1 - 4]], "rgba(242,176,106,0.5)");
      // Echte Holztür mit Herz-Ausschnitt (wie die geschlossene), nach innen geklappt – KEIN rosa Blatt
      quad(d.x0 + 0.5, d.archCy + 0.5, d.x0 + 8, d.archCy + 4.5, d.x0 + 8, d.y1 - 6, d.x0 + 0.5, d.y1, "#8a5c38");
      quad(d.x0 + 1.5, d.archCy + 2.5, d.x0 + 6.5, d.archCy + 6, d.x0 + 6.5, d.y1 - 7, d.x0 + 1.5, d.y1 - 1.5, "#b98352");
      fr(d.x0 + 1.5, d.archCy + 2.5, 5, 1, "#d9a879");
      fr(d.x0 + 3.3, d.archCy + 8, 1, 18, "#96663d"); fr(d.x0 + 5.2, d.archCy + 7, 1, 21, "#96663d");
      const hx = d.x0 + 3, hy = d.archCy + 12;
      fr(hx, hy + 1, 4, 2, "#2a1814"); fr(hx + 1, hy, 1, 1, "#2a1814"); fr(hx + 3, hy, 1, 1, "#2a1814"); fr(hx + 1, hy + 3, 2, 1, "#2a1814");
      fr(d.x0 + 6.5, d.y1 - 16, 1.6, 2, "#ecc25c"); fr(d.x0 + 6.5, d.y1 - 16, 1, 1, "#fff3c4");
      ctx.restore();
      fr(d.x0, d.y1 - 1, d.x1 - d.x0, 1, "#bdb19a");
    } else if (id === "tierladen") {
      fillDoor("#0e0a08");
      clipDoor();
      poly([[d.x0 + 2, d.y1], [d.x1 - 2, d.y1], [d.x1 - 4, d.y1 - 7], [d.x0 + 4, d.y1 - 7]], "#241a12");
      quad(d.x0 + 0.5, d.y0 + 0.5, d.x0 + 5.5, d.y0 + 2.5, d.x0 + 5.5, d.y1 - 2.5, d.x0 + 0.5, d.y1, "#3f5f48");
      quad(d.x0 + 1.5, d.y0 + 2, d.x0 + 4.5, d.y0 + 3.5, d.x0 + 4.5, d.y1 - 4, d.x0 + 1.5, d.y1 - 1.5, "#5f8a6b");
      fr(d.x0 + 1.5, d.y0 + 2, 3, 1, "#7fae8a");
      fr(d.x0 + 3, d.y0 + 5, 1, 7, "#476a52");
      fr(d.x0 + 2.2, d.y0 + 4.2, 2.4, 2.4, "#f6ead0"); fr(d.x0 + 3.1, d.y0 + 5.1, 0.8, 0.8, "#8a5a38");
      fr(d.x0 + 4.2, d.y1 - 8, 1.2, 1.6, "#e8c268");
      ctx.restore();
      fr(d.x0, d.y1 - 1, d.x1 - d.x0, 1, "#b8ad9b");
    }
  }

  // Runde 34: Truck-Maße und Auspuffposition aus dem Manifest (Rückfall: 92 × 48)
  function truckDims() {
    const t = cityInfo && cityInfo.truck;
    return { w: (t && t.w) || 92, h: (t && t.h) || 48, ex: (t && t.exhaust) || { x: 90, y: 42 } };
  }
  // Wie viele Pakete stehen im Lastbereich? Jeder Einkauf (Skins, Ausrüstung, Deko, Eier,
  // Brutkasten) legt ein Paket dazu – höchstens fünf, damit die Ladefläche aufgeräumt bleibt.
  function truckCargoCount() {
    const n = owned.skins.length + owned.gear.length + owned.decos.length + owned.eggs.length + (incubator.owned ? 1 : 0);
    return Math.min(5, Math.max(0, n));
  }
  // Pakete im Lastbereich; Koordinaten wie im Truck-Bild (Ursprung links oben, 92 × 48).
  // Wird innerhalb der Truck-Transformation aufgerufen (auch gespiegelt).
  function drawTruckCargo() {
    const n = truckCargoCount();
    if (!n) return;
    const S = SCALE;
    const rect = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x * S), Math.round(y * S), Math.round(w * S), Math.round(h * S));
    };
    const box = (x, y, w, h, body, hi, lo, tape) => {
      rect(x, y, w, h, "#241a14");
      rect(x + 1, y + 1, w - 2, h - 2, body);
      rect(x + 1, y + 1, w - 2, 1, hi);
      rect(x + 1, y + h - 2, w - 2, 1, lo);
      if (tape) rect(x + Math.floor(w / 2) - 1, y, 2, h, tape);
    };
    if (n >= 1) { // Karton vorn
      box(56, 11, 11, 8, "#b07b48", "#d09a62", "#8a5c34", "#f2e6d0");
      rect(58, 14, 3, 2, "#f6ead0");
    }
    if (n >= 2) { // Karton Mitte mit Paketband
      box(68, 12, 11, 7, "#a06a3c", "#c48a56", "#7c5029", null);
      rect(73, 12, 1, 7, "#5f3d26");
      rect(68, 15, 11, 1, "#5f3d26");
    }
    if (n >= 3) { // kleines rosa Eier-Päckchen oben
      box(57, 6, 8, 5, "#f4a0b3", "#ffd0da", "#d9758f", "#fff6f2");
    }
    if (n >= 4) { // grüne Deko-Schachtel
      box(70, 7, 9, 5, "#5f8a4c", "#86b46e", "#44683a", "#f2cf5b");
    }
    if (n >= 5) { // schmale blaue Rolle hinten
      box(80, 10, 5, 9, "#4f86d9", "#86b4f2", "#2c5a9c", "#f6ead0");
    }
    // Schnee auf den oberen Kanten
    if (n >= 3) rect(59, 5, 4, 1, "#ffffff");
    if (n >= 4) rect(72, 6, 4, 1, "#ffffff");
    if (n >= 5) rect(81, 9, 3, 1, "#ffffff");
  }

  // geparkter Truck unten am Eingang der Stadt (schaut nach rechts, bereit zur Heimfahrt)
  function drawCityParkedTruck() {
    if (!truckImg) return;
    const S = SCALE;
    const tp = cityScene().truck;
    const cx = tp.cx, groundY = tp.groundY;
    const td = truckDims();
    ctx.fillStyle = "rgba(24, 30, 36, 0.30)";
    ctx.beginPath();
    ctx.ellipse(cx * S, (groundY - 1) * S, td.w * 0.45 * S, 5 * S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(cx * S), Math.round((groundY - td.h) * S));
    ctx.scale(-1, 1);
    ctx.drawImage(truckImg, -td.w / 2 * S, 0, td.w * S, td.h * S);
    ctx.translate(-td.w / 2 * S, 0);
    drawTruckCargo();
    ctx.restore();
  }

  // Runde 17: Rathausuhr – zeigt die aktuelle Uhrzeit, die Zeiger wandern mit (Sekundenzeiger rot)
  function drawCityClock() {
    const S = SCALE;
    const clk = cityScene().clock;
    const cx = clk.x, cy = clk.y, k = (clk.r || 10) / 10;
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;
    const hand = (angle, len, w, col) => {
      const dx = Math.sin(angle) * len, dy = -Math.cos(angle) * len;
      ctx.strokeStyle = col;
      ctx.lineWidth = w * S;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo((cx - dx * 0.18) * S, (cy - dy * 0.18) * S);
      ctx.lineTo((cx + dx) * S, (cy + dy) * S);
      ctx.stroke();
    };
    ctx.save();
    hand((hr / 12) * Math.PI * 2, 5.2 * k, 2.0, "#3a2a1c");
    hand((min / 60) * Math.PI * 2, 7.9 * k, 1.5, "#3a2a1c");
    hand((sec / 60) * Math.PI * 2, 8.5 * k, 0.7, "#b5523b");
    ctx.fillStyle = "#c9973f";
    ctx.beginPath();
    ctx.arc(cx * S, cy * S, 1.7 * k * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function cityClockInfo() {
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, "0");
    const hr = (d.getHours() % 12) + d.getMinutes() / 60;
    return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), label: p2(d.getHours()) + ":" + p2(d.getMinutes()), hourAngle: +(hr / 12 * 360).toFixed(1), minAngle: +((d.getMinutes() + d.getSeconds() / 60) / 60 * 360).toFixed(1), secAngle: +((d.getSeconds() + d.getMilliseconds() / 1000) / 60 * 360).toFixed(1) };
  }

  // Runde 42: vier Zuschauer auf den Bänken am zugefrorenen See (Stil wie früher im Hintergrund)
  function drawCitySitter(sx, headY, coat, coatDark, hat, scarf, kid) {
    const w = kid ? 6 : 8;
    const bodyH = kid ? 9 : 11;
    pxr(sx - w / 2 - 1, headY, w + 2, bodyH + 1, "#2e2a2c");
    pxr(sx - w / 2, headY + 1, w, bodyH - 1, coat);
    pxr(sx + w / 2 - 2, headY + 1, 2, bodyH - 1, coatDark);
    pxr(sx - w / 2, headY + 1, w, 2, scarf);
    pxr(sx - 3, headY - 4, 6, 5, "#2e2a2c");
    pxr(sx - 2, headY - 3, 4, 3, "#f0c9a4");
    pxr(sx - 3, headY - 6, 6, 3, hat);
    pxr(sx - 2, headY - 7, 4, 1, hat);
    if (kid) pxr(sx - 1, headY - 8, 2, 1, "#ffffff");
  }
  function drawCitySitters() {
    const b = cityScene().lake.benches || [];
    if (b[0]) {
      drawCitySitter(b[0].x - 5, b[0].y - 9, "#c7584b", "#9c4036", "#f6ead0", "#f2cf5b", false);
      drawCitySitter(b[0].x + 4, b[0].y - 7, "#e6bb58", "#b98d3e", "#c7584b", "#f6ead0", false);
    }
    if (b[1]) {
      drawCitySitter(b[1].x - 6, b[1].y - 9, "#4f86d9", "#2c4f9c", "#f2cf5b", "#f6ead0", false);
      drawCitySitter(b[1].x + 5, b[1].y - 8, "#5f8a4c", "#456d3b", "#f6ead0", "#c7584b", false);
    }
  }

  // Runde 42: ziehende Wolken am Himmel (der Hintergrund ist wolkenfrei; nur oben im Himmel)
  function makeCloudSprite(w, h, seed) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    let sd = seed >>> 0;
    const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const n = 4 + Math.floor(rnd() * 3);
    const lobes = [];
    for (let i = 0; i < n; i++) lobes.push({ x: 6 + ((i + 0.5) * (w - 12)) / n + (rnd() - 0.5) * 4, y: h * 0.58 - rnd() * h * 0.32, r: 3.4 + rnd() * 3.6 });
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let inside = false, core = false;
        for (const l of lobes) {
          const dx = (x + 0.5 - l.x) / l.r, dy = (y + 0.5 - l.y) / (l.r * 0.78);
          const d = dx * dx + dy * dy;
          if (d <= 1) inside = true;
          if (d <= 0.42) core = true;
        }
        if (y >= h * 0.56 && y < h - 2 && x >= 3 && x <= w - 4) inside = true;
        if (!inside) continue;
        let col = "#edf5fb";
        if (y >= h - 3) col = "#c3d8e8";
        else if (y >= h * 0.7) col = "#d5e5f1";
        else if (core && y < h * 0.58) col = "#ffffff";
        if (y < 3) col = "#ffffff";
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }
  function initCityClouds() {
    cityClouds = [];
    const specs = [
      { y: 7, w: 46, h: 15, x: 24, speed: 1.7, seed: 11 },
      { y: 18, w: 34, h: 12, x: 150, speed: 2.3, seed: 23 },
      { y: 5, w: 30, h: 10, x: 268, speed: 1.5, seed: 37 },
      { y: 24, w: 50, h: 16, x: 356, speed: 2.8, seed: 41 },
      { y: 12, w: 38, h: 13, x: 470, speed: 2.1, seed: 53 },
      { y: 30, w: 28, h: 10, x: 584, speed: 3.1, seed: 67 },
    ];
    for (const s of specs) cityClouds.push({ x: s.x, y: s.y, w: s.w, h: s.h, speed: s.speed, sprite: makeCloudSprite(s.w, s.h, s.seed), alpha: 0.92 });
  }
  function updateCityClouds(dt) {
    if (!cityClouds) return;
    for (const c of cityClouds) {
      c.x += c.speed * dt;
      if (c.x > SW + 20) c.x = -c.w - 12 - Math.random() * 40;
    }
  }
  function drawCityClouds() {
    if (!cityClouds) initCityClouds();
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const c of cityClouds) {
      const x = Math.round(c.x), y = Math.round(c.y);
      if (x > SW || x + c.w < 0) continue;
      ctx.globalAlpha = c.alpha;
      ctx.drawImage(c.sprite, x * S, y * S, c.w * S, c.h * S);
    }
    ctx.restore();
  }

  // Runde 42: die eine Rathausfahne weht im Wind (der Mast ist im Hintergrund)
  function drawCityFlag() {
    const f = cityScene().flag;
    const t = cityTime;
    const x0 = f.x + 2, y0 = f.y, w = f.w, h = f.h;
    pxr(f.x, y0 + 0.5, 2, 1, "#e3b341");
    pxr(f.x, y0 + h - 1.5, 2, 1, "#e3b341");
    for (let i = 0; i < w; i++) {
      const ph = t * 5.4 - i * 0.5;
      const amp = 0.4 + i * 0.085;
      const oy = Math.sin(ph) * amp;
      const fold = Math.sin(ph + 0.9);
      const hh = Math.max(5, Math.round(h - Math.abs(Math.cos(ph * 0.5 + 0.6)) * 1.6 - (i > w - 5 ? (w - i) * 0.25 : 0)));
      const top = Math.round(y0 + oy + (h - hh) / 2);
      const px = x0 + i;
      for (let j = 0; j < hh; j++) {
        let col;
        if (j <= 1 || j >= hh - 2) col = fold < -0.35 ? "#b98a2e" : fold > 0.35 ? "#ffe58c" : "#e3b341";
        else col = fold < -0.35 ? "#9c2f24" : fold > 0.35 ? "#e0584a" : "#c0392b";
        if (i >= 4 && i <= 12) {
          const ci = i - 8, cj = j - (hh / 2 - 0.5);
          const rr = Math.sqrt(ci * ci + cj * cj);
          if (rr <= 2.7) col = fold < -0.35 ? "#b98a2e" : "#f2cf5b";
          if (rr <= 1.5) col = fold < -0.35 ? "#2f5a3a" : "#3f8a4c";
        }
        pxr(px, top + j, 1, 1, col);
      }
      if (i === 0) pxr(px, top, 1, hh, "rgba(255,255,255,0.14)");
      if (i === w - 1) pxr(px, top, 1, hh, "rgba(60,20,15,0.25)");
    }
  }

  // Runde 42: Vorderkante des Gullydeckels über der Maus, damit sie sichtbar hinein- und hinausklettert
  function drawManholeMouseLip() {
    const p = cityPets.mouse, m = cityScene().manhole;
    if (!p.active || (p.mode !== "emerge" && p.mode !== "dive")) return;
    const S = SCALE;
    ctx.save();
    ctx.fillStyle = "#3a3835";
    ctx.beginPath(); ctx.ellipse(m.x * S, (m.y + 0.8) * S, (m.rx - 0.8) * S, (m.ry - 0.2) * S, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#6f6d67";
    ctx.beginPath(); ctx.ellipse(m.x * S, (m.y + 0.4) * S, (m.rx - 2.6) * S, (m.ry - 1.4) * S, 0, 0, Math.PI); ctx.fill();
    ctx.restore();
  }

  // Runde 42: weiße, sanft pulsierende Hover-Umrandung für das ganze Gebäude (oder den Truck)
  function drawCityHoverOutline() {
    const id = cityOpen ? null : cityHoverBuilding;
    if (!id || drive.active) return;
    const S = SCALE;
    const pulse = 0.8 + 0.2 * Math.sin(cityTime * 6.0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (id === "home") {
      if (!truckImg) { ctx.restore(); return; }
      if (!truckSil) {
        const c = document.createElement("canvas");
        c.width = truckImg.naturalWidth || truckImg.width; c.height = truckImg.naturalHeight || truckImg.height;
        const g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.drawImage(truckImg, 0, 0);
        g.globalCompositeOperation = "source-in";
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, c.width, c.height);
        truckSil = c;
      }
      const tp = cityScene().truck, td = truckDims();
      ctx.globalAlpha = pulse;
      for (const o of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5], [-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) {
        ctx.save();
        ctx.translate(Math.round((tp.cx + o[0]) * S), Math.round((tp.groundY - td.h + o[1]) * S));
        ctx.scale(-1, 1);
        ctx.drawImage(truckSil, -td.w / 2 * S, 0, td.w * S, td.h * S);
        ctx.restore();
      }
    } else {
      const o = cityOutlines[id];
      if (!o || !o.img) { ctx.restore(); return; }
      ctx.globalAlpha = pulse;
      ctx.drawImage(o.img, Math.round(o.x * S), Math.round(o.y * S), Math.round(o.w * S), Math.round(o.h * S));
    }
    ctx.restore();
  }

  function drawCity() {
    if (!cityBgImg) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Runde 22: Die ganze Stadt laesst sich in der Layout-Werkstatt horizontal verschieben.
    // Die Randstreifen werden mit dem gegenüberliegenden Bildrand gefüllt.
    ctx.translate(Math.round(cityShiftX * SCALE), 0);
    ctx.drawImage(cityBgImg, -CW, 0, CW, CH);
    ctx.drawImage(cityBgImg, CW, 0, CW, CH);
    ctx.drawImage(cityBgImg, 0, 0, CW, CH);
    drawCityClouds();
    drawCityFlag();
    drawCityClock();
    drawCityKids();
    drawCitySitters();
    drawCityDoorOverlay();
    drawCitySattler();
    drawCityNpcs();
    // Runde 42: Tiere laufen auf Straßen, nach Grundlinie sortiert und von Objekten verdeckt.
    const petOrder = Object.values(cityPets).filter((p) => p.active).sort((a, b) => a.y - b.y);
    for (const p of petOrder) drawPet(p.key);
    drawManholeMouseLip();
    drawCityParkedTruck();
    drawCityHoverOutline();
    ctx.restore();
    if (npcDialog) drawNpcPortrait();
    if (cityFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, cityFlash / 0.45);
      ctx.fillStyle = "#f7fbfd";
      ctx.fillRect(0, 0, CW, CH);
      ctx.restore();
    }
  }

  function drawTravelPine(x, baseY, h, seed) {
    const S = SCALE;
    ctx.fillStyle = "#5a4030";
    ctx.fillRect((x - 1) * S, (baseY - 5) * S, 3 * S, 6 * S);
    for (let r = 0; r < h; r++) {
      const t = r / h;
      const half = Math.round(h * 0.26 * (0.2 + 0.8 * t) * (0.72 + 0.28 * Math.abs(Math.sin(r * 0.55 + seed))));
      const y = baseY - 5 - h + r;
      let col = r % 3 === 0 ? "#3f6a4f" : "#558569";
      if (r < h * 0.3 || (((r + seed * 3) % 7) < 2 && ((r + seed) % 3) === 0)) col = r < h * 0.2 ? "#f4f9fc" : "#dceaf1";
      ctx.fillStyle = col;
      ctx.fillRect((x - half) * S, y * S, (half * 2 + 1) * S, S);
    }
  }

  function drawTravelTruck(dir, t) {
    if (!truckImg) return;
    const S = SCALE;
    const cx = 296;
    const groundY = 296;
    const td = truckDims();
    const bounce = Math.round(Math.sin(t * 17) * 1.1);
    const topY = groundY - td.h + bounce;
    ctx.fillStyle = "rgba(24, 30, 36, 0.32)";
    ctx.beginPath();
    ctx.ellipse(cx * S, (groundY - 1) * S, td.w * 0.45 * S, 5 * S, 0, 0, Math.PI * 2);
    ctx.fill();
    // Runde 34: Abgaswolken steigen am echten Auspuff (hinten unten) auf und ziehen nach hinten weg
    const tipX = cx - dir * (td.ex.x - td.w / 2); // Auspuffspitze je nach Fahrtrichtung hinten
    const tipY = topY + td.ex.y;
    for (let k = 0; k < 7; k++) {
      const age = wrapMod(t * 0.95 + k / 7, 1);
      const px = tipX - dir * (2 + age * 26) + Math.sin(age * 6 + k * 1.7) * 1.5;
      const py = tipY - 1 - age * 13;
      const sz = Math.max(1, Math.round(1.2 + age * 3));
      ctx.fillStyle = "rgba(232, 238, 242, " + (0.55 * (1 - age) * (1 - age)).toFixed(2) + ")";
      ctx.fillRect(Math.round((px - sz / 2) * S), Math.round((py - sz / 2) * S), sz * S, sz * S);
    }
    // Schneestaub an den Rädern
    for (let k = 0; k < 4; k++) {
      const age = wrapMod(t * 1.9 + k / 4, 1);
      const px = cx - dir * (30 + age * 54);
      const py = groundY - 2 - age * 7;
      ctx.fillStyle = "rgba(244, 249, 252, " + (0.7 * (1 - age)).toFixed(2) + ")";
      ctx.fillRect(Math.round(px * S), Math.round(py * S), 2 * S, 2 * S);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(cx * S), Math.round(topY * S));
    // Das Truck-Bild schaut nativ nach links. Runde 14: In die Stadt geht es nach links (unverändert),
    // zurück zum Hof nach rechts (gespiegelt).
    if (dir > 0) ctx.scale(-1, 1);
    ctx.drawImage(truckImg, -td.w / 2 * S, 0, td.w * S, td.h * S);
    ctx.translate(-td.w / 2 * S, 0);
    drawTruckCargo();
    ctx.restore();
  }

  function drawTravel() {
    const S = SCALE;
    const toCity = drive.to === "city";
    // Runde 14: Der Hof liegt rechts, die Stadt links – Hinfahrt nach links, Rückfahrt nach rechts.
    const dir = toCity ? -1 : 1;
    const sc = drive.t * 195;
    const t = drive.t;
    let y0 = 0;
    for (const [yEnd, col] of TRAVEL_SKY) {
      ctx.fillStyle = col;
      ctx.fillRect(0, y0 * S, CW, (yEnd - y0) * S);
      y0 = yEnd;
    }
    // blasse Wintersonne
    const sunX = 500, sunY = 44;
    for (const [r, col] of [[13, "#fff6da"], [8, "#ffe9ae"]]) {
      ctx.fillStyle = col;
      for (let dy = -r; dy <= r; dy++) {
        const half = Math.round(Math.sqrt(Math.max(0, 1 - (dy / r) * (dy / r))) * r);
        ctx.fillRect((sunX - half) * S, (sunY + dy) * S, half * 2 * S, S);
      }
    }
    // ferne und mittlere Hügel
    const hill = (baseY, amp, wave, col, rim, speed, fillTo) => {
      for (let x = 0; x < SW; x++) {
        const k = x + dir * sc * speed;
        const h = Math.round(amp * Math.sin(k / wave) + amp * 0.42 * Math.sin(k / (wave * 0.41) + 1.6));
        const top = baseY - h;
        ctx.fillStyle = col;
        ctx.fillRect(x * S, top * S, S, (fillTo - top) * S);
        ctx.fillStyle = rim;
        ctx.fillRect(x * S, top * S, S, 2 * S);
      }
    };
    hill(104, 15, 74, "#a3c0cc", "#e7f1f5", 0.2, 150);
    hill(132, 10, 48, "#8eab9b", "#eef5f2", 0.42, 182);
    // Schneefeld
    ctx.fillStyle = "#dde8ee";
    ctx.fillRect(0, 150 * S, CW, 210 * S);
    for (let i = 0; i < 9; i++) {
      const y = 172 + i * 24;
      const off = wrapMod(-dir * sc * 0.55 + i * 97, SW + 160) - 80;
      ctx.fillStyle = i % 2 ? "#d0dee7" : "#e7f0f5";
      ctx.fillRect(off * S, y * S, 150 * S, 2 * S);
      ctx.fillRect((wrapMod(off + 260, SW + 160) - 80) * S, (y + 7) * S, 110 * S, 2 * S);
    }
    // kleine Schneehügel am Wegesrand
    for (let i = 0; i < 12; i++) {
      const x = wrapMod(i * 67 - dir * sc * 0.7, SW + 100) - 50;
      const y = 162 + ((i * 41) % 54);
      ctx.fillStyle = "rgba(160, 190, 205, 0.45)";
      ctx.fillRect((x - 7) * S, (y + 2) * S, 14 * S, 2 * S);
      ctx.fillStyle = "#f6fafc";
      ctx.fillRect((x - 5) * S, y * S, 10 * S, 2 * S);
      ctx.fillRect((x - 2) * S, (y - 1) * S, 5 * S, S);
    }
    // verschneite Bäume im Mittelgrund
    for (let i = 0; i < 12; i++) {
      const x = Math.round(wrapMod(i * 61 - dir * sc * 1.05 + 23, SW + 130) - 65);
      const by = 160 + ((i * 53) % 20);
      drawTravelPine(x, by, 30 + ((i * 29) % 26), i);
    }
    // Straße
    ctx.fillStyle = "#6a717a";
    ctx.fillRect(0, 232 * S, CW, 76 * S);
    ctx.fillStyle = "#5e656d";
    ctx.fillRect(0, 250 * S, CW, 10 * S);
    ctx.fillRect(0, 280 * S, CW, 10 * S);
    ctx.fillStyle = "#7d858d";
    ctx.fillRect(0, 232 * S, CW, 2 * S);
    // Mittellinie zieht vorbei
    ctx.fillStyle = "#f2e8c8";
    const period = 56;
    const dOff = wrapMod(-dir * sc * 1.6, period);
    for (let x = dOff - period; x < SW + period; x += period) ctx.fillRect(x * S, 266 * S, 28 * S, 4 * S);
    // Schneeränder an der Straße
    ctx.fillStyle = "#f4f9fc";
    for (let x = 0; x < SW; x++) {
      const k = x + dir * sc * 1.3;
      const h1 = 2 + Math.round(1.6 + 1.6 * Math.sin(k / 17) + 1 * Math.sin(k / 5.3));
      const h2 = 2 + Math.round(1.6 + 1.6 * Math.sin(k / 21 + 2) + 1 * Math.sin(k / 6.1));
      ctx.fillRect(x * S, (232 - h1) * S, S, Math.max(1, h1) * S);
      ctx.fillRect(x * S, 308 * S, S, Math.max(1, h2) * S);
    }
    // Vordergrund-Schneewehe
    ctx.fillStyle = "#f2f8fb";
    ctx.fillRect(0, 310 * S, CW, 50 * S);
    for (let i = 0; i < 8; i++) {
      const x = wrapMod(i * 97 - dir * sc * 1.75, SW + 120) - 60;
      const y = 318 + ((i * 37) % 30);
      ctx.fillStyle = "#dbe8ef";
      ctx.fillRect(x * S, y * S, 34 * S, 2 * S);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect((x + 8) * S, (y - 2) * S, 16 * S, 2 * S);
    }
    // Truck
    drawTravelTruck(dir, t);
    // Ankunft und Abfahrt: weicher Weiß-Übergang
    const rem = drive.dur - drive.t;
    const fade = Math.max(rem < 0.55 ? 1 - rem / 0.55 : 0, drive.t < 0.3 ? 1 - drive.t / 0.3 : 0);
    if (fade > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, fade);
      ctx.fillStyle = "#f7fbfd";
      ctx.fillRect(0, 0, CW, CH);
      ctx.restore();
    }
  }

  /* ---------- Vögel: Gruppen am Himmel, sitzend auf Dächern, weit weg in V-Form (Runde 21) ---------- */
  const BIRD_DY = [0, 6, -6, 11, -11];

  function spawnFlock(n) {
    if (!birdInfo) return 0;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const kinds = birdInfo.kinds || 6;
    const kind = Math.floor(Math.random() * kinds);
    const mixed = Math.random() < 0.3; // manchmal ein gemischter Schwarm
    const count = Math.max(1, Math.min(6, n || 2 + Math.floor(Math.random() * 4)));
    const leaderX = dir > 0 ? -16 : SW + 16;
    const baseY = 20 + Math.random() * 50;
    const speed = 40 + Math.random() * 24;
    const ph0 = Math.random() * 6.28;
    for (let i = 0; i < count; i++) {
      birds.push({
        x: leaderX - dir * i * 11,
        y: baseY,
        baseY: baseY + BIRD_DY[Math.min(i, 5)],
        dir, speed,
        kind: mixed ? Math.floor(Math.random() * kinds) : kind,
        phase: ph0 + i * 0.55, amp: 2.2,
      });
    }
    birdFlocks += 1;
    return count;
  }

  // Setzt einen Vogel selten auf ein Hausdach oder Scheunendach.
  function spawnPerchedBird() {
    if (!birdInfo) return null;
    // Runde 34: In der Stadt sitzen Vögel auf Dachfirsten, Laternen und dem Arena-Rand.
    if (sceneMode === "city") {
      const used = new Set(perched.filter((p) => p.host === "city").map((p) => p.ox + "," + p.oy));
      const free = CITY_PERCHES.filter((c) => !used.has(c[0] + "," + c[1]));
      if (!free.length) return null;
      const c = free[Math.floor(Math.random() * free.length)];
      const p = {
        kind: Math.floor(Math.random() * (birdInfo.kinds || 6)),
        host: "city", ox: c[0], oy: c[1],
        dir: Math.random() < 0.5 ? 1 : -1,
        t: 0, life: 7 + Math.random() * 7, phase: Math.random() * 6.28,
      };
      perched.push(p);
      return p;
    }
    if (sceneMode !== "farm") return null;
    const hosts = [];
    if (layout.house) hosts.push({ host: "house", spots: [[-30, -114], [4, -117], [34, -110]] });
    if (layout.shed) hosts.push({ host: "shed", spots: [[-12, -59], [12, -61]] });
    if (!hosts.length) return null;
    for (let t = 0; t < 6; t++) {
      const h = hosts[Math.floor(Math.random() * hosts.length)];
      const off = h.spots[Math.floor(Math.random() * h.spots.length)];
      if (perched.some((p) => p.host === h.host && p.ox === off[0] && p.oy === off[1])) continue;
      const p = {
        kind: Math.floor(Math.random() * (birdInfo.kinds || 6)),
        host: h.host, ox: off[0], oy: off[1],
        dir: Math.random() < 0.5 ? 1 : -1,
        t: 0, life: 7 + Math.random() * 7, phase: Math.random() * 6.28,
      };
      perched.push(p);
      return p;
    }
    return null;
  }
  function perchPos(p) {
    if (p.host === "city") return { x: p.ox, y: p.oy };
    const o = layout[p.host];
    if (!o) return { x: p.ox, y: 100 };
    return { x: o.ax + p.ox, y: o.ay + p.oy };
  }

  // Weit entfernter Schwarm in V-Form: nur kleine dunkle Punkte, die hinter Bäumen verschwinden.
  function spawnFarFlock(n) {
    if (!birdInfo) return 0;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const count = Math.max(5, Math.min(11, n || 6 + Math.floor(Math.random() * 4)));
    const members = [];
    for (let i = 0; i < count; i++) {
      members.push({ row: i === 0 ? 0 : Math.ceil(i / 2), side: i % 2 ? -1 : 1, ph: Math.random() * 6.28 });
    }
    const f = {
      x: dir > 0 ? -26 : SW + 26,
      baseY: 8 + Math.random() * 38,
      dir, speed: 12 + Math.random() * 8,
      gapX: 4.4 + Math.random() * 1.6, gapY: 1.8 + Math.random() * 0.7,
      members,
    };
    farFlocks.push(f);
    birdFlocks += 1;
    return count;
  }
  function updateFarFlocks(dt) {
    for (let i = farFlocks.length - 1; i >= 0; i--) {
      const f = farFlocks[i];
      f.x += f.dir * f.speed * dt;
      if (f.x < -70 || f.x > SW + 70) farFlocks.splice(i, 1);
    }
  }
  function setupSkyColMask() {
    skyColMask = null;
    if (!bg) return;
    try {
      const c = document.createElement("canvas");
      c.width = SW; c.height = SH;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(bg, 0, 0, SW, SH);
      const d = g.getImageData(0, 0, SW, SH).data;
      const m = new Uint8Array(SW * SH);
      for (let i = 0; i < m.length; i++) {
        const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
        // Himmel (helles Blau) und ferne Hügel zählen; Schnee, Bäume und Wiese nicht.
        m[i] = b > r + 10 && b >= 150 && r < 236 && gg > r ? 1 : 0;
      }
      skyColMask = m;
    } catch (err) {
      skyColMask = null;
    }
  }
  function drawFarBirds() {
    if (!farFlocks.length || !skyColMask) return;
    ctx.save();
    for (const f of farFlocks) {
      for (let i = 0; i < f.members.length; i++) {
        const m = f.members[i];
        const x = Math.round(f.x - f.dir * m.row * f.gapX);
        const y = Math.round(f.baseY + m.side * m.row * f.gapY + Math.sin(elapsed * 4.4 + m.ph) * 0.7);
        if (x < 0 || x >= SW || y < 0 || y >= SH) continue;
        if (!skyColMask[y * SW + x]) continue; // hinter Bäumen und Dächern unsichtbar
        ctx.fillStyle = "#1c2630";
        ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
        if (m.row === 0) ctx.fillRect(x * SCALE, (y + (Math.sin(elapsed * 7 + m.ph) > 0 ? -1 : 1)) * SCALE, SCALE, SCALE);
      }
    }
    ctx.restore();
  }

  function updateBirds(dt) {
    if (!birdInfo) return;
    birdTimer -= dt;
    if (birdTimer <= 0) {
      if (sceneMode !== "drive") spawnFlock();
      birdTimer = 11 + Math.random() * 19;
    }
    // selten setzt sich ein Vogel auf ein Dach
    perchTimer -= dt;
    if (perchTimer <= 0) {
      if (Math.random() < 0.65) spawnPerchedBird();
      perchTimer = 15 + Math.random() * 17;
    }
    // weit entfernte V-Schwärme
    farTimer -= dt;
    if (farTimer <= 0) {
      if (sceneMode === "farm" && Math.random() < 0.8) spawnFarFlock();
      farTimer = 11 + Math.random() * 15;
    }
    for (let i = birds.length - 1; i >= 0; i--) {
      const b = birds[i];
      b.x += b.dir * b.speed * dt;
      b.y = b.baseY + Math.sin(elapsed * 2.1 + b.phase) * b.amp;
      if (b.x < -28 || b.x > SW + 28) birds.splice(i, 1);
    }
    for (let i = perched.length - 1; i >= 0; i--) {
      const p = perched[i];
      p.t += dt;
      if (p.t >= p.life) {
        const hp = perchPos(p);
        birds.push({ x: hp.x, y: hp.y, baseY: Math.max(12, hp.y - 3), dir: p.dir, speed: 44 + Math.random() * 12, kind: p.kind, phase: p.phase, amp: 1.8 });
        perched.splice(i, 1);
      }
    }
    updateFarFlocks(dt);
  }

  function callBirds(n) {
    if (!birdInfo || !birdSheet) return 0;
    return spawnFlock(n);
  }

  function drawBirds() {
    if (!birdSheet || !birdInfo || (!birds.length && !perched.length)) return;
    const fw = birdInfo.frameW, fh = birdInfo.frameH, fpk = birdInfo.framesPerKind || 4, kinds = birdInfo.kinds;
    ctx.imageSmoothingEnabled = false;
    // sitzende Vögel (auf Dächern): Frame 3 = angelegte Flügel
    for (const p of perched) {
      const hp = perchPos(p);
      const frame = (p.kind % kinds) * fpk + 3;
      const bob = Math.sin(elapsed * 2.2 + p.phase) * 0.4;
      ctx.save();
      ctx.translate(Math.round(hp.x * SCALE), Math.round((hp.y + bob) * SCALE));
      if (p.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(birdSheet, frame * fw, 0, fw, fh, -Math.round((fw * SCALE) / 2), -Math.round((fh - 1) * SCALE), fw * SCALE, fh * SCALE);
      ctx.restore();
    }
    for (const b of birds) {
      const k = Math.floor(elapsed * 8 + b.phase * 1.4) % 4;
      const ph = [0, 1, 2, 1][k];
      const frame = (b.kind % kinds) * fpk + ph;
      // Runde 34: In der Stadt verschwinden fliegende Vögel hinter Dächern, Bäumen und Laternen.
      if (sceneMode === "city") {
        const bx = Math.round(b.x - fw / 2) - 1, by = Math.round(b.y - fh / 2) - 1;
        drawDepthMasked(bx, by, fw + 2, fh + 2, b.y, (g) => {
          g.save();
          g.translate(Math.round(b.x), Math.round(b.y));
          if (b.dir < 0) g.scale(-1, 1);
          g.drawImage(birdSheet, frame * fw, 0, fw, fh, -Math.round(fw / 2), -Math.round(fh / 2), fw, fh);
          g.restore();
        });
        continue;
      }
      ctx.save();
      ctx.translate(Math.round(b.x * SCALE), Math.round(b.y * SCALE));
      if (b.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(birdSheet, frame * fw, 0, fw, fh, -Math.round((fw * SCALE) / 2), -Math.round((fh * SCALE) / 2), fw * SCALE, fh * SCALE);
      ctx.restore();
    }
  }

  /* ---------- Runde 10: Hasen, Edelsteine und kleine Romanze ---------- */
  function gemDefs() {
    return (manifest && manifest.scene && Array.isArray(manifest.scene.gems) && manifest.scene.gems) || [];
  }

  function updateGemsHud(pulse) {
    const gems = gemDefs();
    const kinds = gems.length || 6;
    gemEls.forEach((elm, i) => {
      const have = i < gemsCollected;
      elm.classList.toggle("is-have", have);
      const g = gems[i];
      elm.title = g ? g.name + (have ? " – in der Sammlung" : " – noch nicht gefunden") : "";
      if (pulse === i) {
        elm.classList.remove("hud__gem--gain");
        void elm.offsetWidth;
        elm.classList.add("hud__gem--gain");
      }
    });
    // Runde 13: Die Leiste zeigt Symbol + Anzahl der Edelsteine; die Sorten stehen im Titel.
    if (hudGemsEl) hudGemsEl.title = "Edelsteine: " + gemsWallet + " · Sorten in der Sammlung: " + Math.min(gemsCollected, kinds) + " von " + kinds;
  }

  function spawnHarePuff(h, gem) {
    const cols = gem ? [gem.light, gem.hi, gem.main, "#ffffff"] : ["#8fbe6e", "#cfe6b0", "#f6fbff", "#e9dcb9"];
    const n = gem ? 10 : 6;
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const sp = 18 + Math.random() * (gem ? 38 : 24);
      chips.push({
        x: h.x + (Math.random() - 0.5) * 10,
        y: h.y - 3 - Math.random() * 5,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        t: 0,
        life: 0.45 + Math.random() * 0.45,
        col: cols[(Math.random() * cols.length) | 0],
        size: Math.random() < 0.35 ? 2 : 1,
      });
    }
  }

  // Runde 19: Zufälliger Platz für ein Hasenloch – nicht auf Wegen, nicht bei Tieren, Gras, Pfützen oder Deko
  function hareSpawnFree(x, y, relaxed) {
    if (x < HARE_X0 || x > HARE_X1 || y < HARE_Y0 || y > HARE_Y1) return false;
    if (isBlocked(x, y, 15)) return false;
    if (pointNearPaths(x, y, 12)) return false;
    for (const z of fixedZones()) if (x > z.x0 - 16 && x < z.x1 + 16 && y > z.y0 - 16 && y < z.y1 + 16) return false;
    for (const key of ["house", "shed", "pen"]) {
      const o = layout[key];
      if (!o) continue;
      const ez = entranceZone(key, o.ax, o.ay);
      if (x > ez.x0 - 10 && x < ez.x1 + 10 && y > ez.y0 - 10 && y < ez.y1 + 10) return false;
    }
    if (relaxed) return true;
    for (const pd of puddleState.list) if (Math.hypot(pd.x - x, pd.y - y) < 30) return false;
    for (const a of animals) if (!stationOfAnimal(a.id) && Math.hypot(a.x - x, (a.y - y) * 1.35) < 32) return false;
    for (const g of grass) if (Math.hypot(g.x - x, g.y - y) < 20) return false;
    for (const d of placedDecos) { const def = decoDef(d.id); if (def && Math.abs(d.x - x) < def.w / 2 + 18 && Math.abs(d.y - y) < 20) return false; }
    for (const h of hares) if (Math.hypot(h.x - x, h.y - y) < 70) return false;
    return true;
  }

  function pickHareSpots() {
    const chosen = [];
    const far = (x, y, d) => chosen.every((sp) => Math.hypot(sp.x - x, sp.y - y) >= d);
    for (let tries = 0; tries < 900 && chosen.length < 2; tries++) {
      const x = Math.round(HARE_X0 + 2 + Math.random() * (HARE_X1 - HARE_X0 - 4)), y = Math.round(HARE_Y0 + Math.random() * (HARE_Y1 - HARE_Y0));
      if (!hareSpawnFree(x, y, false) || !far(x, y, 90)) continue;
      chosen.push({ x, y });
    }
    // Falls die Wiese gerade vollsteht: Punkt mit dem meisten Abstand zu Tieren und Gras suchen
    if (chosen.length < 2) {
      const cands = [];
      for (let y = HARE_Y0; y <= HARE_Y1; y += 12) for (let x = HARE_X0 + 4; x <= HARE_X1 - 4; x += 16) {
        if (!hareSpawnFree(x, y, true)) continue;
        if (chosen.some((sp) => Math.hypot(sp.x - x, sp.y - y) < 60)) continue;
        let m = 999;
        for (const a of animals) if (!stationOfAnimal(a.id)) m = Math.min(m, Math.hypot(a.x - x, (a.y - y) * 1.35));
        for (const g of grass) m = Math.min(m, Math.hypot(g.x - x, g.y - y));
        cands.push({ x, y, m });
      }
      cands.sort((a, b) => b.m - a.m);
      for (const c of cands) {
        if (chosen.length >= 2) break;
        if (far(c.x, c.y, 50)) chosen.push({ x: c.x, y: c.y });
      }
    }
    return chosen;
  }

  function callHares(instant) {
    if (!manifest || hareState !== "away") return false;
    const spots = pickHareSpots();
    if (spots.length < 2) return false;
    // Runde 24: Der nominale 15-Minuten-Takt startet beim ersten Besuch nach dem Neuladen.
    if (hareVisits === 0) {
      hareNominalAt = elapsed;
      hareQuickLeft = 2;
    }
    hareScheduled = false;
    hareNextId += 1;
    // Runde 19: Jeder Hase bekommt sein eigenes Loch, das sich nacheinander auftut
    hareHoles = spots.map((sp, i) => ({
      x: sp.x,
      y: sp.y,
      t: -(i * 0.16 + Math.random() * 0.1),
      seed: 20 + Math.random() * 900,
      closing: false,
      closeT: 0,
      chipT: 0.05 + Math.random() * 0.06,
    }));
    hares = spots.map((sp, i) => ({
      id: "hare" + hareNextId + (i ? "b" : "a"),
      color: i,
      x: sp.x,
      y: sp.y,
      dir: i === 0 ? 1 : -1,
      tapped: false,
      gem: -1,
      hop: null,
      air: 0,
      hole: i,
      emerging: true,
      out: 0,
      waitT: 0.35 + Math.random() * 0.5,
      phase: Math.random() * 6.28,
      tx: sp.x,
      ty: sp.y,
    }));
    // Runde 24: Beim ersten Besuch nach dem Neuladen stehen die Hasen sofort da (ohne Graben).
    if (instant === true) {
      hareHoles = [];
      for (const h of hares) { h.emerging = false; h.out = 1; h.hole = -1; }
    }
    hareState = "here";
    hareVisits += 1;
    hareDelivered = 0;
    hareTimer = Infinity;
    hoveredHare = null;
    hareHintT = 0;
    updateHareHint(0);
    return true;
  }

  // Runde 24: nächsten Besuch planen. Die 15 Minuten summieren sich nominal;
  // die ersten beiden Besuche dürfen zum Spieltest schon nach je 1 Minute kommen.
  function scheduleNextHares() {
    if (hareScheduled) return;
    hareScheduled = true;
    hareNominalAt = Math.max(hareNominalAt + HARE_EVERY, elapsed + HARE_EVERY);
    if (hareQuickLeft > 0 && elapsed + HARE_FAST < hareNominalAt) {
      hareTimer = HARE_FAST;
      hareQuickLeft -= 1;
    } else {
      hareTimer = Math.max(HARE_FAST, hareNominalAt - elapsed);
    }
  }

  // Runde 31/33: schlichtes Hasensymbol – sichtbar nur, solange die Hasen weg sind, ohne Zeitangabe;
  // beim Drüberfahren erklärt es kurz den Cooldown.
  const HARE_HINT_TEXT = "Die Hasen sind gerade auf Cooldown – sie kommen bald wieder.";
  function updateHareHint() {
    if (!hudHaresEl) return;
    const away = hareState === "away";
    if (hudHaresEl.hidden === away) hudHaresEl.hidden = !away;
    if (away) {
      if (hudHaresEl.getAttribute("title") !== HARE_HINT_TEXT) hudHaresEl.title = HARE_HINT_TEXT;
    } else if (hudHaresEl.hasAttribute("title")) hudHaresEl.removeAttribute("title");
    const label = away ? HARE_HINT_TEXT : "Hasen sind da";
    if (hudHaresEl.getAttribute("aria-label") !== label) hudHaresEl.setAttribute("aria-label", label);
    hudHaresEl.classList.toggle("is-here", !away);
  }

  function hareHitTest(pt) {
    if (sceneMode !== "farm" || hareState !== "here" || !hares.length) return null;
    if (modalOpen || petOpen || houseOpen || debugOpen || workOpen || penOpen || mailOpen) return null;
    for (const h of hares) {
      if (h.tapped || h.emerging) continue;
      if (Math.abs(pt.x - h.x) <= 11 && pt.y >= h.y - 21 && pt.y <= h.y + 4) return h;
    }
    return null;
  }

  function startHareHop(h, tx, ty, dur, arc) {
    if (Math.abs(tx - h.x) > 1.2) h.dir = tx > h.x ? 1 : -1;
    h.hop = { fx: h.x, fy: h.y, tx, ty, t: 0, dur: dur || 0.34, arc: arc == null ? 5 : arc };
  }

  function advanceHareHop(h, dt) {
    const hp = h.hop;
    if (!hp) return;
    hp.t += dt;
    const k = Math.min(1, hp.t / hp.dur);
    h.x = hp.fx + (hp.tx - hp.fx) * k;
    h.y = hp.fy + (hp.ty - hp.fy) * k;
    h.air = Math.sin(Math.PI * k) * hp.arc;
    if (k >= 1) {
      h.x = hp.tx;
      h.y = hp.ty;
      h.hop = null;
      h.air = 0;
      // Runde 43: 25 % kürzere Pausen → die Hasen springen etwas öfter
      h.waitT = (0.5 + Math.random() * 0.9) * 0.8;
    }
  }

  function hopStep(h, tx, ty, speed, dur, arc) {
    h.tx = tx;
    h.ty = ty;
    if (h.hop) return;
    const dx = tx - h.x, dy = ty - h.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.5) return;
    const step = speed * dur;
    let nx = tx, ny = ty, hd = dur;
    if (d > step) {
      nx = h.x + (dx / d) * step;
      ny = h.y + (dy / d) * step;
    } else {
      hd = dur * Math.max(0.45, d / step);
    }
    startHareHop(h, nx, ny, hd, arc == null ? 5 : arc);
  }

  function hareAtTarget(h) {
    return !h.hop && Math.abs(h.x - h.tx) < 0.6 && Math.abs(h.y - h.ty) < 0.6;
  }

  function spawnHareHeart(h, bigChance) {
    hearts.push({
      x: h.x + (Math.random() - 0.5) * 9,
      y: h.y - (h.air || 0) - 19 - Math.random() * 4,
      vx: (Math.random() - 0.5) * 4,
      vy: 13 + Math.random() * 7,
      t: 0,
      seed: Math.random() * 6,
      big: Math.random() < (bigChance || 0.35),
    });
  }

  function beginRomance() {
    if (hares.length < 2) return;
    const a = hares[0], b = hares[1];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const left = a.x <= b.x ? a : b;
    const right = left === a ? b : a;
    left.tx = Math.round(mx - 6);
    left.ty = Math.round(my);
    right.tx = Math.round(mx + 6);
    right.ty = Math.round(my);
    hareState = "seek";
    hoveredHare = null;
    canvas.style.cursor = "default";
  }

  function tapHare(h) {
    if (!h || h.tapped || h.emerging || hareState !== "here") return false;
    h.tapped = true;
    hoveredHare = null;
    h.waitT = 0.7;
    // Runde 18: Der Edelstein ploppt erst klein über dem Hasen auf (nur das Sprite, kein Kasten)
    // und fliegt dann mit Schwung zur Leiste oben links. Erst dort gibt es +3 und er verschwindet.
    const gems = gemDefs();
    const kinds = gems.length || 6;
    const gi = gems.length ? gemsCollected % kinds : 0;
    const g = gems[gi];
    gemsCollected += 1;
    h.gem = gi;
    const gy = Math.round(h.y - airOf(h)) - 21;
    gemFlies.push({
      gi,
      hareId: h.id,
      ox: h.x,
      oy: gy,
      x: h.x,
      y: gy,
      t: 0,
      popDur: GEM_POP,
      flyDur: GEM_FLY,
      flyT: 0,
      trailT: 0,
      side: h.x < 320 ? 1 : -1,
    });
    spawnHarePuff(h, g);
    spawnHareHeart(h, 0.2);
    if (hares.every((x) => x.tapped)) beginRomance();
    redrawNow();
    return true;
  }

  function airOf(h) {
    return h.air || 0;
  }

  const HARE_DIRT = ["#5c4127", "#7a5632", "#8f6a3f", "#3d2a1a", "#a97c4e"];

  function spawnDirtBurst(cx, cy, n, spread) {
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const sp = 12 + Math.random() * (spread || 22);
      chips.push({
        x: cx + (Math.random() - 0.5) * 10,
        y: cy - 1 - Math.random() * 2,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        t: 0,
        life: 0.3 + Math.random() * 0.32,
        col: HARE_DIRT[(Math.random() * HARE_DIRT.length) | 0],
        size: Math.random() < 0.3 ? 2 : 1,
      });
    }
  }

  // Runde 19/25: Die Löcher graben sich ein, Erde fliegt, und schließen sich sofort, sobald der Hase heraus ist
  function updateHareHoles(dt) {
    for (let i = hareHoles.length - 1; i >= 0; i--) {
      const hl = hareHoles[i];
      if (hl.closing) {
        hl.closeT += dt;
        if (hl.closeT >= 0.4) hareHoles.splice(i, 1);
        continue;
      }
      hl.t += dt;
      if (hl.t < 0 || hl.t > HARE_HOLE_DIG) continue;
      hl.chipT -= dt;
      if (hl.chipT <= 0) {
        hl.chipT = 0.055 + Math.random() * 0.055;
        spawnDirtBurst(hl.x, hl.y, 1, 24);
      }
    }
  }

  function hareRoamFree(x, y, self) {
    if (x < HARE_X0 || x > HARE_X1 || y < HARE_Y0 || y > HARE_Y1) return false;
    if (isBlocked(x, y, 10)) return false;
    for (const z of fixedZones()) if (x > z.x0 - 4 && x < z.x1 + 4 && y > z.y0 - 6 && y < z.y1 + 6) return false;
    for (const h of hares) if (h !== self && Math.hypot(h.x - x, h.y - y) < 26) return false;
    return true;
  }

  // Runde 19: Die Hasen hüpfen kreuz und quer über die Wiese, statt am Loch stehen zu bleiben
  function hareRoamTarget(h) {
    for (let i = 0; i < 28; i++) {
      const ang = Math.random() * Math.PI * 2;
      const d = 36 + Math.random() * 82;
      const tx = Math.round(h.x + Math.cos(ang) * d);
      const ty = Math.round(h.y + Math.sin(ang) * d * 0.62);
      if (!hareRoamFree(tx, ty, h)) continue;
      let clear = true;
      for (const k of [0.3, 0.6, 0.85]) {
        if (isBlocked(h.x + (tx - h.x) * k, h.y + (ty - h.y) * k, 7)) { clear = false; break; }
      }
      if (clear) return { x: tx, y: ty };
    }
    return null;
  }

  function updateHares(dt) {
    if (!hareInfo) return;
    updateHareHint(dt);
    // Runde 18: Der Cooldown läuft schon, sobald beide Edelsteine in der Leiste angekommen sind –
    // auch während die Hasen noch ihre Romanze feiern und zum Tor hinaushoppeln.
    if (hareState !== "away" && Number.isFinite(hareTimer) && hareTimer > 0) {
      hareTimer = Math.max(0, hareTimer - dt);
    }
    if (hareState === "away") {
      if (Number.isFinite(hareTimer)) {
        hareTimer -= dt;
        if (hareTimer <= 0) {
          // wait until the player is back on the farm, so the arrival puff lands in the right scene
          if (sceneMode === "farm") {
            callHares(hareVisits === 0); // Runde 24: der erste Besuch nach dem Neuladen ist sofort da
            hareTimer = Infinity;
          } else {
            hareTimer = 0;
          }
        }
      }
      return;
    }
    for (const h of hares) {
      // Runde 19: Erst gräbt sich das Loch, dann klettert der Hase heraus
      if (h.emerging) {
        const hl = hareHoles[h.hole];
        if (!hl) { h.emerging = false; continue; }
        const start = HARE_HOLE_DIG * 0.62;
        if (hl.t <= start) continue;
        if (!h.rose) { h.rose = true; spawnDirtBurst(hl.x, hl.y, 5, 30); }
        h.x = hl.x;
        h.y = hl.y;
        h.out = Math.min(1, (hl.t - start) / HARE_HOLE_RISE);
        if (h.out >= 1) {
          h.emerging = false;
          // Runde 25: Das Loch schließt sich sofort, sobald der Hase herausgeklettert ist
          if (!hl.closing) { hl.closing = true; hl.closeT = 0; }
          h.hole = -1;
          h.waitT = (0.2 + Math.random() * 0.45) * 0.8;
        }
        continue;
      }
      advanceHareHop(h, dt);
      if (hareState === "here" && !h.hop && !h.tapped) {
        h.waitT -= dt;
        if (h.waitT <= 0) {
          const tg = hareRoamTarget(h);
          if (tg) {
            const d = Math.hypot(tg.x - h.x, tg.y - h.y);
            startHareHop(h, tg.x, tg.y, Math.min(0.62, 0.3 + d / 240), Math.min(9, 4.5 + d * 0.035));
          } else {
            h.waitT = 0.4 + Math.random() * 0.5;
          }
        }
      }
    }
    if (hareState === "seek") {
      for (const h of hares) hopStep(h, h.tx, h.ty, 58, 0.3, 5.5);
      if (hares.every(hareAtTarget)) {
        const a = hares[0], b = hares[1];
        a.dir = b.x >= a.x ? 1 : -1;
        b.dir = -a.dir;
        hareState = "meet";
        hareMeetT = 0;
        hareHeartT = 0;
      }
    } else if (hareState === "meet") {
      hareMeetT += dt;
      hareHeartT -= dt;
      if (hareHeartT <= 0) {
        hareHeartT = 0.2;
        for (const h of hares) spawnHareHeart(h, 0.4);
      }
      if (hareMeetT >= 1.3) {
        const a = hares[0], b = hares[1];
        const left = a.x <= b.x ? a : b;
        const right = left === a ? b : a;
        left.tx = HARE_GATE_X - 5;
        left.ty = HARE_GATE_Y;
        right.tx = HARE_GATE_X + 5;
        right.ty = HARE_GATE_Y;
        hareState = "gate";
        hareHeartT = 0.1;
      }
    } else if (hareState === "gate") {
      for (const h of hares) hopStep(h, h.tx, h.ty, 54, 0.3, 5);
      hareHeartT -= dt;
      if (hareHeartT <= 0) {
        hareHeartT = 0.42;
        spawnHareHeart(hares[(Math.random() * hares.length) | 0], 0.35);
      }
      if (hares.every(hareAtTarget)) {
        for (const h of hares) {
          h.tx = h.x;
          h.ty = 372;
        }
        hareState = "exit";
      }
    } else if (hareState === "exit") {
      for (const h of hares) hopStep(h, h.tx, h.ty, 62, 0.3, 4.5);
      hareHeartT -= dt;
      if (hareHeartT <= 0) {
        hareHeartT = 0.36;
        const h = hares[(Math.random() * hares.length) | 0];
        if (h.y < 350) spawnHareHeart(h, 0.35);
      }
      if (hares.every((h) => h.y > 362 && !h.hop)) {
        hares = [];
        hareState = "away";
        hoveredHare = null;
        for (const hl of hareHoles) if (!hl.closing) { hl.closing = true; hl.closeT = 0; }
        // Runde 24: Der nächste Besuch wurde schon bei der Abgabe geplant; falls nicht, jetzt.
        if (!hareScheduled) scheduleNextHares();
      }
    }
  }

  function drawMiniGem(cx, cy, g) {
    const rows = [
      [2, 4, "l"],
      [1, 5, "h"],
      [0, 6, "m"],
      [0, 6, "m"],
      [1, 5, "m"],
      [2, 4, "d"],
      [3, 3, "d"],
    ];
    const x0 = Math.round(cx) - 3;
    const y0 = Math.round(cy);
    for (let r = 0; r < rows.length; r++) {
      const [a, b, tone] = rows[r];
      for (let x = a; x <= b; x++) {
        let col = tone === "h" ? g.hi : tone === "l" ? g.light : tone === "m" ? g.main : g.dark;
        if (r === 2 && x <= 1) col = g.light;
        if (r === 3 && x >= 5) col = g.dark;
        if (r === 4 && x >= 4) col = g.dark;
        ctx.fillStyle = col;
        ctx.fillRect((x0 + x) * SCALE, (y0 + r) * SCALE, SCALE, SCALE);
      }
    }
  }

  /* ---------- Runde 18: Edelstein-Aufplopp und Flug zur Edelstein-Leiste ---------- */
  const GEM_ROWS = [
    [2, 4, "l"],
    [1, 5, "h"],
    [0, 6, "m"],
    [0, 6, "m"],
    [1, 5, "m"],
    [2, 4, "d"],
    [3, 3, "d"],
  ];

  // Ziel: das Edelstein-Feld oben links in der Leiste, umgerechnet in Szenenkoordinaten
  function gemHudTarget() {
    const cv = canvas.getBoundingClientRect();
    // Szenenkoordinaten sind 640×360, das Canvas ist intern SW*SCALE breit
    const sx = cv.width > 0 ? SW / cv.width : 1;
    const sy = cv.height > 0 ? SH / cv.height : 1;
    const el = (hudGemsEl && !hudGemsEl.hidden ? hudGemsEl : null) || resGemsEl;
    const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (r && r.width > 0 && cv.width > 0) {
      const c = (cx, cy) => ({ x: (cx - cv.left) * sx, y: (cy - cv.top) * sy });
      const t = c(r.left + r.width / 2, r.top + r.height / 2);
      // right edge of the whole HUD bar, so the "+3" text can float beside it
      const hr = hudEl && hudEl.getBoundingClientRect ? hudEl.getBoundingClientRect() : r;
      t.right = (hr.right - cv.left) * sx;
      t.bottom = (hr.bottom - cv.top) * sy;
      return t;
    }
    return { x: 22, y: 30, right: 151, bottom: 40 };
  }

  // Flugbahn: erst mit Schwung nach außen/oben, dann sanft einschwenkend in die Leiste
  function gemFlyPos(gf, k) {
    const tgt = gemHudTarget();
    const sx = gf.ox, sy = gf.oy - 6;
    const u = k * k * (3 - 2 * k);
    const v = 1 - u;
    const cx = (sx + tgt.x) / 2 + gf.side * 54;
    const cy = Math.max(8, Math.min(sy, tgt.y) - 52);
    return {
      x: v * v * sx + 2 * v * u * cx + u * u * tgt.x,
      y: v * v * sy + 2 * v * u * cy + u * u * tgt.y,
    };
  }

  function updateGemFlies(dt) {
    for (let i = gemFlies.length - 1; i >= 0; i--) {
      const gf = gemFlies[i];
      gf.t += dt;
      if (gf.t < gf.popDur) continue;
      gf.flyT += dt;
      gf.trailT -= dt;
      const g = gemDefs()[gf.gi];
      const k = Math.min(1, gf.flyT / gf.flyDur);
      if (k < 0.94 && g && gf.trailT <= 0) {
        gf.trailT = 0.055;
        const p = gemFlyPos(gf, k);
        gf.x = p.x;
        gf.y = p.y;
        chips.push({
          x: p.x + (Math.random() - 0.5) * 4,
          y: p.y + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 10,
          vy: 5 + Math.random() * 9,
          t: 0,
          life: 0.24 + Math.random() * 0.16,
          col: Math.random() < 0.5 ? g.light : "#ffffff",
          size: Math.random() < 0.3 ? 2 : 1,
        });
      }
      if (k >= 1) {
        gemFlies.splice(i, 1);
        deliverHareGem(gf);
      }
    }
  }

  // Ankunft in der Leiste: Edelstein verschwindet, +3 werden gutgeschrieben
  function deliverHareGem(gf) {
    const g = gemDefs()[gf.gi];
    const tgt = gemHudTarget();
    gemsWallet += GEM_VALUE;
    hareDelivered += 1;
    handleHareKeyDrop();
    // Funkeln am unteren Rand der Leiste, dort wo der Edelstein ankommt
    for (let n = 0; n < 6; n++) {
      const ang = (n / 6) * Math.PI * 2 + Math.random() * 0.5;
      chips.push({
        x: tgt.x + Math.cos(ang) * 4,
        y: (tgt.bottom || 40) + 1 + Math.sin(ang) * 2,
        vx: Math.cos(ang) * (16 + Math.random() * 16),
        vy: 8 + Math.abs(Math.sin(ang)) * (10 + Math.random() * 10),
        t: 0,
        life: 0.3 + Math.random() * 0.16,
        col: g ? (Math.random() < 0.5 ? g.light : g.hi) : "#ffe9a8",
        size: Math.random() < 0.4 ? 2 : 1,
      });
    }
    // "+3" steigt rechts neben der Leiste auf
    floaters.push({ text: "+" + GEM_VALUE, x: Math.round(tgt.right || 151) + 7, y: Math.round(tgt.y) + 4, t: 0, life: 0.95, col: "#ffe9a8" });
    updateGemsHud(gf.gi);
    updatePurse(true);
    // Sobald beide Hasen ihren Edelstein abgegeben haben, wird der nächste Besuch geplant.
    if (hares.length >= 2 && hares.every((h) => h.tapped) && hareDelivered >= hares.length) {
      scheduleNextHares();
    }
  }

  // Runde 39: Ab Stufe 10 lassen Hasen beim Edelstein-Abgeben einen Dungeonschlüssel fallen.
  // Zufällig, aber spätestens nach 20 Abgaben garantiert.
  function handleHareKeyDrop() {
    const pr = P.xpProgress(xp);
    const res = P.hareKeyRoll({ level: pr.level, pity: keyPity, roll: Math.random() });
    if (!res.eligible) return;
    keyPity = res.pityNext;
    if (res.key) {
      dungeonKeys += 1;
      hareKeysFound += 1;
      const tgt = gemHudTarget();
      floaters.push({ text: "SCHLÜSSEL +1", x: Math.round(tgt.right || 151) + 7, y: Math.round(tgt.y) + 14, t: 0, life: 1.5, col: "#ffe9a8" });
      updateHud();
    }
    saveProgress();
  }

  // zeichnet nur das Edelstein-Sprite (7×7 Pixel), optional skaliert fürs Aufploppen
  function drawGemSprite(gx, gy, g, scale, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha == null ? 1 : alpha));
    const ps = SCALE * scale;
    const left = gx * SCALE - 3.5 * ps;
    const top = gy * SCALE - 3.5 * ps;
    for (let r = 0; r < GEM_ROWS.length; r++) {
      const [a, b, tone] = GEM_ROWS[r];
      for (let x = a; x <= b; x++) {
        let col = tone === "h" ? g.hi : tone === "l" ? g.light : tone === "m" ? g.main : g.dark;
        if (r === 2 && x <= 1) col = g.light;
        if (r === 3 && x >= 5) col = g.dark;
        if (r === 4 && x >= 4) col = g.dark;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(left + x * ps), Math.round(top + r * ps), Math.ceil(ps), Math.ceil(ps));
      }
    }
    // kleiner funkelnder Glanzpunkt oben rechts
    const tw = 0.55 + 0.45 * Math.sin(elapsed * 9 + gx * 0.3);
    ctx.globalAlpha = Math.max(0, Math.min(1, (alpha == null ? 1 : alpha) * Math.max(0.25, tw)));
    ctx.fillStyle = "#ffffff";
    const sp = Math.max(1, Math.ceil(ps * 0.6));
    ctx.fillRect(Math.round(left + 4.7 * ps), Math.round(top - 0.1 * ps), sp, sp);
    ctx.restore();
  }

  function drawGemFlies() {
    if (!gemFlies.length) return;
    const defs = gemDefs();
    for (const gf of gemFlies) {
      const g = defs[gf.gi];
      if (!g) continue;
      if (gf.t < gf.popDur) {
        // kleines Aufploppen: wächst kurz über Normalgröße und pendelt sich ein, steigt dabei ein Stück
        const k = Math.min(1, gf.t / gf.popDur);
        const sc = k < 0.58 ? 0.38 + (k / 0.58) * 1.12 : 1.5 - ((k - 0.58) / 0.42) * 0.5;
        const lift = 7 * Math.sin(k * Math.PI * 0.5);
        drawGemSprite(gf.ox, gf.oy - lift, g, sc, 1);
      } else {
        const k = Math.min(1, gf.flyT / gf.flyDur);
        const p = gemFlyPos(gf, k);
        const sc = 0.98 + 0.1 * Math.sin(k * Math.PI);
        const alpha = k > 0.9 ? Math.max(0, (1 - k) / 0.1) : 1;
        drawGemSprite(p.x, p.y, g, sc, alpha);
      }
    }
  }

  function hareFrame(h) {
    if (h.hop) {
      const k = h.hop.t / h.hop.dur;
      return k < 0.18 || k > 0.84 ? 2 : 3;
    }
    return Math.sin(elapsed * 1.8 + h.phase) > 0.86 ? 1 : 0;
  }

  // Runde 19: Pixel-Ellipse und Hasenlöcher (bauen sich auf, schließen sich wieder)
  function pxEllipse(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    const x0 = Math.round(cx), y0 = Math.round(cy), n = Math.ceil(ry);
    for (let dy = -n; dy <= n; dy++) {
      const k = 1 - (dy * dy) / (ry * ry);
      if (k <= 0.02) continue;
      const hw = Math.max(0.5, rx * Math.sqrt(k));
      const xa = Math.round((x0 - hw) * SCALE);
      const xb = Math.round((x0 + hw) * SCALE);
      c.fillRect(xa, Math.round((y0 + dy) * SCALE), Math.max(SCALE, xb - xa), SCALE);
    }
  }

  function hareHoleScale(hl) {
    if (!hl.closing) return 1;
    const k = Math.min(1, hl.closeT / 0.4);
    return Math.max(0.1, 1 - k * k);
  }

  function drawHareHole(hl) {
    const k = hl.t / HARE_HOLE_DIG;
    if (k <= 0) return;
    const sc = hareHoleScale(hl);
    const open = Math.min(1, k);
    const rimK = Math.min(1, open / 0.45);
    const holeK = Math.max(0, Math.min(1, (open - 0.3) / 0.7));
    if (rimK < 0.32) {
      // Erst wölbt sich ein kleiner Erdhügel auf
      pxEllipse(ctx, hl.x, hl.y, (2 + rimK * 5) * sc, 1.2 + rimK * 1.8, "#6a4a2c");
      pxEllipse(ctx, hl.x, hl.y - 1, (1.2 + rimK * 3) * sc, 0.9 + rimK * 0.9, "#8f6a3f");
      return;
    }
    const rxO = (4.2 + 7.3 * rimK) * sc, ryO = (1.8 + 2.8 * rimK) * sc;
    pxEllipse(ctx, hl.x, hl.y, rxO, ryO, "#7a5632");
    pxEllipse(ctx, hl.x, hl.y + 0.4, Math.max(1, rxO - 1.3 * sc), Math.max(1, ryO - 1.0 * sc), "#5c4127");
    const rxI = (1.3 + 6.4 * holeK) * sc, ryI = (0.7 + 2.7 * holeK) * sc;
    pxEllipse(ctx, hl.x, hl.y + 0.6, rxI, ryI, "#2e1f14");
    if (holeK > 0.55) pxEllipse(ctx, hl.x, hl.y + 0.9, rxI * 0.82, ryI * 0.66, "#140e0a");
    if (rimK >= 0.88 && holeK >= 0.55) {
      const clods = [[-12, 0, 2, "#8f6a3f"], [10, 2, 2, "#5c4127"], [-8, 3, 1, "#a97c4e"], [7, 3, 1, "#a97c4e"], [-3, -4, 1, "#8f6a3f"], [5, -4, 2, "#6a4a2c"]];
      for (const [dx, dy, w, col] of clods) {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round((hl.x + dx * sc) * SCALE), Math.round((hl.y + dy * sc) * SCALE), Math.max(1, Math.round(w * sc)) * SCALE, SCALE);
      }
    }
  }

  // Vorderer Erdrand: liegt beim Herausklettern über dem Hasen
  function drawHareHoleFront(hl) {
    const sc = hareHoleScale(hl);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, Math.round((hl.y + 0.6) * SCALE), CW, 10 * SCALE);
    ctx.clip();
    pxEllipse(ctx, hl.x, hl.y, 11.5 * sc, 4.6 * sc, "#7a5632");
    pxEllipse(ctx, hl.x, hl.y + 0.6 * sc, 10.2 * sc, 3.8 * sc, "#5c4127");
    pxEllipse(ctx, hl.x, hl.y + 1.6 * sc, 7.7 * sc, 2.9 * sc, "#1c130c");
    ctx.restore();
  }

  function drawHareHoles() {
    for (const hl of hareHoles) drawHareHole(hl);
  }

  function drawHare(h) {
    const info = hareInfo;
    if (!hareSheet || !info) return;
    // Runde 19: Der Hase steigt aus dem Loch – der untere Teil wird vom Erdrand verdeckt
    if (h.emerging) {
      const hl = hareHoles[h.hole];
      if (!hl || h.out <= 0.02) return;
      const meta = { frameW: info.frameW, frameH: info.frameH, axisX: info.axisX || 8, footY: info.footY || 14 };
      const frame = h.color * info.framesPerColor;
      const lipY = Math.round(hl.y) + 1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, CW, lipY * SCALE);
      ctx.clip();
      drawFrame(ctx, hareSheet, meta, frame, h.x, hl.y + (1 - h.out) * 12, h.dir, SCALE);
      ctx.restore();
      drawHareHoleFront(hl);
      return;
    }
    const frame = h.color * info.framesPerColor + hareFrame(h);
    const meta = { frameW: info.frameW, frameH: info.frameH, axisX: info.axisX || 8, footY: info.footY || 14 };
    const air = h.air || 0;
    drawShadow(ctx, h.x + 1, h.y, 11, SCALE);
    if (hoveredHare === h.id && !modalOpen && !petOpen && !debugOpen && !workOpen && !mailOpen) {
      ctx.save();
      ctx.globalAlpha = 0.32 + 0.2 * Math.sin(elapsed * 6);
      ctx.fillStyle = "#fff8e2";
      ctx.beginPath();
      ctx.ellipse(Math.round(h.x * SCALE), Math.round((h.y - 5) * SCALE), 14 * SCALE, 9 * SCALE, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawFrame(ctx, hareSheet, meta, frame, h.x, h.y - air, h.dir, SCALE);
    // Runde 18: Der Edelstein wird nicht mehr mit dunklem Kasten am Hasen gezeichnet –
    // er ploppt kurz darüber auf und fliegt dann als reines Sprite zur Leiste (siehe drawGemFlies).
  }

  /* ============================================================
     Runde 44: Rohstoffgebiete – Ressourcen-Gruppen, Eichhörnchen & Maulwürfe
     ============================================================ */
  const FAUNA_CLIPS = {
    squirrel: {
      climb: { start: 0, count: 2, ms: 130 }, sit: { start: 2, count: 2, ms: 520 }, hop: { start: 4, count: 2, ms: 120 },
      nut: { start: 6, count: 3, ms: 280 }, bury: { start: 9, count: 3, ms: 210 },
    },
    mole: {
      dig: { start: 0, count: 2, ms: 140 }, peek: { start: 2, count: 2, ms: 280 }, wiggle: { start: 4, count: 2, ms: 170 },
      sniff: { start: 6, count: 2, ms: 230 }, dive: { start: 8, count: 2, ms: 120 }, found: { start: 10, count: 2, ms: 260 },
    },
  };
  function resGroupKey(st) { return RES_GROUP_KEY[st && st.id] || "stone"; }
  function faunaDef(kind) {
    const baseMeta = kind === "squirrel" ? { frameW: 16, frameH: 16, footY: 14, axisX: 8 } : { frameW: 18, frameH: 18, footY: 16, axisX: 9 };
    const d = (faunaInfo && faunaInfo[kind]) || {};
    return {
      frameW: d.frameW || baseMeta.frameW, frameH: d.frameH || baseMeta.frameH,
      footY: d.footY == null ? baseMeta.footY : d.footY, axisX: d.axisX == null ? baseMeta.axisX : d.axisX,
      clips: Object.assign({}, FAUNA_CLIPS[kind], d.clips || {}),
    };
  }
  async function loadOutsideAssets(out) {
    for (const k of Object.keys(outsideResImgs)) delete outsideResImgs[k];
    const res = (out && out.resources) || {};
    const jobs = [];
    for (const key of ["wood", "stone", "ore"]) {
      const groups = res[key] && Array.isArray(res[key].groups) ? res[key].groups : [];
      groups.forEach((g, i) => {
        if (g.src) jobs.push(loadImage(BASE + g.src).then((im) => { outsideResImgs[key + ":" + i + ":full"] = im; }).catch(() => {}));
        if (g.stumpSrc) jobs.push(loadImage(BASE + g.stumpSrc).then((im) => { outsideResImgs[key + ":" + i + ":stump"] = im; }).catch(() => {}));
      });
    }
    await Promise.all(jobs);
    const f = (out && out.fauna) || null;
    faunaInfo = f;
    squirrelSheet = f && f.squirrel && f.squirrel.src ? await loadImage(BASE + f.squirrel.src).catch(() => null) : null;
    moleSheet = f && f.mole && f.mole.src ? await loadImage(BASE + f.mole.src).catch(() => null) : null;
    faunaInited = false;
    fauna.squirrels.length = 0;
    fauna.moles.length = 0;
  }
  function ensureFauna() {
    if (faunaInited || !faunaInfo) return;
    faunaInited = true;
    fauna.squirrels.length = 0;
    fauna.moles.length = 0;
    const trees = Array.isArray(faunaInfo.squirrelTrees) ? faunaInfo.squirrelTrees : [];
    const nSq = Math.min(2, trees.length);
    for (let i = 0; i < nSq; i++) {
      const tree = trees[i];
      const maxH = Math.max(18, tree.baseY - tree.topY - 10);
      const h = 16 + Math.random() * Math.max(4, maxH - 20);
      fauna.squirrels.push({
        tree, maxH, h, dir: tree.dir || 1,
        state: "sit", t: 0, dur: 1.4 + Math.random() * 2.6,
        targetH: h, climbDir: 1, gx: tree.x, hopFrom: tree.x, hopTX: tree.x,
        animT: Math.random() * 2, pendingFind: false, findIn: 14 + i * 6 + Math.random() * 16, nutKind: i, buryNoted: false,
      });
    }
    const spots = Array.isArray(faunaInfo.moleSpots) ? faunaInfo.moleSpots : [];
    const nMole = Math.min(2, spots.length);
    for (let i = 0; i < nMole; i++) {
      fauna.moles.push({ spotIdx: -1, state: "hidden", t: 0, dur: 2.2 + i * 4.4 + Math.random() * 1.8, x: 0, y: 0, animT: Math.random() * 2, visible: false, alpha: 1, forceFound: false });
    }
  }
  function resetFauna() {
    faunaInited = false;
    fauna.squirrels.length = 0;
    fauna.moles.length = 0;
    ensureFauna();
  }
  function sqSet(s, state, dur) {
    s.state = state; s.t = 0; s.dur = dur || 0;
    if (state === "nut") s.buryNoted = false;
  }
  function sqOnTree(s) { return s.state === "sit" || s.state === "climb"; }
  function sqStartClimb(s, targetH) {
    s.targetH = Math.max(0, Math.min(s.maxH, targetH));
    s.climbDir = s.targetH >= s.h ? 1 : -1;
    if (s.climbDir < 0) s.gx = s.tree.x; // beim Absteigen direkt am Stamm landen
    sqSet(s, "climb", 0);
  }
  function updateSquirrel(s, dt) {
    s.t += dt;
    s.animT += dt;
    if (s.state === "sit") {
      if (!s.pendingFind) {
        s.findIn -= dt;
        if (s.findIn <= 0) s.pendingFind = true;
      }
      if (s.t >= s.dur) {
        if (s.pendingFind) { sqStartClimb(s, 0); return; }
        const r = Math.random();
        if (r < 0.4) sqStartClimb(s, 14 + Math.random() * Math.max(6, s.maxH - 16));
        else if (r < 0.64) sqStartClimb(s, 0);
        else sqSet(s, "sit", 1.6 + Math.random() * 3.2);
      }
      return;
    }
    if (s.state === "climb") {
      // ruckartiges Klettern: kurze Schübe mit Pausen dazwischen
      const ph = s.t % 0.36;
      if (ph < 0.2) s.h += s.climbDir * 62 * dt;
      if ((s.climbDir > 0 && s.h >= s.targetH) || (s.climbDir < 0 && s.h <= s.targetH)) s.h = s.targetH;
      if (Math.abs(s.h - s.targetH) <= 0.001) {
        s.h = s.targetH;
        if (s.targetH > 0) sqSet(s, "sit", 1.6 + Math.random() * 3.2);
        else {
          s.gx = s.tree.x; s.hopFrom = s.gx; s.hopTX = s.gx; s.dir = s.tree.dir || 1;
          if (s.pendingFind) sqSet(s, "nut", 1.05);
          else sqSet(s, "sitGround", 0.8 + Math.random() * 1.4);
        }
      }
      return;
    }
    if (s.state === "hop") {
      const k = s.dur > 0 ? Math.min(1, s.t / s.dur) : 1;
      s.gx = s.hopFrom + (s.hopTX - s.hopFrom) * k;
      if (s.t >= s.dur) { s.gx = s.hopTX; sqSet(s, "sitGround", 0.9 + Math.random() * 1.5); }
      return;
    }
    if (s.state === "sitGround") {
      if (s.t >= s.dur) {
        if (s.pendingFind) { sqSet(s, "nut", 1.05); return; }
        const r = Math.random();
        if (r < 0.58) { s.gx = s.tree.x; sqStartClimb(s, 16 + Math.random() * Math.max(6, s.maxH - 18)); }
        else {
          const tx = Math.max(4, Math.min(636, s.tree.x + (Math.random() * 52 - 26)));
          s.hopFrom = s.gx; s.hopTX = tx;
          s.dir = tx >= s.gx ? 1 : -1;
          sqSet(s, "hop", 0.55 + Math.random() * 0.35);
        }
      }
      return;
    }
    if (s.state === "nut") {
      if (s.t >= s.dur) sqSet(s, "bury", 1.0);
      return;
    }
    if (s.state === "bury") {
      if (!s.buryNoted) {
        s.buryNoted = true;
        const eichel = (s.nutKind++ % 2) === 1;
        floaters.push({ text: eichel ? "EICHEL" : "NUSS", x: Math.round(s.gx), y: Math.round(s.tree.baseY - 16), t: 0, life: 1.35, col: "#ffe9a8" });
      }
      if (s.t >= s.dur) {
        s.pendingFind = false;
        s.findIn = 18 + Math.random() * 22;
        sqSet(s, "sitGround", 0.7);
      }
    }
  }
  function pickMoleSpot(m) {
    const spots = Array.isArray(faunaInfo.moleSpots) ? faunaInfo.moleSpots : [];
    if (!spots.length) return -1;
    const taken = {};
    for (const o of fauna.moles) if (o !== m && o.spotIdx >= 0 && o.state !== "hidden") taken[o.spotIdx] = true;
    const cand = [];
    for (let i = 0; i < spots.length; i++) if (i !== m.spotIdx && !taken[i]) cand.push(i);
    if (!cand.length) return m.spotIdx >= 0 ? (m.spotIdx + 1) % spots.length : 0;
    return cand[(Math.random() * cand.length) | 0];
  }
  function moleSet(m, state, dur) { m.state = state; m.t = 0; m.dur = dur || 0; }
  function updateMole(m, dt) {
    m.t += dt;
    m.animT += dt;
    if (m.state === "hidden") {
      if (m.t >= m.dur) {
        const spots = Array.isArray(faunaInfo.moleSpots) ? faunaInfo.moleSpots : [];
        const idx = pickMoleSpot(m);
        if (idx < 0 || !spots[idx]) { m.t = 0; m.dur = 3; return; }
        m.spotIdx = idx;
        m.x = spots[idx].x; m.y = spots[idx].y;
        m.visible = true; m.alpha = 1;
        moleSet(m, "dig", 0.7 + Math.random() * 0.35);
      }
      return;
    }
    if (m.state === "dig") { if (m.t >= m.dur) moleSet(m, "peek", 0.95); return; }
    if (m.state === "peek") { if (m.t >= m.dur) moleSet(m, "wiggle", 0.9 + Math.random() * 0.5); return; }
    if (m.state === "wiggle") { if (m.t >= m.dur) moleSet(m, "sniff", 0.9); return; }
    if (m.state === "sniff") {
      if (m.t >= m.dur) {
        const found = m.forceFound || Math.random() < 0.3;
        m.forceFound = false;
        if (found) {
          moleSet(m, "found", 1.25);
          floaters.push({ text: "WURM", x: Math.round(m.x), y: Math.round(m.y - 18), t: 0, life: 1.35, col: "#ffd9a0" });
        } else moleSet(m, "dive", 0.5);
      }
      return;
    }
    if (m.state === "found") { if (m.t >= m.dur) moleSet(m, "dive", 0.5); return; }
    if (m.state === "dive") { if (m.t >= m.dur) { moleSet(m, "hold", 2.2 + Math.random() * 2.2); m.alpha = 1; } return; }
    if (m.state === "hold") {
      m.alpha = Math.max(0, Math.min(1, (m.dur - m.t) / 1.1));
      if (m.t >= m.dur) { m.visible = false; m.alpha = 1; moleSet(m, "hidden", 6 + Math.random() * 10); }
    }
  }
  function updateFauna(dt) {
    if (sceneMode !== "outside" || !faunaInfo) return;
    ensureFauna();
    for (const s of fauna.squirrels) updateSquirrel(s, dt);
    for (const m of fauna.moles) updateMole(m, dt);
  }
  function drawFaunaSprite(sheet, meta, frame, x, y, dir, alpha) {
    if (!sheet) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha == null ? 1 : alpha));
    drawFrame(ctx, sheet, meta, frame, x, y, dir || 1, SCALE);
    ctx.restore();
  }
  function drawFaunaItem(it) {
    if (it.kind === "squirrel") {
      const s = it.s;
      if (!squirrelSheet) return;
      const meta = faunaDef("squirrel");
      const name = s.state === "climb" ? "climb" : s.state === "hop" ? "hop" : s.state === "nut" ? "nut" : s.state === "bury" ? "bury" : "sit";
      const clip = meta.clips[name] || meta.clips.sit;
      const count = Math.max(1, clip.count || 1);
      const idx = (clip.start || 0) + (Math.floor((s.animT * 1000) / Math.max(40, clip.ms || 200)) % count);
      const onTree = sqOnTree(s);
      if (!onTree) drawShadow(ctx, s.gx, s.tree.baseY, 12, SCALE);
      const px = onTree ? s.tree.x + (s.tree.dir < 0 ? -1.5 : 1.5) : s.gx;
      const py = onTree ? s.tree.baseY - s.h : s.tree.baseY;
      drawFaunaSprite(squirrelSheet, meta, idx, px, py, onTree ? (s.tree.dir || 1) : (s.dir || 1), 1);
      return;
    }
    if (it.kind === "mole") {
      const m = it.m;
      if (!moleSheet) return;
      const meta = faunaDef("mole");
      const hold = m.state === "hold";
      const clip = meta.clips[hold ? "dive" : m.state] || meta.clips.peek;
      const count = Math.max(1, clip.count || 1);
      const idx = hold ? (clip.start || 0) + count - 1 : (clip.start || 0) + (Math.floor((m.animT * 1000) / Math.max(40, clip.ms || 200)) % count);
      if (m.alpha > 0.35) drawShadow(ctx, m.x, m.y, 15, SCALE);
      drawFaunaSprite(moleSheet, meta, idx, m.x, m.y, 1, m.alpha);
    }
  }
  function faunaSnapshot() {
    ensureFauna();
    return {
      active: sceneMode === "outside",
      info: !!faunaInfo,
      squirrels: fauna.squirrels.map((s, i) => {
        const trees = faunaInfo && Array.isArray(faunaInfo.squirrelTrees) ? faunaInfo.squirrelTrees : [];
        return { i, tree: trees.indexOf(s.tree), state: s.state, x: +(sqOnTree(s) ? s.tree.x : s.gx).toFixed(1), y: +(sqOnTree(s) ? s.tree.baseY - s.h : s.tree.baseY).toFixed(1), h: +s.h.toFixed(1), pendingFind: !!s.pendingFind };
      }),
      moles: fauna.moles.map((m, i) => ({ i, state: m.state, visible: !!m.visible, x: +m.x.toFixed(1), y: +m.y.toFixed(1), spot: m.spotIdx, alpha: +Number(m.alpha).toFixed(2) })),
    };
  }
  function triggerFaunaEvent(kind, idx) {
    if (sceneMode !== "outside" || !faunaInfo) return { ok: false, reason: "scene" };
    ensureFauna();
    const i = Math.max(0, Math.min(9, Number(idx) || 0));
    if (kind === "nut" || kind === "nuss") {
      const s = fauna.squirrels[i];
      if (!s) return { ok: false, reason: "none" };
      s.pendingFind = true;
      if (s.state === "sit" || (s.state === "climb" && s.h > 0 && s.climbDir > 0)) { s.climbDir = -1; sqStartClimb(s, 0); }
      else if (!sqOnTree(s) && s.state !== "nut" && s.state !== "bury") sqSet(s, "nut", 1.05);
      return { ok: true, squirrel: i, state: s.state };
    }
    if (kind === "worm" || kind === "wurm" || kind === "found") {
      const m = fauna.moles[i];
      if (!m) return { ok: false, reason: "none" };
      m.forceFound = true;
      if (m.state === "hidden") m.t = m.dur;
      return { ok: true, mole: i, state: m.state };
    }
    return { ok: false, reason: "kind" };
  }
  function outsideAssetInfo() {
    const resDefs = (outsideInfo && outsideInfo.resources) || {};
    const counts = { wood: 0, stone: 0, ore: 0 };
    let full = 0, stump = 0;
    for (const key of ["wood", "stone", "ore"]) {
      const groups = resDefs[key] && Array.isArray(resDefs[key].groups) ? resDefs[key].groups : [];
      counts[key] = groups.length;
      for (let i = 0; i < groups.length; i++) {
        if (outsideResImgs[key + ":" + i + ":full"]) full++;
        if (outsideResImgs[key + ":" + i + ":stump"]) stump++;
      }
    }
    return { resourceGroups: counts, loaded: { full, stump, squirrel: !!squirrelSheet, mole: !!moleSheet } };
  }

  function drawOutside() {
    if (!outsideBgImg) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(outsideBgImg, 0, 0, CW, CH);
    const nowCycle = Date.now();
    for (const st of workStations) syncWorkCycle(st, nowCycle);
    const items = [];
    // Runde 44: Ressourcen-Gruppen – je 25 % Vorrat verschwindet eine Gruppe (Baum → Stumpf, Stein/Erz → Schutt)
    const resDefs = (outsideInfo && outsideInfo.resources) || {};
    for (const st of workStations) {
      const key = resGroupKey(st);
      const groups = resDefs[key] && Array.isArray(resDefs[key].groups) ? resDefs[key].groups : [];
      if (!groups.length) continue;
      const standing = Math.max(0, Math.min(groups.length, standingGroups(st)));
      for (let i = 0; i < groups.length; i++) {
        const g = groups[i];
        const img = outsideResImgs[key + ":" + i + ":" + (i < standing ? "full" : "stump")];
        if (!img) continue;
        items.push({ y: g.baseY != null ? g.baseY : g.y + g.h, kind: "resGroup", img, g });
      }
    }
    if (faunaInfo && sceneMode === "outside") {
      ensureFauna();
      for (const m of fauna.moles) if (m.visible) items.push({ y: m.y, kind: "mole", m });
      for (const s of fauna.squirrels) items.push({ y: s.tree.baseY + 0.01, kind: "squirrel", s });
    }
    for (const st of workStations) {
      const list = assignments[st.id] || [];
      for (let i = 0; i < list.length; i++) {
        const a = animalById(list[i]);
        if (a) items.push({ y: st.slots[i].y, kind: "worker", a, st, slot: i });
      }
    }
    if (outsideInfo && outsideInfo.block) items.push({ y: outsideInfo.block.baseY - 0.01, kind: "block" });
    items.sort((u, v) => u.y - v.y);
    for (const it of items) {
      if (it.kind === "resGroup") {
        const g = it.g;
        ctx.drawImage(it.img, Math.round(g.x * SCALE), Math.round(g.y * SCALE), Math.round(g.w * SCALE), Math.round(g.h * SCALE));
        continue;
      }
      if (it.kind === "squirrel" || it.kind === "mole") { drawFaunaItem(it); continue; }
      if (it.kind === "block") {
        const b = outsideInfo.block;
        if (blockImg) ctx.drawImage(blockImg, Math.round(b.x * SCALE), Math.round(b.y * SCALE), b.w * SCALE, b.h * SCALE);
        if (logImg && outsideInfo.log && woodLogOnBlock()) {
          const lg = outsideInfo.log;
          const lx = Math.round((b.x + (b.w - lg.w) / 2) * SCALE);
          const ly = Math.round((b.y - lg.h + 2) * SCALE);
          ctx.drawImage(logImg, lx, ly, lg.w * SCALE, lg.h * SCALE);
        }
        continue;
      }
      const { a, st, slot } = it;
      const s = st.slots[slot];
      const v = workerView(st, slot, a);
      drawShadow(ctx, s.x + 2, s.y, a.meta.shadowW, SCALE);
      drawFrame(ctx, images[a.id], a.meta, v.clip.start + Math.min(v.clip.count - 1, Math.max(0, v.idx)), s.x, s.y, s.dir, SCALE);
      // Runde 37: Ausrüstung ist auch im Rohstoffgebiet sichtbar
      const gl = equippedGear(a.id);
      if (gl.length) drawGearAt(ctx, a.id, gl, s.x, s.y, s.dir, SCALE);
    }
    drawChips();
    drawFloaters();
  }

  function openArea() {
    if (!ready || sceneMode === "outside") return;
    if (modalOpen) closeBookSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (petOpen) {
      petOpen = false;
      petModal.hidden = true;
      currentPetId = null;
    }
    if (debugOpen) {
      debugOpen = false;
      debugModal.hidden = true;
    }
    if (workOpen) closeWorkSilent();
    sceneMode = "outside";
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    wildGateHovered = false;
    dragGesture = null;
    canvas.style.cursor = "default";
    if (areaUi) areaUi.hidden = false;
    if (cityUi) cityUi.hidden = true;
    if (wildUi) wildUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
    if (hubTitle) hubTitle.textContent = "Rohstoffgebiete – Übersicht";
    updateSiteTags();
    syncBodyLock();
    redrawNow();
  }

  function backToFarm() {
    if (sceneMode !== "outside") return;
    if (workOpen) closeWorkSilent();
    sceneMode = "farm";
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    wildGateHovered = false;
    canvas.style.cursor = "default";
    if (areaUi) areaUi.hidden = true;
    if (wildUi) wildUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
    if (hubTitle) hubTitle.textContent = "Der Hof – animiert";
    syncBodyLock();
    redrawNow();
  }

  /* ---------- live sky: drifting clouds, cloud shadows and lantern light ---------- */
  function seedSky() {
    clouds = [];
    cloudShadows = [];
    if (!manifest) return;
    const cf = (manifest.scene.clouds && manifest.scene.clouds.frames) || [];
    // [x left, y top, drift px/s, frame index]
    const cloudSeed = [
      [-20, 1, 3.4, 2],
      [150, 4, 2.8, 0],
      [262, 3, 3.8, 1],
      [366, 14, 3.0, 0],
      [520, 2, 3.2, 2],
    ];
    cloudSeed.forEach(([x, y, speed, fi]) => {
      if (!cf.length) return;
      clouds.push({ x, y, speed, frame: cf[fi % cf.length] });
    });
    const sf = (manifest.scene.cloudShadows && manifest.scene.cloudShadows.frames) || [];
    // [x centre, y centre, drift px/s, frame index, strength]
    const shadowSeed = [
      [90, 178, 5.6, 0, 0.8],
      [430, 252, 4.4, 2, 0.7],
      [650, 132, 4.9, 1, 0.72],
    ];
    shadowSeed.forEach(([x, y, speed, fi, alpha]) => {
      if (!sf.length) return;
      cloudShadows.push({ x, y, speed, alpha, frame: sf[fi % sf.length] });
    });
  }

  function updateSky(dt) {
    if (!manifest) return;
    for (const c of clouds) {
      c.x += c.speed * dt;
      if (c.x > SW + 12) c.x = -c.frame.w - 12;
    }
    for (const s of cloudShadows) {
      s.x += s.speed * dt;
      const span = s.frame.w / 2 + 24;
      if (s.x > SW + span) s.x = -span;
    }
  }

  function drawClouds() {
    if (!cloudsSheet || !skyMaskImg || !clouds.length) return;
    if (!cloudBuf) {
      cloudBuf = document.createElement("canvas");
      cloudBuf.width = CW;
      cloudBuf.height = CH;
      cloudBufCtx = cloudBuf.getContext("2d");
    } else if (cloudBuf.width !== CW || cloudBuf.height !== CH) {
      cloudBuf.width = CW;
      cloudBuf.height = CH;
    }
    const g = cloudBufCtx;
    if (!g) return;
    g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, CW, CH);
    for (const c of clouds) {
      const f = c.frame;
      g.drawImage(cloudsSheet, f.x, f.y, f.w, f.h, Math.round(c.x * SCALE), Math.round(c.y * SCALE), f.w * SCALE, f.h * SCALE);
    }
    // keep the clouds only where the sky is open: behind hills, trees and fence
    g.globalCompositeOperation = "destination-in";
    g.drawImage(skyMaskImg, 0, 0, CW, CH);
    g.globalCompositeOperation = "source-over";
    ctx.drawImage(cloudBuf, 0, 0);
  }

  function drawCloudShadows() {
    if (!cloudShadowsSheet || !cloudShadows.length) return;
    for (const s of cloudShadows) {
      const f = s.frame;
      ctx.globalAlpha = s.alpha;
      ctx.drawImage(
        cloudShadowsSheet,
        f.x, f.y, f.w, f.h,
        Math.round((s.x - f.w / 2) * SCALE),
        Math.round((s.y - f.h / 2) * SCALE),
        f.w * SCALE,
        f.h * SCALE
      );
    }
    ctx.globalAlpha = 1;
  }

  // Runde 43: Laternenlicht wird geteilt – der Bodenlicht-Pool liegt auf der Erde (wird von
  // allem, was davor steht, verdeckt), der Halo um die Lampe wird tiefensortiert gezeichnet.
  function drawLanternPools() {
    if (!lightPoolImg || !props.length) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = "screen";
    for (const p of props) {
      if (!p.light) continue;
      const L = p.light;
      const pw = lightPoolImg.width, ph = lightPoolImg.height;
      const k = (L.r * 2) / pw;
      // warm pool on the ground around the post
      ctx.drawImage(
        lightPoolImg,
        Math.round((L.x - L.r) * SCALE),
        Math.round((p.baseY - 2 * FS - (ph * k) / 2) * SCALE),
        Math.round(pw * k * SCALE),
        Math.round(ph * k * SCALE)
      );
    }
    ctx.restore();
  }

  function drawLampHalo(p) {
    if (!lightHaloImg || !p || !p.light) return;
    const L = p.light;
    const hw = lightHaloImg.width * FS, hh = lightHaloImg.height * FS;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(
      lightHaloImg,
      Math.round((L.x - hw / 2) * SCALE),
      Math.round((L.y - hh / 2) * SCALE),
      Math.round(hw * SCALE),
      Math.round(hh * SCALE)
    );
    ctx.restore();
  }

  /* ---------- Runde 43: Pfützen sind stationär, bleiben immer sichtbar und lassen sich ziehen ---------- */
  function puddleList() {
    if (puddleState.list.length) return puddleState.list;
    return (manifest && manifest.puddles) || [];
  }

  function initPuddles(saved) {
    const list = Array.isArray(saved) && saved.length ? saved : ((manifest && manifest.puddles) || []);
    puddleState.list = list.map((p) => ({
      x: Math.max(60, Math.min(588, Number(p.x) || 0)),
      y: Math.max(186, Math.min(330, Number(p.y) || 0)),
      phase: "on",
      t: 0,
      dur: 1e9,
      wait: 0,
    }));
  }

  function puddleSpotFree(x, y, selfIdx) {
    if (x < 60 || x > 588 || y < 186 || y > 330) return false;
    if (isBlocked(x, y, 12)) return false;
    const r = { x0: x - 20, y0: y - 8, x1: x + 20, y1: y + 8 };
    for (const z of fixedZones()) if (rectsOverlap(r, z)) return false;
    if (rectsOverlap(r, GATE_MOUTH)) return false;
    if (pointNearPaths(x, y, 10)) return false;
    if (layout.mailbox && rectsOverlap(r, mailboxFoot(layout.mailbox.x, layout.mailbox.y, 3))) return false;
    const tp = props.find((p) => p.id === "trough");
    if (tp && !tp.hidden && rectsOverlap(r, { x0: tp.x, y0: tp.y + 6 * FS, x1: tp.x + tp.w, y1: tp.baseY + 1 })) return false;
    for (let i = 0; i < puddleState.list.length; i++) {
      if (i === selfIdx) continue;
      const o = puddleState.list[i];
      if (Math.hypot(o.x - x, (o.y - y) * 1.3) < 44) return false;
    }
    for (const L of layout.lanterns) if (Math.hypot(L.x - x, (L.y - y) * 1.3) < 24) return false;
    return true;
  }

  // Pfützen bleiben, wo sie sind – kein Wandern, kein Ausblenden.
  function updatePuddles() {}

  function puddleHitTest(pt) {
    for (let i = puddleState.list.length - 1; i >= 0; i--) {
      const p = puddleState.list[i];
      const dx = (pt.x - p.x) / 20, dy = (pt.y - p.y) / 9.5;
      if (dx * dx + dy * dy <= 1) return i;
    }
    return -1;
  }

  // Bricht das Suhlen ab, wenn die Pfütze gerade verschoben wird
  function refreshPuddlePig(i) {
    for (const a of animals) {
      if (a.puddle !== i) continue;
      if (a.id === "pig" && (a.goal === "wallow" || (a.mode === "act" && a.act === "special"))) {
        if (a.mode === "act") { startIdle(a, true); }
        else { a.goal = null; a.path = null; a.puddle = -1; startIdle(a); }
      }
    }
  }

  function dragPuddleTo(pt) {
    const g = dragGesture;
    if (!g || g.kind !== "puddle") return;
    const p = puddleState.list[g.i];
    if (!p) return;
    if (!g.pigStopped) { g.pigStopped = true; refreshPuddlePig(g.i); }
    const x = Math.round(Math.max(60, Math.min(588, pt.x + g.offX)));
    const y = Math.round(Math.max(186, Math.min(330, pt.y + g.offY)));
    g.cur = { x, y };
    g.valid = puddleSpotFree(x, y, g.i);
    // Vorschau: die Pfütze folgt dem Zeiger, auch wenn der Platz noch nicht passt
    p.x = x; p.y = y;
    canvas.style.cursor = g.valid ? "grabbing" : "not-allowed";
  }

  function endPuddleDrag(g, ev, allowAction) {
    canvas.style.cursor = "default";
    const p = puddleState.list[g.i];
    if (!p) return;
    if (g.moved) {
      if (g.valid && allowAction) {
        p.x = g.cur.x; p.y = g.cur.y;
        markLayoutSaved();
      } else {
        p.x = g.ox; p.y = g.oy;
      }
      refreshPuddlePig(g.i);
    }
    if (ev && typeof ev.clientX === "number" && !modalOpen && !petOpen && !houseOpen && !debugOpen && !workOpen && !penOpen && !decoOpen && !storageOpen && !mailOpen && !feedOpen && !cityOpen && sceneMode === "farm") updateHover(scenePoint(ev));
    redrawNow();
  }

  function drawPuddles() {
    if (!puddleImg) return;
    const S = SCALE;
    const g = dragGesture && dragGesture.kind === "puddle" && dragGesture.moved ? dragGesture : null;
    for (let i = 0; i < puddleState.list.length; i++) {
      const p = puddleState.list[i];
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(p.x * S), Math.round(p.y * S));
      // Runde 26: die zweite Pfütze ist gespiegelt, damit sie nicht gleich aussieht
      ctx.scale(i % 2 ? -1 : 1, 1);
      ctx.drawImage(puddleImg, -19 * S, -7.5 * S, 38 * S, 15 * S);
      ctx.restore();
      if (g && g.i === i) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.strokeStyle = g.valid ? "#9be86e" : "#f07a6a";
        ctx.lineWidth = 2 * S;
        ctx.setLineDash([4 * S, 3 * S]);
        ctx.strokeRect(Math.round((p.x - 20) * S) + S, Math.round((p.y - 8.5) * S) + S, 40 * S - 2 * S, 17 * S - 2 * S);
        ctx.restore();
      }
    }
  }

  /* ============================================================
     Runde 16: bewegliche Gebäude, dynamische Wege, Gras, Deko & Kiste
     ============================================================ */

  function mainShed() {
    const sp = props.find((p) => p.id === "shed");
    return sp ? { x: sp.x, y: sp.y, w: sp.w, h: sp.h } : manifest.scene.shed;
  }

  function roamBlocked() {
    const list = [];
    if (layout.house) { const h = layout.house; list.push({ x0: h.ax - 72 * FS, y0: h.ay - 78 * FS, x1: h.ax + 72 * FS, y1: h.ay }); }
    if (layout.shed) { const s = layout.shed; list.push({ x0: s.ax - 40 * FS, y0: s.ay - 68 * FS, x1: s.ax + 40 * FS, y1: s.ay + 18 * FS }); }
    if (layout.pen) { const p = layout.pen; list.push({ x0: p.ax - 47 * FS, y0: p.ay - 54 * FS, x1: p.ax + 47 * FS, y1: p.ay + 3 * FS }); }
    for (const b of staticBlocked) list.push(b);
    // Runde 20: Laternenpfosten blockieren dort, wo die Laterne gerade steht
    for (const L of layout.lanterns) list.push({ cx: L.x, cy: L.y - 2 * FS, rx: 4 * FS, ry: 3 * FS });
    // Runde 21: Lager-Kisten und der Brutkasten (sobald gekauft) blockieren ebenfalls
    if (layout.storage) { const S = layout.storage; list.push({ x0: S.x - 24 * FS, y0: S.y - 14 * FS, x1: S.x + 24 * FS, y1: S.y + 2 * FS }); }
    if (layout.incubator && incubator.owned) { const I = layout.incubator; list.push({ x0: I.x - 15 * FS, y0: I.y - 14 * FS, x1: I.x + 15 * FS, y1: I.y + 2 * FS }); }
    // Runde 22/32: aufge-stellte Baeume und Buesche sind kleine Hindernisse (Schneeflecken nicht),
    // die Groesse des Hindernisses richtet sich nach der Baum- oder Buschgroesse.
    for (const it of sceneItems) {
      if (it.id === "snow") continue;
      const sd = sceneDecoDef(it.id);
      const rx = sd ? clampNum(sd.w * 0.16, 5 * FS, 11 * FS) : 8 * FS;
      const ry = sd ? clampNum(sd.h * 0.07, 3 * FS, 5 * FS) : 4 * FS;
      list.push({ cx: it.x, cy: it.y - 2 * FS, rx, ry });
    }
    // Runde 32: Der Briefkasten ist frei verschiebbar und blockiert dort, wo er gerade steht.
    if (layout.mailbox) { const M = layout.mailbox; list.push({ cx: M.x, cy: M.y - 2 * FS, rx: 6 * FS, ry: 4 * FS }); }
    // Runde 27: Aufgestellte Deko blockiert Tiere, Wege und Gras. Die gerade gezogene Deko
    // erst nach dem Loslassen, damit sie beim Ziehen keine Tiere schiebt.
    for (const d of placedDecos) {
      if (dragGesture && dragGesture.kind === "deco" && dragGesture.moved && dragGesture.d === d) continue;
      const def = decoDef(d.id);
      if (!def) continue;
      list.push(decoFoot(d.x, d.y, decoHalfW(def)));
    }
    return list;
  }

  function syncMailboxDef() {
    const m = mailboxDef();
    const M = layout.mailbox;
    if (!m || !M) return;
    m.x = M.x - M.w / 2;
    m.y = M.y - M.h;
    m.w = M.w;
    m.h = M.h;
    m.baseX = M.x;
    m.baseY = M.y;
  }

  function syncStorageProps() {
    const p = props.find((q) => q.id === "storage");
    const S = layout.storage;
    if (!p || !S) return;
    p.x = S.x - S.w / 2;
    p.y = S.y - S.baseY;
    p.baseY = S.y;
    p.w = S.w;
    p.h = S.h;
  }

  function syncIncubatorProps() {
    const p = props.find((q) => q.id === "incubator");
    const I = layout.incubator;
    if (!p || !I) return;
    p.x = I.x - I.w / 2;
    p.y = I.y - I.baseY;
    p.baseY = I.y;
    p.w = I.w;
    p.h = I.h;
    p.hidden = !incubator.owned;
  }

  function syncLanternProps() {
    for (const L of layout.lanterns) {
      const p = props.find((q) => q.id === L.id);
      if (!p) continue;
      p.x = L.x - LANTERN_W / 2;
      p.y = L.y - LANTERN_H;
      p.baseY = L.y;
      p.w = LANTERN_W;
      p.h = LANTERN_H;
      if (!p.light) p.light = { x: L.x, y: L.y - LANTERN_HEAD, r: L.r || 60 * FS };
      p.light.x = L.x;
      p.light.y = L.y - LANTERN_HEAD;
      p.light.r = L.r || 60 * FS;
    }
  }

  // Runde 43: Skalierung der Relativmaße des Geheges
  const PEN_OFF = { inner: { x0: -33 * FS, x1: 33 * FS, y0: -22 * FS, y1: -10 * FS }, backY: -49.6 * FS };

  function syncBuildingProps() {
    const hp = props.find((p) => p.id === "house");
    if (hp && layout.house) { hp.x = layout.house.ax - layout.house.w / 2; hp.y = layout.house.ay + layout.house.yo; hp.baseY = layout.house.ay; }
    const sp = props.find((p) => p.id === "shed");
    if (sp && layout.shed) { sp.x = layout.shed.ax - layout.shed.w / 2; sp.y = layout.shed.ay + layout.shed.yo; sp.baseY = layout.shed.ay; }
    const tp = props.find((p) => p.id === "trough");
    if (tp && sp) { tp.x = sp.x + 6 * FS; tp.y = sp.y + 61 * FS; tp.baseY = sp.baseY + 17 * FS; }
    if (penInfo && layout.pen) {
      const p = layout.pen;
      penInfo.x = p.ax - p.w / 2; penInfo.y = p.ay + p.yo; penInfo.baseY = p.ay;
      penInfo.w = p.w; penInfo.h = p.h;
      penInfo.backY = p.ay + PEN_OFF.backY;
      penInfo.inner = { x0: p.ax + PEN_OFF.inner.x0, x1: p.ax + PEN_OFF.inner.x1, y0: p.ay + PEN_OFF.inner.y0, y1: p.ay + PEN_OFF.inner.y1 };
    }
    if (manifest && manifest.scene.shed && sp) { manifest.scene.shed.x = sp.x; manifest.scene.shed.y = sp.y; }
  }

  /* ---------- Runde 43: globale Farm-Skalierung (Manifest-Maße einmalig verkleinern) ---------- */
  function applyFarmScale(data) {
    const sc = data && data.scene;
    if (!sc) return;
    const s = (v) => (Number.isFinite(v) ? +(v * FS).toFixed(2) : v);
    // Haus, Scheune, Trog, Laternen: Anker (Mitte unten) bleibt, Maße schrumpfen
    for (const p of sc.props || []) {
      const cx = p.x + p.w / 2, top = p.baseY - p.y;
      p.w = s(p.w); p.h = s(p.h);
      if (p.kind === "house" || p.kind === "shed" || p.kind === "trough") {
        p.x = +(cx - p.w / 2).toFixed(2);
        p.y = +(p.baseY - top * FS).toFixed(2);
      } else if (p.kind === "lantern") {
        p.w = +LANTERN_W.toFixed(2); p.h = +LANTERN_H.toFixed(2);
        p.x = +(cx - LANTERN_W / 2).toFixed(2);
        p.y = +(p.baseY - LANTERN_H).toFixed(2);
        if (p.light) {
          p.light.x = +p.light.x.toFixed(2);
          p.light.y = +(p.baseY - LANTERN_HEAD).toFixed(2);
          p.light.r = s(p.light.r);
        }
      }
    }
    if (sc.pen) {
      const pe = sc.pen, cx = pe.x + pe.w / 2;
      pe.w = s(pe.w); pe.h = s(pe.h);
      pe.x = +(cx - pe.w / 2).toFixed(2);
      pe.y = +(pe.baseY - pe.h).toFixed(2);
    }
    if (sc.storage) { sc.storage.w = s(sc.storage.w); sc.storage.h = s(sc.storage.h); sc.storage.baseY = s(sc.storage.baseY); }
    if (sc.incubator) { sc.incubator.w = s(sc.incubator.w); sc.incubator.h = s(sc.incubator.h); sc.incubator.baseY = s(sc.incubator.baseY); }
    if (sc.mailbox) {
      const mb = sc.mailbox;
      mb.w = s(mb.w); mb.h = s(mb.h);
      mb.x = +(mb.baseX - mb.w / 2).toFixed(2);
      mb.y = +(mb.baseY - mb.h).toFixed(2);
    }
    if (sc.shed) { sc.shed.w = s(sc.shed.w); sc.shed.h = s(sc.shed.h); }
    for (const d of sc.decos || []) { d.w = s(d.w); d.h = s(d.h); d.baseY = s(d.baseY); }
    for (const d of sc.sceneDecos || []) { d.w = s(d.w); d.h = s(d.h); d.baseY = s(d.baseY); }
    // Statische Sperrflächen (Haus, Scheune, Gehege in Ausgangslage) mitschrumpfen
    if (data.roam && Array.isArray(data.roam.blocked)) {
      for (const b of data.roam.blocked) {
        if (b.cx != null) { b.rx = s(b.rx); b.ry = s(b.ry); continue; }
        const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, w = (b.x1 - b.x0) * FS, h = (b.y1 - b.y0) * FS;
        b.x0 = +(cx - w / 2).toFixed(2); b.x1 = +(cx + w / 2).toFixed(2);
        b.y0 = +(cy - h / 2).toFixed(2); b.y1 = +(cy + h / 2).toFixed(2);
      }
    }
  }

  // Runde 43: eingesparte Grundfläche durch FARM_SCALE (Gebäude + Gegenstände, ohne Pfützen/Hasen)
  function farmScaleReport() {
    const parts = [["house", 150, 122], ["shed", 74, 64], ["pen", 86, 50], ["storage", 54, 42], ["incubator", 44, 40], ["trough", 42, 20], ["mailbox", 30, 42], ["lanternen", 2 * 22, 48]];
    let oldA = 0, newA = 0;
    const rows = parts.map(([id, w, h]) => {
      const o = w * h, n = o * FS * FS;
      oldA += o; newA += n;
      return { id, old: Math.round(o), now: Math.round(n), savedPct: +(100 * (1 - FS * FS)).toFixed(1) };
    });
    return { scale: FARM_SCALE, oldArea: Math.round(oldA), newArea: Math.round(newA), savedArea: Math.round(oldA - newA), savedPct: +(100 * (1 - FS * FS)).toFixed(1), parts: rows };
  }

  function initLayout() {
    if (!manifest || !manifest.scene.pen) return;
    const hp = props.find((p) => p.id === "house");
    const sp = props.find((p) => p.id === "shed");
    const pi = manifest.scene.pen;
    layout.house = { id: "house", ax: hp.x + hp.w / 2, ay: hp.baseY, w: hp.w, h: hp.h, yo: hp.y - hp.baseY };
    layout.shed = { id: "shed", ax: sp.x + sp.w / 2, ay: sp.baseY, w: sp.w, h: sp.h, yo: sp.y - sp.baseY };
    layout.pen = { id: "pen", ax: pi.x + pi.w / 2, ay: pi.baseY, w: pi.w, h: pi.h, yo: pi.y - pi.baseY };
    // Runde 20: Laternen aus den Props übernehmen (sie lassen sich jetzt verschieben)
    layout.lanterns = props.filter((p) => p.kind === "lantern").map((p) => ({
      id: p.id,
      x: p.light ? p.light.x : p.x + p.w / 2,
      y: p.baseY,
      r: (p.light && p.light.r) || 60 * FS,
    }));
    // Runde 21: Lager (Kisten) und Brutkasten stehen als eigene Props im Layout
    const sd = manifest.scene.storage;
    if (sd) layout.storage = { x: sd.x, y: sd.y, w: sd.w, h: sd.h, baseY: sd.baseY };
    const ic = manifest.scene.incubator;
    if (ic) layout.incubator = { x: ic.x, y: ic.y, w: ic.w, h: ic.h, baseY: ic.baseY };
    // Runde 32: Briefkasten steht als eigener, frei verschiebbarer Gegenstand im Layout
    const mb = manifest.scene.mailbox;
    if (mb) layout.mailbox = { x: mb.x + mb.w / 2, y: mb.baseY, w: mb.w, h: mb.h };
    layout.extraPaths = []; // Runde 22: in der Layout-Werkstatt gebaute Wege
    staticBlocked.length = 0;
    for (const b of manifest.roam.blocked) {
      if (b.cx != null && !layout.lanterns.some((L) => Math.hypot(L.x - b.cx, L.y - b.cy) < 12)) staticBlocked.push(b);
    }
    syncBuildingProps();
    syncLanternProps();
    syncStorageProps();
    syncIncubatorProps();
    syncMailboxDef();
    buildSilhouettes();
    groundDirty = true;
    buildGround();
  }

  function buildSilhouettes() {
    groundSil = {};
    for (const [id, img] of [["house", propImgs.house], ["shed", propImgs.shed]]) {
      if (!img) continue;
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, w, h).data;
      const a = new Uint8Array(w * h);
      for (let i = 0; i < a.length; i++) a[i] = data[i * 4 + 3];
      groundSil[id] = { w, h, a };
    }
  }

  function seedRng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hexRgb(hex) {
    const h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function catmull(pts, per) {
    const out = [];
    const P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
        });
      }
    }
    out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
    return out;
  }

  // Runde 20: Die Wege bleiben immer verbunden. Steht ein Gebäude im Weg, macht der Weg einen Bogen darum.
  function inflateRect(r, m) {
    return { x0: r.x0 - m, y0: r.y0 - m, x1: r.x1 + m, y1: r.y1 + m };
  }
  function segHitsRect(ax, ay, bx, by, r) {
    if ((ax >= r.x0 && ax <= r.x1 && ay >= r.y0 && ay <= r.y1) || (bx >= r.x0 && bx <= r.x1 && by >= r.y0 && by <= r.y1)) return true;
    const dx = bx - ax, dy = by - ay;
    const p = [-dx, dx, -dy, dy];
    const q = [ax - r.x0, r.x1 - ax, ay - r.y0, r.y1 - ay];
    let t0 = 0, t1 = 1;
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; continue; }
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 <= t1;
  }
  function pathObstacles(skipBuildings, skipZones, skipTrough) {
    const out = [];
    for (const key of ["house", "shed", "pen"]) {
      if (skipBuildings && skipBuildings.indexOf(key) >= 0) continue;
      const o = layout[key];
      if (!o) continue;
      const s = solidRect(key, o.ax, o.ay, o.w, BUILD_TOP[key]);
      out.push({ x0: s.x0 - 3 * FS, y0: s.y0 - 3 * FS, x1: s.x1 + 3 * FS, y1: s.y1 + 3 * FS });
    }
    const tp = props.find((p) => p.id === "trough");
    if (tp && !skipTrough && !tp.hidden) out.push({ x0: tp.x + 3 * FS, y0: tp.y + 10 * FS, x1: tp.x + tp.w - 3 * FS, y1: tp.baseY });
    // Runde 43: Lager, Brutkasten und Briefkasten stehen ebenfalls im Weg
    if (layout.storage) {
      const S = layout.storage;
      out.push({ x0: S.x - S.w / 2, y0: S.y - S.baseY, x1: S.x + S.w / 2, y1: S.y });
    }
    if (layout.incubator && incubator.owned) {
      const I = layout.incubator;
      out.push({ x0: I.x - I.w / 2, y0: I.y - I.baseY, x1: I.x + I.w / 2, y1: I.y });
    }
    const mb = mailboxDef();
    if (mb) out.push({ x0: mb.x, y0: mb.y, x1: mb.x + mb.w, y1: mb.baseY });
    for (const z of fixedZones()) {
      if (skipZones && skipZones.indexOf(z.id) >= 0) continue;
      out.push({ x0: z.x0, y0: z.y0, x1: z.x1, y1: z.y1 });
    }
    return out;
  }
  // kürzester Weg um Rechtecke herum (Sichtbarkeitsgraph über die erweiterten Ecken)
  function routeAround(sx, sy, tx, ty, obs, margin) {
    const rects = obs.map((r) => inflateRect(r, margin));
    const clear = (ax, ay, bx, by) => !rects.some((r) => segHitsRect(ax, ay, bx, by, r));
    if (clear(sx, sy, tx, ty)) return [{ x: sx, y: sy }, { x: tx, y: ty }];
    const B = { x0: 28, y0: 88, x1: 612, y1: 344 };
    const nodes = [{ x: sx, y: sy }];
    const add = (x, y) => {
      x = Math.max(B.x0, Math.min(B.x1, x));
      y = Math.max(B.y0, Math.min(B.y1, y));
      if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 0.6)) return;
      if (rects.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1)) return;
      nodes.push({ x, y });
    };
    for (const r of rects) {
      add(r.x0 - 1, r.y0 - 1); add(r.x1 + 1, r.y0 - 1);
      add(r.x0 - 1, r.y1 + 1); add(r.x1 + 1, r.y1 + 1);
    }
    add(B.x0, sy); add(B.x1, sy); add(sx, B.y0); add(sx, B.y1);
    add(B.x0, ty); add(B.x1, ty); add(tx, B.y0); add(tx, B.y1);
    const ti = nodes.length;
    nodes.push({ x: tx, y: ty });
    const n = nodes.length;
    const dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
    dist[0] = 0;
    for (let it = 0; it < n; it++) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = true;
      if (u === ti) break;
      for (let v = 0; v < n; v++) {
        if (done[v] || v === u) continue;
        const d = Math.hypot(nodes[v].x - nodes[u].x, nodes[v].y - nodes[u].y);
        if (dist[u] + d >= dist[v]) continue;
        if (!clear(nodes[u].x, nodes[u].y, nodes[v].x, nodes[v].y)) continue;
        dist[v] = dist[u] + d;
        prev[v] = u;
      }
    }
    if (prev[ti] < 0) return null;
    const out = [];
    for (let u = ti; u >= 0; u = prev[u]) out.push({ x: nodes[u].x, y: nodes[u].y });
    out.reverse();
    return out;
  }
  function polyCurve(pts, per) {
    if (pts.length <= 1) return pts.slice();
    if (pts.length === 2) {
      const a = pts[0], b = pts[1];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const bend = Math.min(14, len * 0.09);
      const m1 = { x: a.x + dx * 0.35 + nx * bend, y: a.y + dy * 0.35 + ny * bend };
      const m2 = { x: a.x + dx * 0.7 - nx * bend * 0.55, y: a.y + dy * 0.7 - ny * bend * 0.55 };
      return catmull([a, m1, m2, b], per);
    }
    return catmull(pts, per);
  }
  function curveClear(pts, obs, margin) {
    const rects = obs.map((r) => inflateRect(r, margin));
    for (let i = 0; i < pts.length - 1; i++) {
      for (const r of rects) if (segHitsRect(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, r)) return false;
    }
    return true;
  }
  function straightLine(sx, sy, tx, ty) {
    const steps = Math.max(2, Math.ceil(Math.hypot(tx - sx, ty - sy) / 8));
    const out = [];
    for (let i = 0; i <= steps; i++) out.push({ x: sx + ((tx - sx) * i) / steps, y: sy + ((ty - sy) * i) / steps });
    return out;
  }
  // Route ohne Kollision versuchen; null, wenn kein Weg gefunden wird
  function tryRoute(sx, sy, tx, ty, obs, halfW) {
    for (const m of [halfW + 6, halfW + 1, Math.max(2, halfW - 5)]) {
      const route = routeAround(sx, sy, tx, ty, obs, m);
      if (!route) continue;
      if (route.length <= 3) {
        const curved = polyCurve(route, 10);
        curved[0] = { x: sx, y: sy };
        curved[curved.length - 1] = { x: tx, y: ty };
        if (curveClear(curved, obs, Math.max(1, halfW - 3))) return curved;
        if (route.length === 2) return straightLine(sx, sy, tx, ty);
      }
      const out = [];
      for (let i = 0; i < route.length - 1; i++) {
        const a = route[i], b = route[i + 1];
        const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6));
        for (let k = 0; k < steps; k++) out.push({ x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps });
      }
      out.push({ x: tx, y: ty });
      return out;
    }
    return null;
  }
  // sanfte Kurve, wenn frei; sonst Bogen um die Hindernisse mit exakten Endpunkten
  function smoothRoute(sx, sy, tx, ty, obs, halfW) {
    const r = tryRoute(sx, sy, tx, ty, obs, halfW);
    return r || straightLine(sx, sy, tx, ty);
  }
  // bester Anschlusspunkt auf dem Hauptweg: erst freie Sicht (kürzester Weg), sonst der nächste erreichbare
  function pickJoin(cands, sx, sy, obs, halfW) {
    let join = null, bestD = Infinity;
    for (const pt of cands) {
      const d = Math.hypot(pt.x - sx, pt.y - sy);
      if (d >= bestD) continue;
      if (obs.some((r) => segHitsRect(sx, sy, pt.x, pt.y, inflateRect(r, 6)))) continue;
      bestD = d;
      join = pt;
    }
    if (join) return { pt: join, d: bestD, curve: true };
    const sorted = cands.map((pt) => ({ pt, d: Math.hypot(pt.x - sx, pt.y - sy) })).sort((a, b) => a.d - b.d);
    for (const c of sorted) {
      const r = tryRoute(sx, sy, c.pt.x, c.pt.y, obs, halfW);
      if (r) return { pt: c.pt, d: c.d, pts: r };
    }
    return sorted.length ? { pt: sorted[0].pt, d: sorted[0].d, curve: true } : null;
  }

  // Runde 43: Verzweigtes Wegenetz als Baum. Der Hauptweg beginnt am unteren Tor und endet
  // immer an der aktuellen Haustür. Jeder weitere Weg (Tore, Scheune, Gehege) zweigt vom
  // bestehenden Netz ab – so entstehen Y-Gabeln mit gemeinsamem Stamm statt paralleler Wege
  // oder Kreuzungen, und die Wege ordnen sich beim Verschieben von Gebäuden neu an.
  function networkJoinPoints(net) {
    const pts = [];
    let last = null;
    for (const p of net) {
      for (let i = 1; i < p.pts.length - 1; i += 2) {
        const q = p.pts[i];
        // nicht direkt am unteren Hoftor anbinden (dort bleibt der Eingang frei)
        if (q.x < 24 || q.x > 616 || q.y < 90 || q.y > 298) continue;
        if (!last || Math.hypot(q.x - last.x, q.y - last.y) > 2.5) { pts.push(q); last = q; }
      }
    }
    return pts;
  }

  function attachPathBranch(net, term, obs, halfW, opts) {
    const o = opts || {};
    const cands = networkJoinPoints(net);
    if (!cands.length) return null;
    const minD = o.minDist != null ? o.minDist : 9;
    const margin = halfW + 1.5;
    // 1) freie Sicht: kürzester Abstand zum bestehenden Netz
    let best = null, bestD = Infinity;
    for (const c of cands) {
      const d = Math.hypot(c.x - term.x, c.y - term.y);
      if (d >= bestD || d < minD) continue;
      if (obs.some((r) => segHitsRect(term.x, term.y, c.x, c.y, inflateRect(r, margin)))) continue;
      best = c; bestD = d;
    }
    let pts = null, join = null;
    if (best) {
      join = best;
      pts = smoothRoute(term.x, term.y, join.x, join.y, obs, halfW);
    } else {
      const sorted = cands
        .map((c) => ({ c, d: Math.hypot(c.x - term.x, c.y - term.y) }))
        .filter((s) => s.d >= minD)
        .sort((a, b) => a.d - b.d)
        .slice(0, 28);
      for (const s of sorted) {
        const r = tryRoute(term.x, term.y, s.c.x, s.c.y, obs, halfW);
        if (r) { pts = r; join = s.c; bestD = s.d; break; }
      }
      if (!pts && sorted.length) {
        const s = sorted[0];
        join = s.c; bestD = s.d;
        pts = smoothRoute(term.x, term.y, join.x, join.y, obs, halfW);
      }
    }
    if (!pts || !join || bestD < minD) return null;
    const clean = pts.map((q) => ({ x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 }));
    clean[0] = { x: term.x, y: term.y };
    clean[clean.length - 1] = { x: Math.round(join.x * 10) / 10, y: Math.round(join.y * 10) / 10 };
    return clean;
  }

  function computeGroundPaths() {
    if (!layout.house || !layout.shed) return [];
    const h = layout.house, sh = layout.shed, pe = layout.pen;
    const D = { x: h.ax, y: h.ay - 6 * FS };
    const P = { x: D.x, y: D.y + 12 * FS };
    // 1) Hauptweg: unteres Hoftor → aktuelle Haustür (letzte Pixel senkrecht zur Tür)
    const gatePts = [{ x: 320, y: 368 }, { x: 320, y: 350 }, { x: 318, y: 332 }, { x: 314, y: 318 }];
    const mainObs = pathObstacles(["house"], ["gate"]);
    const main = gatePts.slice();
    const route = smoothRoute(314, 318, P.x, P.y, mainObs, 10);
    for (let i = 1; i < route.length; i++) main.push({ x: Math.round(route[i].x * 10) / 10, y: Math.round(route[i].y * 10) / 10 });
    main.push({ x: D.x, y: D.y + 5 * FS }, D);
    const net = [{ pts: main, widths: [13.5, 11.2, 6.6], pebbles: 130 }];
    const B_W = [8.2, 6.8, 4.0];
    // 2) Stadt- und Wildpfad-Tor hängen sich ans Netz an
    const gates = [
      { term: { x: 18, y: 220 }, skipZones: ["town-gate"], halfW: 6.2, pebbles: 40 },
      { term: { x: 634, y: 220 }, skipZones: ["wild-gate"], halfW: 6.2, pebbles: 40 },
    ];
    for (const g of gates) {
      const pts = attachPathBranch(net, g.term, pathObstacles([], g.skipZones), g.halfW, { minDist: 16 });
      if (pts) net.push({ pts, widths: B_W, pebbles: g.pebbles });
    }
    // 3) Scheunentür (der Trog steht direkt davor und zählt nicht als Hindernis)
    const S = { x: sh.ax - 16 * FS, y: sh.ay + 16 * FS };
    const shedPts = attachPathBranch(net, S, pathObstacles(["shed"], [], true), 6.2, { minDist: 8 });
    if (shedPts) net.push({ pts: shedPts, widths: B_W, pebbles: 26 });
    // 4) Stallgehege-Tor
    if (pe) {
      const PG = { x: pe.ax, y: pe.ay + 3 * FS };
      const penPts = attachPathBranch(net, PG, pathObstacles(["pen"]), 6.2, { minDist: 12 });
      if (penPts) net.push({ pts: penPts, widths: B_W, pebbles: 22 });
    }
    // Runde 22: in der Layout-Werkstatt gebaute Wege (Punkte werden weich verbunden)
    for (const ep of layout.extraPaths || []) {
      if (!ep || !Array.isArray(ep.pts) || ep.pts.length < 2) continue;
      const cpts = catmull(ep.pts, 10);
      net.push({ pts: cpts, widths: B_W, pebbles: 22 });
    }
    return net;
  }

  // malt Wege, Hof- und Schuppenfläche, Schatten und Kontaktflächen pixelgenau in eine 640×360-Fläche
  function buildGround() {
    if (!layout.house || !layout.shed) return;
    if (!groundCanvas) {
      groundCanvas = document.createElement("canvas");
      groundCanvas.width = 640;
      groundCanvas.height = 360;
    }
    const g = groundCanvas.getContext("2d");
    const img = g.createImageData(640, 360);
    const d = img.data;
    const YARD = { x0: 12, x1: 628, y0: 80, y1: 360 };
    const setPx = (x, y, rgb, a) => {
      x = Math.round(x); y = Math.round(y);
      if (x < YARD.x0 || x >= YARD.x1 || y < YARD.y0 || y >= YARD.y1) return;
      const i = (y * 640 + x) * 4;
      if (a >= 1) { d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; return; }
      if (a <= 0) return;
      const da = d[i + 3] / 255, oa = a + da * (1 - a);
      if (oa <= 0) return;
      d[i] = Math.round((rgb[0] * a + d[i] * da * (1 - a)) / oa);
      d[i + 1] = Math.round((rgb[1] * a + d[i + 1] * da * (1 - a)) / oa);
      d[i + 2] = Math.round((rgb[2] * a + d[i + 2] * da * (1 - a)) / oa);
      d[i + 3] = Math.round(oa * 255);
    };
    const ell = (cx, cy, rx, ry, hex, a = 1) => {
      const rgb = hexRgb(hex);
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) setPx(x, y, rgb, a);
      }
    };
    const rect = (x, y, w, h, hex, a = 1) => {
      const rgb = hexRgb(hex);
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPx(xx, yy, rgb, a);
    };
    const rng = seedRng(20261216);
    const posOn = (pts, t) => {
      const f = t * (pts.length - 1);
      const seg = Math.min(pts.length - 2, Math.floor(f));
      const lt = f - seg;
      const a = pts[seg], b = pts[seg + 1];
      return [a.x + (b.x - a.x) * lt, a.y + (b.y - a.y) * lt];
    };
    const paths = computeGroundPaths();
    groundPaths = paths;
    // 1) Runde 24: Alle Wege bilden eine gemeinsame Fläche. So liegen keine Texturen übereinander:
    // Ränder, Belag und Kern werden als Union in einem Zug gezeichnet, die Wege fließen ineinander.
    const pathMasks = paths.map((p) => {
      const [wo, wi, wc] = p.widths;
      const outer = new Uint8Array(640 * 360), inner = new Uint8Array(640 * 360), core = new Uint8Array(640 * 360);
      const mark = (arr, cx, cy, rx, ry) => {
        const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(639, Math.ceil(cx + rx));
        const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(359, Math.ceil(cy + ry));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const dx = (x - cx) / rx, dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1) arr[y * 640 + x] = 1;
        }
      };
      for (let i = 0; i <= 170; i++) {
        const [x, y] = posOn(p.pts, i / 170);
        mark(outer, x, y, wo, wo * 0.6);
        mark(inner, x, y, wi, wi * 0.58);
        mark(core, x + 1, y, wc, wc * 0.56);
      }
      return { outer, inner, core };
    });
    const union = (key) => {
      const u = new Uint8Array(640 * 360);
      for (const m of pathMasks) {
        const a = m[key];
        for (let i = 0; i < u.length; i++) if (a[i]) u[i] = 1;
      }
      return u;
    };
    const unionOuter = union("outer"), unionInner = union("inner"), unionCore = union("core");
    const paintUnion = (mask, hex) => {
      const rgb = hexRgb(hex);
      for (let i = 0; i < mask.length; i++) if (mask[i]) setPx(i % 640, (i / 640) | 0, rgb, 1);
    };
    paintUnion(unionOuter, "#876846");
    paintUnion(unionInner, "#b28b5d");
    paintUnion(unionCore, "#bd9769");
    // Texturen eines Wegs nur auf Stellen, die kein anderer Weg überdeckt (sonst bleibt die Fläche dort ruhig)
    const soleOuter = paths.map((_, idx) => {
      const out = new Uint8Array(640 * 360);
      const mine = pathMasks[idx].outer;
      for (let i = 0; i < out.length; i++) {
        if (!mine[i]) continue;
        let other = false;
        for (let j = 0; j < pathMasks.length && !other; j++) if (j !== idx && pathMasks[j].outer[i]) other = true;
        if (!other) out[i] = 1;
      }
      return out;
    });
    const inPathOuter = (x, y) => {
      const xi = Math.round(x), yi = Math.round(y);
      return xi >= 0 && xi < 640 && yi >= 0 && yi < 360 && !!unionOuter[yi * 640 + xi];
    };
    const setSole = (idx, x, y, hex, a = 1) => {
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < 0 || xi >= 640 || yi < 0 || yi >= 360 || !soleOuter[idx][yi * 640 + xi]) return;
      setPx(xi, yi, hexRgb(hex), a);
    };
    paths.forEach((p, idx) => {
      const [wo, wi, wc] = p.widths;
      for (let i = 0; i <= 90; i++) {
        const [x, y] = posOn(p.pts, i / 90);
        const off = wc * 0.55;
        for (const sx of [x - off, x + off - 1]) for (let dy = -1; dy <= 1; dy++) setSole(idx, sx, y + dy * 0.8, "#c8a577", 80 / 255);
      }
      for (let i = 0; i < 60; i++) {
        const t = rng();
        const [x, y] = posOn(p.pts, t);
        const side = rng() < 0.5 ? -1 : 1;
        const ox = side * (wi + rng() * 2.5);
        const oy = (rng() - 0.5) * wi * 0.6;
        const gx = Math.round(x + ox), gy = Math.round(y + oy);
        if (inPathOuter(gx, gy) || inPathOuter(gx + side * 2, gy)) continue;
        ell(x + ox, y + oy, 2 + rng() * 2.1, 1.5 + rng() * 1.3, rng() < 0.5 ? "#6f9a4d" : "#7aa455");
        if (rng() < 0.55) {
          const sx = Math.round(x + side * (wi - 0.5)), sy = Math.round(y + oy);
          setPx(sx, sy, hexRgb("#93ba68"), 1);
          setPx(sx + side, sy - 1, hexRgb("#a6ca79"), 1);
        }
      }
      for (let i = 0; i < p.pebbles; i++) {
        const [x, y] = posOn(p.pts, rng());
        const px = Math.round(x + (rng() * 2 - 1) * wc * 1.2 - 1);
        const py = Math.round(y + (rng() - 0.5) * wc);
        if (px < 0 || px >= 640 || py < 0 || py >= 360 || !soleOuter[idx][py * 640 + px]) continue;
        const kind = rng();
        if (kind < 0.4) {
          setPx(px, py, hexRgb("#cfbd9c"), 1); setPx(px + 1, py, hexRgb("#d9c9aa"), 1); setPx(px, py + 1, hexRgb("#8d7351"), 1);
        } else if (kind < 0.74) {
          setPx(px, py, hexRgb("#977852"), 1); setPx(px + 1, py, hexRgb("#a88962"), 1);
        } else setPx(px, py, hexRgb("#c3a476"), 1);
      }
    });
    // 2) Hof- und Schuppenfläche (wandern mit, Runde 43 mit FARM_SCALE)
    const h = layout.house, sh = layout.shed, pe = layout.pen;
    const yc = h.ay - 32 * FS;
    ell(h.ax, yc, 88 * FS, 26 * FS, "#8c7251");
    ell(h.ax, yc, 85 * FS, 24 * FS, "#aa8d66");
    ell(h.ax, yc - 1, 72 * FS, 18.5 * FS, "#b6996f");
    ell(h.ax, yc + 13 * FS, 46 * FS, 12 * FS, "#b4a083");
    ell(h.ax, yc + 15 * FS, 41 * FS, 9.5 * FS, "#c6b599");
    for (let i = 0; i < 90; i++) {
      const ang = rng() * Math.PI * 2, rad = Math.sqrt(rng());
      const x = Math.round(h.ax + Math.cos(ang) * rad * 66 * FS);
      const y = Math.round(yc + 7 * FS + Math.sin(ang) * rad * 12 * FS);
      if (Math.abs(x - h.ax) < 24) continue;
      const col = rng() < 0.45 ? "#d8c8ac" : rng() < 0.5 ? "#a39074" : "#cbb895";
      rect(x, y, 2 + ((rng() * 3) | 0), 1 + ((rng() * 2) | 0), col, rng() < 0.7 ? 1 : 170 / 255);
      if (rng() < 0.4) setPx(x, y + 1, hexRgb("#8e7c63"), 1);
    }
    for (let i = 0; i < 60; i++) {
      const ang = rng() * Math.PI * 2;
      if (Math.sin(ang) < 0.05) continue;
      const rx = (84 + rng() * 5) * FS, ry = (23 + rng() * 3) * FS;
      const x = Math.round(h.ax + Math.cos(ang) * rx), y = Math.round(yc + Math.sin(ang) * ry);
      if (Math.abs(x - h.ax) < 22) continue;
      setPx(x, y, hexRgb("#86b05c"), 1); setPx(x, y - 1, hexRgb("#9dc47c"), 1); setPx(x + 1, y - 1, hexRgb("#6f9a4d"), 1);
      if (rng() < 0.5) setPx(x - 1, y, hexRgb("#5c8742"), 1);
    }
    const sx0 = sh.ax - 2 * FS, sy0 = sh.ay - 3 * FS;
    ell(sx0, sy0, 48 * FS, 18 * FS, "#8c7251");
    ell(sx0, sy0 - 1, 45 * FS, 16 * FS, "#aa8d66");
    ell(sx0, sy0 - 2, 35 * FS, 11 * FS, "#b6996f");
    for (let i = 0; i < 42; i++) {
      const ang = rng() * Math.PI * 2, rad = Math.sqrt(rng());
      const x = Math.round(sx0 + Math.cos(ang) * rad * 40 * FS), y = Math.round(sy0 - 1 + Math.sin(ang) * rad * 13 * FS);
      const col = rng() < 0.45 ? "#d8c8ac" : rng() < 0.5 ? "#9c896d" : "#cbb895";
      rect(x, y, 2, 1 + ((rng() * 2) | 0), col, rng() < 0.65 ? 1 : 170 / 255);
    }
    // 3) Runde 25: dünne, helle Silhouetten- und Kontaktschatten wie bei Tieren und Bäumen
    //    (Sonne aus Südwesten, Schatten fallen nach Nordosten)
    const sil = (id, bx, by, dx, dy, alpha) => {
      const s = groundSil[id];
      if (!s) return;
      const rgb = hexRgb("#12200d");
      const sw = Math.max(1, Math.round(s.w * FS)), shh = Math.max(1, Math.round(s.h * FS));
      const ddx = Math.round(dx * FS), ddy = Math.round(dy * FS);
      for (let y = 0; y < shh; y++) for (let x = 0; x < sw; x++) {
        const sx = Math.min(s.w - 1, Math.floor(x / FS)), sy = Math.min(s.h - 1, Math.floor(y / FS));
        if (s.a[sy * s.w + sx] > 128) setPx(bx + ddx + x, by + ddy + y, rgb, alpha);
      }
    };
    const hx = h.ax - h.w / 2, hy = h.ay + h.yo;
    sil("house", hx, hy, 9, -3, 18 / 255);
    sil("house", hx, hy, 16, -6, 28 / 255);
    ell(h.ax, h.ay - 1.5 * FS, 56 * FS, 3.4 * FS, "#12200d", 40 / 255);
    ell(h.ax, h.ay - 1.5 * FS, 36 * FS, 2.0 * FS, "#12200d", 52 / 255);
    const shx = sh.ax - sh.w / 2 + 1, shy = sh.ay + sh.yo;
    sil("shed", shx, shy, 7, -2, 18 / 255);
    sil("shed", shx, shy, 12, -4, 26 / 255);
    ell(sh.ax - 2 * FS, sh.ay - 1, 31 * FS, 3.0 * FS, "#12200d", 40 / 255);
    ell(sh.ax - 2 * FS, sh.ay - 1, 20 * FS, 1.8 * FS, "#12200d", 52 / 255);
    ell(sh.ax - 12 * FS, sh.ay + 14 * FS, 17 * FS, 2.0 * FS, "#12200d", 40 / 255);
    ell(sh.ax - 12 * FS, sh.ay + 14 * FS, 11 * FS, 1.3 * FS, "#12200d", 50 / 255);
    // Runde 43: dezente Kontaktschatten für die übrigen Gegenstände (weiche dunkle Ellipsen wie beim Haus)
    const contact = (cx, cy, rx, alpha) => {
      ell(cx, cy, rx, Math.max(1.6, rx * 0.115), "#12200d", alpha);
      ell(cx, cy, rx * 0.68, Math.max(1.0, rx * 0.062), "#12200d", alpha + 12 / 255);
    };
    if (pe) contact(pe.ax, pe.ay - 1, pe.w * 0.48, 34 / 255);
    if (layout.storage) { const S = layout.storage; contact(S.x, S.y - 1, S.w * 0.46, 40 / 255); }
    if (layout.incubator && incubator.owned) { const I = layout.incubator; contact(I.x, I.y - 1, I.w * 0.48, 44 / 255); }
    if (layout.mailbox) { const M = layout.mailbox; contact(M.x, M.y - 1, M.w * 0.38, 42 / 255); }
    const tprop = props.find((p) => p.id === "trough");
    if (tprop && !tprop.hidden) contact(tprop.x + tprop.w / 2, tprop.baseY - 1, tprop.w * 0.48, 40 / 255);
    const cr = crateRect();
    contact(cr.x0 + (cr.x1 - cr.x0) / 2, cr.y1 - 4, 22, 38 / 255);
    for (const L of layout.lanterns) ell(L.x, L.y - 0.5, 6.5 * FS, 2.1 * FS, "#12200d", 46 / 255);
    g.putImageData(img, 0, 0);
    groundDirty = false;
  }

  function drawGroundLayer() {
    if (groundDirty) buildGround();
    if (!groundCanvas) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(groundCanvas, 0, 0, CW, CH);
  }

  /* ---------- Gebäude verschieben ---------- */
  const BUILD_NAMES = { house: "Wohnhaus", shed: "Scheune", pen: "Stallgehege" };
  function rectsOverlap(a, b) {
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  }
  function solidRect(id, ax, ay, w, topH) {
    const x = ax - w / 2, yTop = ay - topH;
    if (id === "house") return { x0: x + 18 * FS, y0: yTop + 48 * FS, x1: x + w - 18 * FS, y1: ay };
    if (id === "shed") return { x0: x + 4 * FS, y0: yTop + 8 * FS, x1: x + w - 4 * FS, y1: ay };
    return { x0: x + 2 * FS, y0: yTop + 6 * FS, x1: x + w - 2 * FS, y1: ay };
  }
  function entranceZone(id, ax, ay) {
    if (id === "house") return { x0: ax - 24 * FS, y0: ay - 2 * FS, x1: ax + 24 * FS, y1: ay + 30 * FS };
    if (id === "shed") return { x0: ax - 26 * FS, y0: ay + 2 * FS, x1: ax + 26 * FS, y1: ay + 30 * FS };
    return { x0: ax - 16 * FS, y0: ay + 1 * FS, x1: ax + 16 * FS, y1: ay + 26 * FS };
  }
  function fixedZones() {
    return [
      { x0: 262, y0: 326, x1: 378, y1: 360, id: "gate" }, // unteres Hoftor (Runde 32: am unteren Bildrand)
      { x0: 0, y0: 196, x1: 80, y1: 256, id: "town-gate" }, // linkes Stadttor
      { x0: 562, y0: 192, x1: 640, y1: 258, id: "wild-gate" }, // Runde 41: rechtes Tor zum Wildpfad
      // Runde 32: Stadtschild entfernt, Briefkasten ist frei verschiebbar (kein festes Hindernis mehr)
      { x0: 18, y0: 292, x1: 72, y1: 340, id: "crate" }, // Deko-Kiste (Runde 32: neben den neuen linken Zaun gerückt)
    ];
  }
  // Runde 20: Der Platz direkt am unteren Hoftor bleibt für Gebäude frei, damit der Hauptweg immer anfängt
  const GATE_MOUTH = { x0: 284, y0: 292, x1: 350, y1: 360 };
  function placementValid(id, ax, ay) {
    const b = layout[id];
    if (!b) return false;
    const topH = BUILD_TOP[id];
    const x = ax - b.w / 2, yTop = ay - topH;
    // Runde 32: Der Hof reicht jetzt bis an den neuen Zaun (links x 17, rechts x 622, vorn y 344).
    if (x < 28 || x + b.w > 612 || yTop < 40 || ay > 344 || ay < 108) return false;
    const solid = solidRect(id, ax, ay, b.w, topH);
    for (const z of fixedZones()) if (rectsOverlap(solid, z)) return false;
    if (layout.mailbox && rectsOverlap(solid, mailboxFoot(layout.mailbox.x, layout.mailbox.y, 3))) return false;
    if (rectsOverlap(solid, GATE_MOUTH)) return false;
    const ezPad = (z, m) => ({ x0: z.x0 - m, y0: z.y0 - m, x1: z.x1 + m, y1: z.y1 + m });
    const mine = entranceZone(id, ax, ay);
    const minePad = ezPad(mine, 4);
    if (rectsOverlap(minePad, GATE_MOUTH)) return false;
    for (const other of ["house", "shed", "pen"]) {
      if (other === id) continue;
      const o = layout[other];
      const oSolid = solidRect(other, o.ax, o.ay, o.w, BUILD_TOP[other]);
      if (rectsOverlap(solid, oSolid)) return false;
      if (rectsOverlap(solid, ezPad(entranceZone(other, o.ax, o.ay), 4))) return false;
      if (rectsOverlap(minePad, oSolid)) return false;
    }
    // Runde 20: Laternen stehen mit im Weg
    for (const L of layout.lanterns) {
      if (L.x > solid.x0 - 8 && L.x < solid.x1 + 8 && L.y > solid.y0 - 8 && L.y < solid.y1 + 8) return false;
      if (L.x > mine.x0 - 5 && L.x < mine.x1 + 5 && L.y > mine.y0 - 5 && L.y < mine.y1 + 5) return false;
    }
    // Runde 27: Gebaeude nicht auf aufgestellte Deko schieben
    if (decoBlocksRect(solid, 2)) return false;
    return true;
  }
  function commitBuilding(id, ax, ay) {
    const b = layout[id];
    const dx = ax - b.ax, dy = ay - b.ay;
    b.ax = ax; b.ay = ay;
    syncBuildingProps();
    groundDirty = true;
    buildGround();
    if (id === "pen") {
      for (const a of animals) if (inPen(a.id)) {
        const s = penSpot(a);
        a.x = Math.max(s.lo, Math.min(s.hi, a.x + dx));
        a.y = Math.max(s.y0, Math.min(s.y1, a.y + dy));
        a.penTX = a.x; a.penTY = a.y;
      }
    }
    for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id)) clampRoam(a);
    // Gras unter dem neuen Gebäude verschwindet und wächst woanders neu
    for (let i = grass.length - 1; i >= 0; i--) {
      if (isBlocked(grass[i].x, grass[i].y, 4)) removeGrass(grass[i]);
    }
    grassTimer = Math.min(grassTimer, 2.5);
  }
  function buildingHitTest(pt) {
    if (penInfo && pt.x >= penInfo.x - 2 && pt.x <= penInfo.x + penInfo.w + 2 && pt.y >= penInfo.y && pt.y <= penInfo.baseY + 2) return "pen";
    const hp = props.find((p) => p.id === "house");
    if (hp && pt.x >= hp.x + 4 && pt.x <= hp.x + hp.w - 4 && pt.y >= hp.y + 18 && pt.y <= hp.baseY) return "house";
    if (shedHitTest(pt)) return "shed";
    return null;
  }
  function dragBuildingTo(pt) {
    const g = dragGesture;
    if (!g || g.kind !== "building") return;
    const b = layout[g.id];
    const topH = BUILD_TOP[g.id];
    const ax = Math.max(28 + b.w / 2, Math.min(612 - b.w / 2, pt.x + g.offX));
    const ay = Math.max(40 + topH, Math.min(344, pt.y + g.offY));
    g.cur = { ax: Math.round(ax), ay: Math.round(ay) };
    g.valid = placementValid(g.id, g.cur.ax, g.cur.ay);
    canvas.style.cursor = g.valid ? "grabbing" : "not-allowed";
  }
  function drawBuildingGhost() {
    const g = dragGesture;
    if (!g || g.kind !== "building" || !g.moved) return;
    const id = g.id;
    const b = layout[id];
    const topH = BUILD_TOP[id];
    const x = g.cur.ax - b.w / 2, y = g.cur.ay - topH;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.72;
    if (id === "pen") {
      if (penBackImg) ctx.drawImage(penBackImg, Math.round(x * SCALE), Math.round(y * SCALE), b.w * SCALE, b.h * SCALE);
      if (penFrontImg) ctx.drawImage(penFrontImg, Math.round(x * SCALE), Math.round(y * SCALE), b.w * SCALE, b.h * SCALE);
    } else {
      const img = id === "house" ? propImgs.house : shedImg || propImgs.shed;
      if (img) ctx.drawImage(img, Math.round(x * SCALE), Math.round(y * SCALE), b.w * SCALE, topH * SCALE);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = g.valid ? "#9be86e" : "#f07a6a";
    ctx.lineWidth = 2 * SCALE;
    ctx.setLineDash([5 * SCALE, 3 * SCALE]);
    ctx.strokeRect(Math.round(x * SCALE) + SCALE, Math.round(y * SCALE) + SCALE, b.w * SCALE - 2 * SCALE, topH * SCALE - 2 * SCALE);
    ctx.restore();
  }
  function endBuildingDrag(g, ev, allowAction) {
    if (g.kind !== "building") return;
    canvas.style.cursor = "default";
    if (g.moved) {
      if (g.valid) {
        commitBuilding(g.id, g.cur.ax, g.cur.ay);
      }
      redrawNow();
      return;
    }
    if (allowAction) {
      if (g.id === "shed") openModal(0);
      else if (g.id === "pen") openPen();
      else if (g.id === "house") openHouseMenu();
    }
  }

  /* ---------- Runde 20: Laternen verschieben ---------- */
  function lampById(id) {
    return layout.lanterns.find((L) => L.id === id) || null;
  }
  function lampValid(id, x, y) {
    if (!layout.house || !layout.shed) return false;
    if (x < 34 || x > 606 || y < 104 || y > 338) return false;
    if (layout.mailbox && rectsOverlap({ x0: x - 5 * FS, y0: y - 8 * FS, x1: x + 5 * FS, y1: y + 3 * FS }, mailboxFoot(layout.mailbox.x, layout.mailbox.y))) return false;
    if (pointNearPaths(x, y, 2)) return false;
    for (const z of fixedZones()) if (x > z.x0 - 6 && x < z.x1 + 6 && y > z.y0 - 6 && y < z.y1 + 6) return false;
    for (const key of ["house", "shed", "pen"]) {
      const o = layout[key];
      if (!o) continue;
      const s = solidRect(key, o.ax, o.ay, o.w, BUILD_TOP[key]);
      if (x > s.x0 - 8 && x < s.x1 + 8 && y > s.y0 - 8 && y < s.y1 + 8) return false;
      const ez = entranceZone(key, o.ax, o.ay);
      if (x > ez.x0 - 5 && x < ez.x1 + 5 && y > ez.y0 - 5 && y < ez.y1 + 5) return false;
    }
    for (const L of layout.lanterns) if (L.id !== id && Math.hypot(L.x - x, L.y - y) < 28 * FS) return false;
    // Runde 27: Laterne nicht auf Deko stellen
    if (decoBlocksRect({ x0: x - 5 * FS, y0: y - 8 * FS, x1: x + 5 * FS, y1: y + 3 * FS }, 0)) return false;
    return true;
  }
  function commitLamp(id, x, y) {
    const L = lampById(id);
    if (!L) return false;
    L.x = Math.round(x);
    L.y = Math.round(y);
    syncLanternProps();
    for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id)) clampRoam(a);
    for (let i = grass.length - 1; i >= 0; i--) {
      const g = grass[i];
      if (Math.hypot(g.x - L.x, g.y - L.y) < 14) removeGrass(g);
    }
    grassTimer = Math.min(grassTimer, 2.5);
    return true;
  }
  function lampHitTest(pt) {
    for (const L of layout.lanterns) {
      if (Math.abs(pt.x - L.x) <= 8 * FS && pt.y >= L.y - 46 * FS && pt.y <= L.y + 3) return L;
    }
    return null;
  }
  function dragLampTo(pt) {
    const g = dragGesture;
    if (!g || g.kind !== "lamp") return;
    const x = Math.max(34, Math.min(606, pt.x + g.offX));
    const y = Math.max(104, Math.min(338, pt.y + g.offY));
    g.cur = { x: Math.round(x), y: Math.round(y) };
    g.valid = lampValid(g.id, g.cur.x, g.cur.y);
    canvas.style.cursor = g.valid ? "grabbing" : "not-allowed";
  }
  function drawLampGhost() {
    const g = dragGesture;
    if (!g || g.kind !== "lamp" || !g.moved) return;
    const img = propImgs[g.id];
    const x = g.cur.x - LANTERN_W / 2, y = g.cur.y - LANTERN_H;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.78;
    if (img) ctx.drawImage(img, Math.round(x * SCALE), Math.round(y * SCALE), LANTERN_W * SCALE, LANTERN_H * SCALE);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = g.valid ? "#9be86e" : "#f07a6a";
    ctx.lineWidth = 2 * SCALE;
    ctx.setLineDash([4 * SCALE, 3 * SCALE]);
    ctx.strokeRect(Math.round((g.cur.x - LANTERN_W / 2) * SCALE) + SCALE, Math.round((g.cur.y - LANTERN_H) * SCALE) + SCALE, LANTERN_W * SCALE - 2 * SCALE, LANTERN_H * SCALE - 2 * SCALE);
    ctx.restore();
  }
  function endLampDrag(g) {
    canvas.style.cursor = "default";
    if (g.moved && g.valid) commitLamp(g.id, g.cur.x, g.cur.y);
    redrawNow();
  }

  /* ---------- Gras: wächst zufällig, wird von den Tieren abgefressen ---------- */
  const GRASS_MAX = 22; // Runde 25: mehr Gras, gleichmäßig über die ganze Wiese verteilt
  function grassByUid(uid) {
    for (const g of grass) if (g.uid === uid) return g;
    return null;
  }
  function pointNearPaths(x, y, margin) {
    for (const p of groundPaths) {
      const wc = p.widths[2];
      const step = Math.max(1, Math.floor(p.pts.length / 30));
      for (let i = 0; i < p.pts.length; i += step) {
        if (Math.hypot(p.pts[i].x - x, p.pts[i].y - y) < wc + margin) return true;
      }
    }
    return false;
  }
  function grassSpotFree(x, y, id) {
    if (x < 32 || x > 608 || y < 108 || y > 334) return false;
    if (layout.mailbox && Math.abs(x - layout.mailbox.x) < 20 && Math.abs(y - layout.mailbox.y) < 12) return false;
    if (isBlocked(x, y, 9)) return false;
    if (pointNearPaths(x, y, 8)) return false;
    for (const z of fixedZones()) if (x > z.x0 - 4 && x < z.x1 + 4 && y > z.y0 - 4 && y < z.y1 + 4) return false;
    for (const key of ["house", "shed", "pen"]) {
      const o = layout[key];
      if (!o) continue;
      const ez = entranceZone(key, o.ax, o.ay);
      if (x > ez.x0 - 3 && x < ez.x1 + 3 && y > ez.y0 - 3 && y < ez.y1 + 3) return false;
    }
    for (const pd of puddleState.list) if (Math.hypot(pd.x - x, pd.y - y) < 22) return false;
    for (const d of placedDecos) { const def = decoDef(d.id); if (def && Math.abs(d.x - x) < def.w / 2 + 8 && Math.abs(d.y - y) < 10) return false; }
    for (const g of grass) if (g !== id && Math.hypot(g.x - x, g.y - y) < 18) return false;
    return true;
  }
  function randomGrassSpot() {
    const X0 = 36, X1 = 604, Y0 = 112, Y1 = 334, COLS = 6, ROWS = 3;
    const CW = (X1 - X0) / COLS, CH = (Y1 - Y0) / ROWS;
    for (let i = 0; i < 140; i++) {
      let x, y;
      if (Math.random() < 0.08) {
        // nur noch selten Ecken bevorzugen, damit das Gras überall gleichmäßig steht
        const left = Math.random() < 0.5;
        const top = Math.random() < 0.5;
        x = left ? X0 + 2 + Math.random() * 110 : X1 - 122 + Math.random() * 110;
        y = top ? 112 + Math.random() * 74 : 262 + Math.random() * 70;
      } else {
        // Runde 25: Wiese in 6 × 3 Sektoren teilen; leere Sektoren bekommen mehr Gewicht
        const counts = new Array(COLS * ROWS).fill(0);
        for (const g of grass) {
          const c = Math.max(0, Math.min(COLS - 1, Math.floor((g.x - X0) / CW)));
          const r = Math.max(0, Math.min(ROWS - 1, Math.floor((g.y - Y0) / CH)));
          counts[r * COLS + c]++;
        }
        let total = 0;
        const weights = counts.map((n) => { const w = 1 / (1 + n); total += w; return w; });
        let pick = Math.random() * total, cell = 0;
        for (let k = 0; k < weights.length; k++) {
          pick -= weights[k];
          if (pick <= 0) { cell = k; break; }
        }
        const col = cell % COLS, row = (cell / COLS) | 0;
        x = X0 + (col + 0.15 + Math.random() * 0.7) * CW;
        y = Y0 + (row + 0.15 + Math.random() * 0.7) * CH;
      }
      if (grassSpotFree(x, y, null)) return { x: Math.round(x), y: Math.round(y) };
    }
    return null;
  }
  function spawnGrass(opts) {
    const spot = (opts && opts.x != null) ? { x: opts.x, y: opts.y } : randomGrassSpot();
    if (!spot) return null;
    const g = { uid: grassUid++, x: spot.x, y: spot.y, v: (Math.random() * 3) | 0, stage: opts && opts.stage != null ? opts.stage : 1, grow: 4 + Math.random() * 6, by: null };
    grass.push(g);
    return g;
  }
  let grassUid = 1;
  let grassWander = 20;
  function initGrass() {
    grass.length = 0;
    grassUid = 1;
    for (let tries = 0; tries < 80 && grass.length < 20; tries++) {
      const g = spawnGrass({ stage: grass.length < 12 ? 3 : 2 });
      if (g) g.grow = 5 + Math.random() * 8;
    }
    grassTimer = 4;
    grassWander = 18 + Math.random() * 10;
  }
  function removeGrass(g) {
    const i = grass.indexOf(g);
    if (i >= 0) grass.splice(i, 1);
    if (g.by) { const a = animalById(g.by); if (a && a.grassUid === g.uid) a.grassUid = -1; }
  }
  function spawnGrassBits(g) {
    for (let i = 0; i < 4; i++) {
      splashes.push({
        x: g.x + (Math.random() - 0.5) * 8,
        y: g.y - 3 - Math.random() * 3,
        vx: (Math.random() - 0.5) * 22,
        vy: -(12 + Math.random() * 12),
        t: 0,
        life: 0.38 + Math.random() * 0.22,
        col: ["#6f9c55", "#8fbe6e", "#4f7a40"][(Math.random() * 3) | 0],
      });
    }
  }
  function updateGrass(dt) {
    if (!grassInfo) return;
    for (let i = grass.length - 1; i >= 0; i--) {
      const g = grass[i];
      if (g.stage < 3) {
        g.grow -= dt;
        if (g.grow <= 0) {
          if (!g.by) { g.stage++; g.grow = 5 + Math.random() * 5; }
          else g.grow = 1.5;
        }
      }
    }
    grassTimer -= dt;
    if (grassTimer <= 0) {
      if (grass.length < GRASS_MAX) spawnGrass({ stage: grass.length < 14 ? 2 : 1 });
      grassTimer = grass.length < 14 ? 1.2 + Math.random() * 1.2 : 2.2 + Math.random() * 2;
    }
    // ab und zu verschwindet ein freies Büschel und wächst woanders neu
    grassWander -= dt;
    if (grassWander <= 0) {
      grassWander = 20 + Math.random() * 16;
      const free = grass.filter((g) => !g.by && g.stage >= 2);
      if (free.length > 4) {
        const g = free[(Math.random() * free.length) | 0];
        const spot = randomGrassSpot();
        if (spot) { g.x = spot.x; g.y = spot.y; g.v = (Math.random() * 3) | 0; g.stage = 1; g.grow = 5 + Math.random() * 5; }
      }
    }
  }
  function drawGrassClump(g) {
    if (!grassImg || !grassInfo) return;
    const fw = grassInfo.fw, fh = grassInfo.fh;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(grassImg, g.stage * fw, g.v * fh, fw, fh, Math.round((g.x - fw / 2) * SCALE), Math.round((g.y - 10) * SCALE), fw * SCALE, fh * SCALE);
  }
  // welches Tier steht mit dem Maul wie weit vor der Standachse?
  function grazeReach(a) {
    const m = a.meta;
    return Math.max(8, Math.round((m.frameW - m.axisX) * 0.8));
  }
  function startGraze(a) {
    const cands = grass.filter((g) => g.stage >= 2 && (!g.by || g.by === a.id));
    if (!cands.length) return false;
    const reach = grazeReach(a);
    const others = animals.filter((o) => o !== a && !stationOfAnimal(o.id) && !inPen(o.id));
    const scored = [];
    for (const g of cands) {
      for (const dir of [1, -1]) {
        const sx = g.x - dir * reach, sy = g.y;
        if (sx < 34 || sx > 606 || sy < 104 || sy > 336) continue;
        if (isBlocked(sx, sy, 12)) continue;
        // Runde 26: nicht alle Tiere auf dasselbe Grasbüschel drängen
        let closest = Infinity;
        for (const o of others) {
          const gap = Math.hypot(o.x - sx, o.y - sy) - (a.r + o.r);
          if (gap < closest) closest = gap;
        }
        if (closest < 10) continue;
        const crowd = closest < 42 ? (42 - closest) * 1.1 : 0;
        scored.push({ g, dir, sx, sy, d: Math.hypot(sx - a.x, sy - a.y) + Math.random() * 26 + crowd });
      }
    }
    if (!scored.length) return false;
    scored.sort((u, v) => u.d - v.d);
    for (let k = 0; k < Math.min(scored.length, 18); k++) {
      const pick = scored[k];
      const g = pick.g;
      if (g.by && g.by !== a.id) continue;
      const path = findPath(a.x, a.y, pick.sx, pick.sy);
      if (!path) continue;
      if (a.grassUid != null && a.grassUid >= 0) { const old = grassByUid(a.grassUid); if (old && old.by === a.id) old.by = null; }
      g.by = a.id;
      a.grassUid = g.uid;
      a.tx = pick.sx;
      a.ty = pick.sy;
      a.goal = "graze";
      a.mode = "walk";
      a.act = null;
      a.dir = pick.dir;
      a.t = 0;
      setAnimalPath(a, path);
      return true;
    }
    return false;
  }
  function releaseGrass(a) {
    if (a.grassUid != null && a.grassUid >= 0) {
      const g = grassByUid(a.grassUid);
      if (g && g.by === a.id) g.by = null;
    }
    a.grassUid = -1;
    a.biteT = 0;
  }
  function feedAnimals() {
    if (!ready || sceneMode !== "farm" || feedCooldown > 0) return { ok: false, added: 0, called: 0 };
    if (modalOpen || petOpen || houseOpen || workOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen || cityOpen || debugOpen) return { ok: false, added: 0, called: 0 };
    feedCooldown = 0.8;
    feedCount++;
    let added = 0;
    for (let i = 0; i < 10 && added < 4; i++) {
      const g = spawnGrass({ stage: 3 });
      if (g) { g.grow = 8 + Math.random() * 6; added++; }
    }
    const free = animals.filter((a) => !stationOfAnimal(a.id) && !inPen(a.id) && a.mode !== "act" && a.goal !== "wallow" && a.goal !== "graze");
    free.sort(() => Math.random() - 0.5);
    let called = 0;
    for (const a of free) {
      if (called >= 4) break;
      if (startGraze(a)) called++;
    }
    if (feedBtn) {
      feedBtn.classList.add("is-fed");
      setTimeout(() => feedBtn && feedBtn.classList.remove("is-fed"), 420);
    }
    return { ok: true, added, called };
  }

  /* ---------- Deko: Kiste, Aufstellen, Ziehen, in der Scheune lagern ---------- */
  function decoDef(id) {
    return decoDefs.find((d) => d.id === id) || null;
  }
  function decoStored(id) {
    return owned.decos.filter((x) => x === id).length - placedDecos.filter((d) => d.id === id).length;
  }
  function crateRect() {
    const c = crateInfo || { x: 22, y: 296, w: 46, h: 42 };
    return { x0: c.x - 2, y0: c.y - 2, x1: c.x + c.w + 2, y1: c.y + c.h + 2 };
  }
  function crateHitTest(pt) {
    if (sceneMode !== "farm" || modalOpen || petOpen || houseOpen || debugOpen || workOpen || cityOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen) return false;
    const r = crateRect();
    return pt.x >= r.x0 && pt.x <= r.x1 && pt.y >= r.y0 && pt.y <= r.y1;
  }
  // Runde 21: Deko-Hitboxen neu. Der Standpunkt (Fuß) darf nah an jeden Zaun,
  // aber nie auf dem Zaun stehen; der Zaun selbst bleibt frei.
  function decoHitTest(pt) {
    let best = null, bestY = -Infinity;
    for (let i = placedDecos.length - 1; i >= 0; i--) {
      const d = placedDecos[i];
      const def = decoDef(d.id);
      if (!def) continue;
      if (pt.x >= d.x - def.w / 2 && pt.x <= d.x + def.w / 2 && pt.y >= d.y - def.baseY - 1 && pt.y <= d.y + (def.h - def.baseY) + 2) {
        if (d.y > bestY) { best = d; bestY = d.y; }
      }
    }
    return best;
  }
  function decoHalfW(def) {
    return Math.max(6, (def ? def.w : 30) * 0.36);
  }
  function decoFoot(x, y, hw) {
    return { x0: x - hw, y0: y - 4, x1: x + hw, y1: y + 2 };
  }
  // Zaunbaender: hinten y < 84, vorn y 322..345 (dahinter 346..352 ist wieder Wiese vor dem Zaun),
  // links x < 44, rechts x > 596. Das Tor in der vorderen Mitte bleibt frei.
  function fenceBaseOk(x, y) {
    // Runde 32: Der Zaun liegt jetzt ganz außen (links x < 18, rechts x > 622, hinten y < 84, vorn ab y 337).
    if (x < 24 || x > 616 || y < 84 || y > 336) return false;
    return true;
  }
  // Runde 27: Tiere nach neuer oder verschobener Deko sofort ausrichten und Wege neu planen
  function settleDecoObstacles() {
    for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id)) clampRoam(a);
    for (const a of animals) {
      if (stationOfAnimal(a.id) || inPen(a.id) || a.mode !== "walk") continue;
      const path = findPath(a.x, a.y, a.tx, a.ty);
      if (path) setAnimalPath(a, path);
      else startIdle(a);
    }
    for (let i = grass.length - 1; i >= 0; i--) if (isBlocked(grass[i].x, grass[i].y, 4)) removeGrass(grass[i]);
    grassTimer = Math.min(grassTimer, 2.5);
  }
  // Prüft, ob ein Rechteck (Gebäude, Laterne, Brutkasten) auf aufgestellter Deko landen würde
  function decoBlocksRect(rect, margin) {
    const m = margin || 0;
    for (const d of placedDecos) {
      const def = decoDef(d.id);
      if (!def) continue;
      const hw = decoHalfW(def);
      if (rectsOverlap(rect, { x0: d.x - hw - m, y0: d.y - 6 - m, x1: d.x + hw + m, y1: d.y + 4 + m })) return true;
    }
    return false;
  }
  function decoSpotFree(x, y, id, ignore) {
    if (!fenceBaseOk(x, y)) return false;
    const def = decoDef(id);
    const hw = decoHalfW(def);
    const foot = decoFoot(x, y, hw);
    for (const z of fixedZones()) {
      if (rectsOverlap(foot, { x0: z.x0 - 1, y0: z.y0 - 1, x1: z.x1 + 1, y1: z.y1 + 1 })) return false;
    }
    if (rectsOverlap(foot, GATE_MOUTH)) return false;
    for (const key of ["house", "shed", "pen"]) {
      const o = layout[key];
      if (!o) continue;
      const sr = solidRect(key, o.ax, o.ay, o.w, BUILD_TOP[key]);
      if (rectsOverlap(foot, sr)) return false;
      const ez = entranceZone(key, o.ax, o.ay);
      if (rectsOverlap(foot, { x0: ez.x0 - 1, y0: ez.y0 - 1, x1: ez.x1 + 1, y1: ez.y1 + 1 })) return false;
    }
    const tp = props.find((q) => q.id === "trough");
    if (tp && rectsOverlap(foot, { x0: tp.x + 2, y0: tp.y + 8, x1: tp.x + tp.w - 2, y1: tp.baseY + 1 })) return false;
    for (const L of layout.lanterns) {
      if (rectsOverlap(foot, { x0: L.x - 5, y0: L.y - 9, x1: L.x + 5, y1: L.y + 3 })) return false;
    }
    if (layout.storage) {
      const S = layout.storage;
      if (rectsOverlap(foot, storageFoot(S.x, S.y))) return false;
    }
    if (layout.mailbox && rectsOverlap(foot, mailboxFoot(layout.mailbox.x, layout.mailbox.y, 2))) return false;
    if (layout.incubator && incubator.owned) {
      const I = layout.incubator;
      if (rectsOverlap(foot, { x0: I.x - 17, y0: I.y - 20, x1: I.x + 17, y1: I.y + 3 })) return false;
    }
    for (const d of placedDecos) {
      if (d === ignore) continue;
      const od = decoDef(d.id);
      if (!od) continue;
      const ohw = decoHalfW(od);
      if (rectsOverlap(foot, { x0: d.x - ohw + 2, y0: d.y - 3, x1: d.x + ohw - 2, y1: d.y + 2 })) return false;
    }
    // Runde 27: Deko nicht auf ein Tier stellen oder dorthin ziehen
    for (const a of animals) {
      if (stationOfAnimal(a.id) || inPen(a.id)) continue;
      if (Math.abs(a.x - x) < hw + a.r + 2 && Math.abs(a.y - y) < 6 + a.r * 0.55) return false;
    }
    // Baeume, Tannen und Buesche aus der Layout-Werkstatt nicht ueberdecken (Schneeflecken sind flach)
    for (const it of sceneItems) {
      const sd = sceneDecoDef(it.id);
      if (!sd || sd.flat) continue;
      const hw = clampNum(sd.w * 0.16, 5 * FS, 11 * FS);
      if (rectsOverlap(foot, { x0: it.x - hw, y0: it.y - 7 * FS, x1: it.x + hw, y1: it.y + 3 * FS })) return false;
    }
    return true;
  }
  function placeDeco(id) {
    if (!ready || decoStored(id) <= 0) return null;
    const def = decoDef(id);
    if (!def) return null;
    const tries = [[140, 314], [186, 306], [96, 292], [236, 308], [402, 304], [480, 212], [120, 282], [258, 298], [430, 232], [566, 232], [170, 226], [250, 210]];
    for (const [x, y] of tries) if (decoSpotFree(x, y, id, null)) return addPlacedDeco(id, x, y);
    for (let i = 0; i < 180; i++) {
      const x = 48 + Math.random() * 544, y = 88 + Math.random() * 260;
      if (decoSpotFree(x, y, id, null)) return addPlacedDeco(id, Math.round(x), Math.round(y));
    }
    return null;
  }
  function addPlacedDeco(id, x, y) {
    const d = { uid: decoUid++, id, x, y };
    placedDecos.push(d);
    settleDecoObstacles();
    return d;
  }
  function storeDeco(d) {
    const i = placedDecos.indexOf(d);
    if (i >= 0) placedDecos.splice(i, 1);
    if (decoHover === d) decoHover = null;
  }
  function dragDecoTo(pt) {
    const g = dragGesture;
    if (!g || g.kind !== "deco") return;
    const d = g.d;
    d.x = Math.max(44, Math.min(596, pt.x + g.offX));
    d.y = Math.max(84, Math.min(352, pt.y + g.offY));
    g.overShed = shedHitTest(pt);
    shedHovered = g.overShed;
    g.valid = g.overShed || decoSpotFree(d.x, d.y, d.id, d);
    canvas.style.cursor = g.overShed ? "grabbing" : g.valid ? "grabbing" : "not-allowed";
  }
  function endDecoDrag(g, ev, allowAction) {
    const d = g.d;
    if (g.moved) {
      if (allowAction && g.overShed) {
        storeDeco(d);
      } else if (!g.valid) {
        d.x = g.ox; d.y = g.oy;
        settleDecoObstacles();
      } else {
        d.x = Math.round(d.x); d.y = Math.round(d.y);
        settleDecoObstacles();
      }
    }
    shedHovered = false; houseHovered = false;
    canvas.style.cursor = "default";
    if (ev && typeof ev.clientX === "number" && !modalOpen && !petOpen && !debugOpen && !workOpen && !penOpen && !decoOpen && !mailOpen && sceneMode === "farm") updateHover(scenePoint(ev));
    redrawNow();
  }
  function openDeco() {
    if (houseOpen) closeHouseMenu(true);
    if (!ready || !decoModal) return false;
    if (modalOpen) closeBookSilent();
    if (petOpen) { petOpen = false; petModal.hidden = true; currentPetId = null; }
    if (debugOpen) { debugOpen = false; debugModal.hidden = true; }
    if (workOpen) closeWorkSilent();
    if (cityOpen) closeCityPlace(true);
    if (penOpen) closePenSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    hoveredId = null; hoveredHare = null; crateHovered = false; decoHover = null; shedHovered = false; houseHovered = false; penHovered = false; gateHovered = false; cityGateHovered = false;
    canvas.style.cursor = "default";
    decoOpen = true;
    decoModal.hidden = false;
    syncBodyLock();
    renderDecoModal();
    if (decoCloseBtn) decoCloseBtn.focus({ preventScroll: true });
    return true;
  }
  function closeDeco() {
    if (!decoOpen) return;
    decoOpen = false;
    decoModal.hidden = true;
    syncBodyLock();
    redrawNow();
  }
  function renderDecoModal() {
    if (!decoList) return;
    if (decoHint) decoHint.textContent = "Alles, was du im Laden in Moosstadt gekauft hast, liegt hier in der Kiste. „Aufstellen“ setzt ein Stück auf den Hof. Auf dem Hof kannst du Deko wie Tiere mit der Maus oder dem Finger ziehen. Über der Scheune losgelassen wandert sie zurück in die Kiste.";
    decoList.textContent = "";
    const none = owned.decos.length === 0;
    if (none) {
      const p = el("p", "deco-empty", "Die Kiste ist noch leer. Deko gibt es im Laden in Moosstadt (Skins & Deko).");
      decoList.append(p);
      return;
    }
    for (const def of decoDefs) {
      const ownedN = owned.decos.filter((x) => x === def.id).length;
      if (!ownedN) continue;
      const placedN = placedDecos.filter((d) => d.id === def.id).length;
      const storedN = ownedN - placedN;
      const row = el("div", "work-row deco-row");
      row.dataset.deco = def.id;
      const thumb = el("div", "work-row__thumb deco-row__thumb");
      const im = document.createElement("img");
      im.src = BASE + def.src;
      im.alt = "";
      im.width = def.w * 2;
      im.height = def.h * 2;
      thumb.append(im);
      const who = el("div", "work-row__who");
      who.append(el("span", "work-row__name", def.name), el("span", "work-row__meta", "Im Lager: " + storedN + " · Auf dem Hof: " + placedN));
      const btn = el("button", "work-row__btn deco-row__btn");
      btn.type = "button";
      if (storedN <= 0) { btn.textContent = "Alles aufgestellt"; btn.disabled = true; }
      else {
        btn.textContent = "Aufstellen";
        btn.addEventListener("click", () => {
          const d = placeDeco(def.id);
          if (d) { closeDeco(); }
          else { renderDecoModal(); }
        });
      }
      row.append(thumb, who, btn);
      decoList.append(row);
    }
  }
  function drawDeco(d) {
    const def = decoDef(d.id);
    const img = def && (decoImgs[d.id] || null);
    if (!def || !img) return;
    ctx.imageSmoothingEnabled = false;
    drawShadow(ctx, d.x + 1, d.y, Math.round(def.w * 0.7), SCALE);
    const x = Math.round((d.x - def.w / 2) * SCALE), y = Math.round((d.y - def.baseY) * SCALE);
    ctx.drawImage(img, x, y, def.w * SCALE, def.h * SCALE);
    if (decoHover === d && !modalOpen && !petOpen && !workOpen && !penOpen && !decoOpen && !storageOpen && !mailOpen && !feedOpen) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(elapsed * 6);
      ctx.strokeStyle = "#fff6d8";
      ctx.lineWidth = 2 * SCALE;
      ctx.strokeRect(x - SCALE, y - SCALE, def.w * SCALE + 2 * SCALE, def.h * SCALE + 2 * SCALE);
      ctx.restore();
    }
  }
  function drawCrate() {
    if (!crateImg) return;
    const c = crateInfo;
    const bob = crateHovered ? -1 : 0;
    ctx.imageSmoothingEnabled = false;
    if (crateHovered) {
      ctx.save();
      ctx.globalAlpha = 0.3 + 0.16 * Math.sin(elapsed * 6);
      ctx.fillStyle = "#fff3c8";
      ctx.beginPath();
      ctx.ellipse((c.x + c.w / 2) * SCALE, (c.y + c.h - 4) * SCALE, 27 * SCALE, 9 * SCALE, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.drawImage(crateImg, Math.round(c.x * SCALE), Math.round((c.y + bob) * SCALE), c.w * SCALE, c.h * SCALE);
    // Anzahl der Deko-Stücke, die noch in der Kiste liegen
    const stored = owned.decos.length - placedDecos.length;
    const bx = Math.round((c.x + c.w - 12) * SCALE), by = Math.round((c.y - 1 + bob) * SCALE);
    ctx.fillStyle = "#2e241a";
    ctx.fillRect(bx, by, 15 * SCALE, 12 * SCALE);
    ctx.fillStyle = "#f4d581";
    ctx.fillRect(bx + SCALE, by + SCALE, 13 * SCALE, 10 * SCALE);
    ctx.fillStyle = "#3a2a1c";
    ctx.font = "bold " + Math.round(8 * SCALE) + "px ui-monospace, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(stored), bx + 7.5 * SCALE, by + 6 * SCALE + SCALE * 0.3);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
  function drawDragHint() {
    const g = dragGesture;
    if (!g || !g.moved) return;
    // Runde 26: Tiere werden über dem Stallgehege eingelagert, Deko weiter über der Scheune
    let label = "", ax = 0, ay = 0, aw = 0;
    if (g.kind === "animal" && penHovered && penInfo) {
      label = "Im Stallgehege lagern";
      ax = penInfo.x; ay = penInfo.y; aw = penInfo.w;
    } else if (g.kind === "deco" && g.overShed) {
      const s = mainShed();
      label = "In der Scheune lagern";
      ax = s.x; ay = s.y; aw = s.w;
    }
    if (!label) return;
    ctx.save();
    ctx.font = "bold " + Math.round(6 * SCALE) + "px system-ui, sans-serif";
    const tw = ctx.measureText(label).width;
    const bx = Math.max(4, Math.min(SW - 8 - tw / SCALE, ax + aw / 2 - tw / (2 * SCALE)));
    const by = Math.max(6, ay - 12);
    ctx.fillStyle = "rgba(46, 36, 26, 0.88)";
    ctx.fillRect(Math.round(bx * SCALE) - 3, Math.round(by * SCALE) - 3, Math.round(tw) + 6, 11 * SCALE);
    ctx.fillStyle = "#fff3d0";
    ctx.fillText(label, Math.round(bx * SCALE), Math.round((by + 5) * SCALE));
    ctx.restore();
  }

  /* ---------- Runde 21: Lager (Kisten) – anklicken, verschieben, Rohstoffe ansehen ---------- */
  function storageFoot(x, y) {
    return { x0: x - 24 * FS, y0: y - 14 * FS, x1: x + 24 * FS, y1: y + 2 * FS };
  }
  function storageHitTest(pt) {
    if (sceneMode !== "farm" || !layout.storage || !ready) return false;
    const S = layout.storage;
    return pt.x >= S.x - S.w / 2 - 2 && pt.x <= S.x + S.w / 2 + 2 && pt.y >= S.y - S.baseY && pt.y <= S.y + 4;
  }
  function storageValid(x, y) {
    if (x < 36 || x > 604 || y < 104 || y > 334) return false;
    const f = storageFoot(x, y);
    if (layout.mailbox && rectsOverlap(f, mailboxFoot(layout.mailbox.x, layout.mailbox.y, 3))) return false;
    for (const z of fixedZones()) if (rectsOverlap(f, z)) return false;
    if (rectsOverlap(f, GATE_MOUTH)) return false;
    for (const id of ["house", "shed", "pen"]) {
      const o = layout[id];
      if (!o) continue;
      const sr = solidRect(id, o.ax, o.ay, o.w, BUILD_TOP[id]);
      if (rectsOverlap(f, { x0: sr.x0 - 4, y0: sr.y0 - 4, x1: sr.x1 + 4, y1: sr.y1 + 4 })) return false;
      const ez = entranceZone(id, o.ax, o.ay);
      if (rectsOverlap(f, { x0: ez.x0 - 2, y0: ez.y0 - 2, x1: ez.x1 + 2, y1: ez.y1 + 2 })) return false;
    }
    const tp = props.find((q) => q.id === "trough");
    if (tp && !tp.hidden && rectsOverlap(f, { x0: tp.x + 2, y0: tp.y + 8 * FS, x1: tp.x + tp.w - 2, y1: tp.baseY + 1 })) return false;
    for (const L of layout.lanterns) {
      if (Math.abs(x - L.x) < 29 * FS && y > L.y - 10 * FS && y < L.y + 3 * FS) return false;
    }
    for (const d of placedDecos) {
      const def = decoDef(d.id);
      if (!def) continue;
      const hw = Math.max(8, def.w * 0.35);
      if (Math.abs(d.x - x) < hw + 25 * FS && Math.abs(d.y - y) < 10 * FS) return false;
    }
    if (layout.incubator && incubator.owned) {
      const I = layout.incubator;
      if (Math.abs(I.x - x) < 40 * FS && Math.abs(I.y - y) < 14 * FS) return false;
    }
    if (pointNearPaths(x, y, 16)) return false;
    return true;
  }
  function commitStorage(x, y) {
    const S = layout.storage;
    if (!S) return;
    S.x = Math.round(x);
    S.y = Math.round(y);
    syncStorageProps();
    for (let i = grass.length - 1; i >= 0; i--) {
      if (Math.hypot(grass[i].x - S.x, grass[i].y - S.y) < 26) removeGrass(grass[i]);
    }
    for (const a of animals) {
      if (!inPen(a.id) && !stationOfAnimal(a.id) && Math.hypot(a.x - S.x, a.y - S.y) < 32) clampRoam(a);
    }
  }
  function dragStorageTo(pt) {
    const g = dragGesture;
    if (!g || g.kind !== "storage") return;
    const x = Math.max(36, Math.min(604, pt.x + g.offX));
    const y = Math.max(104, Math.min(334, pt.y + g.offY));
    g.cur = { x: Math.round(x), y: Math.round(y) };
    g.valid = storageValid(g.cur.x, g.cur.y);
    canvas.style.cursor = g.valid ? "grabbing" : "not-allowed";
  }
  function endStorageDrag(g, ev, allowAction) {
    canvas.style.cursor = "default";
    if (g.moved) {
      if (g.valid) commitStorage(g.cur.x, g.cur.y);
    } else if (allowAction) {
      hoverStorage = false;
      openStorage();
      return;
    }
    if (ev && typeof ev.clientX === "number" && !modalOpen && !petOpen && !debugOpen && !workOpen && !penOpen && !decoOpen && !storageOpen && !mailOpen && !feedOpen && !cityOpen && sceneMode === "farm") updateHover(scenePoint(ev));
    redrawNow();
  }
  function drawStorageGhost() {
    const g = dragGesture;
    if (!g || g.kind !== "storage" || !g.moved || !layout.storage) return;
    const img = propImgs.storage;
    const S = layout.storage;
    const x = g.cur.x - S.w / 2, y = g.cur.y - S.baseY;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.78;
    if (img) ctx.drawImage(img, Math.round(x * SCALE), Math.round(y * SCALE), S.w * SCALE, S.h * SCALE);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = g.valid ? "#9be86e" : "#f07a6a";
    ctx.lineWidth = 2 * SCALE;
    ctx.setLineDash([4 * SCALE, 3 * SCALE]);
    ctx.strokeRect(Math.round(x * SCALE) + SCALE, Math.round(y * SCALE) + SCALE, S.w * SCALE - 2 * SCALE, S.h * SCALE - 2 * SCALE);
    ctx.restore();
  }
  function openStorage() {
    if (!ready || !storageModal) return false;
    if (incubatorModalOpen) closeIncubator(true);
    if (feedOpen) closeFeed(true);
    if (mailOpen) closeMail(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) { petOpen = false; petModal.hidden = true; currentPetId = null; }
    if (debugOpen) { debugOpen = false; debugModal.hidden = true; }
    if (workOpen) closeWorkSilent();
    if (cityOpen) closeCityPlace(true);
    if (penOpen) closePenSilent();
    if (decoOpen) { decoOpen = false; decoModal.hidden = true; }
    hoveredId = null; hoveredHare = null; crateHovered = false; decoHover = null; shedHovered = false; houseHovered = false; penHovered = false; gateHovered = false; cityGateHovered = false; lampHover = null; hoverStorage = false;
    canvas.style.cursor = "default";
    storageOpen = true;
    storageModal.hidden = false;
    syncBodyLock();
    renderStorageModal();
    if (storageCloseBtn) storageCloseBtn.focus({ preventScroll: true });
    return true;
  }
  function closeStorage(silent) {
    if (!storageOpen) return;
    storageOpen = false;
    if (storageModal) storageModal.hidden = true;
    if (!silent) {
      syncBodyLock();
      redrawNow();
    }
  }
  function renderStorageModal() {
    if (!storageList) return;
    ensureRawDay();
    const cap = storageCapacity();
    const used = storageTotal();
    const free = Math.max(0, cap - used);
    const rawNames = { stein: "Stein", holz: "Holz", erz: "Erz" };
    const rawText = RAW_KEYS.map((k) => {
      const st = workStations.find((s) => s.res === k);
      const cyc = st ? syncWorkCycle(st) : { used: 0, regenAt: 0 };
      const left = Math.max(0, WORK_CAPACITY - cyc.used);
      return rawNames[k] + " " + P.fmt(resources[k] || 0) + " (Vorrat " + left + "/" + WORK_CAPACITY + (cyc.used >= WORK_CAPACITY ? ", regeneriert" : "") + ")";
    }).join(" · ");
    if (storageHint) storageHint.textContent = "Hier landen die Tier-Produkte: Milch, Eier, Wolle, Fundstücke und alles, was die Tiere bei der Arbeit sammeln. Das Lager ist " + P.fmt(used) + " von " + P.fmt(cap) + " Plätzen belegt, " + P.fmt(free) + " sind noch frei. Stein, Holz und Erz werden separat in den Rohstoffgebieten gelagert (bis 999.999, je Station 300 Vorrat, der sich mit der Zeit regeneriert) – aktuell: " + rawText + ".";
    if (storageMeter) {
      storageMeter.textContent = "";
      const bar = el("div", "storage-meter__bar");
      const fill = el("span", "storage-meter__fill" + (free <= 0 ? " is-full" : ""));
      fill.style.width = Math.round((used / Math.max(1, cap)) * 100) + "%";
      bar.append(fill);
      storageMeter.append(bar, el("span", "storage-meter__text", P.fmt(used) + " / " + P.fmt(cap) + " belegt · " + P.fmt(free) + " frei"));
    }
    storageList.textContent = "";
    if (!prodDefs.length) {
      storageList.append(el("p", "storage-empty", "Noch keine Tier-Produkte."));
      return;
    }
    for (const pr of prodDefs) {
      const meta = metaOf(pr.animal);
      const n = resources[pr.id] || 0;
      const row = el("div", "work-row storage-row" + (n > 0 ? " has-item" : ""));
      row.dataset.item = pr.id;
      const thumb = el("div", "work-row__thumb storage-row__thumb");
      const im = document.createElement("img");
      im.src = BASE + pr.icon;
      im.alt = "";
      im.width = 32;
      im.height = 32;
      thumb.append(im);
      const who = el("div", "work-row__who");
      who.append(el("span", "work-row__name", pr.name), el("span", "work-row__meta", "von " + (meta ? meta.name : pr.animal)));
      if (pr.desc) who.title = pr.desc;
      const count = el("b", "storage-row__count", P.fmt(n));
      row.append(thumb, who, count);
      storageList.append(row);
    }
  }

  /* ---------- Runde 24: Briefkasten am Hof und altmodisches Briefkasten-Fenster ---------- */
  const MAIL_ITEMS = [
    {
      id: "magazin", tab: "Magazin", kind: "mag",
      title: "Mooswinkel Magazin", sub: "Winter · Ausgabe 24", sign: "Deine Mooswinkel-Redaktion",
      body: [
        "Titelthema: Der Winter auf dem Hof. Schnee liegt auf den Dächern, die Wege führen in weiten Bögen am Haus vorbei, und die Pfützen halten auf der Wiese mal hier, mal dort ein Nickerchen.",
        "Im Heft: ein Rundgang durch Moosstadt mit Rathaus, Arena, Laden, Ausstatter und Eierladen. Dazu eine Doppelseite über die zwölf Hoftiere – von der Kuh bis zum Tiger und der neuen Ziege mit dem roten Halsband.",
        "Zum Schluss ein kleines Rätsel: Drei Hasen, ein Herz und eine Sanduhr warten auf der Wiese. Wer zuerst zweimal antippt, bekommt zwei Edelsteine und darf sich über den nächsten Besuch freuen.",
      ],
    },
    {
      id: "rathaus", tab: "Rathaus", kind: "letter",
      title: "Brief vom Rathaus", sub: "An alle Bewohner von Mooswinkel", sign: "Das Rathaus von Mooswinkel",
      body: [
        "Liebe Nachbarinnen und Nachbarn, der Winter ist da und mit ihm die Zeit der kurzen Wege. Der Hof ist verschneit, die Laternen am Weg leuchten warm, und über Mooswinkel ziehen die Wolken ruhig nach Osten.",
        "Wir bitten darum, die Gebäude auf dem Hof so zu verschieben, dass Tore und Eingänge frei bleiben. Die Wege wandern mit und bleiben immer verbunden – auch wenn das Haus einmal ein Stück zur Seite rückt.",
        "Wer Post hat, schaut einfach in den Briefkasten am Weg. Das rote Fähnchen zeigt: Hier ist etwas drin.",
      ],
    },
    {
      id: "nachbarin", tab: "Brief", kind: "letter",
      title: "Brief von nebenan", sub: "Vom Nachbarhof", sign: "Deine Nachbarin",
      body: [
        "Hallo! Die Ziege von drüben hat schon wieder unser Gartentor geprüft – und für gut befunden. Sie klettert auf jeden Stein und klingelt dabei mit ihrem Glöckchen, dass man sie gar nicht überhören kann.",
        "Die kleinen Hasen waren auch da. Sie kommen jetzt nach dem Neuladen sofort, und wenn man beide antippt, bringt jeder einen Edelstein. Danach lassen sie sich ruhig eine Weile nicht blicken – das Hasensymbol neben den Edelsteinen verrät, wann sie wiederkommen.",
        "Besuch uns bald mal wieder. Der Schnee liegt hoch, aber der Tee ist heiß.",
      ],
    },
  ];
  function mailboxDef() {
    return (manifest && manifest.scene && manifest.scene.mailbox) || null;
  }
  function mailboxHitTest(pt) {
    if (sceneMode !== "farm" || !ready) return false;
    const m = mailboxDef();
    if (!m) return false;
    return pt.x >= m.x - 2 && pt.x <= m.x + m.w + 2 && pt.y >= m.y - 2 && pt.y <= m.baseY + 2;
  }
  // Runde 32: Der Briefkasten lässt sich wie das Lager frei verschieben (Hof + Layout-Werkstatt)
  function mailboxFoot(x, y, pad = 0) {
    return { x0: x - 13 * FS - pad, y0: y - 8 * FS - pad, x1: x + 13 * FS + pad, y1: y + 2 * FS + pad };
  }
  function mailboxValid(x, y) {
    if (!layout.house || !layout.shed) return false;
    if (x < 30 || x > 610 || y < 104 || y > 338) return false;
    const f = mailboxFoot(x, y);
    for (const z of fixedZones()) if (rectsOverlap(f, z)) return false;
    if (rectsOverlap(f, GATE_MOUTH)) return false;
    for (const id of ["house", "shed", "pen"]) {
      const o = layout[id];
      if (!o) continue;
      const sr = solidRect(id, o.ax, o.ay, o.w, BUILD_TOP[id]);
      if (rectsOverlap(f, { x0: sr.x0 - 3, y0: sr.y0 - 3, x1: sr.x1 + 3, y1: sr.y1 + 3 })) return false;
      const ez = entranceZone(id, o.ax, o.ay);
      if (rectsOverlap(f, { x0: ez.x0 - 2, y0: ez.y0 - 2, x1: ez.x1 + 2, y1: ez.y1 + 2 })) return false;
    }
    const tp = props.find((q) => q.id === "trough");
    if (tp && !tp.hidden && rectsOverlap(f, { x0: tp.x + 2, y0: tp.y + 8 * FS, x1: tp.x + tp.w - 2, y1: tp.baseY + 1 })) return false;
    for (const L of layout.lanterns) {
      if (rectsOverlap(f, { x0: L.x - 6 * FS, y0: L.y - 9 * FS, x1: L.x + 6 * FS, y1: L.y + 3 * FS })) return false;
    }
    if (layout.storage && rectsOverlap(f, storageFoot(layout.storage.x, layout.storage.y))) return false;
    if (layout.incubator && incubator.owned) {
      const I = layout.incubator;
      if (rectsOverlap(f, { x0: I.x - 17 * FS, y0: I.y - 20 * FS, x1: I.x + 17 * FS, y1: I.y + 3 * FS })) return false;
    }
    for (const d of placedDecos) {
      const def = decoDef(d.id);
      if (!def) continue;
      const hw = decoHalfW(def);
      if (rectsOverlap(f, { x0: d.x - hw + 1, y0: d.y - 4, x1: d.x + hw - 1, y1: d.y + 2 })) return false;
    }
    for (const it of sceneItems) {
      const sd = sceneDecoDef(it.id);
      if (!sd || sd.flat) continue;
      const hw = clampNum(sd.w * 0.16, 5 * FS, 11 * FS);
      if (rectsOverlap(f, { x0: it.x - hw, y0: it.y - 7 * FS, x1: it.x + hw, y1: it.y + 3 * FS })) return false;
    }
    if (pointNearPaths(x, y, 4)) return false;
    return true;
  }
  function commitMailbox(x, y) {
    const M = layout.mailbox;
    if (!M) return;
    M.x = Math.round(x);
    M.y = Math.round(y);
    syncMailboxDef();
    for (let i = grass.length - 1; i >= 0; i--) {
      if (Math.hypot(grass[i].x - M.x, grass[i].y - M.y) < 18) removeGrass(grass[i]);
    }
    for (const a of animals) {
      if (!inPen(a.id) && !stationOfAnimal(a.id) && Math.hypot(a.x - M.x, a.y - M.y) < 26) clampRoam(a);
    }
  }
  function dragMailboxTo(pt) {
    const g = dragGesture;
    if (!g || g.kind !== "mailbox") return;
    const x = Math.max(30, Math.min(610, pt.x + g.offX));
    const y = Math.max(104, Math.min(338, pt.y + g.offY));
    g.cur = { x: Math.round(x), y: Math.round(y) };
    g.valid = mailboxValid(g.cur.x, g.cur.y);
    canvas.style.cursor = g.valid ? "grabbing" : "not-allowed";
  }
  function endMailboxDrag(g, ev, allowAction) {
    canvas.style.cursor = "default";
    if (g.moved) {
      if (g.valid) commitMailbox(g.cur.x, g.cur.y);
    } else if (allowAction) {
      mailboxHovered = false;
      openMail();
      return;
    }
    if (ev && typeof ev.clientX === "number" && !modalOpen && !petOpen && !houseOpen && !debugOpen && !workOpen && !penOpen && !decoOpen && !storageOpen && !mailOpen && !feedOpen && !cityOpen && sceneMode === "farm") updateHover(scenePoint(ev));
    redrawNow();
  }
  function drawMailboxGhost() {
    const g = dragGesture;
    if (!g || g.kind !== "mailbox" || !g.moved || !layout.mailbox || !mailboxImg) return;
    const M = layout.mailbox;
    const x = g.cur.x - M.w / 2, y = g.cur.y - M.h;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.78;
    ctx.drawImage(mailboxImg, Math.round(x * SCALE), Math.round(y * SCALE), M.w * SCALE, M.h * SCALE);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = g.valid ? "#9be86e" : "#f07a6a";
    ctx.lineWidth = 2 * SCALE;
    ctx.setLineDash([4 * SCALE, 3 * SCALE]);
    ctx.strokeRect(Math.round(x * SCALE) + SCALE, Math.round(y * SCALE) + SCALE, M.w * SCALE - 2 * SCALE, M.h * SCALE - 2 * SCALE);
    ctx.restore();
  }
  function updateMailFlagUi() {
    if (mailFlagBtn) {
      mailFlagBtn.classList.toggle("is-up", mailFlagUp);
      mailFlagBtn.classList.toggle("is-down", !mailFlagUp);
      mailFlagBtn.setAttribute("aria-pressed", mailFlagUp ? "true" : "false");
      mailFlagBtn.setAttribute("aria-label", mailFlagUp ? "Fähnchen hochgeklappt – anklicken zum Herunterklappen" : "Fähnchen heruntergeklappt – anklicken zum Hochklappen");
    }
    if (mailHint) mailHint.textContent = mailFlagUp ? "Fähnchen oben: Neue Post im Kasten." : "Fähnchen unten: Post ist gelesen.";
  }
  function renderMail() {
    if (!mailTabs || !mailSheet) return;
    mailTabs.textContent = "";
    MAIL_ITEMS.forEach((m, i) => {
      const b = el("button", "mail-tab" + (i === mailSelected ? " is-active" : "") + (mailRead.has(m.id) ? "" : " is-unread"));
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === mailSelected ? "true" : "false");
      b.dataset.mail = m.id;
      b.textContent = m.tab;
      if (!mailRead.has(m.id)) b.append(el("span", "mail-tab__dot", ""));
      b.addEventListener("click", () => {
        mailSelected = i;
        mailRead.add(m.id);
        renderMail();
      });
      mailTabs.append(b);
    });
    const m = MAIL_ITEMS[mailSelected] || MAIL_ITEMS[0];
    mailRead.add(m.id);
    mailSheet.textContent = "";
    mailSheet.className = "mailbox-ui__paper " + (m.kind === "mag" ? "is-mag" : "is-letter");
    const head = el("header", "mail-paper__head");
    head.append(
      el("p", "mail-paper__kicker", m.kind === "mag" ? "Große Zeitschrift" : "Brief"),
      el("h3", "mail-paper__title", m.title),
      el("p", "mail-paper__sub", m.sub)
    );
    mailSheet.append(head);
    if (m.kind === "mag") {
      const cover = el("div", "mail-paper__cover");
      cover.append(
        el("span", "mail-paper__cover-kicker", "MOOSWINKEL"),
        el("strong", "mail-paper__cover-title", "Magazin"),
        el("span", "mail-paper__cover-sub", "Der Winter auf dem Hof"),
        el("span", "mail-paper__cover-badge", "Ausgabe 24")
      );
      mailSheet.append(cover);
    }
    for (const p of m.body) mailSheet.append(el("p", "mail-paper__text", p));
    mailSheet.append(el("p", "mail-paper__sign", m.sign));
    updateMailFlagUi();
  }
  function openMail() {
    if (!ready || !mailModal) return false;
    if (houseOpen) closeHouseMenu(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) { petOpen = false; petModal.hidden = true; currentPetId = null; }
    if (debugOpen) { debugOpen = false; debugModal.hidden = true; }
    if (workOpen) closeWorkSilent();
    if (cityOpen) closeCityPlace(true);
    if (penOpen) closePenSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (decoOpen) { decoOpen = false; decoModal.hidden = true; }
    hoveredId = null; hoveredHare = null; crateHovered = false; decoHover = null; shedHovered = false; houseHovered = false; penHovered = false; gateHovered = false; cityGateHovered = false; lampHover = null; hoverStorage = false; incubatorHover = false; mailboxHovered = false;
    canvas.style.cursor = "default";
    mailOpen = true;
    mailFlagUp = true;
    mailSelected = 0;
    mailModal.hidden = false;
    syncBodyLock();
    renderMail();
    if (mailCloseBtn) mailCloseBtn.focus({ preventScroll: true });
    return true;
  }
  function closeMail(silent) {
    if (!mailOpen) return;
    mailOpen = false;
    if (mailModal) mailModal.hidden = true;
    if (!silent) {
      syncBodyLock();
      redrawNow();
    }
  }
  function toggleMailFlag() {
    mailFlagUp = !mailFlagUp;
    updateMailFlagUi();
    return mailFlagUp;
  }
  function hookMailUi() {
    if (!mailModal) return;
    mailModal.querySelectorAll("[data-close-mail]").forEach((n) => n.addEventListener("click", () => closeMail(false)));
    if (mailFlagBtn) mailFlagBtn.addEventListener("click", toggleMailFlag);
  }
  function drawMailbox() {
    const m = mailboxDef();
    if (!mailboxImg || !m) return;
    const quiet = modalOpen || petOpen || houseOpen || debugOpen || workOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen || cityOpen;
    ctx.imageSmoothingEnabled = false;
    if (mailboxHovered && !quiet) {
      // Runde 32: dieselbe weiße Umrandung wie bei Scheune, Haus und Lager
      drawOutlineHover("mailbox", mailboxImg, m.x, m.y, m.w, m.h);
      return;
    }
    ctx.drawImage(mailboxImg, Math.round(m.x * SCALE), Math.round(m.y * SCALE), m.w * SCALE, m.h * SCALE);
  }

  /* ---------- Runde 21: Brutkasten auf dem Hof (Runde 48: Huhn-Bonus, Schlupf-Belohnungen, eigenes Fenster) ---------- */
  function currentEggOrder() {
    if (!incubator.owned) return [];
    // Multiset: von jeder Ei-Sorte gelten so viele Vorkommen als geschlüpft, wie in incubator.hatched stehen.
    const done = {};
    for (const id of incubator.hatched) done[id] = (done[id] || 0) + 1;
    const out = [];
    for (const id of owned.eggs) {
      if (done[id] > 0) done[id] -= 1;
      else out.push(id);
    }
    return out;
  }
  function incubatingEgg() {
    const q = currentEggOrder();
    return q.length ? q[0] : null;
  }
  function incubatorHitTest(pt) {
    if (sceneMode !== "farm" || !incubator.owned || !layout.incubator) return false;
    const I = layout.incubator;
    return pt.x >= I.x - I.w / 2 - 2 && pt.x <= I.x + I.w / 2 + 2 && pt.y >= I.y - I.baseY && pt.y <= I.y + 4;
  }
  // Runde 48: Huhn auf dem Hof? (besessen, nicht an einer Rohstoffstation, nicht als Run-Tier unterwegs; Job „work“ zählt als Hof)
  function chickenOnFarm() {
    if (!ownedAnimals.has("chicken") || !metaOf("chicken")) return false;
    if (workStations.some((st) => (assignments[st.id] || []).indexOf("chicken") >= 0)) return false;
    try {
      if (run && run.active && run.animalId === "chicken") return false;
    } catch (err) { /* Run-Zustand noch nicht bereit */ }
    return true;
  }
  function chickenHatchBonus() {
    if (!chickenOnFarm()) return 0;
    const mods = P.animalSpecialty("chicken", animalLevelOf("chicken")).mods || {};
    return Math.max(0, Math.min(0.9, Number(mods.incubatorSpeed) || 0));
  }
  function incubatorEffectiveSec() {
    return P.incubatorHatchSeconds(incubator.hatchSec || 25, chickenHatchBonus());
  }
  function hatchEgg(eggId) {
    incubator.hatched.push(eggId);
    incubator.flare = 1.6;
    const it = eggDefById(eggId);
    const reward = P.eggHatchReward(eggId);
    const xpRes = grantXp(reward.xp);
    if (ownedAnimals.has("chicken") && metaOf("chicken")) grantAnimalXp("chicken", 10);
    const mods = P.animalSpecialty("chicken", animalLevelOf("chicken")).mods || {};
    const goods = Object.assign({}, reward.goods || {});
    if (ownedAnimals.has("chicken") && mods.hatchFeder) goods.feder = (goods.feder || 0) + Math.max(0, Math.floor(Number(mods.hatchFeder) || 0));
    const added = [], lost = [];
    for (const k of Object.keys(goods)) {
      const n = Math.max(0, Math.floor(Number(goods[k]) || 0));
      if (n <= 0) continue;
      const put = Math.min(n, storageFree());
      if (put > 0) {
        resources[k] = (resources[k] || 0) + put;
        added.push(put + " " + P.productName(k));
      }
      if (put < n) lost.push((n - put) + " " + P.productName(k));
    }
    updateHud();
    saveProgress();
    const name = reward.name || (it ? it.name : "Ei");
    let msg = "Ei geschlüpft: " + name + "! +" + reward.xp + " XP";
    if (added.length) msg += " · +" + added.join(" · +");
    if (lost.length) msg += " · Lager voll (" + lost.join(", ") + " passt nicht)";
    if (xpRes.levelsGained > 0) msg += " · Spielerstufe " + xpRes.levelAfter + "!";
    hatchToastNow(msg);
    if (cityOpen) renderCityPlace();
    if (incubatorModalOpen) renderIncubatorModal();
  }
  function updateIncubator(dt) {
    incubator.flare = Math.max(0, incubator.flare - dt);
    hatchToastT = Math.max(0, hatchToastT - dt);
    if (!incubator.owned) return;
    if (!incubatingEgg()) { incubatorProgressSec = 0; return; }
    incubatorProgressSec = Math.max(0, Number(incubatorProgressSec) || 0) + dt;
    let guard = 0;
    while (incubatingEgg() && guard++ < 50) {
      const eff = incubatorEffectiveSec();
      if (incubatorProgressSec < eff) break;
      const eggId = incubatingEgg();
      incubatorProgressSec -= eff;
      hatchEgg(eggId);
    }
    if (!incubatingEgg()) incubatorProgressSec = 0;
  }
  /* ---------- Runde 48: Brutkasten-Fenster ---------- */
  function openIncubator() {
    if (!ready || !incubatorModal) return false;
    if (houseOpen) closeHouseMenu(true);
    if (feedOpen) closeFeed(true);
    if (mailOpen) closeMail(true);
    if (storageOpen) closeStorage(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) { petOpen = false; petModal.hidden = true; currentPetId = null; }
    if (debugOpen) { debugOpen = false; debugModal.hidden = true; }
    if (workOpen) closeWorkSilent();
    if (cityOpen) closeCityPlace(true);
    if (penOpen) closePenSilent();
    if (decoOpen) { decoOpen = false; if (decoModal) decoModal.hidden = true; }
    if (settingsOpen) closeSettings(false);
    hoveredId = null; hoveredHare = null; crateHovered = false; decoHover = null; shedHovered = false; houseHovered = false; penHovered = false; gateHovered = false; cityGateHovered = false; wildGateHovered = false; lampHover = null; hoverStorage = false; incubatorHover = false; mailboxHovered = false; troughHover = false;
    canvas.style.cursor = "default";
    incubatorModalOpen = true;
    incubatorModal.hidden = false;
    syncBodyLock();
    incModalSig = "";
    renderIncubatorModal();
    if (incubatorCloseBtn) incubatorCloseBtn.focus({ preventScroll: true });
    return true;
  }
  function closeIncubator(silent) {
    if (!incubatorModalOpen) return;
    incubatorModalOpen = false;
    if (incubatorModal) incubatorModal.hidden = true;
    if (!silent) {
      syncBodyLock();
      redrawNow();
    }
  }
  function incubatorShopClick() {
    closeIncubator(true);
    if (sceneMode === "city") {
      cityPage = 1;
      openCityPlace("eggs");
    } else if (sceneMode === "farm") {
      hatchToastNow("Der Truck fährt nach Moosstadt – im Eierladen kaufst du Eier.");
      startDrive("city");
    }
  }
  function renderIncubatorModal() {
    if (!incubatorModal || !incubatorBody) return;
    const order = currentEggOrder();
    const eff = incubatorEffectiveSec();
    const base = incubator.hatchSec || 25;
    const bonus = chickenHatchBonus();
    const onFarm = chickenOnFarm();
    const lvl = animalLevelOf("chicken");
    const spec = P.animalSpecialty("chicken", lvl);
    incModalSig = (incubator.owned ? "1" : "0") + "|" + order.join(",") + "|" + incubator.hatched.length + "|" + bonus.toFixed(2) + "|" + (onFarm ? "1" : "0");
    if (incubatorHint) incubatorHint.textContent = incubator.owned
      ? "Der Brutkasten auf dem Hof brütet deine Eier nacheinander aus. Ist ein Ei fertig, gibt es eine Belohnung."
      : "Der Brutkasten ist noch nicht gebaut. Baue ihn im Haus-Menü oder kaufe ihn im Eierladen.";
    if (incubatorShopBtn) incubatorShopBtn.hidden = sceneMode === "city" && !cityOpen ? false : false;
    incubatorBody.textContent = "";
    if (!incubator.owned) {
      const card = el("div", "incubator-empty");
      const im = document.createElement("img");
      im.src = BASE + "incubator.png";
      im.alt = "";
      im.width = 76;
      im.height = 68;
      const txt = el("div", "incubator-empty__text");
      txt.append(el("b", null, "Brutkasten bauen oder kaufen"), el("span", null, "Im Haus-Menü unter „Holen & Bauen“ (60 Holz, 30 Stein, 12 Erz; Hausstufe 2) oder im Eierladen für " + P.fmt(incubator.price) + " Gold."));
      card.append(im, txt);
      incubatorBody.append(card);
      return;
    }
    const chickLine = el("p", "incubator-chicken" + (bonus > 0 ? " is-on" : ""));
    if (bonus > 0) chickLine.textContent = "Huhn hilft: −" + Math.round(bonus * 100) + " % Brutzeit (Huhn Level " + lvl + " · " + spec.name + " Stufe " + spec.stage + "/3). Brutzeit: " + eff + " s statt " + base + " s.";
    else if (ownedAnimals.has("chicken") && !onFarm) chickLine.textContent = "Dein Huhn ist gerade unterwegs (Rohstoffgebiet oder Run). Auf dem Hof beschleunigt es den Brutkasten.";
    else if (!ownedAnimals.has("chicken")) chickLine.textContent = "Kein Huhn auf dem Hof – ein Huhn beschleunigt den Brutkasten (Level 1: −10 %, Level 3: −25 %, Level 6: −40 %).";
    else chickLine.textContent = "Kein Huhn auf dem Hof.";
    incubatorBody.append(chickLine);
    if (order.length) {
      const it = eggDefById(order[0]);
      const pr = Math.max(0, Math.min(1, (incubatorProgressSec || 0) / Math.max(1, eff)));
      const rem = Math.max(0, Math.ceil(eff - (incubatorProgressSec || 0)));
      const card = el("div", "incubator-active");
      if (it) {
        const im = document.createElement("img");
        im.src = BASE + it.icon;
        im.alt = "";
        im.width = 40;
        im.height = 40;
        im.className = "incubator-active__icon";
        card.append(im);
      }
      const info = el("div", "incubator-active__info");
      info.append(el("span", "incubator-active__name", (it ? it.name : "Ei") + " · brütet"));
      const status = el("span", "incubator-active__status", "Noch " + rem + " s (Brutzeit " + eff + " s)");
      status.dataset.incRemaining = "1";
      const bar = el("div", "breeder-row__bar incubator-active__bar");
      const fill = el("span", "breeder-row__fill");
      fill.dataset.incProgressFill = "1";
      fill.style.width = Math.round(pr * 100) + "%";
      bar.append(fill);
      info.append(status, bar);
      card.append(info);
      incubatorBody.append(card);
      if (order.length > 1) {
        incubatorBody.append(el("h3", "city-sec", "Warteschlange (" + (order.length - 1) + ")"));
        const q = el("div", "incubator-queue");
        for (const id of order.slice(1)) {
          const e = eggDefById(id);
          if (!e) continue;
          const tag = el("span", "incubator-queue__egg");
          const im = document.createElement("img");
          im.src = BASE + e.icon;
          im.alt = "";
          im.width = 24;
          im.height = 24;
          tag.append(im, el("span", null, e.name));
          q.append(tag);
        }
        incubatorBody.append(q);
      }
    } else {
      incubatorBody.append(el("p", "breeder-empty", "Gerade brütet kein Ei. Kaufe im Eierladen ein Ei – es wandert automatisch in den Brutkasten."));
    }
    if (incubator.hatched.length) {
      incubatorBody.append(el("h3", "city-sec", "Geschlüpft (" + incubator.hatched.length + ")"));
      const done = el("p", "breeder-done");
      for (const eggId of incubator.hatched) {
        const e = eggDefById(eggId);
        if (!e) continue;
        const tag = el("span", "breeder-done__egg");
        const im = document.createElement("img");
        im.src = BASE + e.icon;
        im.alt = "";
        im.width = 24;
        im.height = 24;
        tag.append(im, el("span", null, e.name));
        done.append(tag);
      }
      incubatorBody.append(done);
    }
  }
  function hookIncubatorUi() {
    if (!incubatorModal) return;
    incubatorModal.querySelectorAll("[data-close-incubator]").forEach((n) => n.addEventListener("click", () => closeIncubator(false)));
    if (incubatorShopBtn) incubatorShopBtn.addEventListener("click", incubatorShopClick);
  }
  hookIncubatorUi();
  function updateIncubatorModalLive(dt) {
    if (!incubatorModalOpen) return;
    incubatorModalT -= dt;
    if (incubatorModalT > 0) return;
    incubatorModalT = 0.12;
    const order = currentEggOrder();
    const sig = (incubator.owned ? "1" : "0") + "|" + order.join(",") + "|" + incubator.hatched.length + "|" + chickenHatchBonus().toFixed(2) + "|" + (chickenOnFarm() ? "1" : "0");
    if (sig !== incModalSig) { renderIncubatorModal(); return; }
    if (!order.length || !incubatorBody) return;
    const eff = incubatorEffectiveSec();
    const pr = Math.max(0, Math.min(1, (incubatorProgressSec || 0) / Math.max(1, eff)));
    const fill = incubatorBody.querySelector("[data-inc-progress-fill]");
    if (fill) fill.style.width = Math.round(pr * 100) + "%";
    const rem = incubatorBody.querySelector("[data-inc-remaining]");
    if (rem) rem.textContent = "Noch " + Math.max(0, Math.ceil(eff - (incubatorProgressSec || 0))) + " s (Brutzeit " + eff + " s)";
  }
  function eggDefById(id) {
    return cityCatalogue().eggs.find((e) => e.id === id) || null;
  }
  let hatchToastText = "", hatchToastT = 0;
  function hatchToastNow(text) {
    hatchToastText = text;
    hatchToastT = 3.2;
  }
  const eggImgCache = {};
  function eggImgFor(icon) {
    if (!icon) return null;
    let im = eggImgCache[icon];
    if (!im) {
      im = new Image();
      im.src = BASE + icon;
      eggImgCache[icon] = im;
    }
    return im.complete && im.naturalWidth ? im : null;
  }
  function drawHatchToast() {
    if (hatchToastT <= 0 || !hatchToastText) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, hatchToastT / 0.5);
    ctx.font = "bold " + Math.round(6 * SCALE) + "px system-ui, sans-serif";
    const tw = ctx.measureText(hatchToastText).width;
    const bx = Math.max(4, Math.min(SW - 8 - tw / SCALE, 320 - tw / (2 * SCALE)));
    const by = 84;
    ctx.fillStyle = "rgba(46, 36, 26, 0.9)";
    ctx.fillRect(Math.round(bx * SCALE) - 4, Math.round(by * SCALE) - 4, Math.round(tw) + 8, 12 * SCALE);
    ctx.fillStyle = "#ffe9b0";
    ctx.fillText(hatchToastText, Math.round(bx * SCALE), Math.round((by + 5) * SCALE));
    ctx.restore();
  }
  function drawIncubatorEgg(p) {
    if (!incubator.owned) return;
    const I = layout.incubator;
    if (!I) return;
    // Runde 43: Ei hinter der Glaswand – Fenster kommt aus dem Manifest (Sprite-Pixel)
    const def = incubator.def || {};
    const win = def.window || { x: 9, y: 16, w: 24, h: 14 };
    const sx = p.x, sy = p.y, sw = p.w || I.w, shh = p.h || I.h;
    const rawW = def.w ? def.w / FS : I.w / FS;
    const k = sw / rawW; // Sprite-Pixel -> Weltmaß
    const wx = sx + win.x * k, wy = sy + win.y * k, ww = win.w * k, wh = win.h * k;
    const eggId = incubatingEgg();
    const it = eggId ? eggDefById(eggId) : null;
    const eimg = it ? eggImgFor(it.icon) : null;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // dunkler, warm beleuchteter Innenraum (das Fenster im Sprite ist transparent)
    ctx.fillStyle = "#33241a";
    ctx.fillRect(Math.round(wx * SCALE), Math.round(wy * SCALE), Math.round(ww * SCALE) + 1, Math.round(wh * SCALE) + 1);
    ctx.fillStyle = "#4a3424";
    ctx.fillRect(Math.round(wx * SCALE), Math.round((wy + wh - 2.4 * k) * SCALE), Math.round(ww * SCALE) + 1, Math.round(2.4 * k * SCALE) + 1);
    // Wärmelicht (flackert leicht, beim Schlüpfen heller)
    const flick = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
    ctx.globalAlpha = Math.min(0.85, 0.24 + 0.08 * flick + (incubator.flare > 0 ? 0.35 * Math.min(1, incubator.flare) : 0));
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.ellipse((wx + ww * 0.5) * SCALE, (wy + wh * 0.42) * SCALE, ww * 0.42 * SCALE, wh * 0.4 * SCALE, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (eimg) {
      const pr = Math.min(1, (incubatorProgressSec || 0) / Math.max(1, incubatorEffectiveSec()));
      const wob = pr > 0.5 ? Math.sin(elapsed * 4.2) * 1.0 * k : 0;
      const ew = Math.min(ww * 0.5, 9.5 * k), eh = Math.min(wh * 0.9, 11.5 * k);
      const ex = wx + (ww - ew) / 2 + wob, ey = wy + wh - eh - 0.5 * k - Math.abs(wob) * 0.25;
      ctx.drawImage(eimg, Math.round(ex * SCALE), Math.round(ey * SCALE), Math.round(ew * SCALE), Math.round(eh * SCALE));
      // kleiner Fortschrittsbalken über dem Kasten
      const bw = 28 * FS, bh = 4 * FS;
      const bx = I.x - bw / 2, by = sy - 6 * FS;
      ctx.fillStyle = "rgba(28, 20, 14, 0.78)";
      ctx.fillRect(Math.round(bx * SCALE) - SCALE, Math.round(by * SCALE) - SCALE, Math.round(bw * SCALE) + 2 * SCALE, Math.round(bh * SCALE) + 2 * SCALE);
      ctx.fillStyle = "#3a2a1c";
      ctx.fillRect(Math.round(bx * SCALE), Math.round(by * SCALE), Math.round(bw * SCALE), Math.round(bh * SCALE));
      ctx.fillStyle = "#ffd05a";
      ctx.fillRect(Math.round(bx * SCALE), Math.round(by * SCALE), Math.round(bw * SCALE * pr), Math.round(bh * SCALE));
    }
    // Glaswand mit Reflexen über dem Ei
    if (incubatorGlassImg) ctx.drawImage(incubatorGlassImg, Math.round(sx * SCALE), Math.round(sy * SCALE), Math.round(sw * SCALE), Math.round(shh * SCALE));
    ctx.restore();
  }

  /* ============================================================
     Runde 22: Layout-Werkstatt (Grafiken aufstellen, Objekte verschieben,
     Wege bauen, Stadt verschieben, Layout speichern und weitergeben)
     ============================================================ */
  // Runde 32: 12 Bäume (4 Formen × 3 Größen), 10 Büsche und der frei verschiebbare Briefkasten
  const LAYOUT_GROUPS = [
    {
      group: "Bäume – beliebig oft (4 Formen, je 3 Größen)",
      items: [
        { val: "scene:tree-s", name: "Schneebaum klein", hint: "kleiner runder Schneebaum", src: "scene-tree-s.png" },
        { val: "scene:tree", name: "Schneebaum", hint: "runder Schneebaum mit Schnee", src: "scene-tree.png" },
        { val: "scene:tree-l", name: "Schneebaum groß", hint: "großer runder Schneebaum", src: "scene-tree-l.png" },
        { val: "scene:pine-s", name: "Tanne klein", hint: "kleine verschneite Tanne", src: "scene-pine-s.png" },
        { val: "scene:pine", name: "Tanne", hint: "verschneite Tanne", src: "scene-pine.png" },
        { val: "scene:pine-l", name: "Tanne groß", hint: "große verschneite Tanne", src: "scene-pine-l.png" },
        { val: "scene:birch-s", name: "Birke klein", hint: "weißer Stamm, helle Krone", src: "scene-birch-s.png" },
        { val: "scene:birch", name: "Birke", hint: "weißer Stamm, luftige Krone", src: "scene-birch.png" },
        { val: "scene:birch-l", name: "Birke groß", hint: "hohe Birke mit hellem Stamm", src: "scene-birch-l.png" },
        { val: "scene:oak-s", name: "Eiche klein", hint: "dicker Stamm, breite Krone", src: "scene-oak-s.png" },
        { val: "scene:oak", name: "Eiche", hint: "knorriger Stamm, breite Krone", src: "scene-oak.png" },
        { val: "scene:oak-l", name: "Eiche groß", hint: "große Eiche mit breiter Krone", src: "scene-oak-l.png" },
      ],
    },
    {
      group: "Büsche – beliebig oft (10 Sorten)",
      items: [
        { val: "scene:bush-s", name: "Schneebusch klein", hint: "kleiner Busch", src: "scene-bush-s.png" },
        { val: "scene:bush", name: "Schneebusch", hint: "kleiner Busch mit Schnee", src: "scene-bush.png" },
        { val: "scene:bush-l", name: "Schneebusch groß", hint: "großer Busch", src: "scene-bush-l.png" },
        { val: "scene:berry-s", name: "Beerenbusch klein", hint: "mit roten Beeren", src: "scene-berry-s.png" },
        { val: "scene:berry", name: "Beerenbusch", hint: "mittlerer Busch mit Beeren", src: "scene-berry.png" },
        { val: "scene:berry-l", name: "Beerenbusch groß", hint: "großer Busch mit Beeren", src: "scene-berry-l.png" },
        { val: "scene:holly-s", name: "Ilexbusch klein", hint: "dunkel, stachelig, rote Beeren", src: "scene-holly-s.png" },
        { val: "scene:holly-l", name: "Ilexbusch groß", hint: "großer dunkler Ilexbusch", src: "scene-holly-l.png" },
        { val: "scene:heath-s", name: "Heidebusch klein", hint: "niedrige Zweige mit Schneehauben", src: "scene-heath-s.png" },
        { val: "scene:heath-l", name: "Heidebusch groß", hint: "breiter Zweigbusch mit Schnee", src: "scene-heath-l.png" },
      ],
    },
    {
      group: "Weg & Schnee – beliebig oft",
      items: [
        { val: "scene:snow", name: "Schneefleck", hint: "Schneefleck auf die Wiese legen", src: "scene-snow.png" },
        { val: "tool:path", name: "Neuer Weg", hint: "Wegpunkte in den Hof klicken", src: "" },
      ],
    },
    {
      group: "Verschieben – ziehen oder anklicken",
      items: [
        { val: "move:house", name: "Wohnhaus", hint: "Wege wandern mit", src: "house.png" },
        { val: "move:shed", name: "Scheune", hint: "Wege wandern mit", src: "shed.png" },
        { val: "move:pen", name: "Stallgehege", hint: "Gehege verschieben", src: "pen-front.png" },
        { val: "move:lantern-junction", name: "Laterne Wegkreuzung", hint: "leuchtet an der neuen Stelle", src: "lantern.png" },
        { val: "move:lantern-gate", name: "Laterne Eingang", hint: "leuchtet an der neuen Stelle", src: "lantern.png" },
        { val: "move:storage", name: "Lager (Kisten)", hint: "Kisten verschieben", src: "storage.png" },
        { val: "move:incubator", name: "Brutkasten", hint: "Brutkasten verschieben", src: "incubator.png" },
        { val: "move:mailbox", name: "Briefkasten", hint: "Briefkasten verschieben – Klick öffnet weiter die Post", src: "mailbox.png" },
      ],
    },
  ];
  const LAYOUT_PICK_DEFAULT = "Grafik oder Weg wählen …";

  function layoutOptionByVal(val) {
    for (const g of LAYOUT_GROUPS) for (const it of g.items) if (it.val === val) return it;
    return null;
  }
  function sceneDecoDef(id) {
    for (const d of sceneDecoDefs) if (d.id === id) return d;
    return null;
  }
  function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function sceneItemHitTest(pt) {
    for (let i = sceneItems.length - 1; i >= 0; i--) {
      const it = sceneItems[i];
      const def = sceneDecoDef(it.id);
      if (!def) continue;
      if (def.flat) {
        if (Math.abs(pt.x - it.x) <= def.w / 2 + 3 && Math.abs(pt.y - it.y) <= 10) return it;
      } else if (pt.x >= it.x - def.w * 0.36 && pt.x <= it.x + def.w * 0.36 && pt.y >= it.y - def.baseY - 4 && pt.y <= it.y + (def.h - def.baseY) + 4) return it;
    }
    return null;
  }
  function incubatorHitTestEditor(pt) {
    const I = layout.incubator;
    if (!I || sceneMode !== "farm") return false;
    return pt.x >= I.x - I.w / 2 - 2 && pt.x <= I.x + I.w / 2 + 2 && pt.y >= I.y - I.baseY - 2 && pt.y <= I.y + 6;
  }
  function incubatorValid(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (x < 40 || x > 600 || y < 100 || y > 338) return false;
    const foot = { x0: x - 15 * FS, y0: y - 6 * FS, x1: x + 15 * FS, y1: y + 6 * FS };
    if (layout.mailbox && rectsOverlap(foot, mailboxFoot(layout.mailbox.x, layout.mailbox.y, 2))) return false;
    if (rectsOverlap(foot, GATE_MOUTH)) return false;
    for (const key of ["house", "shed", "pen"]) {
      const o = layout[key];
      if (!o) continue;
      const sr = solidRect(key, o.ax, o.ay, o.w, BUILD_TOP[key]);
      if (rectsOverlap(foot, sr)) return false;
      const ez = entranceZone(key, o.ax, o.ay);
      if (rectsOverlap(foot, { x0: ez.x0 - 2, y0: ez.y0 - 2, x1: ez.x1 + 2, y1: ez.y1 + 2 })) return false;
    }
    const tp = props.find((q) => q.id === "trough");
    if (tp && !tp.hidden && rectsOverlap(foot, { x0: tp.x, y0: tp.y + 6 * FS, x1: tp.x + tp.w, y1: tp.baseY + 1 })) return false;
    if (layout.storage) {
      const St = layout.storage;
      if (rectsOverlap(foot, { x0: St.x - 27 * FS, y0: St.y - 16 * FS, x1: St.x + 27 * FS, y1: St.y + 3 * FS })) return false;
    }
    for (const L of layout.lanterns) {
      if (rectsOverlap(foot, { x0: L.x - 6 * FS, y0: L.y - 10 * FS, x1: L.x + 6 * FS, y1: L.y + 3 * FS })) return false;
    }
    // Runde 27: Brutkasten nicht auf Deko schieben
    if (decoBlocksRect(foot, 2)) return false;
    return true;
  }
  function commitIncubatorMove(x, y) {
    if (!layout.incubator) return false;
    layout.incubator.x = Math.round(x);
    layout.incubator.y = Math.round(y);
    syncIncubatorProps();
    for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id)) clampRoam(a);
    for (let i = grass.length - 1; i >= 0; i--) {
      const g = grass[i];
      if (Math.abs(g.x - layout.incubator.x) < 17 && Math.abs(g.y - layout.incubator.y) < 8) removeGrass(g);
    }
    return true;
  }

  function applyCityShiftDom() {
    if (cityUi) cityUi.style.setProperty("--city-shift", ((cityShiftX / SW) * 100).toFixed(2) + "%");
    if (layoutCityRange && document.activeElement !== layoutCityRange) layoutCityRange.value = String(Math.round(cityShiftX));
    if (layoutCityVal) layoutCityVal.textContent = "Verschiebung: " + Math.round(cityShiftX);
  }
  function setCityShift(v, save) {
    cityShiftX = clampNum(Math.round(v), -90, 90);
    applyCityShiftDom();
    redrawNow();
    if (save) markLayoutSaved();
  }

  function serializeLayout() {
    const farm = { buildings: {}, lanterns: {}, storage: null, incubator: null, mailbox: null, paths: [], scene: [], puddles: [] };
    for (const key of ["house", "shed", "pen"]) {
      const b = layout[key];
      if (b) farm.buildings[key] = { ax: Math.round(b.ax), ay: Math.round(b.ay) };
    }
    for (const L of layout.lanterns) farm.lanterns[L.id] = { x: Math.round(L.x), y: Math.round(L.y) };
    if (layout.storage) farm.storage = { x: Math.round(layout.storage.x), y: Math.round(layout.storage.y) };
    if (layout.incubator) farm.incubator = { x: Math.round(layout.incubator.x), y: Math.round(layout.incubator.y) };
    if (layout.mailbox) farm.mailbox = { x: Math.round(layout.mailbox.x), y: Math.round(layout.mailbox.y) };
    // Runde 43: Pfützenpositionen mitspeichern
    farm.puddles = puddleState.list.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
    farm.paths = (layout.extraPaths || []).map((p) => p.pts.map((q) => ({ x: Math.round(q.x), y: Math.round(q.y) })));
    farm.scene = sceneItems.map((it) => ({ id: it.id, x: Math.round(it.x), y: Math.round(it.y) }));
    return { app: "mooswinkel", version: 1, farm, city: { shiftX: Math.round(cityShiftX) } };
  }

  function applyLayoutData(data, opts) {
    if (!data || typeof data !== "object") return false;
    const farm = data.farm && typeof data.farm === "object" ? data.farm : {};
    const build = opts && opts.build;
    let touched = false;
    if (farm.buildings && typeof farm.buildings === "object") {
      for (const key of ["house", "shed", "pen"]) {
        const b = layout[key], s = farm.buildings[key];
        if (!b || !s) continue;
        const ax = Number(s.ax), ay = Number(s.ay);
        if (!Number.isFinite(ax) || !Number.isFinite(ay)) continue;
        const th = BUILD_TOP[key];
        b.ax = Math.round(clampNum(ax, 28 + b.w / 2, 612 - b.w / 2));
        b.ay = Math.round(clampNum(ay, 40 + th, 344));
        touched = true;
      }
      if (touched) syncBuildingProps();
    }
    if (farm.lanterns && typeof farm.lanterns === "object") {
      let any = false;
      // Runde 43: Position einer gespeicherten Zusatz-Laterne vormerken (kommt erst mit dem Bauzustand dazu)
      for (const id of Object.keys(farm.lanterns)) {
        if (layout.lanterns.some((L) => L.id === id)) continue;
        const sl = farm.lanterns[id];
        const lx = Number(sl && sl.x), ly = Number(sl && sl.y);
        if (Number.isFinite(lx) && Number.isFinite(ly)) pendingLanternPos[id] = { x: lx, y: ly };
      }
      for (const L of layout.lanterns) {
        const s = farm.lanterns[L.id];
        if (!s) continue;
        const x = Number(s.x), y = Number(s.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        L.x = Math.round(clampNum(x, 34, 606));
        L.y = Math.round(clampNum(y, 104, 338));
        any = true;
      }
      if (any) { syncLanternProps(); touched = true; }
    }
    if (farm.storage && layout.storage) {
      const x = Number(farm.storage.x), y = Number(farm.storage.y);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        layout.storage.x = Math.round(clampNum(x, 36, 604));
        layout.storage.y = Math.round(clampNum(y, 104, 334));
        syncStorageProps();
        touched = true;
      }
    }
    if (farm.mailbox && layout.mailbox) {
      const x = Number(farm.mailbox.x), y = Number(farm.mailbox.y);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        layout.mailbox.x = Math.round(clampNum(x, 30, 610));
        layout.mailbox.y = Math.round(clampNum(y, 104, 338));
        syncMailboxDef();
        touched = true;
      }
    }
    if (farm.incubator && layout.incubator) {
      const x = Number(farm.incubator.x), y = Number(farm.incubator.y);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        layout.incubator.x = Math.round(clampNum(x, 40, 600));
        layout.incubator.y = Math.round(clampNum(y, 100, 338));
        syncIncubatorProps();
        touched = true;
      }
    }
    if (Array.isArray(farm.puddles) && puddleState.list.length) {
      let any = false;
      for (let i = 0; i < farm.puddles.length && i < puddleState.list.length; i++) {
        const s = farm.puddles[i];
        if (!s) continue;
        const x = Number(s.x), y = Number(s.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        puddleState.list[i].x = Math.round(clampNum(x, 60, 588));
        puddleState.list[i].y = Math.round(clampNum(y, 186, 330));
        any = true;
      }
      if (any) touched = true;
    }
    if (Array.isArray(farm.paths)) {
      layout.extraPaths = [];
      for (const pts of farm.paths) {
        if (!Array.isArray(pts)) continue;
        const clean = [];
        for (const q of pts) {
          if (!q) continue;
          const x = Number(q.x), y = Number(q.y);
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
          clean.push({ x: Math.round(clampNum(x, 12, 628)), y: Math.round(clampNum(y, 20, 352)) });
        }
        if (clean.length >= 2) layout.extraPaths.push({ pts: clean });
      }
    }
    if (Array.isArray(farm.scene)) {
      sceneItems = [];
      sceneItemUid = 1;
      for (const s of farm.scene) {
        if (!s || !sceneDecoDef(s.id)) continue;
        const x = Number(s.x), y = Number(s.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        sceneItems.push({ uid: sceneItemUid++, id: s.id, x: Math.round(clampNum(x, 16, 624)), y: Math.round(clampNum(y, 22, 352)) });
      }
    }
    if (data.city && Number.isFinite(Number(data.city.shiftX))) {
      cityShiftX = clampNum(Math.round(Number(data.city.shiftX)), -90, 90);
      applyCityShiftDom();
    }
    if (touched || build) {
      groundDirty = true;
      buildGround();
    }
    if (opts && opts.runtime) {
      for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id)) clampRoam(a);
      for (let i = grass.length - 1; i >= 0; i--) if (grass[i].x < 0) removeGrass(grass[i]);
      if (penOpen) renderPenModal();
      refreshDebugRemove();
    }
    redrawNow();
    return true;
  }

  function markLayoutSaved() {
    try {
      localStorage.setItem(LAYOUT_STORE_KEY, JSON.stringify(serializeLayout()));
      layoutEdit.savedAt = Date.now();
      if (layoutSavedEl) layoutSavedEl.textContent = "Gespeichert ✓";
    } catch (err) {
      if (layoutSavedEl) layoutSavedEl.textContent = "Speichern nicht möglich";
    }
    updateLayoutJson();
  }
  function loadSavedLayout() {
    try {
      const raw = localStorage.getItem(LAYOUT_STORE_KEY);
      if (!raw) return false;
      return applyLayoutData(JSON.parse(raw), { build: true });
    } catch (err) {
      return false;
    }
  }
  function updateLayoutJson() {
    if (layoutJsonEl) layoutJsonEl.value = JSON.stringify(serializeLayout(), null, 2);
  }

  function layoutCloseList() {
    if (layoutPickList) layoutPickList.hidden = true;
    if (layoutPickBtn) layoutPickBtn.setAttribute("aria-expanded", "false");
  }
  function layoutCancelArmed() {
    layoutEdit.armed = null;
    layoutEdit.pulled = null;
    layoutEdit.pathDraft = null;
    updateLayoutUi();
    redrawNow();
  }
  function buildLayoutPickList() {
    if (!layoutPickList) return;
    layoutPickList.textContent = "";
    for (const g of LAYOUT_GROUPS) {
      layoutPickList.append(el("div", "layout-optgroup", g.group));
      for (const it of g.items) {
        const b = el("button", "layout-opt");
        b.type = "button";
        b.dataset.val = it.val;
        b.setAttribute("role", "option");
        if (it.src) {
          const im = document.createElement("img");
          im.src = BASE + it.src;
          im.alt = "";
          im.width = 26;
          im.height = 26;
          b.append(im);
        } else {
          b.append(el("span", "layout-opt__plus", "＋"));
        }
        const txt = el("span", "layout-opt__txt");
        txt.append(el("b", null, it.name), el("i", null, it.hint));
        b.append(txt);
        b.addEventListener("pointerdown", (ev) => beginLayoutPull(ev, it.val));
        layoutPickList.append(b);
      }
    }
  }
  function updateLayoutUi() {
    if (!layoutPanel) return;
    layoutPanel.hidden = !layoutEdit.open;
    if (layoutOpenBtn) layoutOpenBtn.classList.toggle("is-on", layoutEdit.open);
    document.body.classList.toggle("layout-edit", layoutEdit.open);
    if (!layoutEdit.open) return;
    const cityTab = layoutEdit.tab === "city";
    if (layoutTabFarm) layoutTabFarm.classList.toggle("is-active", !cityTab);
    if (layoutTabCity) layoutTabCity.classList.toggle("is-active", cityTab);
    if (layoutFarmPane) layoutFarmPane.hidden = cityTab;
    if (layoutCityPane) layoutCityPane.hidden = !cityTab;
    if (layoutCityRange && document.activeElement !== layoutCityRange) layoutCityRange.value = String(Math.round(cityShiftX));
    if (layoutCityVal) layoutCityVal.textContent = "Verschiebung: " + Math.round(cityShiftX);
    if (layoutCityHint) layoutCityHint.textContent = sceneMode === "city" ? "Ziehe die Stadt mit der Maus im Bild oder mit dem Regler nach links und rechts." : "Mit „Stadt öffnen“ fährst du in die Stadt; die Verschiebung geht auch hier mit dem Regler.";
    if (layoutCityGo) layoutCityGo.textContent = sceneMode === "city" ? "Zum Hof" : "Stadt öffnen";
    const drafting = !!layoutEdit.pathDraft;
    if (layoutPathTools) layoutPathTools.hidden = !drafting;
    if (layoutPathDone) layoutPathDone.disabled = !(drafting && layoutEdit.pathDraft.length >= 2);
    const nPaths = (layout.extraPaths || []).length;
    if (layoutCustomTools) layoutCustomTools.hidden = nPaths === 0;
    if (layoutCustomCount) layoutCustomCount.textContent = nPaths === 1 ? "1 eigener Weg" : nPaths + " eigene Wege";
    const armed = layoutEdit.armed;
    const opt = armed && armed.kind === "place" ? layoutOptionByVal("scene:" + armed.id) : armed && armed.kind === "move" ? layoutOptionByVal("move:" + armed.id) : armed && armed.kind === "path" ? layoutOptionByVal("tool:path") : null;
    if (layoutPickLabel) layoutPickLabel.textContent = opt ? opt.name : LAYOUT_PICK_DEFAULT;
    if (layoutPickThumb) {
      if (opt && opt.src) { layoutPickThumb.hidden = false; layoutPickThumb.src = BASE + opt.src; }
      else layoutPickThumb.hidden = true;
    }
    if (layoutPickBtn) layoutPickBtn.setAttribute("aria-expanded", layoutPickList && !layoutPickList.hidden ? "true" : "false");
    if (layoutHintEl) {
      if (layoutEdit.pulled) layoutHintEl.textContent = "Ziehe die Grafik auf den Hof und lass sie dort los.";
      else if (armed && armed.kind === "place" && opt) layoutHintEl.textContent = opt.name + " ist in der Hand: Klicke in den Hof, um sie zu setzen. Mit Esc legst du sie zurück.";
      else if (armed && armed.kind === "move" && opt) layoutHintEl.textContent = opt.name + " verschieben: Klicke auf den Platz im Hof. Mit Esc brichst du ab.";
      else if (armed && armed.kind === "path") layoutHintEl.textContent = drafting && layoutEdit.pathDraft.length ? "Klicke weitere Wegpunkte in den Hof. „Weg fertig“ schließt den Weg ab." : "Klicke in den Hof, um den ersten Wegpunkt zu setzen.";
      else layoutHintEl.textContent = "Wähle eine Grafik aus der Liste und ziehe sie auf den Hof – oder klicke sie an und dann in den Hof.";
    }
    if (layoutPickList) {
      layoutPickList.querySelectorAll(".layout-opt").forEach((r) => r.classList.toggle("is-active", !!(opt && r.dataset.val === opt.val)));
    }
    updateLayoutJson();
  }
  function openLayoutEdit(tab) {
    if (!ready || !layoutPanel || !TENTATIVE.layout) return false;
    if (debugOpen) closeDebug();
    if (settingsOpen) closeSettings(false);
    layoutEdit.open = true;
    layoutEdit.tab = tab || (sceneMode === "city" ? "city" : layoutEdit.tab || "farm");
    layoutEdit.armed = null;
    layoutEdit.pulled = null;
    layoutEdit.pathDraft = null;
    layoutEdit.cursor = null;
    if (!layoutPickList.dataset.built) { layoutPickList.dataset.built = "1"; buildLayoutPickList(); }
    if (layoutSavedEl && !layoutSavedEl.textContent) layoutSavedEl.textContent = "";
    applyCityShiftDom();
    updateLayoutUi();
    redrawNow();
    return true;
  }
  function closeLayoutEdit() {
    layoutEdit.open = false;
    layoutEdit.armed = null;
    layoutEdit.pulled = null;
    layoutEdit.pathDraft = null;
    layoutEdit.cursor = null;
    layoutEdit.dragRow = null;
    layoutCloseList();
    canvas.style.cursor = "default";
    updateLayoutUi();
    redrawNow();
  }
  function layoutEscape() {
    if (!layoutEdit.open) return false;
    if (layoutEdit.pulled) { layoutEdit.pulled = null; updateLayoutUi(); redrawNow(); }
    else if (layoutEdit.armed || layoutEdit.pathDraft) layoutCancelArmed();
    else closeLayoutEdit();
    return true;
  }
  function selectLayoutValue(val) {
    layoutEdit.pulled = null;
    layoutEdit.pathDraft = null;
    layoutEdit.armed = null;
    if (val === "tool:path") { layoutEdit.armed = { kind: "path" }; layoutEdit.pathDraft = []; layoutEdit.tab = "farm"; }
    else if (val.startsWith("scene:")) layoutEdit.armed = { kind: "place", id: val.slice(6) };
    else if (val.startsWith("move:")) layoutEdit.armed = { kind: "move", id: val.slice(5) };
    updateLayoutUi();
    redrawNow();
  }
  function layoutCursorFromEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return null;
    if (ev.clientX < rect.left || ev.clientX > rect.right || ev.clientY < rect.top || ev.clientY > rect.bottom) return null;
    return { x: ((ev.clientX - rect.left) / rect.width) * SW, y: ((ev.clientY - rect.top) / rect.height) * SH };
  }
  function beginLayoutPull(ev, val) {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    layoutEdit.dragRow = { val, startX: ev.clientX, startY: ev.clientY, active: false, pointerId: ev.pointerId };
  }
  function editorPlaceValue(val, x, y, keep) {
    if (val.startsWith("scene:")) {
      const id = val.slice(6);
      const def = sceneDecoDef(id);
      if (!def) return false;
      const px = Math.round(clampNum(x, 16, 624));
      const py = Math.round(clampNum(y, def.flat ? 22 : 28, 352));
      sceneItems.push({ uid: sceneItemUid++, id, x: px, y: py });
      markLayoutSaved();
      redrawNow();
      return true;
    }
    if (val.startsWith("move:")) {
      const ok = editorMoveUnique(val.slice(5), x, y);
      if (ok) { layoutEdit.armed = null; markLayoutSaved(); }
      else if (layoutSavedEl) layoutSavedEl.textContent = "Platz geht nicht";
      updateLayoutUi();
      redrawNow();
      return ok;
    }
    return false;
  }
  function editorMoveUnique(id, x, y) {
    if (id === "house" || id === "shed" || id === "pen") {
      const b = layout[id];
      if (!b) return false;
      const th = BUILD_TOP[id];
      const ax = Math.round(clampNum(x, 28 + b.w / 2, 612 - b.w / 2));
      const ay = Math.round(clampNum(y, 40 + th, 344));
      if (!placementValid(id, ax, ay)) return false;
      commitBuilding(id, ax, ay);
      return true;
    }
    if (id === "lantern-junction" || id === "lantern-gate") {
      if (!lampById(id)) return false;
      const px = Math.round(clampNum(x, 34, 606));
      const py = Math.round(clampNum(y, 104, 338));
      if (!lampValid(id, px, py)) return false;
      commitLamp(id, px, py);
      return true;
    }
    if (id === "storage") {
      const px = Math.round(clampNum(x, 36, 604));
      const py = Math.round(clampNum(y, 104, 334));
      if (!storageValid(px, py)) return false;
      commitStorage(px, py);
      return true;
    }
    if (id === "incubator") {
      const px = Math.round(clampNum(x, 40, 600));
      const py = Math.round(clampNum(y, 100, 338));
      if (!incubatorValid(px, py)) return false;
      return commitIncubatorMove(px, py);
    }
    // Runde 32: Briefkasten frei verschieben
    if (id === "mailbox") {
      const px = Math.round(clampNum(x, 30, 610));
      const py = Math.round(clampNum(y, 104, 338));
      if (!mailboxValid(px, py)) return false;
      commitMailbox(px, py);
      return true;
    }
    return false;
  }
  function addPathPoint(x, y) {
    if (!layoutEdit.pathDraft) layoutEdit.pathDraft = [];
    layoutEdit.pathDraft.push({ x: Math.round(clampNum(x, 12, 628)), y: Math.round(clampNum(y, 20, 352)) });
    updateLayoutUi();
    redrawNow();
  }
  function finishLayoutPath() {
    const draft = layoutEdit.pathDraft;
    if (!draft || draft.length < 2) return false;
    layout.extraPaths = layout.extraPaths || [];
    layout.extraPaths.push({ pts: draft.map((q) => ({ x: q.x, y: q.y })) });
    layoutEdit.pathDraft = null;
    layoutEdit.armed = null;
    groundDirty = true;
    buildGround();
    markLayoutSaved();
    updateLayoutUi();
    redrawNow();
    return true;
  }
  function cancelLayoutPath() {
    layoutEdit.pathDraft = null;
    layoutEdit.armed = null;
    updateLayoutUi();
    redrawNow();
  }
  function deleteLastCustomPath() {
    if (!layout.extraPaths || !layout.extraPaths.length) return false;
    layout.extraPaths.pop();
    groundDirty = true;
    buildGround();
    markLayoutSaved();
    updateLayoutUi();
    redrawNow();
    return true;
  }
  function editorPointerDown(ev) {
    if (!layoutEdit.open || !ready) return false;
    if (modalOpen || petOpen || houseOpen || debugOpen || workOpen || cityOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen) return false;
    const beginCapture = () => { try { canvas.setPointerCapture(ev.pointerId); } catch (err) { /* synthetic */ } };
    if (sceneMode === "city") {
      dragGesture = { kind: "cityShift", pointerId: ev.pointerId, startX: ev.clientX, startY: ev.clientY, originX: cityShiftX, moved: false, editor: true };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "ew-resize";
      return true;
    }
    if (sceneMode !== "farm") return false;
    const pt = scenePoint(ev);
    if (layoutEdit.armed && layoutEdit.armed.kind === "path") {
      if (!layoutEdit.pathDraft) layoutEdit.pathDraft = [];
      addPathPoint(pt.x, pt.y);
      ev.preventDefault();
      return true;
    }
    if (layoutEdit.armed && layoutEdit.armed.kind === "place") {
      editorPlaceValue("scene:" + layoutEdit.armed.id, pt.x, pt.y, true);
      updateLayoutUi();
      ev.preventDefault();
      return true;
    }
    if (layoutEdit.armed && layoutEdit.armed.kind === "move") {
      editorPlaceValue("move:" + layoutEdit.armed.id, pt.x, pt.y, false);
      ev.preventDefault();
      return true;
    }
    const mk = (extra) => {
      dragGesture = { pointerId: ev.pointerId, startX: ev.clientX, startY: ev.clientY, moved: false, editor: true, ...extra };
      beginCapture();
      ev.preventDefault();
    };
    const sit = sceneItemHitTest(pt);
    if (sit) { mk({ kind: "sceneItem", it: sit, offX: sit.x - pt.x, offY: sit.y - pt.y }); canvas.style.cursor = "grab"; return true; }
    const dec = decoHitTest(pt);
    if (dec) { mk({ kind: "deco", d: dec, offX: dec.x - pt.x, offY: dec.y - pt.y, ox: dec.x, oy: dec.y, overShed: false, valid: true }); canvas.style.cursor = "grab"; return true; }
    if (storageHitTest(pt)) {
      const S = layout.storage;
      mk({ kind: "storage", offX: S.x - pt.x, offY: S.y - pt.y, ox: S.x, oy: S.y, cur: { x: S.x, y: S.y }, valid: true });
      canvas.style.cursor = "grab";
      return true;
    }
    if (mailboxHitTest(pt) && layout.mailbox) {
      const M = layout.mailbox;
      mk({ kind: "mailbox", offX: M.x - pt.x, offY: M.y - pt.y, ox: M.x, oy: M.y, cur: { x: M.x, y: M.y }, valid: true });
      canvas.style.cursor = "grab";
      return true;
    }
    if (incubatorHitTestEditor(pt)) {
      const I = layout.incubator;
      mk({ kind: "incubator", offX: I.x - pt.x, offY: I.y - pt.y, cur: { x: I.x, y: I.y }, valid: true });
      canvas.style.cursor = "grab";
      return true;
    }
    const L = lampHitTest(pt);
    if (L) {
      mk({ kind: "lamp", id: L.id, offX: L.x - pt.x, offY: L.y - pt.y, ox: L.x, oy: L.y, cur: { x: L.x, y: L.y }, valid: true });
      canvas.style.cursor = "grab";
      return true;
    }
    const bid = buildingHitTest(pt);
    if (bid) {
      const b = layout[bid];
      mk({ kind: "building", id: bid, offX: b.ax - pt.x, offY: b.ay - pt.y, cur: { ax: b.ax, ay: b.ay }, valid: true });
      canvas.style.cursor = "grab";
      return true;
    }
    ev.preventDefault();
    return true;
  }

  function drawSceneItem(it) {
    const def = sceneDecoDef(it.id);
    const img = def ? sceneDecoImgs[it.id] : null;
    if (!def || !img) return;
    ctx.imageSmoothingEnabled = false;
    if (!def.flat) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = "#132010";
      ctx.beginPath();
      ctx.ellipse((it.x + 2) * SCALE, (it.y - 1) * SCALE, def.w * 0.28 * SCALE, 3.4 * FS * SCALE, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.drawImage(img, Math.round((it.x - def.w / 2) * SCALE), Math.round((it.y - def.baseY) * SCALE), def.w * SCALE, def.h * SCALE);
  }
  function drawLayoutGhost(val, x, y) {
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const box = (bx, by, bw, bh, valid) => {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = valid ? "#9be86e" : "#f07a6a";
      ctx.lineWidth = 2 * S;
      ctx.setLineDash([4 * S, 3 * S]);
      ctx.strokeRect(Math.round(bx * S) + S, Math.round(by * S) + S, bw * S - 2 * S, bh * S - 2 * S);
      ctx.setLineDash([]);
    };
    if (val.startsWith("scene:")) {
      const id = val.slice(6);
      const def = sceneDecoDef(id), img = sceneDecoImgs[id];
      if (def && img) {
        const px = Math.round(clampNum(x, 16, 624)), py = Math.round(clampNum(y, def.flat ? 22 : 28, 352));
        ctx.globalAlpha = 0.78;
        ctx.drawImage(img, Math.round((px - def.w / 2) * S), Math.round((py - def.baseY) * S), def.w * S, def.h * S);
        box(px - def.w / 2, py - def.baseY, def.w, def.h, true);
      }
    } else if (val === "move:house" || val === "move:shed" || val === "move:pen") {
      const id = val.slice(5), b = layout[id], th = BUILD_TOP[id];
      if (b) {
        const ax = Math.round(clampNum(x, 28 + b.w / 2, 612 - b.w / 2)), ay = Math.round(clampNum(y, 40 + th, 344));
        const valid = placementValid(id, ax, ay);
        const gx = ax - b.w / 2, gy = ay - th;
        ctx.globalAlpha = 0.72;
        if (id === "pen") {
          if (penBackImg) ctx.drawImage(penBackImg, Math.round(gx * S), Math.round(gy * S), b.w * S, b.h * S);
          if (penFrontImg) ctx.drawImage(penFrontImg, Math.round(gx * S), Math.round(gy * S), b.w * S, b.h * S);
        } else {
          const img = id === "house" ? propImgs.house : shedImg || propImgs.shed;
          if (img) ctx.drawImage(img, Math.round(gx * S), Math.round(gy * S), b.w * S, th * S);
        }
        box(gx, gy, b.w, th, valid);
      }
    } else if (val === "move:storage") {
      const St = layout.storage;
      if (St) {
        const px = Math.round(clampNum(x, 36, 604)), py = Math.round(clampNum(y, 104, 334));
        const valid = storageValid(px, py);
        ctx.globalAlpha = 0.78;
        if (propImgs.storage) ctx.drawImage(propImgs.storage, Math.round((px - St.w / 2) * S), Math.round((py - St.baseY) * S), St.w * S, St.h * S);
        box(px - St.w / 2, py - St.baseY, St.w, St.h, valid);
      }
    } else if (val === "move:mailbox") {
      const Mb = layout.mailbox;
      if (Mb) {
        const px = Math.round(clampNum(x, 30, 610)), py = Math.round(clampNum(y, 104, 338));
        const valid = mailboxValid(px, py);
        ctx.globalAlpha = 0.78;
        if (mailboxImg) ctx.drawImage(mailboxImg, Math.round((px - Mb.w / 2) * S), Math.round((py - Mb.h) * S), Mb.w * S, Mb.h * S);
        box(px - Mb.w / 2, py - Mb.h, Mb.w, Mb.h, valid);
      }
    } else if (val === "move:incubator") {
      const I = layout.incubator;
      if (I) {
        const px = Math.round(clampNum(x, 40, 600)), py = Math.round(clampNum(y, 100, 338));
        const valid = incubatorValid(px, py);
        ctx.globalAlpha = 0.78;
        if (propImgs.incubator) ctx.drawImage(propImgs.incubator, Math.round((px - I.w / 2) * S), Math.round((py - I.baseY) * S), I.w * S, I.h * S);
        box(px - I.w / 2, py - I.baseY, I.w, I.h, valid);
      }
    } else if (val === "move:lantern-junction" || val === "move:lantern-gate") {
      const id = val.slice(5);
      if (lampById(id)) {
        const px = Math.round(clampNum(x, 34, 606)), py = Math.round(clampNum(y, 104, 338));
        const valid = lampValid(id, px, py);
        ctx.globalAlpha = 0.78;
        const img = propImgs[id];
        if (img) ctx.drawImage(img, Math.round((px - LANTERN_W / 2) * S), Math.round((py - LANTERN_H) * S), LANTERN_W * S, LANTERN_H * S);
        box(px - LANTERN_W / 2, py - LANTERN_H, LANTERN_W, LANTERN_H, valid);
      }
    }
    ctx.restore();
  }
  function drawEditorOverlay() {
    if (!layoutEdit.open || layoutEdit.tab !== "farm" || sceneMode !== "farm") return;
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (dragGesture && dragGesture.kind === "incubator" && dragGesture.moved) {
      const I = layout.incubator;
      const img = propImgs.incubator;
      if (I) {
        const x = dragGesture.cur.x - I.w / 2, y = dragGesture.cur.y - I.baseY;
        ctx.globalAlpha = 0.78;
        if (img) ctx.drawImage(img, Math.round(x * S), Math.round(y * S), I.w * S, I.h * S);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = dragGesture.valid ? "#9be86e" : "#f07a6a";
        ctx.lineWidth = 2 * S;
        ctx.setLineDash([4 * S, 3 * S]);
        ctx.strokeRect(Math.round(x * S) + S, Math.round(y * S) + S, I.w * S - 2 * S, I.h * S - 2 * S);
        ctx.setLineDash([]);
      }
    }
    if (layoutEdit.pathDraft && layoutEdit.pathDraft.length) {
      const pts = layoutEdit.pathDraft.slice();
      if (layoutEdit.cursor) pts.push(layoutEdit.cursor);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(214, 180, 126, 0.8)";
      ctx.lineWidth = 7 * S;
      ctx.beginPath();
      ctx.moveTo(pts[0].x * S, pts[0].y * S);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x * S, pts[i].y * S);
      ctx.stroke();
      ctx.strokeStyle = "rgba(120, 88, 54, 0.9)";
      ctx.lineWidth = 2 * S;
      ctx.setLineDash([5 * S, 4 * S]);
      ctx.beginPath();
      ctx.moveTo(pts[0].x * S, pts[0].y * S);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x * S, pts[i].y * S);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const q of layoutEdit.pathDraft) {
        ctx.fillStyle = "#fff3cf";
        ctx.strokeStyle = "#3a2a1c";
        ctx.lineWidth = 2 * S;
        ctx.beginPath();
        ctx.arc(q.x * S, q.y * S, 4 * S, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    const cur = layoutEdit.cursor;
    if (cur) {
      let val = null;
      if (layoutEdit.pulled) val = layoutEdit.pulled.val;
      else if (layoutEdit.armed && layoutEdit.armed.kind === "place") val = "scene:" + layoutEdit.armed.id;
      else if (layoutEdit.armed && layoutEdit.armed.kind === "move") val = "move:" + layoutEdit.armed.id;
      if (val) drawLayoutGhost(val, cur.x, cur.y);
    }
    if (editorHover && editorHover.id) {
      const it = editorHover;
      const def = sceneDecoDef(it.id);
      if (def) {
        ctx.strokeStyle = "rgba(255, 243, 207, 0.9)";
        ctx.lineWidth = 1.5 * S;
        ctx.setLineDash([3 * S, 3 * S]);
        if (def.flat) ctx.strokeRect(Math.round((it.x - def.w / 2) * S), Math.round((it.y - 8) * S), def.w * S, 16 * S);
        else ctx.strokeRect(Math.round((it.x - def.w / 2) * S), Math.round((it.y - def.baseY) * S), def.w * S, def.h * S);
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  function drawProp(p) {
    const img = p.id === "shed" ? shedImg || propImgs[p.id] : propImgs[p.id];
    if (!img || (p.hidden && !(layoutEdit.open && p.id === "incubator"))) return;
    const quiet = modalOpen || petOpen || houseOpen || debugOpen || workOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen || cityOpen;
    if (p.id === "shed" && shedHovered && !quiet) {
      drawShedHover();
      return;
    }
    // Runde 32: Haus, Lager und Brutkasten tragen dieselbe weiße Umrandung wie Scheune und Tiere
    // (die alten gelben Ellipsen sind ersetzt).
    if (!quiet && p.id === "house" && houseHovered) {
      drawOutlineHover("house", img, p.x, p.y, p.w || img.width, p.h || img.height);
      return;
    }
    if (!quiet && p.id === "storage" && (storageHover || hoverStorage)) {
      drawOutlineHover("storage", img, p.x, p.y, p.w || img.width, p.h || img.height);
      return;
    }
    if (!quiet && p.id === "incubator" && incubatorHover) {
      drawOutlineHover("incubator", img, p.x, p.y, p.w || img.width, p.h || img.height);
      drawIncubatorEgg(p);
      return;
    }
    if (!quiet && p.id === "trough" && troughHover) {
      drawOutlineHover("trough", img, p.x, p.y, p.w || img.width, p.h || img.height);
      return;
    }
    const w = p.w || img.width, h = p.h || img.height;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(p.x * SCALE), Math.round(p.y * SCALE), w * SCALE, h * SCALE);
    if (p.id === "incubator") drawIncubatorEgg(p);
  }

  /* ---------- Runde 41: Brunnenwiese – Leben auf der Y-Kreuzung ---------- */
  /* ============================================================
     Runde 45: Brunnenwiese & Wildfahrtlichtung – Wolken, Frösche, Eichhörnchen, Vögel, Blätter, Wegweiser
     ============================================================ */
  const MEADOW_META_DEFAULT = {
    stream: [[570, 158], [566, 170], [556, 181], [559, 191], [544, 200], [522, 209], [504, 218], [486, 227], [472, 234]],
    spring: [570, 156], inflow: [472, 235],
    water: { cx: 400, cy: 242, rx: 54, ry: 17 },
    posts: {
      west: { x: 88, y: 262, dir: "left", text: "Zum Hof" },
      east: { x: 566, y: 256, dir: "right", text: "Zur Wildfahrtlichtung" },
      north: { x: 232, y: 164, dir: "up", text: "Weg nach oben" },
      south: { x: 316, y: 328, dir: "down", text: "Weg nach unten" },
    },
    squirrelTrees: [{ x: 315, baseY: 205, h: 96, dir: 1 }, { x: 62, baseY: 240, h: 80, dir: -1 }],
    leaf: { x: 315, y: 140, rx: 62, ry: 34 },
    angelnSign: { x: 448, y: 270 },
    clouds: { yMin: 10, yMax: 64 },
  };
  const WILD_META_DEFAULT = {
    posts: {
      home: { x: 56, y: 284, dir: "left", text: "Zur Brunnenwiese", topY: 250 },
      pick: { x: 300, y: 308, dir: "down", text: "Tier wählen", topY: 224 },
      start: { x: 424, y: 306, dir: "right", text: "Run starten", topY: 244 },
    },
    pet: { x: 166, y: 306 },
    fire: { x: 236, y: 297 },
    squirrelTrees: [{ x: 34, baseY: 258, h: 55, dir: 1 }, { x: 578, baseY: 266, h: 55, dir: -1 }],
    clouds: { yMin: 10, yMax: 104 },
    birds: [[128, 330], [486, 332], [556, 324]],
  };
  function objOr(v, fb) { return v && typeof v === "object" && !Array.isArray(v) ? v : fb; }
  function meadowMeta() {
    const raw = objOr(meadowMetaRaw, {});
    const D = MEADOW_META_DEFAULT;
    const posts = {};
    for (const k of ["west", "east", "north", "south"]) posts[k] = Object.assign({}, D.posts[k], objOr(raw.posts && raw.posts[k], {}));
    return {
      stream: Array.isArray(raw.stream) && raw.stream.length >= 2 ? raw.stream : D.stream,
      spring: Array.isArray(raw.spring) ? raw.spring : D.spring,
      inflow: Array.isArray(raw.inflow) ? raw.inflow : D.inflow,
      water: Object.assign({}, D.water, objOr(raw.water, {})),
      posts,
      squirrelTrees: Array.isArray(raw.squirrelTrees) && raw.squirrelTrees.length ? raw.squirrelTrees : D.squirrelTrees,
      leaf: Object.assign({}, D.leaf, objOr(raw.leaf, {})),
      angelnSign: Object.assign({}, D.angelnSign, objOr(raw.angelnSign, {})),
      clouds: Object.assign({}, D.clouds, objOr(raw.clouds, {})),
      frogSpots: Array.isArray(raw.frogSpots) && raw.frogSpots.length ? raw.frogSpots : null,
    };
  }
  function wildMeta() {
    const raw = objOr(wildMetaRaw, {});
    const D = WILD_META_DEFAULT;
    const posts = {};
    for (const k of ["home", "pick", "start"]) posts[k] = Object.assign({}, D.posts[k], objOr(raw.posts && raw.posts[k], {}));
    return {
      posts,
      pet: Object.assign({}, D.pet, objOr(raw.pet, {})),
      fire: Object.assign({}, D.fire, objOr(raw.fire, {})),
      squirrelTrees: Array.isArray(raw.squirrelTrees) && raw.squirrelTrees.length ? raw.squirrelTrees : D.squirrelTrees,
      clouds: Object.assign({}, D.clouds, objOr(raw.clouds, {})),
      birds: Array.isArray(raw.birds) && raw.birds.length ? raw.birds : D.birds,
    };
  }

  /* ---------- ziehende Wolken (prozedural, 2 Ebenen je nach Größe/Geschwindigkeit) ---------- */
  function makeClouds(kind) {
    const M = kind === "meadow" ? meadowMeta() : wildMeta();
    const c = objOr(M.clouds, {});
    const yMin = Number.isFinite(c.yMin) ? c.yMin : (kind === "meadow" ? 10 : 14);
    const yMax = Math.max(yMin + 8, Number.isFinite(c.yMax) ? c.yMax : (kind === "meadow" ? 64 : 110));
    const defs = kind === "meadow"
      ? [[-40, 3.0, 46], [120, 2.2, 34], [300, 3.6, 54], [470, 2.6, 38], [610, 3.2, 48]]
      : [[-30, 2.4, 44], [170, 1.8, 32], [390, 2.8, 50], [540, 2.0, 38]];
    return defs.map(([x, speed, w], i) => {
      const f = (i * 0.37 + 0.11) % 1;
      return { x, y: Math.round(yMin + f * (yMax - yMin)), w, speed, seed: i * 7 + 3 };
    });
  }
  function updateClouds(list, dt) {
    for (const c of list) {
      c.x += c.speed * dt;
      if (c.x - c.w > SW + 20) c.x = -c.w - 10;
    }
  }
  function drawCloudSprite(c, pal, alpha) {
    const S = SCALE, w = c.w;
    const u = Math.max(2, w / 12), rh = Math.max(2, u * 0.8);
    const cx = c.x, cy = c.y;
    const off = (c.seed % 3) - 1;
    ctx.globalAlpha = alpha;
    const row = (col, r, c0, c1) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round((cx - w / 2 + c0 * u) * S), Math.round((cy + r * rh) * S), Math.max(1, Math.round((c1 - c0) * u * S)), Math.max(1, Math.round(rh * S)));
    };
    row(pal.body, 0, 4 + off, 9 + off);
    row(pal.hi, 0, 5 + off, 8 + off);
    row(pal.body, 1, 2, 11);
    row(pal.hi, 1, 3, 7);
    row(pal.body, 2, 0, 12);
    row(pal.shade, 3, 1, 11);
  }
  function drawSceneClouds(kind) {
    const life = kind === "meadow" ? meadowLife : wildLife;
    if (!life || !life.clouds.length) return;
    const horizon = kind === "meadow" ? 90 : 150;
    const pal = kind === "meadow"
      ? { body: "#dce8f0", hi: "#f3f9fc", shade: "#b3c9d8" }
      : { body: "#6c809c", hi: "#8b9fba", shade: "#4c5e79" };
    const alpha = kind === "meadow" ? 0.88 : 0.6;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.beginPath();
    ctx.rect(0, 0, CW, horizon * SCALE);
    ctx.clip();
    for (const c of life.clouds) drawCloudSprite(c, pal, alpha);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ---------- Flusslauf ---------- */
  function buildStreamPath(life, meta) {
    const pts = (meta.stream || []).map((p) => [Number(p[0]) || 0, Number(p[1]) || 0]);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    life.streamPts = pts;
    life.streamCum = cum;
    life.streamTotal = Math.max(0.001, cum[cum.length - 1] || 0.001);
  }
  function streamPoint(life, t) {
    const pts = life.streamPts, cum = life.streamCum;
    if (!pts || pts.length < 2) return [400, 230];
    const d = Math.max(0, Math.min(1, t)) * life.streamTotal;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < d) i++;
    const seg = Math.max(0.0001, cum[i] - cum[i - 1]);
    const k = Math.max(0, Math.min(1, (d - cum[i - 1]) / seg));
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
  }
  function meadowStreamPoint(t) {
    if (!meadowLife) ensureMeadowLife();
    return streamPoint(meadowLife, t);
  }

  /* ---------- Frösche: Sprung aus dem Brunnen, Sonnen am Rand, Flucht bei Klick ---------- */
  function frogLandSpots(meta) {
    const ang = meta.angelnSign || { x: -999, y: -999 };
    const avoid = [ang].concat(Object.values(meta.posts || {}));
    let rawSpots;
    if (meta.frogSpots) {
      rawSpots = meta.frogSpots.map((p) => Array.isArray(p) ? { x: Number(p[0]) || 0, y: Number(p[1]) || 0 } : { x: Number(p.x) || 0, y: Number(p.y) || 0 });
    } else {
      const w = meta.water;
      rawSpots = [
        { x: w.cx - w.rx - 22, y: w.cy + w.ry + 10 },
        { x: w.cx + w.rx + 22, y: w.cy + w.ry + 12 },
        { x: w.cx - w.rx + 8, y: w.cy + w.ry + 24 },
        { x: w.cx + w.rx - 10, y: w.cy + w.ry + 26 },
        { x: w.cx - 18, y: w.cy + w.ry + 34 },
      ];
    }
    const out = [];
    for (const p of rawSpots) {
      const x = Math.round(p.x), y = Math.round(p.y);
      let bad = false;
      for (const a of avoid) if (a && Math.abs(x - a.x) < 17 && Math.abs(y - a.y) < 17) bad = true;
      if (!bad && !out.some((o) => Math.hypot(o.x - x, o.y - y) < 20)) out.push({ x, y });
    }
    return out.length ? out : rawSpots.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
  }
  function frogWaterPoint(meta, toward, rnd) {
    const w = meta.water;
    const a = toward
      ? Math.atan2((toward.y - w.cy) / Math.max(4, w.ry), (toward.x - w.cx) / Math.max(8, w.rx))
      : rnd * Math.PI * 2;
    return { x: w.cx + Math.cos(a) * w.rx * 0.72, y: w.cy + Math.sin(a) * w.ry * 0.66 };
  }
  function frogPickSpot(life, f, near) {
    const taken = {};
    for (const o of life.frogs) if (o !== f && o.spot >= 0 && o.state !== "hidden" && o.state !== "jumpIn") taken[o.spot] = true;
    const cand = [];
    for (let i = 0; i < life.frogSpots.length; i++) {
      if (taken[i]) continue;
      if (near && Math.hypot(life.frogSpots[i].x - near.x, life.frogSpots[i].y - near.y) > 62) continue;
      cand.push(i);
    }
    if (!cand.length) return -1;
    return cand[(Math.random() * cand.length) | 0];
  }
  function frogStartOut(life, f) {
    const idx = frogPickSpot(life, f, null);
    if (idx < 0) { f.hiddenT = 1.2 + Math.random() * 1.5; f.t = 0; return; }
    const sp = life.frogSpots[idx];
    const from = frogWaterPoint(life.meta, sp, Math.random());
    f.spot = idx; f.fromX = from.x; f.fromY = from.y; f.toX = sp.x; f.toY = sp.y;
    f.x = from.x; f.y = from.y; f.facing = sp.x >= from.x ? 1 : -1;
    f.arc = 15 + Math.random() * 7; f.dur = 0.52 + Math.random() * 0.16; f.t = 0;
    f.state = "jumpOut"; f.visible = true; f.alertT = 0; f.pendingScare = false; f.air = true;
    spawnMeadowSplash(life, from.x, from.y, false);
  }
  function frogStartIn(life, f, scared) {
    const sp = life.frogSpots[f.spot] || { x: f.x, y: f.y };
    const to = frogWaterPoint(life.meta, sp, Math.random());
    f.fromX = sp.x; f.fromY = sp.y; f.toX = to.x; f.toY = to.y;
    f.facing = to.x >= sp.x ? 1 : -1;
    f.arc = scared ? 26 : 19;
    f.dur = scared ? 0.42 : 0.58 + Math.random() * 0.12;
    f.t = 0; f.state = "jumpIn"; f.visible = true; f.pendingScare = false; f.air = true;
  }
  function updateFrog(life, f, dt) {
    if (f.alertT > 0) f.alertT = Math.max(0, f.alertT - dt);
    f.t += dt;
    if (f.state === "hidden") {
      f.visible = false; f.air = false;
      if (f.t >= f.hiddenT) { f.t = 0; frogStartOut(life, f); }
      return;
    }
    if (f.state === "jumpOut") {
      const k = Math.min(1, f.t / f.dur);
      f.x = f.fromX + (f.toX - f.fromX) * k;
      f.y = f.fromY + (f.toY - f.fromY) * k - Math.sin(k * Math.PI) * f.arc;
      f.air = true;
      if (k >= 1) {
        f.x = f.toX; f.y = f.toY; f.air = false; f.t = 0;
        if (f.pendingScare) { f.state = "scare"; f.dur = 0.16; }
        else { f.state = "sit"; f.sitT = 3.2 + Math.random() * 4.2; f.hopsLeft = Math.random() < 0.45 ? 1 : 0; }
      }
      return;
    }
    if (f.state === "sit") {
      f.air = false;
      f.sitT -= dt;
      if (f.sitT <= 0) {
        if (f.hopsLeft > 0) {
          const sp = life.frogSpots[f.spot] || { x: f.x, y: f.y };
          const idx = frogPickSpot(life, f, sp);
          if (idx >= 0) {
            const nx = life.frogSpots[idx];
            f.fromX = sp.x; f.fromY = sp.y; f.toX = nx.x; f.toY = nx.y; f.spot = idx;
            f.facing = nx.x >= sp.x ? 1 : -1; f.arc = 10 + Math.random() * 4; f.dur = 0.4 + Math.random() * 0.12; f.t = 0;
            f.hopsLeft--; f.state = "hop";
            return;
          }
        }
        frogStartIn(life, f, false);
      }
      return;
    }
    if (f.state === "hop") {
      const k = Math.min(1, f.t / f.dur);
      f.x = f.fromX + (f.toX - f.fromX) * k;
      f.y = f.fromY + (f.toY - f.fromY) * k - Math.sin(k * Math.PI) * f.arc;
      f.air = true;
      if (k >= 1) {
        f.x = f.toX; f.y = f.toY; f.air = false; f.t = 0;
        if (f.pendingScare) { f.state = "scare"; f.dur = 0.16; }
        else { f.state = "sit"; f.sitT = 2.2 + Math.random() * 3.2; }
      }
      return;
    }
    if (f.state === "scare") {
      f.air = false;
      if (f.t >= f.dur) frogStartIn(life, f, true);
      return;
    }
    if (f.state === "jumpIn") {
      const k = Math.min(1, f.t / f.dur);
      f.x = f.fromX + (f.toX - f.fromX) * k;
      f.y = f.fromY + (f.toY - f.fromY) * k - Math.sin(k * Math.PI) * f.arc;
      f.air = true;
      if (k >= 1) {
        spawnMeadowSplash(life, f.toX, f.toY, true);
        f.air = false; f.visible = false; f.state = "hidden"; f.spot = -1; f.t = 0;
        f.hiddenT = 2.0 + Math.random() * 3.0;
        f.x = f.toX; f.y = f.toY;
      }
    }
  }
  function drawFrog(f) {
    if (!f.visible || f.state === "hidden") return;
    const air = !!f.air;
    let squash = 0, croak = 0;
    if (f.state === "sit") croak = Math.pow(Math.max(0, Math.sin(elapsed * 1.5 + f.phase)), 8);
    else if (f.state === "scare") squash = Math.min(1, f.t / Math.max(0.01, f.dur)) * 0.9;
    drawMeadowFrog(f.x, f.y, squash, air, f.facing, croak);
    if (f.alertT > 0) {
      const S = SCALE;
      const ax = Math.round((f.x + 2) * S), ay = Math.round((f.y - 24 - (1 - f.alertT / 0.35) * 4) * S);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#2e2013";
      ctx.fillRect(ax - S, ay - S, 4 * S, 11 * S);
      ctx.fillStyle = "#ffe27a";
      ctx.fillRect(ax, ay, 2 * S, 6 * S);
      ctx.fillRect(ax, ay + 8 * S, 2 * S, 2 * S);
      ctx.restore();
    }
  }
  function spawnMeadowSplash(life, x, y, big) {
    life.splashes.push({ x, y, t: 0, life: big ? 0.7 : 0.45, big: !!big, seed: Math.random() * 6.28 });
    if (life.splashes.length > 14) life.splashes.shift();
  }
  function drawMeadowSplashes(life) {
    const S = SCALE;
    if (!life.splashes.length) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const sp of life.splashes) {
      const k = Math.min(1, sp.t / sp.life);
      ctx.globalAlpha = (1 - k) * 0.85;
      ctx.strokeStyle = "#eaf8fc";
      ctx.lineWidth = Math.max(1, S * 0.6);
      const rx = (4 + k * (sp.big ? 18 : 11)) * S, ry = rx * 0.36;
      ctx.beginPath();
      ctx.ellipse(sp.x * S, sp.y * S, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (sp.big) {
        ctx.globalAlpha = (1 - k) * 0.6;
        ctx.beginPath();
        ctx.ellipse(sp.x * S, sp.y * S, Math.max(1, rx - 4 * S), Math.max(1, ry - 1.4 * S), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < (sp.big ? 5 : 3); i++) {
        const a = -Math.PI * 0.5 + Math.sin(i * 2.3 + sp.seed) * 0.9;
        const d = k * (sp.big ? 15 : 9);
        ctx.fillStyle = i % 2 ? "#dff4fa" : "#bfe7f4";
        ctx.fillRect(Math.round((sp.x + Math.cos(a) * d) * S), Math.round((sp.y - 2 + Math.sin(a) * d * 0.8 + k * k * 8) * S), Math.round(1.4 * S), Math.round(1.4 * S));
      }
    }
    ctx.restore();
  }
  function frogHitList() {
    const life = ensureMeadowLife();
    const out = [];
    for (const f of life.frogs) {
      if (!f.visible || f.state === "hidden" || f.state === "jumpIn" || f.state === "jumpOut") continue;
      out.push(f);
    }
    return out;
  }
  function frogHitTest(pt) {
    let best = -1, bestD = 1e9;
    for (const f of frogHitList()) {
      const dx = Math.abs(pt.x - f.x), dy = Math.abs(pt.y - (f.y - 5));
      if (dx <= 15 && dy <= 13 && dx + dy < bestD) { bestD = dx + dy; best = f.i; }
    }
    return best;
  }
  function scareMeadowFrog(i) {
    const life = ensureMeadowLife();
    const idx = Number.isInteger(i) ? i : -1;
    const f = life.frogs[idx];
    if (!f || !f.visible || f.state === "hidden" || f.state === "jumpIn") return false;
    f.alertT = 0.35;
    if (f.state === "jumpOut" || f.state === "hop") { f.pendingScare = true; return true; }
    if (f.state === "sit") { f.state = "scare"; f.t = 0; f.dur = 0.16; return true; }
    return f.state === "scare";
  }

  /* ---------- Eichhörnchen & kleine Wintervögel (Brunnenwiese & Wildfahrtlichtung) ---------- */
  function makeSceneSquirrels(trees, kind) {
    const out = [];
    const list = Array.isArray(trees) ? trees : [];
    for (let i = 0; i < Math.min(2, list.length); i++) {
      const tr = list[i] || {};
      const tx = Number(tr.x) || 0, baseY = Number(tr.baseY) || 220;
      const maxH = Math.max(14, Number(tr.h) || 60);
      const h = 10 + Math.random() * Math.max(2, maxH - 18);
      out.push({
        i, tree: { x: tx, baseY, dir: tr.dir === -1 ? -1 : 1 }, maxH, h,
        gx: tx, dir: tr.dir === -1 ? -1 : 1,
        state: "sit", t: 0, dur: 1.2 + Math.random() * 2.2, targetH: h, climbDir: 1,
        animT: Math.random() * 2, fromG: tx, toG: tx, kind,
      });
    }
    return out;
  }
  function sceneSqSet(s, state, dur) { s.state = state; s.t = 0; s.dur = dur || 0; }
  function sceneSqStartClimb(s, targetH) {
    s.targetH = Math.max(0, Math.min(s.maxH, targetH));
    s.climbDir = s.targetH >= s.h ? 1 : -1;
    sceneSqSet(s, "climb", 0);
  }
  function updateSceneSquirrel(s, dt) {
    s.t += dt;
    s.animT += dt;
    if (s.state === "sit") {
      if (s.t >= s.dur) {
        const r = Math.random();
        if (r < 0.42) sceneSqStartClimb(s, 10 + Math.random() * Math.max(4, s.maxH - 14));
        else if (r < 0.72) sceneSqStartClimb(s, 0);
        else if (r < 0.86) sceneSqSet(s, "nut", 1.0 + Math.random() * 0.5);
        else sceneSqSet(s, "sit", 1.4 + Math.random() * 2.4);
      }
      return;
    }
    if (s.state === "climb") {
      const ph = s.t % 0.38;
      if (ph < 0.21) s.h += s.climbDir * 52 * dt;
      if ((s.climbDir > 0 && s.h >= s.targetH) || (s.climbDir < 0 && s.h <= s.targetH)) s.h = s.targetH;
      if (Math.abs(s.h - s.targetH) <= 0.001) {
        s.h = s.targetH;
        if (s.targetH > 0) sceneSqSet(s, "sit", 1.4 + Math.random() * 2.6);
        else {
          s.gx = s.tree.x + (Math.random() * 16 - 8);
          s.dir = s.tree.dir;
          sceneSqSet(s, "sitGround", 0.7 + Math.random() * 1.2);
        }
      }
      return;
    }
    if (s.state === "nut") {
      if (s.t >= s.dur) sceneSqSet(s, "sit", 1.2 + Math.random() * 2.0);
      return;
    }
    if (s.state === "hop") {
      const k = s.dur > 0 ? Math.min(1, s.t / s.dur) : 1;
      s.gx = s.fromG + (s.toG - s.fromG) * k;
      if (k >= 1) { s.gx = s.toG; sceneSqSet(s, "sitGround", 0.8 + Math.random() * 1.2); }
      return;
    }
    if (s.state === "sitGround") {
      if (s.t >= s.dur) {
        if (Math.random() < 0.62) { sceneSqStartClimb(s, 12 + Math.random() * Math.max(4, s.maxH - 16)); return; }
        const tx = Math.max(6, Math.min(SW - 6, s.tree.x + (Math.random() * 44 - 22)));
        s.fromG = s.gx; s.toG = tx; s.dir = tx >= s.gx ? 1 : -1;
        sceneSqSet(s, "hop", 0.5 + Math.random() * 0.25);
      }
    }
  }
  function drawSceneSquirrel(s) {
    if (!squirrelSheet) return;
    const S = SCALE;
    const meta = faunaDef("squirrel");
    const onTree = s.state !== "sitGround" && s.state !== "hop";
    const clipKey = s.state === "climb" ? "climb" : s.state === "nut" ? "nut" : s.state === "hop" ? "hop" : "sit";
    const clip = meta.clips[clipKey] || meta.clips.sit;
    const count = Math.max(1, clip.count || 1);
    const idx = (clip.start || 0) + (Math.floor((s.animT * 1000) / Math.max(40, clip.ms || 200)) % count);
    let px, py, dir = s.dir;
    if (onTree) {
      px = s.tree.x + (s.tree.dir < 0 ? -1.5 : 1.5);
      py = s.tree.baseY - s.h;
      dir = s.tree.dir;
    } else {
      px = s.gx;
      const k = s.state === "hop" ? Math.min(1, s.t / Math.max(0.01, s.dur)) : 0;
      py = s.tree.baseY - Math.sin(k * Math.PI) * 7;
      ctx.save();
      ctx.fillStyle = "rgba(24, 36, 20, 0.26)";
      ctx.fillRect(Math.round((s.gx - 6) * S), Math.round((s.tree.baseY - 1) * S), Math.round(12 * S), Math.max(1, Math.round(2 * S)));
      ctx.restore();
    }
    drawFaunaSprite(squirrelSheet, meta, idx, px, py, dir, 1);
  }
  function makeBirds(kind, meta) {
    const pals = kind === "meadow"
      ? [{ body: "#8a6a4a", belly: "#e8dcc4", head: "#5a4230", beak: "#e8a23a" }, { body: "#7a5c3e", belly: "#f0e2c8", head: "#4a3424", beak: "#d9902e" }, { body: "#6f7f96", belly: "#e9eef2", head: "#3e4a60", beak: "#e8a23a" }]
      : [{ body: "#6a5a4c", belly: "#c8bca8", head: "#42362c", beak: "#d99a3a" }, { body: "#5e5044", belly: "#b8ac98", head: "#3a2e24", beak: "#cf8c30" }];
    const base = kind === "meadow" ? [[168, 286], [452, 306], [540, 276]] : (meta.birds || []).map((p) => Array.isArray(p) ? p : [p.x, p.y]);
    const list = [];
    for (let i = 0; i < base.length; i++) {
      const x = Number(base[i][0]) || 200, y = Number(base[i][1]) || 290;
      list.push({
        i, x, y, homeX: x, homeY: y, dir: Math.random() < 0.5 ? -1 : 1,
        state: "peck", t: Math.random() * 1.5, dur: 0.7 + Math.random() * 1.5,
        fromX: x, toX: x, fromY: y, toY: y, hopLift: 0, kind,
        pal: pals[i % pals.length], phase: Math.random() * 6.28,
      });
    }
    return list;
  }
  function birdSet(b, state, dur) { b.state = state; b.t = 0; b.dur = dur; }
  function updateBird(b, dt, bounds) {
    b.t += dt;
    if (b.state === "peck" || b.state === "look") {
      if (b.t >= b.dur) {
        const r = Math.random();
        const x0 = bounds ? bounds.x0 : 30, x1 = bounds ? bounds.x1 : SW - 30;
        const y0 = bounds ? bounds.y0 : 268, y1 = bounds ? bounds.y1 : 332;
        if (r < 0.52) {
          let tx = b.x + (Math.random() * 26 + 8) * (Math.random() < 0.5 ? -1 : 1);
          if (tx < x0 || tx > x1) tx = b.x - (tx - b.x);
          tx = Math.max(x0, Math.min(x1, tx));
          const ty = Math.max(y0, Math.min(y1, b.y + (Math.random() * 10 - 5)));
          b.fromX = b.x; b.fromY = b.y; b.toX = tx; b.toY = ty;
          b.dir = tx >= b.x ? 1 : -1; b.hopLift = 5;
          birdSet(b, "hop", 0.3 + Math.random() * 0.08);
        } else if (r < 0.64) {
          let tx = b.x + (24 + Math.random() * 30) * (Math.random() < 0.5 ? -1 : 1);
          if (tx < x0 || tx > x1) tx = b.x - (tx - b.x) * 0.8;
          tx = Math.max(x0, Math.min(x1, tx));
          const ty = Math.max(y0, Math.min(y1, b.y + (Math.random() * 14 - 7)));
          b.fromX = b.x; b.fromY = b.y; b.toX = tx; b.toY = ty;
          b.dir = tx >= b.x ? 1 : -1; b.hopLift = 9;
          birdSet(b, "fly", 0.42 + Math.random() * 0.12);
        } else birdSet(b, Math.random() < 0.5 ? "look" : "peck", 0.45 + Math.random() * 0.9);
      }
      return;
    }
    if (b.state === "hop" || b.state === "fly") {
      const k = Math.min(1, b.t / b.dur);
      b.x = b.fromX + (b.toX - b.fromX) * k;
      b.y = b.fromY + (b.toY - b.fromY) * k - Math.sin(k * Math.PI) * b.hopLift;
      if (k >= 1) { b.x = b.toX; b.y = b.toY; birdSet(b, "peck", 0.6 + Math.random() * 1.4); }
    }
  }
  function drawSceneBird(b) {
    const S = SCALE;
    const px = Math.round(b.x), py = Math.round(b.y);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const R = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      const rx = b.dir >= 0 ? px + dx : px - dx - w;
      ctx.fillRect(Math.round(rx * S), Math.round((py + dy) * S), Math.max(1, Math.round(w * S)), Math.max(1, Math.round(h * S)));
    };
    const flying = b.state === "fly";
    const peckK = b.state === "peck" ? (0.5 + 0.5 * Math.sin(b.t * 9 + b.phase)) : 0;
    ctx.fillStyle = "rgba(20, 30, 18, 0.22)";
    ctx.fillRect(Math.round((b.x - 2.5) * S), Math.round((b.y - 0.5) * S), Math.round(5 * S), Math.max(1, Math.round(1.2 * S)));
    if (flying) {
      const up = Math.sin(b.t * 34) > 0;
      R(-7, -4.5, 3, 1.6, b.pal.head);
      R(-4, -5, 4, 2, b.pal.body);
      R(-5, up ? -8 : -2.6, 4, 2, b.pal.head);
      R(0, -4, 4, 3, b.pal.body);
      R(1, -3, 2, 1.6, b.pal.belly);
      R(4, -5, 2, 2, b.pal.head);
      R(6, -4.4, 1.8, 1.2, b.pal.beak);
    } else {
      R(-5, -3, 2, 1.4, b.pal.head);
      R(-3, -3, 5, 3, b.pal.body);
      R(-2, -2, 3, 1.6, b.pal.belly);
      const hx = 1.6, hy = -4.6 + peckK * 1.6;
      R(hx, hy, 2.6, 2.4, b.pal.head);
      R(hx + (peckK > 0.4 ? 1.4 : 0.8), hy + 0.6 + peckK * 1.4, 1.8, 1.2, b.pal.beak);
      R(hx + 0.6, hy + 0.4, 0.9, 0.9, "#1c1610");
      R(-1, -0.8, 0.8, 1.8, b.pal.beak);
      R(1, -0.8, 0.8, 1.8, b.pal.beak);
    }
    ctx.restore();
  }

  /* ---------- fallende Blätter vom großen Baum ---------- */
  const LEAF_COLS = ["#c98a3a", "#d9a441", "#b4762f", "#a86a2c"];
  function updateLeaves(life, dt) {
    const L = life.meta.leaf || MEADOW_META_DEFAULT.leaf;
    life.leafT -= dt;
    if (life.leafT <= 0 && life.leaves.length < 4) {
      life.leafT = 2.4 + Math.random() * 2.6;
      const a = Math.random() * Math.PI * 2;
      const rr = 0.35 + Math.random() * 0.6;
      const sx = L.x + Math.cos(a) * L.rx * rr;
      const sy = L.y + Math.sin(a) * L.ry * rr + 12;
      const landY = Math.max(sy + 26, Math.min(262, 198 + Math.random() * 58));
      life.leaves.push({
        x: sx, y: sy, sx, landY, t: 0, life: 0, landed: false, landT: 1.6 + Math.random() * 0.8,
        swayAmp: 5 + Math.random() * 7, swayHz: 1.1 + Math.random() * 0.7, phase: Math.random() * 6.28,
        fall: 15 + Math.random() * 8, drift: 4 + Math.random() * 8, col: LEAF_COLS[(Math.random() * LEAF_COLS.length) | 0],
      });
    }
    for (let i = life.leaves.length - 1; i >= 0; i--) {
      const lf = life.leaves[i];
      lf.t += dt;
      if (!lf.landed) {
        lf.y += lf.fall * dt;
        lf.x = lf.sx + Math.sin(lf.t * lf.swayHz + lf.phase) * lf.swayAmp + lf.drift * lf.t;
        if (lf.y >= lf.landY) { lf.y = lf.landY; lf.landed = true; lf.t = 0; }
      } else {
        lf.life += dt;
        if (lf.life >= lf.landT) life.leaves.splice(i, 1);
      }
    }
  }
  function drawLeaves(life) {
    if (!life.leaves.length) return;
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const lf of life.leaves) {
      const x = lf.x, y = lf.y;
      if (lf.landed) {
        ctx.globalAlpha = Math.max(0, 1 - lf.life / lf.landT) * 0.85;
        ctx.fillStyle = "rgba(20, 30, 18, 0.2)";
        ctx.fillRect(Math.round((x - 1) * S), Math.round((y + 0.6) * S), Math.round(3.8 * S), Math.max(1, Math.round(1 * S)));
        ctx.fillStyle = lf.col;
        ctx.fillRect(Math.round((x - 1.5) * S), Math.round((y - 1) * S), Math.round(3.4 * S), Math.round(1.6 * S));
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = lf.col;
      if (Math.sin(lf.t * 5 + lf.phase) > 0) ctx.fillRect(Math.round(x * S), Math.round(y * S), Math.round(2.6 * S), Math.round(2 * S));
      else ctx.fillRect(Math.round((x - 1) * S), Math.round(y * S), Math.round(3.4 * S), Math.max(1, Math.round(1.2 * S)));
      ctx.fillStyle = "#f0c060";
      ctx.fillRect(Math.round(x * S), Math.round(y * S), Math.max(1, Math.round(1 * S)), Math.max(1, Math.round(1 * S)));
    }
    ctx.restore();
  }

  /* ---------- kleine Holzplaketten für Wegweiser & Angel-Schild (nur bei Hover/Druck) ---------- */
  function drawTinyPlaque(text, cx, y, arrowDown) {
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.font = "bold " + Math.round(7 * S) + "px ui-monospace, Menlo, Consolas, monospace";
    const tw = ctx.measureText(text).width / S;
    const w = Math.ceil(tw) + 12, h = 15;
    const bx = Math.max(4, Math.min(SW - w - 4, Math.round(cx - w / 2)));
    const by = Math.max(5, Math.round(y));
    ctx.fillStyle = "rgba(16, 12, 8, 0.35)";
    ctx.fillRect(Math.round((bx + 1.5) * S), Math.round((by + 2) * S), w * S, h * S);
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(Math.round((bx - 1) * S), Math.round((by - 1) * S), (w + 2) * S, (h + 2) * S);
    ctx.fillStyle = "#c39a64";
    ctx.fillRect(Math.round(bx * S), Math.round(by * S), w * S, h * S);
    ctx.fillStyle = "#dcb680";
    ctx.fillRect(Math.round(bx * S), Math.round(by * S), w * S, S);
    ctx.fillStyle = "#8a6540";
    ctx.fillRect(Math.round(bx * S), Math.round((by + h - 1) * S), w * S, S);
    ctx.fillStyle = "#eef6fb";
    ctx.fillRect(Math.round((bx + 2) * S), Math.round((by - 2) * S), Math.round((w - 4) * S), 2 * S);
    ctx.fillStyle = "#ffffff";
    for (let k = 2; k < w - 4; k += 5) ctx.fillRect(Math.round((bx + 2 + k) * S), Math.round((by - 2) * S), 3 * S, S);
    if (arrowDown) {
      ctx.fillStyle = "#3a2a1c";
      ctx.beginPath();
      ctx.moveTo(Math.round((bx + w / 2) * S), Math.round((by + h + 7) * S));
      ctx.lineTo(Math.round((bx + w / 2 - 5) * S), Math.round((by + h + 1) * S));
      ctx.lineTo(Math.round((bx + w / 2 + 5) * S), Math.round((by + h + 1) * S));
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#2e2013";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, Math.round((bx + w / 2) * S), Math.round((by + h / 2 + 0.5) * S));
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.restore();
    return { x: bx, y: by, w, h };
  }
  function meadowSignTipFor(dir) {
    if (!dir) return null;
    const meta = ensureMeadowLife().meta;
    const p = meta.posts[dir];
    if (!p) return null;
    let text = String(p.text || "");
    if ((dir === "north" || dir === "south") && !/gesperrt/i.test(text)) text += " – gesperrt";
    const S = SCALE;
    ctx.save();
    ctx.font = "bold " + Math.round(7 * S) + "px ui-monospace, Menlo, Consolas, monospace";
    const tw = ctx.measureText(text).width / S;
    ctx.restore();
    const w = Math.ceil(tw) + 12, h = 15;
    const x = Math.max(4, Math.min(SW - w - 4, Math.round(p.x - w / 2)));
    const y = Math.max(5, Math.round(p.y - 59));
    return { dir, text, px: p.x, py: p.y, x, y, w, h };
  }
  function meadowHoverSignSnapshot() {
    const info = meadowSignTipFor(meadowSignHover);
    return { hover: meadowSignHover, text: info ? info.text : null, x: info ? info.x : 0, y: info ? info.y : 0, w: info ? info.w : 0, h: info ? info.h : 0 };
  }
  function drawMeadowSignTip() {
    if (!meadowSignHover) return;
    const info = meadowSignTipFor(meadowSignHover);
    if (!info) return;
    // drawTinyPlaque setzt cx/y selbst; hier direkt zeichnen, damit Position = Rechteck aus dem Hook ist
    drawTinyPlaqueAt(info.text, info.x, info.y);
  }
  function drawTinyPlaqueAt(text, bx, by) {
    const S = SCALE;
    const w = Math.ceil(measurePlaqueText(text)) + 12, h = 15;
    drawTinyPlaque(text, bx + w / 2, by, false);
  }
  /* Runde 46: Hover-Plaketten für die Wildfahrtlichtung (Tier wählen, Run starten, Zur Brunnenwiese) */
  function wildSignTipFor(dir) {
    if (!dir) return null;
    const meta = ensureWildLife().meta;
    const p = meta.posts && meta.posts[dir];
    if (!p) return null;
    const text = String(p.text || "");
    const w = Math.ceil(measurePlaqueText(text)) + 12, h = 15;
    const x = Math.max(4, Math.min(SW - w - 4, Math.round(p.x - w / 2)));
    const topY = Number.isFinite(p.topY) ? p.topY : p.y - 34;
    const y = Math.max(5, Math.round(topY - 20));
    return { dir, text, px: p.x, py: topY, x, y, w, h };
  }
  function wildHoverSignSnapshot() {
    const info = wildSignTipFor(wildSignHover);
    return { hover: wildSignHover, text: info ? info.text : null, x: info ? info.x : 0, y: info ? info.y : 0, w: info ? info.w : 0, h: info ? info.h : 0 };
  }
  function drawWildSignTip() {
    if (!wildSignHover) return;
    const info = wildSignTipFor(wildSignHover);
    if (!info) return;
    drawTinyPlaqueAt(info.text, info.x, info.y);
  }
  function measurePlaqueText(text) {
    const S = SCALE;
    ctx.save();
    ctx.font = "bold " + Math.round(7 * S) + "px ui-monospace, Menlo, Consolas, monospace";
    const w = ctx.measureText(text).width / S;
    ctx.restore();
    return w;
  }
  function angelnTipInfo() {
    const meta = ensureMeadowLife().meta;
    const s = meta.angelnSign;
    const text = "Angeln – im Bau (Under Construction)";
    const w = Math.ceil(measurePlaqueText(text)) + 12, h = 15;
    const x = Math.max(4, Math.min(SW - w - 4, Math.round(s.x - w / 2)));
    const y = Math.max(5, Math.round(s.y - 40));
    return { x, y, w, h, text, sx: s.x, sy: s.y };
  }
  function drawAngelnTip() {
    if (!angelnHovered) return;
    const info = angelnTipInfo();
    drawTinyPlaqueAt(info.text, info.x, info.y);
  }
  function angelnHitTest(pt) {
    const meta = ensureMeadowLife().meta;
    const s = meta.angelnSign;
    return Math.abs(pt.x - s.x) <= 26 && Math.abs(pt.y - s.y) <= 20;
  }

  /* ---------- Lebenszustände anlegen ---------- */
  function ensureMeadowLife() {
    if (meadowLife) return meadowLife;
    const meta = meadowMeta();
    const spots = frogLandSpots(meta);
    const frogs = [];
    for (let i = 0; i < 3; i++) {
      frogs.push({
        i, state: "hidden", x: meta.water.cx, y: meta.water.cy, fromX: 0, fromY: 0, toX: 0, toY: 0,
        t: 0, dur: 0, air: false, visible: false, facing: i % 2 ? 1 : -1, spot: -1,
        hiddenT: 0.7 + i * 1.25 + Math.random() * 1.2, sitT: 0, hopsLeft: 0, phase: Math.random() * 6.28,
        arc: 18, alertT: 0, pendingScare: false,
      });
    }
    const life = {
      meta, clouds: makeClouds("meadow"), frogs, frogSpots: spots, splashes: [],
      squirrels: makeSceneSquirrels(meta.squirrelTrees, "meadow"),
      birds: makeBirds("meadow", meta), birdBounds: { x0: 96, x1: 574, y0: 280, y1: 334 },
      leaves: [], leafT: 1.4 + Math.random() * 1.6,
    };
    buildStreamPath(life, meta);
    meadowLife = life;
    return life;
  }
  function ensureWildLife() {
    if (wildLife) return wildLife;
    const meta = wildMeta();
    wildLife = {
      meta, clouds: makeClouds("wild"), squirrels: makeSceneSquirrels(meta.squirrelTrees, "wild"),
      birds: makeBirds("wild", meta), birdBounds: { x0: 60, x1: 590, y0: 276, y1: 318 },
    };
    return wildLife;
  }
  function updateWildLife(dt) {
    const life = ensureWildLife();
    updateClouds(life.clouds, dt);
    for (const s of life.squirrels) updateSceneSquirrel(s, dt);
    for (const b of life.birds) updateBird(b, dt, life.birdBounds);
  }
  async function loadRound45Assets() {
    try {
      const res = await fetch(BASE + "sign-tablets.json", { cache: "no-store" });
      tabletDefs = res.ok ? await res.json() : null;
    } catch (err) { tabletDefs = null; }
    await Promise.all(["city", "wild", "mine"].map(async (kind) => {
      const fb = TABLET_FALLBACK[kind];
      const d = (tabletDefs && tabletDefs[kind]) || fb;
      tabletImgs[kind] = await loadImage(BASE + (d.src || fb.src)).catch(() => null);
    }));
    try {
      const res = await fetch(BASE + "meadow-meta.json", { cache: "no-store" });
      meadowMetaRaw = res.ok ? await res.json() : null;
    } catch (err) { meadowMetaRaw = null; }
    try {
      const res = await fetch(BASE + "wild-meta.json", { cache: "no-store" });
      wildMetaRaw = res.ok ? await res.json() : null;
    } catch (err) { wildMetaRaw = null; }
    meadowLife = null;
    wildLife = null;
  }

  function drawMeadowWater() {
    const S = SCALE, t = elapsed;
    const life = ensureMeadowLife();
    const W = life.meta.water;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.7;
    // Glanzstreifen auf der Wasserfläche
    for (let i = 0; i < 7; i++) {
      const wx = W.cx - W.rx * 0.72 + ((i * 13 + t * (5 + (i % 3) * 2)) % (W.rx * 1.44));
      const wy = W.cy - 9 + (i % 4) * (W.ry * 0.18) + Math.sin(t * 1.3 + i) * 0.8;
      ctx.fillStyle = i % 2 ? "#c4ebf4" : "#a9dceb";
      ctx.fillRect(Math.round(wx * S), Math.round(wy * S), Math.round((4 + (i % 3) * 2) * S), Math.round(1 * S));
    }
    // Laufstriche des Baches entlang des Flusslaufs (Quelle → Becken)
    for (let i = 0; i < 10; i++) {
      const t0 = (t * 0.11 + i / 10) % 1;
      const a = streamPoint(life, t0);
      const b = streamPoint(life, Math.min(1, t0 + 0.045));
      ctx.strokeStyle = i % 2 ? "#e6f7fb" : "#b9e6f2";
      ctx.lineWidth = Math.max(1, S * 0.55);
      ctx.beginPath();
      ctx.moveTo(a[0] * S, (a[1] - 1) * S);
      ctx.lineTo(b[0] * S, (b[1] - 1) * S);
      ctx.stroke();
    }
    // Gischt, die vom Einlauf in das Becken wandert
    const inf = life.meta.inflow;
    const dirx = W.cx - inf[0], diry = W.cy - inf[1];
    const dl = Math.max(1, Math.hypot(dirx, diry));
    for (let i = 0; i < 5; i++) {
      const ph = (t * (0.55 + i * 0.08) + i * 0.23) % 1;
      const dist = 1 + ph * 15;
      const bx = inf[0] + (dirx / dl) * dist + Math.sin(i * 2.1 + t * 1.7) * 2.4;
      const by = inf[1] + (diry / dl) * dist * 0.7 + Math.cos(i * 1.7 + t * 1.3) * 1.2;
      ctx.globalAlpha = (1 - ph) * 0.85;
      ctx.fillStyle = i % 2 ? "#f4fcff" : "#cfedf6";
      const sz = i % 2 ? 2.2 : 1.6;
      ctx.fillRect(Math.round(bx * S), Math.round(by * S), Math.round(sz * S), Math.round(sz * S));
    }
    ctx.restore();
  }
  function drawMeadowFish() {
    if (meadowClock < MEADOW_FISH_DELAY) return;
    const S = SCALE, t = elapsed;
    const W = ensureMeadowLife().meta.water;
    const kx = W.rx / 54, ky = W.ry / 17;
    const fishies = [
      { rx: 28, ry: 7, sp: 0.65, ph: 0.3, col: "#f08a3a", col2: "#c45f24", len: 9 },
      { rx: 34, ry: 5.5, sp: 0.52, ph: 2.1, col: "#f6e6cf", col2: "#d9573a", len: 8 },
      { rx: 22, ry: 8.5, sp: 0.8, ph: 4.0, col: "#e8b84a", col2: "#b07a28", len: 7 },
      { rx: 38, ry: 4.5, sp: 0.44, ph: 5.2, col: "#f2a45a", col2: "#d06a2e", len: 8.5 },
    ];
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const f of fishies) {
      const a = t * f.sp + f.ph;
      const fx = W.cx + Math.cos(a) * f.rx * kx;
      const fy = W.cy + Math.sin(a) * f.ry * ky * 0.9;
      const dir = -Math.sin(a) >= 0 ? 1 : -1;
      const depth = Math.sin(a);
      ctx.globalAlpha = depth > 0.1 ? 0.92 : 0.55;
      const R2 = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round((fx + dx * dir) * S), Math.round((fy + dy) * S), Math.max(1, Math.round(w * S)), Math.max(1, Math.round(h * S))); };
      R2(-f.len * 0.5 - 3, -1.5, 3, 3, f.col2);
      R2(-f.len * 0.5 - 4, -2.5, 2, 1.4, f.col2);
      R2(-f.len * 0.5 - 4, 1.1, 2, 1.4, f.col2);
      R2(-f.len * 0.5, -2, f.len, 4, f.col);
      R2(-f.len * 0.5 + 1, -2, f.len - 2, 1.2, "#ffe2b0");
      R2(f.len * 0.5 - 2, -1, 2, 2, f.col2);
      R2(f.len * 0.5 - 1.4, -1.2, 1, 1, "#1f1a14");
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const a = t * 0.6 + i * 2.3;
      const rx = W.cx + Math.cos(a) * 30 * kx, ry = W.cy - 1 + Math.sin(a) * 6 * ky;
      const k = (t * 0.5 + i * 0.37) % 1;
      ctx.globalAlpha = (1 - k) * 0.55;
      ctx.strokeStyle = "#c4ebf4";
      ctx.lineWidth = Math.max(1, S * 0.5);
      ctx.beginPath();
      ctx.ellipse(rx * S, ry * S, (3 + k * 7) * S, (1 + k * 2.4) * S, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawMeadowFrog(x, y, squash, air, facing, croak) {
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const R2 = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round((x + dx) * S), Math.round((y + dy) * S), Math.max(1, Math.round(w * S)), Math.max(1, Math.round(h * S)));
    };
    const body = "#58a844", bodyD = "#3a7a37", belly = "#c6df86";
    if (!air) R2(-8, 0, 16, 2, "rgba(30, 50, 20, 0.28)");
    if (air) { R2(-9, -2, 4, 3, bodyD); R2(5, -2, 4, 3, bodyD); R2(-11, -1, 3, 2, body); R2(8, -1, 3, 2, body); }
    else if (squash > 0.2) { R2(-10, -2, 5, 3, bodyD); R2(5, -2, 5, 3, bodyD); }
    else { R2(-8, -3, 3, 4, bodyD); R2(5, -3, 3, 4, bodyD); }
    const bh = air ? 5 : Math.round(5 + squash * 2);
    R2(-6, -bh - 1, 12, bh + 1, body);
    R2(-6, -bh - 1, 12, 2, "#78c25c");
    R2(-4, -3, 8, 2, belly);
    R2(-2, -bh, 2, 2, "#2f6a31");
    const hx = facing >= 0 ? 4 : -10;
    R2(hx, -bh - 4, 6, 4, body);
    R2(hx + 1, -bh - 6, 2, 2, body);
    R2(hx + 4, -bh - 6, 2, 2, body);
    R2(hx + 1, -bh - 6, 1, 1, "#f6f4dc");
    R2(hx + 4, -bh - 6, 1, 1, "#f6f4dc");
    R2(hx + 1, -bh - 5, 1, 1, "#1f2a18");
    R2(hx + 4, -bh - 5, 1, 1, "#1f2a18");
    if (croak > 0.05) R2(hx + 2, -bh - 1, 4, Math.round(1 + croak * 3), "#d9e8a0");
    else R2(hx + 2, -bh - 1, 3, 1, "#2f5a2f");
    R2(-5, -2, 2, 3, bodyD);
    R2(3, -2, 2, 3, bodyD);
    ctx.restore();
  }
  function drawMeadowButterflies() {
    const S = SCALE, t = elapsed;
    const spots = [[148, 286], [330, 338], [566, 246]];
    const cols = [["#fff0f4", "#f6a8c2"], ["#ffe27a", "#f0b046"], ["#dfeaff", "#9fc4ee"]];
    for (let i = 0; i < 3; i++) {
      const bx = spots[i][0] + Math.sin(t * 0.7 + i * 2.1) * 14 + Math.sin(t * 1.9 + i) * 4;
      const by = spots[i][1] - 12 + Math.cos(t * 0.9 + i * 1.3) * 7 + Math.sin(t * 2.6 + i) * 2;
      const flap = Math.sin(t * 16 + i * 2) > 0;
      const fw = Math.max(1, Math.round((flap ? 2.6 : 1.4) * S));
      ctx.fillStyle = cols[i][0];
      ctx.fillRect(Math.round((bx - (flap ? 3 : 1.6)) * S), Math.round(by * S), fw, Math.max(1, Math.round(2.2 * S)));
      ctx.fillRect(Math.round((bx + 0.6) * S), Math.round(by * S), fw, Math.max(1, Math.round(2.2 * S)));
      ctx.fillStyle = "#3a2a1c";
      ctx.fillRect(Math.round(bx * S), Math.round(by * S), Math.max(1, Math.round(S * 0.5)), Math.max(1, Math.round(2.4 * S)));
    }
  }
  function drawMeadow() {
    if (!meadowBgImg) return;
    const life = ensureMeadowLife();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(meadowBgImg, 0, 0, CW, CH);
    drawSceneClouds("meadow");
    drawMeadowWater();
    drawMeadowFish();
    // Runde 45: Eichhörnchen an den Bäumen, Frösche am Brunnen (Sprung aus dem Wasser, Flucht bei Klick)
    for (const s of life.squirrels) drawSceneSquirrel(s);
    drawMeadowSplashes(life);
    for (const f of life.frogs) drawFrog(f);
    drawLeaves(life);
    for (const b of life.birds) drawSceneBird(b);
    drawMeadowButterflies();
    drawMeadowSignTip();
    drawAngelnTip();
  }
  function updateMeadow(dt) {
    meadowClock += Math.max(0, Number(dt) || 0);
    if (meadowHintT > 0) {
      meadowHintT = Math.max(0, meadowHintT - dt);
      if (meadowHintT <= 0) { meadowHint = ""; updateMeadowUi(); }
    }
    const life = ensureMeadowLife();
    updateClouds(life.clouds, dt);
    for (const f of life.frogs) updateFrog(life, f, dt);
    for (const s of life.squirrels) updateSceneSquirrel(s, dt);
    for (const b of life.birds) updateBird(b, dt, life.birdBounds);
    updateLeaves(life, dt);
    for (let i = life.splashes.length - 1; i >= 0; i--) {
      const sp = life.splashes[i];
      sp.t += dt;
      if (sp.t >= sp.life) life.splashes.splice(i, 1);
    }
  }

  // Runde 41: Wildfahrtlichtung – 2,5D-Welt mit Feuer, Tier und Pfadeingang
  function drawWildFire() {
    const S = SCALE;
    const fire = ensureWildLife().meta.fire;
    const fx = fire.x, fy = fire.y;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const g = ctx.createRadialGradient(fx * S, (fy - 8) * S, 4 * S, fx * S, (fy - 8) * S, 58 * S);
    g.addColorStop(0, "rgba(255, 190, 100, 0.4)");
    g.addColorStop(0.5, "rgba(255, 160, 70, 0.16)");
    g.addColorStop(1, "rgba(255, 150, 60, 0)");
    ctx.fillStyle = g;
    ctx.fillRect((fx - 62) * S, (fy - 64) * S, 124 * S, 112 * S);
    const t = elapsed;
    const flames = [
      { dx: 0, w: 13, h: 17, col: "#d95728", ph: 0 },
      { dx: -5, w: 8, h: 12, col: "#ef7f2c", ph: 1.7 },
      { dx: 5, w: 8, h: 13, col: "#ef7f2c", ph: 3.1 },
      { dx: 0, w: 8, h: 11, col: "#ffd052", ph: 0.8 },
      { dx: -1, w: 4, h: 7, col: "#fff2b0", ph: 2.4 },
    ];
    for (const f of flames) {
      const bounce = Math.sin(t * 7.4 + f.ph) * 2;
      const sway = Math.round(Math.sin(t * 5.2 + f.ph) * 1.6);
      const h = Math.max(3, Math.round(f.h + bounce));
      const w = Math.round(f.w * S);
      const px = Math.round((fx + f.dx + sway) * S), py = Math.round((fy - h) * S);
      ctx.fillStyle = f.col;
      ctx.fillRect(px - Math.round(w / 2), py, w, Math.round(h * S));
      ctx.fillRect(px - Math.round(w / 4), py - Math.round(3 * S), Math.round(w / 2), Math.round(3 * S));
    }
    for (let i = 0; i < 7; i++) {
      const k = (t * (0.35 + i * 0.035) + i * 0.37) % 1;
      const ex = fx + Math.sin(t * 1.3 + i * 2.1) * 8 + (i - 3) * 1.9;
      const ey = fy - 11 - k * 40;
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.fillStyle = i % 2 ? "#ffb347" : "#ffe07a";
      const sz = (i % 3 === 0 ? 2 : 1.5) * S;
      ctx.fillRect(Math.round(ex * S), Math.round(ey * S), sz, sz);
    }
    ctx.restore();
  }

  function drawWild() {
    if (!wildBgImg) return;
    const life = ensureWildLife();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(wildBgImg, 0, 0, CW, CH);
    drawSceneClouds("wild");
    for (const s of life.squirrels) drawSceneSquirrel(s);
    drawWildFire();
    for (const b of life.birds) drawSceneBird(b);
    // Runde 46: Genau ein Tier wartet am Feuer – das Lieblingstier aus dem Rathaus (sonst der Run-Pick)
    const pet = favoriteCompanion();
    if (pet && manifest) {
      const meta = metaOf(pet);
      if (meta) {
        const x = life.meta.pet.x, y = life.meta.pet.y;
        const idle = meta.idle || { start: 0, count: 1, ms: 200 };
        const frame = idle.start + (Math.floor((elapsed * 1000) / Math.max(1, idle.ms)) % Math.max(1, idle.count));
        drawShadow(ctx, x + 2, y, meta.shadowW, SCALE);
        drawFrame(ctx, animalSheet(pet), meta, frame, x, y, 1, SCALE);
        const gl = equippedGear(pet);
        if (gl.length) drawGearAt(ctx, pet, gl, x, y, 1, SCALE);
      }
    }
    drawWildSignTip();
  }

  function drawFarm() {
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0, CW, CH);
    drawFarBirds(); // Runde 21: weit entfernte V-Schwärme nur als schwarze Punkte im Himmel (hinter Bäumen)
    drawGroundLayer(); // Runde 16: Wege, Hofflächen und Schatten wandern mit den Gebäuden
    drawLanternPools(); // Runde 43: Bodenlicht liegt auf der Erde und wird von Häusern/Gegenständen verdeckt
    drawClouds();
    drawPuddles(); // Runde 15: Pfützen liegen auf der Wiese und wandern ab und zu
    for (const it of sceneItems) { const sd = sceneDecoDef(it.id); if (sd && sd.flat) drawSceneItem(it); } // Runde 22: Schneeflecken
    drawHareHoles(); // Runde 19: Hasenlöcher im Boden
    // Runde 32: Die dynamische Gehege-Umrandung liegt hinter Gehege und Tieren, damit nur der Rand außen sichtbar bleibt.
    if (penHovered && penInfo && !overlayQuiet()) drawPenHoverGlow();
    // depth-sorted world: props and animals share the same ground line, so animals pass
    // in front of or behind houses, shed, trough and lanterns correctly
    const held = draggedAnimal();
    const items = [];
    const AS = SCALE * FARM_SCALE; // Runde 43: Tiere auf der Farm werden mit skaliert (Hasen nicht)
    for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id)) items.push({ y: a.y, kind: "animal", a });
    for (const p of props) {
      items.push({ y: p.baseY - 0.01, kind: "prop", p });
      // Runde 43: Der Lampenschein wird an der Basislinie der Laterne tiefensortiert –
      // alles, was vor der Laterne steht (größeres y), verdeckt den Halo danach wieder.
      if (p.light && !p.hidden) items.push({ y: p.baseY - 0.005, kind: "lampHalo", p });
    }
    if (mailboxImg && mailboxDef()) items.push({ y: mailboxDef().baseY - 0.02, kind: "mailbox" });
    for (const h of hares) items.push({ y: h.y + 0.2, kind: "hare", h });
    for (const g of grass) items.push({ y: g.y, kind: "grass", g });
    for (const d of placedDecos) items.push({ y: d.y + 0.01, kind: "deco", d });
    for (const it of sceneItems) { const sd = sceneDecoDef(it.id); if (sd && !sd.flat) items.push({ y: it.y - 0.02, kind: "sceneItem", it }); }
    if (penInfo && penBackImg && penFrontImg) {
      // Runde 12: Stallgehege – Rückwand hinter den Gehegetieren, Frontzaun mit Tor davor
      items.push({ y: penInfo.backY, kind: "penBack" });
      for (const a of animals) if (inPen(a.id) && penShown(a.id)) items.push({ y: a.y, kind: "animal", a });
      items.push({ y: penInfo.baseY - 0.02, kind: "penFront" });
    }
    items.sort((u, v) => u.y - v.y);
    for (const it of items) {
      if (it.kind === "mailbox") {
        drawMailbox();
        continue;
      }
      if (it.kind === "prop") {
        drawProp(it.p);
        continue;
      }
      if (it.kind === "lampHalo") {
        drawLampHalo(it.p);
        continue;
      }
      if (it.kind === "hare") {
        drawHare(it.h);
        continue;
      }
      if (it.kind === "grass") {
        drawGrassClump(it.g);
        continue;
      }
      if (it.kind === "deco") {
        drawDeco(it.d);
        continue;
      }
      if (it.kind === "sceneItem") {
        drawSceneItem(it.it);
        continue;
      }
      if (it.kind === "penBack" || it.kind === "penFront") {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(it.kind === "penBack" ? penBackImg : penFrontImg, penInfo.x * SCALE, penInfo.y * SCALE, penInfo.w * SCALE, penInfo.h * SCALE);
        continue;
      }
      const a = it.a;
      const isHeld = a === held;
      if (isHeld) {
        // Runde 26: Das Tier hängt in der Luft, der Schatten bleibt unten, die Beine zappeln
        // Runde 35: langsameres Bein-Wackeln, sanfteres Wiegen und ein erschrockenes Gesicht
        ctx.save();
        ctx.globalAlpha = 0.62;
        drawShadow(ctx, a.x + 2, a.y, Math.round(a.meta.shadowW * 0.8), AS);
        ctx.restore();
        const wc = a.meta.walk || a.meta.idle;
        const kick = wc.start + (Math.floor((elapsed * 1000) / HELD_FRAME_MS) % wc.count);
        const drawY = a.y - 9 + Math.round(Math.sin(elapsed * HELD_SWING_HZ) * 1.1);
        drawFrame(ctx, animalSheet(a.id), a.meta, kick, a.x, drawY, a.dir, AS);
        drawScaredFace(ctx, a, a.x, drawY, a.dir, AS, kick, elapsed);
        const gl = equippedGear(a.id);
        if (gl.length) drawGearAt(ctx, a.id, gl, a.x, drawY, a.dir, AS);
      } else if (a.fall) {
        // Runde 36: Das Tier fällt sanft herunter, statt sofort auf dem Boden zu stehen
        const k = Math.min(1, a.fall.t / a.fall.dur);
        const lift = fallLift(k);
        if (k < FALL_LAND_AT) {
          // noch in der Luft: Beine baumeln langsamer, erschrockenes Gesicht, Schatten wächst mit
          const sh = k / FALL_LAND_AT;
          ctx.save();
          ctx.globalAlpha = 0.62 + 0.38 * sh;
          drawShadow(ctx, a.x + 2, a.y, Math.round(a.meta.shadowW * (0.8 + 0.2 * sh)), AS);
          ctx.restore();
          const wc = a.meta.walk || a.meta.idle;
          const kick = wc.start + (Math.floor((elapsed * 1000) / HELD_FRAME_MS) % wc.count);
          const drawYf = a.y - lift;
          drawFrame(ctx, animalSheet(a.id), a.meta, kick, a.x, drawYf, a.dir, AS);
          drawScaredFace(ctx, a, a.x, drawYf, a.dir, AS, kick, elapsed);
          const gl = equippedGear(a.id);
          if (gl.length) drawGearAt(ctx, a.id, gl, a.x, drawYf, a.dir, AS);
        } else {
          // gelandet: normaler Stand mit kurzem Hüpfer
          drawShadow(ctx, a.x + 2, a.y, a.meta.shadowW, AS);
          const frame = frameOf(a);
          const drawYl = a.y - lift;
          drawFrame(ctx, animalSheet(a.id), a.meta, frame, a.x, drawYl, a.dir, AS);
          const gl = equippedGear(a.id);
          if (gl.length) drawGearAt(ctx, a.id, gl, a.x, drawYl, a.dir, AS);
        }
      } else {
        drawShadow(ctx, a.x + 2, a.y, a.meta.shadowW, AS);
        const frame = frameOf(a);
        if (hoveredId === a.id && !modalOpen && !petOpen && !workOpen && !penOpen && !decoOpen && !storageOpen && !mailOpen && !feedOpen) drawGlow(a, frame);
        drawFrame(ctx, animalSheet(a.id), a.meta, frame, a.x, a.y, a.dir, AS);
        const gl = equippedGear(a.id);
        if (gl.length) drawGearAt(ctx, a.id, gl, a.x, a.y, a.dir, AS);
      }
    }
    drawSmoke(); // Runde 32: bewegter Schornsteinrauch (vor dem Zaun, über dem Dach)
    ctx.drawImage(front, 0, 0, CW, CH);
    drawExitSigns(); // Runde 32: „Zur Stadt“ / „Zur Mine“ nur beim Drüberfahren
    drawSplashes();
    drawCloudShadows();
    if (TENTATIVE.markers) {
      const sorted = animals.filter((a) => !stationOfAnimal(a.id) && !inPen(a.id) && a.jobFlash > 0).sort((a, b) => a.y - b.y);
      sorted.forEach((a, i) => drawMarker(a, i, Math.min(1, a.jobFlash / 0.45)));
    }
    for (const a of animals) {
      if (a.mode !== "act" || stationOfAnimal(a.id)) continue;
      if (a.act === "sleep") drawSleepZ(a);
      else if (a.act === "special" && a.id === "sheep") drawBleat(a);
    }
    drawGemFlies();
    drawHearts();
    drawChips();
    drawFloaters();
    drawBuildingGhost();
    drawLampGhost();
    drawStorageGhost();
    drawMailboxGhost();
    drawEditorOverlay(); // Runde 22: Layout-Werkstatt (Ghost, Wegvorschau, Markierung)
    drawDragHint();
    drawCrate();
    drawHatchToast();
  }

  function drawScene() {
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, CW, CH);
    if (sceneMode === "outside" && outsideBgImg) drawOutside();
    else if (sceneMode === "city" && cityBgImg) drawCity();
    else if (sceneMode === "meadow" && meadowBgImg) drawMeadow();
    else if (sceneMode === "wild" && wildBgImg) drawWild();
    else if (sceneMode === "run" && run.active) drawRun();
    else if (sceneMode === "drive") drawTravel();
    else if (bg) drawFarm();
    if (sceneMode !== "run") {
      if (sceneMode !== "wild") drawBirds();
      if (TENTATIVE.snow && sceneMode !== "meadow") drawSnow();
    }
  }

  function drawCard(card) {
    card.drawn = (card.drawn || 0) + 1;
    const c = card.canvas.getContext("2d");
    const { meta, img, clip } = card;
    const fw = meta.frameW, fh = meta.frameH;
    const S = CARD_S, ox = CARD_PAD_X * S, oy = CARD_PAD_TOP * S;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, card.canvas.width, card.canvas.height);
    // shadow
    const sw = Math.max(14, meta.shadowW);
    const sh = Math.max(6, Math.round(sw * 0.3));
    c.drawImage(shadowImg, ox + Math.round((meta.axisX - sw / 2) * S), oy + Math.round((meta.footY - 1 - sh / 2) * S), Math.round(sw * S), Math.round(sh * S));
    const idx = Math.floor((elapsed * 1000) / clip.ms) % clip.count;
    const frame = clip.start + idx;
    c.drawImage(img, frame * fw, 0, fw, fh, ox, oy, fw * S, fh * S);
    const gl = meta && meta.id ? equippedGear(meta.id) : null;
    if (gl && gl.length) drawGearAt(c, meta.id, gl, CARD_PAD_X + meta.axisX, CARD_PAD_TOP + meta.footY, 1, S);
  }

  /* ---------- Tier-Buch (Seiten, Umblättern, Suche) ---------- */
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  // Runde 55: Im Buch stehen nur entdeckte/verfügbare Tiere; unentdeckte Arten erscheinen als gesperrte Schatten.
  const bookList = () => visibleAnimals();
  const pageCount = () => (manifest ? bookList().length + 1 : 1);
  const normText = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ß/g, "ss")
      .trim();

  function leafSvg() {
    const span = el("span", "cover__leaf");
    span.innerHTML =
      '<svg viewBox="0 0 12 12" width="46" height="46" aria-hidden="true" shape-rendering="crispEdges">' +
      '<path fill="#5f8a4c" d="M3 1h4v1h2v1h1v2h1v4h-1v1h-2v1H4v-1H3v-2H2V5h1V4h0V3h1V2h0z"/>' +
      '<path fill="#8fbe6e" d="M4 2h3v1h1v1h1v2h-1v1H6v1H5V6H4V4h0V3h0z"/>' +
      '<path fill="#3f6a32" d="M2 10h1v1h1v-1h1v-1h1V8h1v1H6v1H5v1H4v1H3v-1H2z"/>' +
      "</svg>";
    return span;
  }

  function buildCoverPage() {
    bookCanvases = [];
    bookLeft.textContent = "";
    bookRight.textContent = "";
    const cover = el("div", "cover");
    cover.append(
      el("p", "cover__kicker", "Mooswinkel"),
      el("h3", "cover__title", "Tier-Buch"),
      el("div", "cover__rule"),
      leafSvg(),
      el("p", "cover__sub", "Geschichten, Steckbriefe und Werte aller Tiere auf dem Hof"),
      el("p", "cover__count", bookList().length + " von " + manifest.animals.length + " Tieren entdeckt")
    );
    bookLeft.append(cover, el("span", "page__num", "– " + (bookPage * 2 + 1) + " –"));

    bookRight.append(
      el("p", "page__kicker", "Ganz vorn"),
      el("h3", "page__title", "Inhalt"),
      el("p", "page__hint", "Klicke auf ein Gesicht, um den Steckbrief zu öffnen. Gesperrte Schatten warten noch auf ihre Entdeckung.")
    );
    // Runde 55: Porträt-Übersicht – jedes entdeckte Tier als Gesicht, unentdeckte als Schloss-Schatten
    const grid = el("div", "toc-grid");
    const list = bookList();
    manifest.animals.forEach((m) => {
      const wrap = el("div", "toc-card-wrap");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "toc-card";
      if (m.discovery && !hasAnimal(m.id)) {
        wrap.classList.add("is-locked");
        b.classList.add("toc-card--locked");
        b.disabled = true;
        const lockIco = uiIcon("lock", "Noch unentdeckt");
        lockIco.classList.add("toc-card__lock");
        b.append(lockIco, el("span", "toc-card__unknown", "?"));
        b.setAttribute("aria-label", "Noch nicht entdecktes Tier");
        wrap.append(b);
        grid.append(wrap);
        return;
      }
      const i = list.findIndex((x) => x.id === m.id);
      const own = petState.names[m.id] && petState.names[m.id].trim();
      const face = document.createElement("img");
      face.className = "toc-card__face";
      face.src = portraitUrl(m.id);
      face.alt = "";
      face.width = 48;
      face.height = 48;
      b.append(face, el("span", "toc-card__name", own ? own : m.name), el("span", "toc-card__page", "S. " + (2 * (i + 1) + 1)));
      b.setAttribute("aria-label", (own ? own + " (" + m.name + ")" : m.name) + " – Seite " + (2 * (i + 1) + 1) + " öffnen");
      b.addEventListener("click", () => goToBookPage(i + 1));
      wrap.append(b);
      grid.append(wrap);
    });
    bookRight.append(grid, el("span", "page__num", "– " + (bookPage * 2 + 2) + " –"));
  }

  function buildAnimalPage(id) {
    const list = bookList();
    const meta = metaOf(id);
    const idx = list.findIndex((m) => m.id === id);
    const own = petState.names[id] && petState.names[id].trim();
    const nm = nameOf(id);
    const pageL = bookPage * 2 + 1;
    const pageR = bookPage * 2 + 2;
    bookCanvases = [];
    bookLeft.textContent = "";
    bookRight.textContent = "";

    // linke Seite: Kopfporträt, Name, Bilder, kurzer Satz
    const head = el("div", "book-animal__head");
    const face = document.createElement("img");
    face.className = "book-face";
    face.src = portraitUrl(id);
    face.alt = meta.name + " – Kopfporträt";
    face.width = 64;
    face.height = 64;
    const headText = el("div", "book-animal__text");
    headText.append(el("h3", "page__title", nm), el("p", "page__species", own ? meta.name + " · eigener Name" : meta.role));
    head.append(face, headText, el("span", "badge badge--" + meta.rarity, meta.rarityLabel));
    bookLeft.append(el("p", "page__kicker", "Eintrag " + (idx + 1) + " von " + list.length), head);

    const art = el("div", "book-art");
    const img = images[id];
    for (const [clipName, label] of [["idle", "Idle"], ["walk", "Laufen"]]) {
      const fig = el("figure", "mini");
      const cv = document.createElement("canvas");
      sizeCardCanvas(cv, meta);
      cv.style.width = Math.min((meta.frameW + CARD_PAD_X * 2) * 3, 200) + "px";
      cv.style.height = "auto";
      cv.setAttribute("role", "img");
      cv.setAttribute("aria-label", nm + " – " + label);
      fig.append(cv, el("figcaption", null, label));
      art.append(fig);
      bookCanvases.push({ canvas: cv, meta, img, clip: meta[clipName] });
    }
    bookLeft.append(art, el("p", "page__quote", "„" + meta.note + "“"), el("span", "page__num", "– " + pageL + " –"));

    // rechte Seite: Steckbrief, Werte, Geschichte
    bookRight.append(el("p", "page__kicker", "Steckbrief"), el("h3", "page__title", "Über " + nm));
    const st = statsOf(id);
    const frac = (def) => (st[def.key] - def.min) / (def.max - def.min);
    let topDef = STAT_DEFS[0], lowDef = STAT_DEFS[0];
    for (const def of STAT_DEFS) {
      if (frac(def) > frac(topDef)) topDef = def;
      if (frac(def) < frac(lowDef)) lowDef = def;
    }
    const facts = el("dl", "facts");
    const addFact = (k, v) => {
      const div = document.createElement("div");
      div.append(el("dt", null, k), el("dd", null, v));
      facts.append(div);
    };
    addFact("Rasse", meta.breed || "Unbekannt");
    addFact("Herkunft", meta.origin || "Unbekannt");
    addFact("Dabei seit", meta.since || "Unbekannt");
    addFact("Geeignet für", meta.fit || meta.role);
    addFact("Stärke", topDef.label + " (" + st[topDef.key] + ")");
    addFact("Schwäche", lowDef.label + " (" + st[lowDef.key] + ")");
    if (meta.discovery) addFact("Fundort", meta.discovery.area + " – " + meta.discovery.how);
    if (meta.passive) addFact("Passiv", meta.passive.name + ": " + meta.passive.text);
    if (meta.specialtyName) addFact("Spezialität", meta.specialtyName + " (Stufe 1–3 über Tier-Level)");
    bookRight.append(facts);
    bookRight.append(el("h4", "page__sub", "Werte"));
    const ul = el("ul", "stats");
    ul.setAttribute("aria-label", "Werte von " + nm);
    fillStats(ul, id);
    bookRight.append(ul);
    bookRight.append(el("h4", "page__sub", "Was man über " + nm + " weiß"), el("p", "page__lore", meta.lore || meta.note));
    bookRight.append(el("span", "page__num", "– " + pageR + " –"));
  }

  function renderBookPage() {
    if (!manifest) return;
    const list = bookList();
    if (bookPage > list.length) bookPage = list.length;
    if (bookPage <= 0) buildCoverPage();
    else buildAnimalPage(list[bookPage - 1].id);
    updateBookNav();
    for (const c of bookCanvases) drawCard(c);
  }

  function updateBookNav(busy) {
    const total = pageCount();
    const bz = busy == null ? bookFlipBusy : busy;
    bookInfo.textContent = "Seite " + (bookPage * 2 + 1) + "–" + (bookPage * 2 + 2) + " von " + total * 2;
    bookPrev.disabled = bz || bookPage === 0;
    bookNext.disabled = bz || bookPage === total - 1;
  }

  function goToBookPage(target, dirHint) {
    const total = pageCount();
    if (!modalOpen || bookFlipBusy) return;
    if (target < 0 || target >= total || target === bookPage) return;
    const dir = dirHint || (target > bookPage ? 1 : -1);
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || window.innerWidth <= 760) {
      bookPage = target;
      renderBookPage();
      return;
    }
    const myFlip = ++bookFlipId;
    bookFlipBusy = true;
    updateBookNav(true);
    bookLeaf.className = "book__leaf";
    void bookLeaf.offsetWidth;
    bookLeaf.style.display = "block";
    bookLeaf.className = "book__leaf book__leaf--" + (dir > 0 ? "right" : "left");
    let swapped = false;
    const swap = () => {
      if (swapped || myFlip !== bookFlipId) return;
      swapped = true;
      bookPage = target;
      renderBookPage();
    };
    const swapTimer = window.setTimeout(swap, 200);
    let finished = false;
    const finish = () => {
      if (finished || myFlip !== bookFlipId) return;
      finished = true;
      window.clearTimeout(doneTimer);
      if (!swapped) {
        window.clearTimeout(swapTimer);
        swap();
      }
      bookFlipBusy = false;
      bookLeaf.className = "book__leaf";
      bookLeaf.style.display = "none";
      updateBookNav();
    };
    const onEnd = () => {
      bookLeaf.removeEventListener("animationend", onEnd);
      finish();
    };
    bookLeaf.addEventListener("animationend", onEnd);
    const doneTimer = window.setTimeout(finish, 620);
  }

  /* Suche im Buch */
  function findBookMatches(query) {
    const q = normText(query);
    if (!q) return [];
    const out = [];
    bookList().forEach((m, i) => {
      const own = petState.names[m.id] ? petState.names[m.id].trim() : "";
      const hay = [m.name, own, m.role, m.breed, m.rarityLabel].map(normText);
      if (hay.some((h) => h && h.includes(q))) out.push({ meta: m, page: i + 1 });
    });
    return out;
  }

  function closeSuggest() {
    if (!bookSuggest) return;
    bookSuggest.hidden = true;
    bookSuggest.textContent = "";
    bookSearch.setAttribute("aria-expanded", "false");
  }

  function runBookSearch() {
    const query = bookSearch.value;
    if (!normText(query)) {
      closeSuggest();
      return;
    }
    const matches = findBookMatches(query);
    bookSuggest.textContent = "";
    if (!matches.length) {
      const li = document.createElement("li");
      li.className = "sugg__empty";
      li.textContent = "Kein Tier gefunden.";
      bookSuggest.append(li);
    } else {
      matches.forEach((mt) => {
        const li = document.createElement("li");
        const b = el("button");
        b.type = "button";
        b.setAttribute("role", "option");
        const own = petState.names[mt.meta.id] && petState.names[mt.meta.id].trim();
        const nm = own ? own + " (" + mt.meta.name + ")" : mt.meta.name;
        b.append(el("span", "sugg__name", nm), el("span", "sugg__page", "S. " + (mt.page * 2 + 1)));
        b.addEventListener("click", () => chooseSuggestion(mt));
        li.append(b);
        bookSuggest.append(li);
      });
    }
    bookSuggest.hidden = false;
    bookSearch.setAttribute("aria-expanded", "true");
  }

  function chooseSuggestion(mt) {
    closeSuggest();
    const own = petState.names[mt.meta.id] && petState.names[mt.meta.id].trim();
    bookSearch.value = own || mt.meta.name;
    goToBookPage(mt.page);
  }

  /* ---------- Tier-Fenster (provisorisch) ---------- */
  function drawPetCanvas() {
    if (!currentPetId) return;
    const meta = metaOf(currentPetId);
    const img = animalSheet(currentPetId);
    const fw = meta.frameW, fh = meta.frameH, pad = PET_ART_PAD, top = PET_ART_TOP, S = PET_ART_S;
    const c = petCanvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, petCanvas.width, petCanvas.height);
    // Schatten leicht nach rechts, wie im Hof (Sonne aus Südwesten)
    const sw = Math.max(14, meta.shadowW);
    const sh = Math.max(6, Math.round(sw * 0.3));
    c.drawImage(
      shadowImg,
      Math.round((pad + meta.axisX + 2 - sw / 2) * S),
      Math.round((top + meta.footY - 1 - sh / 2) * S),
      Math.round(sw * S),
      Math.round(sh * S)
    );
    const idx = Math.floor((elapsed * 1000) / meta.idle.ms) % meta.idle.count;
    c.drawImage(img, (meta.idle.start + idx) * fw, 0, fw, fh, pad * S, top * S, fw * S, fh * S);
    const gl = equippedGear(currentPetId);
    if (gl.length) drawGearAt(c, currentPetId, gl, pad + meta.axisX, top + meta.footY, 1, S);
  }

  function fillStats(el, id) {
    const st = statsOf(id);
    el.textContent = "";
    for (const def of STAT_DEFS) {
      const val = st[def.key];
      const li = document.createElement("li");
      li.title = def.label + ": " + val + " von " + def.max;
      const nm = document.createElement("span");
      nm.className = "stat-ico";
      nm.append(uiIcon(def.icon, def.label));
      const nmSr = document.createElement("span");
      nmSr.className = "sr-only";
      nmSr.textContent = def.label;
      nm.append(nmSr);
      const bar = document.createElement("span");
      bar.className = "stat-bar";
      bar.setAttribute("role", "img");
      bar.setAttribute("aria-label", def.label + " " + val + " von " + def.max);
      const fill = document.createElement("span");
      fill.className = "stat-fill stat-fill--" + def.key;
      fill.style.width = Math.max(2, Math.round((val / def.max) * 100)) + "%";
      bar.append(fill);
      const num = document.createElement("span");
      num.className = "stat-val";
      num.textContent = val + " / " + def.max;
      li.append(nm, bar, num);
      el.append(li);
    }
  }

  function renderStats() {
    if (!currentPetId) return;
    fillStats(petStatsEl, currentPetId);
    const n = petCount(currentPetId);
    petPets.textContent = n === 0 ? "Noch nicht gestreichelt." : n === 1 ? "1× gestreichelt." : n + "× gestreichelt.";
  }

  // Runde 37: vier freie Ausrüstungsplätze (Plus statt Symbol), globale Artikelliste, Ziehen aufs Tier
  function updateGearHint() {
    if (!petGearHintEl) return;
    petGearHintEl.textContent = gearNotice || "Artikel aufs Tier ziehen · höchstens 4 · antippen legt an";
  }

  function clearGearNotice() {
    gearNotice = "";
    if (gearNoticeTimer) {
      window.clearTimeout(gearNoticeTimer);
      gearNoticeTimer = 0;
    }
  }

  function setGearNotice(text) {
    clearGearNotice();
    gearNotice = text || "";
    updateGearHint();
    if (gearNotice) {
      gearNoticeTimer = window.setTimeout(() => {
        gearNotice = "";
        gearNoticeTimer = 0;
        updateGearHint();
      }, 2600);
    }
  }

  // Koordinaten eines Zeigerereignisses in lokale Scene-Pixel der Tier-Vorschau umrechnen
  function petCanvasLocal(ev, meta) {
    const r = petCanvas.getBoundingClientRect();
    const sx = petCanvas.width / Math.max(1, r.width);
    const sy = petCanvas.height / Math.max(1, r.height);
    const px = (ev.clientX - r.left) * sx;
    const py = (ev.clientY - r.top) * sy;
    return {
      x: px / PET_ART_S - PET_ART_PAD - meta.axisX,
      y: py / PET_ART_S - PET_ART_TOP - meta.footY,
    };
  }

  // oberster angelegter Artikel unter einem lokalen Punkt (mit 2 px Greifrand)
  function petGearHit(lx, ly) {
    const list = gearEquipped[currentPetId];
    if (!Array.isArray(list)) return null;
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      const def = e ? gearDef(e.id) : null;
      if (!def) continue;
      if (lx >= e.x - 2 && lx <= e.x + def.w + 2 && ly >= e.y - 2 && ly <= e.y + def.h + 2) return e;
    }
    return null;
  }

  function dropGearOnAnimalAt(id, localX, localY) {
    if (!currentPetId) return false;
    const def = gearDef(id);
    if (!def || !owned.gear.includes(id) || !metaOf(currentPetId)) return false;
    const list = gearEquipped[currentPetId] || (gearEquipped[currentPetId] = []);
    if (list.some((e) => e && e.id === id)) {
      setGearNotice(def.name + " ist bei diesem Tier schon angelegt.");
      if (petOpen) renderPetGear();
      return false;
    }
    if (list.length >= 4) {
      setGearNotice("Alle vier Plätze sind belegt – erst einen Artikel ablegen.");
      if (petOpen) renderPetGear();
      return false;
    }
    const pos = clampGearPos(currentPetId, def, localX - (def.w || 12) / 2, localY - (def.h || 12) / 2);
    list.push({ id, x: pos.x, y: pos.y });
    setGearNotice(def.name + " angelegt: " + gearFxText(def.fx) + ".");
    refreshGearUi();
    return true;
  }

  function dropGearFromInventory(id) {
    if (!currentPetId) return false;
    const def = gearDef(id);
    if (!def || !owned.gear.includes(id)) return false;
    const list = gearEquipped[currentPetId] || (gearEquipped[currentPetId] = []);
    if (list.some((e) => e && e.id === id)) {
      setGearNotice(def.name + " ist bei diesem Tier schon angelegt.");
      if (petOpen) renderPetGear();
      return false;
    }
    if (list.length >= 4) {
      setGearNotice("Alle vier Plätze sind belegt – erst einen Artikel ablegen.");
      if (petOpen) renderPetGear();
      return false;
    }
    const pos = defaultGearPos(currentPetId, def);
    list.push({ id, x: pos.x, y: pos.y });
    setGearNotice(def.name + " angelegt: " + gearFxText(def.fx) + ". Auf dem Tier ziehen verschiebt den Platz.");
    refreshGearUi();
    return true;
  }

  function bindPetGearInputs() {
    if (!petCanvas) return;
    petCanvas.addEventListener("pointerdown", (ev) => {
      if (!petOpen || !currentPetId) return;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      const meta = metaOf(currentPetId);
      if (!meta) return;
      const p = petCanvasLocal(ev, meta);
      const hit = petGearHit(p.x, p.y);
      if (!hit) return;
      ev.preventDefault();
      placeDrag = { id: hit.id, pointerId: ev.pointerId };
      petCanvas.classList.add("is-dragging");
      petCanvas.style.cursor = "grabbing";
    });
    petCanvas.addEventListener("pointermove", (ev) => {
      if (placeDrag || !petOpen || !currentPetId) return;
      const meta = metaOf(currentPetId);
      if (!meta) return;
      const p = petCanvasLocal(ev, meta);
      petCanvas.style.cursor = petGearHit(p.x, p.y) ? "grab" : "default";
    });
    petCanvas.addEventListener("pointerleave", () => {
      if (!placeDrag) petCanvas.style.cursor = "default";
    });
    window.addEventListener("pointermove", (ev) => {
      if (!placeDrag || ev.pointerId !== placeDrag.pointerId) return;
      if (!petOpen || !currentPetId) { placeDrag = null; petCanvas.classList.remove("is-dragging"); return; }
      const meta = metaOf(currentPetId);
      if (!meta) return;
      const p = petCanvasLocal(ev, meta);
      if (moveGearOnAnimal(currentPetId, placeDrag.id, p.x, p.y)) {
        ev.preventDefault();
        drawPetCanvas();
      }
    });
    const endDrag = (ev) => {
      if (!placeDrag) return;
      if (ev && ev.pointerId != null && ev.pointerId !== placeDrag.pointerId) return;
      placeDrag = null;
      petCanvas.classList.remove("is-dragging");
      petCanvas.style.cursor = "default";
      drawPetCanvas();
      // Runde 37: Der Hof zeigt die neue Position sofort nach dem Loslassen.
      redrawNow();
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    petCanvas.addEventListener("dragover", (ev) => {
      if (!petOpen || !currentPetId) return;
      if (!dragGearId && ev.dataTransfer) {
        let types = [];
        try { types = Array.from(ev.dataTransfer.types || []); } catch (err) { types = []; }
        if (!types.includes("text/plain")) return;
      }
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = "move";
      petCanvas.classList.add("is-drop");
    });
    petCanvas.addEventListener("dragleave", () => petCanvas.classList.remove("is-drop"));
    petCanvas.addEventListener("drop", (ev) => {
      ev.preventDefault();
      petCanvas.classList.remove("is-drop");
      if (!petOpen || !currentPetId) return;
      let id = dragGearId;
      if (!id && ev.dataTransfer) {
        try { id = ev.dataTransfer.getData("text/plain"); } catch (err) { id = ""; }
      }
      dragGearId = null;
      if (!id) return;
      const meta = metaOf(currentPetId);
      if (!meta) return;
      const p = petCanvasLocal(ev, meta);
      dropGearOnAnimalAt(id, p.x, p.y);
    });
  }

  function renderPetGear() {
    if (!currentPetId || !petGearSlotsEl) return;
    updateGearHint();
    const list = gearEquipped[currentPetId] || [];
    petGearSlotsEl.setAttribute("aria-label", "Vier Ausrüstungsplätze – Artikel auf das Tier ziehen");
    petGearSlotsEl.textContent = "";
    for (let i = 0; i < 4; i++) {
      const entry = list[i];
      const def = entry ? gearDef(entry.id) : null;
      const cell = el("div", "gear-slot" + (def ? " is-filled" : " is-empty"));
      cell.dataset.slot = String(i);
      cell.tabIndex = 0;
      cell.setAttribute("role", "button");
      cell.setAttribute("aria-label", "Ausrüstungsplatz " + (i + 1) + ": " + (def ? def.name + " – antippen zum Ablegen, auf dem Tier ziehen zum Verschieben" : "frei – Artikel aufs Tier ziehen"));
      if (def) {
        const im = document.createElement("img");
        im.className = "gear-icon";
        im.src = BASE + def.icon;
        im.alt = "";
        im.width = 32;
        im.height = 32;
        im.draggable = false;
        cell.append(im, el("b", "gear-slot__name", def.name), el("span", "gear-slot__kind", gearFxText(def.fx)));
      } else {
        const im = document.createElement("img");
        im.className = "gear-plus";
        im.src = BASE + "icon-gear-plus.png";
        im.alt = "";
        im.width = 36;
        im.height = 36;
        im.draggable = false;
        cell.append(im, el("span", "gear-slot__kind", "frei"));
      }
      cell.addEventListener("click", () => {
        if (!def) return;
        removeGearAt(currentPetId, i);
        refreshGearUi();
      });
      cell.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); cell.click(); }
      });
      cell.addEventListener("dragover", (ev) => {
        if (!dragGearId) return;
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = "move";
        cell.classList.add("is-over");
      });
      cell.addEventListener("dragleave", () => cell.classList.remove("is-over"));
      cell.addEventListener("drop", (ev) => {
        ev.preventDefault();
        cell.classList.remove("is-over");
        let id = dragGearId;
        if (!id && ev.dataTransfer) { try { id = ev.dataTransfer.getData("text/plain"); } catch (err) { id = ""; } }
        dragGearId = null;
        if (id) dropGearFromInventory(id);
      });
      petGearSlotsEl.append(cell);
    }
    if (!petGearInvEl) return;
    petGearInvEl.setAttribute("aria-label", "Ausrüstung für deine Tiere");
    petGearInvEl.textContent = "";
    const items = owned.gear.map(gearDef).filter(Boolean);
    items.sort((a, b) => (a.style || "").localeCompare(b.style || "", "de") || a.name.localeCompare(b.name, "de"));
    if (petGearCountEl) petGearCountEl.textContent = items.length ? items.length + " Artikel" : "leer";
    if (!items.length) {
      petGearInvEl.append(el("p", "gear-empty", "Noch keine Artikel. Beim Ausstatter in Moosstadt kaufst du Regenschirm, Hut, Rose und viele weitere Stücke für alle Tiere."));
      return;
    }
    for (const item of items) {
      const equipped = list.some((e) => e && e.id === item.id);
      const row = el("div", "gear-item" + (equipped ? " is-equipped" : ""));
      row.draggable = true;
      row.dataset.gear = item.id;
      row.dataset.style = item.style || "";
      row.tabIndex = 0;
      row.setAttribute("role", "button");
      row.setAttribute("aria-label", item.name + (item.style ? " (" + item.style + ")" : "") + " – " + (equipped ? "angelegt, antippen zum Ablegen" : "antippen zum Anlegen oder auf das Tier ziehen") + " · " + gearFxText(item.fx));
      const im = document.createElement("img");
      im.className = "gear-icon";
      im.src = BASE + item.icon;
      im.alt = "";
      im.width = 32;
      im.height = 32;
      im.draggable = false;
      const txt = el("span", "gear-item__text");
      txt.append(el("b", "gear-item__name", item.name), el("span", "gear-item__meta", (item.style ? item.style + " · " : "") + gearFxText(item.fx)));
      row.append(im, txt, el("span", "gear-item__state", equipped ? "dran" : "anlegen"));
      const activate = () => {
        if (equipped) {
          equipGear(item.id, false, currentPetId);
          refreshGearUi();
        } else {
          dropGearFromInventory(item.id);
        }
      };
      row.addEventListener("click", activate);
      row.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); activate(); }
      });
      row.addEventListener("dragstart", (ev) => {
        dragGearId = item.id;
        row.classList.add("is-dragging");
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = "move";
          try { ev.dataTransfer.setData("text/plain", item.id); } catch (err) { /* still */ }
        }
      });
      row.addEventListener("dragend", () => {
        dragGearId = null;
        row.classList.remove("is-dragging");
        for (const n of petGearSlotsEl.querySelectorAll(".is-over")) n.classList.remove("is-over");
        petCanvas.classList.remove("is-drop");
      });
      petGearInvEl.append(row);
    }
  }

  function refreshGearUi() {
    if (petOpen) {
      renderPetGear();
      renderStats();
      drawPetCanvas();
    }
    if (houseOpen) renderHouseMenu();
    if (cityOpen) renderCityPlace();
    redrawNow();
  }

  function renderPet() {
    if (!currentPetId) return;
    const meta = metaOf(currentPetId);
    const nm = nameOf(currentPetId);
    petTitle.textContent = nm;
    // Runde 55: Kopfporträt und Passive/Fundort im Tier-Fenster
    const petFaceEl = document.getElementById("pet-face");
    if (petFaceEl) { petFaceEl.src = portraitUrl(currentPetId); petFaceEl.alt = meta.name; }
    const petPassiveEl = document.getElementById("pet-passive");
    if (petPassiveEl) {
      const bits = [];
      if (meta.passive) bits.push("Passiv „" + meta.passive.name + "“: " + meta.passive.text);
      if (meta.discovery) bits.push("Fundort: " + meta.discovery.area + " – " + meta.discovery.how);
      petPassiveEl.textContent = bits.join(" · ");
      petPassiveEl.hidden = !bits.length;
    }
    petBadge.textContent = meta.rarityLabel;
    petBadge.className = "badge badge--" + meta.rarity;
    petRole.textContent = meta.role;
    petNote.textContent = meta.note;
    petName.value = petState.names[currentPetId] || "";
    petName.placeholder = meta.name;
    const S = PET_ART_S, pad = PET_ART_PAD, top = PET_ART_TOP;
    petCanvas.width = (meta.frameW + pad * 2) * S;
    petCanvas.height = (meta.frameH + top * 2) * S;
    petCanvas.style.width = (meta.frameW + pad * 2) * S + "px";
    petCanvas.setAttribute("aria-label", nm + " – Idle-Animation");
    renderStats();
    const cur = jobOf(currentPetId);
    petJobsEl.textContent = "";
    for (const job of JOBS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "job-btn" + (job.id === cur ? " job-btn--active" : "");
      b.dataset.job = job.id;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", job.id === cur ? "true" : "false");
      const strong = document.createElement("strong");
      strong.append(uiIcon(job.icon, job.label), document.createTextNode(job.label));
      const span = document.createElement("span");
      span.textContent = job.desc;
      b.append(strong, span);
      b.addEventListener("click", () => {
        petState.jobs[currentPetId] = job.id;
        renderPet();
        const again = petJobsEl.querySelector('[data-job="' + job.id + '"]');
        if (again) again.focus({ preventScroll: true });
      });
      petJobsEl.append(b);
    }
    const jd = JOBS.find((j) => j.id === cur);
    petJobHint.textContent = "Aktuell: " + jd.label + " – " + jd.hint;
    renderPetGear();
    renderPetAffection();
    renderPetLevel();
  }

  // Runde 48: Tier-Level, Tier-XP und Spezialität im Tier-Fenster
  function renderPetLevel() {
    if (!currentPetId || !petLevelMeta) return;
    const xp = animalXpOf(currentPetId);
    const info = P.animalXpInfo(xp);
    const spec = P.animalSpecialty(currentPetId, info.level);
    const isMax = info.level >= P.ANIMAL_MAX_LEVEL; // info.max ist die Höchststufe (10), nicht „erreicht“
    petLevelMeta.textContent = isMax
      ? "Level " + info.level + " von " + P.ANIMAL_MAX_LEVEL + " · Maximalstufe erreicht (" + P.fmt(info.xp) + " Tier-XP)"
      : "Level " + info.level + " von " + P.ANIMAL_MAX_LEVEL + " · " + P.fmt(info.into) + "/" + P.fmt(info.need) + " Tier-XP bis Level " + (info.level + 1);
    if (petLevelFill) petLevelFill.style.width = Math.max(0, Math.min(100, isMax ? 100 : info.pct)) + "%";
    if (petLevelSpec) petLevelSpec.textContent = "Spezialität „" + spec.name + "“ (Stufe " + spec.stage + "/3): " + spec.text;
    if (petLevelNext) petLevelNext.textContent = spec.next
      ? "Nächste Stufe ab Level " + spec.next.level + ": " + spec.next.text
      : "Alle drei Stufen sind freigeschaltet. Tier-XP sammelst du in Kämpfen auf dem Wildpfad.";
  }

  function petAnimal() {
    if (!currentPetId) return;
    const a = animals.find((x) => x.id === currentPetId);
    if (!a) return;
    petState.pets[a.id] = (petState.pets[a.id] || 0) + 1;
    for (let i = 0; i < 4; i++) {
      hearts.push({
        x: a.x + (Math.random() - 0.5) * 18,
        y: a.y - a.meta.footY - 4 + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 6,
        vy: 13 + Math.random() * 8,
        t: -i * 0.14,
        seed: Math.random() * 6,
        big: i === 0,
      });
    }
    // Runde 43: Streicheln gibt immer Herzen; Zuneigung steigt nur einmal alle 12 Stunden
    gainAffection(a.id);
    renderPetAffection();
    renderStats();
    saveProgress();
  }

  /* ---------- Runde 31: Haus-Menü (Spielername, Einstellungen, Charakter-Platzhalter, Inventar) ---------- */
  function loadPlayerName() {
    try {
      const raw = localStorage.getItem(PLAYER_NAME_KEY);
      if (!raw) { playerName = ""; return playerName; }
      const p = JSON.parse(raw);
      playerName = p && typeof p.name === "string" ? p.name.slice(0, 20) : "";
    } catch (err) {
      playerName = "";
    }
    return playerName;
  }
  function savePlayerName(name) {
    playerName = String(name == null ? "" : name).trim().slice(0, 20);
    try {
      localStorage.setItem(PLAYER_NAME_KEY, JSON.stringify({ name: playerName }));
    } catch (err) { /* still */ }
    return playerName;
  }
  function renderHouseInventory() {
    if (!houseInventoryEl) return;
    houseInventoryEl.textContent = "";
    const all = cityCatalogue().gear;
    const items = owned.gear.map(gearDef).filter(Boolean);
    if (houseInvCountEl) houseInvCountEl.textContent = items.length + " von " + all.length + " Artikeln";
    if (!items.length) {
      houseInventoryEl.append(el("p", "house-empty", "Noch keine Ausrüstung. Beim Ausstatter in Moosstadt gibt es Regenschirm, Hüte, Umhänge, Rose, Telefon und viele weitere Artikel für alle Tiere."));
      return;
    }
    items.sort((a, b) => a.name.localeCompare(b.name, "de"));
    for (const item of items) {
      const wearers = [];
      for (const [aid, list] of Object.entries(gearEquipped)) {
        if (!Array.isArray(list)) continue;
        if (list.some((e) => e && e.id === item.id)) {
          const meta = metaOf(aid);
          if (meta) wearers.push(meta.name);
        }
      }
      const row = el("div", "house-inv__row" + (wearers.length ? " is-equipped" : ""));
      row.dataset.gear = item.id;
      const im = document.createElement("img");
      im.className = "gear-icon";
      im.src = BASE + item.icon;
      im.alt = "";
      im.width = 28;
      im.height = 28;
      im.draggable = false;
      const txt = el("span", "house-inv__text");
      txt.append(el("b", "house-inv__name", item.name), el("span", "house-inv__meta", (item.style ? item.style + " · " : "") + gearFxText(item.fx)));
      row.append(im, txt, el("span", "house-inv__state" + (wearers.length ? " is-on" : ""), wearers.length ? "angelegt bei " + wearers.join(", ") : "im Besitz"));
      houseInventoryEl.append(row);
    }
  }
  function renderHouseMenu() {
    if (housePlayerInput && document.activeElement !== housePlayerInput) housePlayerInput.value = playerName;
    if (houseNameNote && !houseNameNote.dataset.keep) houseNameNote.textContent = playerName ? "Dein Name: " + playerName : "Noch kein Name gespeichert.";
    renderHouseInventory();
  }
  function openHouseMenu() {
    if (!houseModal || !ready) return false;
    if (modalOpen) closeBookSilent();
    if (petOpen) { petOpen = false; petModal.hidden = true; currentPetId = null; }
    if (debugOpen) { debugOpen = false; debugModal.hidden = true; }
    if (incubatorModalOpen) closeIncubator(true);
    if (workOpen) closeWorkSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (decoOpen) { decoOpen = false; if (decoModal) decoModal.hidden = true; }
    if (penOpen) closePenSilent();
    if (cityOpen) closeCityPlace(true);
    if (settingsOpen) closeSettings(false);
    syncStorageUpgrade();
    storageMsg = "";
    storageMsgShort = false;
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    penHovered = false;
    crateHovered = false;
    storageHover = false;
    canvas.style.cursor = "default";
    loadPlayerName();
    if (houseNameNote) delete houseNameNote.dataset.keep;
    houseOpen = true;
    houseModal.hidden = false;
    syncBodyLock();
    renderHouseMenu();
    const closeBtn = houseModal.querySelector(".modal__close");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
    return true;
  }
  function closeHouseMenu(silent) {
    if (!houseOpen) return;
    houseOpen = false;
    if (houseModal) houseModal.hidden = true;
    if (!silent) {
      syncBodyLock();
      redrawNow();
    }
  }
  function doSavePlayerName() {
    if (!housePlayerInput) return;
    const nm = savePlayerName(housePlayerInput.value);
    if (housePlayerInput) housePlayerInput.value = nm;
    if (houseNameNote) {
      houseNameNote.textContent = nm ? "Gespeichert: " + nm : "Name gelöscht.";
      houseNameNote.dataset.keep = "1";
    }
    renderHouseInventory();
  }
  function hookHouseUi() {
    if (!houseModal) return;
    houseModal.querySelectorAll("[data-close-house]").forEach((n) => n.addEventListener("click", () => closeHouseMenu(false)));
    if (houseNameSave) houseNameSave.addEventListener("click", doSavePlayerName);
    if (housePlayerInput) {
      housePlayerInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") { ev.preventDefault(); doSavePlayerName(); }
      });
      housePlayerInput.addEventListener("input", () => {
        if (houseNameNote) delete houseNameNote.dataset.keep;
      });
    }
    if (houseOpenSettings) houseOpenSettings.addEventListener("click", () => {
      if (houseOpen) { closeHouseMenu(true); syncBodyLock(); }
      openSettings();
    });
  }
  hookHouseUi();

  /* ============================================================
     Runde 43: Hausstufen (3 Skins), Bau-Katalog, Zuneigung und Futtertrog
     ============================================================ */
  function rawNameShort(k) { return k === "holz" ? "Holz" : k === "stein" ? "Stein" : "Erz"; }
  function rawCostText(cost) {
    const parts = [];
    for (const k of ["holz", "stein", "erz"]) { const n = (cost && cost[k]) || 0; if (n > 0) parts.push(n + " " + rawNameShort(k)); }
    return parts.join(" · ") || "kostenlos";
  }
  function canAffordCost(cost) {
    for (const k of ["holz", "stein", "erz"]) if ((resources[k] || 0) < ((cost && cost[k]) || 0)) return false;
    return true;
  }
  function payCost(cost) {
    for (const k of ["holz", "stein", "erz"]) { const n = (cost && cost[k]) || 0; if (n > 0) resources[k] = Math.max(0, (resources[k] || 0) - n); }
  }
  function rawCostMissing(cost) {
    const parts = [];
    for (const k of ["holz", "stein", "erz"]) {
      const need = (cost && cost[k]) || 0;
      const have = resources[k] || 0;
      if (have < need) parts.push((need - have) + " " + rawNameShort(k));
    }
    return parts.join(" · ") || "nichts";
  }

  function houseLevelDefs() {
    const sc = manifest && manifest.scene && manifest.scene.house;
    return sc && Array.isArray(sc.levels) ? sc.levels : [];
  }
  function houseLevelDef(id) {
    const list = houseLevelDefs();
    return list.find((l) => l.id === id) || list.find((l) => l.id === 2) || list[0] || null;
  }
  function maxUnlockedHouseLevel() {
    let m = 1;
    for (const id of [1, 2, 3]) if (houseState.unlocked[id]) m = Math.max(m, id);
    return m;
  }
  // Setzt die geskalierten Maße der Hausstufe in Layout, Prop und BUILD_TOP (Position bleibt).
  function setHouseGeometry(def) {
    if (!def || !layout.house) return;
    const w = +(def.w * FS).toFixed(2), h = +(def.h * FS).toFixed(2), topH = +(def.topH * FS).toFixed(2);
    layout.house.w = w; layout.house.h = h; layout.house.yo = -h;
    BUILD_TOP.house = topH;
    const hp = props.find((p) => p.id === "house");
    if (hp) {
      hp.x = +(layout.house.ax - w / 2).toFixed(2);
      hp.y = +(layout.house.ay - h).toFixed(2);
      hp.w = w; hp.h = h; hp.baseY = layout.house.ay;
    }
    houseState.def = def;
  }
  function findHouseSpot(def, startAx, startAy) {
    const w = def.w * FS, topH = def.topH * FS;
    const clampAx = (v) => Math.round(clampNum(v, 28 + w / 2, 612 - w / 2));
    const clampAy = (v) => Math.round(clampNum(v, 40 + topH + 2, 344));
    const offs = [{ dx: 0, dy: 0, d: -1 }];
    for (let dy = -6; dy <= 6; dy++) for (let dx = -10; dx <= 10; dx++) if (dx || dy) offs.push({ dx, dy, d: dx * dx + dy * dy * 1.25 });
    offs.sort((a, b) => a.d - b.d);
    const seen = new Set();
    for (const o of offs) {
      const ax = clampAx(startAx + o.dx * 10), ay = clampAy(startAy + o.dy * 9);
      const key = ax + "," + ay;
      if (seen.has(key)) continue;
      seen.add(key);
      if (placementValid("house", ax, ay)) return { ax, ay };
    }
    return null;
  }
  function applyHouseLevelFromState() {
    const def = houseLevelDef(houseState.skin) || houseLevelDef(2);
    if (!def) return;
    setHouseGeometry(def);
    if (!placementValid("house", layout.house.ax, layout.house.ay)) {
      const spot = findHouseSpot(def, layout.house.ax, layout.house.ay);
      if (spot) { layout.house.ax = spot.ax; layout.house.ay = spot.ay; }
    }
    const img = houseLevelImgs[def.id];
    if (img) propImgs.house = img;
    spriteGlowCache.delete("house");
    syncBuildingProps();
    buildSilhouettes();
  }
  function applyHouseSkin(id, opts) {
    opts = opts || {};
    if (!manifest || !layout.house) return { ok: false, reason: "notready" };
    const def = houseLevelDef(id);
    if (!def || def.id !== id) return { ok: false, reason: "unknown" };
    if (!houseState.unlocked[id]) return { ok: false, reason: "locked" };
    const prevSkin = houseState.skin, prevDef = houseState.def || houseLevelDef(prevSkin);
    const prevAx = layout.house.ax, prevAy = layout.house.ay;
    setHouseGeometry(def);
    let ax = prevAx, ay = prevAy;
    if (!placementValid("house", ax, ay)) {
      const spot = findHouseSpot(def, ax, ay);
      if (!spot) {
        setHouseGeometry(prevDef || def);
        layout.house.ax = prevAx; layout.house.ay = prevAy;
        houseState.skin = prevSkin;
        syncBuildingProps();
        return { ok: false, reason: "nospace" };
      }
      ax = spot.ax; ay = spot.ay;
    }
    layout.house.ax = Math.round(ax); layout.house.ay = Math.round(ay);
    const img = houseLevelImgs[id];
    if (img) propImgs.house = img;
    setHouseGeometry(def);
    houseState.skin = id;
    spriteGlowCache.delete("house");
    syncBuildingProps();
    buildSilhouettes();
    smokePuffs.length = 0;
    smokeSeeded = false;
    groundDirty = true;
    buildGround();
    for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id)) clampRoam(a);
    if (!opts.silent) {
      saveProgress();
      updateHud();
      renderHouseMenu();
      redrawNow();
    }
    return { ok: true, moved: layout.house.ax !== prevAx || layout.house.ay !== prevAy };
  }
  function unlockHouseLevel(id) {
    if (id === 1 || id === 2) return { ok: true, already: true };
    if (houseState.unlocked[id]) return { ok: true, already: true };
    const def = houseLevelDef(id);
    if (!def || def.id !== id) return { ok: false, reason: "unknown" };
    const cost = HOUSE_COST[id];
    if (cost && !canAffordCost(cost)) return { ok: false, reason: "poor" };
    if (cost) payCost(cost);
    houseState.unlocked[id] = true;
    const res = applyHouseSkin(id, { silent: true });
    saveProgress();
    updateHud();
    if (houseOpen) renderHouseMenu();
    redrawNow();
    return { ok: true, skin: res && res.ok ? id : houseState.skin, placed: !!(res && res.ok) };
  }

  function troughProp() { return props.find((p) => p.id === "trough") || null; }
  function troughBuilt() { return !!buildState.trog; }
  function troughHitTest(pt) {
    if (sceneMode !== "farm" || !troughBuilt()) return false;
    const tp = troughProp();
    if (!tp || tp.hidden) return false;
    return pt.x >= tp.x - 2 && pt.x <= tp.x + tp.w + 2 && pt.y >= tp.y - 2 && pt.y <= tp.baseY + 2;
  }
  function addExtraLantern(x, y) {
    const L = { id: "lantern-extra", x: Math.round(x), y: Math.round(y), r: 60 * FS };
    layout.lanterns.push(L);
    if (!propImgs[L.id]) propImgs[L.id] = propImgs["lantern-junction"] || propImgs.lantern || null;
    props.push({
      id: L.id, kind: "lantern", src: "lantern.png",
      x: L.x - LANTERN_W / 2, y: L.y - LANTERN_H, w: LANTERN_W, h: LANTERN_H, baseY: L.y,
      light: { x: L.x, y: L.y - LANTERN_HEAD, r: L.r },
    });
    syncLanternProps();
    for (let i = grass.length - 1; i >= 0; i--) if (Math.hypot(grass[i].x - L.x, grass[i].y - L.y) < 14) removeGrass(grass[i]);
    return L;
  }
  function extraLanternSpotOk(x, y) {
    if (!lampValid("lantern-extra", x, y)) return false;
    const r = { x0: x - 7, y0: y - 12, x1: x + 7, y1: y + 4 };
    if (layout.storage && rectsOverlap(r, storageFoot(layout.storage.x, layout.storage.y))) return false;
    if (layout.incubator && incubator.owned && rectsOverlap(r, { x0: layout.incubator.x - 20 * FS, y0: layout.incubator.y - layout.incubator.baseY - 2, x1: layout.incubator.x + 20 * FS, y1: layout.incubator.y + 3 })) return false;
    const tp = troughProp();
    if (tp && !tp.hidden && rectsOverlap(r, { x0: tp.x, y0: tp.y, x1: tp.x + tp.w, y1: tp.baseY + 2 })) return false;
    if (rectsOverlap(r, crateRect())) return false;
    return true;
  }
  function findExtraLanternSpot() {
    const cands = [[556, 286], [86, 268], [468, 250], [180, 274], [250, 286], [540, 238], [118, 286], [404, 300], [596, 206], [62, 210], [200, 206], [340, 196]];
    for (const [x, y] of cands) if (extraLanternSpotOk(x, y)) return { x, y };
    for (let y = 120; y <= 332; y += 12) for (let x = 44; x <= 596; x += 12) if (extraLanternSpotOk(x, y)) return { x, y };
    return null;
  }
  function buildExtraLantern() {
    if (buildState.laterne || lampById("lantern-extra")) return false;
    const spot = findExtraLanternSpot();
    if (!spot) return false;
    addExtraLantern(spot.x, spot.y);
    buildState.laterne = true;
    return true;
  }
  function ensureExtraLantern() {
    if (!buildState.laterne || lampById("lantern-extra")) return;
    let pos = pendingLanternPos["lantern-extra"] || null;
    let x = pos ? clampNum(pos.x, 34, 606) : null, y = pos ? clampNum(pos.y, 104, 338) : null;
    if (x == null || y == null || !extraLanternSpotOk(x, y)) {
      const s = findExtraLanternSpot();
      if (!s) { addExtraLantern(596, 300); return; }
      x = s.x; y = s.y;
    }
    addExtraLantern(x, y);
  }
  function buildTrog() {
    if (buildState.trog) return false;
    buildState.trog = true;
    const tp = troughProp();
    if (tp) tp.hidden = false;
    syncBuildingProps();
    return true;
  }
  function buildIncubatorFree() {
    if (incubator.owned) return false;
    incubator.owned = true;
    syncIncubatorProps();
    const I = layout.incubator;
    if (I) for (const a of animals) if (!inPen(a.id) && !stationOfAnimal(a.id) && Math.hypot(a.x - I.x, a.y - I.y) < 30) clampRoam(a);
    if (cityOpen) renderCityPlace();
    return true;
  }
  const BUILD_ITEMS = [
    { id: "trog", name: "Futtertrog", desc: "Trog mit Heu und Körnern. Tiere kommen zum Fressen und fassen Zutrauen.", level: 1, cost: { holz: 40, stein: 15, erz: 0 }, icon: "trough.png", built: () => !!buildState.trog, make: () => buildTrog() },
    { id: "incubator", name: "Brutkasten", desc: "Holzkasten mit Glasfenster – hier schlüpfen Eier.", level: 2, cost: { holz: 60, stein: 30, erz: 12 }, icon: "incubator.png", built: () => !!incubator.owned, make: () => buildIncubatorFree() },
    { id: "laterne", name: "Zusätzliche Hof-Laterne", desc: "Eine dritte Laterne für den Hof – leuchtet den Weg aus.", level: 3, cost: { holz: 25, stein: 8, erz: 18 }, icon: "lantern.png", built: () => !!buildState.laterne, make: () => buildExtraLantern() },
    // Schon vorhandene Gebäude: generisch als „gebaut“ geführt, damit sie nicht im Menü auftauchen.
    { id: "scheune", name: "Scheune", desc: "Mit Tier-Buch für alle Tiere.", level: 1, cost: { holz: 80, stein: 40, erz: 0 }, icon: "shed.png", built: () => true, make: () => false },
    { id: "gehege", name: "Stallgehege", desc: "Hier wohnen die Tiere im Stall.", level: 1, cost: { holz: 70, stein: 30, erz: 0 }, icon: "pen-front.png", built: () => true, make: () => false },
    { id: "briefkasten", name: "Briefkasten", desc: "Post aus Moosstadt.", level: 1, cost: { holz: 20, stein: 5, erz: 0 }, icon: "mailbox.png", built: () => true, make: () => false },
    { id: "lager", name: "Lager", desc: "Kisten und Fass für Tier-Produkte.", level: 1, cost: { holz: 50, stein: 20, erz: 0 }, icon: "storage.png", built: () => true, make: () => false },
  ];
  function buildItem(id) {
    const item = BUILD_ITEMS.find((it) => it.id === id);
    if (!item) return { ok: false, reason: "unknown" };
    if (item.built()) return { ok: false, reason: "built" };
    if (!houseState.unlocked[item.level]) return { ok: false, reason: "level" };
    if (!canAffordCost(item.cost)) return { ok: false, reason: "poor" };
    const made = item.make();
    if (made === false) return { ok: false, reason: "failed" };
    payCost(item.cost);
    groundDirty = true;
    buildGround();
    saveProgress();
    updateHud();
    if (houseOpen) renderHouseMenu();
    redrawNow();
    return { ok: true, id };
  }

  function renderHouseMats() {
    if (!houseMatsEl) return;
    const text = "Material: Holz " + P.fmt(resources.holz || 0) + " · Stein " + P.fmt(resources.stein || 0) + " · Erz " + P.fmt(resources.erz || 0);
    houseMatsEl.textContent = "";
    houseMatsEl.title = text;
    houseMatsEl.setAttribute("aria-label", text);
    for (const k of ["holz", "stein", "erz"]) {
      const chip = el("span", "res-chip");
      chip.title = rawNameShort(k) + ": " + P.fmt(resources[k] || 0);
      chip.append(resIcon("icon-" + k + ".png"), el("b", null, P.fmt(resources[k] || 0)));
      houseMatsEl.append(chip);
    }
  }
  // Runde 54: Kosten als Rohstoff-Chips (Symbol + Zahl); rote Chips, wenn Material fehlt.
  function rawCostEl(cost) {
    const wrap = el("span", "cost-chips");
    for (const k of ["holz", "stein", "erz"]) {
      const n = (cost && cost[k]) || 0;
      if (n <= 0) continue;
      const short = (resources[k] || 0) < n;
      const chip = el("span", "cost-chip" + (short ? " is-short" : ""));
      chip.title = rawNameShort(k) + ": " + n + " nötig · " + P.fmt(resources[k] || 0) + " vorhanden";
      chip.append(resIcon("icon-" + k + ".png"), el("b", null, String(n)));
      wrap.append(chip);
    }
    if (!wrap.childElementCount) wrap.append(el("span", "cost-free", "frei"));
    return wrap;
  }
  function renderHouseLevels() {
    if (houseLevelNoteEl) {
      houseLevelNoteEl.textContent = houseState.unlocked[3]
        ? "Alle drei Stufen sind frei. Wähle eine Stufe als Skin für dein Haus – die Größe passt sich an, die Wege werden neu gelegt."
        : "Stufe 1 ist von Anfang an wählbar, Stufe 2 ist unser Zuhause. Stufe 3 schaltest du mit gesammelten Rohstoffen frei und kannst danach zwischen allen drei Skins wechseln.";
    }
    if (!houseLevelsEl) return;
    houseLevelsEl.textContent = "";
    const list = houseLevelDefs();
    if (!list.length) { houseLevelsEl.append(el("p", "house-empty", "Keine Hausstufen im Manifest gefunden.")); return; }
    for (const lv of list) {
      const id = lv.id;
      const unlocked = !!houseState.unlocked[id];
      const active = houseState.skin === id;
      const card = el("div", "house-level" + (active ? " is-active" : "") + (unlocked ? "" : " is-locked"));
      card.dataset.level = String(id);
      const img = document.createElement("img");
      img.className = "house-level__img";
      img.src = BASE + lv.src;
      img.alt = lv.name || ("Hausstufe " + id);
      img.draggable = false;
      card.append(img, el("strong", "house-level__name", lv.name || ("Stufe " + id)), el("span", "house-level__desc", HOUSE_DESC[id] || ""));
      if (unlocked) {
        if (active) {
          card.append(el("span", "house-level__state is-active", "Aktiv"));
        } else {
          const btn = el("button", "house-level__btn", "Wählen");
          btn.type = "button";
          btn.addEventListener("click", () => {
            const r = applyHouseSkin(id);
            if (r && r.ok) hatchToastNow((lv.name || "Haus") + " gewählt");
            else if (r && r.reason === "nospace") hatchToastNow("Kein Platz für diese Hausstufe – bitte erst etwas freiräumen");
            renderHouseMenu();
          });
          card.append(btn);
        }
      } else {
        const cost = HOUSE_COST[id];
        const afford = !cost || canAffordCost(cost);
        const costEl = el("span", "house-level__cost" + (afford ? "" : " is-short"));
        costEl.title = "Kosten: " + rawCostText(cost) + (afford ? "" : " · es fehlt: " + rawCostMissing(cost));
        costEl.append(rawCostEl(cost));
        card.append(costEl);
        const btn = el("button", "house-level__btn", "Ausbauen");
        btn.type = "button";
        btn.disabled = !afford;
        btn.addEventListener("click", () => {
          const r = unlockHouseLevel(id);
          if (r && r.ok) hatchToastNow((lv.name || "Haus") + " ausgebaut!");
          renderHouseMenu();
        });
        card.append(btn);
      }
      houseLevelsEl.append(card);
    }
  }
  function renderHouseBuild() {
    const open = BUILD_ITEMS.filter((it) => !it.built());
    if (houseBuildNoteEl) {
      houseBuildNoteEl.textContent = open.length
        ? "Mit gesammelten Rohstoffen (Holz, Stein, Erz) baust du neue Hof-Gebäude. Gebautes verschwindet aus dieser Liste. Voraussetzung ist die passende Hausstufe."
        : "Alles gebaut – zurzeit ist nichts offen.";
    }
    if (!houseBuildEl) return;
    houseBuildEl.textContent = "";
    for (const it of open) {
      const lvOk = !!houseState.unlocked[it.level];
      const afford = canAffordCost(it.cost);
      const row = el("div", "house-build__row" + (lvOk ? "" : " is-locked"));
      row.dataset.item = it.id;
      const im = document.createElement("img");
      im.className = "house-build__icon";
      im.src = BASE + it.icon;
      im.alt = "";
      im.width = 32; im.height = 32; im.draggable = false;
      const txt = el("span", "house-build__text");
      txt.append(el("strong", "house-build__name", it.name), el("span", "house-build__desc", it.desc));
      const costEl = el("span", "house-build__cost" + (afford ? "" : " is-short"));
      costEl.title = "Kosten: " + rawCostText(it.cost) + (afford ? "" : " · es fehlt: " + rawCostMissing(it.cost));
      costEl.append(rawCostEl(it.cost));
      row.append(im, txt, costEl);
      if (!lvOk) row.append(el("span", "house-build__need", "Braucht Hausstufe " + it.level));
      const btn = el("button", "house-build__btn", "Bauen");
      btn.type = "button";
      btn.disabled = !lvOk || !afford;
      btn.addEventListener("click", () => {
        const r = buildItem(it.id);
        if (r && r.ok) hatchToastNow(it.name + " gebaut!" + (it.id === "trog" ? " Klicke den Trog an, um Tiere zu füttern." : ""));
        renderHouseMenu();
      });
      row.append(btn);
      houseBuildEl.append(row);
    }
  }
  // Runde 48: Lagerstufe im Haus-Menü (Ausbau mit Holz/Stein/Erz, Bauzeit, Edelstein-Abkürzung)
  function renderHouseStorage() {
    const lvl = storageState.level;
    const cap = storageCapacity();
    const used = storageTotal();
    const free = Math.max(0, cap - used);
    const active = storageUpgradeActive();
    const max = lvl >= P.STORAGE_LEVELS;
    const nextCost = max ? null : P.storageUpgradeCost(lvl);
    const nextMin = max ? 0 : P.storageUpgradeMinutes(lvl);
    if (houseStorageNoteEl) {
      houseStorageNoteEl.textContent = "Lagerstufe " + lvl + " von " + P.STORAGE_LEVELS + " · " + P.fmt(cap) + " Plätze für Tier-Produkte (" + P.fmt(used) + " belegt, " + P.fmt(free) + " frei). Der Ausbau kostet nur Holz, Stein und Erz aus den Rohstoffgebieten. Die Bauzeit läuft auch weiter, wenn das Spiel geschlossen ist – mit Edelsteinen (1 ◆ je angefangene 10 Minuten) kürzt du sie ab.";
    }
    if (!houseStorageEl) return;
    houseStorageEl.textContent = "";
    if (storageMsg) houseStorageEl.append(el("p", "house-storage__msg" + (storageMsgShort ? " is-short" : ""), storageMsg));
    const row = el("div", "house-storage__row");
    const txt = el("div", "house-storage__text");
    txt.append(el("strong", "house-storage__name", "Lagerstufe " + lvl + " / " + P.STORAGE_LEVELS), el("span", "house-storage__cap", P.fmt(cap) + " Plätze · " + P.fmt(used) + " belegt · " + P.fmt(free) + " frei"));
    row.append(txt);
    if (max) {
      row.append(el("span", "house-storage__max", "Maximalstufe erreicht"));
      houseStorageEl.append(row);
      return;
    }
    if (active) {
      const rem = storageRemainingMs();
      const gems = P.storageSkipGems(Math.max(1, rem));
      row.append(el("span", "house-storage__cost", "Ziel: Stufe " + storageState.upgradeTo + " · " + P.storageCapacityFor(storageState.upgradeTo) + " Plätze"));
      houseStorageEl.append(row);
      const runRow = el("div", "house-storage__run");
      const bar = el("div", "house-storage__bar");
      const fill = el("span", "house-storage__fill");
      const totalMs = Math.max(1, P.storageUpgradeMinutes(lvl) * 60000);
      fill.style.width = Math.max(0, Math.min(100, Math.round((1 - rem / totalMs) * 100))) + "%";
      fill.dataset.storageFill = "1";
      bar.append(fill);
      const timer = el("span", "house-storage__timer", "Ausbau auf Stufe " + storageState.upgradeTo + " läuft · noch " + fmtStorageTime(rem) + " · Abkürzung: " + gems + " ◆");
      timer.dataset.storageTimer = "1";
      const skip = el("button", "house-build__btn house-storage__btn", "Mit " + gems + " ◆ überspringen");
      skip.type = "button";
      skip.id = "storage-skip-btn";
      skip.dataset.storageSkip = "1";
      skip.disabled = gemsWallet < gems;
      skip.addEventListener("click", () => skipStorageUpgrade());
      runRow.append(bar, timer, skip);
      houseStorageEl.append(runRow);
      return;
    }
    const afford = canAffordCost(nextCost);
    const upCost = el("span", "house-storage__cost" + (afford ? "" : " is-short"));
    upCost.title = "Nächste Stufe: " + rawCostText(nextCost) + " · " + nextMin + " Min." + (afford ? "" : " · es fehlt: " + rawCostMissing(nextCost));
    upCost.append(el("span", "house-storage__lead", "Nächste Stufe"), rawCostEl(nextCost), el("span", "house-storage__time", nextMin + " Min."));
    row.append(upCost);
    const up = el("button", "house-build__btn house-storage__btn", "Lager ausbauen");
    up.type = "button";
    up.id = "storage-upgrade-btn";
    up.title = afford ? "Kosten zahlen und Ausbau starten" : "Nicht genug Material";
    up.addEventListener("click", () => buyStorageUpgrade());
    row.append(up);
    houseStorageEl.append(row);
  }
  function updateHouseStorageLive() {
    if (!houseOpen || !houseStorageEl || !storageUpgradeActive()) return;
    const fill = houseStorageEl.querySelector("[data-storage-fill]");
    const timer = houseStorageEl.querySelector("[data-storage-timer]");
    const skip = houseStorageEl.querySelector("[data-storage-skip]");
    const lvl = storageState.level;
    const totalMs = Math.max(1, P.storageUpgradeMinutes(lvl) * 60000);
    const rem = storageRemainingMs();
    const gems = P.storageSkipGems(Math.max(1, rem));
    if (fill) fill.style.width = Math.max(0, Math.min(100, Math.round((1 - rem / totalMs) * 100))) + "%";
    if (timer) timer.textContent = "Ausbau auf Stufe " + storageState.upgradeTo + " läuft · noch " + fmtStorageTime(rem) + " · Abkürzung: " + gems + " ◆";
    if (skip) {
      skip.textContent = "Mit " + gems + " ◆ überspringen";
      skip.disabled = gemsWallet < gems;
    }
  }
  function renderHouseMenu() {
    if (housePlayerInput && document.activeElement !== housePlayerInput) housePlayerInput.value = playerName;
    if (houseNameNote && !houseNameNote.dataset.keep) houseNameNote.textContent = playerName ? "Dein Name: " + playerName : "Noch kein Name gespeichert.";
    renderHouseInventory();
    renderHouseMats();
    renderHouseLevels();
    renderHouseStorage();
    renderHouseBuild();
  }

  /* ---------- Runde 43: Zuneigung (10 Stufen, 12-h-Takt, max nach 28 Einheiten) ---------- */
  function affectionPoints(id) { return Math.max(0, Math.min(AFFECTION_MAX, Math.floor(Number(affection.points[id]) || 0))); }
  function affectionLevelOf(points) { let l = 0; for (const t of AFFECTION_STEPS) { if (points >= t) l++; else break; } return l; }
  function affectionInfo(id, now) {
    const t = now == null ? Date.now() : now;
    const points = affectionPoints(id);
    const level = affectionLevelOf(points);
    const max = points >= AFFECTION_MAX;
    let next = null;
    for (const s of AFFECTION_STEPS) if (points < s) { next = s; break; }
    const last = Number(affection.lastGain[id]) || 0;
    const remainMs = max ? 0 : Math.max(0, AFFECTION_COOLDOWN_MS - Math.max(0, t - last));
    return { points, level, max, next, nextIn: next == null ? 0 : next - points, remainMs, ready: !max && remainMs <= 0 };
  }
  function fmtAffectionWait(ms) {
    const totalMin = Math.max(1, Math.ceil(ms / 60000));
    const h = Math.floor(totalMin / 60), m = totalMin % 60;
    if (h <= 0) return m + " Min.";
    return h + " Std." + (m > 0 ? " " + m + " Min." : "");
  }
  function gainAffection(id, now) {
    if (!id) return false;
    const t = now == null ? Date.now() : now;
    const info = affectionInfo(id, t);
    if (info.max || !info.ready) return false;
    const nextPoints = Math.min(AFFECTION_MAX, info.points + 1);
    affection.points[id] = nextPoints;
    affection.lastGain[id] = t;
    const afterLevel = affectionLevelOf(nextPoints);
    if (afterLevel > info.level) hatchToastNow((nameOf(id) || "Dein Tier") + " erreicht Zuneigung Stufe " + afterLevel + "!");
    saveProgress();
    return true;
  }
  function renderPetAffection() {
    if (!currentPetId) return;
    const info = affectionInfo(currentPetId);
    let pct = 100;
    if (!info.max) {
      const prev = info.level > 0 ? AFFECTION_STEPS[info.level - 1] : 0;
      const nextT = AFFECTION_STEPS[info.level];
      pct = Math.round(((info.points - prev) / Math.max(1, nextT - prev)) * 100);
    }
    if (petAffFill) petAffFill.style.width = Math.max(0, Math.min(100, pct)) + "%";
    if (petAffMeta) petAffMeta.textContent = info.max ? "Stufe 10 von 10 · Maximalstufe erreicht" : "Stufe " + info.level + " von 10 · " + info.points + "/" + AFFECTION_MAX + " Zuneigung";
    if (petAffHint) petAffHint.textContent = info.max ? "Maximalstufe erreicht – dein Tier vertraut dir voll." : info.ready ? "Streicheln oder Füttern bringt jetzt +1 Zuneigung." : "Nächste Zuneigung in " + fmtAffectionWait(info.remainMs);
  }

  /* ---------- Runde 43: Futtertrog-Fenster ---------- */
  function openFeed() {
    if (!ready || !feedModal || !troughBuilt()) return false;
    if (houseOpen) closeHouseMenu(true);
    if (incubatorModalOpen) closeIncubator(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) { petOpen = false; petModal.hidden = true; currentPetId = null; }
    if (debugOpen) { debugOpen = false; debugModal.hidden = true; }
    if (workOpen) closeWorkSilent();
    if (cityOpen) closeCityPlace(true);
    if (penOpen) closePenSilent();
    if (decoOpen) { decoOpen = false; if (decoModal) decoModal.hidden = true; }
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (mailOpen) closeMail(true);
    if (settingsOpen) closeSettings(false);
    hoveredId = null; hoveredHare = null; crateHovered = false; decoHover = null; shedHovered = false; houseHovered = false; penHovered = false; gateHovered = false; cityGateHovered = false; wildGateHovered = false; lampHover = null; hoverStorage = false; incubatorHover = false; mailboxHovered = false; troughHover = false;
    canvas.style.cursor = "default";
    feedOpen = true;
    feedModal.hidden = false;
    syncBodyLock();
    renderFeed();
    if (feedCloseBtn) feedCloseBtn.focus({ preventScroll: true });
    return true;
  }
  function closeFeed(silent) {
    if (!feedOpen) return;
    feedOpen = false;
    if (feedModal) feedModal.hidden = true;
    if (!silent) {
      syncBodyLock();
      redrawNow();
    }
  }
  function feedAnimal(id, opts) {
    const a = animals.find((x) => x.id === id);
    if (!a) return { ok: false, reason: "unknown" };
    if (!troughBuilt()) return { ok: false, reason: "notrough" };
    const gained = gainAffection(id);
    const foot = a.meta && a.meta.footY ? a.meta.footY : 24;
    for (let i = 0; i < 4; i++) {
      hearts.push({
        x: a.x + (Math.random() - 0.5) * 18,
        y: a.y - foot - 4 + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 6,
        vy: 13 + Math.random() * 8,
        t: -i * 0.14,
        seed: Math.random() * 6,
        big: i === 0,
      });
    }
    saveProgress();
    if (feedOpen) renderFeed();
    if (petOpen && currentPetId === id) renderPetAffection();
    if (!(opts && opts.silent)) hatchToastNow("Mampf! " + (nameOf(id) || "Dein Tier") + " frisst aus dem Trog." + (gained ? " +1 Zuneigung" : ""));
    redrawNow();
    return { ok: true, gained };
  }
  function renderFeed() {
    if (feedTitle) feedTitle.textContent = "Tiere füttern";
    if (feedHint) feedHint.textContent = "Futter aus dem Trog: Einmal alle 12 Stunden bringt Füttern (oder Streicheln) +1 Zuneigung. Öfter füttern macht die Tiere trotzdem glücklich.";
    if (!feedList) return;
    feedList.textContent = "";
    if (!animals.length) {
      feedList.append(el("p", "feed-empty", "Noch keine Tiere auf dem Hof. Im Tierladen in Moosstadt findest du neue Gefährten."));
      return;
    }
    for (const a of animals) {
      const meta = a.meta || metaOf(a.id) || {};
      const info = affectionInfo(a.id);
      const row = el("div", "feed-row" + (info.max ? " is-max" : info.ready ? " is-ready" : ""));
      row.dataset.animal = a.id;
      const who = el("div", "feed-row__who");
      const feedName = el("strong", "feed-row__name");
      const feedFace = document.createElement("img");
      feedFace.className = "portrait-mini";
      feedFace.src = portraitUrl(a.id);
      feedFace.alt = "";
      feedFace.width = 28;
      feedFace.height = 28;
      feedName.append(feedFace, document.createTextNode(nameOf(a.id)));
      who.append(feedName, el("span", "feed-row__meta", (meta.name || a.id) + " · Stufe " + info.level + "/10"));
      const status = el("span", "feed-row__status" + (info.ready ? " is-ready" : ""), info.max ? "Maximalstufe erreicht" : info.ready ? "+1 Zuneigung möglich" : "Pause noch " + fmtAffectionWait(info.remainMs));
      const btn = el("button", "feed-row__btn", "Füttern");
      btn.type = "button";
      btn.addEventListener("click", () => { feedAnimal(a.id); });
      row.append(who, status, btn);
      feedList.append(row);
    }
  }
  function hookFeedUi() {
    if (!feedModal) return;
    feedModal.querySelectorAll("[data-close-feed]").forEach((n) => n.addEventListener("click", () => closeFeed(false)));
  }

  function syncBuildStateProps() {
    const tp = troughProp();
    if (tp) tp.hidden = !buildState.trog;
    syncIncubatorProps();
  }
  function applyProgressToWorld() {
    syncBuildStateProps();
    if (layout.house && manifest && manifest.scene && manifest.scene.house) applyHouseLevelFromState();
    if (!lampById("lantern-extra")) {
      if (buildState.laterne) ensureExtraLantern();
    }
    syncLanternProps();
    syncBuildingProps();
    syncIncubatorProps();
    groundDirty = true;
    buildGround();
  }

  function syncBodyLock() {
    document.body.classList.toggle("modal-open", modalOpen || petOpen || houseOpen || debugOpen || workOpen || cityOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen || incubatorModalOpen || run.active);
  }

  /* ============================================================
     Runde 12: Stallgehege und Roster (max. 10 Tiere auf dem Hof)
     ============================================================ */

  function inPen(id) {
    return penIds.indexOf(id) >= 0;
  }

  // Runde 16: im Gehege laufen höchstens 2 Tiere – automatisch die mit dem höchsten Level
  function penShowLimit() {
    return (manifest && manifest.scene && manifest.scene.roster && manifest.scene.roster.penShow) || 2;
  }
  function penLevel(id) {
    return levelOf(id);
  }
  function penAutoIds() {
    return penIds.slice().sort((a, b) => penLevel(b) - penLevel(a) || a.localeCompare(b)).slice(0, penShowLimit());
  }
  function penShowSet() {
    return penShowIds.filter((x) => inPen(x)).slice(0, penShowLimit());
  }
  function penShown(id) {
    if (!inPen(id)) return false;
    if (penIds.length <= penShowLimit()) return true;
    const sel = penShowSet();
    if (sel.length) return sel.indexOf(id) >= 0;
    return penAutoIds().indexOf(id) >= 0;
  }
  function togglePenShow(id) {
    if (!inPen(id) || penIds.length <= penShowLimit()) return false;
    let sel = penShowSet();
    if (sel.indexOf(id) >= 0) sel = sel.filter((x) => x !== id);
    else {
      if (sel.length >= penShowLimit()) sel.shift();
      sel.push(id);
    }
    penShowIds = sel;
    if (penOpen) renderPenModal();
    redrawNow();
    return true;
  }
  function resetPenShow() {
    penShowIds = [];
    if (penOpen) renderPenModal();
    redrawNow();
  }

  function rosterCount() {
    return animals.length - penIds.length;
  }

  function penInner() {
    return (penInfo && penInfo.inner) || { x0: 505, x1: 593, y0: 150, y1: 166 };
  }

  // how far a pen animal may walk left and right inside the fence
  function penSpot(a) {
    const inn = penInner();
    const e = (a.meta && a.meta.ext) || { left: 14, right: 14 };
    const mid = (inn.x0 + inn.x1) / 2;
    const lo = Math.min(inn.x0 + e.left * 0.6 * FS, mid);
    const hi = Math.max(inn.x1 - e.right * 0.6 * FS, mid);
    return { lo, hi, y0: inn.y0 + 2, y1: inn.y1 };
  }

  function placeInPen(a, random) {
    const s = penSpot(a);
    const mid = (s.lo + s.hi) / 2;
    a.x = random ? s.lo + Math.random() * (s.hi - s.lo) : mid;
    a.y = random ? s.y0 + Math.random() * (s.y1 - s.y0) : (s.y0 + s.y1) / 2;
    a.penTX = a.x;
    a.penTY = a.y;
    a.penMoving = false;
    a.penWait = 1.5 + Math.random() * 4;
    a.dir = Math.random() < 0.5 ? -1 : 1;
    a.mode = "idle";
    a.act = null;
    a.goal = null;
    a.puddle = -1;
    a.t = 0;
    a.splashT = 0;
  }

  // pen animals stay inside the closed fence: short strolls, then a rest
  function updatePenAnimals(dt) {
    if (!penIds.length) return;
    for (const a of animals) {
      if (!inPen(a.id)) continue;
      if (!penShown(a.id)) {
        // verdeckt im Stall: nur parken, nicht bewegen und nicht zeichnen
        if (a.mode !== "idle" || a.act) { a.mode = "idle"; a.act = null; a.penMoving = false; a.goal = null; a.t = 0; }
        continue;
      }
      a.t += dt;
      if (a.penWait == null) a.penWait = 1 + Math.random() * 3;
      if (a.penMoving) {
        const dx = a.penTX - a.x;
        const dy = a.penTY - a.y;
        const dist = Math.hypot(dx, dy);
        const step = a.speed * 0.5 * dt;
        if (dist <= step || dist < 0.6) {
          a.x = a.penTX;
          a.y = a.penTY;
          a.penMoving = false;
          a.mode = "idle";
          a.act = null;
          a.t = 0;
          a.penWait = 2 + Math.random() * 4.5;
        } else {
          a.x += (dx / dist) * step;
          a.y += (dy / dist) * step;
          a.mode = "walk";
          if (Math.abs(dx) > 0.4) a.dir = dx > 0 ? 1 : -1;
        }
      } else {
        a.mode = "idle";
        a.act = null;
        a.penWait -= dt;
        if (a.penWait <= 0) {
          const s = penSpot(a);
          a.penTX = s.lo + Math.random() * Math.max(1, s.hi - s.lo);
          a.penTY = s.y0 + Math.random() * (s.y1 - s.y0);
          a.penMoving = true;
          a.dir = a.penTX >= a.x ? 1 : -1;
          a.t = 0;
        }
      }
    }
  }

  function penHitTest(pt) {
    if (sceneMode !== "farm" || !penInfo) return false;
    return pt.x >= penInfo.x - 2 && pt.x <= penInfo.x + penInfo.w + 2 && pt.y >= penInfo.y + 2 && pt.y <= penInfo.baseY + 2;
  }

  function closePenSilent() {
    if (!penOpen) return;
    penOpen = false;
    penCards = [];
    if (penModal) penModal.hidden = true;
  }

  function penWhereText(id) {
    if (inPen(id)) return "Im Gehege";
    const other = stationOfAnimal(id);
    if (other) return "Bei der Arbeit: " + other.station.name;
    return "Auf dem Hof";
  }

  function renderPenModal() {
    if (!penInfo && manifest && manifest.scene) penInfo = manifest.scene.pen || null;
    penCards = [];
    const max = rosterMax;
    const onFarm = rosterCount();
    const full = onFarm >= max;
    if (penHint) {
      penHint.textContent = "Auf dem Hof leben höchstens " + max + " Tiere – auch die, die draußen arbeiten. Der Rest wohnt hier im geschlossenen Gehege. Im Gehege laufen höchstens " + penShowLimit() + " Tiere herum: automatisch die mit dem höchsten Level. Mit „Anzeigen“ wählst du selbst aus, wen du siehst.";
    }
    if (penCount) penCount.textContent = onFarm + " von " + max + " auf dem Hof · " + penIds.length + " im Gehege";
    if (!penList) return;
    penList.textContent = "";
    const shortStat = { attack: "Angriff", defense: "Verteid.", health: "Leben", speed: "Geschw.", stamina: "Ausdauer" };
    // Runde 16: Steuerzeile für die sichtbaren Gehegetiere
    if (penIds.length > 0) {
      const ctrl = el("div", "pen-show");
      const shownIds = penIds.filter((id) => penShown(id));
      const shownNames = shownIds.map((id) => nameOf(id) + " (Lv " + penLevel(id) + ")").join(", ");
      ctrl.append(el("span", "pen-show__label", "Im Gehege sichtbar: " + (shownNames || "–") + " · höchstens " + penShowLimit()));
      if (penIds.length > penShowLimit()) {
        const autoBtn = el("button", "pen-show__auto", penShowIds.length ? "Automatisch (Top " + penShowLimit() + ")" : "Automatisch aktiv");
        autoBtn.type = "button";
        autoBtn.dataset.penAuto = "1";
        if (!penShowIds.length) autoBtn.disabled = true;
        autoBtn.addEventListener("click", () => resetPenShow());
        ctrl.append(autoBtn);
      }
      penList.append(ctrl);
    }
    const sorted = visibleAnimals().slice().sort((a, b) => (inPen(a.id) ? 1 : 0) - (inPen(b.id) ? 1 : 0));
    for (const meta of sorted) {
      const id = meta.id;
      const a = animalById(id);
      if (!a) continue;
      const inP = inPen(id);
      const row = el("div", "work-row pen-row" + (inP ? " pen-row--pen" : ""));
      row.dataset.animal = id;
      const thumb = el("div", "work-row__thumb");
      const cv = document.createElement("canvas");
      cv.width = meta.frameW * 2;
      cv.height = meta.frameH * 2;
      thumb.append(cv);
      penCards.push(makeWorkCard(cv, meta, images[id], meta.idle));
      const who = el("div", "work-row__who");
      const nameEl = el("span", "work-row__name");
      const penFace = document.createElement("img");
      penFace.className = "portrait-mini";
      penFace.src = portraitUrl(id);
      penFace.alt = "";
      penFace.width = 30;
      penFace.height = 30;
      nameEl.append(penFace, document.createTextNode(nameOf(id)));
      if (meta.rarity === "legendary") nameEl.append(" ", el("span", "badge badge--legendary badge--mini", meta.rarityLabel || "Legendär"));
      who.append(nameEl, el("span", "work-row__meta", penWhereText(id) + " · " + (meta.breed || meta.role)));
      if (inP && penIds.length > penShowLimit()) {
        const showBtn = el("button", "pen-show__btn", penShown(id) ? "Wird angezeigt" : "Anzeigen");
        showBtn.type = "button";
        showBtn.dataset.show = id;
        showBtn.classList.toggle("is-on", penShown(id));
        showBtn.title = "Dieses Tier im Gehege zeigen oder ausblenden";
        showBtn.addEventListener("click", () => togglePenShow(id));
        who.append(showBtn);
      }
      const ul = el("ul", "work-stats");
      ul.setAttribute("aria-label", "Werte von " + nameOf(id));
      const stt = statsOf(id);
      for (const def of STAT_DEFS) {
        const li = document.createElement("li");
        li.title = def.label + ": " + stt[def.key] + " von " + def.max;
        li.append(el("span", null, shortStat[def.key] || def.label), el("b", null, String(stt[def.key])));
        ul.append(li);
      }
      const btn = el("button", "work-row__btn pen-row__btn");
      btn.type = "button";
      btn.dataset.animal = id;
      if (inP) {
        if (full) {
          btn.textContent = "Hof ist voll (" + max + "/" + max + ")";
          btn.disabled = true;
          btn.title = "Erst ein Tier ins Gehege schicken, dann ist wieder Platz.";
        } else {
          btn.textContent = "Auf den Hof holen";
          btn.addEventListener("click", () => toFarm(id));
        }
      } else {
        btn.textContent = "Ins Gehege";
        btn.addEventListener("click", () => toPen(id));
      }
      row.append(thumb, who, ul, btn);
      penList.append(row);
    }
  }

  function openPen() {
    if (!ready || !penModal) return false;
    if (houseOpen) closeHouseMenu(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) {
      petOpen = false;
      petModal.hidden = true;
      currentPetId = null;
    }
    if (debugOpen) {
      debugOpen = false;
      debugModal.hidden = true;
    }
    if (workOpen) closeWorkSilent();
    if (cityOpen) closeCityPlace(true);
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    penHovered = false;
    canvas.style.cursor = "default";
    penOpen = true;
    penModal.hidden = false;
    syncBodyLock();
    renderPenModal();
    if (penCloseBtn) penCloseBtn.focus({ preventScroll: true });
    return true;
  }

  function closePen() {
    if (!penOpen) return;
    closePenSilent();
    syncBodyLock();
    redrawNow();
  }

  // move one animal from the farm into the pen (ends its work at an outside station)
  function toPen(id) {
    const a = animalById(id);
    if (!a || !ready || inPen(id)) return false;
    const st = stationOfAnimal(id);
    if (st) {
      const list = assignments[st.station.id];
      const i = list ? list.indexOf(id) : -1;
      if (i >= 0) list.splice(i, 1);
      resetStationTimers(st.station.id);
      updateSiteTags();
    }
    dragGesture = null;
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    penHovered = false;
    canvas.style.cursor = "default";
    releaseGrass(a);
    a.fall = null;
    penIds.push(id);
    placeInPen(a, true);
    if (penOpen) renderPenModal();
    if (workOpen) renderWorkModal();
    redrawNow();
    return true;
  }

  // bring one animal back to the farm roster – only while fewer than 10 live there
  function toFarm(id) {
    const a = animalById(id);
    if (!a || !ready || !inPen(id)) return false;
    if (rosterCount() >= rosterMax) return false;
    penIds = penIds.filter((x) => x !== id);
    penShowIds = penShowIds.filter((x) => x !== id);
    const inn = penInner();
    const cx = Math.round((inn.x0 + inn.x1) / 2);
    const spots = [[cx, 204], [cx - 34, 208], [cx + 28, 206], [cx - 60, 214], [cx + 26, 222], [cx - 18, 226]];
    let put = null;
    for (const [x, y] of spots) {
      if (isBlocked(x, y, 12)) continue;
      if (animals.some((o) => o !== a && !inPen(o.id) && Math.hypot(o.x - x, o.y - y) < a.r + o.r + 10)) continue;
      put = { x, y };
      break;
    }
    if (!put) put = { x: cx, y: 208 };
    a.x = put.x;
    a.y = put.y;
    a.penMoving = false;
    a.penWait = 0;
    a.dir = Math.random() < 0.5 ? 1 : -1;
    startIdle(a, true);
    clampRoam(a);
    a.jobFlash = 1.6;
    if (penOpen) renderPenModal();
    if (workOpen) renderWorkModal();
    redrawNow();
    return true;
  }

  /* ---------- Rohstoffgebiet: Tiere zuweisen (Runde 44 vereinfacht) ---------- */
  function roleLabel(st, slot) {
    if (st.kind === "wood") {
      const two = (assignments.wood || []).length > 1;
      if (slot === 0) return two ? "Legt das Holz auf" : "Legt auf & spaltet";
      return "Spaltet das Holz";
    }
    return "Spitzhacke";
  }

  function makeWorkCard(canvas, meta, img, clip) {
    sizeCardCanvas(canvas, meta);
    const card = { canvas, meta, img, clip };
    drawCard(card);
    return card;
  }

  function renderWorkModal() {
    const st = stationById(workStationId);
    if (!st) return;
    if (workTitle) workTitle.textContent = st.name || WORK_NAME_FALLBACK[st.id] || st.id;
    const keyStat = stationKeyStat(st);
    const statLabel = workStatLong(keyStat);
    workCards = [];
    const list = assignments[st.id] || [];
    const cyc = syncWorkCycle(st);
    const used = cyc.used;
    const left = Math.max(0, WORK_CAPACITY - used);
    const exhausted = used >= WORK_CAPACITY;
    workSlots.textContent = "";
    for (let i = 0; i < 2; i++) {
      const slotEl = el("div", "work-slot " + (list[i] ? "work-slot--filled" : "work-slot--empty"));
      const art = el("div", "work-slot__canvas");
      const info = el("div", "work-slot__info");
      if (list[i]) {
        const a = animalById(list[i]);
        const meta = metaOf(list[i]);
        if (a && meta) {
          const cv = document.createElement("canvas");
          art.append(cv);
          const two = list.length > 1;
          let clip = meta.mine || meta.idle;
          if (st.kind === "wood") {
            if (i === 0) clip = two ? meta.place || meta.idle : meta.chop || meta.place || meta.idle;
            else clip = meta.chop || meta.idle;
          }
          workCards.push(makeWorkCard(cv, meta, images[a.id], clip));
        }
        const rec = isRecommended(st, list[i]);
        const rate = workRateFor(st, list[i]);
        const nameEl = el("span", "work-slot__name");
        nameEl.append(document.createTextNode(nameOf(list[i])));
        if (rec) {
          const recVal = statsOf(list[i])[keyStat];
          const starIco = uiIcon("star", "Passt gut: " + statLabel + " " + recVal);
          starIco.classList.add("work-slot__star");
          nameEl.append(" ", starIco);
        }
        const rateEl = el("span", "work-slot__rate" + (exhausted ? " is-empty" : ""));
        if (exhausted) rateEl.textContent = "Vorrat leer";
        else {
          rateEl.title = "Ausbeute: +" + fmtRate(rate) + " " + st.resName + " pro Minute";
          rateEl.append(resIcon("icon-" + st.res + ".png"), el("span", null, "+" + fmtRate(rate) + "/Min."));
        }
        info.append(
          el("span", "work-slot__role", "Platz " + (i + 1) + " · " + roleLabel(st, i)),
          nameEl,
          el("span", "work-slot__sub", (meta && (meta.breed || meta.role)) || ""),
          rateEl
        );
        const btn = el("button", "work-slot__btn", "Entfernen");
        btn.type = "button";
        btn.addEventListener("click", () => unassignAnimal(st.id, list[i]));
        slotEl.append(art, info, btn);
      } else {
        art.textContent = "+";
        info.append(
          el("span", "work-slot__role", "Platz " + (i + 1) + " · " + roleLabel(st, i)),
          el("span", "work-slot__hint", "Frei")
        );
        slotEl.append(art, info);
      }
      workSlots.append(slotEl);
    }
    if (workTotal) {
      if (exhausted) {
        const nextMs = cyc.regenAt > 0 ? Math.max(0, WORK_REGEN_STEP_MS - ((Date.now() - cyc.regenAt) % WORK_REGEN_STEP_MS)) : WORK_REGEN_STEP_MS;
        workTotal.textContent = "Erschöpft – Vorrat regeneriert in " + fmtAffectionWait(nextMs) + " (" + left + "/" + WORK_CAPACITY + ").";
      } else if (!list.length) {
        workTotal.textContent = "Noch kein Tier eingeteilt. Vorrat " + left + "/" + WORK_CAPACITY + ".";
      } else {
        const rateTxt = "+" + fmtRate(rawRatePerMinute(st));
        workTotal.textContent = "";
        workTotal.title = "Ausbeute: " + rateTxt + " " + st.resName + " pro Minute · Vorrat " + left + "/" + WORK_CAPACITY;
        workTotal.append(el("span", "work-total__lead", "Ausbeute"), resIcon("icon-" + st.res + ".png"), el("b", null, rateTxt + "/Min."), el("span", "work-total__stock", "· Vorrat " + left + "/" + WORK_CAPACITY));
      }
    }
    workList.textContent = "";
    const max = (manifest.work && manifest.work.maxPerStation) || 2;
    if (workCount) workCount.textContent = list.length + " von " + max + " Tieren zugewiesen";
    const full = list.length >= max;
    for (const meta of visibleAnimals()) {
      const id = meta.id;
      const a = animalById(id);
      if (!a) continue;
      const here = list.includes(id);
      const other = stationOfAnimal(id);
      const inP = inPen(id);
      const stt = statsOf(id);
      const rec = isRecommended(st, id);
      const row = el("div", "work-row" + (here ? " work-row--here" : "") + (rec ? " is-recommended" : ""));
      const thumb = el("div", "work-row__thumb");
      const cv = document.createElement("canvas");
      thumb.append(cv);
      const workClip = here ? (st.kind === "wood" ? meta.chop || meta.place || meta.idle : meta.mine || meta.idle) : meta.idle;
      workCards.push(makeWorkCard(cv, meta, images[id], workClip));
      const who = el("div", "work-row__who");
      const title = el("span", "work-row__title");
      const workName = el("span", "work-row__name");
      const workFace = document.createElement("img");
      workFace.className = "portrait-mini";
      workFace.src = portraitUrl(id);
      workFace.alt = "";
      workFace.width = 30;
      workFace.height = 30;
      workName.append(workFace, document.createTextNode(nameOf(id)));
      title.append(workName);
      if (rec) {
        const star = el("span", "work-row__star");
        star.title = "Passt gut: " + statLabel + " " + stt[keyStat];
        star.append(uiIcon("star", star.title));
        title.append(star);
      }
      who.append(title, el("span", "work-row__meta", meta.breed || meta.role));
      const ul = el("ul", "work-stats");
      ul.setAttribute("aria-label", "Werte von " + nameOf(id));
      for (const def of STAT_DEFS) {
        const li = document.createElement("li");
        if (def.key === keyStat) li.className = "is-key";
        li.title = def.label + ": " + stt[def.key] + " von " + def.max + (def.key === keyStat ? " · zählt hier" : "");
        li.append(uiIcon(def.icon, def.label), el("b", null, String(stt[def.key])));
        ul.append(li);
      }
      const btn = el("button", "work-row__btn");
      btn.type = "button";
      if (here) {
        btn.textContent = "Arbeitet hier";
        btn.disabled = true;
      } else if (other) {
        btn.textContent = "Im " + (other.station.name || WORK_NAME_FALLBACK[other.station.id] || "Rohstoffgebiet");
        btn.disabled = true;
      } else if (inP) {
        // Runde 12: Gehegetiere arbeiten nicht draußen – erst auf den Hof holen
        btn.textContent = "Im Gehege";
        btn.disabled = true;
      } else if (full) {
        btn.textContent = "Station voll";
        btn.disabled = true;
      } else {
        btn.textContent = "Zuweisen";
        btn.addEventListener("click", () => assignAnimal(st.id, id));
      }
      row.append(thumb, who, ul, btn);
      workList.append(row);
    }
  }

  function closeWorkSilent() {
    if (!workOpen) return;
    workOpen = false;
    workStationId = null;
    workCards = [];
    if (workModal) workModal.hidden = true;
  }

  function openWork(stId) {
    if (!ready || !stationById(stId) || !workModal) return;
    if (houseOpen) closeHouseMenu(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) {
      petOpen = false;
      petModal.hidden = true;
      currentPetId = null;
    }
    if (debugOpen) {
      debugOpen = false;
      debugModal.hidden = true;
    }
    if (penOpen) closePenSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    penHovered = false;
    canvas.style.cursor = "default";
    workStationId = stId;
    workOpen = true;
    workModal.hidden = false;
    syncBodyLock();
    renderWorkModal();
    if (workCloseBtn) workCloseBtn.focus({ preventScroll: true });
  }

  function closeWork() {
    if (!workOpen) return;
    const stId = workStationId;
    closeWorkSilent();
    syncBodyLock();
    const btn = stId ? document.getElementById("site-" + stId) : null;
    if (btn && sceneMode === "outside") btn.focus({ preventScroll: true });
  }

  /* ---------- Runde 21: Tiere entfernen (nur Debug-Menü, für dich zum Testen) ---------- */
  function loadRemovedIds() {
    removedIds.clear();
    try {
      const raw = localStorage.getItem(REMOVE_STORE_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) for (const id of arr) if (typeof id === "string" && manifest.animals.some((m) => m.id === id)) removedIds.add(id);
    } catch (err) { /* egal */ }
  }
  function saveRemovedIds() {
    try {
      if (!removedIds.size) localStorage.removeItem(REMOVE_STORE_KEY);
      else localStorage.setItem(REMOVE_STORE_KEY, JSON.stringify([...removedIds]));
    } catch (err) { /* egal */ }
  }
  function makeAnimalObject(m) {
    const st = m.start;
    return {
      id: m.id, meta: m, x: st.x, y: st.y, dir: st.dir, speed: st.speed, r: m.radius || 12,
      mode: "idle", act: null, jobFlash: 0, actFor: 0, goal: null, puddle: -1, splashT: 0, t: 0, idleFor: 2,
      fall: null,
      tx: st.x, ty: st.y, maxWalk: 0, grassUid: -1, biteT: 0, overShed: false,
    };
  }
  function spawnAnimal(m) {
    const existing = animalById(m.id);
    if (existing) return existing;
    const a = makeAnimalObject(m);
    animals.push(a);
    if (inPen(m.id)) placeInPen(a, true);
    else if (m.start.mode === "walk") startWalk(a);
    else startIdle(a, true);
    return a;
  }
  function removeAnimal(id) {
    if (!ready) return false;
    const a = animalById(id);
    if (!a) return false;
    for (const st of workStations) {
      const list = assignments[st.id];
      const i = list ? list.indexOf(id) : -1;
      if (i >= 0) { list.splice(i, 1); resetStationTimers(st.id); }
    }
    if (dragGesture && dragGesture.a === a) dragGesture = null;
    if (hoveredId === id) hoveredId = null;
    if (currentPetId === id && petOpen) { petOpen = false; petModal.hidden = true; currentPetId = null; }
    releaseGrass(a);
    const ai = animals.indexOf(a);
    if (ai >= 0)     animals.splice(ai, 1);
    if (inPen(id)) removedPenIds.add(id); else removedPenIds.delete(id);
    penIds = penIds.filter((x) => x !== id);
    penShowIds = penShowIds.filter((x) => x !== id);
    removedIds.add(id);
    delete prodAcc[id];
    saveRemovedIds();
    updateSiteTags();
    syncBodyLock();
    if (penOpen) renderPenModal();
    if (workOpen) renderWorkModal();
    refreshDebugRemove();
    redrawNow();
    return true;
  }
  function restoreAnimal(id) {
    if (!ready || !removedIds.has(id) || !ownedAnimals.has(id)) return false;
    const m = metaOf(id);
    if (!m) return false;
    removedIds.delete(id);
    saveRemovedIds();
    const backToPen = removedPenIds.has(id);
    removedPenIds.delete(id);
    if (backToPen && !inPen(id) && animals.length - penIds.length <= rosterMax) penIds.push(id);
    const a = spawnAnimal(m);
    if (inPen(id)) {
      placeInPen(a, true);
      const s = penSpot(a);
      const mid = (s.lo + s.hi) / 2;
      a.x = mid + (Math.random() - 0.5) * (s.hi - s.lo) * 0.6;
      a.penTX = a.x;
    }
    updateSiteTags();
    if (penOpen) renderPenModal();
    if (workOpen) renderWorkModal();
    refreshDebugRemove();
    redrawNow();
    return true;
  }
  function restoreAllAnimals() {
    let n = 0;
    for (const m of manifest.animals) if (removedIds.has(m.id) && restoreAnimal(m.id)) n++;
    return n;
  }
  function animalWhereNow(id) {
    if (!ownedAnimals.has(id)) return "nicht gekauft";
    const a = animalById(id);
    if (!a) return "entfernt";
    if (inPen(id)) return "im Stallgehege";
    const st = stationOfAnimal(id);
    if (st) return "bei der Arbeit: " + st.station.name;
    return "auf dem Hof";
  }
  function buildDebugRemove() {
    if (!debugRemoveEl) return;
    if (!debugRemoveEl.dataset.built) {
      debugRemoveEl.dataset.built = "1";
      debugRemoveEl.addEventListener("click", (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest("button[data-remove-animal], button[data-restore-animal]") : null;
        if (!btn) return;
        if (btn.dataset.restoreAnimal) {
          if (restoreAnimal(btn.dataset.restoreAnimal) && debugStatus) debugStatus.textContent = btn.dataset.name + " ist zurück auf der Farm.";
        } else if (btn.dataset.removeAnimal) {
          if (removeAnimal(btn.dataset.removeAnimal) && debugStatus) debugStatus.textContent = btn.dataset.name + " wurde entfernt.";
        }
      });
    }
    refreshDebugRemove();
  }
  function refreshDebugRemove() {
    if (!debugRemoveEl || !manifest) return;
    debugRemoveEl.textContent = "";
    for (const m of manifest.animals) {
      const bought = ownedAnimals.has(m.id);
      const gone = bought && removedIds.has(m.id);
      const row = el("div", "debug-remove__row" + (gone ? " is-removed" : bought ? "" : " is-unbought"));
      row.dataset.animal = m.id;
      row.append(el("span", "debug-remove__name", m.name), el("span", "debug-remove__where", animalWhereNow(m.id)));
      const b = el("button", "debug-btn debug-remove__btn" + (gone || !bought ? " debug-btn--ghost" : " debug-remove__btn--remove"));
      b.type = "button";
      b.dataset.name = m.name;
      if (!bought) { b.textContent = "Im Tierladen kaufen"; b.disabled = true; }
      else if (gone) { b.textContent = "Zurückholen"; b.dataset.restoreAnimal = m.id; }
      else { b.textContent = "Entfernen"; b.dataset.removeAnimal = m.id; }
      row.append(b);
      debugRemoveEl.append(row);
    }
    if (debugRestoreBtn) debugRestoreBtn.disabled = removedIds.size === 0;
  }

  /* ---------- Debug-Menü (provisorisch) ---------- */
  function loadStatOverrides() {
    try {
      const raw = localStorage.getItem(STAT_STORE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object") return;
      for (const [id, vals] of Object.entries(data)) {
        if (!vals || typeof vals !== "object" || !metaOf(id)) continue;
        for (const def of STAT_DEFS) {
          const v = Number(vals[def.key]);
          if (Number.isFinite(v)) {
            (statOverrides[id] || (statOverrides[id] = {}))[def.key] = Math.max(def.min, Math.min(def.max, Math.round(v)));
          }
        }
      }
    } catch (err) {
      /* localStorage nicht verfügbar – dann gelten nur die Startwerte */
    }
  }

  function saveStatOverrides() {
    try {
      if (Object.keys(statOverrides).length === 0) localStorage.removeItem(STAT_STORE_KEY);
      else localStorage.setItem(STAT_STORE_KEY, JSON.stringify(statOverrides));
    } catch (err) {
      /* egal */
    }
  }

  function setStat(id, key, value, opts) {
    const def = STAT_BY_KEY[key];
    if (!def || !metaOf(id)) return null;
    const base = metaOf(id).stats || {};
    const raw = Number(value);
    if (!Number.isFinite(raw)) return null;
    const v = Math.max(def.min, Math.min(def.max, Math.round(raw)));
    if (v === base[key]) {
      if (statOverrides[id]) {
        delete statOverrides[id][key];
        if (Object.keys(statOverrides[id]).length === 0) delete statOverrides[id];
      }
    } else {
      (statOverrides[id] || (statOverrides[id] = {}))[key] = v;
    }
    if (!opts || !opts.silent) {
      saveStatOverrides();
      if (petOpen && currentPetId === id) renderStats();
      refreshDebugTable();
    }
    return v;
  }

  function resetStats() {
    for (const k of Object.keys(statOverrides)) delete statOverrides[k];
    saveStatOverrides();
    refreshDebugTable();
    if (petOpen) renderStats();
    if (debugStatus) debugStatus.textContent = "Startwerte wiederhergestellt.";
  }

  function statsJson() {
    const out = {};
    for (const m of manifest.animals) out[m.id] = statsOf(m.id);
    return JSON.stringify(out, null, 2);
  }

  function refreshDebugTable() {
    if (!debugCells.length) return;
    for (const cell of debugCells) {
      const val = statsOf(cell.id)[cell.key];
      if (document.activeElement !== cell.input) cell.input.value = String(val);
      const base = (metaOf(cell.id).stats || {})[cell.key];
      cell.input.classList.toggle("debug-input--changed", val !== base);
    }
    if (debugJson) debugJson.value = statsJson();
  }

  function buildDebugTable() {
    if (!debugTable || debugCells.length) return;
    const head = document.createElement("div");
    head.className = "debug-cell debug-head";
    head.textContent = "Tier";
    debugTable.append(head);
    for (const def of STAT_DEFS) {
      const h = document.createElement("div");
      h.className = "debug-cell debug-head";
      h.textContent = def.label + " (" + def.min + "–" + def.max + ")";
      debugTable.append(h);
    }
    for (const meta of manifest.animals) {
      const name = document.createElement("div");
      name.className = "debug-cell debug-name";
      name.textContent = meta.name;
      debugTable.append(name);
      for (const def of STAT_DEFS) {
        const wrap = document.createElement("div");
        wrap.className = "debug-cell";
        const input = document.createElement("input");
        input.className = "debug-input";
        input.type = "number";
        input.min = String(def.min);
        input.max = String(def.max);
        input.step = "1";
        input.inputMode = "numeric";
        input.value = String(statsOf(meta.id)[def.key]);
        input.setAttribute("aria-label", meta.name + " " + def.label);
        input.addEventListener("input", () => {
          const raw = input.value.trim();
          if (!/^\d+$/.test(raw)) return;
          const v = Number(raw);
          if (v < def.min || v > def.max) return;
          setStat(meta.id, def.key, v);
          debugStatus.textContent = "";
        });
        input.addEventListener("change", () => {
          const v = setStat(meta.id, def.key, input.value);
          input.value = String(v == null ? statsOf(meta.id)[def.key] : v);
          refreshDebugTable();
          debugStatus.textContent = "Gespeichert (nur in diesem Browser).";
        });
        wrap.append(input);
        debugTable.append(wrap);
        debugCells.push({ id: meta.id, key: def.key, input });
      }
    }
    refreshDebugTable();
  }

  /* ---------- Runde 55: Playtest – alle Tiere freischalten, ansehen und prüfen ---------- */
  function playtestRefresh() {
    savePlaytestAnimals();
    spawnOwnedAnimals();
    pruneUnavailableAnimals();
    if (debugOpen) renderPlaytestPanel();
    updateHud();
    redrawNow();
  }
  function playtestUnlockAll() {
    if (!manifest) return false;
    for (const m of manifest.animals) playtestOwned.add(m.id);
    playtestRefresh();
    if (debugStatus) debugStatus.textContent = "Playtest: Alle " + manifest.animals.length + " Tiere sind freigeschaltet (nur Testversion).";
    return true;
  }
  function playtestReset() {
    playtestOwned = new Set();
    playtestRefresh();
    if (debugStatus) debugStatus.textContent = "Playtest zurückgesetzt – es gelten wieder nur deine echten Tiere und Funde.";
    return true;
  }
  function playtestResetFinds() {
    if (!manifest) return false;
    const removed = [];
    for (const id of Object.keys(P.ANIMAL_DISCOVERY)) {
      if (ownedAnimals.has(id)) { ownedAnimals.delete(id); removed.push(metaOf(id) ? metaOf(id).name : id); }
    }
    animalDiscoveries = {};
    fishCatches = 0;
    speakerTalks = 0;
    removedIds.clear();
    penIds = penIds.filter((id) => hasAnimal(id));
    penShowIds = penShowIds.filter((id) => hasAnimal(id));
    saveProgress();
    playtestRefresh();
    if (debugStatus) debugStatus.textContent = "Echte Funde zurückgesetzt: " + (removed.length ? removed.join(", ") + " entfernt." : "keine offenen Funde.") + " Rekorde, Gold und Dungeon-Siege bleiben.";
    return true;
  }
  function playtestToggle(id, on) {
    if (!metaOf(id)) return false;
    const want = on == null ? !playtestOwned.has(id) : !!on;
    if (want) playtestOwned.add(id);
    else playtestOwned.delete(id);
    playtestRefresh();
    return want;
  }
  function playtestInspect(id) {
    if (!metaOf(id)) return false;
    if (!hasAnimal(id)) {
      playtestOwned.add(id);
      savePlaytestAnimals();
      spawnOwnedAnimals();
    }
    openPet(id);
    return true;
  }
  function renderPlaytestPanel() {
    const box = document.getElementById("playtest-animals");
    if (!box || !manifest) return;
    box.textContent = "";
    for (const meta of manifest.animals) {
      const id = meta.id;
      const real = ownedAnimals.has(id);
      const dev = playtestOwned.has(id);
      const state = real ? "Auf dem Hof" : dev ? "Playtest" : meta.discovery ? "Unentdeckt" : "Nicht gekauft";
      const card = el("div", "playtest-card" + (real || dev ? " is-on" : " is-off"));
      card.dataset.animal = id;
      const face = document.createElement("img");
      face.className = "playtest-card__face";
      face.src = portraitUrl(id);
      face.alt = meta.name + " – Kopfporträt";
      face.width = 48;
      face.height = 48;
      const main = el("div", "playtest-card__main");
      const top = el("div", "playtest-card__top");
      top.append(el("b", null, meta.name), el("span", "badge badge--" + meta.rarity + " badge--mini", meta.rarityLabel), el("span", "playtest-state" + (real ? " is-real" : dev ? " is-dev" : ""), state));
      const st = statsOf(id);
      const statRow = el("div", "playtest-card__stats");
      for (const def of STAT_DEFS) {
        const s = el("span", "playtest-stat");
        s.title = def.label + ": " + st[def.key];
        s.append(uiIcon(def.icon, def.label), el("b", null, String(st[def.key])));
        statRow.append(s);
      }
      const spec = P.animalSpecialty(id, 1);
      const passTxt = meta.passive ? "Passiv „" + meta.passive.name + "“: " + meta.passive.text : "Kein Hof-Passiv (im Laden kaufbar)";
      const findTxt = meta.discovery ? "Fundort: " + meta.discovery.area + " – " + meta.discovery.how : "Fundort: Tierladen in Moosstadt (Gold)";
      main.append(top, statRow, el("span", "playtest-line", passTxt), el("span", "playtest-line", "Spezialität " + spec.name + ": " + (spec.stages[0] ? spec.stages[0].text.replace(spec.name + ": ", "") : "")), el("span", "playtest-line playtest-line--find", findTxt));
      const btns = el("div", "playtest-card__btns");
      const look = el("button", "debug-btn", "Ansehen");
      look.type = "button";
      look.dataset.playtestInspect = id;
      look.title = "Tier-Fenster mit Animation, Werten und Passiv öffnen";
      look.addEventListener("click", () => playtestInspect(id));
      const tog = el("button", "debug-btn debug-btn--ghost", dev ? "Playtest aus" : "Playtest an");
      tog.type = "button";
      tog.dataset.playtestToggle = id;
      tog.title = "Nur für die Testversion freischalten oder wieder sperren";
      tog.addEventListener("click", () => playtestToggle(id));
      btns.append(look, tog);
      card.append(face, main, btns);
      box.append(card);
    }
  }

  function openDebug() {
    if (!ready || !TENTATIVE.debug) return;
    if (layoutEdit.open) closeLayoutEdit();
    if (settingsOpen) closeSettings(false);
    if (workOpen) closeWorkSilent();
    if (cityOpen) closeCityPlace(true);
    if (penOpen) closePenSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (modalOpen) {
      closeBookSilent();
    }
    if (petOpen) {
      petOpen = false;
      petModal.hidden = true;
      currentPetId = null;
    }
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    canvas.style.cursor = "default";
    buildDebugTable();
    refreshDebugTable();
    buildDebugRemove();
    renderPlaytestPanel(); // Runde 55: Playtest-Übersicht aller Tiere
    debugOpen = true;
    debugModal.hidden = false;
    debugStatus.textContent = "";
    debugJson.hidden = true;
    syncBodyLock();
    debugCloseBtn.focus({ preventScroll: true });
  }

  function closeDebug() {
    if (!debugOpen) return;
    debugOpen = false;
    debugModal.hidden = true;
    syncBodyLock();
    if (debugOpenBtn) debugOpenBtn.focus({ preventScroll: true });
  }

  function closeBookSilent() {
    bookFlipId++;
    bookFlipBusy = false;
    bookLeaf.className = "book__leaf";
    bookLeaf.style.display = "none";
    modal.hidden = true;
    modalOpen = false;
    closeSuggest();
    bookCanvases = [];
  }

  function openPet(id) {
    if (!ready || !TENTATIVE.pet || !metaOf(id)) return;
    if (!hasAnimal(id)) return; // Runde 55: unentdeckte Tiere öffnen sich nicht versehentlich
    if (houseOpen) closeHouseMenu(true);
    if (incubatorModalOpen) closeIncubator(true);
    if (workOpen) closeWorkSilent();
    if (penOpen) closePenSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (modalOpen) closeBookSilent();
    if (debugOpen) {
      debugOpen = false;
      debugModal.hidden = true;
    }
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    penHovered = false;
    canvas.style.cursor = "default";
    currentPetId = id;
    petOpen = true;
    petModal.hidden = false;
    placeDrag = null;
    petCanvas.classList.remove("is-dragging", "is-drop");
    petCanvas.style.cursor = "default";
    clearGearNotice();
    syncBodyLock();
    renderPet();
    drawPetCanvas();
    petCloseBtn.focus({ preventScroll: true });
  }

  function closePet() {
    if (!petOpen) return;
    petOpen = false;
    placeDrag = null;
    clearGearNotice();
    if (petCanvas) {
      petCanvas.classList.remove("is-dragging", "is-drop");
      petCanvas.style.cursor = "default";
    }
    petModal.hidden = true;
    // show the job symbol once for a moment so the player sees what the job means
    const a = animalById(currentPetId);
    if (a) a.jobFlash = 2.6;
    currentPetId = null;
    syncBodyLock();
    redrawNow();
    if (bookLink) bookLink.focus({ preventScroll: true });
  }

  // startPage: 0 = Einband mit Inhalt, 1..11 = Tier-Seite
  function openModal(startPage) {
    if (!ready) return;
    if (houseOpen) closeHouseMenu(true);
    if (incubatorModalOpen) closeIncubator(true);
    if (workOpen) closeWorkSilent();
    if (penOpen) closePenSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (petOpen) {
      petOpen = false;
      petModal.hidden = true;
      currentPetId = null;
    }
    if (debugOpen) {
      debugOpen = false;
      debugModal.hidden = true;
    }
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    penHovered = false;
    canvas.style.cursor = "default";
    bookFlipId++;
    bookFlipBusy = false;
    bookLeaf.className = "book__leaf";
    bookLeaf.style.display = "none";
    modal.hidden = false;
    modalOpen = true;
    bookPage = Math.max(0, Math.min(pageCount() - 1, Number(startPage) || 0));
    bookSearch.value = "";
    closeSuggest();
    renderBookPage();
    syncBodyLock();
    const scroller = modal.querySelector(".modal__dialog");
    if (scroller) scroller.scrollTop = 0;
    closeBtn.focus({ preventScroll: true });
  }

  function closeModal() {
    if (!modalOpen) return;
    closeBookSilent();
    syncBodyLock();
    if (bookLink) bookLink.focus({ preventScroll: true });
  }

  function scenePoint(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * SW,
      y: ((ev.clientY - rect.top) / rect.height) * SH,
    };
  }

  // Runde 37: Ausrüstung, die über den Tierrahmen hinausragt (z. B. Regenschirm),
  // gehört zum Tier und bleibt auf dem Hof anklickbar.
  function farmGearHit(a, pt) {
    const list = equippedGear(a.id);
    if (!list.length) return false;
    const lx = ((pt.x - a.x) * (a.dir < 0 ? -1 : 1)) / FS;
    const ly = (pt.y - a.y) / FS;
    for (let i = list.length - 1; i >= 0; i--) {
      const g = list[i];
      const def = g.def;
      if (!def) continue;
      if (lx >= g.x - 2 && lx <= g.x + def.w + 2 && ly >= g.y - 2 && ly <= g.y + def.h + 2) return true;
    }
    return false;
  }

  // pixel-accurate hit test against the currently shown frame,
  // so a transparent corner or a neighbour in front never steals a click
  function hitTest(pt) {
    const sorted = animals.filter((a) => !stationOfAnimal(a.id) && !inPen(a.id)).sort((a, b) => b.y - a.y);
    for (const a of sorted) {
      if (farmGearHit(a, pt)) return a;
      const m = a.meta;
      const lx = (pt.x - a.x) / FS, ly = (pt.y - a.y) / FS;
      const sx = a.dir < 0 ? m.axisX - lx : lx + m.axisX;
      const sy = ly + m.footY;
      if (sx < 0 || sy < 0 || sx >= m.frameW || sy >= m.frameH) continue;
      const frame = frameOf(a);
      const al = alphas[a.id];
      if (!al) continue;
      let hit = false;
      for (let dy = -2; dy <= 2 && !hit; dy++) {
        const py = Math.round(sy) + dy;
        if (py < 0 || py >= m.frameH) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const px = Math.round(sx) + dx;
          if (px < 0 || px >= m.frameW) continue;
          if (al.a[py * al.w + frame * m.frameW + px] > 40) {
            hit = true;
            break;
          }
        }
      }
      if (hit) return a;
    }
    return null;
  }

  /* ---------- Tiere ziehen & ablegen ---------- */
  function redrawNow() {
    if (ready && !failed) drawScene();
  }

  function dragAnimalTo(pt) {
    const g = dragGesture;
    if (!g || g.kind !== "animal" || !g.moved) return;
    // Runde 26: In der Luft folgt das Tier dem Finger frei über die Wiese – auch über das Gehege
    const r = manifest.roam;
    g.a.x = Math.min(r.xMax - 4, Math.max(r.xMin, pt.x + g.offX));
    g.a.y = Math.min(r.yMax, Math.max(r.yMin, pt.y + g.offY));
    // Runde 26: Ziel zum Einlagern ist das Stallgehege, nicht die Scheune
    g.overPen = penHitTest(pt);
    penHovered = !!g.overPen && !modalOpen && !petOpen && !debugOpen && !workOpen && !penOpen && !decoOpen && !storageOpen && !mailOpen && !feedOpen;
    shedHovered = false; houseHovered = false;
  }

  function beginAnimalDrag(g) {
    const a = g.a;
    // stop whatever the animal was doing; it is now held by the pointer
    a.splashT = 0;
    a.fall = null;
    startIdle(a);
    g.overPen = false;
    hoveredId = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    penHovered = false;
    canvas.style.cursor = "grabbing";
  }

  function houseHitTest(pt) {
    const hp = props.find((p) => p.id === "house");
    return !!(hp && pt.x >= hp.x + 4 && pt.x <= hp.x + hp.w - 4 && pt.y >= hp.y + 18 && pt.y <= hp.baseY);
  }

  // pointer feedback on the farm: animal glow, Deko, Kiste, Gebäude, Laternen, hare hover or the two open gates
  function updateHover(pt) {
    const blocked = modalOpen || petOpen || houseOpen || debugOpen || workOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen || cityOpen || feedOpen;
    if (sceneMode !== "farm" || blocked) {
      hoveredId = null; hoveredHare = null; shedHovered = false; houseHovered = false; gateHovered = false; cityGateHovered = false; wildGateHovered = false; penHovered = false; decoHover = null; crateHovered = false; lampHover = null; hoverStorage = false; incubatorHover = false; mailboxHovered = false; troughHover = false;
      canvas.style.cursor = "default";
      return;
    }
    crateHovered = false;
    wildGateHovered = false;
    lampHover = null;
    hoverStorage = false;
    incubatorHover = false;
    mailboxHovered = false;
    troughHover = false;
    houseHovered = false;
    const hit = hitTest(pt);
    if (hit) {
      hoveredId = hit.id;
      hoveredHare = null;
      shedHovered = false; houseHovered = false;
      gateHovered = false;
      cityGateHovered = false;
      penHovered = false;
      decoHover = null;
      canvas.style.cursor = "grab";
      return;
    }
    hoveredId = null;
    const hare = hareHitTest(pt);
    if (hare) {
      hoveredHare = hare.id;
      shedHovered = false; houseHovered = false;
      gateHovered = false;
      cityGateHovered = false;
      penHovered = false;
      decoHover = null;
      canvas.style.cursor = "pointer";
      return;
    }
    hoveredHare = null;
    if (crateHitTest(pt)) {
      crateHovered = true;
      shedHovered = false; houseHovered = false;
      gateHovered = false;
      cityGateHovered = false;
      penHovered = false;
      decoHover = null;
      canvas.style.cursor = "pointer";
      return;
    }
    const dHit = decoHitTest(pt);
    if (dHit) {
      decoHover = dHit;
      shedHovered = false; houseHovered = false;
      gateHovered = false;
      cityGateHovered = false;
      penHovered = false;
      canvas.style.cursor = "grab";
      return;
    }
    decoHover = null;
    // Runde 24: Briefkasten am Weg
    const mailHov = mailboxHitTest(pt);
    mailboxHovered = mailHov;
    const lHit = mailHov ? null : lampHitTest(pt);
    lampHover = lHit ? lHit.id : null;
    // Runde 21: Lager (Kisten), Brutkasten und Briefkasten
    hoverStorage = !mailHov && !lampHover && storageHitTest(pt);
    incubatorHover = !mailHov && !lampHover && !hoverStorage && incubatorHitTest(pt);
    troughHover = !mailHov && !lampHover && !hoverStorage && !incubatorHover && troughHitTest(pt);
    penHovered = !mailHov && !lampHover && !hoverStorage && !incubatorHover && !troughHover && penHitTest(pt);
    shedHovered = !mailHov && !lampHover && !hoverStorage && !incubatorHover && !troughHover && !penHovered && shedHitTest(pt);
    houseHovered = !mailHov && !lampHover && !hoverStorage && !incubatorHover && !troughHover && !penHovered && !shedHovered && houseHitTest(pt);
    cityGateHovered = !mailHov && !lampHover && !hoverStorage && !incubatorHover && !troughHover && !penHovered && !shedHovered && !houseHovered && cityGateHitTest(pt);
    gateHovered = !mailHov && !lampHover && !hoverStorage && !incubatorHover && !troughHover && !penHovered && !shedHovered && !houseHovered && !cityGateHovered && gateHitTest(pt);
    wildGateHovered = !mailHov && !lampHover && !hoverStorage && !incubatorHover && !troughHover && !penHovered && !shedHovered && !houseHovered && !cityGateHovered && !gateHovered && wildGateHitTest(pt);
    const puddleHover = puddleHitTest(pt) >= 0;
    canvas.style.cursor = mailHov || penHovered || shedHovered || gateHovered || cityGateHovered || wildGateHovered || incubatorHover || troughHover || houseHovered ? "pointer" : lampHover || hoverStorage || puddleHover ? "grab" : "default";
  }

  // Runde 35: Nach dem sanften Ablegen schwebt eine halbe Sekunde lang ein kleines Herzchen nach oben
  function spawnDropHeart(a) {
    hearts.push({
      x: a.x + 1,
      y: a.y - (a.meta.footY || 30) - 2,
      vx: 0,
      vy: 16,
      t: 0,
      seed: 1.7,
      life: 0.5,
      mini: true,
    });
  }

  // Runde 36: kleines Staubwölkchen, wenn das Tier aufkommt
  function spawnLandDust(a) {
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      splashes.push({
        x: a.x + side * (6 + Math.random() * 10),
        y: a.y - 1,
        vx: side * (6 + Math.random() * 12),
        vy: -(8 + Math.random() * 12),
        t: 0,
        life: 0.22 + Math.random() * 0.12,
        col: ["#e6dcc4", "#cbbd9c", "#a9c58f"][i % 3],
      });
    }
  }

  function dropAnimal(a, ev) {
    canvas.style.cursor = "default";
    if (ev && typeof ev.clientX === "number") {
      const pt = scenePoint(ev);
      // Runde 26: Tier über dem Stallgehege loslassen -> es wohnt jetzt im Stallgehege
      if (penHitTest(pt)) {
        shedHovered = false; houseHovered = false;
        penHovered = false;
        spawnDropHeart(a);
        toPen(a.id);
        return;
      }
    }
    clampRoam(a);
    startIdle(a);
    // Runde 36: Statt direkt auf den Boden zu springen, fällt das Tier erst sanft herunter
    a.fall = { t: 0, dur: FALL_DUR, landed: false };
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    penHovered = false;
    decoHover = null;
    crateHovered = false;
    // keep hover in sync when the pointer is still over the scene (mouse)
    if (ev && typeof ev.clientX === "number" && !modalOpen && !petOpen && !debugOpen && !workOpen && !penOpen && !decoOpen && !storageOpen && !mailOpen && !feedOpen && sceneMode === "farm") {
      updateHover(scenePoint(ev));
    }
    redrawNow();
  }

  function endGesture(ev, allowAction) {
    const g = dragGesture;
    if (!g) return;
    if (ev && ev.pointerId != null && ev.pointerId !== g.pointerId) return;
    dragGesture = null;
    try {
      if (canvas.hasPointerCapture && canvas.hasPointerCapture(g.pointerId)) canvas.releasePointerCapture(g.pointerId);
    } catch (err) { /* ignore */ }
    if (g.kind === "animal") {
      if (g.moved) {
        dropAnimal(g.a, allowAction ? ev : null);
      } else if (allowAction) {
        canvas.style.cursor = "default";
        openPet(g.a.id);
      }
    } else if (g.kind === "building") {
      endBuildingDrag(g, ev, allowAction && !g.editor);
      if (g.editor && g.moved && g.valid) markLayoutSaved();
    } else if (g.kind === "lamp") {
      endLampDrag(g);
      if (g.editor && g.moved && g.valid) markLayoutSaved();
    } else if (g.kind === "storage") {
      endStorageDrag(g, ev, allowAction && !g.editor);
      if (g.editor && g.moved && g.valid) markLayoutSaved();
    } else if (g.kind === "mailbox") {
      endMailboxDrag(g, ev, allowAction && !g.editor);
      if (g.editor && g.moved && g.valid) markLayoutSaved();
    } else if (g.kind === "puddle") {
      endPuddleDrag(g, ev, allowAction && !g.editor);
    } else if (g.kind === "deco") {
      endDecoDrag(g, ev, allowAction && !g.editor);
    } else if (g.kind === "incubator") {
      canvas.style.cursor = "default";
      if (g.moved && g.valid) { commitIncubatorMove(g.cur.x, g.cur.y); markLayoutSaved(); }
      redrawNow();
    } else if (g.kind === "sceneItem") {
      canvas.style.cursor = "default";
      if (g.moved) markLayoutSaved();
      redrawNow();
    } else if (g.kind === "cityShift") {
      canvas.style.cursor = "ew-resize";
      if (g.moved) markLayoutSaved();
      redrawNow();
    } else if (g.kind === "crate") {
      canvas.style.cursor = "default";
      if (allowAction && !g.moved) { crateHovered = false; openDeco(); }
    } else if (allowAction && !g.moved) {
      const pt = scenePoint(ev);
      const hit = hitTest(pt);
      const hare = !hit && sceneMode === "farm" ? hareHitTest(pt) : null;
      if (hit) openPet(hit.id);
      else if (sceneMode === "farm" && mailboxHitTest(pt)) {
        mailboxHovered = false;
        openMail();
      }
      else if (shedHitTest(pt)) openModal(0);
      else if (hare) {
        hoveredHare = null;
        tapHare(hare);
      } else if (sceneMode === "farm" && penHitTest(pt)) {
        penHovered = false;
        openPen();
      } else if (sceneMode === "farm" && cityGateHitTest(pt)) {
        gateHovered = false;
        cityGateHovered = false;
        wildGateHovered = false;
        startDrive("city");
      } else if (sceneMode === "farm" && wildGateHitTest(pt)) {
        gateHovered = false;
        cityGateHovered = false;
        wildGateHovered = false;
        enterMeadow();
      } else if (sceneMode === "farm" && gateHitTest(pt)) openArea();
      canvas.style.cursor = "default";
    }
  }

  canvas.addEventListener("pointerdown", (ev) => {
    if (sceneMode === "drive" && !modalOpen && !cityOpen) {
      // a click during the drive skips it
      skipDrive();
      return;
    }
    if (modalOpen || petOpen || houseOpen || debugOpen || workOpen || cityOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen) return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    // Runde 22: In der Layout-Werkstatt gehen Klicks an den Editor (Objekte ziehen, Stadt schieben, setzen)
    if (layoutEdit.open && editorPointerDown(ev)) return;
    if (sceneMode === "meadow") {
      // Runde 45: Klick auf einen Frosch erschreckt ihn – er flüchtet mit einem Satz zurück in den Brunnen
      const fpt = scenePoint(ev);
      const fi = frogHitTest(fpt);
      if (fi >= 0 && scareMeadowFrog(fi)) {
        ev.preventDefault();
        redrawNow();
      }
      return;
    }
    if (sceneMode !== "farm") return;
    if (dragGesture) return;
    const pt = scenePoint(ev);
    const hit = hitTest(pt);
    const beginCapture = () => {
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (err) { /* synthetic events have no active pointer */ }
    };
    if (hit) {
      dragGesture = {
        kind: "animal",
        a: hit,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        offX: hit.x - pt.x,
        offY: hit.y - pt.y,
        moved: false,
      };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "grab";
    } else if (crateHitTest(pt)) {
      dragGesture = { kind: "crate", pointerId: ev.pointerId, startX: ev.clientX, startY: ev.clientY, moved: false };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "pointer";
    } else if (storageHitTest(pt)) {
      // Runde 21: Lager – Klick oeffnet es, Ziehen verschiebt die Kisten
      const S = layout.storage;
      dragGesture = {
        kind: "storage",
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        offX: S.x - pt.x,
        offY: S.y - pt.y,
        ox: S.x,
        oy: S.y,
        cur: { x: S.x, y: S.y },
        valid: true,
        moved: false,
      };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "grab";
    } else if (mailboxHitTest(pt) && layout.mailbox) {
      // Runde 32: Briefkasten – Klick oeffnet die Post, Ziehen verschiebt ihn
      const M = layout.mailbox;
      dragGesture = {
        kind: "mailbox",
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        offX: M.x - pt.x,
        offY: M.y - pt.y,
        ox: M.x,
        oy: M.y,
        cur: { x: M.x, y: M.y },
        valid: true,
        moved: false,
      };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "grab";
    } else if (incubatorHitTest(pt)) {
      // Runde 48: Klick auf den Brutkasten öffnet das Brutkasten-Fenster
      ev.preventDefault();
      openIncubator();
    } else if (troughHitTest(pt)) {
      // Runde 43: Klick auf den Futtertrog öffnet das Fütter-Fenster
      ev.preventDefault();
      openFeed();
    } else if (decoHitTest(pt)) {
      const d = decoHitTest(pt);
      dragGesture = {
        kind: "deco",
        d,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        offX: d.x - pt.x,
        offY: d.y - pt.y,
        ox: d.x,
        oy: d.y,
        overShed: false,
        valid: true,
        moved: false,
      };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "grab";
    } else if (lampHitTest(pt)) {
      const L = lampHitTest(pt);
      dragGesture = {
        kind: "lamp",
        id: L.id,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        offX: L.x - pt.x,
        offY: L.y - pt.y,
        ox: L.x,
        oy: L.y,
        cur: { x: L.x, y: L.y },
        valid: true,
        moved: false,
      };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "grab";
    } else if (buildingHitTest(pt)) {
      const id = buildingHitTest(pt);
      const b = layout[id];
      dragGesture = {
        kind: "building",
        id,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        offX: b.ax - pt.x,
        offY: b.ay - pt.y,
        cur: { ax: b.ax, ay: b.ay },
        valid: true,
        moved: false,
      };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "grab";
    } else if (puddleHitTest(pt) >= 0) {
      // Runde 43: Pfützen lassen sich direkt auf der Farm ziehen (stationär, bis man sie bewegt)
      const pdi = puddleHitTest(pt);
      const PD = puddleState.list[pdi];
      dragGesture = {
        kind: "puddle",
        i: pdi,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        offX: PD.x - pt.x,
        offY: PD.y - pt.y,
        ox: PD.x,
        oy: PD.y,
        cur: { x: PD.x, y: PD.y },
        valid: true,
        moved: false,
      };
      beginCapture();
      ev.preventDefault();
      canvas.style.cursor = "grab";
    } else {
      dragGesture = {
        kind: "ground",
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        moved: false,
      };
      ev.preventDefault();
    }
  });

  window.addEventListener("pointermove", (ev) => {
    const g = dragGesture;
    if (!g || ev.pointerId !== g.pointerId) return;
    if (!g.moved) {
      if (Math.hypot(ev.clientX - g.startX, ev.clientY - g.startY) < DRAG_PX) return;
      g.moved = true;
      if (g.kind === "animal") beginAnimalDrag(g);
      else if (g.kind === "building") canvas.style.cursor = "grabbing";
      else if (g.kind === "lamp") canvas.style.cursor = "grabbing";
      else if (g.kind === "storage") canvas.style.cursor = "grabbing";
      else if (g.kind === "mailbox") canvas.style.cursor = "grabbing";
      else if (g.kind === "puddle") canvas.style.cursor = "grabbing";
      else if (g.kind === "deco") canvas.style.cursor = "grabbing";
      else if (g.kind === "incubator") canvas.style.cursor = "grabbing";
      else if (g.kind === "sceneItem") canvas.style.cursor = "grabbing";
      else if (g.kind === "cityShift") canvas.style.cursor = "ew-resize";
      else if (g.kind === "crate") canvas.style.cursor = "default";
    }
    const pt = scenePoint(ev);
    if (g.kind === "animal") {
      dragAnimalTo(pt);
      redrawNow();
    } else if (g.kind === "building") {
      dragBuildingTo(pt);
      redrawNow();
    } else if (g.kind === "lamp") {
      dragLampTo(pt);
      redrawNow();
    } else if (g.kind === "storage") {
      dragStorageTo(pt);
      redrawNow();
    } else if (g.kind === "mailbox") {
      dragMailboxTo(pt);
      redrawNow();
    } else if (g.kind === "puddle") {
      dragPuddleTo(pt);
      redrawNow();
    } else if (g.kind === "deco") {
      dragDecoTo(pt);
      redrawNow();
    } else if (g.kind === "incubator") {
      const x = Math.round(clampNum(pt.x + g.offX, 60, 580));
      const y = Math.round(clampNum(pt.y + g.offY, 100, 334));
      g.cur = { x, y };
      g.valid = incubatorValid(x, y);
      canvas.style.cursor = g.valid ? "grabbing" : "not-allowed";
      redrawNow();
    } else if (g.kind === "sceneItem") {
      g.it.x = Math.round(clampNum(pt.x + g.offX, 16, 624));
      g.it.y = Math.round(clampNum(pt.y + g.offY, 24, 352));
      redrawNow();
    } else if (g.kind === "cityShift") {
      const dx = ((ev.clientX - g.startX) / Math.max(1, canvas.clientWidth)) * SW;
      setCityShift(g.originX + dx, false);
    }
  });

  window.addEventListener("pointerup", (ev) => {
    const g = dragGesture;
    if (!g || ev.pointerId !== g.pointerId) return;
    if (ev.pointerType === "mouse" && ev.button !== 0) {
      endGesture(ev, false);
      return;
    }
    endGesture(ev, true);
  });

  window.addEventListener("pointercancel", (ev) => {
    endGesture(ev, false);
  });
  window.addEventListener("blur", () => {
    const g = dragGesture;
    if (!g) return;
    if (g.kind === "animal" && g.moved) {
      dropAnimal(g.a, null);
    } else if (g.kind === "deco" && g.moved) {
      g.d.x = g.ox;
      g.d.y = g.oy;
    } else if (g.kind === "puddle" && g.moved) {
      const pd = puddleState.list[g.i];
      if (pd) { pd.x = g.ox; pd.y = g.oy; }
    }
    dragGesture = null;
    shedHovered = false; houseHovered = false;
    canvas.style.cursor = "default";
    redrawNow();
  });

  function clearHoverAll() {
    hoveredId = null;
    hoveredHare = null;
    shedHovered = false; houseHovered = false;
    gateHovered = false;
    cityGateHovered = false;
    penHovered = false;
    decoHover = null;
    crateHovered = false;
    lampHover = null;
    hoverStorage = false;
    incubatorHover = false;
    mailboxHovered = false;
  }

  canvas.addEventListener("mousemove", (ev) => {
    if (modalOpen || petOpen || houseOpen || debugOpen || workOpen || penOpen || decoOpen || storageOpen || mailOpen || feedOpen || cityOpen) return;
    if (layoutEdit.open) {
      // Runde 22: In der Layout-Werkstatt kein Tier-Hover, sondern Editor-Zeiger
      clearHoverAll();
      const pt = scenePoint(ev);
      layoutEdit.cursor = pt;
      if (dragGesture) return;
      if (sceneMode === "city") { editorHover = null; canvas.style.cursor = "ew-resize"; return; }
      if (sceneMode !== "farm") { editorHover = null; canvas.style.cursor = "default"; return; }
      if (layoutEdit.armed || layoutEdit.pulled) { editorHover = null; canvas.style.cursor = "crosshair"; redrawNow(); return; }
      const sit = sceneItemHitTest(pt);
      editorHover = sit || null;
      const hov = sit || incubatorHitTestEditor(pt) || storageHitTest(pt) || mailboxHitTest(pt) || lampHitTest(pt) || buildingHitTest(pt) || decoHitTest(pt);
      canvas.style.cursor = hov ? "grab" : "default";
      redrawNow();
      return;
    }
    editorHover = null;
    if (sceneMode === "meadow") {
      // Runde 45: Zeiger über Frosch oder Angel-Schild → Handzeiger + Plakette
      clearHoverAll();
      const mpt = scenePoint(ev);
      const fi = frogHitTest(mpt);
      const ah = fi < 0 && angelnHitTest(mpt);
      frogHoverIdx = fi;
      angelnHovered = ah;
      canvas.style.cursor = fi >= 0 || ah ? "pointer" : "default";
      return;
    }
    if (sceneMode !== "farm") {
      clearHoverAll();
      frogHoverIdx = -1;
      angelnHovered = false;
      canvas.style.cursor = "default";
      return;
    }
    if (dragGesture) return;
    updateHover(scenePoint(ev));
  });
  canvas.addEventListener("mouseleave", () => {
    if (layoutEdit.open) { layoutEdit.cursor = null; editorHover = null; if (!dragGesture) redrawNow(); }
    if (dragGesture) return;
    clearHoverAll();
    frogHoverIdx = -1;
    angelnHovered = false;
    canvas.style.cursor = "default";
  });

  // Runde 22: Grafik aus der Layout-Liste auf den Hof ziehen
  document.addEventListener("pointermove", (ev) => {
    const d = layoutEdit.dragRow;
    if (!d || ev.pointerId !== d.pointerId) return;
    if (!d.active && Math.hypot(ev.clientX - d.startX, ev.clientY - d.startY) > 6) {
      d.active = true;
      layoutEdit.pulled = { val: d.val };
      layoutEdit.armed = null;
      layoutEdit.pathDraft = null;
      layoutCloseList();
      updateLayoutUi();
    }
    if (d.active) {
      layoutEdit.cursor = layoutCursorFromEvent(ev);
      redrawNow();
    }
  });
  document.addEventListener("pointerup", (ev) => {
    const d = layoutEdit.dragRow;
    if (!d || ev.pointerId !== d.pointerId) return;
    layoutEdit.dragRow = null;
    if (d.active) {
      const c = layoutCursorFromEvent(ev);
      const val = d.val;
      layoutEdit.pulled = null;
      if (c && sceneMode === "farm") {
        if (val === "tool:path") { selectLayoutValue(val); addPathPoint(c.x, c.y); }
        else {
          layoutEdit.armed = val.startsWith("scene:") ? { kind: "place", id: val.slice(6) } : null;
          editorPlaceValue(val, c.x, c.y, true);
          updateLayoutUi();
        }
      }
      layoutEdit.cursor = null;
      redrawNow();
    } else {
      layoutCloseList();
      selectLayoutValue(d.val);
    }
  });
  document.addEventListener("pointercancel", () => {
    if (!layoutEdit.dragRow) return;
    layoutEdit.dragRow = null;
    layoutEdit.pulled = null;
    layoutEdit.cursor = null;
    updateLayoutUi();
    redrawNow();
  });

  if (bookLink) bookLink.addEventListener("click", () => openModal(0));
  modal.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeModal));
  bookPrev.addEventListener("click", () => goToBookPage(bookPage - 1));
  bookNext.addEventListener("click", () => goToBookPage(bookPage + 1));
  bookSearch.addEventListener("input", runBookSearch);
  bookSearch.addEventListener("focus", () => {
    if (normText(bookSearch.value)) runBookSearch();
  });
  bookSearch.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      const matches = findBookMatches(bookSearch.value);
      if (matches.length) chooseSuggestion(matches[0]);
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      if (!bookSuggest.hidden) closeSuggest();
      else if (modalOpen) closeModal();
    } else if (ev.key === "ArrowDown") {
      const first = bookSuggest.querySelector("button");
      if (first && !bookSuggest.hidden) {
        ev.preventDefault();
        first.focus();
      }
    }
  });
  document.addEventListener("click", (ev) => {
    if (!bookSuggest || bookSuggest.hidden) return;
    if (ev.target instanceof Element && ev.target.closest(".book-search")) return;
    closeSuggest();
  });
  if (TENTATIVE.pet) {
    petModal.querySelectorAll("[data-close-pet]").forEach((el) => el.addEventListener("click", closePet));
    petName.addEventListener("input", () => {
      if (!currentPetId) return;
      const v = petName.value;
      if (v.trim()) petState.names[currentPetId] = v;
      else delete petState.names[currentPetId];
      const nm = nameOf(currentPetId);
      petTitle.textContent = nm;
      petCanvas.setAttribute("aria-label", nm + " – Idle-Animation");
    });
    petHeart.addEventListener("click", petAnimal);
    bindPetGearInputs();
  }
  siteBtns.forEach((btn) => {
    btn.addEventListener("click", () => openWork(btn.dataset.site));
  });
  if (areaBack) areaBack.addEventListener("click", backToFarm);
  if (areaExitBtn) areaExitBtn.addEventListener("click", backToFarm);
  // Runde 11: Stadt-Knöpfe, Zurück-Knopf, Fenster und Debug-Knöpfe
  cityBtns.forEach((btn) => {
    btn.addEventListener("click", () => openCityPlace(btn.dataset.city || btn.dataset.place));
    bindCityDoor(btn);
  });
  if (cityHome) {
    cityHome.addEventListener("click", leaveCity);
    cityHome.addEventListener("focus", () => { if (sceneMode === "city" && !cityOpen && !drive.active && !cityNpcHover) setCityHoverBuilding("home"); });
    cityHome.addEventListener("blur", () => { if (cityHoverBuilding === "home") setCityHoverBuilding(null); });
  }
  initCityUiExtras();
  if (cityModal) cityModal.querySelectorAll("[data-close-city]").forEach((n) => n.addEventListener("click", () => closeCityPlace(false)));
  if (TENTATIVE.debug && debugReadBtn) {
    debugReadBtn.addEventListener("click", () => {
      const n = callBirds();
      debugStatus.textContent = n ? n + " Vögel ziehen über den Himmel." : "Die Vögel können gerade nicht starten.";
    });
  }
  if (TENTATIVE.debug && debugCityBtn) {
    debugCityBtn.addEventListener("click", () => {
      if (sceneMode === "farm") {
        startDrive("city");
        debugStatus.textContent = "Der Truck fährt nach Moosstadt.";
      } else if (sceneMode === "city") {
        closeDebug();
      } else {
        debugStatus.textContent = "Der Truck ist schon unterwegs.";
      }
    });
  }
  if (TENTATIVE.debug && debugGemBtn) {
    debugGemBtn.addEventListener("click", () => {
      gemsWallet += GEM_VALUE;
      updatePurse(true);
      debugStatus.textContent = "Edelsteine: " + gemsWallet + ".";
    });
  }
  if (TENTATIVE.debug && debugLevelBtn) {
    debugLevelBtn.addEventListener("click", () => {
      const pr = P.xpProgress(xp);
      xp = Math.max(xp, P.xpForLevel(pr.level + 1));
      saveProgress();
      updateHud();
      updatePurse(false);
      debugStatus.textContent = "Test: Stufe " + P.levelFromXp(xp) + " erreicht.";
    });
  }
  if (TENTATIVE.debug && debugKeyBtn) {
    debugKeyBtn.addEventListener("click", () => {
      dungeonKeys += 1;
      saveProgress();
      updateHud();
      updatePurse(false);
      debugStatus.textContent = "Test: Dungeonschlüssel " + dungeonKeys + ".";
    });
  }
  if (workModal) {
    workModal.querySelectorAll("[data-close-work]").forEach((n) => n.addEventListener("click", closeWork));
  }
  if (penModal) {
    penModal.querySelectorAll("[data-close-pen]").forEach((n) => n.addEventListener("click", closePen));
  }
  // Runde 16: Deko-Kiste und Futter-Knopf
  if (decoModal) {
    decoModal.querySelectorAll("[data-close-deco]").forEach((n) => n.addEventListener("click", closeDeco));
  }
  // Runde 21: Lager-Fenster
  if (storageModal) {
    storageModal.querySelectorAll("[data-close-storage]").forEach((n) => n.addEventListener("click", () => closeStorage(false)));
  }
  // Runde 24: Briefkasten-Fenster (Fähnchen, Tabs, Schließen)
  hookMailUi();
  // Runde 43: Futtertrog-Fenster
  hookFeedUi();
  if (feedBtn) {
    feedBtn.addEventListener("click", () => feedAnimals());
  }

  /* ---------- Runde 17: Musik & Atmosphäre (pixel-music.js) ---------- */
  function musicApi() {
    return window.MoosMusic || null;
  }
  function syncMusicUi() {
    const M = musicApi();
    const st = M && M.state ? M.state() : null;
    for (const area of ["farm", "city"]) {
      const wrap = musicTrackEls[area];
      if (!wrap) continue;
      for (const btn of wrap.querySelectorAll(".music-btn")) {
        const on = !!st && st.tracks && st.tracks[area] === Number(btn.dataset.track);
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      }
    }
    if (musicToggle) {
      const on = !st || st.enabled !== false;
      const mtLabel = musicToggle.querySelector(".music-picker__toggle-label");
      if (mtLabel) mtLabel.textContent = on ? "Musik an" : "Musik aus";
      else musicToggle.textContent = on ? "Musik an" : "Musik aus";
      musicToggle.title = on ? "Musik stumm schalten" : "Musik einschalten";
      musicToggle.setAttribute("aria-pressed", on ? "true" : "false");
      musicToggle.classList.toggle("is-off", !on);
    }
    syncSettingsUi();
  }
  function musicAreaForScene() {
    if (sceneMode === "run") return "city";
    if (sceneMode === "meadow" || sceneMode === "wild") return "farm";
    if (sceneMode === "city") return "city";
    // Runde 34: Auf der Fahrt läuft schon die Musik des Zielorts – beim Ankommen
    // wechselt nichts mehr, der Track läuft nahtlos weiter.
    if (sceneMode === "drive") return drive.to === "city" ? "city" : "farm";
    return "farm";
  }
  function syncMusicArea() {
    const M = musicApi();
    if (!M || !M.setArea) return;
    const area = musicAreaForScene();
    if (!M.getArea || M.getArea() !== area) M.setArea(area);
    syncMusicUi();
  }
  function unlockMusic() {
    const M = musicApi();
    if (!M) return;
    M.init();
    M.unlock();
    syncMusicArea();
  }
  function buildMusicUi() {
    const M = musicApi();
    if (!M || !M.tracks) return;
    if (M.setMusicVolume) M.setMusicVolume(uiSettings.music);
    if (M.setSfxVolume) M.setSfxVolume(uiSettings.sfx);
    for (const area of ["farm", "city"]) {
      const wrap = musicTrackEls[area];
      if (!wrap) continue;
      wrap.textContent = "";
      const list = M.tracks(area) || [];
      list.forEach((tr, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "music-btn";
        b.dataset.track = String(i);
        b.textContent = i + 1 + " · " + tr.name;
        b.title = (area === "farm" ? "Hof" : "Stadt") + ": " + tr.name;
        b.addEventListener("click", () => {
          const MM = musicApi();
          if (!MM) return;
          MM.unlock();
          MM.setTrack(area, i);
          syncMusicUi();
        });
        wrap.appendChild(b);
      });
    }
    if (musicToggle) {
      musicToggle.addEventListener("click", () => {
        const MM = musicApi();
        if (!MM) return;
        MM.unlock();
        MM.setEnabled(!MM.isEnabled());
        if (MM.isEnabled()) {
          const area = musicAreaForScene();
          if (MM.getArea && MM.getArea() !== area) MM.setArea(area);
        }
        syncMusicUi();
      });
    }
    syncMusicUi();
  }
  window.addEventListener("pointerdown", unlockMusic, { passive: true });
  window.addEventListener("keydown", unlockMusic);
  buildMusicUi();
  if (musicApi()) {
    musicApi().init();
    syncMusicUi();
  }

  /* ---------- Runde 28/31: Einstellungsmenü (Musik, Soundeffekte) ---------- */
  function syncSettingsUi() {
    const M = musicApi();
    const ms = M && M.state ? M.state() : null;
    if (settingsMusicRange) settingsMusicRange.value = String(Math.round(uiSettings.music * 100));
    if (settingsSfxRange) settingsSfxRange.value = String(Math.round(uiSettings.sfx * 100));
    if (settingsMusicVal) settingsMusicVal.textContent = Math.round(uiSettings.music * 100) + " %" + (ms && ms.enabled === false ? " · aus" : "");
    if (settingsSfxVal) settingsSfxVal.textContent = Math.round(uiSettings.sfx * 100) + " %";
  }
  function updateSettingsPanel() {
    if (settingsPanel) settingsPanel.hidden = !settingsOpen;
    if (settingsOpenBtn) {
      settingsOpenBtn.classList.toggle("is-on", settingsOpen);
      settingsOpenBtn.setAttribute("aria-expanded", settingsOpen ? "true" : "false");
    }
    syncSettingsUi();
  }
  // Runde 44: Reiter in den Einstellungen (Einstellungen / Hilfe & Tipps)
  let settingsTab = "options";
  function setSettingsTab(name) {
    settingsTab = name === "help" ? "help" : "options";
    const pair = [[settingsTabOptions, "options"], [settingsTabHelp, "help"]];
    for (const [btn, id] of pair) {
      if (!btn) continue;
      const on = settingsTab === id;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    }
    if (settingsPaneOptions) settingsPaneOptions.hidden = settingsTab !== "options";
    if (settingsPaneHelp) settingsPaneHelp.hidden = settingsTab !== "help";
    return settingsTab;
  }
  function openSettings() {
    if (!settingsPanel || !settingsOpenBtn) return false;
    if (layoutEdit.open) closeLayoutEdit();
    if (houseOpen) {
      closeHouseMenu(true);
      syncBodyLock();
    }
    settingsOpen = true;
    setSettingsTab("options");
    updateSettingsPanel();
    return true;
  }
  function closeSettings(focusBtn) {
    if (!settingsOpen) return false;
    settingsOpen = false;
    updateSettingsPanel();
    if (focusBtn && settingsOpenBtn) settingsOpenBtn.focus({ preventScroll: true });
    return true;
  }
  function settingsEscape() {
    if (!settingsOpen) return false;
    closeSettings(true);
    return true;
  }
  function setMusicVolume(v) {
    uiSettings.music = clamp01(v, DEFAULT_UI_SETTINGS.music);
    const M = musicApi();
    if (M && M.setMusicVolume) M.setMusicVolume(uiSettings.music);
    saveUiSettings();
    syncSettingsUi();
    return uiSettings.music;
  }
  function setSfxVolume(v) {
    uiSettings.sfx = clamp01(v, DEFAULT_UI_SETTINGS.sfx);
    const M = musicApi();
    if (M && M.setSfxVolume) M.setSfxVolume(uiSettings.sfx);
    saveUiSettings();
    syncSettingsUi();
    return uiSettings.sfx;
  }
  if (settingsOpenBtn && settingsPanel) {
    settingsOpenBtn.addEventListener("click", () => {
      if (settingsOpen) closeSettings(false);
      else openSettings();
    });
    if (settingsCloseBtn) settingsCloseBtn.addEventListener("click", () => closeSettings(true));
    if (settingsTabOptions) settingsTabOptions.addEventListener("click", () => setSettingsTab("options"));
    if (settingsTabHelp) settingsTabHelp.addEventListener("click", () => setSettingsTab("help"));
    if (settingsMusicRange) settingsMusicRange.addEventListener("input", () => setMusicVolume(Number(settingsMusicRange.value) / 100));
    if (settingsSfxRange) settingsSfxRange.addEventListener("input", () => setSfxVolume(Number(settingsSfxRange.value) / 100));
    document.addEventListener("pointerdown", (ev) => {
      if (!settingsOpen) return;
      const t = ev.target;
      if (t && t.closest && (t.closest("#settings-panel") || t.closest("#settings-open"))) return;
      closeSettings(false);
    }, true);
    updateSettingsPanel();
  } else {
    syncSettingsUi();
  }
  if (TENTATIVE.debug && debugOpenBtn) {
    debugOpenBtn.addEventListener("click", openDebug);
    // Runde 22: Layout-Werkstatt – Knöpfe, Liste, Stadt-Regler, Speichern/Weitergeben
    function hookLayoutUi() {
      if (layoutOpenBtn) layoutOpenBtn.addEventListener("click", () => {
        if (layoutEdit.open) closeLayoutEdit();
        else openLayoutEdit(sceneMode === "city" ? "city" : "farm");
      });
      if (layoutCloseBtn) layoutCloseBtn.addEventListener("click", closeLayoutEdit);
      if (layoutTabFarm) layoutTabFarm.addEventListener("click", () => { layoutEdit.tab = "farm"; layoutCloseList(); updateLayoutUi(); redrawNow(); });
      if (layoutTabCity) layoutTabCity.addEventListener("click", () => { layoutEdit.tab = "city"; layoutCloseList(); updateLayoutUi(); redrawNow(); });
      if (layoutPickBtn) layoutPickBtn.addEventListener("click", () => {
        if (!layoutPickList) return;
        layoutPickList.hidden = !layoutPickList.hidden;
        updateLayoutUi();
      });
      if (layoutPathDone) layoutPathDone.addEventListener("click", finishLayoutPath);
      if (layoutPathCancel) layoutPathCancel.addEventListener("click", cancelLayoutPath);
      if (layoutPathDel) layoutPathDel.addEventListener("click", deleteLastCustomPath);
      if (layoutCityRange) {
        layoutCityRange.addEventListener("input", () => setCityShift(Number(layoutCityRange.value), false));
        layoutCityRange.addEventListener("change", () => { setCityShift(Number(layoutCityRange.value), true); });
      }
      if (layoutCityLeft) layoutCityLeft.addEventListener("click", () => setCityShift(cityShiftX - 10, true));
      if (layoutCityRight) layoutCityRight.addEventListener("click", () => setCityShift(cityShiftX + 10, true));
      if (layoutCityReset) layoutCityReset.addEventListener("click", () => setCityShift(0, true));
      if (layoutCityGo) layoutCityGo.addEventListener("click", () => {
        if (sceneMode === "farm") {
          startDrive("city");
          skipDrive();
        } else if (sceneMode === "city") {
          leaveCity();
          skipDrive();
        }
        layoutEdit.tab = "city";
        applyCityShiftDom();
        updateLayoutUi();
        redrawNow();
      });
      if (layoutSaveBtn) layoutSaveBtn.addEventListener("click", () => {
        markLayoutSaved();
        if (layoutSavedEl) layoutSavedEl.textContent = "Im Browser gespeichert ✓";
      });
      if (layoutResetBtn) layoutResetBtn.addEventListener("click", () => {
        if (!window.confirm("Alles auf den Ausgangszustand zurücksetzen? Dein gespeichertes Layout in diesem Browser geht verloren.")) return;
        try { localStorage.removeItem(LAYOUT_STORE_KEY); } catch (err) { /* egal */ }
        location.reload();
      });
      if (layoutCopyBtn) layoutCopyBtn.addEventListener("click", () => {
        const txt = layoutJsonEl ? layoutJsonEl.value : JSON.stringify(serializeLayout(), null, 2);
        const done = (ok) => { if (layoutSavedEl) layoutSavedEl.textContent = ok ? "Kopiert ✓" : "Bitte den Text im Feld markieren und kopieren"; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(() => done(true)).catch(() => { if (layoutJsonEl) { layoutJsonEl.focus(); layoutJsonEl.select(); } done(false); });
        } else {
          if (layoutJsonEl) { layoutJsonEl.focus(); layoutJsonEl.select(); }
          let ok = false;
          try { ok = document.execCommand && document.execCommand("copy"); } catch (err) { ok = false; }
          done(!!ok);
        }
      });
      if (layoutDownloadBtn) layoutDownloadBtn.addEventListener("click", () => {
        try {
          const blob = new Blob([JSON.stringify(serializeLayout(), null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "mooswinkel-layout.json";
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          if (layoutSavedEl) layoutSavedEl.textContent = "Datei heruntergeladen ✓";
        } catch (err) {
          if (layoutSavedEl) layoutSavedEl.textContent = "Download nicht möglich";
        }
      });
      if (layoutImportBtn && layoutImportInput) layoutImportBtn.addEventListener("click", () => layoutImportInput.click());
      if (layoutImportInput) layoutImportInput.addEventListener("change", () => {
        const file = layoutImportInput.files && layoutImportInput.files[0];
        if (!file) return;
        const fr = new FileReader();
        fr.onload = () => {
          try {
            const data = JSON.parse(String(fr.result));
            if (!applyLayoutData(data, { build: true, runtime: true })) throw new Error("bad");
            markLayoutSaved();
            updateLayoutUi();
            if (layoutSavedEl) layoutSavedEl.textContent = "Layout geladen ✓";
          } catch (err) {
            if (layoutSavedEl) layoutSavedEl.textContent = "Datei nicht lesbar";
          }
          layoutImportInput.value = "";
        };
        fr.readAsText(file);
      });
      if (debugLayoutBtn) debugLayoutBtn.addEventListener("click", () => {
        if (debugOpen) closeDebug();
        openLayoutEdit(sceneMode === "city" ? "city" : "farm");
      });
      document.addEventListener("pointerdown", (ev) => {
        if (!layoutPickList || layoutPickList.hidden) return;
        if (ev.target && ev.target.closest && ev.target.closest("#layout-pick")) return;
        layoutCloseList();
        updateLayoutUi();
      }, true);
    }
    hookLayoutUi();
    debugModal.querySelectorAll("[data-close-debug]").forEach((el) => el.addEventListener("click", closeDebug));
    debugReset.addEventListener("click", resetStats);
    // Runde 55: Playtest-Knöpfe (alle Tiere freischalten, Playtest/Funde zurücksetzen)
    const ptAllBtn = document.getElementById("playtest-unlock-all");
    if (ptAllBtn) ptAllBtn.addEventListener("click", playtestUnlockAll);
    const ptResetBtn = document.getElementById("playtest-reset");
    if (ptResetBtn) ptResetBtn.addEventListener("click", playtestReset);
    const ptFindsBtn = document.getElementById("playtest-reset-finds");
    if (ptFindsBtn) ptFindsBtn.addEventListener("click", playtestResetFinds);
    if (debugRestoreBtn) {
      debugRestoreBtn.addEventListener("click", () => {
        const n = restoreAllAnimals();
        debugStatus.textContent = n ? n + " Tiere zurückgeholt." : "Es ist kein Tier entfernt.";
      });
    }
    if (debugHaresBtn) {
      debugHaresBtn.addEventListener("click", () => {
        if (callHares()) {
          debugStatus.textContent = "Die Hasen sind unterwegs.";
        } else {
          debugStatus.textContent = hareState !== "away" ? "Die Hasen sind schon auf dem Hof." : "Die Hasen können gerade nicht kommen.";
        }
      });
    }
    debugCopy.addEventListener("click", () => {
      debugJson.hidden = false;
      debugJson.value = statsJson();
      debugJson.focus();
      debugJson.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(debugJson.value).then(
          () => { debugStatus.textContent = "JSON kopiert."; },
          () => { debugStatus.textContent = "JSON steht im Textfeld – bitte markieren und kopieren."; }
        );
      } else {
        debugStatus.textContent = "JSON steht im Textfeld – bitte markieren und kopieren.";
      }
    });
  }
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      if (npcDialog) closeNpcDialog();
      else if (houseOpen) closeHouseMenu(false);
      else if (incubatorModalOpen) closeIncubator(false);
      else if (feedOpen) closeFeed(false);
      else if (mailOpen) closeMail(false);
      else if (storageOpen) closeStorage(false);
      else if (decoOpen) closeDeco();
      else if (cityOpen) closeCityPlace(false);
      else if (penOpen) closePen();
      else if (workOpen) closeWork();
      else if (debugOpen) closeDebug();
      else if (petOpen) closePet();
      else if (modalOpen) closeModal();
      else if (settingsEscape()) { /* Runde 28: Einstellungen */ }
      else if (layoutEscape()) { /* Runde 22: Layout-Werkstatt */ }
      else if (drive.active) skipDrive();
      return;
    }
    if (!modalOpen || debugOpen || petOpen || workOpen) return;
    const t = ev.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (ev.key === "ArrowRight") {
      ev.preventDefault();
      goToBookPage(bookPage + 1);
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      goToBookPage(bookPage - 1);
    }
  });

  /* ============================================================
     Runde 30: Wildpfad-Run (erste Version)
     ============================================================ */
  const RUN_ENTRY_COST = P.RUN_ENTRY_COST; // Runde 40: Eintritt frei, Goldmünzen liegen im Run
  const RUN_TIME_LIMIT = 240;
  const RUN_EVENT_TIME = 10;
  const RUN_STORE_KEY = "mooswinkel-preview-run-v1";
  const RUN_STAND_Y = 302;
  const RUN_PLAYER_X = 170;
  const RUN_ENEMY_X = 452;

  const RUN_FALLBACK_AREAS = [
    { id: "hain", name: "Brombeerhain", sub: "Dämmergrün", bg: "run-hain.png", ambient: "fireflies" },
    { id: "klamm", name: "Steinbruch-Klamm", sub: "Fels und Erz", bg: "run-klamm.png", ambient: "dust" },
    { id: "forst", name: "Moosforst", sub: "Alter Wald", bg: "run-forst.png", ambient: "spores" },
    { id: "frost", name: "Frostlichtung", sub: "Nachtmarkt", bg: "run-frost.png", ambient: "snow" },
  ];

  // Runde 48: Ein endloser Run in Wellen – jede Welle hat 6 Knoten (Kampf, Kampf, Ereignis, Kampf, Kampf, Boss).
  // Also ist jeder 5. Kampf ein Bosskampf; Plan/Gegner/Gebiete kommen aus pixel-progression.js (P.runWavePlan).
  const RUN_WAVE_NODES = P.RUN_WAVE_NODES;
  const RUN_WAVE_FIGHTS = 5;
  const RUN_WAVE_NODE_COUNT = RUN_WAVE_NODES.length; // 6
  function runWaveFightNumber(nodeIndex) {
    // Knoten 0→Kampf 1, 1→Kampf 2, 2→Ereignis (0), 3→Kampf 3, 4→Kampf 4, 5→Boss (Kampf 5)
    if (nodeIndex <= 1) return nodeIndex + 1;
    if (nodeIndex === 2) return 0;
    return Math.min(RUN_WAVE_FIGHTS, Math.max(0, nodeIndex | 0));
  }
  function runNodeKind(nodeIndex) {
    return RUN_WAVE_NODES[nodeIndex] || "fight";
  }
  // Nächster/aktueller Knoten bzw. Kampfnummer (1..5) innerhalb der Welle – für HUD und Hooks.
  function runUpcomingNodeIndex() {
    if (!run.active) return 0;
    if (run.phase === "reward") return run.pendingNext >= RUN_WAVE_NODE_COUNT ? 5 : run.pendingNext;
    return run.node || 0;
  }
  function runUpcomingFightNumber() {
    if (!run.active) return 1;
    if (run.phase === "event") return 3;
    const n = runUpcomingNodeIndex();
    if (n <= 1) return n + 1;
    if (n === 2) return 3;
    return Math.min(RUN_WAVE_FIGHTS, Math.max(3, n));
  }

  const RUN_ENEMIES = {
    bramble: { name: "Brombeerwicht", hp: 42, atk: 5, every: 2.0, armor: 0, renown: 1, tier: 0, note: "Knorriger Wächter der Brombeerhecke." },
    frog: { name: "Moosfrosch", hp: 52, atk: 5, every: 2.1, armor: 0, renown: 1, tier: 0, healOnce: true, note: "Heilt sich einmal, wenn es unter 50 % Leben fällt." },
    crab: { name: "Kieselkrabbe", hp: 56, atk: 7, every: 2.2, armor: 2, renown: 1, tier: 1, note: "Gepanzerte Schale: Jeder Treffer zieht Rüstung ab." },
    crabelite: { name: "Große Kieselkrabbe", hp: 72, atk: 8, every: 2.3, armor: 2, renown: 2, tier: 1, elite: true, scale: 1.16, note: "Elite: Dicke Schale und kräftige Scheren." },
    crow: { name: "Nebelkrähe", hp: 58, atk: 8, every: 1.7, armor: 0, renown: 1, tier: 2, note: "Flink: weicht oft aus. Präzise Tiere treffen sie zuverlässig." },
    crowfrost: { name: "Frostkrähe", hp: 66, atk: 9, every: 1.6, armor: 0, renown: 1, tier: 3, note: "Flink und kältefest: weicht oft aus." },
    warden: { name: "Dornenwächter", hp: 96, atk: 9, every: 2.1, armor: 1, renown: 2, tier: 2, elite: true, thorns: 1, enrageAt: 0.4, enrageEvery: 1.75, scale: 1.08, note: "Elite: Dornen strafen jeden Treffer; unter 40 % Leben Raserei." },
    giant: { name: "Frostriese", hp: 152, atk: 11, every: 2.4, armor: 0, renown: 3, tier: 3, boss: true, phaseAt: 0.5, phaseEvery: 1.85, stormEvery: 3, scale: 1.12, note: "Boss: Schlägt sehr hart, trifft aber selten. Ausweichen hilft! Unter 50 % Leben: Eissturm." },
  };

  // Runde 48: Boss-Empfehlungen für die Run-Vorbereitung
  const RUN_BOSS_TIPS = {
    giant: "Gut geeignet: Katze (präzise), Hund (Schild), Schaf (Schild) – Ausweichen senkt seine wenigen Treffer.",
    default: "Gut geeignet: ein Tier, das zuverlässig trifft oder viel aushält.",
  };

  // Runde 48: Nur noch der aktive Spezialangriff steht hier; die Passiv-Spezialität kommt aus P.animalSpecialty(id, level).
  const RUN_SPECIES = {
    cow: { special: "Sanfter Stampfer", specialDesc: "1,5× Schaden und heilt 10 % deines Lebens." },
    cat: { special: "Katzenkrallen", specialDesc: "3 schnelle Kratzer zu je 45 % Schaden." },
    dog: { special: "Wachbiss", specialDesc: "1,3× Schaden; der Gegner setzt seinen nächsten Angriff aus." },
    chicken: { special: "Schnabelhagel", specialDesc: "3 Pickser zu je 40 % Schaden." },
    sheep: { special: "Wollschild", specialDesc: "Kein Schaden, aber +10 Schild für diesen Kampf." },
    pig: { special: "Wühltruhe", specialDesc: "1,2× Schaden; 50 % Chance auf +1 Ration." },
    alpaca: { special: "Alpaka-Wut", specialDesc: "1,2× Schaden; ab Spezialität Stufe 2 schwächt die Wut den Gegner 8 s." },
    peacock: { special: "Federsturm", specialDesc: "0,8× Schaden; der Gegner setzt seinen nächsten Angriff aus." },
    horse: { special: "Sturmgalopp", specialDesc: "2 Hufschläge zu je 75 % Schaden." },
    mosscow: { special: "Moosramme", specialDesc: "1,4× Schaden und +8 Schild für diesen Kampf." },
    tiger: { special: "Tigerpranke", specialDesc: "2× Schaden in einem Prankenhieb." },
    goat: { special: "Kopfstoß", specialDesc: "1,6× Schaden und ignoriert alle Rüstung." },
  };
  // Nur noch für Altbeutel-Kompatibilität beim Banken (Rohstoffe kommen im Runde-48-Run nicht mehr vor).
  const RUN_RAW_KEYS = ["stein", "holz", "erz"];

  let runInfo = null;
  let runEnemySheet = null;
  // Runde 47: Endlos-Varianten der Gegner (Palettenwäsche je Runde, 8-Frame-Streifen je Gegner)
  const RUN_ENEMY_TINTS = { reif: "rgba(140, 200, 255, 0.30)", daemmer: "rgba(170, 90, 150, 0.28)", nacht: "rgba(50, 70, 160, 0.34)" };
  let runEnemyVariants = {};
  const runBgImgs = {};
  let runPick = null;

  function emptyRunCrystals() {
    return { beeren: 0, erz: 0, moos: 0, eis: 0 };
  }
  function runCrystalKindForArea(areaId) {
    if (areaId === "klamm") return "erz";
    if (areaId === "forst") return "moos";
    if (areaId === "frost") return "eis";
    return "beeren";
  }
  function runCrystalName(kind) {
    return P.runCrystalName(kind);
  }
  function runCrystalSum(obj) {
    let n = 0;
    if (obj) for (const k of Object.keys(obj)) n += Math.max(0, Math.floor(Number(obj[k]) || 0));
    return n;
  }
  function runCrystalKindsText(obj, sep) {
    const parts = [];
    for (const c of P.RUN_CRYSTALS) {
      const n = obj ? Math.max(0, Math.floor(Number(obj[c.id]) || 0)) : 0;
      if (n > 0) parts.push(c.name + " +" + n);
    }
    return parts.join(sep || ", ");
  }
  function runCrystalRecordText() {
    const total = runRecord.crystals || 0;
    const kinds = runCrystalKindsText(runRecord.crystalKinds, " · ");
    return total + (kinds ? " (" + kinds + ")" : "");
  }

  // Runde 48: Tier-XP (persistent pro Tier, Level 1..10) – Speicherung in progressSnapshot/loadProgress.
  let animalXpState = {};
  function animalXpOf(id) {
    return Math.max(0, Math.floor(Number(animalXpState[id]) || 0));
  }
  function animalLevelOf(id) {
    return P.animalLevelFromXp(animalXpOf(id));
  }
  function grantAnimalXp(id, amount) {
    if (!id) return { xp: 0, gain: 0, levelBefore: 1, levelAfter: 1, levelsGained: 0 };
    const before = animalXpOf(id);
    const gain = Math.max(0, Math.floor(Number(amount) || 0));
    const res = P.addAnimalXp(before, gain);
    animalXpState[id] = res.xp;
    if (gain > 0 && typeof saveProgress === "function") saveProgress();
    return { xp: res.xp, gain, levelBefore: res.levelBefore, levelAfter: res.levelAfter, levelsGained: res.levelsGained };
  }

  // Runde 48: Rekorde – bossKills (alle je besiegten Bosse, schaltet Pfade frei) und bestWave.
  function defaultRunRecord() {
    return { renown: 0, runs: 0, victories: 0, bossKills: 0, bestTime: 0, bestRound: 0, bestWave: 0, crystals: 0, crystalKinds: emptyRunCrystals() };
  }

  function loadRunRecord() {
    try {
      const raw = localStorage.getItem(RUN_STORE_KEY);
      if (!raw) return defaultRunRecord();
      const o = JSON.parse(raw) || {};
      const rec = defaultRunRecord();
      rec.renown = Math.max(0, Math.floor(Number(o.renown) || 0));
      rec.runs = Math.max(0, Math.floor(Number(o.runs) || 0));
      rec.bestTime = Math.max(0, Number(o.bestTime) || 0);
      // Runde 48: bossKills/bestWave aus alten Feldern victories/bestRound übernehmen
      const vic = Math.max(0, Math.floor(Number(o.victories) || 0));
      const bk = Math.max(0, Math.floor(Number(o.bossKills) || 0));
      rec.bossKills = Math.max(vic, bk);
      rec.victories = rec.bossKills;
      const br = Math.max(0, Math.floor(Number(o.bestRound) || 0));
      const bw = Math.max(0, Math.floor(Number(o.bestWave) || 0));
      rec.bestWave = Math.max(br, bw);
      rec.bestRound = rec.bestWave;
      rec.crystals = Math.max(0, Math.floor(Number(o.crystals) || 0));
      const ck = o.crystalKinds && typeof o.crystalKinds === "object" ? o.crystalKinds : {};
      for (const c of P.RUN_CRYSTALS) rec.crystalKinds[c.id] = Math.max(0, Math.floor(Number(ck[c.id]) || 0));
      return rec;
    } catch (e) {
      return defaultRunRecord();
    }
  }

  function saveRunRecord() {
    try {
      runRecord.bossKills = Math.max(0, Math.floor(Number(runRecord.bossKills) || 0));
      runRecord.victories = runRecord.bossKills;
      runRecord.bestWave = Math.max(0, Math.floor(Number(runRecord.bestWave) || 0));
      runRecord.bestRound = runRecord.bestWave;
      localStorage.setItem(RUN_STORE_KEY, JSON.stringify(runRecord));
    } catch (e) { /* Speichern ist optional */ }
  }

  let runRecord = loadRunRecord();

  const run = {
    active: false,
    phase: "idle",
    outcome: "",
    animalId: null,
    name: "",
    meta: null,
    st: null,
    job: "rest",
    jobLabel: "",
    level: 1,
    build: null,
    hp: 1,
    maxHp: 1,
    stamina: 0,
    maxStamina: 0,
    rations: 0,
    shield: 0,
    attackBonus: 0,
    haste: false,
    hasteNext: false,
    timeLeft: RUN_TIME_LIMIT,
    elapsed: 0,
    animT: 0,
    phaseT: 0,
    node: 0,
    areaIndex: 0,
    pendingNext: 0,
    nextNode: 0,
    travelDur: 1.5,
    // Runde 48: endloser Run in Wellen; Pfad = Schwierigkeitsgrad, Gegnerstufe steigt nach jedem Boss
    pathId: "daemmer",
    path: P.runPath("daemmer"),
    wave: 1,
    round: 1, // Alias für wave
    enemyLevel: 1,
    variant: P.runRoundVariant(1),
    bossesDefeated: 0,
    firstAreaWon: {},
    crystalDrops: { beeren: 0, erz: 0, moos: 0, eis: 0 },
    bossBonusGems: 0,
    bossGemGain: 0,
    animalXp: 0,
    animalXpResult: null,
    mods: {},
    specialty: null,
    lvlBonus: null,
    dmgMult: 1,
    gearBonus: { lootChance: 0, goldMult: 1, texts: [] },
    acc: 0,
    eva: 0,
    fightInWave: 0,
    playerX: RUN_PLAYER_X,
    wishSym: 0,
    choices: [],
    eventT: 0,
    specialCd: 0,
    attackAnim: 0,
    specialAnim: 0,
    hurtT: 0,
    autoRationCd: 0,
    hudT: 0,
    enemy: null,
    bag: { res: {}, gems: 0, gold: 0, crystals: { beeren: 0, erz: 0, moos: 0, eis: 0 } },
    defeated: 0,
    renownEarned: 0,
    banked: null,
    eggReward: null,
    particles: [],
    fx: [],
    popups: [],
    bt: null,
    returnScene: "wild",
    returnCityPlace: "",
  };
  let runReturn = { scene: "wild", place: "" };
  let runToastT = 0;
  let runAnnounceT = 0;

  // DOM-Referenzen (Runde 30)
  const runUiEl = document.getElementById("run-ui");
  const runTimeEl = document.getElementById("run-time");
  const runAreaEl = document.getElementById("run-area");
  const runProgressEl = document.getElementById("run-progress");
  const runBagEl = document.getElementById("run-bag");
  const runWishEl = document.getElementById("run-wish");
  const runQuitBtn = document.getElementById("run-quit");
  const runPlayerEl = document.getElementById("run-player");
  const runPetNameEl = document.getElementById("run-pet-name");
  const runPetJobEl = document.getElementById("run-pet-job");
  const runPetRankEl = document.getElementById("run-pet-rank");
  const runPetLevelEl = document.getElementById("run-pet-level");
  const runPetAimEl = document.getElementById("run-pet-aim");
  const runHpFillEl = document.getElementById("run-hp-fill");
  const runHpTextEl = document.getElementById("run-hp-text");
  const runStaminaEl = document.getElementById("run-stamina");
  const runRationsEl = document.getElementById("run-rations");
  const runSpecialBtn = document.getElementById("run-special");
  const runRationBtn = document.getElementById("run-ration");
  const runEnemyEl = document.getElementById("run-enemy");
  const runEnemyNameEl = document.getElementById("run-enemy-name");
  const runEnemyTagEl = document.getElementById("run-enemy-tag");
  const runEnemyLevelEl = document.getElementById("run-enemy-level");
  const runEnemyAimEl = document.getElementById("run-enemy-aim");
  const runEnemyFillEl = document.getElementById("run-enemy-fill");
  const runEnemyTextEl = document.getElementById("run-enemy-text");
  const runEnemyNoteEl = document.getElementById("run-enemy-note");
  const runTurnEl = document.getElementById("run-turn");
  const runAnnounceEl = document.getElementById("run-announce");
  const runAnnounceTitleEl = document.getElementById("run-announce-title");
  const runAnnounceSubEl = document.getElementById("run-announce-sub");
  const runToastEl = document.getElementById("run-toast");
  const runCardsEl = document.getElementById("run-cards");
  const runCardsRowEl = document.getElementById("run-cards-row");
  const runEventHintEl = document.getElementById("run-event-hint");
  const runResultEl = document.getElementById("run-result");
  const runResultTitleEl = document.getElementById("run-result-title");
  const runResultSubEl = document.getElementById("run-result-sub");
  const runResultGridEl = document.getElementById("run-result-grid");
  const runResultLootEl = document.getElementById("run-result-loot");
  const runResultRecordEl = document.getElementById("run-result-record");
  const runAgainBtn = document.getElementById("run-again");
  const runLeaveBtn = document.getElementById("run-leave");

  function runAreas() {
    return runInfo && Array.isArray(runInfo.areas) && runInfo.areas.length ? runInfo.areas : RUN_FALLBACK_AREAS;
  }
  function runArea(index) {
    const list = runAreas();
    return list[Math.max(0, Math.min(list.length - 1, index | 0))] || RUN_FALLBACK_AREAS[0];
  }
  function runFormatClock(sec) {
    const s = Math.max(0, Math.ceil(Number(sec) || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function runFormatDur(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function runPickState(id) {
    const meta = metaOf(id);
    if (!meta) return { ok: false, reason: "Unbekanntes Tier" };
    if (meta.discovery && !hasAnimal(id)) return { ok: false, reason: "Noch nicht entdeckt" };
    if (!animalById(id)) return { ok: false, reason: "Nicht gekauft" };
    if (removedIds.has(id)) return { ok: false, reason: "Entfernt" };
    if (stationOfAnimal(id)) return { ok: false, reason: "Bei der Arbeit" };
    return { ok: true, reason: "" };
  }
  function runEnsurePick() {
    if (runPick && runPickState(runPick).ok) return runPick;
    const list = manifest ? manifest.animals.filter((m) => runPickState(m.id).ok) : [];
    list.sort((a, b) => levelOf(b.id) - levelOf(a.id));
    runPick = list.length ? list[0].id : null;
    return runPick;
  }
  // Runde 46: Lieblingstier – darf auch arbeiten oder im Gehege sein, nur entfernt/fehlend nicht
  function favoriteValidId(id) {
    if (!id || !manifest) return false;
    if (!manifest.animals.some((m) => m.id === id)) return false;
    return ownedAnimals.has(id) && !removedIds.has(id);
  }
  function favoriteCompanion() {
    if (favoriteValidId(favoriteAnimal)) return favoriteAnimal;
    return runEnsurePick();
  }
  function setFavoriteAnimal(id) {
    if (id === null || id === undefined || id === "") {
      favoriteAnimal = null;
    } else if (favoriteValidId(id)) {
      favoriteAnimal = id;
    } else {
      return false;
    }
    saveProgress();
    updateWildUi();
    if (cityOpen && cityPlace === "townhall" && cityBody) renderCityPlace();
    redrawNow();
    return true;
  }
  function runJobLabel(job) {
    const j = JOBS.find((x) => x.id === job);
    return j ? j.label : job;
  }

  // Runde 48: Bonus aus angelegter Ausrüstung des Run-Tiers (P.GEAR_RUN_BONUS)
  function runGearBonus(id) {
    const out = { lootChance: 0, goldMult: 1, texts: [] };
    if (!id || typeof equippedGear !== "function") return out;
    const seen = {};
    for (const g of equippedGear(id)) {
      const def = P.GEAR_RUN_BONUS[g.id];
      if (!def || seen[g.id]) continue;
      seen[g.id] = true;
      if (def.lootChance) out.lootChance += def.lootChance;
      if (def.goldMult) out.goldMult *= def.goldMult;
      if (def.text) out.texts.push(def.text);
    }
    out.lootChance = Math.round(out.lootChance * 10000) / 10000;
    out.goldMult = Math.round(out.goldMult * 10000) / 10000;
    return out;
  }
  // Runde 48: Forschungsstand (wird vom Hof-Umbau befüllt; bis dahin neutrale Werte)
  function runResearchState() {
    try {
      if (typeof researchState !== "undefined" && researchState && typeof researchState === "object") return researchState;
    } catch (err) { /* noch nicht angelegt */ }
    return P.emptyResearch();
  }
  function runRewardCtx() {
    const path = P.runPath(run.pathId);
    const rs = runResearchState();
    const rb = P.researchBonus(rs);
    const mods = (run.build && run.build.mods) || run.mods || {};
    const gear = (run.build && run.build.gearBonus) || run.gearBonus || { lootChance: 0, goldMult: 1 };
    const goldMult = P.runGoldMult({
      pathId: run.pathId,
      researchGold: Math.max(0, Math.floor(Number(rs.gold) || 0)),
      animalGoldMult: mods.goldMult || 1,
      gearGoldMult: gear.goldMult || 1,
    });
    return {
      lootBonus: (path.lootBonus || 0) + (rb.lootChance || 0) + (mods.extraLootChance || 0) + (gear.lootChance || 0),
      goldMult,
      eliteLootBonus: mods.eliteLootBonus || 0,
      researchGems: Math.max(0, Math.floor(Number(rs.gems) || 0)),
      path,
    };
  }

  // Alle Werte des Tieres werden hier abgeleitet: Attribute, Job, Gear, Tier-Level & Spezialität.
  function runBuild(id) {
    const meta = metaOf(id);
    if (!meta) return null;
    const st = statsOf(id);
    const job = jobOf(id);
    const jobLabel = runJobLabel(job);
    const rank = levelOf(id);
    const xp = animalXpOf(id);
    const xpInfo = P.animalXpInfo(xp);
    const animalLevel = xpInfo.level;
    const specialty = P.animalSpecialty(id, animalLevel);
    const mods = specialty.mods || {};
    const lvlBonus = P.animalLevelBonus(animalLevel);
    const gearBonus = runGearBonus(id);
    const maxHp = Math.round((20 + st.health) * (job === "rest" ? 1.15 : 1) * (mods.hpMult || 1) * lvlBonus.hpMult);
    let maxStamina = 2 + Math.ceil(st.stamina / 2);
    if (job === "run") maxStamina += 1;
    const rations = 1 + (job === "work" ? 1 : 0);
    const dmg = 4 + st.attack;
    const interval = Math.max(0.85, 1.7 - 0.07 * st.speed);
    const acc = P.runPlayerAccuracy({ speed: st.speed, animalId: id, animalLevel, bonusAim: 0 });
    // Runde 55: Fledermaus-Aura – +5 % Ausweichen für alle Runs
    const eva = P.runPlayerEvasion({ speed: st.speed, animalId: id, animalLevel, evaFlat: mods.evaFlat || 0, bonusEva: ownedAura().runEvasionBonus });
    const species = RUN_SPECIES[id] || { special: "Spezialangriff", specialDesc: "1,5× Schaden." };
    return {
      id, name: nameOf(id), meta, st, job, jobLabel, rank, xp, xpInfo, animalLevel, level: animalLevel,
      specialty, mods, lvlBonus, gearBonus,
      maxHp, maxStamina, rations, dmg, interval, acc, eva,
      special: Object.assign({}, species, { passive: specialty.text }),
    };
  }
  function runTravelDuration() {
    let d = Math.max(1.2, 2.6 - 0.12 * (run.st ? run.st.speed : 5));
    if (run.job === "run") d *= 0.85;
    const mods = (run.build && run.build.mods) || run.mods || {};
    if (mods.travelMult) d *= mods.travelMult;
    return d;
  }

  function runResName(key) {
    if (key === "stein") return "Stein";
    if (key === "holz") return "Holz";
    if (key === "erz") return "Erz";
    const pr = prodDefs.find((p) => p.id === key);
    return pr ? pr.name : key;
  }
  function runBagCount() {
    let n = 0;
    for (const k of Object.keys(run.bag.res)) n += run.bag.res[k] || 0;
    return n;
  }
  function addRunLoot(key, n) {
    const count = Math.max(0, n | 0);
    if (!count) return;
    run.bag.res[key] = (run.bag.res[key] || 0) + count;
  }
  // Runde 47: Kristalle liegen getrennt von den Rohstoffen (bag.crystals, nie bag.res)
  function addRunCrystal(kind, n) {
    const count = Math.max(0, n | 0);
    if (!count) return;
    if (!run.bag.crystals) run.bag.crystals = emptyRunCrystals();
    if (!(kind in run.bag.crystals)) return;
    run.bag.crystals[kind] += count;
    if (!run.crystalDrops) run.crystalDrops = emptyRunCrystals();
    run.crystalDrops[kind] = (run.crystalDrops[kind] || 0) + count;
  }
  function runRawName(key) {
    return runResName(key);
  }
  // Runde 48: Beute kommt nur noch aus dem Gebiets-Pool (Tier-Produkte, keine Rohstoffe, keine Eier)
  function pickRunLootKey(areaId) {
    const list = P.runAreaLoot(areaId || runArea(run.areaIndex).id);
    const table = list.length ? list : ["stock", "wolle"];
    return table[Math.floor(Math.random() * table.length) % table.length];
  }

  function runToast(text) {
    if (!runToastEl) return;
    runToastEl.textContent = text;
    runToastEl.classList.add("is-on");
    runToastT = 2.6;
  }
  function showRunAnnounce(title, sub) {
    if (!runAnnounceEl) return;
    runAnnounceTitleEl.textContent = title;
    runAnnounceSubEl.textContent = sub || "";
    runAnnounceEl.hidden = false;
    runAnnounceT = 1.7;
  }
  function hideRunAnnounce() {
    if (runAnnounceEl) runAnnounceEl.hidden = true;
    runAnnounceT = 0;
  }
  function hideRunToast() {
    if (runToastEl) runToastEl.classList.remove("is-on");
    runToastT = 0;
  }

  // Die sechs Sprechblasen-Symbole aus Runde 28 als Wunsch- und Ereignisbilder
  function drawRunSymbol(canvas, symIdx) {
    if (!canvas) return;
    const sym = RUN_SYMBOLS[symIdx] || RUN_SYMBOLS[0];
    if (canvas.width !== 22) canvas.width = 22;
    if (canvas.height !== 22) canvas.height = 22;
    const g = canvas.getContext("2d");
    if (!g) return;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 22, 22);
    const rows = sym.rows || [];
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === ".") continue;
        g.fillStyle = sym.pal[ch] || "#ffffff";
        g.fillRect(x * 2, y * 2, 2, 2);
      }
    }
  }

  /* ---------- Runde 41: Brunnenwiese (Y-Kreuzung) als 2,5D-Hub ---------- */
  const meadowUi = document.getElementById("meadow-ui");
  const meadowHomeTopBtn = document.getElementById("meadow-home-top");
  const meadowWestBtn = document.getElementById("meadow-west");
  const meadowEastBtn = document.getElementById("meadow-east");
  const meadowNorthBtn = document.getElementById("meadow-north");
  const meadowSouthBtn = document.getElementById("meadow-south");
  const meadowFishEl = document.getElementById("meadow-fish");
  const meadowFishNoteEl = document.getElementById("meadow-fish-note");
  const meadowTipEl = document.getElementById("meadow-tip");
  const meadowFishBtn = document.getElementById("meadow-fish-btn");
  const meadowFishLabel = document.getElementById("meadow-fish-label");

  function meadowFishVisible() { return meadowClock >= MEADOW_FISH_DELAY; }
  function updateMeadowUi() {
    if (!meadowUi) return;
    const fish = meadowFishVisible();
    if (meadowFishEl) meadowFishEl.textContent = fish ? "4 Fische" : "still";
    // Runde 55: Angeln am Brunnen ist jetzt spielbar
    if (meadowFishNoteEl) {
      if (fishBusy) meadowFishNoteEl.textContent = "Die Angel liegt im Brunnen … gleich zappelt etwas!";
      else if (hasAnimal("otter")) meadowFishNoteEl.textContent = "Fische schwimmen im Brunnen! Dein Otter holt bei jedem Fang +1 Ware extra.";
      else if (fish) meadowFishNoteEl.textContent = "Fische schwimmen im Brunnen! Klicke auf „Angeln“ und versuche dein Glück.";
      else meadowFishNoteEl.textContent = "Nach einer Weile zeigen sich Fische im Brunnen. Setz dich ans Wasser und angle.";
    }
    if (meadowTipEl) {
      meadowTipEl.textContent = meadowHint || (fishBusy
        ? "Geduld … die Angel ist ausgeworfen."
        : fish
          ? "Fische zeigen sich im Brunnen! Klicke auf „Angeln“."
          : "Ein stiller Ort zum Durchatmen. Nach etwa " + MEADOW_FISH_DELAY + " Sekunden zeigen sich Fische im Brunnen.");
    }
    if (meadowNorthBtn) meadowNorthBtn.classList.add("is-locked");
    if (meadowSouthBtn) meadowSouthBtn.classList.add("is-locked");
  }

  /* ---------- Runde 55: Angeln am Brunnen (Brunnenwiese) ---------- */
  function setMeadowFishUi() {
    if (meadowFishBtn) {
      meadowFishBtn.disabled = fishBusy;
      meadowFishBtn.classList.toggle("is-busy", fishBusy);
    }
    if (meadowFishLabel) meadowFishLabel.textContent = fishBusy ? "Warten …" : "Angeln";
  }
  function finishFishing() {
    fishBusy = false;
    fishCatches += 1;
    const aura = ownedAura();
    const extra = aura.fishingExtra || 0;
    const pool = ["stock", "wolle", "moos", "feder", "fundstueck"];
    const goods = {};
    for (let i = 0; i < 1 + extra; i++) {
      const key = pool[Math.floor(Math.random() * pool.length) % pool.length];
      goods[key] = (goods[key] || 0) + 1;
    }
    addGoodsToStock(goods);
    const gainText = (typeof goodsText === "function" && goodsText(goods)) || "1 Ware";
    let msg = "Fang " + fishCatches + ": +" + gainText + (extra > 0 ? " (Otter-Bonus +1)" : "");
    const foundNames = [];
    for (const found of P.discoveryUnlocks("fishCatch", fishCatches)) {
      if (discoverAnimal(found, "Angeln")) foundNames.push(metaOf(found).name);
    }
    if (foundNames.length) msg += " – " + foundNames.join(" & ") + " entdeckt!";
    saveProgress();
    meadowHint = msg;
    meadowHintT = 5;
    setMeadowFishUi();
    updateMeadowUi();
    updatePurse(false);
    redrawNow();
    return { catches: fishCatches, goods, discovered: foundNames };
  }
  function startFishing() {
    if (fishBusy || sceneMode !== "meadow") return false;
    fishBusy = true;
    meadowHint = "";
    meadowHintT = 0;
    setMeadowFishUi();
    updateMeadowUi();
    redrawNow();
    window.clearTimeout(fishTimer);
    fishTimer = window.setTimeout(finishFishing, 2400);
    return true;
  }
  function meadowFutureHint() {
    meadowHint = "Dieser Weg ist noch gesperrt – hier entsteht später ein neues Gebiet.";
    meadowHintT = 3.2;
    updateMeadowUi();
    redrawNow();
  }
  function closeSceneOverlays() {
    if (houseOpen) closeHouseMenu(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) { petOpen = false; petModal.hidden = true; currentPetId = null; }
    if (debugOpen) { debugOpen = false; debugModal.hidden = true; }
    if (workOpen) closeWorkSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (penOpen) closePenSilent();
    if (decoOpen) { decoOpen = false; if (decoModal) decoModal.hidden = true; }
    closeWildPicker();
  }
  function activateOutdoorScene(mode) {
    closeWildPicker();
    sceneMode = mode;
    syncMusicArea();
    hoveredId = null; hoveredHare = null; shedHovered = false; houseHovered = false;
    gateHovered = false; cityGateHovered = false; wildGateHovered = false;
    meadowSignHover = null; angelnHovered = false; frogHoverIdx = -1;
    dragGesture = null;
    canvas.style.cursor = "default";
    if (areaUi) areaUi.hidden = true;
    if (cityUi) cityUi.hidden = true;
    if (travelEl) travelEl.hidden = true;
    if (wildUi) wildUi.hidden = mode !== "wild";
    if (meadowUi) meadowUi.hidden = mode !== "meadow";
    if (hubTitle) hubTitle.textContent = mode === "wild" ? "Wildfahrtlichtung – Lager am Waldrand" : "Brunnenwiese – am Brunnen";
    updatePurse(false);
    if (mode === "wild") updateWildUi(); else updateMeadowUi();
    syncBodyLock();
    redrawNow();
  }
  function enterMeadow() {
    if (!ready) return false;
    meadowHint = ""; meadowHintT = 0;
    closeSceneOverlays();
    activateOutdoorScene("meadow");
    return true;
  }
  function leaveMeadow() {
    if (sceneMode !== "meadow") return false;
    meadowHint = ""; meadowHintT = 0;
    meadowSignHover = null; angelnHovered = false; frogHoverIdx = -1;
    sceneMode = "farm";
    hoveredId = null; hoveredHare = null; shedHovered = false; houseHovered = false;
    gateHovered = false; cityGateHovered = false; wildGateHovered = false; dragGesture = null;
    canvas.style.cursor = "default";
    if (meadowUi) meadowUi.hidden = true;
    if (wildUi) wildUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
    if (hubTitle) hubTitle.textContent = "Der Hof – animiert";
    syncMusicArea();
    updatePurse(false);
    syncBodyLock();
    redrawNow();
    return true;
  }
  if (meadowHomeTopBtn) meadowHomeTopBtn.addEventListener("click", leaveMeadow);
  if (meadowWestBtn) meadowWestBtn.addEventListener("click", leaveMeadow);
  if (meadowEastBtn) meadowEastBtn.addEventListener("click", () => enterWild());
  if (meadowNorthBtn) meadowNorthBtn.addEventListener("click", meadowFutureHint);
  if (meadowSouthBtn) meadowSouthBtn.addEventListener("click", meadowFutureHint);
  if (meadowFishBtn) meadowFishBtn.addEventListener("click", () => { startFishing(); });
  // Runde 45: Wegweiser-Texte nur bei Hover/Fokus/Tippen anzeigen (kein Dauertext)
  function bindMeadowSignHover(btn, dir) {
    if (!btn) return;
    const on = () => { meadowSignHover = dir; angelnHovered = false; frogHoverIdx = -1; if (sceneMode === "meadow") redrawNow(); };
    const off = () => { if (meadowSignHover === dir) { meadowSignHover = null; if (sceneMode === "meadow") redrawNow(); } };
    btn.addEventListener("pointerenter", on);
    btn.addEventListener("pointerleave", off);
    btn.addEventListener("focus", on);
    btn.addEventListener("blur", off);
  }
  bindMeadowSignHover(meadowWestBtn, "west");
  bindMeadowSignHover(meadowEastBtn, "east");
  bindMeadowSignHover(meadowNorthBtn, "north");
  bindMeadowSignHover(meadowSouthBtn, "south");

  function meadowSnapshot() {
    return {
      mode: sceneMode, uiHidden: !meadowUi || meadowUi.hidden,
      fishVisible: meadowFishVisible(), fishClock: Math.round(meadowClock * 10) / 10,
      fishDelay: MEADOW_FISH_DELAY, fishChip: meadowFishEl ? meadowFishEl.textContent : "",
      tip: meadowTipEl ? meadowTipEl.textContent : "", fishNote: meadowFishNoteEl ? meadowFishNoteEl.textContent : "",
      northLocked: !!meadowNorthBtn && meadowNorthBtn.classList.contains("is-locked"),
      southLocked: !!meadowSouthBtn && meadowSouthBtn.classList.contains("is-locked"),
    };
  }

  /* ---------- Runde 41: Wildfahrtlichtung als 2,5D-Hub ---------- */
  const wildUi = document.getElementById("wild-ui");
  const wildHomeTopBtn = document.getElementById("wild-home-top");
  const wildHomeSite = document.getElementById("wild-home");
  const wildPickBtn = document.getElementById("wild-pick");
  const wildStartBtn = document.getElementById("wild-start");
  const wildPickSub = document.getElementById("wild-pick-sub");
  const wildStartSub = document.getElementById("wild-start-sub");
  const wildRenownEl = document.getElementById("wild-renown");
  const wildToursEl = document.getElementById("wild-tours");
  const wildWinsEl = document.getElementById("wild-wins");
  const wildBestEl = document.getElementById("wild-best"); // Runde 48: Bestzeit-Chip entfällt – Zugriff bleibt null-sicher
  // Runde 47/48: Rekord-Chips (Template wird vom Lead ergänzt; Zugriffe null-sicher)
  const wildRoundEl = document.getElementById("wild-round");
  const wildCrystalsEl = document.getElementById("wild-crystals");
  const wildTipEl = document.getElementById("wild-tip");
  const wildPetbar = document.getElementById("wild-petbar");
  const wildPickerEl = document.getElementById("wild-picker");
  // Runde 48: Run-Vorbereitung (Pfad + Tier + Boss-Vorschau) statt Sofortstart
  const prepPathsEl = document.getElementById("prep-paths");
  const prepAnimalsEl = document.getElementById("prep-animals");
  const prepBossEl = document.getElementById("prep-boss");
  const prepNoteEl = document.getElementById("prep-note");
  const prepStartBtn = document.getElementById("prep-start");
  const prepCloseBtn = document.getElementById("prep-close");
  let wildPickerOpen = false;
  let runPathPick = "daemmer";

  function runPathPickSafe() {
    const kills = runRecord.bossKills || 0;
    if (!P.runPathUnlocked(runPathPick, kills)) runPathPick = "daemmer";
    return runPathPick;
  }
  function runPctText(v, cap) {
    const m = Math.max(0, Number(v) || 0);
    const c = cap == null ? 1 : cap;
    return Math.round(Math.min(m, c) * 100) + " %";
  }

  function renderRunPrep() {
    if (!manifest) return;
    runPathPickSafe();
    const keepScroll = wildPickerEl ? wildPickerEl.scrollTop : 0;
    const kills = runRecord.bossKills || 0;
    const pick = runEnsurePick();
    const b = pick ? runBuild(pick) : null;
    if (prepPathsEl) {
      prepPathsEl.textContent = "";
      for (const p of P.runPathsWithState(kills)) {
        const btn = el("button", "prep-path" + (p.id === runPathPick ? " is-selected" : "") + (p.unlocked ? "" : " is-locked"));
        btn.type = "button";
        btn.dataset.path = p.id;
        btn.disabled = !p.unlocked;
        btn.setAttribute("aria-pressed", p.id === runPathPick ? "true" : "false");
        const title = el("b");
        title.append(document.createTextNode(p.name + " "));
        title.append(el("small", null, "Grad " + p.grade));
        btn.append(title);
        btn.append(el("span", "prep-path__meta", "Start: Gegnerstufe " + p.startLevel + " · Gold ×" + String(p.goldMult).replace(".", ",") + (p.lootBonus > 0 ? " · Beute +" + Math.round(p.lootBonus * 100) + " %" : "") + (p.gemBonus > 0 ? " · Boss +" + p.gemBonus + " ◆" : "")));
        btn.append(el("span", "prep-path__order", p.orderText));
        btn.append(el("span", "prep-path__desc", p.desc));
        if (!p.unlocked) btn.append(el("em", null, "Gesperrt – besiege " + p.unlockBosses + " Boss" + (p.unlockBosses === 1 ? "" : "e") + " (" + Math.min(kills, p.unlockBosses) + "/" + p.unlockBosses + ")"));
        else if (p.id === runPathPick) btn.append(el("em", "prep-path__on", "Gewählt"));
        btn.addEventListener("click", () => {
          if (!p.unlocked) return;
          runPathPick = p.id;
          renderRunPrep();
          updateWildUi();
        });
        prepPathsEl.append(btn);
      }
    }
    if (prepAnimalsEl) {
      prepAnimalsEl.textContent = "";
      for (const m of visibleAnimals()) {
        const state = runPickState(m.id);
        const card = runBuild(m.id);
        const btn = el("button", "run-pick prep-animal" + (m.id === pick ? " is-selected is-on" : ""));
        btn.type = "button";
        btn.dataset.animal = m.id;
        btn.disabled = !state.ok;
        btn.setAttribute("aria-pressed", m.id === pick ? "true" : "false");
        const prepFace = document.createElement("img");
        prepFace.className = "portrait-mini prep-animal__face";
        prepFace.src = portraitUrl(m.id);
        prepFace.alt = "";
        prepFace.width = 32;
        prepFace.height = 32;
        const nameRow = el("b", "prep-animal__name");
        nameRow.append(prepFace, document.createTextNode(nameOf(m.id)));
        nameRow.append(el("small", null, "Level " + (card ? card.animalLevel : 1) + " · Rang " + (card ? card.rank : 1)));
        btn.append(nameRow);
        if (m.passive) btn.append(el("span", "prep-animal__passive", "Passiv „" + m.passive.name + "“: " + m.passive.text));
        if (card) {
          btn.append(el("span", null, "ANG " + card.st.attack + " · VER " + card.st.defense + " · LEB " + card.st.health + " · TEM " + card.st.speed + " · AUS " + card.st.stamina));
          btn.append(el("span", null, "Genauigkeit " + runPctText(card.acc, 0.98) + " · Ausweichen " + runPctText(card.eva) + (card.mods.startShield ? " · " + card.mods.startShield + " Schild" : "")));
          btn.append(el("span", "prep-animal__spec", "Spezial: " + card.special.special + " – " + card.special.specialDesc));
          btn.append(el("span", "prep-animal__spec", "Spezialität " + card.specialty.name + " (Stufe " + card.specialty.stage + "/3): " + card.specialty.text));
          if (card.specialty.next) btn.append(el("span", "prep-animal__next", "Nächste Stufe ab Level " + card.specialty.next.level + ": " + card.specialty.next.text));
          for (const t of card.gearBonus.texts) btn.append(el("span", "prep-animal__gear", "Ausrüstung: " + t));
        }
        if (!state.ok) btn.append(el("em", null, state.reason));
        btn.addEventListener("click", () => {
          if (!state.ok) return;
          runPick = m.id;
          updateWildUi();
          redrawNow();
        });
        prepAnimalsEl.append(btn);
      }
    }
    if (prepBossEl) {
      prepBossEl.textContent = "";
      const plan = P.runWavePlan(runPathPick, 1);
      const area = runArea(plan.areaIndex);
      const bossBase = RUN_ENEMIES.giant;
      prepBossEl.append(el("b", null, "Welle 1 · " + area.name + " · Gegnerstufe " + plan.enemyLevel));
      prepBossEl.append(el("span", null, "Boss: " + plan.bossName + " – " + (bossBase ? bossBase.note : "")));
      prepBossEl.append(el("span", null, "Tipp: " + (RUN_BOSS_TIPS.giant || RUN_BOSS_TIPS.default)));
      const pool = P.runAreaLoot(area.id).map((k) => runResName(k)).join(", ");
      prepBossEl.append(el("span", "prep-boss__pool", "Beute in diesem Gebiet: " + pool + " · dazu Gold, Ruhm und Kristalle."));
    }
    const path = P.runPath(runPathPick);
    if (prepNoteEl) {
      if (!b) prepNoteEl.textContent = "Kein Tier frei – kaufe ein Tier im Tierladen in Moosstadt oder hole es aus einem Rohstoffgebiet zurück.";
      else {
        let note = runPathPick === "daemmer" ? "Wähle Pfad und Tier, dann starte den Run. Eintritt frei, das Tier bleibt unverletzt." : "Gewählt: " + path.name + " (Grad " + path.grade + "). Eintritt frei, das Tier bleibt unverletzt.";
        if (b.gearBonus.texts.length) note += " Bonus: " + b.gearBonus.texts.join(" ");
        prepNoteEl.textContent = note;
      }
    }
    if (prepStartBtn) {
      prepStartBtn.disabled = !b;
      prepStartBtn.textContent = b ? "Run starten · " + path.name : "Run starten";
      prepStartBtn.title = b ? "Mit " + b.name + " auf dem " + path.name + " starten" : "Kein Tier frei";
    }
    if (wildPickerEl) wildPickerEl.scrollTop = keepScroll;
  }

  function openWildPicker() {
    runPathPickSafe();
    wildPickerOpen = true;
    if (wildPickerEl) wildPickerEl.hidden = false;
    renderRunPrep();
    if (wildPickerEl) wildPickerEl.scrollTop = 0;
  }

  function closeWildPicker() {
    wildPickerOpen = false;
    if (wildPickerEl) wildPickerEl.hidden = true;
  }

  function updateWildUi() {
    if (!wildUi) return;
    const pick = runEnsurePick();
    const b = pick ? runBuild(pick) : null;
    // Runde 46: Am Feuer steht das Lieblingstier (Fallback: Run-Pick)
    const compId = favoriteCompanion();
    const comp = compId ? runBuild(compId) : null;
    const compIsFav = !!compId && compId === favoriteAnimal && favoriteValidId(compId);
    if (wildRenownEl) wildRenownEl.textContent = String(runRecord.renown);
    if (wildToursEl) wildToursEl.textContent = String(runRecord.runs);
    if (wildWinsEl) wildWinsEl.textContent = String(runRecord.bossKills || 0);
    if (wildBestEl) wildBestEl.textContent = runRecord.bestTime > 0 ? runFormatDur(runRecord.bestTime) : "–";
    if (wildRoundEl) wildRoundEl.textContent = runRecord.bestWave > 0 ? String(runRecord.bestWave) : "–";
    if (wildCrystalsEl) wildCrystalsEl.textContent = String(runRecord.crystals || 0);
    if (wildPickSub) wildPickSub.textContent = b ? b.name + " · Level " + b.animalLevel : "kein Tier frei";
    if (wildStartSub) wildStartSub.textContent = b ? "Eintritt frei · " + b.special.special : "kein Tier frei";
    if (wildPickBtn) wildPickBtn.classList.toggle("is-locked", !b);
    if (wildStartBtn) wildStartBtn.classList.toggle("is-locked", !b);
    if (wildTipEl) wildTipEl.textContent = b
      ? "Abendglocke 4:00 · jeder 5. Kampf ist ein Boss · +75 s pro Boss · Gegnerstufe steigt · Pfade durch Bosse freischalten · Kristalle sammeln." + (compIsFav ? " Dein Lieblingstier (" + nameOf(compId) + ") wartet am Feuer." : " Tipp: Im Rathaus kannst du dein Lieblingstier wählen – es wartet dann am Feuer.")
      : "Kein Tier frei – kaufe ein Tier im Tierladen in Moosstadt oder hole es aus einem Rohstoffgebiet zurück.";
    if (wildPetbar) {
      wildPetbar.textContent = "";
      if (comp) {
        wildPetbar.append(el("b", null, (compIsFav ? "Lieblingstier am Feuer: " : "Am Feuer: ") + comp.name), el("span", null, "Level " + comp.animalLevel + " · " + comp.jobLabel));
        wildPetbar.append(el("span", null, "Leben " + comp.maxHp + " · Schaden " + comp.dmg + " · Ausdauer " + comp.maxStamina + " · Rationen " + comp.rations + " · Genauigkeit " + runPctText(comp.acc, 0.98) + " · Ausweichen " + runPctText(comp.eva)));
        wildPetbar.append(el("span", "wild-petbar__special", "Spezial: " + comp.special.special + " – " + comp.special.specialDesc + " · Spezialität " + comp.specialty.name + " (Stufe " + comp.specialty.stage + "/3): " + comp.specialty.text + (comp.specialty.next ? " · Nächstes ab Level " + comp.specialty.next.level + ": " + comp.specialty.next.text : "")));
        if (b && comp.id !== b.id) wildPetbar.append(el("span", null, "Startet in den Run: " + b.name + " (Level " + b.animalLevel + ")"));
      } else {
        wildPetbar.append(el("b", null, "Wildfahrtlichtung"), el("span", null, "Hier wählst du dein Tier und startest den Run in die Wildnis."));
      }
    }
    if (wildPickerOpen) renderRunPrep();
  }

  function enterWild() {
    if (!ready) return false;
    closeSceneOverlays();
    wildSignHover = null;
    activateOutdoorScene("wild");
    return true;
  }

  function leaveWild() {
    if (sceneMode !== "wild") return false;
    wildSignHover = null;
    enterMeadow();
    return true;
  }

  // Runde 46: Schilder-Texte nur bei Hover/Fokus/Tippen anzeigen (kein Dauertext)
  function bindWildSignHover(btn, dir) {
    if (!btn) return;
    const on = () => { wildSignHover = dir; if (sceneMode === "wild") redrawNow(); };
    const off = () => { if (wildSignHover === dir) { wildSignHover = null; if (sceneMode === "wild") redrawNow(); } };
    btn.addEventListener("pointerenter", on);
    btn.addEventListener("pointerleave", off);
    btn.addEventListener("focus", on);
    btn.addEventListener("blur", off);
  }
  bindWildSignHover(wildHomeSite, "home");
  bindWildSignHover(wildPickBtn, "pick");
  bindWildSignHover(wildStartBtn, "start");
  if (wildHomeTopBtn) wildHomeTopBtn.addEventListener("click", leaveWild);
  if (wildHomeSite) wildHomeSite.addEventListener("click", leaveWild);
  if (wildPickBtn) wildPickBtn.addEventListener("click", () => {
    if (wildPickerOpen) closeWildPicker(); else openWildPicker();
  });
  // Runde 48: „Run starten“ öffnet die Run-Vorbereitung (Pfad, Tier, Boss-Tipp) statt sofort zu starten.
  if (wildStartBtn) wildStartBtn.addEventListener("click", () => {
    const pick = runEnsurePick();
    if (!pick) { updateWildUi(); return; }
    openWildPicker();
  });
  if (prepCloseBtn) prepCloseBtn.addEventListener("click", closeWildPicker);
  if (prepStartBtn) prepStartBtn.addEventListener("click", () => {
    if (prepStartBtn.disabled) return;
    const pick = runEnsurePick();
    if (!pick) return;
    startRun(pick, runPathPickSafe());
  });

  function wildSnapshot() {
    return {
      mode: sceneMode, uiHidden: !!wildUi && wildUi.hidden, pickerOpen: wildPickerOpen,
      pick: runEnsurePick(), pickSub: wildPickSub ? wildPickSub.textContent : "",
      startSub: wildStartSub ? wildStartSub.textContent : "",
      renown: wildRenownEl ? wildRenownEl.textContent : "", tours: wildToursEl ? wildToursEl.textContent : "",
      wins: wildWinsEl ? wildWinsEl.textContent : "", best: wildBestEl ? wildBestEl.textContent : "",
      round: wildRoundEl ? wildRoundEl.textContent : "", crystals: wildCrystalsEl ? wildCrystalsEl.textContent : "",
      bossKills: runRecord.bossKills || 0,
      paths: P.runPathsWithState(runRecord.bossKills || 0).map((p) => ({ id: p.id, name: p.name, unlocked: p.unlocked, remaining: p.remaining })),
      pathPick: runPathPick,
      tip: wildTipEl ? wildTipEl.textContent : "", petbar: wildPetbar ? wildPetbar.textContent : "",
      cards: prepAnimalsEl ? prepAnimalsEl.children.length : 0,
      pathCards: prepPathsEl ? prepPathsEl.children.length : 0,
      bossPreview: prepBossEl ? prepBossEl.textContent : "",
      startDisabled: !!(prepStartBtn && prepStartBtn.disabled),
      hoverGate: wildGateHovered,
      favorite: favoriteValidId(favoriteAnimal) ? favoriteAnimal : null,
      petName: favoriteCompanion(),
      hover: wildHoverSignSnapshot(),
    };
  }

  function runCloseOtherModals() {
    closeWildPicker();
    if (houseOpen) closeHouseMenu(true);
    if (modalOpen) closeBookSilent();
    if (petOpen) closePet();
    if (debugOpen) closeDebug();
    if (workOpen) closeWorkSilent();
    if (mailOpen) closeMail(true);
    if (feedOpen) closeFeed(true);
    if (storageOpen) closeStorage(true);
    if (penOpen) closePenSilent();
    if (decoOpen) { decoOpen = false; if (decoModal) decoModal.hidden = true; }
  }

  function startRun(id, pathId) {
    if (!ready || !manifest) return { ok: false, reason: "not-ready" };
    if (run.active && run.phase !== "result") return { ok: false, reason: "running" };
    const pick = id || runPick;
    const state = runPickState(pick);
    if (!state.ok) return { ok: false, reason: state.reason || "unavailable" };
    if (gold < RUN_ENTRY_COST) return { ok: false, reason: "poor" };
    const b = runBuild(pick);
    if (!b) return { ok: false, reason: "unknown" };
    // Runde 48: Pfad = Schwierigkeitsgrad. Ohne Angabe Dämmerpfad; gesperrt/unbekannt → Dämmerpfad.
    let path = P.runPath("daemmer");
    if (pathId) {
      const wanted = P.runPath(pathId);
      if (wanted.id === pathId && P.runPathUnlocked(wanted.id, runRecord.bossKills || 0)) path = wanted;
    }
    // Rückkehrziel nur beim ersten Start merken; „Nochmal“ bleibt im Run.
    if (sceneMode !== "run") {
      runReturn = {
        scene: sceneMode === "wild" ? "wild" : sceneMode === "city" || sceneMode === "outside" ? sceneMode : "farm",
        place: cityOpen && cityPlace ? cityPlace : "arena",
      };
    }
    runCloseOtherModals();
    if (cityOpen) closeCityPlace(true);
    if (cityUi) cityUi.hidden = true;
    if (wildUi) wildUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
    if (areaUi) areaUi.hidden = true;
    if (travelEl) travelEl.hidden = true;
    if (travelEl) travelEl.hidden = true;
    if (layoutPanel) layoutPanel.hidden = true;
    if (layoutOpenBtn) layoutOpenBtn.classList.remove("is-on");
    if (layoutEdit) layoutEdit.open = false;
    if (settingsPanel) { settingsPanel.hidden = true; if (settingsOpenBtn) settingsOpenBtn.setAttribute("aria-expanded", "false"); }
    if (RUN_ENTRY_COST > 0) { gold -= RUN_ENTRY_COST; updatePurse(true); saveProgress(); }
    runRecord.runs += 1;
    if ((runRecord.bestWave || 0) < 1) runRecord.bestWave = 1;
    saveRunRecord();
    // Zustand zurücksetzen
    run.active = true;
    run.phase = "init";
    run.outcome = "";
    run.animalId = pick;
    run.name = b.name;
    run.meta = b.meta;
    run.st = b.st;
    run.job = b.job;
    run.jobLabel = b.jobLabel;
    run.level = b.animalLevel;
    run.rank = b.rank;
    run.build = b;
    run.mods = b.mods || {};
    run.specialty = b.specialty;
    run.lvlBonus = b.lvlBonus;
    // Runde 55: Wolf-Aura – +8 % Schaden in allen Runs
    run.dmgMult = (b.lvlBonus.dmgMult || 1) * (b.mods.dmgMult || 1) * ownedAura().runDamageDealtMult;
    run.gearBonus = b.gearBonus;
    run.acc = b.acc;
    run.eva = b.eva;
    run.maxHp = b.maxHp;
    run.hp = b.maxHp;
    run.maxStamina = b.maxStamina;
    run.stamina = b.maxStamina;
    run.rations = b.rations;
    run.shield = 0;
    run.attackBonus = 0;
    run.haste = false;
    run.hasteNext = false;
    run.timeLeft = RUN_TIME_LIMIT;
    run.elapsed = 0;
    run.animT = 0;
    run.phaseT = 0;
    run.node = 0;
    run.areaIndex = 0;
    run.pendingNext = 0;
    run.nextNode = 0;
    run.pathId = path.id;
    run.path = path;
    run.wave = 1;
    run.round = 1;
    run.enemyLevel = P.runEnemyLevel(path.id, 1);
    run.variant = P.runRoundVariant(1);
    run.bossesDefeated = 0;
    run.firstAreaWon = {};
    run.crystalDrops = emptyRunCrystals();
    run.bossBonusGems = 0;
    run.bossGemGain = 0;
    run.animalXp = 0;
    run.animalXpResult = null;
    run.fightInWave = 1;
    run.playerX = RUN_PLAYER_X;
    run.wishSym = Math.floor(Math.random() * RUN_SYMBOLS.length) % RUN_SYMBOLS.length;
    run.choices = [];
    run.eventT = 0;
    run.specialCd = 0;
    run.attackAnim = 0;
    run.specialAnim = 0;
    run.hurtT = 0;
    run.autoRationCd = 0;
    run.hudT = 0;
    run.enemy = null;
    run.bag = { res: {}, gems: 0, gold: 0, crystals: emptyRunCrystals() };
    run.defeated = 0;
    run.renownEarned = 0;
    run.banked = null;
    run.eggReward = null;
    run.particles = [];
    run.fx = [];
    run.popups = [];
    run.bt = null;
    run.returnScene = runReturn.scene;
    run.returnCityPlace = runReturn.place;
    sceneMode = "run";
    stageEl.classList.add("stage--run");
    if (runUiEl) runUiEl.hidden = false;
    if (runResultEl) runResultEl.hidden = true;
    if (runCardsEl) runCardsEl.hidden = true;
    if (runEnemyEl) runEnemyEl.hidden = true;
    hideRunAnnounce();
    hideRunToast();
    if (hubTitle) hubTitle.textContent = "Wildpfad – unterwegs in der Wildnis";
    syncMusicArea();
    syncBodyLock();
    goToRunNode(0);
    updateRunHud(true);
    drawScene();
    redrawNow();
    return { ok: true };
  }

  // Runde 48: Knoten einer Welle: 0 Kampf 1, 1 Kampf 2, 2 Ereignis, 3 Kampf 3, 4 Kampf 4, 5 Boss.
  function goToRunNode(nodeIndex) {
    if (!run.active) return;
    if (nodeIndex >= RUN_WAVE_NODE_COUNT) { beginNextWave(); return; }
    run.node = nodeIndex;
    const plan = P.runWavePlan(run.pathId, run.wave);
    run.areaIndex = plan.areaIndex;
    run.variant = plan.variant;
    run.enemyLevel = plan.enemyLevel;
    run.fightInWave = runWaveFightNumber(nodeIndex);
    const kind = runNodeKind(nodeIndex);
    if (kind === "fight" && nodeIndex === 0) {
      // Neues Gebiet/neue Welle: kurze Reise, dann erster Kampf
      run.phase = "travel";
      run.phaseT = 0;
      run.nextNode = 0;
      run.travelDur = runTravelDuration();
      run.playerX = 32;
      run.enemy = null;
      run.bt = null;
      if (runCardsEl) runCardsEl.hidden = true;
      if (runEnemyEl) runEnemyEl.hidden = true;
      initRunParticles(run.areaIndex);
      const area = runArea(run.areaIndex);
      showRunAnnounce("Welle " + run.wave + " · " + area.name, area.sub + " · Gegnerstufe " + run.enemyLevel + " · " + run.path.name);
      return;
    }
    if (kind === "fight" || kind === "boss") { beginRunBattleAt(nodeIndex); return; }
    beginRunEvent({ kind: "event" });
  }

  // Runde 48: Nach dem Boss (Kampf 5) steigt die Gegnerstufe und die nächste Welle beginnt.
  function beginNextWave() {
    if (!run.active || run.phase === "result") return;
    run.wave = Math.min(999, (run.wave || 1) + 1);
    run.round = run.wave;
    const plan = P.runWavePlan(run.pathId, run.wave);
    run.enemyLevel = plan.enemyLevel;
    run.variant = plan.variant;
    run.areaIndex = plan.areaIndex;
    run.firstAreaWon = {};
    run.crystalDrops = emptyRunCrystals();
    run.node = 0;
    run.pendingNext = 0;
    run.nextNode = 0;
    run.enemy = null;
    run.bt = null;
    run.choices = [];
    run.eventT = 0;
    if ((runRecord.bestWave || 0) < run.wave) runRecord.bestWave = run.wave;
    saveRunRecord();
    run.phase = "travel";
    run.phaseT = 0;
    run.travelDur = runTravelDuration();
    run.playerX = 32;
    initRunParticles(run.areaIndex);
    const area = runArea(run.areaIndex);
    showRunAnnounce("Welle " + run.wave + " · " + area.name, "Gegnerstufe " + run.enemyLevel + " · +75 s Abendglocke");
    updateRunHud(true);
  }

  function buildRunEnemyVariants() {
    runEnemyVariants = {};
    if (!runEnemySheet || !runInfo || !runInfo.enemies) return;
    const cellW = runInfo.cellW || 112, cellH = runInfo.cellH || 104, frames = runInfo.frames || 8;
    for (const vk of Object.keys(RUN_ENEMY_TINTS)) {
      const byIndex = {};
      for (const id of Object.keys(runInfo.enemies)) {
        const e = runInfo.enemies[id];
        if (!e) continue;
        const idx = e.index || 0, f = e.frames || frames;
        try {
          const cv = document.createElement("canvas");
          cv.width = f * cellW;
          cv.height = cellH;
          const g = cv.getContext("2d");
          if (!g) continue;
          g.imageSmoothingEnabled = false;
          g.drawImage(runEnemySheet, idx * f * cellW, 0, f * cellW, cellH, 0, 0, f * cellW, cellH);
          g.globalCompositeOperation = "source-atop";
          g.fillStyle = RUN_ENEMY_TINTS[vk];
          g.fillRect(0, 0, cv.width, cv.height);
          byIndex[idx] = cv;
        } catch (err) { /* Variante ist optional */ }
      }
      runEnemyVariants[vk] = byIndex;
    }
  }
  function initRunParticles(areaIdx) {
    const area = runArea(areaIdx);
    const kind = area.ambient || "fireflies";
    const count = kind === "snow" ? 70 : kind === "dust" ? 46 : kind === "spores" ? 34 : 30;
    run.particles = [];
    const pushParticle = (k) => {
      const p = {
        kind: k,
        x: Math.random() * 640,
        y: Math.random() * 360,
        vx: (Math.random() - 0.5) * 14,
        vy: 0,
        size: 1 + (Math.random() < 0.25 ? 1 : 0),
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.6,
      };
      if (k === "snow") { p.vy = 26 + Math.random() * 38; p.vx = (Math.random() - 0.3) * 16; p.size = Math.random() < 0.35 ? 2 : 1; }
      else if (k === "dust") { p.vy = (Math.random() - 0.5) * 5; p.vx = (Math.random() - 0.2) * 12; }
      else if (k === "spores") { p.vy = -7 - Math.random() * 8; p.vx = (Math.random() - 0.5) * 6; }
      else { p.y = 120 + Math.random() * 190; p.vy = (Math.random() - 0.5) * 6; }
      run.particles.push(p);
    };
    for (let i = 0; i < count; i++) pushParticle(kind);
    // Runde 47: dezente Schneeflocken in allen Gebieten (Winterwelt), zusätzlich zum Gebiets-Ambient.
    if (kind !== "snow") for (let i = 0; i < 12; i++) pushParticle("snow");
  }
  function updateRunParticles(dt) {
    for (const p of run.particles) {
      if (p.kind === "fireflies") {
        p.x += (Math.sin(run.animT * p.speed + p.phase) * 7 + p.vx * 0.4) * dt;
        p.y += (Math.cos(run.animT * p.speed * 0.8 + p.phase) * 5) * dt;
      } else if (p.kind === "spores") {
        p.x += (Math.sin(run.animT * p.speed + p.phase) * 5 + p.vx) * dt;
        p.y += p.vy * dt;
        if (p.y < 60) { p.y = 360; p.x = Math.random() * 640; }
      } else if (p.kind === "snow") {
        p.x += (p.vx + Math.sin(run.animT * 1.4 + p.phase) * 10) * dt;
        p.y += p.vy * dt;
        if (p.y > 360) { p.y = -6; p.x = Math.random() * 640; }
        if (p.x < -8) p.x = 648; else if (p.x > 648) p.x = -8;
      } else {
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(run.animT + p.phase) * 2) * dt;
        if (p.x > 646) p.x = -6; else if (p.x < -6) p.x = 646;
        if (p.y < 80) p.y = 330; else if (p.y > 335) p.y = 85;
      }
    }
  }
  function spawnRunFx(x, y, col, n, opts) {
    opts = opts || {};
    const count = n || 5;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 46) * (0.45 + Math.random() * 0.75);
      run.fx.push({
        x, y,
        vx: Math.cos(a) * sp + (opts.vx || 0),
        vy: Math.sin(a) * sp - 18 + (opts.vy || 0),
        t: 0,
        life: 0.3 + Math.random() * 0.28,
        col: i % 3 === 0 ? (opts.alt || "#ffffff") : col,
        size: (opts.size || 1.5) * (Math.random() < 0.3 ? 1.5 : 1),
        grav: opts.grav != null ? opts.grav : 95,
      });
    }
    if (run.fx.length > 160) run.fx.splice(0, run.fx.length - 160);
  }
  function pushRunPopup(text, x, y, col, big) {
    if (!run.popups) run.popups = [];
    run.popups.push({ text: String(text), x, y, col: col || "#ffe07a", t: 0, life: 1.0, big: !!big });
    if (run.popups.length > 10) run.popups.splice(0, run.popups.length - 10);
  }
  function updateRunFx(dt) {
    for (const f of run.fx) {
      f.t += dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += f.grav * dt;
    }
    for (let i = run.fx.length - 1; i >= 0; i--) if (run.fx[i].t >= run.fx[i].life) run.fx.splice(i, 1);
    for (const p of run.popups) p.t += dt;
    for (let i = run.popups.length - 1; i >= 0; i--) if (run.popups[i].t >= run.popups[i].life) run.popups.splice(i, 1);
  }

  function runBaseDamage() {
    return (4 + run.st.attack + run.attackBonus) * (run.dmgMult || 1);
  }
  function runCurrentAcc(bonusAim) {
    return P.runPlayerAccuracy({ speed: run.st ? run.st.speed : 5, animalId: run.animalId, animalLevel: run.level || 1, bonusAim: bonusAim || 0 });
  }
  function runCurrentEva(bonusEva) {
    const mods = run.mods || {};
    return P.runPlayerEvasion({ speed: run.st ? run.st.speed : 5, animalId: run.animalId, animalLevel: run.level || 1, evaFlat: mods.evaFlat || 0, bonusEva: bonusEva || 0 });
  }
  function runCanSpecial() {
    return run.active && run.phase === "battle" && run.enemy && run.enemy.hp > 0 && run.specialCd <= 0 && run.stamina >= 2;
  }
  function startRunBattleCommon(def, key) {
    run.enemy = {
      key,
      def,
      name: def.name,
      hp: def.hp,
      maxHp: def.hp,
      atk: def.atk,
      armor: def.armor || 0,
      acc: def.acc != null ? def.acc : 0.8,
      eva: def.eva != null ? def.eva : 0,
      level: run.enemyLevel || 1,
      pAtk: 0.45,
      eAtk: 1.25,
      healUsed: false,
      enraged: false,
      phase2: false,
      attacks: 0,
      stun: false,
      weakenT: 0,
      attackAnim: 0,
      hurtT: 0,
      firstHit: true,
    };
    run.phase = "battle";
    run.phaseT = 0;
    run.haste = !!run.hasteNext;
    run.hasteNext = false;
    // Runde 48: Genauigkeit/Ausweichen für diesen Kampf (Haste aus der Spielwiese wirkt einmalig)
    run.acc = runCurrentAcc(run.haste ? 0.15 : 0);
    run.eva = runCurrentEva(run.haste ? 0.05 : 0);
    run.playerX = RUN_PLAYER_X;
    run.attackAnim = 0;
    run.specialAnim = 0;
    run.eventT = 0;
    run.choices = [];
    // Runde 41: Shakes-&-Fidget-Kampf – jeder Schlag läuft als eigene Sequenz
    run.popups = [];
    run.bt = { stage: "intro", t: 0, dur: RUN_BT.intro, hitDone: false, killed: false, special: false, hitAt: RUN_BT.pHit, shake: 0, round: 0 };
    if (runCardsEl) runCardsEl.hidden = true;
    if (runEnemyEl) runEnemyEl.hidden = false;
    // Runde 48: Schild zu Kampfbeginn aus der Spezialität (Schaf 4/9/14, Hund Stufe 3 +6)
    const startShield = (run.mods && run.mods.startShield) || 0;
    if (startShield > 0) run.shield = (run.shield || 0) + startShield;
    const tag = def.boss ? "Boss" : def.elite ? "Elite" : "Gegner";
    showRunAnnounce(def.name, tag + " · Stufe " + (run.enemyLevel || 1) + " · " + (def.note || "Stelle dich dem Kampf!"));
  }
  // Runde 48: Gegnerwerte der aktuellen Gegnerstufe (acc/eva aus P.RUN_ENEMY_COMBAT, Skalierung P.runScaleEnemyLevel)
  function runScaledDef(key) {
    const baseRaw = RUN_ENEMIES[key];
    if (!baseRaw) return null;
    const combat = P.RUN_ENEMY_COMBAT[key] || { acc: 0.8, eva: 0 };
    const base = Object.assign({}, baseRaw, { acc: combat.acc, eva: combat.eva });
    const def = P.runScaleEnemyLevel(base, run.enemyLevel || 1);
    if (def.boss) def.name = P.runBossName(run.wave || 1);
    return def;
  }
  function beginRunBattleAt(nodeIndex) {
    if (!run.active) return;
    const f = runWaveFightNumber(nodeIndex);
    const key = P.runWaveFoe(run.pathId, run.wave, f);
    const def = runScaledDef(key);
    if (!def) return;
    run.node = nodeIndex;
    run.fightInWave = f;
    run.enemy = null;
    startRunBattleCommon(def, key);
    updateRunHud(true);
  }

  function runCheckEnemyPhase(e) {
    if (!e || e.hp <= 0) return;
    const d = e.def;
    if (d.enrageAt && !e.enraged && e.hp <= e.maxHp * d.enrageAt) {
      e.enraged = true;
      runToast(e.name + " gerät in Raserei!");
      spawnRunFx(RUN_ENEMY_X, RUN_STAND_Y - 52, "#ff9a5a", 10, { speed: 70 });
    }
    if (d.phaseAt && !e.phase2 && e.hp <= e.maxHp * d.phaseAt) {
      e.phase2 = true;
      runToast(e.name + ": Phase 2 – Eissturm!");
      spawnRunFx(RUN_ENEMY_X, RUN_STAND_Y - 58, "#bfe8ff", 12, { speed: 75 });
    }
  }
  function runDamagePlayer(raw, opts) {
    opts = opts || {};
    if (!run.active || run.phase !== "battle") return 0;
    const e = run.enemy;
    const mods = run.mods || {};
    let dmg = raw;
    if (opts.enemyAttack && e) {
      if (e.weakenT > 0) dmg *= 0.75;
      if (e.def.stormEvery && e.phase2 && e.attacks > 0 && e.attacks % e.def.stormEvery === 0) {
        dmg *= 1.5;
        runToast("Eissturm! " + e.name + " trifft härter.");
        spawnRunFx(RUN_PLAYER_X, RUN_STAND_Y - 34, "#bfe8ff", 9, { speed: 60 });
      }
      // Runde 48: Hund-Spezialität – erster Treffer je Kampf macht 30 % weniger Schaden
      if (e.firstHit) {
        if (mods.firstHitReduce) dmg *= 1 - mods.firstHitReduce;
        e.firstHit = false;
      }
      dmg = Math.max(1, Math.round(dmg * 12 / (12 + run.st.defense)));
      // Runde 55: Schildkröten-Aura – 10 % weniger Schaden aus Angriffen
      dmg = Math.max(1, Math.round(dmg * ownedAura().runDamageTakenMult));
      // Runde 48: Moosrind-Spezialität – je Treffer 1/2/3 Schaden weniger
      if (mods.flatReduce) dmg = Math.max(1, dmg - mods.flatReduce);
    } else if (opts.ignoreDefense) {
      dmg = Math.max(1, Math.round(raw));
    } else {
      dmg = Math.max(1, Math.round(dmg * 12 / (12 + run.st.defense)));
    }
    let shield = run.shield || 0;
    let absorbed = 0;
    if (shield > 0 && dmg > 0) {
      absorbed = Math.min(shield, dmg);
      shield -= absorbed;
      dmg -= absorbed;
      run.shield = shield;
      if (absorbed > 0) spawnRunFx(RUN_PLAYER_X, RUN_STAND_Y - 36, "#9fd7ff", 5, { speed: 40 });
    }
    if (dmg > 0) {
      run.hp = Math.max(0, run.hp - dmg);
      run.hurtT = 0.26;
      spawnRunFx(RUN_PLAYER_X + 6, RUN_STAND_Y - 34, "#ff9a8a", 6, { speed: 55 });
      pushRunPopup("-" + dmg, RUN_PLAYER_X + 2, RUN_STAND_Y - 62, "#ffb0a0", dmg >= Math.max(8, run.maxHp * 0.2));
    } else if (absorbed > 0) {
      pushRunPopup("Block " + absorbed, RUN_PLAYER_X, RUN_STAND_Y - 62, "#a9dcff");
    }
    if (run.hp <= 0) finishRun("dead");
    return dmg;
  }
  function runDamageEnemy(raw, opts) {
    opts = opts || {};
    const e = run.enemy;
    if (!e || e.hp <= 0) return 0;
    const mods = run.mods || {};
    let dmg = raw;
    // Runde 48: Tiger-Spezialität (Ausführung), Ziege (Boss-Schaden), Rüstungsdurchdringung – kein Trefferwurf hier!
    if (mods.executeBonus && mods.executeBelow && e.hp < e.maxHp * mods.executeBelow) dmg *= 1 + mods.executeBonus;
    if (e.def.boss && mods.bossMult) dmg *= mods.bossMult;
    let armor = Math.max(0, (e.armor || 0) - (mods.armorPierce || 0));
    if (opts.ignoreArmor) armor = 0;
    dmg = Math.max(1, Math.round(dmg - armor));
    e.hp = Math.max(0, e.hp - dmg);
    e.hurtT = 0.24;
    spawnRunFx(RUN_ENEMY_X - 6, RUN_STAND_Y - 40, opts.col || "#ffe07a", opts.hits || 6, { speed: opts.speed || 62 });
    pushRunPopup("-" + dmg, RUN_ENEMY_X + (Math.random() * 8 - 4), RUN_STAND_Y - 60, opts.col || "#ffe07a", dmg >= 15);
    if (e.def.thorns && !opts.noThorns) {
      runDamagePlayer(e.def.thorns, { ignoreDefense: true });
      if (run.phase !== "battle") return dmg;
    }
    runCheckEnemyPhase(e);
    if (e.hp <= 0) {
      // Runde 41: Der Sieg wird erst nach der Schlag-Animation gebucht (bt.killed).
      if (run.bt) run.bt.killed = true;
      else runEnemyDefeated();
    }
    return dmg;
  }

  function useRunSpecial() {
    // Runde 41: Der Spezialknopf merkt den Schlag für den nächsten eigenen Zug vor.
    if (!run.active || run.phase !== "battle" || !run.enemy || run.enemy.hp <= 0) return false;
    if (!runCanSpecial() || !run.bt) return false;
    if (run.bt.special) return true;
    run.bt.special = true;
    const sp = run.build && run.build.special ? run.build.special.special : "Spezial";
    runToast(sp + " vorgemerkt – setzt beim nächsten Schlag ein.");
    updateRunHud(true);
    return true;
  }
  function executeRunSpecial() {
    if (!runCanSpecial()) return false;
    const e = run.enemy;
    const id = run.animalId;
    const mods = run.mods || {};
    const base = runBaseDamage();
    const spName = run.build && run.build.special ? run.build.special.special : "Spezial";
    run.stamina -= 2;
    run.specialCd = 5;
    run.specialAnim = 0.55;
    run.attackAnim = 0.3;
    const colBySpecies = {
      cow: "#f0d890", cat: "#ffb36b", dog: "#ffd36b", chicken: "#ffe9a8", sheep: "#f4f0e2", pig: "#f4a8b8",
      alpaca: "#f2d5a0", peacock: "#7fd6e8", horse: "#d9b48a", mosscow: "#a8e08a", tiger: "#ffb347", goat: "#e8d8b0",
    };
    const col = colBySpecies[id] || "#ffe07a";
    // Runde 48: Genauigkeit – GENAU EIN Wurf pro Spezialangriff.
    // Fehlschlag: Ausdauer + Kühlzeit sind weg, kein Schaden und keine Nebenwirkung.
    // Schaf (Wollschild) ist kein Angriff; Pferd Stufe 3 (specialAlwaysHit) umgeht den Wurf.
    const isBuff = id === "sheep";
    const alwaysHit = isBuff || !!mods.specialAlwaysHit;
    if (!alwaysHit) {
      const chance = P.runHitChance((run.acc || 0) + 0.15, e.eva || 0);
      if (Math.random() >= chance) {
        spawnRunFx(RUN_ENEMY_X - 10, RUN_STAND_Y - 42, "#d7e2f2", 4, { speed: 35 });
        pushRunPopup("verfehlt", RUN_ENEMY_X, RUN_STAND_Y - 62, "#d7e2f2");
        runToast(spName + " verfehlt " + e.name + "!");
        if (run.active && run.phase === "battle") updateRunHud(true);
        return true;
      }
    }
    const sm = mods.specialMult || 1; // Katze Stufe 2: Katzenkrallen +25 %
    const hit = (mult, extra) => runDamageEnemy(base * mult * sm, Object.assign({ col }, extra || {}));
    const alive = () => run.active && run.phase === "battle" && run.enemy && run.enemy.hp > 0;
    switch (id) {
      case "tiger":
        hit(2.0);
        break;
      case "horse":
        hit(0.75);
        if (alive()) hit(0.75, { noThorns: true });
        break;
      case "cat":
        for (let i = 0; i < 3; i++) {
          if (!alive()) break;
          hit(0.45, { noThorns: i > 0, hits: 4 });
        }
        break;
      case "chicken":
        for (let i = 0; i < 3; i++) {
          if (!alive()) break;
          hit(0.4, { noThorns: i > 0, hits: 4 });
        }
        break;
      case "dog":
        hit(1.3);
        if (alive()) { run.enemy.stun = true; runToast(e.name + " ist eingeschüchtert und setzt einmal aus!"); }
        break;
      case "cow": {
        hit(1.5);
        if (run.phase === "battle") {
          const healed = runHealFrac(0.10);
          if (healed > 0) spawnRunFx(RUN_PLAYER_X, RUN_STAND_Y - 42, "#9fe08a", 6, { speed: 35, grav: -20 });
        }
        break;
      }
      case "mosscow":
        hit(1.4);
        if (run.phase === "battle") { run.shield = (run.shield || 0) + 8; runToast("Moosramme – +8 Schild!"); }
        break;
      case "sheep":
        run.shield = (run.shield || 0) + 10;
        runToast("Wollschild – +10 Schild für diesen Kampf!");
        spawnRunFx(RUN_PLAYER_X, RUN_STAND_Y - 38, "#f4f0e2", 8, { speed: 36, grav: -12 });
        break;
      case "pig":
        hit(1.2);
        if (alive()) {
          if (Math.random() < 0.5) { run.rations += 1; runToast("Wühltruhe – +1 Ration gefunden!"); }
          else runToast("Wühltruhe – diesmal nichts gefunden.");
        }
        break;
      case "alpaca":
        hit(1.2);
        if (alive() && mods.weakenSec) { run.enemy.weakenT = mods.weakenSec; runToast("Alpaka-Wut – der Gegner greift " + mods.weakenSec + " s schwächer an!"); }
        break;
      case "peacock":
        hit(0.8);
        if (alive()) { run.enemy.stun = true; runToast("Federsturm – der Gegner ist geblendet und setzt einmal aus!"); }
        break;
      case "goat":
        hit(1.6, { ignoreArmor: true });
        break;
      default:
        hit(1.5);
    }
    if (run.active && run.phase === "battle") updateRunHud(true);
    return true;
  }

  function useRunRation(auto) {
    if (!run.active || run.phase === "result" || run.rations <= 0) return false;
    const needs = run.hp < run.maxHp || run.stamina < run.maxStamina;
    if (!needs) { if (!auto) runToast("Das Tier ist satt und ausgeruht."); return false; }
    run.rations -= 1;
    const healed = runHealFrac(0.25);
    run.stamina = Math.min(run.maxStamina, run.stamina + 1);
    run.autoRationCd = 1.0;
    spawnRunFx(RUN_PLAYER_X, RUN_STAND_Y - 40, "#9fe08a", 7, { speed: 38, grav: -22 });
    runToast((auto ? "Automatisch: " : "") + "Ration – " + (healed > 0 ? "+" + healed + " Leben, " : "") + "+1 Ausdauer (noch " + run.rations + ")");
    updateRunHud(true);
    return true;
  }
  function runHealFrac(frac) {
    if (!run.active) return 0;
    const healMult = (run.mods && run.mods.healMult) || 1;
    let amount = Math.round(run.maxHp * frac * healMult);
    if (amount <= 0) return 0;
    const before = run.hp;
    run.hp = Math.min(run.maxHp, run.hp + amount);
    const healed = run.hp - before;
    if (healed > 0 && run.phase === "battle") pushRunPopup("+" + healed, RUN_PLAYER_X, RUN_STAND_Y - 56, "#9fe08a");
    return healed;
  }

  /* ---------- Ereignisse ---------- */
  const RUN_EVENT_DEFS = [
    { sym: 0, name: "Futterstelle", desc: "+25 % Leben, +2 Ausdauer, +1 Ration" },
    { sym: 1, name: "Lagerfeuer", desc: "+35 % Leben, Ausdauer ganz voll" },
    { sym: 2, name: "Kräuterplatz", desc: "+15 % Leben, +1 Ausdauer, +1 Ration" },
    { sym: 4, name: "Streichelstein", desc: "+20 % Leben, +1 Ausdauer, +1 Angriff für diesen Run" },
    { sym: 3, name: "Fundkiste", desc: "+2 Beute-Stücke, etwas Gold, 30 % +1 Ration" },
    { sym: 5, name: "Spielwiese", desc: "+1 Ausdauer, nächster Kampf +15 % Genauigkeit und +5 % Ausweichen" },
  ];
  function runEventLoot(areaId, count) {
    const got = {};
    for (let i = 0; i < count; i++) {
      const k = pickRunLootKey(areaId);
      addRunLoot(k, 1);
      got[k] = (got[k] || 0) + 1;
    }
    return got;
  }
  function runEventDef(sym) {
    return RUN_EVENT_DEFS.find((d) => d.sym === sym) || RUN_EVENT_DEFS[0];
  }
  function rollRunWish() {
    run.wishSym = Math.floor(Math.random() * RUN_SYMBOLS.length) % RUN_SYMBOLS.length;
  }
  function runMakeEventChoices() {
    const all = RUN_SYMBOLS.map((_, i) => i);
    const wish = run.wishSym;
    const others = all.filter((i) => i !== wish);
    const other = others[Math.floor(Math.random() * others.length) % others.length];
    const list = [wish, other];
    if (Math.random() < 0.5) list.reverse();
    return list;
  }
  function beginRunEvent(node) {
    if (!run.active) return;
    run.phase = "event";
    run.phaseT = 0;
    run.eventT = 0;
    run.enemy = null;
    run.bt = null;
    run.playerX = RUN_PLAYER_X;
    if (runEnemyEl) runEnemyEl.hidden = true;
    if (runCardsEl) runCardsEl.hidden = false;
    run.choices = runMakeEventChoices();
    renderRunCards();
    updateRunHud(true);
  }
  function renderRunCards() {
    if (!runCardsRowEl || !runCardsEl) return;
    runCardsRowEl.textContent = "";
    run.choices.forEach((sym, i) => {
      const def = runEventDef(sym);
      const b = el("button", "run-card" + (sym === run.wishSym ? " is-wish" : ""));
      b.type = "button";
      b.dataset.choice = String(i);
      const ic = el("span", "run-card__icon");
      const cv = document.createElement("canvas");
      drawRunSymbol(cv, sym);
      ic.append(cv);
      const tx = el("span", "run-card__text");
      tx.append(el("b", null, def.name), el("span", null, def.desc));
      if (sym === run.wishSym) tx.append(el("em", null, "★ Dein Wunsch: +1 Ration, +1 Beute, +10 % Leben"));
      b.append(ic, tx);
      b.addEventListener("click", () => chooseRunEvent(i, false));
      runCardsRowEl.append(b);
    });
    runCardsEl.hidden = false;
  }
  // Runde 48: Ereignisse ohne Rohstoffe und ohne Edelsteine; Wunsch = +1 Ration, +1 Beute, +10 % Leben.
  function applyRunEvent(sym) {
    const def = runEventDef(sym);
    const mods = run.mods || {};
    const parts = [];
    const areaId = runArea(run.areaIndex).id;
    if (sym === 0) {
      const healed = runHealFrac(0.25);
      parts.push("+" + healed + " Leben");
      run.stamina = Math.min(run.maxStamina, run.stamina + 2);
      parts.push("+2 Ausdauer");
      run.rations += 1;
      parts.push("+1 Ration");
    } else if (sym === 1) {
      const healed = runHealFrac(0.35);
      parts.push("+" + healed + " Leben");
      run.stamina = run.maxStamina;
      parts.push("Ausdauer voll");
    } else if (sym === 2) {
      const healed = runHealFrac(0.15);
      parts.push("+" + healed + " Leben");
      run.stamina = Math.min(run.maxStamina, run.stamina + 1);
      run.rations += 1;
      parts.push("+1 Ausdauer", "+1 Ration");
    } else if (sym === 4) {
      const healed = runHealFrac(0.20);
      parts.push("+" + healed + " Leben");
      run.stamina = Math.min(run.maxStamina, run.stamina + 1);
      run.attackBonus += 1;
      parts.push("+1 Ausdauer", "+1 Angriff");
    } else if (sym === 5) {
      run.stamina = Math.min(run.maxStamina, run.stamina + 1);
      run.hasteNext = true;
      parts.push("+1 Ausdauer", "nächster Kampf +15 % Genauigkeit, +5 % Ausweichen");
    } else if (sym === 3) {
      const n = 2 + (mods.eventLootBonus || 0);
      runEventLoot(areaId, n);
      const ctx = runRewardCtx();
      const coins = P.runGoldAmount({ kind: "event", level: run.enemyLevel || 1, goldMult: ctx.goldMult, roll: Math.random() });
      run.bag.gold = (run.bag.gold || 0) + coins;
      parts.push(n + " Beute", coins + " Gold");
      if (Math.random() < 0.3) { run.rations += 1; parts.push("+1 Ration"); }
    }
    if (sym === run.wishSym) {
      run.rations += 1;
      const healed = runHealFrac(0.10);
      const n = 1 + (mods.eventLootBonus || 0);
      runEventLoot(areaId, n);
      parts.push("Wunsch erfüllt: +1 Ration, " + n + " Beute, " + (healed > 0 ? "+" + healed + " Leben" : "+10 % Leben"));
      rollRunWish();
    }
    return { def, text: parts.join(", ") };
  }
  function chooseRunEvent(index, auto) {
    if (!run.active || run.phase !== "event") return false;
    const idx = Math.max(0, Math.min(run.choices.length - 1, Number(index) || 0));
    const sym = run.choices[idx];
    if (sym == null) return false;
    if (runCardsEl) runCardsEl.hidden = true;
    run.choices = [];
    run.eventT = 0;
    const res = applyRunEvent(sym);
    if (auto) runToast("Zeit um – " + res.def.name + ": " + res.text);
    else runToast(res.def.name + ": " + res.text);
    if (!run.active) return true;
    if (run.node + 1 < RUN_WAVE_NODE_COUNT) goToRunNode(run.node + 1);
    else beginNextWave();
    updateRunHud(true);
    return true;
  }

  /* ---------- Kampf (Runde 41: Shakes-&-Fidget-Ablauf – ein Schlag nach dem anderen) ---------- */
  const RUN_BT = {
    intro: 0.55, pWind: 0.30, pStrike: 0.36, pStrikeSpecial: 0.46, pHit: 0.14, pHitSpecial: 0.20, pRecover: 0.26,
    eWind: 0.32, eStrike: 0.36, eHit: 0.15, eRecover: 0.28, skip: 0.62, win: 1.0,
  };
  function runBtSet(stage, dur) {
    const bt = run.bt;
    if (!bt) return;
    bt.stage = stage; bt.t = 0; bt.dur = dur; bt.hitDone = false;
  }
  function runBattleNextPlayer() {
    if (!run.bt) return;
    runBtSet("p_windup", RUN_BT.pWind);
  }
  function runBattleNextEnemy() {
    const e = run.enemy, bt = run.bt;
    if (!e || !bt) return;
    if (e.stun) {
      e.stun = false;
      runBtSet("e_skip", RUN_BT.skip);
      runToast(e.name + " ist eingeschüchtert und setzt aus!");
      pushRunPopup("setzt aus", RUN_ENEMY_X, RUN_STAND_Y - 64, "#d7e2f2");
      return;
    }
    runBtSet("e_windup", RUN_BT.eWind);
  }
  function runPlayerNormalAttack() {
    const e = run.enemy;
    if (!e || run.phase !== "battle") return;
    run.attackAnim = 0.26;
    // Runde 48: Trefferchance – nicht jeder Angriff trifft.
    const chance = P.runHitChance(run.acc || 0, e.eva || 0);
    if (Math.random() >= chance) {
      spawnRunFx(RUN_ENEMY_X - 10, RUN_STAND_Y - 42, "#d7e2f2", 4, { speed: 35 });
      pushRunPopup("verfehlt", RUN_ENEMY_X, RUN_STAND_Y - 62, "#d7e2f2");
      return;
    }
    const base = runBaseDamage() * (run.stamina <= 0 ? 0.75 : 1);
    runDamageEnemy(base, { col: "#ffe07a" });
  }
  function runBattleResolvePlayerHit() {
    const bt = run.bt, e = run.enemy;
    if (!bt || !e || e.hp <= 0) return;
    if (bt.special) {
      bt.special = false;
      if (!executeRunSpecial()) runPlayerNormalAttack();
    } else {
      runPlayerNormalAttack();
    }
    updateRunHud(true);
    if (run.phase !== "battle") return;
    if (run.enemy && run.enemy.hp <= 0) bt.killed = true;
    else if (run.enemy) bt.shake = 0.2;
  }
  function updateRunBattle(dt, silent) {
    const e = run.enemy;
    const bt = run.bt;
    if (!e || run.phase !== "battle" || !bt) return;
    run.phaseT += dt;
    bt.t += dt;
    bt.shake = Math.max(0, bt.shake - dt);
    e.attackAnim = Math.max(0, e.attackAnim - dt);
    e.hurtT = Math.max(0, e.hurtT - dt);
    e.weakenT = Math.max(0, e.weakenT - dt);
    if (e.def.healOnce && !e.healUsed && e.hp > 0 && e.hp < e.maxHp * 0.5) {
      e.healUsed = true;
      const healAmt = Math.max(1, Math.round(e.def.healAmount || 6));
      e.hp = Math.min(e.maxHp, e.hp + healAmt);
      runToast(e.name + " labt sich mit Moos (+" + healAmt + " Leben)");
      pushRunPopup("+" + healAmt, RUN_ENEMY_X, RUN_STAND_Y - 56, "#8fdc8a");
      spawnRunFx(RUN_ENEMY_X, RUN_STAND_Y - 40, "#8fdc8a", 7, { speed: 34, grav: -18 });
      updateRunHud(true);
    }
    switch (bt.stage) {
      case "intro":
        if (bt.t >= bt.dur) runBattleNextPlayer();
        break;
      case "p_windup":
        if (bt.t >= bt.dur) {
          const special = !!bt.special && runCanSpecial();
          runBtSet("p_strike", special ? RUN_BT.pStrikeSpecial : RUN_BT.pStrike);
          bt.hitAt = special ? RUN_BT.pHitSpecial : RUN_BT.pHit;
        }
        break;
      case "p_strike":
        if (!bt.hitDone && bt.t >= bt.hitAt) {
          bt.hitDone = true;
          runBattleResolvePlayerHit();
          if (run.phase !== "battle") return;
        }
        if (bt.t >= bt.dur) {
          const killed = bt.killed || !run.enemy || run.enemy.hp <= 0;
          if (killed) { bt.killed = true; runBtSet("win", RUN_BT.win); }
          else runBtSet("p_recover", RUN_BT.pRecover);
        }
        break;
      case "p_recover":
        if (bt.t >= bt.dur) runBattleNextEnemy();
        break;
      case "e_windup":
        if (bt.t >= bt.dur) { runBtSet("e_strike", RUN_BT.eStrike); bt.hitAt = RUN_BT.eHit; }
        break;
      case "e_strike":
        if (!bt.hitDone && bt.t >= bt.hitAt) {
          bt.hitDone = true;
          e.attacks += 1;
          e.attackAnim = 0.35;
          // Runde 48: Auch der Gegner muss treffen – der Boss schlägt hart, trifft aber selten.
          const eChance = P.runEnemyHitChance(e.acc != null ? e.acc : 0.8, run.eva || 0);
          if (Math.random() >= eChance) {
            spawnRunFx(RUN_PLAYER_X - 8, RUN_STAND_Y - 40, "#d7e2f2", 4, { speed: 35 });
            pushRunPopup("ausgewichen", RUN_PLAYER_X, RUN_STAND_Y - 62, "#d7e2f2");
          } else {
            runDamagePlayer(e.atk, { enemyAttack: true });
            if (run.phase !== "battle") return;
            bt.shake = 0.18;
          }
        }
        if (bt.t >= bt.dur) runBtSet("e_recover", RUN_BT.eRecover);
        break;
      case "e_recover":
        if (bt.t >= bt.dur) {
          if (!run.enemy || run.enemy.hp <= 0) runBtSet("win", RUN_BT.win);
          else runBattleNextPlayer();
        }
        break;
      case "e_skip":
        if (bt.t >= bt.dur) runBattleNextPlayer();
        break;
      case "win":
        if (bt.t >= bt.dur) {
          if (run.enemy) runEnemyDefeated();
        }
        break;
      default:
        break;
    }
  }
  function runTurnInfo() {
    const bt = run.bt;
    if (!bt || run.phase !== "battle") return null;
    if (bt.stage === "intro") return { text: "Kampf beginnt!", enemy: false };
    if (bt.stage === "p_windup" || bt.stage === "p_strike" || bt.stage === "p_recover") {
      return { text: bt.special && bt.stage !== "p_recover" ? "Spezialschlag!" : "Du bist am Zug", enemy: false };
    }
    if (bt.stage === "e_skip") return { text: "Gegner setzt aus", enemy: true };
    if (bt.stage === "e_windup" || bt.stage === "e_strike" || bt.stage === "e_recover") return { text: "Gegner greift an", enemy: true };
    if (bt.stage === "win") return { text: "Sieg!", enemy: false };
    return null;
  }
  // Runde 48: Boss-Ei nur beim allerersten Boss-Sieg der Karriere (wenn ein Ei fehlt); kein Edelstein-Fallback.
  function runGrantBossEgg() {
    if (run.eggReward) return;
    const eggs = cityCatalogue().eggs || [];
    const missing = eggs.find((egg) => !owned.eggs.includes(egg.id));
    if (missing) {
      owned.eggs.push(missing.id);
      run.eggReward = missing.name;
    }
  }
  // Runde 48: Belohnungen knapp – Beute nur aus dem Gebiets-Pool, Gold skaliert mit Stufe/Pfad,
  // Edelsteine nur von Bossen (und Eliten mit Pfau-Spezialität), Tier-XP für das Run-Tier.
  function runEnemyDefeated() {
    if (!run.active || run.phase !== "battle") return;
    const e = run.enemy;
    if (!e || e.hp > 0) return;
    const def = e.def;
    const wave = run.wave || 1;
    const level = run.enemyLevel || 1;
    const mods = run.mods || {};
    const kind = def.boss ? "boss" : def.elite ? "elite" : "normal";
    run.defeated += 1;
    run.renownEarned += (def.renown || 1) + (def.boss ? 2 : 0);
    const areaId = runArea(run.areaIndex).id;
    const ctx = runRewardCtx();
    const lootN = P.runLootAmount({ kind, level, lootBonus: ctx.lootBonus, eliteLootBonus: ctx.eliteLootBonus, roll: Math.random() });
    runEventLoot(areaId, lootN);
    // Kristalle des Gebiets (Erstfund je Welle garantiert, danach Chance, Elite +1, Boss extra)
    const cKind = runCrystalKindForArea(areaId);
    const cFirst = !(run.firstAreaWon && run.firstAreaWon[areaId]);
    const cCount = P.runCrystalDrop({ firstInArea: cFirst, elite: !!def.elite, boss: !!def.boss }, wave, Math.random());
    if (!run.firstAreaWon) run.firstAreaWon = {};
    run.firstAreaWon[areaId] = true;
    if (cCount > 0) addRunCrystal(cKind, cCount);
    let gemGain = 0;
    if (def.elite && mods.eliteGemChance && Math.random() < mods.eliteGemChance) gemGain += 1;
    if (def.boss) {
      const bossGems = P.runBossGems({ level, pathId: run.pathId, researchGems: ctx.researchGems, extra: mods.bossGemBonus || 0 });
      gemGain += bossGems;
      run.bossGemGain = (run.bossGemGain || 0) + bossGems;
    }
    if (gemGain > 0) run.bag.gems = (run.bag.gems || 0) + gemGain;
    if (mods.healOnWin) runHealFrac(mods.healOnWin);
    const axp = P.runAnimalXpGain(kind, level);
    run.animalXp = (run.animalXp || 0) + axp;
    const coins = P.runGoldAmount({ kind, level, goldMult: ctx.goldMult, roll: Math.random() });
    run.bag.gold = (run.bag.gold || 0) + coins;
    // Kompakter Toast ohne Einzelwaren
    const parts = ["+" + coins + " Gold", lootN + " Beute"];
    if (gemGain > 0) parts.push("+" + gemGain + " ◆");
    if (cCount > 0) parts.push("+" + cCount + " " + runCrystalName(cKind));
    if (def.boss) {
      const beforeBonus = run.timeLeft;
      run.timeLeft = P.runBossTimeBonus(run.timeLeft);
      const gained = Math.round(run.timeLeft - beforeBonus);
      if (gained > 0) parts.push("+" + gained + " s");
      const wasFirstBoss = (runRecord.bossKills || 0) === 0;
      run.bossesDefeated = (run.bossesDefeated || 0) + 1;
      runRecord.bossKills = (runRecord.bossKills || 0) + 1;
      if (wasFirstBoss) {
        runGrantBossEgg();
        if (run.eggReward) parts.push("Ei: " + run.eggReward);
      }
      saveRunRecord();
      parts.push("Gegnerstufe " + (level + 1));
    }
    runToast((def.boss ? "Boss besiegt! " : "Sieg! ") + parts.join(" · "));
    spawnRunFx(RUN_ENEMY_X, RUN_STAND_Y - 44, "#ffe07a", 14, { speed: 85 });
    pushRunPopup("Sieg!", RUN_PLAYER_X + 12, RUN_STAND_Y - 68, "#ffe08a", true);
    run.bt = null;
    run.enemy = null;
    if (runEnemyEl) runEnemyEl.hidden = true;
    run.phase = "reward";
    run.phaseT = 0;
    run.pendingNext = run.node + 1;
    updateRunHud(true);
  }

  /* ---------- Ende, Banking, Ergebnis ---------- */
  // Runde 48: Gold → Goldkonto; Waren → Lager bis es voll ist; Überlauf VERFÄLLT (keine Edelsteine mehr);
  // übrige Rationen bringen keine Edelsteine; Edelsteine kommen nur aus dem Beutel (Bosse/Pfau).
  function bankRunLoot() {
    const bag = run.bag || { res: {}, gems: 0, gold: 0, crystals: emptyRunCrystals() };
    const gemsFromBag = bag.gems || 0;
    const goldCoins = Math.max(0, Math.floor(Number(bag.gold) || 0));
    bag.gold = 0;
    if (goldCoins > 0) {
      gold += goldCoins;
      goldFromRuns += goldCoins;
      bankLog.unshift({ amount: goldCoins, balance: gold, at: Date.now() });
      if (bankLog.length > 5) bankLog.length = 5;
    }
    let gems = gemsFromBag;
    let lostGoods = 0;
    const stored = {};
    const storedRaw = {};
    let storedTotal = 0;
    ensureRawDay();
    for (const key of Object.keys(bag.res)) {
      let n = bag.res[key] || 0;
      if (n <= 0) continue;
      if (RAW_KEYS.includes(key)) {
        // Altbeutel-Kompatibilität: Rohstoffe wandern ins Außenlager; Überlauf verfällt.
        const room = Math.max(0, RAW_MAX - (resources[key] || 0));
        const take = Math.min(room, n);
        if (take > 0) {
          resources[key] = (resources[key] || 0) + take;
          storedRaw[key] = take;
          storedTotal += take;
        }
        if (n - take > 0) lostGoods += n - take;
      } else {
        // Tier-Produkte landen im Lager; ist es voll, verfällt der Rest.
        stored[key] = 0;
        while (n > 0 && storageFree() > 0) {
          resources[key] = (resources[key] || 0) + 1;
          stored[key] += 1;
          storedTotal += 1;
          n -= 1;
        }
        if (n > 0) lostGoods += n;
      }
      bag.res[key] = 0;
    }
    // Kristalle wandern in den Run-Rekord (Gesamt + je Sorte).
    const bagCrystals = bag.crystals && typeof bag.crystals === "object" ? bag.crystals : {};
    const crystals = emptyRunCrystals();
    let crystalTotal = 0;
    for (const c of P.RUN_CRYSTALS) {
      const n = Math.max(0, Math.floor(Number(bagCrystals[c.id]) || 0));
      crystals[c.id] = n;
      crystalTotal += n;
      bagCrystals[c.id] = 0;
    }
    if (crystalTotal > 0) {
      runRecord.crystals = (runRecord.crystals || 0) + crystalTotal;
      if (!runRecord.crystalKinds) runRecord.crystalKinds = emptyRunCrystals();
      for (const c of P.RUN_CRYSTALS) runRecord.crystalKinds[c.id] = (runRecord.crystalKinds[c.id] || 0) + crystals[c.id];
      saveRunRecord();
    }
    const rationsAtEnd = run.rations || 0;
    run.rations = 0;
    bag.gems = 0;
    gemsWallet += gems;
    updatePurse(gems > 0);
    updateHud();
    updateSiteTags();
    return { gems, gemsFromBag, fromRations: 0, overflow: lostGoods, lostGoods, stored, storedRaw, storedTotal, rationsAtEnd, eggReward: run.eggReward || null, goldCoins, crystals, crystalTotal, bossBonusGems: 0, bossGemGain: run.bossGemGain || 0 };
  }
  function finishRun(outcome) {
    if (!run.active || run.phase === "result") return false;
    run.phase = "result";
    run.outcome = outcome;
    run.phaseT = 0;
    run.bt = null;
    run.enemy = null;
    if (runCardsEl) runCardsEl.hidden = true;
    if (runEnemyEl) runEnemyEl.hidden = true;
    hideRunAnnounce();
    runRecord.renown += run.renownEarned;
    if ((runRecord.bestWave || 0) < (run.wave || 1)) runRecord.bestWave = run.wave || 1;
    saveRunRecord();
    run.banked = bankRunLoot();
    // Runde 48: Spieler-XP nach Wellen-/Stufenformel; Eintritt bleibt frei.
    const runXp = P.runPlayerXp({ renown: run.renownEarned || 0, defeated: run.defeated || 0, bosses: run.bossesDefeated || 0, level: run.enemyLevel || 1 });
    run.goldEarned = run.banked ? (run.banked.goldCoins || 0) : 0;
    run.xpEarned = runXp;
    run.levelUpAfterRun = false;
    const runXpRes = grantXp(runXp);
    run.levelUpAfterRun = runXpRes.levelsGained > 0;
    // Runde 55: Wildpfad-Fund – der erste abgeschlossene Run bringt den Fuchs
    for (const found of P.discoveryUnlocks("runFinish", 1)) discoverAnimal(found, "Wildpfad");
    // Runde 48: Tier-XP dem Run-Tier gutschreiben (auch bei Tod, Zeitablauf oder Aufgeben)
    // Runde 55: Eulen-Aura (+10 %) und Eulen-Spezialität (xpMult) erhöhen die Tier-XP
    const axpAura = ownedAura();
    const axpGain = Math.max(0, Math.round((run.animalXp || 0) * (axpAura.animalXpMult || 1) * (((run.mods || {}).xpMult) || 1)));
    const axpRes = grantAnimalXp(run.animalId, axpGain);
    run.animalXpResult = Object.assign({ id: run.animalId, name: run.name }, axpRes, P.animalXpInfo(axpRes.xp));
    saveProgress();
    updateRunHud(true);
    renderRunResult();
    drawScene();
    redrawNow();
    return true;
  }
  // Runde 48: Ergebnis kompakt – Grid, zusammengefasste Beute-Zeile (keine Einzel-Chips), Tier-XP, Rekorde.
  function renderRunResult() {
    if (!runResultEl) return;
    const banked = run.banked || { gems: 0, storedTotal: 0, stored: {}, gemsFromBag: 0, fromRations: 0, overflow: 0, lostGoods: 0, goldCoins: 0, crystals: emptyRunCrystals(), crystalTotal: 0, rationsAtEnd: 0 };
    const wave = run.wave || 1;
    const path = run.path || P.runPath(run.pathId);
    const crystals = banked.crystals || emptyRunCrystals();
    const crystalTotal = banked.crystalTotal || runCrystalSum(crystals);
    const infos = {
      dead: { title: "Besiegt in Welle " + wave + " – Beute gesichert!", sub: "Dein Tier ruht sich aus. Welle " + wave + " im " + path.name + " erreicht (Gegnerstufe " + (run.enemyLevel || 1) + "). Alles aus dem Beutel ist im Lager, auf dem Goldkonto und in deinen Edelsteinen gelandet." },
      time: { title: "Die Abendglocke läutet – Welle " + wave + " erreicht", sub: "Die Zeit ist um. Du kehrst mit dem zurück, was du in " + run.defeated + " Kämpfen (Welle " + wave + " · " + path.name + ") eingesammelt hast." },
      quit: { title: "Run aufgegeben – Beute gesichert!", sub: "Du hast in Welle " + wave + " (" + path.name + ") umgedreht. Der Beutel wird trotzdem komplett ausgezahlt – Goldmünzen auf das Goldkonto." },
    };
    const info = infos[run.outcome] || infos.time;
    if (runResultTitleEl) runResultTitleEl.textContent = info.title;
    if (runResultSubEl) runResultSubEl.textContent = info.sub;
    const totalLoot = (banked.storedTotal || 0) + (banked.lostGoods || 0);
    if (runResultGridEl) {
      runResultGridEl.textContent = "";
      const cells = [
        ["Welle erreicht", wave + " · " + path.name],
        ["Gegnerstufe", String(run.enemyLevel || 1)],
        ["Bosse besiegt", String(run.bossesDefeated || 0)],
        ["Gegner besiegt", String(run.defeated || 0)],
        ["Goldmünzen (Goldkonto)", "+" + P.fmt(run.goldEarned || 0)],
        ["Edelsteine", "+" + banked.gems],
        ["Ruhm", "+" + run.renownEarned],
        ["Erfahrung", "+" + (run.xpEarned || 0) + " XP" + (run.levelUpAfterRun ? " · Stufenaufstieg!" : "")],
        ["Beute", totalLoot + " Teile"],
        ["Kristalle", "+" + crystalTotal],
        ["Dauer", runFormatDur(run.elapsed)],
      ];
      for (const [label, value] of cells) {
        const d = el("div");
        d.append(el("span", null, label), el("b", null, value));
        runResultGridEl.append(d);
      }
    }
    if (runResultLootEl) {
      runResultLootEl.textContent = "";
      const storedKeys = Object.keys(banked.stored || {}).filter((k) => banked.stored[k] > 0);
      const storedText = storedKeys.map((k) => banked.stored[k] + "× " + runResName(k)).join(", ");
      if (storedText) runResultLootEl.append(el("span", null, "Beute: " + storedText + " → eingelagert (Lager " + storageTotal() + "/" + storageCapacity() + ")"));
      else if (totalLoot > 0) runResultLootEl.append(el("span", null, "Beute: 0 Teile eingelagert (Lager voll)"));
      else runResultLootEl.append(el("span", null, "Beute: –"));
      if ((banked.lostGoods || 0) > 0) runResultLootEl.append(el("span", null, "Lager voll: " + banked.lostGoods + " Teile verfallen – bau das Lager im Haus aus."));
      const rawKeys = Object.keys(banked.storedRaw || {}).filter((k) => banked.storedRaw[k] > 0);
      if (rawKeys.length) runResultLootEl.append(el("span", null, "Außenlager: " + rawKeys.map((k) => banked.storedRaw[k] + "× " + runResName(k)).join(", ")));
      if (banked.goldCoins > 0) runResultLootEl.append(el("span", null, "Goldmünzen +" + P.fmt(banked.goldCoins) + " → Goldkonto (Stadtbank): " + P.fmt(gold)));
      if (banked.gemsFromBag > 0) runResultLootEl.append(el("span", "is-gem", "Edelsteine +" + banked.gemsFromBag + " (Bosse)"));
      const cText = runCrystalKindsText(crystals);
      if (crystalTotal > 0) runResultLootEl.append(el("span", null, "Kristalle: " + cText + " → gesamt: " + (runRecord.crystals || 0)));
      if (run.eggReward) runResultLootEl.append(el("span", null, "Erster Boss-Sieg: Ei " + run.eggReward + " für den Eierkorb"));
      if ((banked.rationsAtEnd || 0) > 0) runResultLootEl.append(el("span", null, "Rationen übrig: " + banked.rationsAtEnd));
      const ax = run.animalXpResult;
      if (ax) {
        let txt = ax.name + ": +" + ax.gain + " Tier-XP" + (ax.levelAfter > ax.levelBefore ? " → Level " + ax.levelAfter + "!" : "");
        txt += ax.level >= ax.max ? " (Maximalstufe erreicht)" : " (" + ax.into + "/" + ax.need + " bis Level " + (ax.level + 1) + ")";
        runResultLootEl.append(el("span", "is-gem", txt));
      }
      if (!storedKeys.length && !banked.gems && !(banked.goldCoins > 0) && !crystalTotal && totalLoot === 0) runResultLootEl.append(el("span", null, "Der Beutel war leer – beim nächsten Mal klappt es besser."));
    }
    if (runResultRecordEl) {
      runResultRecordEl.textContent = "Beste Welle: " + (runRecord.bestWave > 0 ? runRecord.bestWave : "–") + " · Ruhm: " + runRecord.renown + " · Touren: " + runRecord.runs + " · Bosse gesamt: " + (runRecord.bossKills || 0) + " · Kristalle gesamt: " + (runRecord.crystals || 0) + ". Das Tier bleibt unverletzt, Ausrüstung und Skins bleiben erhalten.";
    }
    if (runAgainBtn) {
      runAgainBtn.disabled = false;
      runAgainBtn.textContent = "Neuen Run vorbereiten";
    }
    if (runLeaveBtn) runLeaveBtn.textContent = "Zurück zum Wildpfad";
    runResultEl.hidden = false;
  }
  function leaveRun() {
    if (!run.active) return false;
    if (run.phase !== "result") finishRun("quit");
    run.active = false;
    run.phase = "idle";
    run.outcome = "";
    run.bt = null;
    run.popups = [];
    run.enemy = null;
    run.choices = [];
    if (runUiEl) runUiEl.hidden = true;
    if (runResultEl) runResultEl.hidden = true;
    if (runCardsEl) runCardsEl.hidden = true;
    if (runEnemyEl) runEnemyEl.hidden = true;
    hideRunAnnounce();
    hideRunToast();
    stageEl.classList.remove("stage--run");
    const back = run.returnScene;
    if (back === "city") {
      sceneMode = "city";
      cityFlash = 0.35;
      hoveredId = null;
      hoveredHare = null;
      shedHovered = false; houseHovered = false;
      gateHovered = false;
      cityGateHovered = false;
      cityHoverDoor = null;
      canvas.style.cursor = "default";
      if (cityUi) cityUi.hidden = false;
      if (areaUi) areaUi.hidden = true;
      if (hubTitle) hubTitle.textContent = "Moosstadt – die Stadt";
      syncMusicArea();
      updatePurse(false);
      updateHud();
      syncBodyLock();
      redrawNow();
      openCityPlace(run.returnCityPlace || "arena");
    } else if (back === "wild") {
      // Runde 41: Zurück ins Wildpfad-Lager am Waldrand
      sceneMode = "wild";
      cityHoverDoor = null;
      hoveredId = null;
      hoveredHare = null;
      shedHovered = false; houseHovered = false;
      gateHovered = false;
      cityGateHovered = false;
      wildGateHovered = false;
      dragGesture = null;
      canvas.style.cursor = "default";
      if (cityUi) cityUi.hidden = true;
      if (areaUi) areaUi.hidden = true;
      if (travelEl) travelEl.hidden = true;
      if (wildUi) wildUi.hidden = false;
      if (meadowUi) meadowUi.hidden = true;
      if (hubTitle) hubTitle.textContent = "Wildfahrtlichtung – Lager am Waldrand";
      syncMusicArea();
      updatePurse(false);
      updateHud();
      updateWildUi();
      syncBodyLock();
      redrawNow();
    } else if (back === "outside") {
      sceneMode = "outside";
      if (cityUi) cityUi.hidden = true;
      if (wildUi) wildUi.hidden = true;
      if (meadowUi) meadowUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
      if (areaUi) areaUi.hidden = false;
      if (hubTitle) hubTitle.textContent = "Rohstoffgebiete – Übersicht";
      canvas.style.cursor = "default";
      syncMusicArea();
      updatePurse(false);
      updateHud();
      syncBodyLock();
      redrawNow();
    } else {
      sceneMode = "farm";
      cityFlash = 0.35;
      hoveredId = null;
      hoveredHare = null;
      shedHovered = false; houseHovered = false;
      gateHovered = false;
      cityGateHovered = false;
      cityHoverDoor = null;
      wildGateHovered = false;
      if (cityUi) cityUi.hidden = true;
      if (wildUi) wildUi.hidden = true;
      if (meadowUi) meadowUi.hidden = true;
    if (meadowUi) meadowUi.hidden = true;
      if (areaUi) areaUi.hidden = true;
      if (hubTitle) hubTitle.textContent = "Der Hof – animiert";
      canvas.style.cursor = "default";
      syncMusicArea();
      updatePurse(false);
      updateHud();
      syncBodyLock();
      redrawNow();
    }
    return true;
  }

  /* ---------- Laufende Updates ---------- */
  function updateRunDomTimers(dt) {
    if (runToastT > 0) {
      runToastT -= dt;
      if (runToastT <= 0 && runToastEl) runToastEl.classList.remove("is-on");
    }
    if (runAnnounceT > 0) {
      runAnnounceT -= dt;
      if (runAnnounceT <= 0 && runAnnounceEl) runAnnounceEl.hidden = true;
    }
  }
  function updateRun(dt, silent) {
    if (!run.active) return;
    dt = Math.max(0, Number(dt) || 0);
    run.animT += dt;
    updateRunFx(dt);
    updateRunParticles(dt);
    updateRunDomTimers(dt);
    run.specialCd = Math.max(0, run.specialCd - dt);
    run.attackAnim = Math.max(0, run.attackAnim - dt);
    run.specialAnim = Math.max(0, run.specialAnim - dt);
    run.hurtT = Math.max(0, run.hurtT - dt);
    run.autoRationCd = Math.max(0, run.autoRationCd - dt);
    if (run.phase === "result") return;
    run.timeLeft = Math.max(0, run.timeLeft - dt);
    run.elapsed += dt;
    if (run.timeLeft <= 0) { finishRun("time"); return; }
    if (run.phase === "travel") {
      run.phaseT += dt;
      const p = Math.min(1, run.phaseT / Math.max(0.3, run.travelDur));
      run.playerX = 32 + (RUN_PLAYER_X - 32) * p;
      if (run.phaseT >= run.travelDur) {
        const n = run.nextNode;
        if (runNodeKind(n) === "fight") beginRunBattleAt(n);
        else goToRunNode(n);
      }
    } else if (run.phase === "battle") {
      updateRunBattle(dt, silent);
    } else if (run.phase === "event") {
      run.phaseT += dt;
      run.eventT += dt;
      if (run.eventT >= RUN_EVENT_TIME) chooseRunEvent(0, true);
    } else if (run.phase === "reward") {
      run.phaseT += dt;
      if (run.phaseT >= 0.95) {
        const nxt = run.pendingNext;
        if (nxt >= RUN_WAVE_NODE_COUNT) beginNextWave();
        else goToRunNode(nxt);
      }
    }
    if (!run.active || run.phase === "result") return;
    if (run.autoRationCd <= 0 && run.hp > 0 && run.hp < run.maxHp * 0.35 && run.rations > 0) useRunRation(true);
    if (!silent) {
      run.hudT -= dt;
      if (run.hudT <= 0) { run.hudT = 0.08; updateRunHud(false); }
    }
  }
  function updateRunHud(force) {
    if (!runUiEl || !run.active) return;
    const area = runArea(run.areaIndex);
    if (runTimeEl) {
      runTimeEl.textContent = runFormatClock(run.timeLeft);
      if (runTimeEl.parentElement) runTimeEl.parentElement.classList.toggle("is-low", run.timeLeft <= 30);
    }
    const wave = run.wave || 1;
    if (runAreaEl) runAreaEl.textContent = "Welle " + wave + " · " + area.name;
    // Runde 48: Fortschritt je Welle – „Kampf x/5“, beim Boss „Boss“, im Ereignis „Ereignis“.
    const upcomingFight = runUpcomingFightNumber();
    if (runProgressEl) runProgressEl.textContent = run.phase === "event" ? "Ereignis" : upcomingFight >= RUN_WAVE_FIGHTS ? "Boss" : "Kampf " + upcomingFight + "/" + RUN_WAVE_FIGHTS;
    const crystalBag = runCrystalSum(run.bag.crystals);
    if (runBagEl) {
      const bagN = runBagCount(), goldN = run.bag.gold || 0, gemN = run.bag.gems || 0;
      runBagEl.textContent = "";
      runBagEl.title = "Beutel: " + bagN + " Stück · " + goldN + " Gold" + (gemN ? " · " + gemN + " Edelsteine" : "") + (crystalBag ? " · " + crystalBag + " Kristall" + (crystalBag === 1 ? "" : "e") : "");
      runBagEl.setAttribute("aria-label", runBagEl.title);
      const part = (ico, val, cls) => {
        const s = el("span", "run-bag__part" + (cls ? " " + cls : ""));
        s.append(ico, el("b", null, String(val)));
        runBagEl.append(s);
      };
      part(uiIcon("bag"), bagN, "run-bag__count");
      part(resIcon("icon-gold.png"), goldN, "run-bag__gold");
      if (gemN) part(resIcon("icon-gem-rubin.png"), gemN, "run-bag__gem");
      if (crystalBag) part(uiIcon("crystal"), crystalBag, "run-bag__crystal");
    }
    drawRunSymbol(runWishEl, run.wishSym);
    if (runPetNameEl) runPetNameEl.textContent = run.name || "";
    if (runPetJobEl) runPetJobEl.textContent = run.jobLabel || "";
    if (runPetRankEl) runPetRankEl.textContent = "Rang " + (run.rank || 1);
    if (runPetLevelEl) runPetLevelEl.textContent = "Level " + (run.level || 1) + (run.specialty ? " · " + run.specialty.name + " Stufe " + run.specialty.stage + "/3" : "");
    if (runPetAimEl) runPetAimEl.textContent = "Genauigkeit " + runPctText(run.acc, 0.98) + " · Ausweichen " + runPctText(run.eva);
    const hpPct = run.maxHp > 0 ? Math.max(0, Math.min(1, run.hp / run.maxHp)) : 0;
    if (runHpFillEl) {
      runHpFillEl.style.width = (hpPct * 100).toFixed(1) + "%";
      runHpFillEl.style.background = hpPct <= 0.35 ? "#c05a48" : hpPct <= 0.6 ? "#d3b04e" : "#6fa05a";
    }
    if (runHpTextEl) runHpTextEl.textContent = Math.max(0, Math.round(run.hp)) + " / " + run.maxHp + (run.shield > 0 ? "  + " + run.shield + " Schild" : "");
    if (runStaminaEl) {
      const full = Math.max(0, run.stamina | 0);
      const total = Math.max(run.maxStamina | 0, full);
      let s = "";
      for (let i = 0; i < total; i++) s += i < full ? "●" : "○";
      if (run.stamina <= 0) s += " erschöpft";
      runStaminaEl.textContent = s;
    }
    if (runRationsEl) runRationsEl.textContent = String(run.rations || 0);
    if (runSpecialBtn) {
      const can = runCanSpecial();
      const queued = !!(run.bt && run.bt.special && run.phase === "battle");
      runSpecialBtn.disabled = !can;
      const sp = run.build && run.build.special ? run.build.special.special : "Spezial";
      if (queued) setBtnLabel(runSpecialBtn, "special", sp + " kommt …");
      else if (run.specialCd > 0) setBtnLabel(runSpecialBtn, "special", sp + " " + Math.ceil(run.specialCd) + " s");
      else setBtnLabel(runSpecialBtn, "special", sp + " (2)");
      runSpecialBtn.classList.toggle("is-queued", queued);
      runSpecialBtn.title = (run.build && run.build.special ? run.build.special.specialDesc : "") + " – Leertaste";
    }
    if (runRationBtn) {
      const needs = run.hp < run.maxHp || run.stamina < run.maxStamina;
      runRationBtn.disabled = !(run.active && run.phase !== "result" && run.rations > 0 && needs);
      setBtnLabel(runRationBtn, "ration", "Ration füttern (" + (run.rations || 0) + ")");
      runRationBtn.title = "Heilt 25 % Leben und gibt +1 Ausdauer – Taste F";
    }
    if (runEnemyEl) {
      const e = run.phase === "battle" ? run.enemy : null;
      runEnemyEl.hidden = !e;
      if (e) {
        if (runEnemyNameEl) runEnemyNameEl.textContent = e.name;
        if (runEnemyLevelEl) runEnemyLevelEl.textContent = "Gegnerstufe " + (e.level || run.enemyLevel || 1);
        if (runEnemyTagEl) runEnemyTagEl.textContent = e.def.boss ? "Boss" : e.def.elite ? "Elite" : "Gegner";
        const pct = e.maxHp > 0 ? Math.max(0, Math.min(1, e.hp / e.maxHp)) : 0;
        if (runEnemyFillEl) runEnemyFillEl.style.width = (pct * 100).toFixed(1) + "%";
        if (runEnemyTextEl) runEnemyTextEl.textContent = Math.max(0, Math.round(e.hp)) + " / " + e.maxHp;
        if (runEnemyAimEl) {
          const eHit = P.runEnemyHitChance(e.acc != null ? e.acc : 0.8, run.eva || 0);
          let aim = "Trifft " + runPctText(eHit) + " · weicht " + runPctText(e.eva) + " aus";
          if (e.armor > 0) aim += " · Rüstung " + e.armor;
          if (e.def.thorns > 0) aim += " · Dornen " + e.def.thorns;
          runEnemyAimEl.textContent = aim;
        }
        if (runEnemyNoteEl) {
          let note = e.def.note || "";
          const suffix = [];
          if (e.phase2) suffix.push("Phase 2");
          if (e.enraged) suffix.push("Raserei");
          if (e.stun) suffix.push("betäubt");
          if (e.weakenT > 0) suffix.push("geschwächt");
          if (suffix.length) note = (note ? note + " · " : "") + suffix.join(", ");
          runEnemyNoteEl.textContent = note;
        }
      }
    }
    // Runde 41: Zug-Anzeige und Hervorhebung der Lebensleiste, wer gerade angreift
    const turn = runTurnInfo();
    if (runTurnEl) {
      runTurnEl.hidden = !turn;
      if (turn) {
        if (runTurnEl.textContent !== turn.text) runTurnEl.textContent = turn.text;
        runTurnEl.classList.toggle("is-enemy", !!turn.enemy);
      }
    }
    if (runPlayerEl) runPlayerEl.classList.toggle("is-turn", !!turn && !turn.enemy && run.phase === "battle");
    if (runEnemyEl) runEnemyEl.classList.toggle("is-turn", !!turn && !!turn.enemy && run.phase === "battle");
    if (runCardsEl && run.phase === "event" && runEventHintEl) {
      const left = Math.max(0, Math.ceil(RUN_EVENT_TIME - run.eventT));
      runEventHintEl.textContent = "Wähle eine Karte – noch " + left + " s. Die Wunschkarte bringt +1 Ration, +1 Beute und +10 % Leben.";
    }
  }

  /* ---------- Zeichnen ---------- */
  function runClipOf(meta, key) {
    const c = meta && meta[key];
    return c && c.count ? c : meta && meta.idle ? meta.idle : { start: 0, count: 1, ms: 200 };
  }
  function runPlayerClip(meta) {
    if (run.phase === "result" && run.outcome === "dead" && meta.sleep) return meta.sleep;
    if (run.phase === "travel" && meta.walk) return meta.walk;
    if (run.phase === "battle" && run.specialAnim > 0 && meta.special) return meta.special;
    if (run.phase === "event" && meta.eat) return meta.eat;
    return runClipOf(meta, "idle");
  }
  function drawRunWishBubble(px, py, meta) {
    const sym = RUN_SYMBOLS[run.wishSym];
    if (!sym || !meta) return;
    const S = SCALE;
    const bx = Math.round(px - 8 + Math.sin(run.animT * 2.6) * 1);
    const by = Math.round(py - meta.footY - 31 + Math.sin(run.animT * 3.1) * 1);
    const w = 15, h = 15;
    ctx.fillStyle = "#2e2118";
    ctx.fillRect((bx - 1) * S, (by - 1) * S, (w + 2) * S, (h + 2) * S);
    ctx.fillRect((bx + 5) * S, (by + h + 1) * S, 3 * S, 2 * S);
    ctx.fillRect((bx + 4) * S, (by + h + 3) * S, 3 * S, 1 * S);
    ctx.fillStyle = "#fff4dc";
    ctx.fillRect(bx * S, by * S, w * S, h * S);
    ctx.fillRect((bx + 5) * S, (by + h) * S, 3 * S, 2 * S);
    const rows = sym.rows || [];
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const ch = rows[y][x];
        if (ch === ".") continue;
        ctx.fillStyle = sym.pal[ch] || "#ffffff";
        ctx.fillRect((bx + 2 + x) * S, (by + 2 + y) * S, S, S);
      }
    }
  }
  function drawRunParticles() {
    const S = SCALE;
    for (const p of run.particles) {
      const x = Math.round(p.x * S), y = Math.round(p.y * S), sz = Math.max(1, Math.round(p.size * S));
      if (p.kind === "fireflies") {
        const a = 0.35 + 0.45 * Math.sin(run.animT * 2.2 + p.phase);
        if (a <= 0.05) continue;
        ctx.globalAlpha = a * 0.35;
        ctx.fillStyle = "#e8f28a";
        ctx.fillRect(x - 2, y - 2, sz + 4, sz + 4);
        ctx.globalAlpha = Math.min(0.95, a + 0.25);
        ctx.fillRect(x, y, sz, sz);
      } else if (p.kind === "dust") {
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = "#e0cba6";
        ctx.fillRect(x, y, sz, sz);
      } else if (p.kind === "spores") {
        ctx.globalAlpha = 0.5 + 0.25 * Math.sin(run.animT * 1.8 + p.phase);
        ctx.fillStyle = "#8fe0d0";
        ctx.fillRect(x, y, sz, sz);
      } else {
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = "#f4f8ff";
        ctx.fillRect(x, y, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawRunFx() {
    const S = SCALE;
    for (const f of run.fx) {
      const a = Math.max(0, 1 - f.t / f.life);
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = f.col;
      const sz = Math.max(1, Math.round(f.size * S * (0.6 + 0.6 * a)));
      ctx.fillRect(Math.round(f.x * S), Math.round(f.y * S), sz, sz);
    }
    ctx.globalAlpha = 1;
  }
  function runPlayerLunge() {
    const bt = run.bt;
    if (run.phase === "battle" && bt) {
      if (bt.stage === "p_windup") return -12 * Math.min(1, bt.t / Math.max(0.01, bt.dur));
      if (bt.stage === "p_strike") {
        const hitAt = bt.hitAt || 0.14;
        if (bt.t < hitAt) return 110 * (bt.t / hitAt);
        return 110 * (1 - Math.pow(Math.min(1, (bt.t - hitAt) / Math.max(0.01, bt.dur - hitAt)), 2));
      }
      return 0;
    }
    return run.attackAnim > 0 ? Math.sin((1 - run.attackAnim / 0.3) * Math.PI) * 16 : 0;
  }
  function runEnemyLunge() {
    const bt = run.bt;
    if (run.phase === "battle" && bt) {
      if (bt.stage === "e_windup") return -10 * Math.min(1, bt.t / Math.max(0.01, bt.dur));
      if (bt.stage === "e_strike") {
        const hitAt = bt.hitAt || 0.15;
        if (bt.t < hitAt) return -110 * (bt.t / hitAt);
        return -110 * (1 - Math.pow(Math.min(1, (bt.t - hitAt) / Math.max(0.01, bt.dur - hitAt)), 2));
      }
      return 0;
    }
    return e_attackLunge();
  }
  function e_attackLunge() {
    const e = run.enemy;
    return e && e.attackAnim > 0 ? -Math.sin((1 - e.attackAnim / 0.35) * Math.PI) * 20 : 0;
  }
  function drawRunPopups() {
    if (!run.popups || !run.popups.length) return;
    const S = SCALE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const p of run.popups) {
      const k = Math.max(0, Math.min(1, p.t / p.life));
      const alpha = k < 0.62 ? 1 : Math.max(0, 1 - (k - 0.62) / 0.38);
      if (alpha <= 0) continue;
      const pop = k < 0.14 ? 0.72 + (k / 0.14) * 0.36 : 1;
      const size = Math.round((p.big ? 10.5 : 8.5) * S * pop);
      const x = Math.round(p.x * S);
      const y = Math.round((p.y - 28 * (1 - Math.pow(1 - k, 2))) * S);
      ctx.font = "bold " + size + "px ui-monospace, Menlo, Consolas, monospace";
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(2, Math.round(2 * S * 0.8));
      ctx.strokeStyle = "#2a1a10";
      ctx.strokeText(p.text, x, y);
      ctx.fillStyle = p.col || "#ffe07a";
      ctx.fillText(p.text, x, y);
    }
    ctx.restore();
  }
  function drawRunEnemy() {
    const e = run.enemy;
    if (!e || !runInfo || !runInfo.enemies) return;
    const S = SCALE;
    const cellW = runInfo.cellW || 112;
    const cellH = runInfo.cellH || 104;
    const infoE = runInfo.enemies[e.def.visual || e.key] || runInfo.enemies[e.key];
    if (!infoE) return;
    const frames = infoE.frames || 8;
    const bt = run.bt;
    let ef = Math.floor(run.animT * 5.5) % 4;
    if (e.hurtT > 0) ef = 7;
    else if (run.phase === "battle" && bt && (bt.stage === "e_windup" || bt.stage === "e_strike")) {
      const k = bt.stage === "e_windup"
        ? Math.min(1, bt.t / Math.max(0.01, bt.dur)) * 0.33
        : 0.34 + Math.min(1, bt.t / Math.max(0.01, bt.dur)) * 0.66;
      ef = 4 + Math.min(2, Math.floor(k * 3));
    } else if (run.phase === "battle" && bt && bt.stage === "win") {
      ef = 7;
    } else if (e.attackAnim > 0) {
      const p = 1 - Math.max(0, Math.min(1, e.attackAnim / 0.35));
      ef = 4 + Math.min(2, Math.floor(p * 3));
    }
    const frameIdx = (infoE.index || 0) * frames + ef;
    const extra = e.def.scale || 1;
    const sc = S * extra;
    let ex = RUN_ENEMY_X + runEnemyLunge();
    if (run.phase === "battle" && bt && bt.shake > 0 && bt.stage === "p_strike" && bt.hitDone) ex += Math.sin(bt.t * 85) * 3.5;
    if (e.hurtT > 0) ex += Math.sin(e.hurtT * 55) * 3.5;
    const winning = run.phase === "battle" && bt && bt.stage === "win";
    const winK = winning ? Math.min(1, bt.t / Math.max(0.01, bt.dur)) : 0;
    drawShadow(ctx, ex, RUN_STAND_Y + 1, 34 * extra, S);
    if (winning) ctx.globalAlpha = Math.max(0.12, 1 - winK * winK);
    // Runde 47: Varianten-Tint je Runde (normal = Original-Sheet)
    const variant = run.variant || "normal";
    const varSheet = variant !== "normal" && runEnemyVariants[variant] ? runEnemyVariants[variant][infoE.index || 0] : null;
    if (varSheet) {
      const dx = Math.round(ex * S - (cellW / 2) * sc);
      const dy = Math.round((RUN_STAND_Y + 1 - winK * 3) * S - 101 * sc);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(varSheet, ef * cellW, 0, cellW, cellH, dx, dy, Math.round(cellW * sc), Math.round(cellH * sc));
    } else if (runEnemySheet) {
      const dx = Math.round(ex * S - (cellW / 2) * sc);
      const dy = Math.round((RUN_STAND_Y + 1 - winK * 3) * S - 101 * sc);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(runEnemySheet, frameIdx * cellW, 0, cellW, cellH, dx, dy, Math.round(cellW * sc), Math.round(cellH * sc));
    }
    if (varSheet) {
      // Kosmetische Partikel um den Gegner: Schnee bei Reif/Nacht, Glut bei Dämmerung
      const cols = variant === "daemmer" ? ["#ffb56a", "#ff8f5a"] : ["#e8f4ff", "#bfe0f5"];
      for (let i = 0; i < 3; i++) {
        const ph = run.animT * (0.6 + i * 0.17) + i * 2.1;
        const px2 = ex + Math.sin(ph) * (24 + i * 7) + (i - 1) * 6;
        const py2 = RUN_STAND_Y - 46 - i * 13 + Math.cos(ph * 1.3) * 6;
        ctx.globalAlpha = (winning ? Math.max(0, 1 - winK) : 1) * (0.62 + 0.28 * Math.sin(ph * 2));
        ctx.fillStyle = cols[i % 2];
        const sz = (i === 0 ? 2 : 1.5) * S;
        ctx.fillRect(Math.round(px2 * S), Math.round(py2 * S), sz, sz);
      }
    }
    ctx.globalAlpha = 1;
    // Lebensbalken über dem Gegner (Shakes-&-Fidget-Stil)
    const bw = Math.round(58 * extra * S), bh = Math.round(5 * S);
    const bx = Math.round(ex * S - bw / 2), by = Math.round((RUN_STAND_Y - 80 * extra) * S);
    const pct = e.maxHp > 0 ? Math.max(0, Math.min(1, e.hp / e.maxHp)) : 0;
    ctx.fillStyle = "rgba(20, 14, 10, 0.9)";
    ctx.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
    ctx.fillStyle = "#3a2418";
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = e.phase2 || e.enraged ? "#ff9a5a" : "#d9574a";
    ctx.fillRect(bx, by, Math.round(bw * pct), bh);
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    ctx.fillRect(bx, by, Math.round(bw * pct), Math.round(bh / 3));
    if (winning) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = Math.max(0, 1 - winK * 0.9);
      ctx.fillStyle = "#ffe07a";
      ctx.font = "bold " + Math.round(8 * S) + "px ui-monospace, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("BESIEGT!", Math.round(ex * S), Math.round((RUN_STAND_Y - 92 * extra) * S));
      ctx.restore();
    }
  }
  function drawRun() {
    const S = SCALE;
    const area = runArea(run.areaIndex);
    const img = runBgImgs[area.id] || runBgImgs[RUN_FALLBACK_AREAS[run.areaIndex] && RUN_FALLBACK_AREAS[run.areaIndex].id];
    if (img) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, CW, CH);
    } else {
      ctx.fillStyle = "#24332a";
      ctx.fillRect(0, 0, CW, CH);
    }
    drawRunParticles();
    // Spieler
    const meta = run.meta || (run.animalId ? metaOf(run.animalId) : null);
    if (meta && run.animalId && images[run.animalId]) {
      const lunge = runPlayerLunge();
      const shake = run.hurtT > 0 ? Math.sin(run.hurtT * 60) * 2.6 : 0;
      const px = Math.round(run.playerX + lunge + shake);
      // Lebensbalken über dem eigenen Tier
      const pct = run.maxHp > 0 ? Math.max(0, Math.min(1, run.hp / run.maxHp)) : 0;
      const pbw = Math.round(58 * S), pbh = Math.round(5 * S);
      const pbx = Math.round(px * S - pbw / 2), pby = Math.round((RUN_STAND_Y - meta.footY - 24) * S);
      ctx.fillStyle = "rgba(20, 14, 10, 0.9)";
      ctx.fillRect(pbx - 3, pby - 3, pbw + 6, pbh + 6);
      ctx.fillStyle = "#3a2418";
      ctx.fillRect(pbx, pby, pbw, pbh);
      ctx.fillStyle = pct <= 0.35 ? "#d9574a" : "#6fbf5a";
      ctx.fillRect(pbx, pby, Math.round(pbw * pct), pbh);
      ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
      ctx.fillRect(pbx, pby, Math.round(pbw * pct), Math.round(pbh / 3));
      drawShadow(ctx, px, RUN_STAND_Y + 1, meta.shadowW, S);
      const clip = runPlayerClip(meta);
      const count = Math.max(1, clip.count || 1);
      const fIdx = (clip.start || 0) + (Math.floor((run.animT * 1000) / Math.max(40, clip.ms || 160)) % count);
      drawFrame(ctx, animalSheet(run.animalId), meta, fIdx, px, RUN_STAND_Y, 1, S);
      const gear = equippedGear(run.animalId);
      if (gear && gear.length) drawGearAt(ctx, run.animalId, gear, px, RUN_STAND_Y, 1, S);
      if (run.phase !== "result") drawRunWishBubble(px, RUN_STAND_Y, meta);
    }
    drawRunEnemy();
    drawRunPopups();
    drawRunFx();
  }

  /* ---------- Test-Hooks & Eingabe ---------- */
  // Runde 48: Snapshot mit Pfad, Welle, Gegnerstufe, Trefferchancen und Tier-Level (round = Welle als Alias).
  function runSnapshot() {
    const list = runAreas();
    const wave = run.wave || 1;
    const pathDef = run.path || P.runPath(run.pathId);
    const fUp = runUpcomingFightNumber();
    const enemy = run.enemy;
    const accNow = run.active ? (run.phase === "battle" ? run.acc : runCurrentAcc(0)) : 0;
    const evaNow = run.active ? (run.phase === "battle" ? run.eva : runCurrentEva(0)) : 0;
    const unlockedPaths = P.runPathsWithState(runRecord.bossKills || 0).filter((p) => p.unlocked).map((p) => p.id);
    return {
      active: run.active,
      phase: run.phase,
      outcome: run.outcome,
      path: run.pathId,
      pathName: pathDef.name,
      round: wave,
      wave,
      roundName: pathDef.name,
      variant: run.variant || P.runRoundVariant(wave),
      enemyLevel: run.enemyLevel || 1,
      bossesDefeated: run.bossesDefeated || 0,
      fightNo: (wave - 1) * RUN_WAVE_FIGHTS + fUp,
      fightInWave: fUp,
      bossIn: fUp >= RUN_WAVE_FIGHTS ? 0 : RUN_WAVE_FIGHTS - fUp,
      unlockedPaths,
      crystals: Object.assign({}, run.bag.crystals || {}),
      crystalDrops: Object.assign({}, run.crystalDrops || {}),
      firstAreaWon: Object.assign({}, run.firstAreaWon || {}),
      bossBonusGems: 0,
      bossGemGain: run.bossGemGain || 0,
      areaIndex: run.areaIndex,
      area: runArea(run.areaIndex).name,
      areaId: runArea(run.areaIndex).id,
      areasTotal: list.length,
      node: run.node,
      nodesTotal: RUN_WAVE_NODE_COUNT,
      fightsTotal: RUN_WAVE_FIGHTS,
      defeated: run.defeated,
      animal: run.animalId,
      name: run.name,
      job: run.job,
      stats: run.st ? { attack: run.st.attack, defense: run.st.defense, health: run.st.health, speed: run.st.speed, stamina: run.st.stamina } : null,
      animalLevel: run.level || 1,
      animalXp: run.animalXp || 0,
      animalXpResult: run.animalXpResult ? Object.assign({}, run.animalXpResult) : null,
      specialty: run.specialty ? { name: run.specialty.name, stage: run.specialty.stage, stageLevel: run.specialty.stageLevel, text: run.specialty.text } : null,
      acc: Math.round(accNow * 10000) / 10000,
      eva: Math.round(evaNow * 10000) / 10000,
      enemyAcc: enemy ? enemy.acc : null,
      enemyEva: enemy ? enemy.eva : null,
      hitChance: enemy && run.active ? P.runHitChance(accNow, enemy.eva || 0) : null,
      enemyHitChance: enemy && run.active ? P.runEnemyHitChance(enemy.acc != null ? enemy.acc : 0.8, evaNow) : null,
      hp: Math.round(run.hp * 10) / 10,
      maxHp: run.maxHp,
      stamina: run.stamina,
      maxStamina: run.maxStamina,
      rations: run.rations,
      shield: run.shield,
      attackBonus: run.attackBonus,
      exhausted: run.stamina <= 0,
      hasteNext: run.hasteNext,
      timeLeft: Math.round(run.timeLeft * 10) / 10,
      elapsed: Math.round(run.elapsed * 10) / 10,
      bag: { res: Object.assign({}, run.bag.res), gems: run.bag.gems, gold: run.bag.gold || 0, crystals: Object.assign({}, run.bag.crystals || {}) },
      bagCount: runBagCount(),
      renownEarned: run.renownEarned,
      wishSym: run.wishSym,
      wishId: RUN_SYMBOLS[run.wishSym] ? RUN_SYMBOLS[run.wishSym].id : null,
      choices: run.phase === "event" ? run.choices.slice() : [],
      eventT: Math.round(run.eventT * 10) / 10,
      eventTime: RUN_EVENT_TIME,
      specialCd: Math.round(run.specialCd * 10) / 10,
      canSpecial: runCanSpecial(),
      enemy: run.enemy ? {
        key: run.enemy.key, name: run.enemy.name, hp: Math.round(run.enemy.hp * 10) / 10, maxHp: run.enemy.maxHp, atk: run.enemy.atk,
        armor: run.enemy.armor, acc: run.enemy.acc, eva: run.enemy.eva, level: run.enemy.level,
        stun: run.enemy.stun, enraged: run.enemy.enraged, phase2: run.enemy.phase2,
        weakenT: Math.round(run.enemy.weakenT * 10) / 10, healUsed: run.enemy.healUsed,
      } : null,
      banked: run.banked ? JSON.parse(JSON.stringify(run.banked)) : null,
      eggReward: run.eggReward,
      record: JSON.parse(JSON.stringify(runRecord)),
      gemsWallet,
      bagText: runBagEl ? runBagEl.textContent : "",
      resultTitle: runResultTitleEl && !runResultEl.hidden ? runResultTitleEl.textContent : "",
      cardsVisible: !!runCardsEl && !runCardsEl.hidden,
      returnScene: run.returnScene,
      returnCityPlace: run.returnCityPlace,
      // Runde 41: Shakes-&-Fidget-Kampf
      bt: run.bt ? { stage: run.bt.stage, t: Math.round(run.bt.t * 100) / 100, dur: run.bt.dur, hitDone: !!run.bt.hitDone, special: !!run.bt.special, killed: !!run.bt.killed } : null,
      turn: runTurnInfo(),
      popups: run.popups ? run.popups.length : 0,
      turnText: runTurnEl && !runTurnEl.hidden ? runTurnEl.textContent : "",
      playerTurn: !!(runPlayerEl && runPlayerEl.classList.contains("is-turn")),
      enemyTurn: !!(runEnemyEl && runEnemyEl.classList.contains("is-turn")),
    };
  }
  function runFast(seconds) {
    let left = Math.max(0, Number(seconds) || 0);
    let guard = 0;
    while (left > 1e-6 && run.active && run.phase !== "result" && guard++ < 30000) {
      const dt = Math.min(1 / 30, left);
      updateRun(dt, true);
      left -= dt;
    }
    if (run.active) {
      updateRunHud(true);
      drawScene();
    }
    return runSnapshot();
  }
  function bindRunInput() {
    if (runSpecialBtn) runSpecialBtn.addEventListener("click", () => useRunSpecial());
    if (runRationBtn) runRationBtn.addEventListener("click", () => useRunRation(false));
    if (runQuitBtn) runQuitBtn.addEventListener("click", () => { if (run.active && run.phase !== "result") finishRun("quit"); });
    // Runde 48: Kein Sofort-Neustart mehr – zurück zur Wildfahrtlichtung und Vorbereitung öffnen.
    if (runAgainBtn) runAgainBtn.addEventListener("click", () => {
      if (!(run.active && run.phase === "result")) return;
      leaveRun();
      if (sceneMode === "wild") openWildPicker();
      updateWildUi();
    });
    if (runLeaveBtn) runLeaveBtn.addEventListener("click", () => leaveRun());
    document.addEventListener("keydown", (ev) => {
      if (!run.active || run.phase === "result") return;
      const t = ev.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (ev.code === "Space") {
        ev.preventDefault();
        useRunSpecial();
      } else if (ev.key === "f" || ev.key === "F" || ev.key === "r" || ev.key === "R") {
        ev.preventDefault();
        useRunRation(false);
      }
    });
  }
  bindRunInput();

  function tick(now) {
    if (!lastT) lastT = now;
    const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    if (ready && !failed) {
      try {
        elapsed += dt;
        if (run.active) updateRun(dt); else update(dt);
        drawScene();
        if (modalOpen) for (const card of bookCanvases) drawCard(card);
        if (petOpen) drawPetCanvas();
        if (workOpen) for (const card of workCards) drawCard(card);
        if (cityOpen) for (const card of cityCards) drawCityCard(card);
        if (penOpen) for (const card of penCards) drawCard(card);
      } catch (err) {
        failed = true;
        errorEl.hidden = false;
        console.error(err);
      }
    }
    requestAnimationFrame(tick);
  }

  async function init() {
    try {
      const res = await fetch(BASE + "animals.json", { cache: "no-store" });
      if (!res.ok) throw new Error("Manifest fehlt");
      // keep `manifest` unset until every image is here, so the tick loop
      // never draws with half-loaded assets
      const data = await res.json();
      // Runde 43: Bilder der Hausstufen vorladen, damit der Skin-Wechsel sofort umschaltet
      const houseLvList = data.scene.house && Array.isArray(data.scene.house.levels) ? data.scene.house.levels : [];
      await Promise.all(houseLvList.map((lv) => loadImage(BASE + lv.src).then((im) => { houseLevelImgs[lv.id] = im; }).catch(() => {})));
      applyFarmScale(data);
      const propDefs = Array.isArray(data.scene.props) ? data.scene.props : [];
      const extraProps = propDefs.filter((p) => p.id !== "shed");
      const out = data.scene.outside || {};
      const [bgImg, frontImg, shadowSprite, shedSprite, skyMask, cloudsImg, cloudShadowsImg, lightPool, lightHalo, outsideBg, blockSprite, logSprite, hareSprite, cityBg, cityDepth, cityTruck, cityBirds, cityOutlineList, meadowBg, wildBg, penBackSprite, penFrontSprite, mailboxSprite, puddleSprite, grassSprite, crateSprite, decoSpriteList, sceneSpriteList, ...rest] = await Promise.all([
        loadImage(BASE + data.scene.bg),
        loadImage(BASE + data.scene.front),
        loadImage(BASE + data.scene.shadow),
        data.scene.shed ? loadImage(BASE + data.scene.shed.src) : Promise.resolve(null),
        data.scene.skyMask ? loadImage(BASE + data.scene.skyMask) : Promise.resolve(null),
        data.scene.clouds ? loadImage(BASE + data.scene.clouds.src) : Promise.resolve(null),
        data.scene.cloudShadows ? loadImage(BASE + data.scene.cloudShadows.src) : Promise.resolve(null),
        data.scene.lightPool ? loadImage(BASE + data.scene.lightPool) : Promise.resolve(null),
        data.scene.lightHalo ? loadImage(BASE + data.scene.lightHalo) : Promise.resolve(null),
        out.bg ? loadImage(BASE + out.bg) : Promise.resolve(null),
        out.block ? loadImage(BASE + out.block.src) : Promise.resolve(null),
        out.log ? loadImage(BASE + out.log.src) : Promise.resolve(null),
        data.scene.hares ? loadImage(BASE + data.scene.hares.src) : Promise.resolve(null),
        data.scene.city ? loadImage(BASE + data.scene.city.bg) : Promise.resolve(null),
        data.scene.city && data.scene.city.depth ? loadImage(BASE + data.scene.city.depth) : Promise.resolve(null),
        data.scene.city && data.scene.city.truck ? loadImage(BASE + data.scene.city.truck.src) : Promise.resolve(null),
        data.scene.city && data.scene.city.birds ? loadImage(BASE + data.scene.city.birds.src) : Promise.resolve(null),
        data.scene.city && Array.isArray(data.scene.city.outlines) ? Promise.all(data.scene.city.outlines.map((o) => loadImage(BASE + o.src).then((img) => Object.assign({}, o, { img })).catch(() => null))) : Promise.resolve([]),
        data.scene.meadow && data.scene.meadow.bg ? loadImage(BASE + data.scene.meadow.bg) : Promise.resolve(null),
        data.scene.wild && data.scene.wild.bg ? loadImage(BASE + data.scene.wild.bg) : Promise.resolve(null),
        data.scene.pen ? loadImage(BASE + data.scene.pen.back) : Promise.resolve(null),
        data.scene.pen ? loadImage(BASE + data.scene.pen.front) : Promise.resolve(null),
        data.scene.mailbox ? loadImage(BASE + data.scene.mailbox.src) : Promise.resolve(null),
        data.scene.puddle ? loadImage(BASE + data.scene.puddle.src) : Promise.resolve(null),
        data.scene.grass ? loadImage(BASE + data.scene.grass.src) : Promise.resolve(null),
        data.scene.crate ? loadImage(BASE + data.scene.crate.src) : Promise.resolve(null),
        data.scene.decos ? Promise.all(data.scene.decos.map((d) => loadImage(BASE + d.src))) : Promise.resolve([]),
        data.scene.sceneDecos ? Promise.all(data.scene.sceneDecos.map((d) => loadImage(BASE + d.src))) : Promise.resolve([]),
        ...extraProps.map((p) => loadImage(BASE + p.src)),
        ...data.animals.map((m) => loadImage(BASE + m.sheet)),
      ]);
      // Runde 37: Sprite-Sheet der frei platzierbaren Ausrüstung
      const equipSheet = data.scene.equipment ? await loadImage(BASE + data.scene.equipment.sheet) : null;
      equipSheetImg = equipSheet;
      // Runde 43: Glasebene des Brutkastens (über dem Ei)
      incubatorGlassImg = data.scene.incubator && data.scene.incubator.glassSrc ? await loadImage(BASE + data.scene.incubator.glassSrc).catch(() => null) : null;
      // Runde 44: Ressourcen-Gruppen (Bäume/Steine/Erz) und Kleintiere der Rohstoffgebiete
      await loadOutsideAssets(out);
      // Runde 45: Steintafeln der Farm-Ausgänge + Metadaten für Brunnenwiese/Wildfahrtlichtung
      await loadRound45Assets();
      bg = bgImg;
      front = frontImg;
      shadowImg = shadowSprite;
      skyMaskImg = skyMask;
      cloudsSheet = cloudsImg;
      cloudShadowsSheet = cloudShadowsImg;
      lightPoolImg = lightPool;
      lightHaloImg = lightHalo;
      manifest = data;
      props = propDefs;
      // Runde 21: Lager, Tier-Produkte und Brutkasten aus dem Manifest
      storageDef = data.scene.storage || null;
      prodDefs = data.scene.products || [];
      prodByAnimal = {};
      for (const pr of prodDefs) prodByAnimal[pr.animal] = pr;
      incubator.def = data.scene.incubator || null;
      incubator.price = P.INCUBATOR_GOLD;
      incubator.hatchSec = (data.scene.city && data.scene.city.incubator && data.scene.city.incubator.hatchSec) || (incubator.def && incubator.def.hatchSec) || 25;
      outsideBgImg = outsideBg;
      blockImg = blockSprite;
      logImg = logSprite;
      outsideInfo = out;
      hareSheet = hareSprite;
      hareInfo = data.scene.hares || null;
      cityBgImg = cityBg;
      meadowBgImg = meadowBg;
      wildBgImg = wildBg;
      cityDepthImg = cityDepth;
      setupCityDepth();
      truckImg = cityTruck;
      birdSheet = cityBirds;
      cityInfo = data.scene.city || null;
      birdInfo = (data.scene.city && data.scene.city.birds) || null;
      // Runde 42: Hover-Outlines (weiße Silhouetten) übernehmen und Szenen-Cache neu aufbauen
      cityOutlines = {};
      for (const o of (cityOutlineList || [])) if (o && o.img) cityOutlines[o.id] = o;
      truckSil = null;
      resetCityScene();
      initCityUiExtras();
      // Runde 30: Wildpfad-Assets (vier Gebiete + Gegner-Sheet)
      runInfo = null;
      runEnemySheet = null;
      try {
        const runRes = await fetch(BASE + "run.json", { cache: "no-store" });
        if (runRes.ok) {
          runInfo = await runRes.json();
          const areasById = {};
          for (const a of runInfo.areas || []) areasById[a.id] = a;
          runInfo.areas = RUN_FALLBACK_AREAS.map((f) => Object.assign({}, f, areasById[f.id] || {}));
          for (const a of runInfo.areas) if (a.bg) runBgImgs[a.id] = await loadImage(BASE + a.bg);
          if (runInfo.sheet) runEnemySheet = await loadImage(BASE + runInfo.sheet);
          // Runde 47: Palettenvarianten für die Endlos-Runden aus dem geladenen Sheet bauen
          buildRunEnemyVariants();
        }
      } catch (err) {
        console.warn("Wildpfad-Assets fehlen:", err);
      }
      penBackImg = penBackSprite;
      penFrontImg = penFrontSprite;
      mailboxImg = mailboxSprite;
      puddleImg = puddleSprite;
      grassImg = grassSprite;
      grassInfo = data.scene.grass || null;
      crateImg = crateSprite;
      crateInfo = data.scene.crate || null;
      decoDefs.length = 0;
      for (const d of data.scene.decos || []) decoDefs.push(d);
      for (const k of Object.keys(decoImgs)) delete decoImgs[k];
      decoDefs.forEach((d, i) => { decoImgs[d.id] = (decoSpriteList && decoSpriteList[i]) || null; });
      // Runde 22: Szene-Grafiken fuer die Layout-Werkstatt
      sceneDecoDefs = Array.isArray(data.scene.sceneDecos) ? data.scene.sceneDecos : [];
      for (const k of Object.keys(sceneDecoImgs)) delete sceneDecoImgs[k];
      sceneDecoDefs.forEach((d, i) => { sceneDecoImgs[d.id] = (sceneSpriteList && sceneSpriteList[i]) || null; });
      penInfo = data.scene.pen || null;
      initPuddles();
      rosterMax = (data.scene.roster && data.scene.roster.max) || 10;
      penIds = ((data.scene.roster && data.scene.roster.penStart) || ["chicken", "peacock"]).slice();
      updateGemsHud(null);
      updatePurse(false);
      hareTimer = HARE_FIRST; // Runde 24: 0 – Hasen sind nach dem Neuladen sofort da
      workStations = data.scene.work && Array.isArray(data.scene.work.stations) ? data.scene.work.stations : [];
      for (const st of workStations) if (!assignments[st.id]) assignments[st.id] = [];
      extraProps.forEach((p, i) => {
        propImgs[p.id] = rest[i];
      });
      if (shedSprite) propImgs.shed = shedSprite;
      const sheets = rest.slice(extraProps.length);
      // Runde 16: Layout, dynamische Wege und erstes Gras
      initLayout();
      // Runde 22: gespeichertes Layout aus diesem Browser anwenden
      sceneItems = [];
      sceneItemUid = 1;
      const hadSavedLayout = loadSavedLayout();
      applyCityShiftDom();
      initGrass();
      seedSky();
      if (data.scene.shed && shedSprite) {
        const s = data.scene.shed;
        shedImg = shedSprite;
        const sc = document.createElement("canvas");
        sc.width = Math.max(1, Math.round(s.w));
        sc.height = Math.max(1, Math.round(s.h));
        shedAlphaW = sc.width; shedAlphaH = sc.height;
        const sctx = sc.getContext("2d", { willReadFrequently: true });
        sctx.imageSmoothingEnabled = false;
        sctx.drawImage(shedSprite, 0, 0, sc.width, sc.height);
        const spx = sctx.getImageData(0, 0, sc.width, sc.height).data;
        const sarr = new Uint8Array(sc.width * sc.height);
        for (let p = 0, q = 3; p < sarr.length; p++, q += 4) sarr[p] = spx[q];
        shedAlpha = sarr;
      }
      loadRemovedIds();
      manifest.animals.forEach((m, i) => {
        images[m.id] = sheets[i];
        // alpha masks for pixel-accurate clicks
        const sheet = sheets[i];
        const off = document.createElement("canvas");
        off.width = sheet.naturalWidth;
        off.height = sheet.naturalHeight;
        const octx = off.getContext("2d", { willReadFrequently: true });
        octx.drawImage(sheet, 0, 0);
        const px = octx.getImageData(0, 0, off.width, off.height).data;
        const arr = new Uint8Array(off.width * off.height);
        for (let p = 0, q = 3; p < arr.length; p++, q += 4) arr[p] = px[q];
        alphas[m.id] = { w: off.width, a: arr };
        // Runde 39: Testzustand ohne Starttiere – gekaufte Tiere werden unten aus dem Fortschritt geladen.
      });
      loadProgress();
      applyProgressToWorld();
      spawnOwnedAnimals();
      // Runde 12: Tiere, die im Gehege starten, stehen von Anfang an im geschlossenen Gehege
      // (über die Breite verteilt, damit sie sich nicht überlagern)
      const penStart = animals.filter((a) => inPen(a.id));
      penStart.forEach((a, i) => {
        placeInPen(a, true);
        const s = penSpot(a);
        const mid = (s.lo + s.hi) / 2;
        const span = (s.hi - s.lo) / 2;
        const k = penStart.length > 1 ? (i / (penStart.length - 1)) * 2 - 1 : 0;
        a.x = mid + k * span * 0.75;
        a.penTX = a.x;
        a.dir = i % 2 ? -1 : 1;
      });
      if (hadSavedLayout) for (const a of animals) if (!stationOfAnimal(a.id) && !inPen(a.id)) clampRoam(a);
      loadStatOverrides();
      updateSiteTags();
      setupSkyColMask();
      updateHud();
      drawScene();
      ready = true;
      scheduleFit();
      // small hook for manual stepping (the embedded preview pauses rAF while hidden)
      window.__ranchPreview = {
        step(dt) {
          elapsed += dt;
          if (run.active) updateRun(Number(dt) || 0); else update(dt);
          drawScene();
          if (modalOpen) for (const card of bookCanvases) drawCard(card);
          if (petOpen) drawPetCanvas();
          if (workOpen) for (const card of workCards) drawCard(card);
          if (cityOpen) for (const card of cityCards) drawCityCard(card);
          if (penOpen) for (const card of penCards) drawCard(card);
        },
        run: runSnapshot,
        runPick(id) { if (runPickState(id).ok) { runPick = id; return true; } return false; },
        runStart(id, pathId) { return startRun(id, pathId); },
        // Runde 48: Run-Vorbereitung öffnen/schließen (Pfad, Tier, Boss-Tipp) und Pfadliste
        runPrepare(open) {
          const want = open === undefined ? true : !!open;
          if (want) {
            if (run.active && run.phase === "result") leaveRun();
            if (sceneMode !== "wild") enterWild();
            openWildPicker();
          } else {
            closeWildPicker();
          }
          return wildSnapshot();
        },
        runPaths() { return P.runPathsWithState(runRecord.bossKills || 0); },
        runSpecial() { return useRunSpecial(); },
        runRation() { return useRunRation(false); },
        runChoose(i) { return chooseRunEvent(i, false); },
        runFast(sec) { return runFast(sec); },
        runLeave() { return leaveRun(); },
        runRecord() { return JSON.parse(JSON.stringify(runRecord)); },
        // Runde 48: Nur für Tests – springt im laufenden Run auf Welle n (1..50) und startet die Reise neu.
        runSetRound(n) {
          if (!run.active || run.phase === "result") return false;
          const nn = Math.max(1, Math.min(50, Math.floor(Number(n) || 1)));
          const plan = P.runWavePlan(run.pathId, nn);
          run.wave = nn;
          run.round = nn;
          run.enemyLevel = plan.enemyLevel;
          run.variant = plan.variant;
          run.bossesDefeated = Math.max(run.bossesDefeated || 0, nn - 1);
          run.firstAreaWon = {};
          run.crystalDrops = emptyRunCrystals();
          run.bossBonusGems = 0;
          run.node = 0;
          run.areaIndex = plan.areaIndex;
          run.pendingNext = 0;
          run.nextNode = 0;
          run.enemy = null;
          run.bt = null;
          run.choices = [];
          run.eventT = 0;
          run.fightInWave = 1;
          if (runEnemyEl) runEnemyEl.hidden = true;
          if (runCardsEl) runCardsEl.hidden = true;
          if ((runRecord.bestWave || 0) < nn) runRecord.bestWave = nn;
          saveRunRecord();
          run.timeLeft = Math.max(run.timeLeft, 120);
          run.phase = "travel";
          run.phaseT = 0;
          run.travelDur = runTravelDuration();
          run.playerX = 32;
          initRunParticles(run.areaIndex);
          showRunAnnounce("Welle " + nn + " · " + runArea(run.areaIndex).name, "Gegnerstufe " + run.enemyLevel + " · +75 s Abendglocke");
          updateRunHud(true);
          return true;
        },
        // Runde 39: Hooks für Langzeitspielwert-Tests
        progress() {
          const pr = P.xpProgress(xp);
          return {
            level: pr.level, xp, xpInto: pr.into, xpNeed: pr.need, gold, gems: gemsWallet, keys: dungeonKeys, keyPity, hareKeysFound,
            renown: runRecord.renown, arenaWins: Object.assign({}, arenaWins), dungeonWins: Object.assign({}, dungeonWins),
            goldFromRuns, bankLog: bankLog.map((e) => Object.assign({}, e)),
            orders: orders.slice(), ordersDone, ownedAnimals: [...ownedAnimals], penIds: penIds.slice(),
            owned: { skins: owned.skins.slice(), gear: owned.gear.slice(), decos: owned.decos.slice(), eggs: owned.eggs.slice() },
            animals: animals.map((a) => a.id), products: Object.fromEntries(prodDefs.map((pr) => [pr.id, resources[pr.id] || 0])),
            animalXp: Object.assign({}, animalXpState),
            raw: { stein: resources.stein || 0, holz: resources.holz || 0, erz: resources.erz || 0 },
            tickets: { arena: arenaReport ? Object.assign({}, arenaReport) : null, dungeon: dungeonReport ? Object.assign({}, dungeonReport) : null },
            house: { skin: houseState.skin, unlocked: [1, 2, 3].filter((id) => houseState.unlocked[id]) },
            built: { trog: !!buildState.trog, laterne: !!buildState.laterne },
            affection: { points: { ...affection.points }, lastGain: { ...affection.lastGain } },
          };
        },
        arena(tierId, roll) { return fightArena(tierId, roll); },
        dungeon(bossId, roll) { return fightBoss(bossId, roll); },
        buyAnimal(id) { return buyAnimal(id); },
        buySpecial(id) { return buySpecialItem(id); },
        deliverOrder(slot, useSub) { return deliverOrder(slot, useSub); },
        trade(offerId) { return tradeGoods(offerId); },
        bank() { return { balance: gold, fromRuns: goldFromRuns, log: bankLog.map((e) => Object.assign({}, e)) }; },
        exchangeRenown(times) { return exchangeRenownGoods(times); },
        resetProgress() { try { localStorage.removeItem(PROGRESS_STORE_KEY); } catch (err) { /* egal */ } return true; },
        openPet(id) {
          openPet(id);
        },
        openBook(start) {
          openModal(start || 0);
        },
        closePet() {
          closePet();
        },
        closeModal() {
          if (modalOpen) closeModal();
        },
        openDebug() {
          openDebug();
        },
        closeDebug() {
          closeDebug();
        },
        stats(id) {
          return metaOf(id) ? statsOf(id) : null;
        },
        setStat(id, key, value) {
          return setStat(id, key, value);
        },
        resetStats() {
          resetStats();
        },
        hover(id) {
          hoveredId = animals.some((a) => a.id === id) ? id : null;
          if (hoveredId) shedHovered = false; houseHovered = false;
          drawScene();
          return hoveredId;
        },
        shedHover(on) {
          shedHovered = !!on && !modalOpen && !petOpen && !debugOpen && !mailOpen;
          drawScene();
          return shedHovered;
        },
        houseHover(on) {
          houseHovered = !!on && !modalOpen && !petOpen && !debugOpen && !mailOpen && !houseOpen;
          drawScene();
          return houseHovered;
        },
        hoverAt(x, y) {
          updateHover({ x, y });
          drawScene();
          const sign = exitSignShown();
          return {
            house: houseHovered, shed: shedHovered, storage: hoverStorage, incubator: incubatorHover,
            mailbox: mailboxHovered, pen: penHovered, cityGate: cityGateHovered, wildGate: wildGateHovered, gate: gateHovered,
            lamp: lampHover, animal: hoveredId, sign: sign ? sign.text : null,
          };
        },
        book() {
          return {
            open: modalOpen,
            page: bookPage,
            total: pageCount(),
            busy: bookFlipBusy,
            info: bookInfo.textContent,
            leftTitle: (bookLeft.querySelector(".page__title, .cover__title") || {}).textContent || "",
            rightTitle: (bookRight.querySelector(".page__title") || {}).textContent || "",
            canvases: bookCanvases.length,
            search: bookSearch.value,
            suggestHidden: bookSuggest.hidden,
            suggest: [...bookSuggest.querySelectorAll("button")].map((b) => b.textContent),
            suggestEmpty: !!(bookSuggest.querySelector(".sugg__empty")),
            facts: [...bookRight.querySelectorAll(".facts > div")].map((d) => d.querySelector("dt").textContent + ": " + d.querySelector("dd").textContent),
            lore: (bookRight.querySelector(".page__lore") || {}).textContent || "",
            prevDisabled: bookPrev.disabled,
            nextDisabled: bookNext.disabled,
          };
        },
        pet() {
          return {
            open: petOpen,
            id: currentPetId,
            debugOpen,
            hovered: hoveredId,
            shedHovered,
            overrides: JSON.parse(JSON.stringify(statOverrides)),
            names: { ...petState.names },
            jobs: { ...petState.jobs },
            pets: { ...petState.pets },
            // Runde 43: Zuneigung im Tier-Fenster
            affection: currentPetId ? affectionInfo(currentPetId) : null,
            affectionDom: { fill: petAffFill ? petAffFill.style.width : null, meta: petAffMeta ? petAffMeta.textContent : null, hint: petAffHint ? petAffHint.textContent : null },
            hearts: hearts.length,
            flakes: flakes.map((f) => ({ x: +f.x.toFixed(2), y: +f.y.toFixed(2), fall: +f.fall.toFixed(1) })),
          };
        },
        fit() {
          updateLayoutMode();
          fitStage();
          return viewInfo();
        },
        view() {
          return viewInfo();
        },
        act(id, name) {
          const a = animals.find((o) => o.id === id);
          if (!a) return false;
          if (name !== "eat" && name !== "sleep" && name !== "special") return false;
          if (name === "special" && !a.meta.special) return false;
          startActivity(a, name);
          drawScene();
          return true;
        },
        state() {
          return animals.map((a) => ({
            id: a.id,
            x: +a.x.toFixed(1),
            y: +a.y.toFixed(1),
            mode: a.mode,
            dir: a.dir,
            act: a.act || null,
            clip: clipOf(a).name,
            frame: frameOf(a),
            goal: a.goal || null,
            puddle: a.puddle,
            pathLen: a.path ? a.path.length : 0,
            pathIdx: a.pathIdx || 0,
            inPen: inPen(a.id),
            penMoving: !!a.penMoving,
            dragging: draggedAnimal() === a,
            falling: !!a.fall,
            fall: a.fall ? +(Math.min(1, a.fall.t / a.fall.dur)).toFixed(2) : 0,
            lift: a === draggedAnimal() ? 9 : a.fall ? fallLift(a.fall.t / a.fall.dur) : 0,
          }));
        },
        fx() {
          return {
            splashes: splashes.length,
            elapsed: +elapsed.toFixed(2),
            hearts: hearts.map((h) => ({ x: +h.x.toFixed(1), y: +h.y.toFixed(1), t: +h.t.toFixed(2), life: h.life || 1.4, mini: !!h.mini })),
          };
        },
        held() {
          const a = draggedAnimal();
          if (!a) return null;
          const wc = a.meta.walk || a.meta.idle;
          const frameIdx = Math.floor((elapsed * 1000) / HELD_FRAME_MS) % wc.count;
          const face = SCARED_FACES[a.id] || null;
          return {
            id: a.id,
            frame: wc.start + frameIdx,
            frameMs: HELD_FRAME_MS,
            walkMs: wc.ms,
            scared: !!face,
            eyes: face ? face.eyes.length : 0,
            mouth: !!(face && face.mouth),
            swingHz: HELD_SWING_HZ,
            bob: +Math.sin(elapsed * HELD_SWING_HZ).toFixed(2),
          };
        },
        sky() {
          return {
            clouds: clouds.map((c) => ({ x: +c.x.toFixed(1), y: c.y, w: c.frame.w, speed: c.speed })),
            shadows: cloudShadows.map((s) => ({ x: +s.x.toFixed(1), y: s.y, w: s.frame.w, speed: s.speed })),
            lights: props.filter((p) => p.light).map((p) => ({ x: p.light.x, y: p.light.y, r: p.light.r, baseY: p.baseY })),
            props: props.map((p) => ({ id: p.id, baseY: p.baseY, x: p.x, y: p.y, w: p.w, h: p.h })),
          };
        },
        res() {
          return { ...resources };
        },
        storage() {
          ensureRawDay();
          const p = props.find((q) => q.id === "storage");
          const inc = props.find((q) => q.id === "incubator");
          return {
            open: storageOpen,
            capacity: storageCapacity(),
            used: storageTotal(),
            free: storageFree(),
            items: { ...resources },
            products: prodDefs.map((pr) => ({ id: pr.id, animal: pr.animal, name: pr.name })),
            def: layout.storage ? { x: layout.storage.x, y: layout.storage.y, w: layout.storage.w, h: layout.storage.h, baseY: layout.storage.baseY } : null,
            prop: p ? { x: p.x, y: p.y, baseY: p.baseY, w: p.w, h: p.h } : null,
            hover: hoverStorage,
            hud: resLagerEl ? resLagerEl.textContent : null,
            hudTitle: hudStorageEl ? hudStorageEl.title : null,
            hudFull: !!(hudStorageEl && hudStorageEl.classList.contains("is-full")),
            raw: { stein: resources.stein || 0, holz: resources.holz || 0, erz: resources.erz || 0 },
            rawDaily: { ...rawDaily },
            rawDailyLimit: RAW_DAILY_LIMIT,
            rawYieldSec: RAW_YIELD_SEC,
            rawMax: RAW_MAX,
            rawYield: { ...rawYield },
            rows: storageList ? [...storageList.querySelectorAll(".storage-row")].map((r) => ({ id: r.dataset.item, count: (r.querySelector(".storage-row__count") || {}).textContent || "0" })) : [],
            meter: storageMeter ? storageMeter.textContent : "",
            hint: storageHint ? storageHint.textContent : "",
            workers: animals.filter(isProducingAnimal).map((a) => a.id),
            producing: Object.fromEntries(animals.filter(isProducingAnimal).map((a) => [a.id, productOf(a.id) ? productOf(a.id).id : null])),
            prodList: Object.fromEntries(animals.map((a) => [a.id, productOf(a.id) ? productOf(a.id).id : null])),
            incubatorPropHidden: inc ? !!inc.hidden : null,
          };
        },
        hud() {
          ensureRawDay();
          const raw = {};
          for (const st of workStations) {
            const itemEl = hudRawEls[st.res], valueEl = resRawEls[st.res];
            if (!itemEl || !valueEl) continue;
            raw[st.res] = {
              text: valueEl.textContent,
              title: itemEl.title,
              label: itemEl.getAttribute("aria-label") || "",
              rate: rawRatePerMinute(st),
              workers: (assignments[st.id] || []).length,
              pointerEvents: getComputedStyle(itemEl).pointerEvents,
            };
          }
          const storageName = hudStorageEl ? hudStorageEl.querySelector(".hud__name") : null;
          return {
            raw,
            order: hudRawRow ? [...hudRawRow.querySelectorAll(".hud__item--raw")].map((n) => n.dataset.res) : [],
            storage: {
              name: storageName ? storageName.textContent : "",
              text: resLagerEl ? resLagerEl.textContent : null,
              title: hudStorageEl ? hudStorageEl.title : null,
              label: hudStorageEl ? hudStorageEl.getAttribute("aria-label") || "" : "",
              full: !!(hudStorageEl && hudStorageEl.classList.contains("is-full")),
              pointerEvents: hudStorageEl ? getComputedStyle(hudStorageEl).pointerEvents : null,
            },
            gems: hudGemsEl && resGemsEl ? { text: resGemsEl.textContent, title: hudGemsEl.title, pointerEvents: getComputedStyle(hudGemsEl).pointerEvents } : null,
            hares: hudHaresEl ? {
              visible: !hudHaresEl.hidden,
              title: hudHaresEl.getAttribute("title"),
              label: hudHaresEl.getAttribute("aria-label") || "",
              pointerEvents: getComputedStyle(hudHaresEl).pointerEvents,
            } : null,
            aria: hudEl ? hudEl.getAttribute("aria-label") : "",
          };
        },
        openStorage() {
          return openStorage();
        },
        closeStorage() {
          closeStorage(false);
          return true;
        },
        openMail() {
          return openMail();
        },
        closeMail() {
          closeMail(false);
          return true;
        },
        selectMail(i) {
          if (i < 0 || i >= MAIL_ITEMS.length) return false;
          mailSelected = i;
          if (mailOpen) renderMail();
          return mailSelected;
        },
        toggleMailFlag() {
          return toggleMailFlag();
        },
        mailboxHit(x, y) {
          return mailboxHitTest({ x, y });
        },
        mailboxValid(x, y) {
          return mailboxValid(x, y);
        },
        moveMailbox(x, y) {
          if (!layout.mailbox) return { ok: false, reason: "unknown" };
          if (!mailboxValid(Math.round(x), Math.round(y))) return { ok: false, reason: "invalid" };
          commitMailbox(x, y);
          redrawNow();
          return { ok: true, x: layout.mailbox.x, y: layout.mailbox.y, def: { ...mailboxDef() } };
        },
        mailboxLayout() {
          return {
            layout: layout.mailbox ? { ...layout.mailbox } : null,
            def: mailboxDef() ? { ...mailboxDef() } : null,
            validHere: layout.mailbox ? mailboxValid(layout.mailbox.x, layout.mailbox.y) : false,
            validOnHouse: layout.house ? mailboxValid(layout.house.ax, layout.house.ay - 40) : null,
            validEdge: mailboxValid(34, 200),
          };
        },
        penGlow() {
          const info = penHoverMask();
          if (!info) return null;
          return { w: info.w, h: info.h, pad: info.pad, padTop: info.padTop, staticCount: info.staticCount, protruding: info.protruding, union: info.union.reduce((n, v) => n + v, 0) };
        },
        smoke() {
          if (!smokeSeeded) seedSmoke();
          return {
            anchored: smokeAnchor(),
            wind: +smokeWind().toFixed(2),
            count: smokePuffs.length,
            seeded: smokeSeeded,
            puffs: smokePuffs.map((p) => ({ age: +p.age.toFixed(2), x: +p.x.toFixed(2), y: +p.y.toFixed(2), rise: +p.rise.toFixed(2) })),
          };
        },
        mail() {
          const q = (sel) => (mailSheet ? mailSheet.querySelector(sel) : null);
          return {
            open: mailOpen,
            selected: mailSelected,
            flagUp: mailFlagUp,
            hint: mailHint ? mailHint.textContent : "",
            tabs: mailTabs ? [...mailTabs.querySelectorAll(".mail-tab")].map((b) => b.textContent + (b.classList.contains("is-active") ? "*" : "") + (b.classList.contains("is-unread") ? "!" : "")) : [],
            title: (q(".mail-paper__title") || {}).textContent || "",
            sub: (q(".mail-paper__sub") || {}).textContent || "",
            cover: !!q(".mail-paper__cover"),
            paragraphs: mailSheet ? [...mailSheet.querySelectorAll(".mail-paper__text")].map((n) => n.textContent) : [],
            sign: (q(".mail-paper__sign") || {}).textContent || "",
            read: [...mailRead],
            hover: mailboxHovered,
            icon: !!mailboxImg,
            def: mailboxDef() ? { ...mailboxDef() } : null,
          };
        },
        hitStorage(x, y) {
          return storageHitTest({ x, y });
        },
        storageValid(x, y) {
          return storageValid(x, y);
        },
        moveStorage(x, y) {
          if (!layout.storage) return { ok: false, reason: "unknown" };
          if (!storageValid(Math.round(x), Math.round(y))) return { ok: false, reason: "invalid" };
          commitStorage(x, y);
          redrawNow();
          return { ok: true, x: layout.storage.x, y: layout.storage.y };
        },
        addResource(key) {
          return addResource(key, layout.storage ? layout.storage.x : 320, 150);
        },
        incubatorInfo() {
          const p = props.find((q) => q.id === "incubator");
          const acting = incubatingEgg();
          const progress = {};
          if (acting) progress[acting] = Math.round((incubatorProgressSec || 0) * 1000) / 1000;
          return {
            owned: incubator.owned,
            glass: !!incubatorGlassImg,
            window: incubator.def && incubator.def.window ? Object.assign({}, incubator.def.window) : null,
            price: incubator.price,
            hatchSec: incubator.hatchSec,
            effectiveSec: incubatorEffectiveSec(),
            chickenBonus: chickenHatchBonus(),
            chickenOnFarm: chickenOnFarm(),
            progressSec: Math.round((incubatorProgressSec || 0) * 1000) / 1000,
            queue: currentEggOrder().slice(),
            acting,
            progress,
            hatched: incubator.hatched.slice(),
            eggs: owned.eggs.slice(),
            modalOpen: incubatorModalOpen,
            prop: p ? { x: p.x, y: p.y, baseY: p.baseY, w: p.w, h: p.h, hidden: !!p.hidden } : null,
            def: layout.incubator ? { ...layout.incubator } : null,
            hover: incubatorHover,
            page: cityPage,
            toast: hatchToastT > 0 ? { text: hatchToastText, t: +hatchToastT.toFixed(2) } : null,
          };
        },
        buyIncubator() {
          return buyIncubator();
        },
        hitIncubator(x, y) {
          return incubatorHitTest({ x, y });
        },
        // Runde 48: Hooks für Brutkasten-Fenster, Lager-Upgrade, Forschung, Tier-Level und Testvorrat
        openIncubator() {
          return openIncubator();
        },
        closeIncubator() {
          closeIncubator(false);
          return true;
        },
        storageInfo() {
          syncStorageUpgrade();
          const lvl = storageState.level;
          const active = storageUpgradeActive();
          const rem = storageRemainingMs();
          return {
            level: lvl, max: P.STORAGE_LEVELS, capacity: storageCapacity(), used: storageTotal(), free: storageFree(),
            upgradeTo: storageState.upgradeTo, endsAt: storageState.endsAt, active, remainingMs: rem,
            nextCost: lvl >= P.STORAGE_LEVELS ? null : P.storageUpgradeCost(lvl),
            nextMinutes: lvl >= P.STORAGE_LEVELS ? 0 : P.storageUpgradeMinutes(lvl),
            skipGems: active ? P.storageSkipGems(Math.max(1, rem)) : 0,
            msg: storageMsg,
          };
        },
        buyStorageUpgrade() {
          return buyStorageUpgrade();
        },
        skipStorageUpgrade() {
          return skipStorageUpgrade();
        },
        researchInfo() {
          return {
            state: { loot: researchState.loot || 0, gold: researchState.gold || 0, gems: researchState.gems || 0 },
            bonus: P.researchBonus(researchState),
            lines: P.RESEARCH_LINES.map((line) => {
              const level = Math.round(Number(researchState[line.id]) || 0);
              const cost = P.researchCost(line.id, level);
              return { id: line.id, name: line.name, level, max: P.RESEARCH_MAX, effect: line.effectText(level), cost, missing: cost ? researchMissing(cost) : [], affordable: !!cost && researchMissing(cost).length === 0 };
            }),
            gemsSpent,
          };
        },
        animalLevels() {
          const out = {};
          for (const id of P.ANIMAL_IDS) {
            const xp = animalXpOf(id);
            const info = P.animalXpInfo(xp);
            const spec = P.animalSpecialty(id, info.level);
            out[id] = { xp, level: info.level, next: info.next, into: info.into, need: info.need, spec: spec.name, stage: spec.stage, text: spec.text };
          }
          return out;
        },
        fillTestGoods() {
          applyTestGoods();
          updateHud();
          saveProgress();
          return { stein: resources.stein, holz: resources.holz, erz: resources.erz };
        },
        shopInfo() {
          return {
            place: cityPlace,
            page: cityPage,
            tabs: shopTabs && !shopTabs.hidden ? [...shopTabs.querySelectorAll(".shop-tab")].map((b) => b.textContent + (b.classList.contains("is-active") ? "*" : "")) : [],
            prevDisabled: !!(shopTabs && shopTabs.querySelector(".shop-arrow") && shopTabs.querySelector(".shop-arrow").disabled),
            nextDisabled: !!(shopTabs && shopTabs.querySelectorAll(".shop-arrow")[1] && shopTabs.querySelectorAll(".shop-arrow")[1].disabled),
            secs: cityBody ? [...cityBody.querySelectorAll(".city-sec, .city-item__name, .breeder-row__name, .breeder-row__status, .breeder-intro__name")].map((n) => n.textContent) : [],
            rows: cityBody ? [...cityBody.querySelectorAll(".breeder-row")].map((r) => ({ id: r.dataset.eggRow, status: (r.querySelector(".breeder-row__status") || {}).textContent || "", fill: (r.querySelector(".breeder-row__fill") || {}).style ? r.querySelector(".breeder-row__fill").style.width : "" })) : [],
            note: cityNote ? cityNote.textContent : "",
            hint: cityHint ? cityHint.textContent : "",
            buyDisabled: [...(cityBody ? cityBody.querySelectorAll(".city-buy") : [])].map((b) => ({ text: b.textContent, disabled: !!b.disabled })),
          };
        },
        shopPage(i) {
          if (!cityOpen) return false;
          const pages = cityPagesFor(cityPlace);
          if (i < 0 || i >= pages.length) return false;
          cityPage = i;
          renderCityPlace();
          return true;
        },
        openArea() {
          openArea();
          return sceneMode;
        },
        backToFarm() {
          backToFarm();
          return sceneMode;
        },
        gateHit(x, y) {
          return gateHitTest({ x, y });
        },
        openWork(id) {
          openWork(id);
          return workOpen ? workStationId : null;
        },
        closeWork() {
          closeWork();
        },
        assign(stId, id) {
          return assignAnimal(stId, id);
        },
        unassign(stId, id) {
          return unassignAnimal(stId, id);
        },
        workInfo(stId) {
          return workCycleInfo(stId || workStationId);
        },
        workAll() {
          return workStations.map((st) => workCycleInfo(st.id));
        },
        setWorkCycle(stId, used, regenAgoMs) {
          return setWorkCycleState(stId, used, regenAgoMs);
        },
        helpTab(name) {
          if (name) setSettingsTab(name);
          return settingsTab;
        },
        fauna() { return faunaSnapshot(); },
        faunaReset() { resetFauna(); return faunaSnapshot(); },
        faunaEvent(kind, i) { return triggerFaunaEvent(kind, i); },
        outsideAssets() { return outsideAssetInfo(); },
        work() {
          return {
            mode: sceneMode,
            gateHovered,
            open: workOpen,
            station: workStationId,
            logOn: woodLogOnBlock(),
            woodT: +workTimers.wood.t.toFixed(3),
            chips: chips.length,
            floaters: floaters.map((f) => f.text),
            cards: workCards.length,
            areaUiHidden: !!areaUi && areaUi.hidden,
            hud: resLagerEl ? resLagerEl.textContent : null,
            stations: workStations.map((st) => {
              const cyc = syncWorkCycle(st);
              return {
                id: st.id, name: st.name || WORK_NAME_FALLBACK[st.id] || st.id, res: st.res,
                used: cyc.used, left: Math.max(0, WORK_CAPACITY - cyc.used), stage: Math.min(4, Math.floor(cyc.used / 75)),
                exhausted: cyc.used >= WORK_CAPACITY, rate: Math.round(rawRatePerMinute(st) * 100) / 100,
                workers: (assignments[st.id] || []).map((id, i) => {
                  const a = animalById(id);
                  const v = a ? workerView(st, i, a) : null;
                  return { id, slot: i, clip: v ? v.name : "", idx: v ? v.idx : -1 };
                }),
              };
            }),
          };
        },
        cards() {
          return bookCanvases.map((c) => ({
            id: c.meta.id,
            start: c.clip.start,
            ms: c.clip.ms,
            idx: Math.floor((elapsed * 1000) / c.clip.ms) % c.clip.count,
            drawn: c.drawn || 0,
            elapsed: +elapsed.toFixed(2),
          }));
        },
        hares() {
          return {
            state: hareState,
            timer: Number.isFinite(hareTimer) ? +hareTimer.toFixed(1) : null,
            hint: hudHaresEl ? hudHaresEl.getAttribute("aria-label") || "" : "",
            hintTitle: hudHaresEl ? hudHaresEl.getAttribute("title") : null,
            hintLabel: hudHaresEl ? hudHaresEl.getAttribute("aria-label") || "" : "",
            hintVisible: hudHaresEl ? !hudHaresEl.hidden : false,
            hintClassHere: !!(hudHaresEl && hudHaresEl.classList.contains("is-here")),
            quickLeft: hareQuickLeft,
            scheduled: hareScheduled,
            nominalIn: +Math.max(0, hareNominalAt - elapsed).toFixed(1),
            visits: hareVisits,
            here: hareState !== "away",
            gemsCollected,
            wallet: gemsWallet,
            gemValue: GEM_VALUE,
            delivered: hareDelivered,
            gemTarget: (() => { const t = gemHudTarget(); return { x: +t.x.toFixed(1), y: +t.y.toFixed(1) }; })(),
            flies: gemFlies.map((gf) => ({
              gi: gf.gi,
              phase: gf.t < gf.popDur ? "pop" : "fly",
              t: +gf.t.toFixed(3),
              flyT: +gf.flyT.toFixed(3),
              ox: +gf.ox.toFixed(1),
              oy: +gf.oy.toFixed(1),
              x: +gf.x.toFixed(1),
              y: +gf.y.toFixed(1),
              hareId: gf.hareId,
            })),
            gemNames: gemDefs().map((g) => g.name),
            hovered: hoveredHare,
            hearts: hearts.length,
            floaters: floaters.map((f) => f.text),
            hud: gemEls.map((el) => el.classList.contains("is-have")),
            hudTitle: hudGemsEl ? hudGemsEl.title : "",
            list: hares.map((h) => ({
              id: h.id, color: h.color,
              x: +h.x.toFixed(1), y: +h.y.toFixed(1), air: +(h.air || 0).toFixed(1),
              dir: h.dir, tapped: h.tapped, gem: h.gem, hop: !!h.hop,
              emerging: !!h.emerging, out: +(h.out || 0).toFixed(2), hole: h.hole,
            })),
            holes: hareHoles.map((hl) => ({ x: hl.x, y: hl.y, t: +hl.t.toFixed(2), closing: !!hl.closing })),
          };
        },
        callHares(instant) {
          return callHares(instant === true);
        },
        hareSpawnTest(n) {
          const out = [];
          for (let i = 0; i < (n || 20); i++) {
            const sp = pickHareSpots();
            out.push(sp.map((p) => ({ x: p.x, y: p.y, free: hareSpawnFree(p.x, p.y, false) })));
          }
          return out;
        },
        city() {
          return {
            mode: sceneMode,
            driving: drive.active ? (() => {
              const M = musicApi();
              const ms = M && M.state ? M.state() : null;
              return {
                to: drive.to, t: +drive.t.toFixed(2), dur: drive.dur,
                engine: ms ? ms.engine : null,
                musicArea: ms ? ms.area : null,
                musicTrack: ms && ms.active ? ms.active.name : null,
                musicPlaying: !!(ms && ms.playing),
              };
            })() : null,
            depth: !!cityDepthMap,
            cityUiHidden: !!cityUi && cityUi.hidden,
            travelHidden: !!travelEl && travelEl.hidden,
            travelTitle: travelTitle ? travelTitle.textContent : "",
            wallet: gemsWallet,
            found: gemsCollected,
            purseHud: resGemsEl ? resGemsEl.textContent : null,
            hoverGate: cityGateHovered,
            hoverBuilding: cityHoverBuilding,
            hoverNpc: cityNpcHover,
            npcDialog,
            npcs: npcList().map((n) => ({ id: n.id, name: n.name, role: n.role, x: n.x, y: n.y })),
            npcDialogInfo: npcDialog ? Object.assign({}, NPC_DATA[npcDialog], { visible: !!npcDom("npc-dialog") && !npcDom("npc-dialog").hidden }) : null,
            outlines: Object.keys(cityOutlines),
            scene: (() => { const s = cityScene(); return { flag: Object.assign({}, s.flag), manhole: Object.assign({}, s.manhole), lake: Object.assign({}, s.lake, { benches: s.lake.benches.map((b) => ({ x: b.x, y: b.y })) }), truck: Object.assign({}, s.truck), clock: Object.assign({}, s.clock) }; })(),
            hunt: { active: petHunt.active, phase: petHunt.phase, pending: petHunt.pending, shown: petHunt.shown },
            clouds: cityClouds ? cityClouds.map((c) => ({ x: +c.x.toFixed(1), y: c.y, speed: c.speed })) : [],
            truck: (() => { const td = truckDims(); const tp = cityScene().truck; return { homeBtn: !!cityHome, x: tp.cx, y: tp.groundY, w: td.w, h: td.h, exhaust: td.ex, cargo: truckCargoCount() }; })(),
            door: cityHoverDoor,
            bell: bellPlays,
            clock: cityClockInfo(),
            cityTime: +cityTime.toFixed(2),
            skaters: [],
            kids: cityKidsInfo(),
            people: { saddler: true, speaker: true, arena: true, shop: false, eggs: false },
            pets: Object.fromEntries(["dog", "cat", "mouse"].map((k) => {
              const p = cityPets[k];
              return [k, { active: p.active, x: +p.x.toFixed(1), y: +p.y.toFixed(1), dir: p.dir, route: p.routeId, idx: p.idx, wait: +p.wait.toFixed(2), frozen: p.frozen, occlusion: petOcclusion(p), activity: p.activity, mode: p.mode, pose: p.pose || "", alpha: +(p.alpha === undefined ? 1 : p.alpha).toFixed(2), node: p.node || null, hunt: petHunt.active }];
            })),
            birdsCity: {
              flying: birds.map((b) => ({ x: +b.x.toFixed(1), y: +b.y.toFixed(1), dir: b.dir })),
              perched: perched.filter((q) => q.host === "city").map((q) => ({ x: q.ox, y: q.oy, kind: q.kind })),
            },
            owned: { skins: owned.skins.slice(), gear: owned.gear.slice(), decos: owned.decos.slice(), eggs: owned.eggs.slice() },
            modal: cityOpen ? {
              place: cityPlace,
              title: cityTitle ? cityTitle.textContent : "",
              hint: cityHint ? cityHint.textContent : "",
              note: cityNote ? cityNote.textContent : "",
              purse: cityPurse ? cityPurse.textContent : "",
              items: [...cityBody.querySelectorAll(".city-item")].map((li) => {
                const b = li.querySelector(".city-buy");
                return {
                  id: li.dataset.item,
                  kind: li.dataset.kind || "",
                  name: (li.querySelector(".city-item__name") || {}).textContent || "",
                  price: Number(li.dataset.price),
                  owned: li.classList.contains("is-owned"),
                  equipped: li.classList.contains("is-equipped"),
                  forText: (li.querySelector(".city-item__for") || {}).textContent || "",
                  fx: (li.querySelector(".gear-fx") || {}).textContent || "",
                  btn: b ? b.textContent : "",
                  btnDisabled: !!(b && b.disabled),
                  canBuy: !!(b && b.dataset.buy === "1" && !b.disabled),
                  canEquip: !!(b && b.dataset.equip === "1" && !b.disabled),
                  canUnequip: !!(b && b.dataset.unequip === "1" && !b.disabled),
                };
              }),
              facts: [...cityBody.querySelectorAll(".city-fact")].map((r) => r.querySelector("dt").textContent + ": " + r.querySelector("dd").textContent),
              rank: [...cityBody.querySelectorAll(".city-rank__row")].map((r) => r.querySelector(".city-rank__name").textContent + ":" + r.querySelector(".city-rank__score").textContent),
              cards: cityCards.length,
            } : null,
          };
        },
        goMeadow() {
          enterMeadow();
          return sceneMode;
        },
        meadowLeave() {
          leaveMeadow();
          return sceneMode;
        },
        meadow: meadowSnapshot,
        meadowWait(sec) {
          meadowClock += Math.max(0, Number(sec) || 0);
          updateMeadowUi();
          drawScene();
          redrawNow();
          return meadowSnapshot();
        },
        // Runde 45: Steintafeln, Frösche, Wolken, Eichhörnchen, Vögel, Blätter, Wegweiser-Plaketten
        exitTablet: exitTabletSnapshot,
        frogs() {
          const life = ensureMeadowLife();
          return life.frogs.map((f) => ({
            i: f.i, state: f.state, visible: !!f.visible, x: +f.x.toFixed(1), y: +f.y.toFixed(1),
            spot: f.spot, facing: f.facing, air: !!f.air,
            timer: +(f.state === "hidden" ? Math.max(0, f.hiddenT - f.t) : f.state === "sit" ? Math.max(0, f.sitT) : f.t).toFixed(2),
          }));
        },
        scareFrog(i) {
          const ok = scareMeadowFrog(Number(i));
          if (sceneMode === "meadow") drawScene();
          return ok;
        },
        frogAt(x, y) { return frogHitTest({ x: Number(x), y: Number(y) }); },
        meadowClouds() {
          const life = ensureMeadowLife();
          return life.clouds.map((c) => ({ x: +c.x.toFixed(1), y: c.y, w: c.w, speed: c.speed }));
        },
        wildClouds() {
          const life = ensureWildLife();
          return life.clouds.map((c) => ({ x: +c.x.toFixed(1), y: c.y, w: c.w, speed: c.speed }));
        },
        meadowFauna() {
          const life = ensureMeadowLife();
          return {
            metaLoaded: !!(meadowMetaRaw && wildMetaRaw), metaMeadow: !!meadowMetaRaw, metaWild: !!wildMetaRaw,
            squirrels: life.squirrels.map((s) => ({
              i: s.i, state: s.state,
              x: +((s.state === "sitGround" || s.state === "hop") ? s.gx : s.tree.x).toFixed(1),
              y: +((s.state === "sitGround" || s.state === "hop") ? s.tree.baseY : s.tree.baseY - s.h).toFixed(1),
              h: +s.h.toFixed(1),
            })),
            birds: life.birds.map((b) => ({ i: b.i, state: b.state, x: +b.x.toFixed(1), y: +b.y.toFixed(1) })),
          };
        },
        wildFauna() {
          const life = ensureWildLife();
          return {
            squirrels: life.squirrels.map((s) => ({
              i: s.i, state: s.state,
              x: +((s.state === "sitGround" || s.state === "hop") ? s.gx : s.tree.x).toFixed(1),
              y: +((s.state === "sitGround" || s.state === "hop") ? s.tree.baseY : s.tree.baseY - s.h).toFixed(1),
              h: +s.h.toFixed(1),
            })),
            birds: life.birds.map((b) => ({ i: b.i, state: b.state, x: +b.x.toFixed(1), y: +b.y.toFixed(1) })),
          };
        },
        leaves() {
          const life = ensureMeadowLife();
          return life.leaves.map((l) => ({ x: +l.x.toFixed(1), y: +l.y.toFixed(1), t: +l.t.toFixed(2), landed: !!l.landed }));
        },
        splashes() { return ensureMeadowLife().splashes.map((s) => ({ x: +s.x.toFixed(1), y: +s.y.toFixed(1), t: +s.t.toFixed(2), big: !!s.big })); },
        meadowHoverSign() { return meadowHoverSignSnapshot(); },
        setMeadowSignHover(dir) {
          meadowSignHover = dir === "west" || dir === "east" || dir === "north" || dir === "south" ? dir : null;
          if (sceneMode === "meadow") { drawScene(); redrawNow(); }
          return meadowHoverSignSnapshot();
        },
        angelnHover() { return !!angelnHovered; },
        setAngelnHover(on) { angelnHovered = !!on; if (sceneMode === "meadow") { drawScene(); redrawNow(); } return angelnHovered; },
        angelnTip() { return angelnTipInfo(); },
        meadowMeta() {
          const m = ensureMeadowLife().meta;
          return { stream: m.stream, spring: m.spring, inflow: m.inflow, water: m.water, posts: m.posts, leaf: m.leaf, angelnSign: m.angelnSign, clouds: m.clouds, metaMeadow: !!meadowMetaRaw, metaWild: !!wildMetaRaw };
        },
        goWild() {
          enterWild();
          return sceneMode;
        },
        wildLeave() {
          leaveWild();
          return sceneMode;
        },
        wild: wildSnapshot,
        // Runde 46: Lieblingstier & Hover-Plaketten der Wildfahrtlichtung
        favorite() {
          const ok = favoriteValidId(favoriteAnimal);
          return { id: ok ? favoriteAnimal : null, name: ok ? nameOf(favoriteAnimal) : null, raw: favoriteAnimal || null };
        },
        setFavorite(id) { return setFavoriteAnimal(id === null || id === undefined ? null : String(id)); },
        wildCompanion() {
          const id = favoriteCompanion();
          return { id, name: id ? nameOf(id) : null, isFavorite: !!id && id === favoriteAnimal && favoriteValidId(id), favId: favoriteValidId(favoriteAnimal) ? favoriteAnimal : null };
        },
        wildHoverSign() { return wildHoverSignSnapshot(); },
        setWildSignHover(dir) {
          wildSignHover = dir === "home" || dir === "pick" || dir === "start" ? dir : null;
          if (sceneMode === "wild") { drawScene(); redrawNow(); }
          return wildHoverSignSnapshot();
        },
        wildMeta() {
          const m = ensureWildLife().meta;
          return { posts: m.posts, pet: m.pet, fire: m.fire, squirrelTrees: m.squirrelTrees, clouds: m.clouds, birds: m.birds, metaWild: !!wildMetaRaw };
        },
        // Runde 42: Hooks für NPCs, Hover-Umrandung, Türen und Szenenmaße
        npcList() { return npcList(); },
        npcAt(x, y) { return npcAt(Number(x), Number(y)); },
        npcHover(x, y) { return npcSetHoverFromPoint(Number(x), Number(y)); },
        npcTalk(id) { return openNpcDialog(id); },
        npcClose() { return closeNpcDialog(); },
        // Runde 55: Entdeckungen, Angeln und Playtest-Haken
        discoveries() { return { found: Object.assign({}, animalDiscoveries), fishCatches, speakerTalks, playtest: [...playtestOwned], owned: [...ownedAnimals] }; },
        hasAnimal(id) { return hasAnimal(id); },
        portraitOf(id) { return portraitUrl(id); },
        fish() { return startFishing(); },
        fishBusy() { return fishBusy; },
        playtestUnlockAll() { return playtestUnlockAll(); },
        playtestReset() { return playtestReset(); },
        playtestResetFinds() { return playtestResetFinds(); },
        playtestToggle(id, on) { return playtestToggle(id, on); },
        playtestInspect(id) { return playtestInspect(id); },
        visibleAnimals() { return visibleAnimals().map((m) => m.id); },
        cityOutlines() { return Object.keys(cityOutlines); },
        cityHover(id) { setCityHoverBuilding(id || null); return { hover: cityHoverBuilding, door: cityHoverDoor }; },
        kids() { return cityKidsInfo(); },
        kidSlip(i) { return slipCityKid(Number(i)); },
        cityScene() { return JSON.parse(JSON.stringify(cityScene())); },
        goCity() {
          return startDrive("city");
        },
        goFarm() {
          if (sceneMode === "city") {
            leaveCity();
            return true;
          }
          if (drive.active) return skipDrive();
          return false;
        },
        skipDrive() {
          return skipDrive();
        },
        step(seconds, stepDt) {
          // Prüfhilfe: Simulation ohne Animationsframe vorspulen (z. B. für Stadtleben/Fahrt)
          const h = Math.min(0.05, Number(stepDt) || 1 / 60);
          let left = Math.max(0, Math.min(180, Number(seconds) || 0));
          let guard = 0;
          while (left > 1e-6 && guard++ < 6000) {
            const dt = Math.min(h, left);
            elapsed += dt;
            if (run.active) updateRun(dt, true); else update(dt);
            left -= dt;
          }
          drawScene();
          return { mode: sceneMode, cityTime: +cityTime.toFixed(2), driving: drive.active };
        },
        cityPetPlace(key, x, y, dir) {
          const p = cityPets[key];
          if (!p) return null;
          p.active = true; p.frozen = true; p.route = [[x, y]]; p.routeId = -1; p.idx = 0;
          p.x = x; p.y = y; p.dir = dir === -1 ? -1 : 1; p.wait = 0; p.walked = 0; p.t = 0;
          p.mode = "placed"; p.activity = "placed"; p.pose = ""; p.alpha = 1; p.plan = null; p.path = null; p.pathDest = null; p.node = null;
          drawScene();
          return { key, x, y, occlusion: petOcclusion(p) };
        },
        cityPetStop(key) {
          const p = cityPets[key];
          if (!p) return false;
          p.active = false; p.frozen = false; p.timer = 999; p.mode = "hidden"; p.activity = "hidden"; p.pose = ""; p.plan = null; p.path = null; p.pathDest = null; p.alpha = 1;
          drawScene();
          return true;
        },
        cityDepthAt(x, y) {
          return cityDepthMap ? cityDepthMap[Math.round(y) * SW + Math.round(x)] : null;
        },
        cityBirds(action, n) {
          if (action === "flock") return callBirds(n || 3);
          if (action === "perch") { const p = spawnPerchedBird(); return p ? { x: p.ox, y: p.oy } : null; }
          if (action === "clear") { birds.length = 0; perched.length = 0; return true; }
          return null;
        },
        music() {
          const M = musicApi();
          const st = M && M.state ? M.state() : null;
          const names = (el) => (el ? [...el.querySelectorAll(".music-btn")].map((b) => b.textContent + (b.classList.contains("is-active") ? "*" : "")) : []);
          return {
            loaded: !!M,
            state: st,
            ui: {
              farmBtns: names(musicTrackEls.farm),
              cityBtns: names(musicTrackEls.city),
              toggle: musicToggle ? musicToggle.textContent : "",
              visible: !!musicPickerEl && !musicPickerEl.hidden,
            },
          };
        },
        musicUnlock() {
          unlockMusic();
          return true;
        },
        musicArea(area) {
          const M = musicApi();
          if (!M) return false;
          M.unlock();
          M.setArea(area);
          syncMusicUi();
          return true;
        },
        musicTrack(area, i) {
          const M = musicApi();
          if (!M) return false;
          M.unlock();
          M.setTrack(area, i);
          syncMusicUi();
          return true;
        },
        musicToggleClick() {
          if (!musicToggle) return false;
          musicToggle.click();
          return true;
        },
        musicSetEnabled(v) {
          const M = musicApi();
          if (!M) return false;
          M.unlock();
          M.setEnabled(!!v);
          syncMusicUi();
          return true;
        },
        musicAmbient(kind) {
          const M = musicApi();
          return !!(M && M.ambient && M.ambient(kind));
        },
        settings() {
          const M = musicApi();
          return {
            open: settingsOpen,
            music: uiSettings.music,
            sfx: uiSettings.sfx,
            musicPct: Math.round(uiSettings.music * 100),
            sfxPct: Math.round(uiSettings.sfx * 100),
            panelHidden: settingsPanel ? settingsPanel.hidden : null,
            musicLabel: settingsMusicVal ? settingsMusicVal.textContent : "",
            sfxLabel: settingsSfxVal ? settingsSfxVal.textContent : "",
            musicState: M && M.state ? M.state() : null,
          };
        },
        openSettings() {
          openSettings();
          return settingsOpen;
        },
        closeSettings() {
          closeSettings(false);
          return settingsOpen;
        },
        runSymbols() {
          return RUN_SYMBOLS.map((sym) => sym.id);
        },
        openCity(id) {
          return openCityPlace(id);
        },
        closeCity() {
          closeCityPlace(false);
        },
        buy(kind, id) {
          return buyCityItem(kind, id);
        },
        addGems(n) {
          gemsWallet = Math.max(0, gemsWallet + (Number(n) || 0));
          updatePurse(true);
          return gemsWallet;
        },
        removeAnimal(id) {
          return removeAnimal(id);
        },
        restoreAnimal(id) {
          return restoreAnimal(id);
        },
        restoreAllAnimals() {
          return restoreAllAnimals();
        },
        removedAnimals() {
          return [...removedIds];
        },
        animalList() {
          return animals.map((a) => a.id);
        },
        cityGateHit(x, y) {
          return cityGateHitTest({ x, y });
        },
        birds() {
          const fw = (birdInfo && birdInfo.frameW) || 16, fh = (birdInfo && birdInfo.frameH) || 12;
          return {
            ready: !!birdInfo,
            kinds: birdInfo ? birdInfo.kinds : 0,
            framesPerKind: birdInfo ? birdInfo.framesPerKind : 0,
            sheetW: birdSheet ? birdSheet.naturalWidth : 0,
            sheetH: birdSheet ? birdSheet.naturalHeight : 0,
            fw, fh,
            timer: Number.isFinite(birdTimer) ? +birdTimer.toFixed(1) : null,
            flocks: birdFlocks,
            count: birds.length,
            list: birds.map((b) => ({ x: +b.x.toFixed(1), y: +b.y.toFixed(1), dir: b.dir, kind: b.kind, speed: +b.speed.toFixed(1) })),
            perched: perched.map((p) => { const hp = perchPos(p); return { kind: p.kind, host: p.host, x: +hp.x.toFixed(1), y: +hp.y.toFixed(1), dir: p.dir, t: +p.t.toFixed(1), life: +p.life.toFixed(1) }; }),
            perchTimer: +perchTimer.toFixed(1),
            far: farFlocks.map((f) => ({ x: +f.x.toFixed(1), baseY: +f.baseY.toFixed(1), dir: f.dir, speed: +f.speed.toFixed(1), n: f.members.length })),
            farTimer: +farTimer.toFixed(1),
            skyMask: !!skyColMask,
          };
        },
        callBirds(n) {
          return callBirds(n);
        },
        callFarBirds(n) {
          return spawnFarFlock(n);
        },
        perchNow() {
          const p = spawnPerchedBird();
          return p ? { kind: p.kind, host: p.host } : null;
        },
        tapHare(id) {
          const h = hares.find((x) => x.id === id);
          return h ? tapHare(h) : false;
        },
        hareTimer(sec) {
          hareTimer = sec;
          return Number.isFinite(hareTimer) ? hareTimer : null;
        },
        jobFlash(id) {
          const a = animalById(id);
          return a ? +(a.jobFlash || 0).toFixed(2) : null;
        },
        // Runde 22: Layout-Werkstatt
        layoutEditOpen(tab) {
          return openLayoutEdit(tab);
        },
        layoutEditClose() {
          closeLayoutEdit();
          return true;
        },
        layoutPanel() {
          return {
            open: layoutEdit.open,
            tab: layoutEdit.tab,
            panelHidden: !layoutPanel || layoutPanel.hidden,
            farmHidden: !layoutFarmPane || layoutFarmPane.hidden,
            cityHidden: !layoutCityPane || layoutCityPane.hidden,
            pickLabel: layoutPickLabel ? layoutPickLabel.textContent : "",
            listOpen: !!layoutPickList && !layoutPickList.hidden,
            options: layoutPickList ? [...layoutPickList.querySelectorAll(".layout-opt")].map((b) => b.dataset.val) : [],
            hint: layoutHintEl ? layoutHintEl.textContent : "",
            json: layoutJsonEl ? layoutJsonEl.value : "",
            saved: layoutSavedEl ? layoutSavedEl.textContent : "",
            armed: layoutEdit.armed ? { ...layoutEdit.armed } : null,
            pulled: layoutEdit.pulled ? { ...layoutEdit.pulled } : null,
            pathDraft: layoutEdit.pathDraft ? layoutEdit.pathDraft.map((q) => ({ x: q.x, y: q.y })) : null,
            pathToolsHidden: !layoutPathTools || layoutPathTools.hidden,
            customCount: layoutCustomCount ? layoutCustomCount.textContent : "",
            cityVal: layoutCityVal ? layoutCityVal.textContent : "",
            cityRange: layoutCityRange ? Number(layoutCityRange.value) : 0,
            cityShiftCss: cityUi ? cityUi.style.getPropertyValue("--city-shift") : "",
            bodyClass: document.body.className,
            savedStore: (() => { try { return localStorage.getItem(LAYOUT_STORE_KEY); } catch (e) { return null; } })(),
          };
        },
        layoutState() {
          return {
            sceneMode,
            cityShiftX: +cityShiftX.toFixed(1),
            items: sceneItems.map((it) => ({ uid: it.uid, id: it.id, x: +it.x.toFixed(1), y: +it.y.toFixed(1) })),
            paths: (layout.extraPaths || []).map((p) => p.pts.map((q) => ({ x: q.x, y: q.y }))),
            incubator: layout.incubator ? { x: layout.incubator.x, y: layout.incubator.y } : null,
            storage: layout.storage ? { x: layout.storage.x, y: layout.storage.y } : null,
            mailbox: layout.mailbox ? { x: layout.mailbox.x, y: layout.mailbox.y } : null,
            lanterns: layout.lanterns.map((L) => ({ id: L.id, x: L.x, y: L.y })),
            buildings: {
              house: { ax: layout.house.ax, ay: layout.house.ay },
              shed: { ax: layout.shed.ax, ay: layout.shed.ay },
              pen: { ax: layout.pen.ax, ay: layout.pen.ay },
            },
            extraPathsDrawn: groundPaths.length,
            json: serializeLayout(),
            saved: (() => { try { return localStorage.getItem(LAYOUT_STORE_KEY); } catch (e) { return null; } })(),
          };
        },
        layoutOptions() {
          return LAYOUT_GROUPS.flatMap((g) => g.items.map((it) => ({ val: it.val, name: it.name, group: g.group })));
        },
        layoutSelect(val) {
          selectLayoutValue(val);
          return layoutEdit.armed ? { ...layoutEdit.armed } : null;
        },
        layoutPlace(val, x, y) {
          const ok = editorPlaceValue(val, x, y, false);
          updateLayoutUi();
          return ok;
        },
        layoutDeleteItem(uid) {
          const i = sceneItems.findIndex((it) => it.uid === uid);
          if (i < 0) return false;
          sceneItems.splice(i, 1);
          markLayoutSaved();
          redrawNow();
          return true;
        },
        layoutPathDone() { return finishLayoutPath(); },
        layoutPathCancel() { cancelLayoutPath(); return true; },
        layoutPathDeleteLast() { return deleteLastCustomPath(); },
        layoutCityShift(x) { setCityShift(x, true); return cityShiftX; },
        layoutTab(tab) { layoutEdit.tab = tab; updateLayoutUi(); redrawNow(); return layoutEdit.tab; },
        layoutSave() { markLayoutSaved(); return serializeLayout(); },
        layoutApply(data) {
          const ok = applyLayoutData(typeof data === "string" ? JSON.parse(data) : data, { build: true, runtime: true });
          if (ok) { markLayoutSaved(); updateLayoutUi(); }
          return ok;
        },
        layoutItemAt(x, y) {
          const it = sceneItemHitTest({ x, y });
          return it ? { uid: it.uid, id: it.id, x: it.x, y: it.y } : null;
        },
        layoutIncubatorValid(x, y) { return incubatorValid(x, y); },
        layoutResetStore() { try { localStorage.removeItem(LAYOUT_STORE_KEY); } catch (e) {} return true; },
        layout() {
          return {
            house: layout.house ? { ...layout.house } : null,
            shed: layout.shed ? { ...layout.shed } : null,
            pen: penInfo ? { x: penInfo.x, y: penInfo.y, baseY: penInfo.baseY, inner: { ...penInfo.inner } } : null,
            storage: layout.storage ? { ...layout.storage } : null,
            mailbox: layout.mailbox ? { ...layout.mailbox } : null,
            incubator: layout.incubator ? { ...layout.incubator } : null,
            paths: groundPaths.map((p) => ({ n: p.pts.length, widths: p.widths, start: { x: +p.pts[0].x.toFixed(1), y: +p.pts[0].y.toFixed(1) }, end: { x: +p.pts[p.pts.length - 1].x.toFixed(1), y: +p.pts[p.pts.length - 1].y.toFixed(1) } })),
            puddles: puddleState.list.map((p) => ({ x: +p.x.toFixed(1), y: +p.y.toFixed(1), phase: p.phase })),
            scale: FARM_SCALE,
            sil: Object.keys(groundSil),
          };
        },
        farmScale() {
          return farmScaleReport();
        },
        puddles() {
          return puddleState.list.map((p) => ({ x: +p.x.toFixed(1), y: +p.y.toFixed(1), phase: p.phase, visible: p.phase === "on" }));
        },
        puddleFree(x, y) {
          return puddleSpotFree(x, y, -1);
        },
        movePuddle(i, x, y) {
          const p = puddleState.list[i];
          if (!p) return { ok: false, reason: "unknown" };
          if (!puddleSpotFree(x, y, i)) return { ok: false, reason: "invalid" };
          p.x = Math.round(x); p.y = Math.round(y);
          refreshPuddlePig(i);
          markLayoutSaved();
          redrawNow();
          return { ok: true, x: p.x, y: p.y };
        },
        // Runde 43: Hooks für Hausstufen, Bau-Katalog, Zuneigung und Futtertrog
        houseInfo() {
          const levels = houseLevelDefs().map((lv) => ({ id: lv.id, name: lv.name, w: lv.w, h: lv.h, unlocked: !!houseState.unlocked[lv.id], cost: HOUSE_COST[lv.id] || null }));
          return {
            skin: houseState.skin, unlocked: [1, 2, 3].filter((id) => houseState.unlocked[id]), levels,
            built: { trog: !!buildState.trog, laterne: !!buildState.laterne }, raw: { stein: resources.stein || 0, holz: resources.holz || 0, erz: resources.erz || 0 },
            catalog: BUILD_ITEMS.map((it) => ({ id: it.id, name: it.name, level: it.level, cost: Object.assign({}, it.cost), icon: it.icon, built: !!it.built(), available: !it.built() && !!houseState.unlocked[it.level] && canAffordCost(it.cost) })),
            geometry: layout.house ? { ax: layout.house.ax, ay: layout.house.ay, w: layout.house.w, h: layout.house.h, top: BUILD_TOP.house, img: houseState.def ? houseState.def.src : null } : null,
            mats: houseMatsEl ? houseMatsEl.textContent : "",
            note: houseLevelNoteEl ? houseLevelNoteEl.textContent : "",
            buildNote: houseBuildNoteEl ? houseBuildNoteEl.textContent : "",
            levelCards: houseLevelsEl ? [...houseLevelsEl.querySelectorAll(".house-level")].map((c) => ({ level: c.dataset.level, active: c.classList.contains("is-active"), locked: c.classList.contains("is-locked"), btn: (c.querySelector("button") || {}).textContent || "", btnDisabled: !!(c.querySelector("button") && c.querySelector("button").disabled), cost: (c.querySelector(".house-level__cost") || {}).textContent || "", img: (c.querySelector("img") || {}).getAttribute ? c.querySelector("img").getAttribute("src") : "" })) : [],
            buildRows: houseBuildEl ? [...houseBuildEl.querySelectorAll(".house-build__row")].map((r) => ({ id: r.dataset.item, btn: (r.querySelector(".house-build__btn") || {}).textContent || "", btnDisabled: !!(r.querySelector(".house-build__btn") && r.querySelector(".house-build__btn").disabled), cost: (r.querySelector(".house-build__cost") || {}).textContent || "", need: (r.querySelector(".house-build__need") || {}).textContent || "" })) : [],
          };
        },
        setHouseSkin(id) { return applyHouseSkin(Number(id)); },
        unlockHouse(id) { return unlockHouseLevel(Number(id)); },
        buildItem(id) { return buildItem(id); },
        openHouse() { return openHouseMenu(); },
        closeHouse() { closeHouseMenu(false); return true; },
        affection(id) { return Object.assign({ id }, affectionInfo(id)); },
        setAffection(id, points, lastAgoMs) {
          const p = Math.max(0, Math.min(AFFECTION_MAX, Math.floor(Number(points) || 0)));
          affection.points[id] = p;
          if (lastAgoMs != null) affection.lastGain[id] = Date.now() - Math.max(0, Number(lastAgoMs) || 0);
          saveProgress();
          if (petOpen) renderPetAffection();
          if (feedOpen) renderFeed();
          return affectionInfo(id);
        },
        setLastGain(id, msAgo) { affection.lastGain[id] = Date.now() - Math.max(0, Number(msAgo) || 0); saveProgress(); if (petOpen) renderPetAffection(); if (feedOpen) renderFeed(); return affectionInfo(id); },
        feedAnimal(id) { return feedAnimal(id, { silent: true }); },
        openFeed() { return openFeed(); },
        closeFeed() { closeFeed(false); return true; },
        feedState() { return { open: feedOpen, built: troughBuilt(), hover: troughHover, rows: feedList ? [...feedList.querySelectorAll(".feed-row")].map((r) => ({ animal: r.dataset.animal, name: (r.querySelector(".feed-row__name") || {}).textContent || "", meta: (r.querySelector(".feed-row__meta") || {}).textContent || "", status: (r.querySelector(".feed-row__status") || {}).textContent || "", ready: !!r.querySelector(".feed-row__status.is-ready"), btnDisabled: !!(r.querySelector(".feed-row__btn") && r.querySelector(".feed-row__btn").disabled) })) : [], hint: feedHint ? feedHint.textContent : "", title: feedTitle ? feedTitle.textContent : "" }; },
        petAffection() { return { fill: petAffFill ? petAffFill.style.width : null, meta: petAffMeta ? petAffMeta.textContent : null, hint: petAffHint ? petAffHint.textContent : null }; },
        buildings() {
          return ["house", "shed", "pen"].map((id) => {
            const b = layout[id];
            return { id, ax: +b.ax.toFixed(1), ay: +b.ay.toFixed(1), w: b.w, h: b.h, validHere: placementValid(id, b.ax, b.ay), solid: solidRect(id, b.ax, b.ay, b.w, BUILD_TOP[id]) };
          });
        },
        validBuilding(id, ax, ay) {
          return placementValid(id, ax, ay);
        },
        moveBuilding(id, ax, ay) {
          if (!layout[id]) return { ok: false, reason: "unknown" };
          if (!placementValid(id, ax, ay)) return { ok: false, reason: "invalid" };
          commitBuilding(id, Math.round(ax), Math.round(ay));
          redrawNow();
          return { ok: true, id, ax: layout[id].ax, ay: layout[id].ay, pen: penInfo ? { x: penInfo.x, y: penInfo.y, inner: { ...penInfo.inner } } : null };
        },
        hitBuilding(x, y) {
          return buildingHitTest({ x, y });
        },
        lanterns() {
          return layout.lanterns.map((L) => {
            const p = props.find((q) => q.id === L.id);
            return {
              id: L.id, x: +L.x.toFixed(1), y: +L.y.toFixed(1), r: L.r,
              propX: p ? p.x : null, propY: p ? p.y : null, baseY: p ? p.baseY : null,
              light: p && p.light ? { x: +p.light.x.toFixed(1), y: +p.light.y.toFixed(1), r: p.light.r } : null,
              validHere: lampValid(L.id, L.x, L.y),
            };
          });
        },
        lanternValid(id, x, y) {
          return lampValid(id, x, y);
        },
        hitLantern(x, y) {
          const L = lampHitTest({ x, y });
          return L ? L.id : null;
        },
        moveLantern(id, x, y) {
          if (!lampById(id)) return { ok: false, reason: "unknown" };
          if (!lampValid(id, Math.round(x), Math.round(y))) return { ok: false, reason: "invalid" };
          commitLamp(id, x, y);
          redrawNow();
          const L = lampById(id);
          return { ok: true, id, x: L.x, y: L.y };
        },
        ground(step) {
          const st = step && step > 0 ? step : 12;
          return { dirty: groundDirty, paths: groundPaths.map((p) => ({ widths: p.widths, pts: p.pts.filter((_, i) => i % st === 0 || i === p.pts.length - 1).map((q) => ({ x: +q.x.toFixed(1), y: +q.y.toFixed(1) })) })) };
        },
        groundPixel(x, y) {
          if (!groundCanvas) return null;
          const d = groundCanvas.getContext("2d").getImageData(Math.round(x), Math.round(y), 1, 1).data;
          return { r: d[0], g: d[1], b: d[2], a: d[3] };
        },
        grass() {
          return grass.map((g) => ({ uid: g.uid, x: g.x, y: g.y, v: g.v, stage: g.stage, by: g.by }));
        },
        grassMax() {
          return GRASS_MAX;
        },
        feed() {
          return feedAnimals();
        },
        feedCfg() {
          return { max: GRASS_MAX, count: grass.length, cooldown: +feedCooldown.toFixed(2), feeds: feedCount, btn: !!(feedBtn && !feedBtn.hidden) };
        },
        decos() {
          return {
            owned: owned.decos.slice(),
            placed: placedDecos.map((d) => ({ uid: d.uid, id: d.id, x: +d.x.toFixed(1), y: +d.y.toFixed(1) })),
            open: decoOpen,
            crate: crateInfo ? { x: crateInfo.x, y: crateInfo.y, w: crateInfo.w, h: crateInfo.h } : null,
            defs: decoDefs.map((d) => ({ id: d.id, w: d.w, h: d.h, baseY: d.baseY })),
            imgs: Object.keys(decoImgs).filter((k) => !!decoImgs[k]),
            hover: decoHover ? decoHover.id : null,
            crateHovered,
          };
        },
        decoValid(x, y, id) {
          return decoSpotFree(x, y, id || "bench", null);
        },
        fenceOk(x, y) {
          return fenceBaseOk(x, y);
        },
        decoAt(x, y) {
          const d = decoHitTest({ x, y });
          return d ? { uid: d.uid, id: d.id, x: d.x, y: d.y } : null;
        },
        placeDeco(id) {
          const d = placeDeco(id);
          redrawNow();
          return d ? { uid: d.uid, id: d.id, x: d.x, y: d.y } : null;
        },
        storeDeco(uid) {
          const d = placedDecos.find((x) => x.uid === uid);
          if (!d) return false;
          storeDeco(d);
          redrawNow();
          return true;
        },
        dragDeco(uid, x, y) {
          const d = placedDecos.find((p) => p.uid === uid);
          if (!d) return false;
          d.x = Math.round(x);
          d.y = Math.round(y);
          redrawNow();
          return true;
        },
        openDeco() {
          return openDeco();
        },
        closeDeco() {
          closeDeco();
        },
        decoRows() {
          if (!decoList) return [];
          return [...decoList.querySelectorAll(".deco-row")].map((r) => {
            const b = r.querySelector(".deco-row__btn");
            return { id: r.dataset.deco, meta: (r.querySelector(".work-row__meta") || {}).textContent || "", btn: b ? b.textContent : "", btnDisabled: !!(b && b.disabled) };
          });
        },
        clickDecoBtn(id) {
          if (!decoList) return false;
          const row = decoList.querySelector('.deco-row[data-deco="' + id + '"]');
          const b = row && row.querySelector(".deco-row__btn");
          if (!b || b.disabled) return false;
          b.click();
          return true;
        },
        decoHint() {
          return decoHint ? decoHint.textContent : "";
        },
        gear() {
          return {
            equipped: JSON.parse(JSON.stringify(gearEquipped)),
            owned: owned.gear.slice(),
            defs: cityCatalogue().gear.map((g) => ({ id: g.id, name: g.name, style: g.style || "", home: g.home || "head", price: g.price, fx: g.fx, icon: g.icon, sx: g.sx, sy: g.sy, w: g.w, h: g.h })),
          };
        },
        equip(id, on, animalId) {
          const ok = equipGear(id, on, animalId);
          refreshGearUi();
          return ok;
        },
        house() {
          return {
            open: houseOpen,
            hidden: houseModal ? houseModal.hidden : null,
            playerName,
            input: housePlayerInput ? housePlayerInput.value : "",
            note: houseNameNote ? houseNameNote.textContent : "",
            characterDisabled: !!(houseCharacterBtn && houseCharacterBtn.disabled),
            invCount: houseInvCountEl ? houseInvCountEl.textContent : "",
            invRows: houseInventoryEl ? [...houseInventoryEl.querySelectorAll(".house-inv__row")].map((r) => r.textContent) : [],
            settingsOpen,
          };
        },
        openHouse() {
          return openHouseMenu();
        },
        closeHouse() {
          closeHouseMenu(false);
          return houseOpen;
        },
        setPlayerName(name) {
          const n = savePlayerName(name);
          if (houseNameNote) { houseNameNote.textContent = n ? "Gespeichert: " + n : "Name gelöscht."; houseNameNote.dataset.keep = "1"; }
          loadPlayerName();
          renderHouseMenu();
          return n;
        },
        petGear() {
          if (!currentPetId) return null;
          const list = gearEquipped[currentPetId] || [];
          const slots = [];
          for (let i = 0; i < 4; i++) {
            const e = list[i];
            const d = e ? gearDef(e.id) : null;
            slots.push({ slot: i, id: d ? d.id : null, name: d ? d.name : null, x: d ? e.x : null, y: d ? e.y : null, w: d ? d.w : null, h: d ? d.h : null, icon: d ? BASE + d.icon : null, fx: d ? d.fx : null, placeholder: BASE + "icon-gear-plus.png" });
          }
          const inv = petGearInvEl ? [...petGearInvEl.querySelectorAll(".gear-item")].map((r) => ({ id: r.dataset.gear, style: r.dataset.style || "", equipped: r.classList.contains("is-equipped") })) : [];
          const self = {
            id: currentPetId,
            slots,
            inventory: inv,
            count: petGearCountEl ? petGearCountEl.textContent : "",
            hint: petGearHintEl ? petGearHintEl.textContent : "",
            dropOnAnimal(gearId, localX, localY) {
              if (!currentPetId) return false;
              return dropGearOnAnimalAt(gearId, Number(localX) || 0, Number(localY) || 0);
            },
            moveOnAnimal(gearId, localX, localY) {
              if (!currentPetId) return false;
              const ok = moveGearOnAnimal(currentPetId, gearId, Number(localX) || 0, Number(localY) || 0);
              if (ok) refreshGearUi();
              return ok;
            },
            drop(gearId, slot) {
              if (!currentPetId) return false;
              const d = gearDef(gearId);
              const cur = gearEquipped[currentPetId] || [];
              if (!d || !owned.gear.includes(gearId) || cur.length >= 4 || cur.some((e) => e.id === gearId)) return false;
              return dropGearFromInventory(gearId);
            },
            click(gearId) {
              if (!petGearInvEl) return false;
              const row = petGearInvEl.querySelector('.gear-item[data-gear="' + gearId + '"]');
              if (!row) return false;
              row.click();
              return true;
            },
            clickSlot(slot) {
              if (!petGearSlotsEl) return false;
              const cell = petGearSlotsEl.querySelector('.gear-slot[data-slot="' + slot + '"]');
              if (!cell) return false;
              cell.click();
              return true;
            },
            placeholderIcons: petGearSlotsEl ? [...petGearSlotsEl.querySelectorAll(".gear-slot.is-empty img")].map((im) => im.getAttribute("src")) : [],
            slotLabels: petGearSlotsEl ? [...petGearSlotsEl.querySelectorAll(".gear-slot")].map((c) => c.getAttribute("aria-label")) : [],
          };
          return self;
        },
        penShow(id) {
          togglePenShow(id);
          return penShowIds.slice();
        },
        penShowAuto() {
          resetPenShow();
          return [];
        },
        penVisible() {
          return animals.filter((a) => penShown(a.id)).map((a) => a.id);
        },
        pen() {
          const rows = penList ? [...penList.querySelectorAll(".pen-row")] : [];
          return {
            open: penOpen,
            hovered: penHovered,
            max: rosterMax,
            roster: rosterCount(),
            penIds: penIds.slice(),
            penShowIds: penShowIds.slice(),
            showLimit: penShowLimit(),
            auto: penShowIds.length === 0,
            shown: animals.filter((a) => penShown(a.id)).map((a) => a.id),
            autoTop: penAutoIds(),
            info: penInfo ? { x: penInfo.x, y: penInfo.y, w: penInfo.w, h: penInfo.h, baseY: penInfo.baseY, inner: penInfo.inner } : null,
            mailbox: mailboxDef() ? { ...mailboxDef(), icon: !!mailboxImg } : null,
            puddles: puddleState.list.map((p) => ({ x: +p.x.toFixed(1), y: +p.y.toFixed(1), phase: p.phase, t: +p.t.toFixed(2), dur: +p.dur.toFixed(1), visible: p.phase === "on" })),
            scaled: { back: !!penBackImg, front: !!penFrontImg, mailbox: !!mailboxImg, puddle: !!puddleImg },
            cards: penCards.length,
            hint: penHint ? penHint.textContent : "",
            countText: penCount ? penCount.textContent : "",
            rows: rows.map((r) => {
              const b = r.querySelector(".pen-row__btn");
              return {
                id: r.dataset.animal || "",
                where: (r.querySelector(".work-row__meta") || {}).textContent || "",
                btn: b ? b.textContent : "",
                btnDisabled: !!(b && b.disabled),
              };
            }),
            showRows: rows.map((r) => {
              const b = r.querySelector(".pen-show__btn");
              return { id: r.dataset.animal || "", btn: b ? b.textContent : "", disabled: !!(b && b.disabled), on: !!(b && b.classList.contains("is-on")) };
            }),
            showText: (penList && penList.querySelector(".pen-show__label") || {}).textContent || "",
            autoBtn: (penList && penList.querySelector(".pen-show__auto") || {}).textContent || "",
            residents: animals.filter((a) => inPen(a.id) && penShown(a.id)).map((a) => ({ id: a.id, x: +a.x.toFixed(1), y: +a.y.toFixed(1), mode: a.mode, dir: a.dir, moving: !!a.penMoving })),
          };
        },
        openPen() {
          return openPen();
        },
        closePen() {
          closePen();
        },
        toPen(id) {
          return toPen(id);
        },
        toFarm(id) {
          return toFarm(id);
        },
        penHit(x, y) {
          return penHitTest({ x, y });
        },
      };
    } catch (err) {
      failed = true;
      errorEl.hidden = false;
      console.error(err);
    }
  }

  bindViewport();
  init();
  requestAnimationFrame(tick);
})();
