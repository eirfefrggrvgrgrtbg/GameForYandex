import Phaser from 'phaser';
import BasePanel from './BasePanel';
import { CareerManager } from '../logic/CareerManager';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { RS } from '../ui/ResponsiveScale';
import type { ConcertModeConfig } from '../logic/CareerManager';
import type { ConcertTier } from '../data/ConcertScenarios';
import { I18n } from '../i18n/I18n';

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
    title: I18n.t(I18n.t('Дешевый')),
    subtitle: I18n.t(I18n.t('Низкий риск')),
    accent: 0x51f2b5,
  },
  {
    tier: 'medium',
    imageKey: 'concert_bg_2',
    shortLabel: 'CONCERT2',
    title: I18n.t(I18n.t('Средний')),
    subtitle: I18n.t(I18n.t('Сбалансированный')),
    accent: 0x70b8ff,
  },
  {
    tier: 'high',
    imageKey: 'concert_bg_3',
    shortLabel: 'CONCERT3',
    title: I18n.t(I18n.t('Дорогой')),
    subtitle: I18n.t(I18n.t('Большая сцена')),
    accent: 0xff8f66,
  },
];

export default class ConcertPanel extends BasePanel {
  constructor() {
    super('ConcertPanel', I18n.t(I18n.t('КОНЦЕРТЫ')));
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
    const isMobile = RS.isMobile(width);

    this.createAmbientLights(width, height);

    const headerFs = Phaser.Math.Clamp(Math.round(width * 0.035), 12, 18);
    const infoY = RS.panelHeaderY(height) + (isMobile ? 36 : 42); // Отступ от заголовка КОНЦЕРТЫ
    const infoText = isMobile 
      ? I18n.t(I18n.t('Выбери площадку\n(Дешёвая / Средняя / Дорогая)')) 
      : 'Выбери площадку: левая дешёвая, центр средняя, правая дорогая';
      
    this.add.text(width / 2, infoY, infoText, {
      fontFamily: 'Arial',
      fontSize: `${headerFs}px`,
      color: '#f9a7cc',
      fontStyle: 'italic',
      align: 'center',
      wordWrap: { width: Math.min(760, width - 24) },
      lineSpacing: 4,
    }).setOrigin(0.5);

    // Центрируем контент
    const maxWidth = 900; 
    const totalW = Math.min(maxWidth, width - (isMobile ? 20 : 40));
    const sidePad = (width - totalW) / 2;
    
    // Рассчитываем вертикальные лимиты (учитывая кнопку I18n.t(I18n.t('НАЗАД')))
    const topSafe = infoY + (isMobile ? 35 : 45);
    const bottomSafe = Math.max(70, height * 0.12);
    const maxAreaH = Math.max(200, height - topSafe - bottomSafe);

      const scrollCont = this.add.container(0, 0);
      let contentTotalHeight = 0;

      CONCERT_CARD_DEFS.forEach((def, index) => {
        const cfg = CareerManager.getConcertModeConfig(def.tier, state.stage, state.fans);
        const blocker = this.getConcertBlocker(cfg);

        let x, y, colWidth, cardHeight;

        if (isMobile) {
          // Мобильная версия: вертикальный стек друг под другом. 
          // Разрешаем карточкам выходить за пределы экрана для прокрутки!
          const gap = Math.max(8, Math.round(height * 0.02));
          colWidth = totalW;
          cardHeight = Math.max(160, Math.floor((height - topSafe - bottomSafe - gap * 2) / 3));
          x = sidePad;
          y = topSafe + index * (cardHeight + gap);
          contentTotalHeight = (cardHeight + gap) * 3;
        } else {
          // ПК версия: три колонки в ряд
          const colGap = Phaser.Math.Clamp(Math.round(totalW * 0.03), 8, 24);
          colWidth = (totalW - colGap * 2) / 3;
          const idealCardH = colWidth * 1.9;
          cardHeight = Math.min(idealCardH, maxAreaH);
          const top = topSafe + Math.max(0, (maxAreaH - cardHeight) / 2);
          x = sidePad + index * (colWidth + colGap);
          y = top;
          contentTotalHeight = cardHeight;
        }

        this.createTierColumn({
          x,
          y,
          width: colWidth,
          height: cardHeight,
          def,
          cfg,
          blocker,
          index,
          parent: scrollCont,
        });
      });

      if (isMobile && contentTotalHeight > maxAreaH) {
        // Добавляем скролл (маску)
        const maskG = this.make.graphics();
        maskG.setVisible(false);
        maskG.fillStyle(0xffffff);
        maskG.fillRect(0, topSafe, width, maxAreaH);
        scrollCont.setMask(maskG.createGeometryMask());

        let scrollY = 0;
        const maxScroll = contentTotalHeight - maxAreaH;

        const setScroll = (val: number) => {
          scrollY = Phaser.Math.Clamp(val, 0, maxScroll);
          scrollCont.y = -scrollY;
        };

        const listZone = this.add.zone(width / 2, topSafe + maxAreaH / 2, width, maxAreaH)
          .setRectangleDropZone(width, maxAreaH)
          .setInteractive({ useHandCursor: true, draggable: true });

        let dragStartY = 0;
        let dragStartScroll = 0;

        listZone.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
          dragStartY = ptr.y;
          dragStartScroll = scrollY;
        });

        listZone.on('pointermove', (ptr: Phaser.Input.Pointer) => {
          if (!ptr.isDown) return;
          const dy = ptr.y - dragStartY;
          setScroll(dragStartScroll - dy);
        });

        this.input.on('wheel', (_p: unknown, _g: unknown, _dx: number, dy: number) => {
          setScroll(scrollY + dy * 0.5);
        });
      }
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
      parent?: Phaser.GameObjects.Container;
    }) {
      const { x, y, width, height, def, cfg, blocker, index, parent } = params;
      const isLocked = !!blocker;
      const isMobile = RS.isMobile(this.cameras.main.width);

      const uiScale = isMobile
        ? Phaser.Math.Clamp(height / 140, 0.9, 1.3)
        : Phaser.Math.Clamp(Math.min(width / 132, height / 280), 0.74, 1.08);

      const rowGap = Math.max(11, Math.round(16 * uiScale));
      const gsmState = GameStateManager.getInstance().getState();

      const container = this.add.container(x, y);
      if (parent) {
        parent.add(container);
      }
      container.setAlpha(0);
    container.y += 28;

    const image = this.createCoverImage(def.imageKey, width / 2, height / 2, width, height)
      .setAlpha(isLocked ? 0.2 : 0.45);
    if (isLocked) {
      image.setTint(0x5a5a5a);
    }

    const darkOverlay = this.add.graphics();
    darkOverlay.fillStyle(0x05060d, isLocked ? 0.9 : 0.8);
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

    const topTagY = Math.round(14 * uiScale);
    const topTag = this.add.text(width / 2, topTagY, `${def.shortLabel} • ${def.title}`, {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(11 * uiScale), 10, 14)}px`,
      color: '#ffffff',
      fontStyle: 'bold',
      align: 'center',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    const venueY = topTagY + Math.max(15, Math.round(18 * uiScale));
    const venueText = this.add.text(width / 2, venueY, cfg.venue, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(11 * uiScale), 11, 14)}px`,
      color: '#f0d8ff',
      align: 'center',
      wordWrap: { width: width - 14 },
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    const subtitleY = venueY + Math.max(14, Math.round(16 * uiScale));
    const subtitle = this.add.text(width / 2, subtitleY, `${def.subtitle} • ${cfg.riskLabel}`, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(10 * uiScale), 10, 13)}px`,
      color: '#d3c7ea',
      align: 'center',
      wordWrap: { width: width - 16 },
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    const statLines = [
      `❓ ${cfg.questionCount}  ⚡ ${cfg.energyCost}`,
      `💰 ${cfg.entryCost > 0 ? `$${cfg.entryCost}` : I18n.t(I18n.t('бесплатно'))}`,
      `Доход ${cfg.potential.money.min}..${cfg.potential.money.max}`,
      `Фаны ${cfg.potential.fans.min}..${cfg.potential.fans.max}`,
      `Листены ${cfg.potential.listens.min}..${cfg.potential.listens.max}`,
    ];

    const ctaH = Phaser.Math.Clamp(Math.round(34 * uiScale), 28, 44);
    const ctaY = height - ctaH - Math.max(8, Math.round(10 * uiScale));
    const statsTop = subtitleY + Math.max(10, Math.round(12 * uiScale));
    const statsAreaH = Math.max(48, ctaY - statsTop - Math.max(8, Math.round(8 * uiScale)));
    const statStep = Math.max(11, Math.floor(statsAreaH / statLines.length));
    let statY = statsTop;
    statLines.forEach((line, lineIdx) => {
      const stat = this.add.text(width / 2, statY, line, {
        fontFamily: lineIdx < 2 ? 'monospace' : 'Arial',
        fontSize: `${lineIdx < 2
          ? Phaser.Math.Clamp(Math.round(11 * uiScale), 10, 13)
          : Phaser.Math.Clamp(Math.round(10 * uiScale), 9, 12)}px`,
        color: lineIdx < 2 ? '#9bf9c5' : '#ffffff',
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

    const ctaText = this.add.text(width / 2, ctaY + ctaH / 2, isLocked ? I18n.t(I18n.t('ЗАБЛОКИРОВАНО')) : I18n.t(I18n.t('ВЫБРАТЬ')), {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(12 * uiScale), 11, 15)}px`,
      color: isLocked ? '#e0d4ea' : '#ffffff',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    let blockerText: Phaser.GameObjects.Text | undefined;
    if (blocker) {
      blockerText = this.add.text(width / 2, ctaY - 10, blocker, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(10 * uiScale), 9, 12)}px`,
        color: '#ff8484',
        align: 'center',
        fontStyle: 'bold',
        wordWrap: { width: width - 12 },
        stroke: '#000000',
        strokeThickness: 2,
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
          I18n.t(I18n.t('КОНЦЕРТ ЗАКРЫТ')),
          blocker || I18n.t(I18n.t('Условия не выполнены.')),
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
