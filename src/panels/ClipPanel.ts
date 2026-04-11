import BasePanel from './BasePanel';
import { TrackManager } from '../core/TrackManager';
import { GameStateManager } from '../core/GameStateManager';
import type { ClipMinigameResult } from '../minigames/ClipShootingGame';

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
    super('ClipPanel', 'Съёмка Клипа');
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
    const width  = this.cameras.main.width;
    const height = this.cameras.main.height;
    const tracks = TrackManager.getInstance().getAllTracks().filter(t => !t.hasShotClip && !!t.result);

    // ── Заголовок ────────────────────────────────────────────────────────────
    // Акцент-линия под хедером базовой панели
    this.add.rectangle(width / 2, 76, width * 0.6, 1, 0x9d4edd, 0.35).setOrigin(0.5);

    this.add.text(width / 2, 94, 'КЛИПЫ', {
      font: 'bold 26px Arial', color: '#ffffff', letterSpacing: 4,
    }).setOrigin(0.5);

    this.add.text(width / 2, 118, 'Выбери релиз и сразу переходи к съёмке', {
      font: '12px Arial', color: '#7a85ad',
    }).setOrigin(0.5);

    if (tracks.length === 0) {
      const emptyBoxY = height / 2 - 20;
      this.add.rectangle(width / 2, emptyBoxY, width * 0.78, 100, 0x1a1f38, 0.7)
        .setStrokeStyle(1, 0x3b4470, 0.6);
      this.add.text(width / 2, emptyBoxY - 14, 'Нет доступных треков', {
        font: 'bold 16px Arial', color: '#8890b0',
      }).setOrigin(0.5);
      this.add.text(width / 2, emptyBoxY + 16, 'Сними и выпусти трек — тогда возвращайся сюда', {
        font: '13px Arial', color: '#555e80', align: 'center', wordWrap: { width: width * 0.65 },
      }).setOrigin(0.5);
      return;
    }

    // ── Панель контента ───────────────────────────────────────────────────────
    const panelPad   = 18;
    const panelTop   = 142;
    const rowGap     = 8;
    const listItemH  = 66;
    // Вычисляем заранее, чтобы panelBg имел правильный размер
    const sepY        = panelTop + 130;
    const listStartY  = sepY + 28;  // = panelTop + 158
    const visibleTracks = [...tracks]
      .sort((a, b) => this.getTrackRoyaltyValue(b.id) - this.getTrackRoyaltyValue(a.id));
    const totalListH     = visibleTracks.length * (listItemH + rowGap);
    const availableListH = Math.max(listItemH * 2, height - listStartY - 60);
    const cappedListH    = Math.min(totalListH, availableListH);
    const panelH = (listStartY - panelTop) + cappedListH + 12;
    const panelW = width - panelPad * 2;

    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x0c1022, 0.86);
    panelBg.fillRoundedRect(panelPad, panelTop, panelW, panelH, 18);
    panelBg.lineStyle(1.2, 0x24355f, 0.75);
    panelBg.strokeRoundedRect(panelPad, panelTop, panelW, panelH, 18);

    let selectedTrackId   = visibleTracks[0].id;
    let selectedTrackName = visibleTracks[0].name;

    const featureY = panelTop + 16;
    const featureH = 96;
    const featureX = panelPad + 16;
    const featureW = panelW - 32;
    const featureBg = this.add.graphics();
    const featureChips = this.add.graphics();

    const selLabel = this.add.text(featureX + 18, featureY + 14, 'ГОТОВ К СЪЁМКЕ', {
      font: 'bold 10px Arial', color: '#6c7bb0', letterSpacing: 2,
    });

    const selName = this.add.text(featureX + 18, featureY + 34, selectedTrackName, {
      font: 'bold 18px Arial', color: '#f4f6ff',
      wordWrap: { width: featureW - 280 },
    });

    const selMetaA = this.add.text(featureX + 18, featureY + 70, '', {
      font: 'bold 12px Arial', color: '#cfe0ff',
    });
    const selMetaB = this.add.text(featureX + 176, featureY + 70, '', {
      font: 'bold 12px Arial', color: '#ffd166',
    });

    const selHint = this.add.text(featureX + featureW - 170, featureY + 20, 'Сначала выбираешь релиз\nпотом формат съёмки', {
      font: '12px Arial', color: '#7683ab', align: 'right',
    }).setOrigin(1, 0);
    void selLabel;
    void selHint;

    const btnX   = featureX + featureW - 18;
    const btnY   = featureY + featureH - 22;
    const ctaBg  = this.add.graphics();
    const ctaTxt = this.add.text(btnX, btnY, 'ВЫБРАТЬ ФОРМАТ', {
      font: 'bold 13px Arial', color: '#0a0a0f', padding: { x: 14, y: 8 },
    }).setOrigin(1, 0.5);

    const drawCtaBtn = (hover: boolean) => {
      ctaBg.clear();
      ctaBg.fillStyle(hover ? 0xffe7a8 : 0xffd166);
      const bx = ctaTxt.x - ctaTxt.width - 14;
      const by = ctaTxt.y - ctaTxt.height / 2 - 8;
      ctaBg.fillRoundedRect(bx, by, ctaTxt.width + 28, ctaTxt.height + 16, 8);
    };
    drawCtaBtn(false);
    ctaTxt.setInteractive({ useHandCursor: true })
      .on('pointerover',  () => drawCtaBtn(true))
      .on('pointerout',   () => drawCtaBtn(false))
      .on('pointerdown',  () => this.showClipOptions(selectedTrackId, selectedTrackName));

    // Тонкий разделитель
    this.add.graphics().lineStyle(1, 0x2e3a5e, 0.5)
      .beginPath().moveTo(panelPad + 14, sepY).lineTo(width - panelPad - 14, sepY).strokePath();

    this.add.text(panelPad + 18, sepY + 10, 'ДОСТУПНЫЕ ТРЕКИ', {
      font: 'bold 10px Arial', color: '#6273ab', letterSpacing: 2,
    });

    // ── Список треков со скроллом ──────────────────────────────────────────────
    const rowBgs:    Phaser.GameObjects.Graphics[] = [];
    const rowTitles: Phaser.GameObjects.Text[]     = [];
    const rowSubs:   Phaser.GameObjects.Text[]     = [];
    const rowStats:  Phaser.GameObjects.Text[]     = [];

    // Контейнер — его Y = listStartY (начало области списка). Дочерние объекты
    // используют LOCAL координаты (без listStartY), контейнер сдвигается при скролле.
    const scrollCont = this.add.container(0, listStartY);

    // Geometry-маска: фиксирована в мировых координатах, обрезает вышедшие за
    // пределы видимой области строки при скролле.
    const maskG = this.make.graphics();
    maskG.setVisible(false);
    maskG.fillStyle(0xffffff);
    maskG.fillRect(panelPad + 10, listStartY, panelW - 20, cappedListH);
    scrollCont.setMask(maskG.createGeometryMask());

    let scrollY = 0;
    const maxScrollY = Math.max(0, totalListH - rowGap - cappedListH);

    const redrawFeature = () => {
      const royalty = this.getTrackRoyaltyValue(selectedTrackId);
      const cost    = this.getClipCost(royalty, 'home');
      featureBg.clear();
      featureBg.fillStyle(0x121936, 0.98);
      featureBg.fillRoundedRect(featureX, featureY, featureW, featureH, 18);
      featureBg.lineStyle(1.5, 0x3a4f84, 0.9);
      featureBg.strokeRoundedRect(featureX, featureY, featureW, featureH, 18);
      featureBg.fillStyle(0xffd166, 0.95);
      featureBg.fillRoundedRect(featureX + 12, featureY + 14, 6, featureH - 28, 4);
      featureChips.clear();
      featureChips.fillStyle(0x0b1026, 1);
      featureChips.fillRoundedRect(featureX + 18, featureY + 64, 136, 22, 10);
      featureChips.fillRoundedRect(featureX + 162, featureY + 64, 136, 22, 10);
      featureChips.lineStyle(1, 0x263760, 0.6);
      featureChips.strokeRoundedRect(featureX + 18, featureY + 64, 136, 22, 10);
      featureChips.strokeRoundedRect(featureX + 162, featureY + 64, 136, 22, 10);
      selName.setText(selectedTrackName);
      selMetaA.setText(`Доход  $${royalty.toFixed(0)}`);
      selMetaB.setText(`Бюджет  $${cost}`);
    };

    const redrawRows = () => {
      visibleTracks.forEach((track, idx) => {
        const chosen = track.id === selectedTrackId;
        const g  = rowBgs[idx];
        const ly = idx * (listItemH + rowGap); // LOCAL y внутри scrollCont
        const rw = panelW - 20;
        g.clear();
        if (chosen) {
          g.fillStyle(0x1a2344, 0.96);
          g.fillRoundedRect(panelPad + 10, ly, rw, listItemH, 12);
          g.lineStyle(1.5, 0xffd166, 0.9);
          g.strokeRoundedRect(panelPad + 10, ly, rw, listItemH, 12);
          g.fillStyle(0xffd166, 0.9);
          g.fillRoundedRect(panelPad + 20, ly + 12, 4, listItemH - 24, 2);
        } else {
          g.fillStyle(0x12192f, 0.84);
          g.fillRoundedRect(panelPad + 10, ly, rw, listItemH, 12);
          g.lineStyle(1, 0x2c3961, 0.55);
          g.strokeRoundedRect(panelPad + 10, ly, rw, listItemH, 12);
        }
        rowTitles[idx].setColor(chosen ? '#fff9e4' : '#d8def7');
        rowSubs[idx].setColor(chosen ? '#aebce8' : '#6a7393');
        rowStats[idx].setColor(chosen ? '#ffd166' : '#9bb0d8');
      });
    };

    visibleTracks.forEach((track, idx) => {
      const ly      = idx * (listItemH + rowGap); // LOCAL y
      const royalty = this.getTrackRoyaltyValue(track.id);
      const cost    = this.getClipCost(royalty, 'home');
      const shortTitle = track.name.length > 34 ? `${track.name.slice(0, 33)}…` : track.name;

      const g = this.add.graphics();
      rowBgs.push(g);
      scrollCont.add(g);

      const titleTxt = this.add.text(panelPad + 34, ly + 11, shortTitle, {
        font: 'bold 15px Arial', color: '#d8def7',
      });
      rowTitles.push(titleTxt);
      scrollCont.add(titleTxt);

      const subTxt = this.add.text(panelPad + 34, ly + 35, 'Доступен для клипа', {
        font: '11px Arial', color: '#6a7393',
      });
      rowSubs.push(subTxt);
      scrollCont.add(subTxt);

      const statTxt = this.add.text(width - panelPad - 28, ly + 19, `$${royalty.toFixed(0)}   ·   $${cost}`, {
        font: 'bold 13px Arial', color: '#9bb0d8',
      }).setOrigin(1, 0);
      rowStats.push(statTxt);
      scrollCont.add(statTxt);

      const labelTxt = this.add.text(width - panelPad - 28, ly + 39, 'доход   ·   бюджет', {
        font: '10px Arial', color: '#5f6887',
      }).setOrigin(1, 0);
      scrollCont.add(labelTxt);

      const hitArea = this.add.rectangle(
        width / 2, ly + listItemH / 2,
        panelW - 20, listItemH,
        0x000000, 0
      ).setInteractive({ useHandCursor: true });
      scrollCont.add(hitArea);

      hitArea.on('pointerdown', () => {
        // Игнорируем клики на строках, вышедших за границы видимой области
        const worldY = (listStartY - scrollY) + ly + listItemH / 2;
        if (worldY < listStartY || worldY > listStartY + cappedListH) return;
        selectedTrackId   = track.id;
        selectedTrackName = track.name;
        redrawFeature();
        redrawRows();
      });
    });

    redrawFeature();
    redrawRows();

    // ── Скролл ──────────────────────────────────────────────────────────────
    if (maxScrollY > 0) {
      // Колёсико мыши
      this.input.on('wheel', (_p: unknown, _g: unknown, _dx: number, dy: number) => {
        scrollY = Phaser.Math.Clamp(scrollY + dy * 0.6, 0, maxScrollY);
        scrollCont.y = listStartY - scrollY;
      });
      // Свайп / тач drag
      let dragAnchorY = -1;
      let dragAnchorScroll = 0;
      this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
        if (ptr.y >= listStartY && ptr.y <= listStartY + cappedListH) {
          dragAnchorY = ptr.y;
          dragAnchorScroll = scrollY;
        }
      });
      this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
        if (!ptr.isDown || dragAnchorY < 0) return;
        scrollY = Phaser.Math.Clamp(dragAnchorScroll + (dragAnchorY - ptr.y), 0, maxScrollY);
        scrollCont.y = listStartY - scrollY;
      });
      this.input.on('pointerup', () => { dragAnchorY = -1; });
      // Подсказка внизу
      this.add.text(width / 2, listStartY + cappedListH + 8,
        `↕  ${visibleTracks.length} треков — прокрути колёсиком`, {
          font: '10px Arial', color: '#3a4570', align: 'center',
        }).setOrigin(0.5);
    }
  }

  // ── Экран выбора формата клипа ─────────────────────────────────────────────
  private showClipOptions(trackId: string, trackName: string) {
    this.children.removeAll();
    super.create();

    const width  = this.cameras.main.width;

    const royalty = this.getTrackRoyaltyValue(trackId);
    const state   = GameStateManager.getInstance().getState();

    // Заголовок
    this.add.text(width / 2, 86, 'ФОРМАТ КЛИПА', {
      font: 'bold 20px Arial', color: '#fff', letterSpacing: 3,
    }).setOrigin(0.5);

    const shortName = trackName.length > 28 ? trackName.slice(0, 27) + '…' : trackName;
    this.add.text(width / 2, 110, `"${shortName}"`, {
      font: '13px Arial', color: '#7a85ad',
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, 126, width * 0.5, 1, 0x9d4edd, 0.3).setOrigin(0.5);

    const topStats = this.add.graphics();
    topStats.fillStyle(0x10162c, 0.96);
    topStats.fillRoundedRect(width / 2 - 176, 142, 160, 46, 14);
    topStats.fillRoundedRect(width / 2 + 16, 142, 160, 46, 14);
    topStats.lineStyle(1, 0x2b3961, 0.65);
    topStats.strokeRoundedRect(width / 2 - 176, 142, 160, 46, 14);
    topStats.strokeRoundedRect(width / 2 + 16, 142, 160, 46, 14);

    this.add.text(width / 2 - 96, 156, 'Доход трека', {
      font: '11px Arial', color: '#7683ab',
    }).setOrigin(0.5);
    this.add.text(width / 2 - 96, 174, `$${royalty.toFixed(0)}`, {
      font: 'bold 15px Arial', color: '#dbe4ff',
    }).setOrigin(0.5);

    this.add.text(width / 2 + 96, 156, 'Стоимость', {
      font: '11px Arial', color: '#7683ab',
    }).setOrigin(0.5);
    this.add.text(width / 2 + 96, 174, `$${this.getClipCost(royalty,'home')}–$${this.getClipCost(royalty,'pro')}`, {
      font: 'bold 14px Arial', color: '#ffd166',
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

    opts.forEach((opt, idx) => {
      const cardY = 208 + idx * 108;
      const cardW = width * 0.86;
      const cardH = 96;
      const cx    = width / 2;

      const canAfford = state.money >= opt.cost;
      const hasEnergy = state.energy >= CLIP_ENERGY[opt.type];
      const enabled   = canAfford && hasEnergy;

      // Card bg
      const card = this.add.graphics();
      card.fillStyle(enabled ? 0x0d1224 : 0x0a0d18, 0.9);
      card.fillRoundedRect(cx - cardW / 2, cardY, cardW, cardH, 12);
      card.lineStyle(1.5, opt.accentColor, enabled ? 0.7 : 0.25);
      card.strokeRoundedRect(cx - cardW / 2, cardY, cardW, cardH, 12);

      // Left accent bar
      const barG = this.add.graphics();
      barG.fillStyle(opt.accentColor, enabled ? 0.85 : 0.2);
      barG.fillRect(cx - cardW / 2 + 1, cardY + 1, 4, cardH - 2);

      const labelAlpha = enabled ? 1 : 0.35;

      this.add.text(cx - cardW / 2 + 22, cardY + 14, opt.label, {
        font: 'bold 16px Arial', color: opt.accentHex,
      }).setAlpha(labelAlpha);

      this.add.text(cx - cardW / 2 + 22, cardY + 36, opt.sub, {
        font: '12px Arial', color: '#8890b8',
      }).setAlpha(labelAlpha);

      this.add.text(cx - cardW / 2 + 22, cardY + 60, opt.note, {
        font: '11px Arial', color: '#66769d',
      }).setAlpha(labelAlpha);

      this.add.text(cx + 16, cardY + 22, `+$${opt.reward}`, {
        font: 'bold 26px Arial', color: '#f7fbff',
      }).setOrigin(0.5, 0).setAlpha(labelAlpha);

      this.add.text(cx + 16, cardY + 50, 'доход с клипа', {
        font: '11px Arial', color: '#7f8aaf',
      }).setOrigin(0.5, 0).setAlpha(labelAlpha);

      // Energy cost
      this.add.text(cx + cardW / 2 - 14, cardY + 16, 'ЭНЕРГИЯ', {
        font: '10px Arial', color: '#65739d',
      }).setOrigin(1, 0).setAlpha(labelAlpha);
      this.add.text(cx + cardW / 2 - 14, cardY + 30, `⚡ ${CLIP_ENERGY[opt.type]}`, {
        font: '12px Arial', color: hasEnergy ? '#aabbee' : '#aa4444',
      }).setOrigin(1, 0).setAlpha(labelAlpha);

      this.add.text(cx + cardW / 2 - 14, cardY + 54, 'БЮДЖЕТ', {
        font: '10px Arial', color: '#65739d',
      }).setOrigin(1, 0).setAlpha(labelAlpha);
      this.add.text(cx + cardW / 2 - 14, cardY + 68, `$${opt.cost}`, {
        font: 'bold 14px Arial', color: canAfford ? '#ffd166' : '#aa4444',
      }).setOrigin(1, 0).setAlpha(labelAlpha);

      if (!enabled) {
        this.add.text(cx, cardY + cardH / 2, canAfford ? 'Мало энергии' : 'Мало денег', {
          font: 'bold 13px Arial', color: '#cc3344',
        }).setOrigin(0.5);
        return;
      }

      // Hover / click
      const hitZone = this.add.rectangle(cx, cardY + cardH / 2, cardW, cardH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerover', () => {
        card.clear();
        card.fillStyle(0x14203a, 0.98);
        card.fillRoundedRect(cx - cardW / 2, cardY, cardW, cardH, 12);
        card.lineStyle(2, opt.accentColor, 1);
        card.strokeRoundedRect(cx - cardW / 2, cardY, cardW, cardH, 12);
      });
      hitZone.on('pointerout', () => {
        card.clear();
        card.fillStyle(0x0d1224, 0.9);
        card.fillRoundedRect(cx - cardW / 2, cardY, cardW, cardH, 12);
        card.lineStyle(1.5, opt.accentColor, 0.7);
        card.strokeRoundedRect(cx - cardW / 2, cardY, cardW, cardH, 12);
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

    if (state.money < moneyCost)  { this.showToast('Недостаточно денег!');  return; }
    if (state.energy < energyCost){ this.showToast('Недостаточно энергии!'); return; }

    const dayEnded = mgr.applyActionEffects(energyCost, { money: -moneyCost });
    if (dayEnded) { this.scene.stop(); return; }

    const track     = TrackManager.getInstance().getTrackById(trackId);
    const trackName = track?.name ?? 'Неизвестный трек';

    this.scene.launch('ClipShootingGame', {
      config: { trackName, type, trackRoyalty },
      onComplete: (miniResult: ClipMinigameResult) => {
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

    const btn = this.add.text(cx, height - 80, '← НАЗАД К ТРЕКАМ', {
      font: 'bold 15px Arial', color: '#ff3355',
      backgroundColor: '#200010', padding: { x: 22, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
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

    this.add.text(cx, height * 0.18, 'КЛИП ГОТОВ!', {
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

    const btn = this.add.text(cx, height - 80, '← НАЗАД', {
      font: 'bold 16px Arial', color: '#ffd166',
      backgroundColor: '#1a1200', padding: { x: 28, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => { this.children.removeAll(); super.create(); this.buildUI(); });
  }

  private showToast(msg: string) {
    const txt = this.add.text(
      this.cameras.main.width / 2, this.cameras.main.height - 120, msg, {
        font: '14px Arial', color: '#ffaaaa',
        backgroundColor: '#440000', padding: { x: 10, y: 5 },
      }
    ).setOrigin(0.5);
    this.time.delayedCall(2000, () => txt.destroy());
  }
}
