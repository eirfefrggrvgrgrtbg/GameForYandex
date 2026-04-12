import Phaser from 'phaser';
import BasePanel from './BasePanel';
import { CareerManager } from '../logic/CareerManager';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { RS } from '../ui/ResponsiveScale';
import type { ConcertModeConfig } from '../logic/CareerManager';
import type { ConcertTier } from '../data/ConcertScenarios';

type ConcertCardDef = {
  tier: ConcertTier;
  imageKey: 'concert_bg_1' | 'concert_bg_2' | 'concert_bg_3';
  shortLabel: string;
  title: string;
  subtitle: string;
  accent: number;
};

const CONCERT_CARD_DEFS: ConcertCardDef[] = [
  {
    tier: 'niche',
    imageKey: 'concert_bg_1',
    shortLabel: 'CONCERT1',
    title: 'Дешевый',
    subtitle: 'Низкий риск',
    accent: 0x51f2b5,
  },
  {
    tier: 'medium',
    imageKey: 'concert_bg_2',
    shortLabel: 'CONCERT2',
    title: 'Средний',
    subtitle: 'Сбалансированный',
    accent: 0x70b8ff,
  },
  {
    tier: 'high',
    imageKey: 'concert_bg_3',
    shortLabel: 'CONCERT3',
    title: 'Дорогой',
    subtitle: 'Высокие ставки',
    accent: 0xff8f66,
  },
];

export default class ConcertPanel extends BasePanel {
  constructor() {
    super('ConcertPanel', 'КОНЦЕРТЫ');
    this.isActionsAutoRendered = false;
  }

  create() {
    super.create();

    this.buildUI();
  }

  private buildUI() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const state = GameStateManager.getInstance().getState();

    this.createAmbientLights(width, height);

    const infoY = Math.max(78, Math.round(height * 0.102));
    this.add.text(width / 2, infoY, 'Выбери площадку: левая дешёвая, центр средняя, правая дорогая', {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#f9a7cc',
      fontStyle: 'italic',
      align: 'center',
      wordWrap: { width: Math.min(760, width - 24) },
    }).setOrigin(0.5);

    const sidePad = Phaser.Math.Clamp(Math.round(width * 0.03), 10, 18);
    const colGap = Phaser.Math.Clamp(Math.round(width * 0.02), 8, 14);
    const colWidth = Math.max(106, (width - sidePad * 2 - colGap * 2) / 3);
    const minCardH = Math.max(210, Math.round(colWidth * 1.62));
    const maxCardH = Math.max(minCardH + 24, Math.round(height * 0.72));
    const idealCardH = Math.round(colWidth * 2.03);
    const bottomInset = Math.max(88, Math.round(height * 0.12));
    const maxAreaH = Math.max(minCardH, height - (infoY + 26) - bottomInset);
    const cardHeight = Phaser.Math.Clamp(Math.min(maxAreaH, idealCardH), minCardH, maxCardH);
    const top = Math.max(infoY + 24, Math.round((height - bottomInset - cardHeight) / 2));

    CONCERT_CARD_DEFS.forEach((def, index) => {
      const cfg = CareerManager.getConcertModeConfig(def.tier, state.stage, state.fans);
      const blocker = this.getConcertBlocker(cfg);
      const x = sidePad + index * (colWidth + colGap);
      this.createTierColumn({
        x,
        y: top,
        width: colWidth,
        height: cardHeight,
        def,
        cfg,
        blocker,
        index,
      });
    });
  }

  private createTierColumn(params: {
    x: number;
    y: number;
    width: number;
    height: number;
    def: ConcertCardDef;
    cfg: ConcertModeConfig;
    blocker?: string;
    index: number;
  }) {
    const { x, y, width, height, def, cfg, blocker, index } = params;
    const isLocked = !!blocker;
    const uiScale = Phaser.Math.Clamp(Math.min(width / 132, height / 280), 0.74, 1.08);
    const rowGap = Math.max(11, Math.round(16 * uiScale));
    const gsmState = GameStateManager.getInstance().getState();

    const container = this.add.container(x, y);
    container.setAlpha(0);
    container.y += 28;

    const image = this.createCoverImage(def.imageKey, width / 2, height / 2, width, height)
      .setAlpha(isLocked ? 0.3 : 0.58);
    if (isLocked) {
      image.setTint(0x9a9a9a);
    }

    const darkOverlay = this.add.graphics();
    darkOverlay.fillStyle(0x05060d, isLocked ? 0.85 : 0.68);
    const rad = Math.max(12, Math.round(16 * uiScale));
    darkOverlay.fillRoundedRect(0, 0, width, height, rad);

    const frame = this.add.graphics();
    const drawFrame = (glow: boolean) => {
      frame.clear();
      frame.lineStyle(glow ? 2.5 : 1.5, glow ? def.accent : 0x6d4ea1, glow ? 0.95 : 0.72);
      frame.strokeRoundedRect(0, 0, width, height, rad);
      if (glow && !isLocked) {
        frame.fillStyle(def.accent, 0.1);
        frame.fillRoundedRect(0, 0, width, height, rad);
      }
    };
    drawFrame(false);

    const topTagY = Math.round(16 * uiScale);
    const topTag = this.add.text(width / 2, topTagY, `${def.shortLabel} • ${def.title}`, {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(11 * uiScale), 9, 12)}px`,
      color: '#f8f4ff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    const venueY = topTagY + Math.max(17, Math.round(20 * uiScale));
    const venueText = this.add.text(width / 2, venueY, cfg.venue, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(10 * uiScale), 8, 11)}px`,
      color: '#f0d8ff',
      align: 'center',
      wordWrap: { width: width - 14 },
    }).setOrigin(0.5);

    const subtitleY = venueY + Math.max(16, Math.round(18 * uiScale));
    const subtitle = this.add.text(width / 2, subtitleY, `${def.subtitle} • ${cfg.riskLabel}`, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(10 * uiScale), 8, 11)}px`,
      color: '#d3c7ea',
      align: 'center',
      wordWrap: { width: width - 16 },
    }).setOrigin(0.5);

    const statLines = [
      `❓ ${cfg.questionCount}  ⚡ ${cfg.energyCost}`,
      `💰 ${cfg.entryCost > 0 ? `$${cfg.entryCost}` : 'бесплатно'}`,
      `Доход ${cfg.potential.money.min}..${cfg.potential.money.max}`,
      `Фаны ${cfg.potential.fans.min}..${cfg.potential.fans.max}`,
      `Листены ${cfg.potential.listens.min}..${cfg.potential.listens.max}`,
    ];

    const ctaH = Phaser.Math.Clamp(Math.round(36 * uiScale), 30, 42);
    const ctaY = height - ctaH - Math.max(8, Math.round(10 * uiScale));
    const statsTop = subtitleY + Math.max(12, Math.round(14 * uiScale));
    const statsAreaH = Math.max(48, ctaY - statsTop - 10);
    const statStep = Math.max(11, Math.floor(statsAreaH / statLines.length));
    let statY = statsTop;
    statLines.forEach((line, lineIdx) => {
      const stat = this.add.text(width / 2, statY, line, {
        fontFamily: lineIdx < 2 ? 'monospace' : 'Arial',
        fontSize: `${lineIdx < 2
          ? Phaser.Math.Clamp(Math.round(11 * uiScale), 9, 12)
          : Phaser.Math.Clamp(Math.round(10 * uiScale), 8, 11)}px`,
        color: lineIdx < 2 ? '#9bf9c5' : '#f1ecff',
        align: 'center',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5);
      container.add(stat);
      statY += Math.min(rowGap, statStep);
    });

    const ctaBg = this.add.graphics();
    ctaBg.fillStyle(isLocked ? 0x3a334d : 0x24153f, 0.94);
    ctaBg.fillRoundedRect(10, ctaY, width - 20, ctaH, 12);
    ctaBg.lineStyle(1.3, isLocked ? 0x8a7aa8 : def.accent, 0.9);
    ctaBg.strokeRoundedRect(10, ctaY, width - 20, ctaH, 12);

    const ctaText = this.add.text(width / 2, ctaY + ctaH / 2, isLocked ? 'ЗАБЛОКИРОВАНО' : 'ВЫБРАТЬ', {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(11 * uiScale), 9, 12)}px`,
      color: isLocked ? '#c6b6da' : '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    let blockerText: Phaser.GameObjects.Text | undefined;
    if (blocker) {
      blockerText = this.add.text(width / 2, ctaY - 10, blocker, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(9 * uiScale), 8, 10)}px`,
        color: '#ff8484',
        align: 'center',
        wordWrap: { width: width - 12 },
        maxLines: 2,
      }).setOrigin(0.5, 1);
    }

    container.add([image, darkOverlay, frame, topTag, venueText, subtitle, ctaBg, ctaText]);
    if (blockerText) {
      container.add(blockerText);
    }

    const needRealisticLock = def.tier === 'high' && gsmState.stage <= 3;
    if (needRealisticLock) {
      const lock = this.createRealisticLock(width / 2, height * 0.53);
      container.add(lock);
      this.tweens.add({
        targets: lock,
        angle: { from: -4, to: 4 },
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    const zone = this.add.zone(width / 2, height / 2, width, height)
      .setRectangleDropZone(width, height)
      .setInteractive({ useHandCursor: true });
    container.add(zone);

    if (isLocked) {
      zone.on('pointerdown', () => {
        UIFactory.createFeedbackToast(
          this,
          this.cameras.main.width / 2,
          Math.min(RS.closeBtnY(this.cameras.main.height) - 36, this.cameras.main.height - 70),
          'КОНЦЕРТ ЗАКРЫТ',
          blocker || 'Условия не выполнены.',
          true,
        );
        this.tweens.add({
          targets: container,
          x: { from: x - 3, to: x + 3 },
          duration: 55,
          yoyo: true,
          repeat: 2,
          ease: 'Sine.easeInOut',
        });
      });
    } else {
      zone.on('pointerover', () => {
        drawFrame(true);
        this.tweens.add({
          targets: image,
          alpha: 0.7,
          duration: 160,
          ease: 'Quad.easeOut',
        });
      });

      zone.on('pointerout', () => {
        drawFrame(false);
        this.tweens.add({
          targets: image,
          alpha: 0.58,
          duration: 160,
          ease: 'Quad.easeOut',
        });
      });

      zone.on('pointerdown', () => {
        this.tweens.add({
          targets: ctaBg,
          alpha: { from: 0.8, to: 1 },
          yoyo: true,
          duration: 110,
          onComplete: () => this.launchConcertMode(def.tier),
        });
      });
    }

    this.tweens.add({
      targets: container,
      alpha: 1,
      y: y,
      duration: 420,
      delay: 80 + index * 110,
      ease: 'Back.easeOut',
    });
  }

  private createCoverImage(key: string, x: number, y: number, w: number, h: number): Phaser.GameObjects.Image {
    const img = this.add.image(x, y, key);
    const frame = this.textures.getFrame(key);

    if (!frame) {
      return img.setDisplaySize(w, h);
    }

    const srcW = frame.cutWidth;
    const srcH = frame.cutHeight;
    const targetRatio = w / h;
    const srcRatio = srcW / srcH;

    if (srcRatio > targetRatio) {
      const cropW = Math.round(srcH * targetRatio);
      const cropX = Math.round((srcW - cropW) / 2);
      img.setCrop(cropX, 0, cropW, srcH);
    } else if (srcRatio < targetRatio) {
      const cropH = Math.round(srcW / targetRatio);
      const cropY = Math.round((srcH - cropH) / 2);
      img.setCrop(0, cropY, srcW, cropH);
    }

    return img.setDisplaySize(w, h);
  }

  private createAmbientLights(width: number, height: number) {
    const lightA = this.add.circle(width * 0.17, height * 0.47, Math.min(width, height) * 0.18, 0x63b4ff, 0.07);
    const lightB = this.add.circle(width * 0.84, height * 0.56, Math.min(width, height) * 0.17, 0xff7fb3, 0.07);

    this.tweens.add({
      targets: lightA,
      x: width * 0.26,
      y: height * 0.4,
      alpha: 0.12,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: lightB,
      x: width * 0.74,
      y: height * 0.66,
      alpha: 0.12,
      duration: 3000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createRealisticLock(x: number, y: number): Phaser.GameObjects.Container {
    const lockContainer = this.add.container(x, y);

    const shackle = this.add.graphics();
    shackle.lineStyle(5, 0xd6d7e0, 0.95);
    shackle.beginPath();
    shackle.arc(0, -16, 17, Phaser.Math.DegToRad(200), Phaser.Math.DegToRad(-20), false);
    shackle.strokePath();

    const body = this.add.graphics();
    body.fillStyle(0x888e9f, 0.95);
    body.fillRoundedRect(-20, -12, 40, 34, 8);
    body.fillStyle(0xa7adbf, 0.65);
    body.fillRoundedRect(-17, -9, 34, 10, 5);
    body.lineStyle(1.2, 0xe8ecf8, 0.85);
    body.strokeRoundedRect(-20, -12, 40, 34, 8);

    const keyhole = this.add.graphics();
    keyhole.fillStyle(0x1f2233, 0.95);
    keyhole.fillCircle(0, 0, 4.2);
    keyhole.fillRoundedRect(-1.4, 1, 2.8, 8, 1.2);

    lockContainer.add([shackle, body, keyhole]);
    return lockContainer;
  }

  private getConcertBlocker(cfg: ConcertModeConfig): string | undefined {
    const state = GameStateManager.getInstance().getState();
    if (state.stage < cfg.minStage) {
      return `Нужен этап ${cfg.minStage}.`;
    }
    if (state.fans < cfg.minFans) {
      return `Нужно минимум ${cfg.minFans} фанатов.`;
    }
    if (state.energy < cfg.energyCost) {
      return `Нужно энергии: ${cfg.energyCost}.`;
    }
    if (state.money < cfg.entryCost) {
      return `Нужно денег: $${cfg.entryCost}.`;
    }
    return undefined;
  }

  private launchConcertMode(tier: ConcertTier) {
    this.scene.pause();
    this.scene.launch('ConcertRunPanel', { tier });
  }
}
