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
  { id: 'rush', title: 'Срочный дедлайн', fee: 20, qualityBonus: 1, promoBonus: 0, fanBoost: 0, artistCutDelta: 2 },
  { id: 'exclusiveVerse', title: 'Эксклюзивный куплет', fee: 35, qualityBonus: 2, promoBonus: 0, fanBoost: 4, artistCutDelta: 5 },
  { id: 'socialPush', title: 'Совместный прогрев', fee: 25, qualityBonus: 0, promoBonus: 2, fanBoost: 8, artistCutDelta: 3 },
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
