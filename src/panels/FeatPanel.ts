import { I18n } from '../i18n/I18n';
import Phaser from 'phaser';
import { UIFactory } from '../ui/UIFactory';
import { GameStateManager } from '../core/GameStateManager';
import { RS } from '../ui/ResponsiveScale';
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
  { id: 'rush', title: I18n.t('Срочный дедлайн'), fee: 20, qualityBonus: 1, promoBonus: 0, fanBoost: 0, artistCutDelta: 2 },
  { id: 'exclusiveVerse', title: I18n.t('Эксклюзивный куплет'), fee: 35, qualityBonus: 2, promoBonus: 0, fanBoost: 4, artistCutDelta: 5 },
  { id: 'socialPush', title: I18n.t('Совместный прогрев'), fee: 25, qualityBonus: 0, promoBonus: 2, fanBoost: 8, artistCutDelta: 3 },
];

export default class FeatPanel extends Phaser.Scene {
  private region: FeatRegion = 'ru';
  private page = 0;
  private totalPages = 1;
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
    if (!this.scale.listeners('resize').some(fn => (fn as any).context === this)) {
      this.scale.on('resize', () => {
        if (this.scene.isActive()) {
          this.render();
        }
      }, this);
    }
    this.render();
    this.addSwipeGesture();
  }

  private addSwipeGesture() {
    let swipeStartY = 0;
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      swipeStartY = ptr.y;
    });
    this.input.on('pointerup', (ptr: Phaser.Input.Pointer) => {
      const dy = swipeStartY - ptr.y;
      const dx = Math.abs(ptr.x - ptr.downX);
      if (Math.abs(dy) < 30 || dx > Math.abs(dy) * 0.8) return;
      if (dy > 0 && this.page < this.totalPages - 1) { this.page++; this.render(); }
      else if (dy < 0 && this.page > 0) { this.page--; this.render(); }
    });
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
      return { label: I18n.t('ВЫБРАН'), color: '#4ade80', canPick: true, priceText: `$ ${totalFee.toLocaleString()}` };
    }

    if (money < totalFee) {
      return {
        label: I18n.t('НЕТ ДЕНЕГ'),
        color: '#ff9cb4',
        canPick: false,
        priceText: `$ ${totalFee.toLocaleString()}`,
      };
    }

    return {
      label: I18n.t('ДОСТУПЕН'),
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
    const isMobile = RS.isMobile(width);
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const selected = gsm.getSelectedFeat();
    const selectedId = selected?.id ?? null;
    const dealDraft = this.buildDealDraft();

    UIFactory.createModalBackground(this, width, height);

    // TOP BLOCK
    const titleFs = RS.titleFs(width);
    this.add.text(width / 2, isMobile ? 28 : 45, 'ВЫБОР ФИТА', {
      fontFamily: 'Trebuchet MS',
      fontSize: `${titleFs}px`,
      color: '#ffffff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    const subFs = RS.tinyFs(width);
    this.add.text(width / 2, isMobile ? 50 : 78, 'Специальный гость усиливает релиз, но забирает часть роялти.', {
      fontFamily: 'Arial',
      fontSize: `${subFs}px`,
      color: '#a9b7e8',
      align: 'center',
      wordWrap: { width: width - 30 },
    }).setOrigin(0.5);

    if (!isMobile) {
      this.add.text(width / 2, 100, 'Синергия = совместимость твоих навыков и гостя: выше % -> сильнее буст и мягче потеря доли.', {
        fontFamily: 'Arial',
        fontSize: `${RS.tinyFs(width)}px`,
        color: '#90a6d8',
        align: 'center',
      }).setOrigin(0.5);
    }

    // SCENE SWITCH (Middle-Top)
    const switchY = isMobile ? 74 : 130;
    const switchW = Math.min(320, width - 40);
    const switchHalfW = Math.round(switchW / 2);
    
    // Background for switch
    this.add.rectangle(width / 2, switchY, switchW, 36, 0x141829, 0.8)
      .setStrokeStyle(1, 0x2a3556, 1)
      .setInteractive();

    const isRu = this.region === 'ru';
    
    const ruBox = this.add.rectangle(width / 2 - switchHalfW / 2, switchY, switchHalfW - 2, 30, isRu ? 0x3d5af1 : 0x141829, isRu ? 1 : 0)
      .setInteractive({ useHandCursor: true });
    
    const switchFs = RS.captionFs(width);
    this.add.text(width / 2 - switchHalfW / 2, switchY, 'СНГ Сцена', {
      fontFamily: 'Arial',
      fontSize: `${switchFs}px`,
      color: isRu ? '#ffffff' : '#6b7a9e',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const westBox = this.add.rectangle(width / 2 + switchHalfW / 2, switchY, switchHalfW - 2, 30, !isRu ? 0x3d5af1 : 0x141829, !isRu ? 1 : 0)
      .setInteractive({ useHandCursor: true });

    this.add.text(width / 2 + switchHalfW / 2, switchY, 'Западная Сцена', {
      fontFamily: 'Arial',
      fontSize: `${switchFs}px`,
      color: !isRu ? '#ffffff' : '#6b7a9e',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    ruBox.on('pointerdown', () => { if (!isRu) { this.region = 'ru'; this.page = 0; this.render(); }});
    westBox.on('pointerdown', () => { if (isRu) { this.region = 'west'; this.page = 0; this.render(); }});

    // CARDS LIST  — layout computed bottom-up to avoid magic-number chains
    const source = this.getSource();

    // ── Step 1: bottom safe zone (system bars + small buffer)
    const safePad     = Math.round(height * 0.025);

    // ── Step 2: bottom summary bar
    const bottomH     = Math.max(isMobile ? 86 : 76, Math.round(height * 0.12));
    const bottomY     = height - safePad - Math.round(bottomH / 2);

    // ── Step 3: deal-modifier options block (above bottom bar)
    const optRowH     = isMobile ? 24 : 32;
    const optGap      = isMobile ? 3 : 6;
    const optBlockH   = FEAT_DEAL_OPTIONS.length * optRowH + (FEAT_DEAL_OPTIONS.length - 1) * optGap;
    const optBlockTop = bottomY - Math.round(bottomH / 2) - (isMobile ? 6 : 10) - optBlockH;
    const optionsY    = optBlockTop + Math.round(optBlockH / 2);

// ── Step 4: pagination & cards layout
      const pagH        = Math.max(isMobile ? 22 : 28, Math.round(height * 0.038));
      const startY      = switchY + (isMobile ? 32 : 50);

      const cardH       = Math.max(
        isMobile ? 54 : 64,
        Math.min(Math.round(height * 0.095), isMobile ? 76 : 92),
      );
      const cardSpacing = Math.max(isMobile ? 6 : 8, Math.round(height * 0.008));
      
      // Strict layout bounds to prevent any overlap
      const pagBottomEdge = optBlockTop - (isMobile ? 6 : 10);
      const pagTopEdge    = pagBottomEdge - pagH;
      const pagY          = pagTopEdge + Math.round(pagH / 2);
      
      const cardsBottomBlock = pagTopEdge - (isMobile ? 6 : 10);
      const availableForCards = Math.max(10, cardsBottomBlock - startY);
      
      const pageSize = Math.max(2, Math.floor((availableForCards + cardSpacing) / (cardH + cardSpacing)));
    
    const pageCount = Math.max(1, Math.ceil(source.length / pageSize));
    this.totalPages = pageCount;
    this.page = Phaser.Math.Clamp(this.page, 0, pageCount - 1);
    const pageStart = this.page * pageSize;
    const pageItems = source.slice(pageStart, pageStart + pageSize);

    const cardW = Math.min(width - 16, 640);


    pageItems.forEach((artist, idx) => {
      const y = startY + idx * (cardH + cardSpacing);
      this.renderArtistCard(width / 2, y + cardH / 2, cardW, cardH, artist, selectedId, state.money, dealDraft.extraFee, dealDraft.artistCutDelta);
    });

    // PAGINATION
        // pagY is already computed above
    
    const pagFs = RS.tinyFs(width);
    const prevBtn = this.add.text(width / 2 - 70, pagY, '◄ НАЗАД', {
      fontFamily: 'Arial', fontSize: `${pagFs}px`, color: this.page > 0 ? '#b8c8ff' : '#3a4a7a', fontStyle: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: this.page > 0 });
    
    this.add.text(width / 2, pagY, `${this.page + 1} / ${pageCount}`, {
      fontFamily: 'Arial', fontSize: `${pagFs}px`, color: '#6b7a9e'
    }).setOrigin(0.5);

    const nextBtn = this.add.text(width / 2 + 70, pagY, 'ВПЕРЕД ►', {
      fontFamily: 'Arial', fontSize: `${pagFs}px`, color: this.page < pageCount - 1 ? '#b8c8ff' : '#3a4a7a', fontStyle: 'bold'
    }).setOrigin(0.5).setInteractive({ useHandCursor: this.page < pageCount - 1 });

    if (this.page > 0) prevBtn.on('pointerdown', () => { this.page--; this.render(); });
    if (this.page < pageCount - 1) nextBtn.on('pointerdown', () => { this.page++; this.render(); });

    // MODIFIERS (Compact block below cards)
    // optionsY is already computed above
    const optFs = RS.tinyFs(width);
    if (isMobile) {
      // Vertical compact list on mobile
      FEAT_DEAL_OPTIONS.forEach((option, index) => {
        const checked = this.dealChecks[option.id];
        const optW = Math.min(width - 20, 340);
        const x = width / 2;
        const oy = optBlockTop + Math.round(optRowH / 2) + index * (optRowH + optGap);
        
        const box = this.add.rectangle(x, oy, optW, optRowH, checked ? 0x1f3460 : 0x101423)
          .setStrokeStyle(1, checked ? 0x4f6bd4 : 0x2a3556)
          .setInteractive({ useHandCursor: true });
          
        const optLabel = this.add.text(x, oy, `${option.title} (+$${option.fee}, -${option.artistCutDelta}%)`, {
          fontFamily: 'Arial', fontSize: `${optFs}px`, 
          color: checked ? '#ffffff' : '#6b7a9e',
          fontStyle: checked ? 'bold' : 'normal'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        optLabel.on('pointerdown', () => { this.dealChecks[option.id] = !this.dealChecks[option.id]; this.render(); });
        box.on('pointerdown', () => { this.dealChecks[option.id] = !this.dealChecks[option.id]; this.render(); });
      });
    } else {
      FEAT_DEAL_OPTIONS.forEach((option, index) => {
        const checked = this.dealChecks[option.id];
        const optW = 200;
        const x = (width / 2) - 210 + index * 210;
        
        const box = this.add.rectangle(x, optionsY, optW - 10, 32, checked ? 0x1f3460 : 0x101423)
          .setStrokeStyle(1, checked ? 0x4f6bd4 : 0x2a3556)
          .setInteractive({ useHandCursor: true });
          
        const optLabel = this.add.text(x, optionsY, `${option.title} (+$${option.fee}, -${option.artistCutDelta}% доля)`, {
          fontFamily: 'Arial', fontSize: `${optFs}px`, 
          color: checked ? '#ffffff' : '#6b7a9e',
          fontStyle: checked ? 'bold' : 'normal'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        optLabel.on('pointerdown', () => { this.dealChecks[option.id] = !this.dealChecks[option.id]; this.render(); });
        box.on('pointerdown', () => { this.dealChecks[option.id] = !this.dealChecks[option.id]; this.render(); });
      });
    }

    // BOTTOM SUMMARY BAR
    // bottomY is already computed above
    this.add.rectangle(width / 2, bottomY, width, bottomH, 0x0a0e17, 0.95)
      .setStrokeStyle(1, 0x1f2740)
      .setDepth(10);

    // Summary Text
    const summaryText = selected
      ? (isMobile
          ? `${this.getCollabLabel(selected)} • $${(selected.fee + dealDraft.extraFee).toLocaleString()}`
          : `ВЫБРАН: ${this.getCollabLabel(selected)} • ИТОГО: $${(selected.fee + dealDraft.extraFee).toLocaleString()}`)
      : (isMobile ? 'НЕ ВЫБРАН (СОЛО)' : 'ФИТ НЕ ВЫБРАН (СОЛО-ТРЕК)');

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

    const sumFs = RS.captionFs(width);
    const sumSmFs = RS.tinyFs(width);
    const sumBtnFs = RS.tinyFs(width);
    if (isMobile) {
      // Mobile: stacked compact layout
      this.add.text(width / 2, bottomY - 14, summaryText, {
        fontFamily: 'Arial', fontSize: `${sumFs}px`,
        color: selected ? '#4ade80' : '#d0d4f0', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(11);

      const splitText = selected
        ? `Синергия ${selectedSynergy}% • ${selectedPlayerShare}%/${selectedArtistCut}%`
        : '100% роялти';
      this.add.text(width / 2, bottomY + 2, splitText, {
        fontFamily: 'Arial', fontSize: `${sumSmFs}px`, color: '#8fb8ff',
      }).setOrigin(0.5).setDepth(11);

      const cancelBtn = this.add.text(width / 2 - Math.round(width * 0.2), bottomY + 22, 'СБРОС', {
        fontFamily: 'Arial', fontSize: `${sumBtnFs}px`, color: '#ff9cb4',
        backgroundColor: '#2a141b', padding: { x: 10, y: 6 }, fontStyle: 'bold'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(11);

      cancelBtn.on('pointerdown', () => {
        gsm.clearSelectedFeat();
        this.dealChecks = { rush: false, exclusiveVerse: false, socialPush: false };
        this.render();
      });

      const confirmBtn = this.add.text(width / 2 + Math.round(width * 0.2), bottomY + 22, 'ОК', {
        fontFamily: 'Arial', fontSize: `${sumBtnFs}px`, color: '#ffffff',
        backgroundColor: '#3d5af1', padding: { x: 18, y: 6 }, fontStyle: 'bold'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(11);

      confirmBtn.on('pointerdown', () => this.closeAndReturn());
    } else {
      this.add.text(RS.contentX(width), bottomY - 11, summaryText, {
        fontFamily: 'Arial', fontSize: `${sumFs}px`,
        color: selected ? '#4ade80' : '#d0d4f0', fontStyle: 'bold',
        wordWrap: { width: Math.round(width * 0.5) },
        maxLines: 1,
      }).setOrigin(0, 0.5).setDepth(11);

      const splitText = selected
        ? `Синергия ${selectedSynergy}% • Твоя доля ${selectedPlayerShare}% / Доля фита ${selectedArtistCut}%`
        : 'Соло: 100% роялти остаётся тебе';
      this.add.text(RS.contentX(width), bottomY + 11, splitText, {
        fontFamily: 'Arial', fontSize: `${sumSmFs}px`, color: '#8fb8ff',
      }).setOrigin(0, 0.5).setDepth(11);

      // Back / Solo / Confirm buttons
      const cancelBtn = this.add.text(width * 0.62, bottomY, 'СБРОС (СОЛО)', {
        fontFamily: 'Arial', fontSize: `${sumBtnFs}px`, color: '#ff9cb4',
        backgroundColor: '#2a141b', padding: { x: 16, y: 10 }, fontStyle: 'bold'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(11);

      cancelBtn.on('pointerdown', () => {
        gsm.clearSelectedFeat();
        this.dealChecks = { rush: false, exclusiveVerse: false, socialPush: false };
        this.render();
      });

      const confirmBtn = this.add.text(width * 0.80, bottomY, I18n.t('ПОДТВЕРДИТЬ'), {
        fontFamily: 'Arial', fontSize: `${sumBtnFs}px`, color: '#ffffff',
        backgroundColor: '#3d5af1', padding: { x: 24, y: 10 }, fontStyle: 'bold'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(11);

      confirmBtn.on('pointerdown', () => this.closeAndReturn());
    }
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
    const isMobile = w < 600;
    const cFs = RS.captionFs(w);
    const tFs = RS.tinyFs(w);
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
    const nameFontSize = isMobile ? Math.max(12, Math.round(w * 0.036)) : 18;
    this.add.text(x - w / 2 + 22, y - (isMobile ? 12 : 14), collabName.toUpperCase(), {
      fontFamily: 'Trebuchet MS', fontSize: `${nameFontSize}px`, color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0, 0.5);

    this.add.text(x - w / 2 + 22, y + (isMobile ? 4 : 8), `${tier.rarity} • ${styleName}`, {
      fontFamily: 'Arial', fontSize: `${tFs}px`, color: tier.color, fontStyle: 'bold'
    }).setOrigin(0, 0.5);

    if (!isMobile) {
      this.add.text(x - w / 2 + 22, y + 24, `Сила: +${artist.qualityBonus + artist.promoBonus + Math.round(artist.fanBoost/10)} • Доля тебе ${playerShare}%`, {
        fontFamily: 'Arial', fontSize: `${tFs}px`, color: '#6b7a9e'
      }).setOrigin(0, 0.5);
    } else {
      this.add.text(x - w / 2 + 22, y + 18, `Доля ${playerShare}%`, {
        fontFamily: 'Arial', fontSize: `${tFs}px`, color: '#6b7a9e'
      }).setOrigin(0, 0.5);
    }

    // Synergy — centered only on wide cards
    const synergyX = isMobile ? x - w / 2 + Math.round(w * 0.5) : x;
    const synColor = synergy >= 70 ? '#4ade80' : synergy >= 40 ? '#fcd34d' : '#f87171';
    this.add.text(synergyX, y - 8, isMobile ? `${synergy}%` : `СИНЕРГИЯ\n${synergy}%`, {
      fontFamily: 'Arial', fontSize: `${cFs}px`, color: synColor, fontStyle: 'bold', align: 'center'
    }).setOrigin(0.5);

    // Action Right Zone
    const priceText = status.priceText;
    const btnBgColor = isSelected ? '#4ade80' : status.canPick ? '#3d5af1' : '#2a2d44';
    const btnTextColor = isSelected ? '#000000' : status.canPick ? '#ffffff' : '#6b7a9e';
    const btnText = isSelected ? 'ВЫБРАНО' : status.canPick ? I18n.t('ВЫБРАТЬ') : 'НЕТ $';

    const priceFs = cFs;
    this.add.text(x + w / 2 - 20, y - 10, priceText, {
      fontFamily: 'Arial', fontSize: `${priceFs}px`, color: status.canPick || isSelected ? '#ffffff' : '#ff9cb4', fontStyle: 'bold'
    }).setOrigin(1, 0.5);

    const btnFs = tFs;
    const btnPad = isMobile ? { x: 8, y: 5 } : { x: 14, y: 6 };
    const pickBtn = this.add.text(x + w / 2 - 20, y + 15, btnText, {
      fontFamily: 'Arial', fontSize: `${btnFs}px`, color: btnTextColor,
      backgroundColor: btnBgColor, padding: btnPad, fontStyle: 'bold'
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: status.canPick || isSelected });

    bgRender.setInteractive({ useHandCursor: status.canPick || isSelected });

    const pickArtist = () => {
      if (!status.canPick && !isSelected) {
        UIFactory.createFeedbackToast(
          this, this.cameras.main.width / 2, 100,
          I18n.t('НЕТ ДЕНЕГ'), I18n.t(`Не хватает $${Math.max(0, artist.fee + extraFee - money).toLocaleString()}`), true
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
