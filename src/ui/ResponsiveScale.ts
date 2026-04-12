/**
 * Centralized responsive helper for Phaser canvas UI.
 *
 * All scaling is purely functional — call methods each render
 * with the current camera w/h, then use the returned values.
 */

export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg';

export class RS {
  /* ──────── breakpoint helpers ──────── */

  static bp(w: number): Breakpoint {
    if (w < 420) return 'xs';
    if (w < 600) return 'sm';
    if (w < 900) return 'md';
    return 'lg';
  }

  static isXS(w: number) { return w < 420; }
  static isSM(w: number) { return w >= 420 && w < 600; }
  static isMD(w: number) { return w >= 600 && w < 900; }
  static isMobile(w: number) { return w < 600; }

  /* ──────── font sizes ──────── */

  /** Page / panel title (e.g. "STUDIO", "TRACK BUILDER") */
  static titleFs(w: number): number {
    return clamp(Math.round(w * 0.048), 18, 36);
  }

  /** Section or card header */
  static headerFs(w: number): number {
    return clamp(Math.round(w * 0.04), 15, 28);
  }

  /** Normal body text */
  static bodyFs(w: number): number {
    return clamp(Math.round(w * 0.034), 13, 18);
  }

  /** Secondary / stats / muted text */
  static captionFs(w: number): number {
    return clamp(Math.round(w * 0.03), 11, 15);
  }

  /** Tiny labels, badges */
  static tinyFs(w: number): number {
    return clamp(Math.round(w * 0.026), 10, 13);
  }

  /** Button label font size */
  static buttonFs(w: number): number {
    return clamp(Math.round(w * 0.038), 14, 20);
  }

  /* ──────── spacing ──────── */

  /** Main content horizontal padding (both sides combined) */
  static sidePad(w: number): number {
    return clamp(Math.round(w * 0.03), 10, 32);
  }

  /** Gap between card rows */
  static cardGap(w: number, h: number): number {
    return clamp(Math.round(Math.min(w, h) * 0.016), 8, 18);
  }

  /** Internal card padding */
  static cardPad(w: number): number {
    return clamp(Math.round(w * 0.025), 8, 20);
  }

  /** Border-radius for cards/panels */
  static radius(w: number): number {
    return clamp(Math.round(w * 0.025), 8, 16);
  }

  /* ──────── layout dimensions ──────── */

  /** Content width — the max usable card/content width */
  static contentW(w: number): number {
    return Math.min(w - RS.sidePad(w) * 2, 620);
  }

  /** Content start X (centered) */
  static contentX(w: number): number {
    return (w - RS.contentW(w)) / 2;
  }

  /** Standard action card height */
  static cardH(_w: number, h: number): number {
    return clamp(Math.round(h * 0.115), 84, 120);
  }

  /** Bottom nav bar height */
  static navH(h: number): number {
    return clamp(Math.round(h * 0.095), 64, 100);
  }

  /** Safe zone for bottom (system nav bars + game bottom nav) */
  static bottomSafe(h: number): number {
    return RS.navH(h) + clamp(Math.round(h * 0.018), 8, 20);
  }

  /** Header / HUD total height area (from top) */
  static hudH(w: number, h: number): number {
    const isMobile = RS.isMobile(w);
    return clamp(
      Math.round(h * (isMobile ? 0.175 : 0.19)),
      isMobile ? 130 : 120,
      isMobile ? 162 : 190,
    );
  }

  /** Top of cards area (below HUD + gap) */
  static cardsTopY(w: number, h: number): number {
    return RS.hudH(w, h) + Math.round(h * 0.015) + clamp(Math.round(h * 0.01), 4, 12);
  }

  /** Panel header Y position */
  static panelHeaderY(h: number): number {
    return clamp(Math.round(h * 0.05), 28, 52);
  }

  /** Close/back button Y position (from top; places btn near bottom) */
  static closeBtnY(h: number): number {
    return h - clamp(Math.round(h * 0.075), 52, 80);
  }

  /** Available content height between header and close button */
  static panelContentH(h: number): number {
    const top = RS.panelHeaderY(h) + 34;
    const bottom = RS.closeBtnY(h) - 14;
    return Math.max(100, bottom - top);
  }

  /** Min touch target for interactive elements */
  static minTouch(): number {
    return 44;
  }
}

/* ──────── util ──────── */

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
