import Phaser from 'phaser';
import BasePanel from './BasePanel';
import { TrackManager } from '../core/TrackManager';
import { GameStateManager } from '../core/GameStateManager';
import { RS } from '../ui/ResponsiveScale';
import type { ClipMinigameResult } from '../minigames/ClipShootingGame';
import { I18n } from '../i18n/I18n';

// Стоимость и доход клипа как % от роялти трека
const CLIP_COST_MULT: Record<'home' | 'decent' | 'pro', number> = {
  home:   0.25,   // 25% от роялти трека
  decent: 0.35,   // 35%
  pro:    0.50,   // 50%
};

const CLIP_REWARD_MULT: Record<'home' | 'decent' | 'pro', number> = {
  home:   0.50,   // 50% от роялти трека
  decent: 0.90,   // 90%
  pro:    2.50,   // 250%
};

const CLIP_ENERGY: Record<'home' | 'decent' | 'pro', number> = {
  home: 20, decent: 30, pro: 50,
};

export default class ClipPanel extends BasePanel {

  constructor() {
    super('ClipPanel', I18n.t(I18n.t('Съёмка Клипа')));
    this.isActionsAutoRendered = false;
  }

  create() {
    super.create();
    this.buildUI();
  }

  private getTrackRoyaltyValue(trackId: string): number {
    const track = TrackManager.getInstance().getTrackById(trackId);
    if (!track) return 0;

    const lifetime  = Math.max(0, track.lifetimeRevenue ?? 0);
    const accrued   = Math.max(0, track.accruedRevenue  ?? 0);
    const resultRev = Math.max(0, track.result?.revenue ?? 0);
    const dailySum  = (track.dailyGains ?? []).reduce((s, g) => s + Math.max(0, g.revenue ?? 0), 0);

    // Projected forward: current views × passive rate × 7 дней
    // Это даёт реалистичную оценку даже если lifetime только начал копиться
    const PASSIVE_RATE = 0.0009;
    const projected = Math.round((track.currentViews ?? 0) * PASSIVE_RATE * 7);

    return Math.max(lifetime, accrued, resultRev, dailySum, projected);
  }

  private getClipCost(royalty: number, type: 'home' | 'decent' | 'pro'): number {
    return Math.max(10, Math.round(royalty * CLIP_COST_MULT[type]));
  }

  private getClipReward(royalty: number, type: 'home' | 'decent' | 'pro'): number {
    return Math.round(royalty * CLIP_REWARD_MULT[type]);
  }

  // ── Экран выбора трека ────────────────────────────────────────────────────
  private buildUI() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    // Safe areas
    const titleMargin = Math.max(height * 0.06, 50);
    const topSafeY = RS.panelHeaderY(height) + titleMargin;
    const bottomSafeY = Math.max(topSafeY + 100, RS.closeBtnY(height) - Math.max(height * 0.08, 40));
    const availableHeight = bottomSafeY - topSafeY;
    
    const viewportPad = RS.sidePad(width);
    const contentW = Math.min(width - viewportPad * 2, 700);
    const contentX = (width - contentW) / 2;
    const rad = RS.radius(width);

    const visibleTracks = TrackManager.getInstance()
      .getAllTracks()
      .filter((t) => !t.hasShotClip && !!t.result)
      .sort((a, b) => this.getTrackRoyaltyValue(b.id) - this.getTrackRoyaltyValue(a.id));

    this.add.rectangle(width / 2, topSafeY - Math.max(height * 0.02, 16), contentW * 0.62, 1, 0x9d4edd, 0.35).setOrigin(0.5);
    this.add.text(width / 2, topSafeY, I18n.t(I18n.t('КЛИПЫ')), {
      fontFamily: 'Arial',
      fontSize: `${RS.titleFs(width)}px`,
      color: '#ffffff',
      fontStyle: 'bold',
      letterSpacing: 2,
    }).setOrigin(0.5);
    this.add.text(width / 2, topSafeY + Math.max(height * 0.04, 24), I18n.t(I18n.t('Выбери релиз и переходи к съёмке')), {
      fontFamily: 'Arial',
      fontSize: `${RS.captionFs(width)}px`,
      color: '#7a85ad',
    }).setOrigin(0.5);

    if (visibleTracks.length === 0) {
      const emptyY = topSafeY + availableHeight * 0.4;
      const boxW = Math.min(contentW, width * 0.9);
      const boxH = Math.max(112, height * 0.17);
      const g = this.add.graphics();
      g.fillStyle(0x1a1f38, 0.7);
      g.fillRoundedRect(width / 2 - boxW / 2, emptyY - boxH / 2, boxW, boxH, rad);
      g.lineStyle(1, 0x3b4470, 0.6);
      g.strokeRoundedRect(width / 2 - boxW / 2, emptyY - boxH / 2, boxW, boxH, rad);

      this.add.text(width / 2, emptyY - 16, I18n.t(I18n.t('Нет доступных треков')), {
        fontFamily: 'Arial',
        fontSize: `${RS.bodyFs(width)}px`,
        color: '#8890b0',
        fontStyle: 'bold',
      }).setOrigin(0.5);
      this.add.text(width / 2, emptyY + 16, I18n.t(I18n.t('Сними и выпусти трек — тогда возвращайся сюда')), {
        fontFamily: 'Arial',
        fontSize: `${RS.captionFs(width)}px`,
        color: '#555e80',
        align: 'center',
        wordWrap: { width: boxW - 24 },
      }).setOrigin(0.5);
      return;
    }

    let selectedTrackId = visibleTracks[0].id;
    let selectedTrackName = visibleTracks[0].name;

    // Feature Block
    const featureTop = topSafeY + Math.max(height * 0.08, 80);
    const featureH = Math.max(height * 0.16, 130);
    const featureBottom = featureTop + featureH;
    
    // List Block
    const sectionTop = featureBottom + Math.max(height * 0.02, 20);
    const listTop = sectionTop + Math.max(height * 0.03, 30);
    const listH = bottomSafeY - listTop;

    const panelG = this.add.graphics();
    panelG.fillStyle(0x0c1022, 0.86);
    panelG.fillRoundedRect(contentX, featureTop - 10, contentW, (bottomSafeY - featureTop + 10), rad + 2);
    panelG.lineStyle(1.2, 0x24355f, 0.75);
    panelG.strokeRoundedRect(contentX, featureTop - 10, contentW, (bottomSafeY - featureTop + 10), rad + 2);

    const featureX = contentX + Math.max(10, width * 0.02);
    const featureW = contentW - (featureX - contentX) * 2;
    const featureBg = this.add.graphics();
    const metaChips = this.add.graphics();
    
    // Base padding inside the feature card
    const barX = featureX + Math.max(16, width * 0.015);
    const textStartX = barX + Math.max(24, width * 0.02);

    this.add.text(textStartX, featureTop + Math.max(16, height * 0.02), I18n.t(I18n.t('ГОТОВ К СЪЁМКЕ')), {
      fontFamily: 'Arial',
      fontSize: `${RS.tinyFs(width)}px`,
      color: '#6c7bb0',
      fontStyle: 'bold',
      letterSpacing: 1.4,
    });

    const chipH = Math.max(26, featureH * 0.22);
    const btnH = Math.min(Math.max(featureH * 0.26, 30), 40);
    const ctaW = Math.min(Math.max(featureW * 0.24, 100), 130);
    const ctaCenterX = featureX + featureW - ctaW / 2 - Math.max(16, width * 0.02);
    
    const titleY = featureTop + Math.max(30, height * 0.04);
    const selName = this.add.text(textStartX, titleY, selectedTrackName, {
      fontFamily: 'Arial',
      fontSize: `${RS.headerFs(width)}px`,
      color: '#f4f6ff',
      fontStyle: 'bold',
      wordWrap: { width: featureW - ctaW - 40 },
      maxLines: 2,
    });

    const metaY = featureTop + featureH - chipH - Math.max(12, height * 0.015);
    const btnY = metaY + chipH / 2;
    
    const selMetaA = this.add.text(textStartX + 6, metaY + 4, '', {
      fontFamily: 'Arial',
      fontSize: `${RS.captionFs(width)}px`,
      color: '#cfe0ff',
      fontStyle: 'bold',
    });
    const selMetaB = this.add.text(textStartX + 100, metaY + 4, '', {
      fontFamily: 'Arial',
      fontSize: `${Math.min(RS.captionFs(width), 14)}px`,
      color: '#ffd166',
      fontStyle: 'bold',
    });
    
    // hint to double tap
    const dblTapHint = this.add.text(featureX + featureW / 2, featureTop + featureH + 12, 'Дабл-тап по карточке чтобы выбрать формат', {
      fontFamily: 'Arial',
      fontSize: `${RS.tinyFs(width)}px`,
      color: '#6273ab',
    }).setOrigin(0.5);

    let lastTapTime = 0;
    const featureTapZone = this.add.zone(featureX + featureW / 2, featureTop + featureH / 2, featureW, featureH)
      .setRectangleDropZone(featureW, featureH)
      .setInteractive({ useHandCursor: true });

    featureTapZone.on('pointerdown', () => {
      const now = this.time.now;
      if (now - lastTapTime < 300) {
        // Double tap
        this.showClipOptions(selectedTrackId, selectedTrackName);
      }
      lastTapTime = now;
    });

    const redrawFeature = () => {
      const royalty = this.getTrackRoyaltyValue(selectedTrackId);
      const cost = this.getClipCost(royalty, 'home');

      featureBg.clear();
      featureBg.fillStyle(0x121936, 0.98);
      featureBg.fillRoundedRect(featureX, featureTop, featureW, featureH, rad + 1);
      featureBg.lineStyle(1.5, 0x3a4f84, 0.9);
      featureBg.strokeRoundedRect(featureX, featureTop, featureW, featureH, rad + 1);
      
      const barY = featureTop + 16;
      const barH = featureH - 32;
      featureBg.fillStyle(0xffd166, 0.95);
      featureBg.fillRoundedRect(barX, barY, 4, barH, 2);

      const leftAreaW = Math.max(140, featureW - ctaW - 30);
      const chipGap = width < 420 ? 6 : 12;
      const chipW = Math.max(66, Math.floor((leftAreaW - chipGap) / 2));
      
      const chipsY = metaY + 2;
      metaChips.clear();
      metaChips.fillStyle(0x0b1026, 1);
      metaChips.fillRoundedRect(textStartX, chipsY, chipW, chipH, 6);
      metaChips.fillRoundedRect(textStartX + chipW + chipGap, chipsY, chipW, chipH, 6);
      metaChips.lineStyle(1, 0x263760, 0.6);
      metaChips.strokeRoundedRect(textStartX, chipsY, chipW, chipH, 6);
      metaChips.strokeRoundedRect(textStartX + chipW + chipGap, chipsY, chipW, chipH, 6);

      selName.setText(selectedTrackName.length > 50 ? `${selectedTrackName.slice(0, 49)}…` : selectedTrackName);
      
      const isMobile = width < 420;
      const prefixA = isMobile ? '' : 'Доход ';
      const prefixB = isMobile ? 'Б: ' : 'Бюджет ';
      const padX = isMobile ? 6 : 12;

      selMetaA.setText(`${prefixA}$${royalty.toFixed(0)}`);
      selMetaA.setX(textStartX + padX);
      selMetaA.setY(chipsY + chipH / 2 - selMetaA.height / 2);
      
      selMetaB.setText(`${prefixB}$${cost}`);
      selMetaB.setX(textStartX + chipW + chipGap + padX);
      selMetaB.setY(chipsY + chipH / 2 - selMetaB.height / 2);
    };

    this.add.graphics().lineStyle(1, 0x2e3a5e, 0.5)
      .beginPath()
      .moveTo(contentX + 12, sectionTop)
      .lineTo(contentX + contentW - 12, sectionTop)
      .strokePath();

    this.add.text(contentX + 14, sectionTop + height * 0.01, 'ДОСТУПНЫЕ ТРЕКИ', {
      fontFamily: 'Arial',
      fontSize: `${RS.tinyFs(width)}px`,
      color: '#6273ab',
      fontStyle: 'bold',
      letterSpacing: 1.8,
    });

    const rowH = Math.max(height * 0.09, 60);
    const rowGap = Math.max(rowH * 0.1, 6);
    const listX = contentX + width * 0.02;
    const listW = contentW - width * 0.04;
    const totalListH = visibleTracks.length * (rowH + rowGap);
    const maxScrollY = Math.max(0, totalListH - listH);

    const scrollCont = this.add.container(0, listTop);
    const maskG = this.make.graphics();
    maskG.setVisible(false);
    maskG.fillStyle(0xffffff);
    maskG.fillRect(contentX, listTop, contentW, listH);
    scrollCont.setMask(maskG.createGeometryMask());

    const rowBgs: Phaser.GameObjects.Graphics[] = [];
    const rowTitles: Phaser.GameObjects.Text[] = [];
    const rowSubs: Phaser.GameObjects.Text[] = [];
    const rowStats: Phaser.GameObjects.Text[] = [];

    const statColW = Math.max(listW * 0.3, 100);
    const leftWrap = Math.max(120, listW - statColW - 20);

    visibleTracks.forEach((track, idx) => {
      const ly = idx * (rowH + rowGap);
      const royalty = this.getTrackRoyaltyValue(track.id);
      const cost = this.getClipCost(royalty, 'home');

      const g = this.add.graphics();
      rowBgs.push(g);
      scrollCont.add(g);

      const trackTextX = listX + Math.max(36, width * 0.04);

      const titleTxt = this.add.text(trackTextX, ly + 14, track.name, {
        fontFamily: 'Arial',
        fontSize: `${RS.bodyFs(width)}px`,
        color: '#d8def7',
        fontStyle: 'bold',
        wordWrap: { width: leftWrap - 16 },
        maxLines: 1,
      });
      rowTitles.push(titleTxt);
      scrollCont.add(titleTxt);

      const subTxt = this.add.text(trackTextX, ly + rowH - 26, 'Доступен для клипа', {
        fontFamily: 'Arial',
        fontSize: `${RS.tinyFs(width)}px`,
        color: '#6a7393',
      });
      rowSubs.push(subTxt);
      scrollCont.add(subTxt);

      const statTxt = this.add.text(listX + listW - 24, ly + 14, `$${royalty.toFixed(0)} · $${cost}`, {
        fontFamily: 'Arial',
        fontSize: `${RS.captionFs(width)}px`,
        color: '#9bb0d8',
        fontStyle: 'bold',
      }).setOrigin(1, 0);
      rowStats.push(statTxt);
      scrollCont.add(statTxt);

      const statSub = this.add.text(listX + listW - 24, ly + rowH - 26, 'доход · бюджет', {
        fontFamily: 'Arial',
        fontSize: `${RS.tinyFs(width)}px`,
        color: '#5f6887',
      }).setOrigin(1, 0);
      scrollCont.add(statSub);
    });

    const redrawRows = () => {
      visibleTracks.forEach((track, idx) => {
        const chosen = track.id === selectedTrackId;
        const g = rowBgs[idx];
        const ly = idx * (rowH + rowGap);

        g.clear();
        if (chosen) {
          g.fillStyle(0x1a2344, 0.96);
          g.fillRoundedRect(listX, ly, listW, rowH, rad);
          g.lineStyle(1.4, 0xffd166, 0.9);
          g.strokeRoundedRect(listX, ly, listW, rowH, rad);
          g.fillStyle(0xffd166, 0.9);
          g.fillRoundedRect(listX + 24, ly + 20, 3, Math.max(rowH - 40, 10), 2);
        } else {
          g.fillStyle(0x12192f, 0.84);
          g.fillRoundedRect(listX, ly, listW, rowH, rad);
          g.lineStyle(1, 0x2c3961, 0.55);
          g.strokeRoundedRect(listX, ly, listW, rowH, rad);
        }

        rowTitles[idx].setColor(chosen ? '#fff9e4' : '#d8def7');
        rowSubs[idx].setColor(chosen ? '#aebce8' : '#6a7393');
        rowStats[idx].setColor(chosen ? '#ffd166' : '#9bb0d8');
      });
    };

    let scrollY = 0;
    const setScroll = (next: number) => {
      scrollY = Phaser.Math.Clamp(next, 0, maxScrollY);
      scrollCont.y = listTop - scrollY;
    };

    let pointerDownY = 0;
    let pointerDownScroll = 0;
    let moved = false;

    const listZone = this.add.zone(width / 2, listTop + listH / 2, width, listH)
      .setRectangleDropZone(width, listH)
      .setInteractive({ useHandCursor: true });

    listZone.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      pointerDownY = ptr.y;
      pointerDownScroll = scrollY;
      moved = false;
    });

    listZone.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (!ptr.isDown || maxScrollY <= 0) return;
      const dy = ptr.y - pointerDownY;
      if (Math.abs(dy) > 6) moved = true;
      setScroll(pointerDownScroll - dy);
    });

    listZone.on('pointerup', (ptr: Phaser.Input.Pointer) => {
      if (moved) return;

      const localY = ptr.y - listTop + scrollY;
      const idx = Math.floor(localY / (rowH + rowGap));
      if (idx < 0 || idx >= visibleTracks.length) return;

      const rowTop = idx * (rowH + rowGap);
      if (localY - rowTop > rowH) return;

      selectedTrackId = visibleTracks[idx].id;
      selectedTrackName = visibleTracks[idx].name;
      redrawFeature();
      redrawRows();
    });

    redrawFeature();
    redrawRows();

    // No bottom hint: it competes with the global I18n.t(I18n.t('НАЗАД')) button on short screens.
  }

  // ── Экран выбора формата клипа ─────────────────────────────────────────────
  private showClipOptions(trackId: string, trackName: string) {
    this.children.removeAll();
    super.create();

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const topSafeY = RS.panelHeaderY(height) + Math.round(height * 0.04);
    const bottomSafeY = RS.closeBtnY(height) - Math.round(height * 0.02);

    const contentW = Math.min(width - RS.sidePad(width) * 2, 600);
    const contentX = (width - contentW) / 2;
    const rad = RS.radius(width);

    const royalty = this.getTrackRoyaltyValue(trackId);
    const state = GameStateManager.getInstance().getState();

    this.add.text(width / 2, topSafeY, I18n.t(I18n.t('ФОРМАТ КЛИПА')), {
      fontFamily: 'Arial',
      fontSize: `${RS.titleFs(width)}px`,
      color: '#fff',
      fontStyle: 'bold',
      letterSpacing: 2,
    }).setOrigin(0.5);

    const shortName = trackName.length > 28 ? trackName.slice(0, 27) + '…' : trackName;
    this.add.text(width / 2, topSafeY + height * 0.035, `"${shortName}"`, {
      fontFamily: 'Arial',
      fontSize: `${RS.captionFs(width)}px`,
      color: '#7a85ad',
    }).setOrigin(0.5);

    const statsTop = topSafeY + height * 0.07;
    const statGap = width * 0.02;
    const statW = (contentW - statGap) / 2;
    const statH = Math.max(height * 0.08, 50);
    const leftX = contentX;
    const rightX = leftX + statW + statGap;

    const topStats = this.add.graphics();
    topStats.fillStyle(0x10162c, 0.96);
    topStats.fillRoundedRect(leftX, statsTop, statW, statH, rad);
    topStats.fillRoundedRect(rightX, statsTop, statW, statH, rad);
    topStats.lineStyle(1, 0x2b3961, 0.65);
    topStats.strokeRoundedRect(leftX, statsTop, statW, statH, rad);
    topStats.strokeRoundedRect(rightX, statsTop, statW, statH, rad);

    this.add.text(leftX + statW / 2, statsTop + statH * 0.3, I18n.t(I18n.t('Доход трека')), {
      fontFamily: 'Arial',
      fontSize: `${RS.tinyFs(width)}px`,
      color: '#7683ab',
    }).setOrigin(0.5);
    this.add.text(leftX + statW / 2, statsTop + statH * 0.7, `$${royalty.toFixed(0)}`, {
      fontFamily: 'Arial',
      fontSize: `${RS.bodyFs(width)}px`,
      color: '#dbe4ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(rightX + statW / 2, statsTop + statH * 0.3, I18n.t(I18n.t('Стоимость')), {
      fontFamily: 'Arial',
      fontSize: `${RS.tinyFs(width)}px`,
      color: '#7683ab',
    }).setOrigin(0.5);
    this.add.text(rightX + statW / 2, statsTop + statH * 0.7, `$${this.getClipCost(royalty, 'home')}–$${this.getClipCost(royalty, 'pro')}`, {
      fontFamily: 'Arial',
      fontSize: `${RS.captionFs(width)}px`,
      color: '#ffd166',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const opts: Array<{
      type: 'home' | 'decent' | 'pro';
      label: string; sub: string;
      accentColor: number; accentHex: string;
      reward: number;
      cost: number;
      note: string;
    }> = [
      {
        type: 'home',   label: 'ДОМАШНИЙ СЕТ',   sub: 'Смартфон · быстрый DIY-клип · 10 шаров',
        accentColor: 0x3a6b8a, accentHex: '#4b88aa',
        reward: this.getClipReward(royalty, 'home'),
        cost: this.getClipCost(royalty, 'home'),
        note: 'Лёгкий старт',
      },
      {
        type: 'decent', label: 'СТУДИЙНЫЙ СЕТ',  sub: 'Постановка · свет · чистая картинка · 20 шаров',
        accentColor: 0x6b4a8a, accentHex: '#9b6ecc',
        reward: this.getClipReward(royalty, 'decent'),
        cost: this.getClipCost(royalty, 'decent'),
        note: 'Сбалансированный вариант',
      },
      {
        type: 'pro',    label: 'ПОЛНЫЙ ПРОДАКШН',   sub: 'Команда · локации · визуальный размах · 30 шаров',
        accentColor: 0x8a6a22, accentHex: '#ffd166',
        reward: this.getClipReward(royalty, 'pro'),
        cost: this.getClipCost(royalty, 'pro'),
        note: 'Максимальный выхлоп',
      },
    ];

    const optionsTop = statsTop + statH + height * 0.02;
    const optionListH = bottomSafeY - optionsTop;
    const optionGap = Math.max(height * 0.015, 8);
    const cardH = (optionListH - optionGap * (opts.length - 1)) / opts.length;

    opts.forEach((opt, idx) => {
      const cardY = optionsTop + idx * (cardH + optionGap);
      const cardW = contentW;
      const cx = width / 2;

      const canAfford = state.money >= opt.cost;
      const hasEnergy = state.energy >= CLIP_ENERGY[opt.type];
      const enabled   = canAfford && hasEnergy;

      const card = this.add.graphics();
      card.fillStyle(enabled ? 0x0d1224 : 0x0a0d18, 0.9);
      card.fillRoundedRect(cx - cardW / 2, cardY, cardW, cardH, rad);
      card.lineStyle(1.5, opt.accentColor, enabled ? 0.7 : 0.25);
      card.strokeRoundedRect(cx - cardW / 2, cardY, cardW, cardH, rad);

      const barG = this.add.graphics();
      barG.fillStyle(opt.accentColor, enabled ? 0.85 : 0.2);
      barG.fillRect(cx - cardW / 2 + 1, cardY + 1, 4, cardH - 2);

      const labelAlpha = enabled ? 1 : 0.35;

      this.add.text(cx - cardW / 2 + width * 0.04, cardY + cardH * 0.15, opt.label, {
        fontFamily: 'Arial',
        fontSize: `${RS.buttonFs(width)}px`,
        color: opt.accentHex,
        fontStyle: 'bold',
      }).setAlpha(labelAlpha);

      this.add.text(cx - cardW / 2 + width * 0.04, cardY + cardH * 0.4, opt.sub, {
        fontFamily: 'Arial',
        fontSize: `${RS.tinyFs(width)}px`,
        color: '#8890b8',
        wordWrap: { width: cardW * 0.52 },
        maxLines: 1,
      }).setAlpha(labelAlpha);

      this.add.text(cx - cardW / 2 + width * 0.04, cardY + cardH * 0.65, opt.note, {
        fontFamily: 'Arial',
        fontSize: `${RS.tinyFs(width) - 1}px`,
        color: '#66769d',
      }).setAlpha(labelAlpha);

      const rwFs = Math.min(RS.titleFs(width), cardH * 0.25);
      this.add.text(cx + cardW * 0.14, cardY + cardH * 0.2, `+$${opt.reward}`, {
        fontFamily: 'Arial',
        fontSize: `${rwFs}px`,
        color: '#f7fbff',
        fontStyle: 'bold',
      }).setOrigin(0.5, 0).setAlpha(labelAlpha);

      this.add.text(cx + cardW * 0.14, cardY + cardH * 0.55, 'доход с клипа', {
        fontFamily: 'Arial',
        fontSize: `${RS.tinyFs(width)}px`,
        color: '#7f8aaf',
      }).setOrigin(0.5, 0).setAlpha(labelAlpha);

      this.add.text(cx + cardW / 2 - 12, cardY + cardH * 0.15, 'ЭНЕРГИЯ', {
        fontFamily: 'Arial',
        fontSize: `${Math.max(10, RS.tinyFs(width) - 1)}px`,
        color: '#65739d',
      }).setOrigin(1, 0).setAlpha(labelAlpha);
      this.add.text(cx + cardW / 2 - 12, cardY + cardH * 0.35, `⚡ ${CLIP_ENERGY[opt.type]}`, {
        fontFamily: 'Arial',
        fontSize: `${RS.captionFs(width)}px`,
        color: hasEnergy ? '#aabbee' : '#aa4444',
      }).setOrigin(1, 0).setAlpha(labelAlpha);

      this.add.text(cx + cardW / 2 - 12, cardY + cardH * 0.65, 'БЮДЖЕТ', {
        fontFamily: 'Arial',
        fontSize: `${Math.max(10, RS.tinyFs(width) - 1)}px`,
        color: '#65739d',
      }).setOrigin(1, 0).setAlpha(labelAlpha);
      this.add.text(cx + cardW / 2 - 12, cardY + cardH * 0.8, `$${opt.cost}`, {
        fontFamily: 'Arial',
        fontSize: `${Math.max(12, RS.bodyFs(width))}px`,
        color: canAfford ? '#ffd166' : '#aa4444',
        fontStyle: 'bold',
      }).setOrigin(1, 0).setAlpha(labelAlpha);

      if (!enabled) {
        this.add.text(cx, cardY + cardH / 2, canAfford ? I18n.t(I18n.t('Мало энергии')) : I18n.t(I18n.t('Мало денег')), {
          fontFamily: 'Arial',
          fontSize: `${RS.buttonFs(width)}px`,
          color: '#cc3344',
          fontStyle: 'bold',
        }).setOrigin(0.5);
        return;
      }

      const hitZone = this.add.rectangle(cx, cardY + cardH / 2, cardW, cardH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerover', () => {
        card.clear();
        card.fillStyle(0x14203a, 0.98);
        card.fillRoundedRect(cx - cardW / 2, cardY, cardW, cardH, rad);
        card.lineStyle(2, opt.accentColor, 1);
        card.strokeRoundedRect(cx - cardW / 2, cardY, cardW, cardH, rad);
      });
      hitZone.on('pointerout', () => {
        card.clear();
        card.fillStyle(0x0d1224, 0.9);
        card.fillRoundedRect(cx - cardW / 2, cardY, cardW, cardH, rad);
        card.lineStyle(1.5, opt.accentColor, 0.7);
        card.strokeRoundedRect(cx - cardW / 2, cardY, cardW, cardH, rad);
      });
      hitZone.on('pointerdown', () => this.launchShoot(trackId, opt.type, opt.cost, CLIP_ENERGY[opt.type], royalty));
    });
  }

  // ── Запуск съёмки ──────────────────────────────────────────────────────────
  private launchShoot(
    trackId: string, type: 'home' | 'decent' | 'pro',
    moneyCost: number, energyCost: number, trackRoyalty: number
  ) {
    const mgr   = GameStateManager.getInstance();
    const state = mgr.getState();

    if (state.money < moneyCost)  { this.showToast(I18n.t(I18n.t('Недостаточно денег!')));  return; }
    if (state.energy < energyCost){ this.showToast(I18n.t(I18n.t('Недостаточно энергии!'))); return; }

    const dayEnded = mgr.applyActionEffects(energyCost, { money: -moneyCost });
    if (dayEnded) { this.scene.stop(); return; }

    const track     = TrackManager.getInstance().getTrackById(trackId);
    const trackName = track?.name ?? 'Неизвестный трек';

    this.scene.pause();
    this.scene.launch('ClipShootingGame', {
      config: { trackName, type, trackRoyalty },
      onComplete: (miniResult: ClipMinigameResult) => {
        this.scene.resume();
        this._finishShootClip(trackId, type, miniResult, trackRoyalty);
      },
    });
  }

  // ── Финал после мини-игры ─────────────────────────────────────────────────
  private _finishShootClip(
    trackId: string, type: 'home' | 'decent' | 'pro',
    miniResult: ClipMinigameResult, trackRoyalty: number
  ) {
    const mgr = GameStateManager.getInstance();

    // Провал — клип сорвался, деньги уже потрачены
    if (miniResult.failed) {
      this.children.removeAll();
      super.create();
      this._showFailedScreen();
      return;
    }

    const baseRoyalty = Math.round(trackRoyalty * CLIP_REWARD_MULT[type]);

    const result = TrackManager.getInstance().shootClip(
      trackId, type, mgr.getState().popularity,
      mgr.getState().skills.visual.level, miniResult.bonus,
      baseRoyalty
    );

    if (result.success && result.royaltyGained > 0) {
      mgr.applyActionEffects(0, { money: result.royaltyGained });
    }
    if (result.success) {
      mgr.addFans(result.fansGained);
    }

    this.children.removeAll();
    super.create();
    this._showSuccessScreen(miniResult, result, type);
  }

  private _showFailedScreen() {
    const width  = this.cameras.main.width;
    const height = this.cameras.main.height;

    const cx = width / 2;
    const cy = height / 2;

    // Красный глоу
    const g = this.add.graphics();
    g.fillStyle(0xff1122, 0.06);
    g.fillCircle(cx, cy, 160);

    this.add.text(cx, cy - 70, '🎬', { font: '44px Arial' }).setOrigin(0.5).setAlpha(0.6);

    this.add.text(cx, cy - 14, 'КЛИП СОРВАЛСЯ', {
      font: 'bold 28px Arial', color: '#ff3355', letterSpacing: 3,
    }).setOrigin(0.5);

    this.add.text(cx, cy + 24, 'Слишком много пропущенных кадров.\nСъёмочная группа разошлась.', {
      font: '14px Arial', color: '#996677', align: 'center',
      wordWrap: { width: width * 0.7 },
    }).setOrigin(0.5);

    this.add.text(cx, cy + 72, 'Деньги потрачены, попробуй снова\nна другом треке.', {
      font: '12px Arial', color: '#554455', align: 'center',
    }).setOrigin(0.5);

    const btn = this.add.text(cx, height - Math.max(56, Math.round(height * 0.085)), '← НАЗАД К ТРЕКАМ', {
      font: `bold ${Phaser.Math.Clamp(Math.round(this.cameras.main.width * 0.036), 13, 16)}px Arial`, color: '#ff3355',
      backgroundColor: '#200010', padding: { x: 22, y: 10 },
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => { this.children.removeAll(); super.create(); this.buildUI(); });
  }

  private _showSuccessScreen(
    miniResult: ClipMinigameResult,
    result: ReturnType<typeof TrackManager.prototype.shootClip>,
    type: 'home' | 'decent' | 'pro'
  ) {
    const width  = this.cameras.main.width;
    const height = this.cameras.main.height;
    const cx = width / 2;

    const gradeColors: Record<ClipMinigameResult['grade'], string> = {
      gold: '#ffd166', silver: '#88ccff', bronze: '#cc8833', miss: '#ff4455',
    };
    const gc = gradeColors[miniResult.grade];

    this.add.text(cx, height * 0.18, I18n.t(I18n.t('КЛИП ГОТОВ!')), {
      font: 'bold 28px Arial', color: '#00ff88', letterSpacing: 2,
    }).setOrigin(0.5);

    this.add.text(cx, height * 0.28, `Поймано кадров: ${miniResult.score} / 30`, {
      font: 'bold 15px Arial', color: gc,
    }).setOrigin(0.5);

    // Сколько заработали
    const earned = result.royaltyGained ?? 0;
    this.add.text(cx, height * 0.38, `+$${earned}`, {
      font: 'bold 36px Arial', color: '#ffd166',
    }).setOrigin(0.5);

    const typeLabels: Record<'home' | 'decent' | 'pro', string> = {
      home: 'Домашний сет',
      decent: 'Студийный сет',
      pro: 'Полный продакшн',
    };

    this.add.text(cx, height * 0.46, typeLabels[type], {
      font: '13px Arial', color: '#7a85ad',
    }).setOrigin(0.5);

    if (result.fansGained > 0) {
      this.add.text(cx, height * 0.54, `+${result.fansGained} фанатов`, {
        font: 'bold 18px Arial', color: '#ffcc00',
      }).setOrigin(0.5);
    }

    this.add.text(cx, height * 0.62, result.message, {
      font: '14px Arial', color: '#8890b8', align: 'center',
      wordWrap: { width: width * 0.8 },
    }).setOrigin(0.5);

    const btn = this.add.text(cx, height - Math.max(56, Math.round(height * 0.085)), '← НАЗАД', {
      font: `bold ${Phaser.Math.Clamp(Math.round(this.cameras.main.width * 0.038), 14, 17)}px Arial`, color: '#ffd166',
      backgroundColor: '#1a1200', padding: { x: 28, y: 12 },
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => { this.children.removeAll(); super.create(); this.buildUI(); });
    this.offerRewardedClipBonus(result);
  }

  private offerRewardedClipBonus(result: ReturnType<typeof TrackManager.prototype.shootClip>) {
    const bonusMoney = Math.max(0, result.royaltyGained ?? 0);
    const bonusFans = Math.max(0, result.fansGained ?? 0);
    if (bonusMoney <= 0 && bonusFans <= 0) {
      return;
    }

    let adClaimed = false;
    const rewardLine = [
      bonusMoney > 0 ? `+$${bonusMoney}` : '',
      bonusFans > 0 ? `+${bonusFans} фанатов` : '',
    ].filter(Boolean).join(' и ');

    this.time.delayedCall(160, () => {
      if (!this.scene.isActive('ClipPanel') || this.scene.isActive('ResultRewardModal')) {
        return;
      }

      this.scene.launch('ResultRewardModal', {
        title: I18n.t(I18n.t('Итоги клипа')),
        baseRewardLines: [
          `Основная награда уже получена: ${rewardLine}`,
          result.message,
        ],
        adDescription: 'Это необязательная реклама после результата клипа.',
        adButtonText: `Смотреть рекламу: удвоить награду клипа ${rewardLine}`,
        continueText: I18n.t(I18n.t('Продолжить без рекламы')),
        onReward: () => {
          if (adClaimed) {
            return;
          }
          adClaimed = true;
          const gsm = GameStateManager.getInstance();
          if (bonusMoney > 0) {
            gsm.applyActionEffects(0, { money: bonusMoney }, { consumePhase: false });
          }
          if (bonusFans > 0) {
            gsm.addFans(bonusFans);
          }
        },
      });
      this.scene.bringToTop('ResultRewardModal');
    });
  }

  private showToast(msg: string) {
    const txt = this.add.text(
      this.cameras.main.width / 2, RS.closeBtnY(this.cameras.main.height) - 36, msg, {
        font: '14px Arial', color: '#ffaaaa',
        backgroundColor: '#440000', padding: { x: 10, y: 5 },
      }
    ).setOrigin(0.5);
    this.time.delayedCall(2000, () => txt.destroy());
  }
}
