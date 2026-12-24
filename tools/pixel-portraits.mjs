import { Px } from "./pixel-lib.mjs";

/**
 * Runde 55: Kopfporträts für alle Tiere.
 * Jedes Porträt ist ein 48×48-Ausschnitt (nur Kopf/Gesicht) aus dem Idle-Frame 0
 * des jeweiligen Tier-Sprites, pixelgenau (nächstes Nachbarverfahren) vergrößert.
 * So passt jedes Porträt garantiert zum Spiel-Sprite (Fell, Augen, Ohren, Muster).
 *
 * HEAD_CROPS: Quadrat [x, y, s] im Sprite-Raster. s muss 48 teilen (12 → 4×, 16 → 3×, 24 → 2×).
 * x/y dürfen negativ sein (dann bleibt der Rand transparent).
 */
export const PORTRAIT_SIZE = 48;

export const HEAD_CROPS = {
  cow: { x: 34, y: 6, s: 24 },
  cat: { x: 12, y: 2, s: 24 },
  dog: { x: 20, y: 0, s: 24 },
  chicken: { x: 12, y: 0, s: 16 },
  sheep: { x: 19, y: 2, s: 24 },
  pig: { x: 23, y: 1, s: 24 },
  alpaca: { x: 12, y: 0, s: 24 },
  peacock: { x: 32, y: 0, s: 24 },
  horse: { x: 46, y: 0, s: 24 },
  mosscow: { x: 38, y: 8, s: 24 },
  tiger: { x: 43, y: 2, s: 24 },
  goat: { x: 28, y: 1, s: 24 },
  fox: { x: 27, y: 0, s: 24 },
  wolf: { x: 38, y: 1, s: 24 },
  owl: { x: 8, y: 0, s: 24 },
  otter: { x: 30, y: 2, s: 24 },
  turtle: { x: 30, y: 6, s: 16 },
  bat: { x: 11, y: -3, s: 24 },
};

/** Crops an idle frame to a crisp 48×48 head portrait. */
export function makePortrait(frame, crop, size = PORTRAIT_SIZE) {
  const c = crop || { x: 0, y: 0, s: 24 };
  const N = size || PORTRAIT_SIZE;
  const out = new Px(N, N);
  const k = N / c.s;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const sx = c.x + Math.floor(x / k);
      const sy = c.y + Math.floor(y / k);
      if (sx < 0 || sy < 0 || sx >= frame.w || sy >= frame.h) continue;
      const i = (sy * frame.w + sx) * 4;
      if (frame.d[i + 3] === 0) continue;
      const j = (y * N + x) * 4;
      out.d[j] = frame.d[i];
      out.d[j + 1] = frame.d[i + 1];
      out.d[j + 2] = frame.d[i + 2];
      out.d[j + 3] = frame.d[i + 3];
    }
  }
  return out;
}
