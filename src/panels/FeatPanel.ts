import Phaser from 'phaser';
import { UIFactory } from '../ui/UIFactory';
import { GameStateManager } from '../core/GameStateManager';
import {
  RU_FEAT_ARTISTS,
  WEST_FEAT_ARTISTS,
  calcFeatArtistCutPercent,
  calcFeatPowerScore,
  calcFeatSynergyPercent,
  type FeatArtist,
  type FeatRegion,
} from '../data/FeatArtistsConfig';

type FeatDealOptionId = 'rush' | 'exclusiveVerse' | 'socialPush';

type FeatDealDraft = {
  extraFee: number;
  qualityBonus: number;
  promoBonus: number;
  fanBoost: number;
  artistCutDelta: number;
  labels: string[];
};

type FeatDealOption = {
  id: FeatDealOptionId;
  title: string;
  fee: number;
  qualityBonus: number;
  promoBonus: number;
  fanBoost: number;
  artistCutDelta: number;
};

const FEAT_DEAL_OPTIONS: FeatDealOption[] = [
  { id: 'rush', title: 'Срочный дедлайн', fee: 20, qualityBonus: 1, promoBonus: 0, fanBoost: 0, artistCutDelta: 2 },
  { id: 'exclusiveVerse', title: 'Эксклюзивный куплет', fee: 35, qualityBonus: 2, promoBonus: 0, fanBoost: 4, artistCutDelta: 5 },
  { id: 'socialPush', title: 'Совместный прогрев', fee: 25, qualityBonus: 0, promoBonus: 2, fanBoost: 8, artistCutDelta: 3 },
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

  private getCollabLabel(artist: FeatArtist): string {
    const parts = artist.name.split(' x ');
    return parts[0] || artist.name;
  }

  private getStyleLabel(artist: FeatArtist): string {
    const parts = artist.name.split(' x ');
    return parts[1] || 'Универсальный стиль';
  }

  private getTierMeta(artist: FeatArtist): { rarity: string; level: number; color: string } {
    const power = calcFeatPowerScore(artist);
    if (power >= 24) return { rarity: 'ЛЕГЕНДА', level: 5, color: '#ffd166' };
    if (power >= 20) return { rarity: 'ЭПИК', level: 4, color: '#e0aaff' };
    if (power >= 16) return { rarity: 'РЕДКИЙ', level: 3, color: '#90f1ff' };
    if (power >= 12) return { rarity: 'ПРОФИ', level: 2, color: '#b6f5c5' };
    return { rarity: 'НОВИЧОК', level: 1, color: '#c5c7d7' };
  }

  private getArtistStatus(
    artist: FeatArtist,
    selectedId: string | null,
    money: number,
    extraFee: number,
  ): { label: string; color: string; canPick: boolean; priceText: string } {
    const totalFee = artist.fee + extraFee;

    if (selectedId === artist.id) {
      return { label: 'ВЫБРАН', color: '#4ade80', canPick: true, priceText: `$ ${totalFee.toLocaleString()}` };
    }

    if (money < totalFee) {
      return {
        label: 'НЕТ ДЕНЕГ',
        color: '#ff9cb4',
        canPick: false,
        priceText: `$ ${totalFee.toLocaleString()}`,
      };
    }

    return {
      label: 'ДОСТУПЕН',
      color: '#9ecbff',
      canPick: true,
      priceText: `$ ${totalFee.toLocaleString()}`,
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
    let artistCutDelta = 0;
    const labels: string[] = [];

    FEAT_DEAL_OPTIONS.forEach((option) => {
      if (!this.dealChecks[option.id]) {
        return;
      }
      extraFee += option.fee;
      qualityBonus += option.qualityBonus;
      promoBonus += option.promoBonus;
      fanBoost += option.fanBoost;
      artistCutDelta += option.artistCutDelta;
      labels.push(option.title);
    });

    return { extraFee, qualityBonus, promoBonus, fanBoost, artistCutDelta, labels };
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

    UIFactory.createModalBackground(this, width, height);

    // TOP BLOCK
    this.add.text(width / 2, 45, 'ВЫБОР ФИТА', {
      fontFamily: 'Trebuchet MS',
      fontSize: '36px',
      color: '#ffffff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    this.add.text(width / 2, 78, 'Специальный гость усиливает релиз, но забирает часть роялти.', {
      fontFamily: 'Arial',
      fontSize: '15px',
      color: '#a9b7e8',
      align: 'center',
    }).setOrigin(0.5);

    this.add.text(width / 2, 100, 'Синергия = совместимость твоих навыков и гостя: выше % -> сильнее буст и мягче потеря доли.', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#90a6d8',
      align: 'center',
    }).setOrigin(0.5);

    // SCENE SWITCH (Middle-Top)
    const switchY = 130;
    
    // Background for switch
    this.add.rectangle(width / 2, switchY, 320, 40, 0x141829, 0.8)
      .setStrokeStyle(1, 0x2a3556, 1)
      .setInteractive();

    const isRu = this.region === 'ru';
    
    const ruBox = this.add.rectangle(width / 2 - 80, switchY, 156, 34, isRu ? 0x3d5af1 : 0x141829, isRu ? 1 : 0)
      .setInteractive({ useHandCursor: true });
    
    this.add.text(width / 2 - 80, switchY, 'СНГ Сцена', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: isRu ? '#ffffff' : '#6b7a9e',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const westBox = this.add.rectangle(width / 2 + 80, switchY, 156, 34, !isRu ? 0x3d5af1 : 0x141829, !isRu ? 1 : 0)
      .setInteractive({ useHandCursor: true });

    this.add.text(width / 2 + 80, switchY, 'Западная Сцена', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: !isRu ? '#ffffff' : '#6b7a9e',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    ruBox.on('pointerdown', () => { if (!isRu) { this.region = 'ru'; this.page = 0; this.render(); }});
    westBox.on('pointerdown', () => { if (isRu) { this.region = 'west'; this.page = 0; this.render(); }});

    // CARDS LIST
    const source = this.getSource();
    const bottomH = 80;
    const bottomY = height - bottomH / 2;
    const optionsY = height - bottomH - 30; // above bottom bar
    const pagY = optionsY - 40; // above options
    
    // Dynamic page size based on available space
    const availableForCards = pagY - 170; // startY is 185 but let's say 170 is top
    const cardH = 74;
    const cardSpacing = 12;
    const pageSize = Math.max(2, Math.floor(availableForCards / (cardH + cardSpacing)));
    
    const pageCount = Math.max(1, Math.ceil(source.length / pageSize));
    this.page = Phaser.Math.Clamp(this.page, 0, pageCount - 1);
    const pageStart = this.page * pageSize;
    const pageItems = source.slice(pageStart, pageStart + pageSize);

    const cardW = 640;
    const startY = 185;


    pageItems.forEach((artist, idx) => {
      const y = startY + idx * (cardH + 12);
      this.renderArtistCard(width / 2, y + cardH / 2, cardW, cardH, artist, selectedId, state.money, dealDraft.extraFee, dealDraft.artistCutDelta);
    });

    // PAGINATION
        // pagY is already computed above
    
    const prevBtn = this.add.text(width / 2 - 70, pagY, '◄ НАЗАД', {
      fontFamily: 'Arial', fontSize: '13px', color: this.page > 0 ? '#b8c8ff' : '#3a4a7a', fontStyle: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: this.page > 0 });
    
    this.add.text(width / 2, pagY, `${this.page + 1} / ${pageCount}`, {
      fontFamily: 'Arial', fontSize: '13px', color: '#6b7a9e'
    }).setOrigin(0.5);

    const nextBtn = this.add.text(width / 2 + 70, pagY, 'ВПЕРЕД ►', {
      fontFamily: 'Arial', fontSize: '13px', color: this.page < pageCount - 1 ? '#b8c8ff' : '#3a4a7a', fontStyle: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: this.page < pageCount - 1 });

    if (this.page > 0) prevBtn.on('pointerdown', () => { this.page--; this.render(); });
    if (this.page < pageCount - 1) nextBtn.on('pointerdown', () => { this.page++; this.render(); });

    // MODIFIERS (Compact block below cards)
    // optionsY is already computed above
    FEAT_DEAL_OPTIONS.forEach((option, index) => {
      const checked = this.dealChecks[option.id];
      const optW = 200;
      const x = (width / 2) - 210 + index * 210;
      
      const box = this.add.rectangle(x, optionsY, optW - 10, 32, checked ? 0x1f3460 : 0x101423)
        .setStrokeStyle(1, checked ? 0x4f6bd4 : 0x2a3556)
        .setInteractive({ useHandCursor: true });
        
      const optLabel = this.add.text(x, optionsY, `${option.title} (+$${option.fee}, -${option.artistCutDelta}% доля)`, {
        fontFamily: 'Arial', fontSize: '11px', 
        color: checked ? '#ffffff' : '#6b7a9e',
        fontStyle: checked ? 'bold' : 'normal'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      optLabel.on('pointerdown', () => { this.dealChecks[option.id] = !this.dealChecks[option.id]; this.render(); });

      box.on('pointerdown', () => {
        this.dealChecks[option.id] = !this.dealChecks[option.id];
        this.render();
      });
    });

    // BOTTOM SUMMARY BAR
    // bottomY is already computed above
    this.add.rectangle(width / 2, bottomY, width, bottomH, 0x0a0e17, 0.95)
      .setStrokeStyle(1, 0x1f2740)
      .setDepth(10);

    // Summary Text
    const summaryText = selected
      ? `ВЫБРАН: ${this.getCollabLabel(selected)} • ИТОГО: $${(selected.fee + dealDraft.extraFee).toLocaleString()}`
      : 'ФИТ НЕ ВЫБРАН (СОЛО-ТРЕК)';

    const selectedSynergy = selected
      ? calcFeatSynergyPercent(selected, {
          text: state.skills.text.level,
          flow: state.skills.flow.level,
          promotion: state.skills.promotion.level,
          performance: state.skills.performance.level,
        })
      : 0;
    const selectedArtistCut = selected
      ? calcFeatArtistCutPercent(selected, selectedSynergy, dealDraft.artistCutDelta)
      : 0;
    const selectedPlayerShare = selected ? Math.max(45, 100 - selectedArtistCut) : 100;

    this.add.text(width / 2 - 220, bottomY - 11, summaryText, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: selected ? '#4ade80' : '#d0d4f0',
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(11);

    const splitText = selected
      ? `Синергия ${selectedSynergy}% • Твоя доля ${selectedPlayerShare}% / Доля фита ${selectedArtistCut}%`
      : 'Соло: 100% роялти остаётся тебе';
    this.add.text(width / 2 - 220, bottomY + 11, splitText, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#8fb8ff',
    }).setOrigin(0, 0.5).setDepth(11);

    // Back / Solo / Confirm buttons
    const cancelBtn = this.add.text(width / 2 + 30, bottomY, 'СБРОС (СОЛО)', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ff9cb4',
      backgroundColor: '#2a141b', padding: { x: 16, y: 10 }, fontStyle: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(11);

    cancelBtn.on('pointerdown', () => {
      gsm.clearSelectedFeat();
      this.dealChecks = { rush: false, exclusiveVerse: false, socialPush: false };
      this.render(); // Just re-render without feat
    });

    const confirmBtn = this.add.text(width / 2 + 180, bottomY, 'ПОДТВЕРДИТЬ', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffffff',
      backgroundColor: '#3d5af1', padding: { x: 24, y: 10 }, fontStyle: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(11);

    confirmBtn.on('pointerdown', () => this.closeAndReturn());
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
    artistCutDelta: number,
  ) {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const isSelected = selectedId === artist.id;
    const tier = this.getTierMeta(artist);
    const synergy = calcFeatSynergyPercent(artist, {
      text: state.skills.text.level,
      flow: state.skills.flow.level,
      promotion: state.skills.promotion.level,
      performance: state.skills.performance.level,
    });
    const artistCut = calcFeatArtistCutPercent(artist, synergy, artistCutDelta);
    const playerShare = Math.max(45, 100 - artistCut);
    const status = this.getArtistStatus(artist, selectedId, money, extraFee);
    const collabName = this.getCollabLabel(artist);
    const styleName = this.getStyleLabel(artist);

    // Card BG
    const bgRender = this.add.rectangle(x, y, w, h, isSelected ? 0x1f3460 : 0x141829)
      .setStrokeStyle(1.4, isSelected ? 0x4f6bd4 : 0x2a3556);
      
    // Left tier color bar
    this.add.rectangle(x - w / 2 + 4, y, 8, h - 8, this.hexToColor(tier.color));

    // Name and Rarity
    this.add.text(x - w / 2 + 22, y - 14, collabName.toUpperCase(), {
      fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0, 0.5);

    this.add.text(x - w / 2 + 22, y + 8, `${tier.rarity} • ${styleName}`, {
      fontFamily: 'Arial', fontSize: '12px', color: tier.color, fontStyle: 'bold'
    }).setOrigin(0, 0.5);

    this.add.text(x - w / 2 + 22, y + 24, `Сила: +${artist.qualityBonus + artist.promoBonus + Math.round(artist.fanBoost/10)} • Доля тебе ${playerShare}%`, {
      fontFamily: 'Arial', fontSize: '11px', color: '#6b7a9e'
    }).setOrigin(0, 0.5);

    // Synergy
    const synColor = synergy >= 70 ? '#4ade80' : synergy >= 40 ? '#fcd34d' : '#f87171';
    this.add.text(x, y - 8, `СИНЕРГИЯ
${synergy}%`, {
      fontFamily: 'Arial', fontSize: '13px', color: synColor, fontStyle: 'bold', align: 'center'
    }).setOrigin(0.5);

    // Action Right Zone
    const priceText = status.priceText;
    const btnBgColor = isSelected ? '#4ade80' : status.canPick ? '#3d5af1' : '#2a2d44';
    const btnTextColor = isSelected ? '#000000' : status.canPick ? '#ffffff' : '#6b7a9e';
    const btnText = isSelected ? 'ВЫБРАНО' : status.canPick ? 'ВЫБРАТЬ' : 'НЕТ ДЕНЕГ';

    this.add.text(x + w / 2 - 20, y - 10, priceText, {
      fontFamily: 'Arial', fontSize: '15px', color: status.canPick || isSelected ? '#ffffff' : '#ff9cb4', fontStyle: 'bold'
    }).setOrigin(1, 0.5);

    const pickBtn = this.add.text(x + w / 2 - 20, y + 15, btnText, {
      fontFamily: 'Arial', fontSize: '12px', color: btnTextColor,
      backgroundColor: btnBgColor, padding: { x: 14, y: 6 }, fontStyle: 'bold'
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: status.canPick || isSelected });

    bgRender.setInteractive({ useHandCursor: status.canPick || isSelected });

    const pickArtist = () => {
      if (!status.canPick && !isSelected) {
        UIFactory.createFeedbackToast(
          this, this.cameras.main.width / 2, 100,
          'НЕТ ДЕНЕГ', `Не хватает $${Math.max(0, artist.fee + extraFee - money).toLocaleString()}`, true
        );
        return;
      }
      gsm.setSelectedFeat(artist.id);
      this.render();
    };

    pickBtn.on('pointerdown', pickArtist);
    bgRender.on('pointerdown', pickArtist);
  }
}
