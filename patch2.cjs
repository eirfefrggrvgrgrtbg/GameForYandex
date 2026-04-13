const fs = require('fs');

// 1. Revert game.ts back to RESIZE mode, this is crucial for rendering sharp text on real device DPI and avoiding scaling artifacts where all Clamp() defaults fall apart.
let gameTs = fs.readFileSync('C:/Users/grozo/OneDrive/Desktop/ск репчик/GameForYandex/src/game.ts', 'utf-8');
gameTs = gameTs.replace(/mode: Phaser\.Scale\.FIT,/g, 'mode: Phaser.Scale.RESIZE,');
gameTs = gameTs.replace(/width: 1080,/g, 'width: 390,');
gameTs = gameTs.replace(/height: 1920,/g, 'height: 844,');
fs.writeFileSync('C:/Users/grozo/OneDrive/Desktop/ск репчик/GameForYandex/src/game.ts', gameTs);

// 2. Fix ResponsiveScale: Fonts must have MINIMUM readible sizes (Clamp) but be very flexible.
// Layout dimensions like Card Height, paddings MUST NOT have strong pixel constraints so they shrink nicely on SE and stretch on Desktop.
const rcTs = `export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg';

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

  /* ──────── font sizes (clamped for readability) ──────── */
  static titleFs(w: number): number { return clamp(Math.round(w * 0.05), 16, 28); }
  static headerFs(w: number): number { return clamp(Math.round(w * 0.042), 14, 22); }
  static bodyFs(w: number): number { return clamp(Math.round(w * 0.038), 12, 17); }
  static captionFs(w: number): number { return clamp(Math.round(w * 0.032), 10, 14); }
  static tinyFs(w: number): number { return clamp(Math.round(w * 0.028), 9, 12); }
  static buttonFs(w: number): number { return clamp(Math.round(w * 0.04), 13, 18); }

  /* ──────── spacing (proportional to dimension avoiding cutoffs) ──────── */
  static sidePad(w: number): number { return Math.max(8, Math.round(w * 0.03)); }
  static cardGap(w: number, h: number): number { return Math.max(4, Math.round(h * 0.012)); }
  static cardPad(w: number): number { return Math.max(6, Math.round(w * 0.025)); }
  static radius(w: number): number { return Math.max(6, Math.round(w * 0.025)); }

  /* ──────── layout dimensions (DYNAMIC HEIGHTS vs CLAMPED!) ──────── */
  static contentW(w: number): number { return Math.min(w - RS.sidePad(w) * 2, 700); }
  static contentX(w: number): number { return (w - RS.contentW(w)) / 2; }
  
  // This was the main bug: Card height was clamped to 84px min, making 5 cards overflow iPhone SE screen.
  // Now it strictly scales by height of the screen (approx 12-14%).
  static cardH(w: number, h: number): number { 
      return clamp(Math.round(h * 0.125), 60, 110); 
  }

  // Navigation height stretches perfectly to not look bad on desktop and not cut off on mobile.
  static navH(h: number): number { return clamp(Math.round(h * 0.09), 56, 85); }
  static bottomSafe(h: number): number { return RS.navH(h) + Math.round(h * 0.02); }

  // Header / HUD
  static hudH(w: number, h: number): number {
    const isMobile = RS.isMobile(w);
    return clamp(Math.round(h * (isMobile ? 0.18 : 0.2)), 110, 200);
  }

  static cardsTopY(w: number, h: number): number { return RS.hudH(w, h) + Math.round(h * 0.015); }
  static panelHeaderY(h: number): number { return clamp(Math.round(h * 0.06), 20, 50); }
  static closeBtnY(h: number): number { return h - clamp(Math.round(h * 0.08), 45, 80); }
  
  static panelContentH(h: number): number {
    const top = RS.panelHeaderY(h) + 34;
    const bottom = RS.closeBtnY(h) - 14;
    return Math.max(100, bottom - top);
  }
  static minTouch(): number { return 44; }
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
`;
fs.writeFileSync('C:/Users/grozo/OneDrive/Desktop/ск репчик/GameForYandex/src/ui/ResponsiveScale.ts', rcTs);