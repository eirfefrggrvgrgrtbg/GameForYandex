import Phaser from 'phaser';
import { UIFactory } from '../ui/UIFactory';
import { GameStateManager } from '../core/GameStateManager';
import { RU_FEAT_ARTISTS, WEST_FEAT_ARTISTS, type FeatArtist, type FeatRegion } from '../data/FeatArtistsConfig';

type FeatDealOptionId = 'rush' | 'exclusiveVerse' | 'socialPush';

type FeatDealDraft = {
  extraFee: number;
  qualityBonus: number;
  promoBonus: number;
  fanBoost: number;
  labels: string[];
};

type FeatDealOption = {
  id: FeatDealOptionId;
  title: string;
  fee: number;
  qualityBonus: number;
  promoBonus: number;
  fanBoost: number;
};

const FEAT_DEAL_OPTIONS: FeatDealOption[] = [
  { id: 'rush', title: 'Срочный дедлайн', fee: 20, qualityBonus: 1, promoBonus: 0, fanBoost: 0 },
  { id: 'exclusiveVerse', title: 'Эксклюзивный куплет', fee: 35, qualityBonus: 2, promoBonus: 0, fanBoost: 4 },
  { id: 'socialPush', title: 'Совместный прогрев (сторис/тизеры)', fee: 25, qualityBonus: 0, promoBonus: 2, fanBoost: 8 },
];

export default class FeatPanel extends Phaser.Scene {
  private region: FeatRegion = 'ru';
  private page = 0;
  private returnTo: string = 'TrackBuilderPanel';
  private dealChecks: Record<FeatDealOptionId, boolean> = {
    rush: false,
    exclusiveVerse: false,
    socialPush: false,
  };

  constructor() {
    super('FeatPanel');
  }

  init(data: any) {
    if (data && data.returnTo) {
      this.returnTo = data.returnTo;
    } else {
      this.returnTo = 'TrackBuilderPanel';
    }

    this.dealChecks = {
      rush: false,
      exclusiveVerse: false,
      socialPush: false,
    };

    const labels: string[] = Array.isArray(data?.currentDeal?.labels) ? data.currentDeal.labels : [];
    FEAT_DEAL_OPTIONS.forEach((option) => {
      this.dealChecks[option.id] = labels.includes(option.title);
    });
  }

  create() {
    this.render();
  }

  private getSource(): FeatArtist[] {
    return this.region === 'ru' ? RU_FEAT_ARTISTS : WEST_FEAT_ARTISTS;
  }

  private getPageSize(height: number): number {
    const available = height - 350;
    const cardHeight = 88;
    return Phaser.Math.Clamp(Math.floor(available / (cardHeight + 10)), 4, 7);
  }

  private getCollabLabel(artist: FeatArtist): string {
    const parts = artist.name.split(' x ');
    return parts[0] || artist.name;
  }

  private getStyleLabel(artist: FeatArtist): string {
    const parts = artist.name.split(' x ');
    return parts[1] || 'Универсальный стиль';
  }

  private getTierMeta(artist: FeatArtist): { rarity: string; level: number; color: string } {
    const power = artist.qualityBonus * 2 + artist.promoBonus * 2 + Math.round(artist.fanBoost / 8);
    if (power >= 24) return { rarity: 'ЛЕГЕНДА', level: 5, color: '#ffd166' };
    if (power >= 20) return { rarity: 'ЭПИК', level: 4, color: '#e0aaff' };
    if (power >= 16) return { rarity: 'РЕДКИЙ', level: 3, color: '#90f1ff' };
    if (power >= 12) return { rarity: 'ПРОФИ', level: 2, color: '#b6f5c5' };
    return { rarity: 'НОВИЧОК', level: 1, color: '#c5c7d7' };
  }

  private getSynergyChance(artist: FeatArtist): number {
    const state = GameStateManager.getInstance().getState();
    const synergySkill =
      state.skills.flow.level * 1.2 +
      state.skills.text.level * 0.9 +
      state.skills.promotion.level * 0.8 +
      state.skills.performance.level * 0.5;
    const demandPenalty = artist.fee / 55 + artist.qualityBonus * 1.6 + artist.promoBonus * 1.2;
    return Phaser.Math.Clamp(Math.round(54 + synergySkill * 2.6 - demandPenalty), 18, 95);
  }

  private getArtistStatus(
    artist: FeatArtist,
    selectedId: string | null,
    money: number,
    extraFee: number,
  ): { label: string; color: string; canPick: boolean; priceText: string } {
    const totalFee = artist.fee + extraFee;

    if (selectedId === artist.id) {
      return { label: 'УЖЕ ВЫБРАН', color: '#8fffd2', canPick: true, priceText: `Итог: $${totalFee.toLocaleString()}` };
    }

    if (money < totalFee) {
      return {
        label: 'НЕДОСТУПЕН',
        color: '#ff9cb4',
        canPick: false,
        priceText: `Нужно $${totalFee.toLocaleString()}`,
      };
    }

    return {
      label: 'ДОСТУПЕН',
      color: '#9ecbff',
      canPick: true,
      priceText: `Пригласить за $${totalFee.toLocaleString()}`,
    };
  }

  private hexToColor(hex: string): number {
    return Phaser.Display.Color.HexStringToColor(hex).color;
  }

  private buildDealDraft(): FeatDealDraft {
    let extraFee = 0;
    let qualityBonus = 0;
    let promoBonus = 0;
    let fanBoost = 0;
    const labels: string[] = [];

    FEAT_DEAL_OPTIONS.forEach((option) => {
      if (!this.dealChecks[option.id]) {
        return;
      }
      extraFee += option.fee;
      qualityBonus += option.qualityBonus;
      promoBonus += option.promoBonus;
      fanBoost += option.fanBoost;
      labels.push(option.title);
    });

    return { extraFee, qualityBonus, promoBonus, fanBoost, labels };
  }

  private closeAndReturn() {
    const payload = { featDeal: this.buildDealDraft() };
    this.scene.stop();
    if (this.returnTo === 'TrackBuilderPanel') {
      this.scene.resume(this.returnTo, payload);
    } else {
      this.scene.launch(this.returnTo, payload);
    }
  }

  private render() {
    this.children.removeAll(true);

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const selected = gsm.getSelectedFeat();
    const selectedId = selected?.id ?? null;
    const dealDraft = this.buildDealDraft();

    const source = this.getSource();
    const pageSize = this.getPageSize(height);
    const pageCount = Math.max(1, Math.ceil(source.length / pageSize));
    this.page = Phaser.Math.Clamp(this.page, 0, pageCount - 1);
    const pageStart = this.page * pageSize;
    const pageItems = source.slice(pageStart, pageStart + pageSize);

    UIFactory.createModalBackground(this, width, height);
    this.add.rectangle(width / 2, 62, Math.min(width - 22, 820), 104, 0x0b1226, 0.86)
      .setStrokeStyle(1.2, 0x404f82, 0.7);

    this.add.text(width / 2, 36, 'КАТАЛОГ ФИТОВ', {
      fontFamily: 'Trebuchet MS',
      fontSize: '42px',
      color: '#e7d1ff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    this.add.text(width / 2, 66, 'Подбери артиста под вайб релиза и бюджет.', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#a9b7e8',
      align: 'center',
    }).setOrigin(0.5);

    const heroW = Math.min(width - 24, 720);

    const selectedText = selected
      ? `Ты + ${this.getCollabLabel(selected)} • База $${selected.fee.toLocaleString()} + опции $${dealDraft.extraFee.toLocaleString()}`
      : 'Соло-режим: фит не выбран.';

    this.add.rectangle(width / 2, 95, heroW, 26, selected ? 0x113829 : 0x3a2a17, 0.92)
      .setStrokeStyle(1, selected ? 0x4ed7a5 : 0xc89b62, 0.85);
    this.add.text(width / 2, 95, selectedText, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: selected ? '#c2ffe5' : '#ffe2ba',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: heroW - 20 },
    }).setOrigin(0.5);

    const tabY = 126;
    const ruBtn = this.add.text(width / 2 - 110, tabY, `Местная сцена`, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: this.region === 'ru' ? '#081018' : '#d0d4f0',
      backgroundColor: this.region === 'ru' ? '#78f4ff' : '#2a2d44',
      fontStyle: 'bold',
      padding: { x: 18, y: 9 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const westBtn = this.add.text(width / 2 + 110, tabY, `Зарубежная сцена`, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: this.region === 'west' ? '#081018' : '#d0d4f0',
      backgroundColor: this.region === 'west' ? '#78f4ff' : '#2a2d44',
      fontStyle: 'bold',
      padding: { x: 18, y: 9 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    ruBtn.on('pointerdown', () => {
      this.region = 'ru';
      this.page = 0;
      this.render();
    });
    westBtn.on('pointerdown', () => {
      this.region = 'west';
      this.page = 0;
      this.render();
    });

    this.add.text(width / 2, 156, `Страница ${this.page + 1}/${pageCount} • Баланс: $${state.money.toLocaleString()}`, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#a6aed8',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const checklistY = 186;
    const checklistW = Math.min(width - 24, 760);
    this.add.rectangle(width / 2, checklistY, checklistW, 46, 0x101a31, 0.9)
      .setStrokeStyle(1, 0x3a4c7a, 0.82);

    FEAT_DEAL_OPTIONS.forEach((option, index) => {
      const x = width / 2 - checklistW / 2 + 20 + index * (checklistW / 3);
      const checked = this.dealChecks[option.id];
      const box = this.add.text(x, checklistY - 10, checked ? '☑' : '☐', {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: checked ? '#8bf2ff' : '#94a0cc',
        fontStyle: 'bold',
      }).setInteractive({ useHandCursor: true });

      const label = this.add.text(x + 22, checklistY - 10, `${option.title} (+$${option.fee})`, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: checked ? '#d8f6ff' : '#a8b5dc',
      }).setInteractive({ useHandCursor: true });

      const toggle = () => {
        this.dealChecks[option.id] = !this.dealChecks[option.id];
        this.render();
      };

      box.on('pointerdown', toggle);
      label.on('pointerdown', toggle);
    });

    const cardW = Math.min(width - 24, 760);
    const cardX = (width - cardW) / 2;
    const cardH = 88;
    const startY = 218;

    pageItems.forEach((artist, idx) => {
      const y = startY + idx * (cardH + 10);
      this.renderArtistCard(cardX, y, cardW, cardH, artist, selectedId, state.money, dealDraft.extraFee);
    });

    const bottomY = height - 44;
    const navY = height - 82;

    const prevBtn = this.add.text(width / 2 - 120, navY, '← Предыдущая', {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      fontStyle: 'bold',
      padding: { x: 14, y: 8 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const nextBtn = this.add.text(width / 2 + 120, navY, 'Следующая →', {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#d0d4f0',
      backgroundColor: '#2a2d44',
      fontStyle: 'bold',
      padding: { x: 14, y: 8 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    if (this.page === 0) {
      prevBtn.setAlpha(0.45);
    }
    if (this.page >= pageCount - 1) {
      nextBtn.setAlpha(0.45);
    }

    prevBtn.on('pointerdown', () => {
      this.page = Phaser.Math.Clamp(this.page - 1, 0, pageCount - 1);
      this.render();
    });

    nextBtn.on('pointerdown', () => {
      this.page = Phaser.Math.Clamp(this.page + 1, 0, pageCount - 1);
      this.render();
    });

    const resetBtn = this.add.text(width / 2 - 120, bottomY, 'ПИСАТЬ СОЛО', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#ffe4e4',
      backgroundColor: '#4f2230',
      fontStyle: 'bold',
      padding: { x: 16, y: 9 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    resetBtn.on('pointerdown', () => {
      gsm.clearSelectedFeat();
      this.dealChecks = { rush: false, exclusiveVerse: false, socialPush: false };
      this.closeAndReturn(); // TrackBuilder will auto rollback to option 0
    });

    const doneBtn = this.add.text(width / 2 + 120, bottomY, 'ГОТОВО', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#06121a',
      backgroundColor: '#8bf2ff',
      padding: { x: 20, y: 9 },
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    doneBtn.on('pointerdown', () => this.closeAndReturn());

    const summaryText = selected
      ? `ФИНАЛЬНЫЙ СЧЁТ: $${(selected.fee + dealDraft.extraFee).toLocaleString()} • ${dealDraft.labels.length > 0 ? dealDraft.labels.join(', ') : 'без доп. условий'}`
      : 'ФИНАЛЬНЫЙ СЧЁТ: $0 • соло';
    this.add.text(width / 2, navY - 24, summaryText, {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: '#9cd9ff',
      align: 'center',
      wordWrap: { width: Math.min(width - 40, 820) },
    }).setOrigin(0.5);
  }

  private renderArtistCard(
    x: number,
    y: number,
    w: number,
    h: number,
    artist: FeatArtist,
    selectedId: string | null,
    money: number,
    extraFee: number,
  ) {
    const gsm = GameStateManager.getInstance();
    const isSelected = selectedId === artist.id;
    const tier = this.getTierMeta(artist);
    const tierColor = this.hexToColor(tier.color);
    const synergy = this.getSynergyChance(artist);
    const status = this.getArtistStatus(artist, selectedId, money, extraFee);
    const collabName = this.getCollabLabel(artist);
    const styleName = this.getStyleLabel(artist);

    this.add.rectangle(x + w / 2, y + h / 2, w, h, isSelected ? 0x163629 : 0x12182c, 0.95)
      .setStrokeStyle(1.6, isSelected ? 0x39c6ff : 0x4f5a88, 0.82);
    this.add.rectangle(x + 6, y + h / 2, 8, h - 10, tierColor, 0.9);

    this.add.text(x + 20, y + 12, `Ты x ${collabName}`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      fontStyle: 'bold',
    });

    this.add.text(x + 20, y + 36, `${tier.rarity} • ★ ${tier.level}`, {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: tier.color,
      fontStyle: 'bold',
    });

    this.add.text(x + 20, y + 54, `Стиль: ${styleName} • Кач +${artist.qualityBonus} • Промо +${artist.promoBonus} • Фанаты +${artist.fanBoost}`, {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: '#a8d7ff',
    });

    this.add.text(x + w - 18, y + 12, `СИНЕРГИЯ ${synergy}%`, {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: synergy >= 70 ? '#b6f5c5' : synergy >= 40 ? '#ffd166' : '#ff9cb4',
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    const barW = 170;
    this.add.rectangle(x + w - 18 - barW / 2, y + 34, barW, 8, 0x202643).setOrigin(0.5);
    this.add.rectangle(x + w - 18 - barW / 2 - barW / 2 + (barW * synergy) / 200, y + 34, Math.max(8, (barW * synergy) / 100), 8, synergy >= 70 ? 0x59f0d5 : synergy >= 40 ? 0xf8d66d : 0xff8fac)
      .setOrigin(0.5);

    this.add.text(x + w - 18, y + 50, status.label, {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: status.color,
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    const btn = this.add.text(x + w - 18, y + h - 12, isSelected ? '✓ ВЫБРАНО' : status.priceText, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: status.canPick || isSelected ? '#0b0b0b' : '#ffe4e4',
      backgroundColor: isSelected ? '#8ef0bf' : status.canPick ? '#8bf2ff' : '#5a3444',
      fontStyle: 'bold',
      padding: { x: 14, y: 7 },
    }).setOrigin(1, 1).setInteractive({ useHandCursor: status.canPick || isSelected });

    const pickArtist = () => {
      if (!status.canPick && !isSelected) {
        UIFactory.createFeedbackToast(
          this,
          this.cameras.main.width / 2,
          68,
          'ФИТ НЕДОСТУПЕН',
          `Не хватает $${artist.fee + extraFee - money} для приглашения ${collabName}.`,
          true,
        );
        return;
      }
      gsm.setSelectedFeat(artist.id);
      this.render();
    };

    btn.on('pointerdown', pickArtist);

    if (status.canPick && !isSelected) {
      btn.on('pointerover', () => btn.setBackgroundColor('#9ef6ff'));
      btn.on('pointerout', () => btn.setBackgroundColor('#8bf2ff'));
    }
  }
}
