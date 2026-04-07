import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import type { PlayerState } from '../core/PlayerState';
import { UIFactory } from '../ui/UIFactory';

type SkillMeta = {
  title: string;
  actionLabel: string;
  tip: string;
  color: number;
  minigame?: string;
  fallbackIcon: string;
};

const SKILL_INFO: Record<keyof PlayerState['skills'], SkillMeta> = {
  text: {
    title: 'Текст',
    actionLabel: 'Развивать Текст',
    tip: 'Даёт: сильнее лирика и панчи, выше итоговое качество релиза.',
    color: 0xff5c8a,
    minigame: 'TapGame',
    fallbackIcon: '🎤',
  },
  beatmaking: {
    title: 'Биты',
    actionLabel: 'Развивать Биты',
    tip: 'Даёт: более мощный инструментал, стабильный рост качества треков.',
    color: 0xffc857,
    minigame: 'SequenceGame',
    fallbackIcon: '🎹',
  },
  flow: {
    title: 'Флоу',
    actionLabel: 'Развивать Флоу',
    tip: 'Даёт: лучше подача и ритм, чище запись вокала в студии.',
    color: 0x50e3c2,
    minigame: 'TimingGame',
    fallbackIcon: '🎙️',
  },
  mixing: {
    title: 'Mix',
    actionLabel: 'Развивать Mix',
    tip: 'Даёт: чище финальный звук и баланс, меньше шансов на «сырой» релиз.',
    color: 0x64b5ff,
    minigame: 'TimingGame',
    fallbackIcon: '🎚️',
  },
  visual: {
    title: 'Визуал',
    actionLabel: 'Развивать Визуал',
    tip: 'Даёт: клипы и визуальная подача становятся эффективнее, больше охвата.',
    color: 0xc18cff,
    minigame: 'SequenceGame',
    fallbackIcon: '📸',
  },
  performance: {
    title: 'Лайв',
    actionLabel: 'Развивать Лайв',
    tip: 'Даёт: успешнее концерты и туры, выше прибыль и прирост фанатов.',
    color: 0x59f0d5,
    minigame: 'HoldZoneGame',
    fallbackIcon: '🎭',
  },
  promotion: {
    title: 'Промо',
    actionLabel: 'Развивать Промо',
    tip: 'Даёт: выше охват релизов, больше просмотров и монетизации.',
    color: 0xff9b54,
    minigame: 'TapGame',
    fallbackIcon: '📣',
  },
  schoolStudy: {
    title: 'Учёба',
    actionLabel: 'Учёба на Home',
    tip: 'Даёт: рост готовности к экзаменам; прокачивается на вкладке Дом.',
    color: 0x7ab8ff,
    fallbackIcon: '📚',
  },
};

const SKILL_ORDER: (keyof PlayerState['skills'])[] = [
  'text',
  'beatmaking',
  'flow',
  'mixing',
  'visual',
  'performance',
  'promotion',
  'schoolStudy',
];

export default class SkillsPanel extends Phaser.Scene {
  private tooltip?: Phaser.GameObjects.Container;
  private cardsContainer?: Phaser.GameObjects.Container;
  private adPopup?: Phaser.GameObjects.Container;

  constructor() {
    super('SkillsPanel');
  }

  create() {
    const { width, height } = this.cameras.main;
    const state = GameStateManager.getInstance().getState();
    this.renderBackground(width, height);

    this.add.text(width / 2, 28, '🏆 НАВЫКИ', {
      font: 'bold 22px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, 56, width - 20, 2, 0x2f2b47, 0.9).setOrigin(0.5);

    const close = this.add.text(width - 20, 20, '✕', {
      font: 'bold 22px Arial', color: '#888'
    }).setOrigin(1, 0).setInteractive();
    close.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });

    const visibleSkills = SKILL_ORDER.filter((skillKey) => skillKey !== 'schoolStudy' || state.stage === 1);
    this.cardsContainer = this.add.container(0, 70);

    const cols = width < 640 ? 1 : 2;
    const gap = 12;
    const cardW = Math.floor((width - gap * (cols + 1)) / cols);
    const cardH = 128;

    visibleSkills.forEach((skillKey, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = gap + col * (cardW + gap);
      const y = row * (cardH + gap);
      this.createSkillCard(skillKey, x, y, cardW, cardH, state);
    });

    const rows = Math.ceil(visibleSkills.length / cols);
    const contentHeight = rows * (cardH + gap) - gap;
    this.enableCardScroll(70, contentHeight);

    this.add.rectangle(width / 2, height - 58, width - 18, 44, 0x101426, 0.9).setOrigin(0.5);
    this.add.text(width / 2, height - 58, `Готовность к экзаменам: ${state.studyReadiness}%`, {
      font: '13px Arial', color: '#8fc6ff'
    }).setOrigin(0.5);
  }

  private renderBackground(width: number, height: number) {
    const hasStudioPhaseBg = this.textures.exists('bg_studio_phase1');
    if (hasStudioPhaseBg) {
      this.add.image(width / 2, height / 2, 'bg_studio_phase1').setDisplaySize(width, height);
    } else {
      const bg = this.add.graphics();
      bg.fillGradientStyle(0x070911, 0x120a1f, 0x1f1233, 0x09070f, 1);
      bg.fillRect(0, 0, width, height);
    }

    this.add.rectangle(0, 0, width, height, 0x000000, 0.48).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0x9d4edd, 0.95).setOrigin(0.5, 0);

    const glow = this.add.graphics();
    glow.fillStyle(0x7b2cbf, 0.08);
    glow.fillCircle(width * 0.18, height * 0.2, Math.min(180, width * 0.26));
    glow.fillStyle(0x3a86ff, 0.06);
    glow.fillCircle(width * 0.85, height * 0.78, Math.min(240, width * 0.34));
  }

  private createSkillCard(
    skillKey: keyof PlayerState['skills'],
    x: number,
    y: number,
    w: number,
    h: number,
    state: ReturnType<typeof GameStateManager.prototype.getState>,
  ) {
    if (!this.cardsContainer) {
      return;
    }

    const skill = state.skills[skillKey];
    const info = SKILL_INFO[skillKey];
    const expNeeded = skill.level * 100;
    const pct = Phaser.Math.Clamp(skill.exp / expNeeded, 0, 1);

    const panel = this.add.graphics();
    panel.fillStyle(0x15162b, 0.93);
    panel.fillRoundedRect(x, y, w, h, 14);
    panel.lineStyle(1.5, info.color, 0.75);
    panel.strokeRoundedRect(x, y, w, h, 14);
    this.cardsContainer.add(panel);

    const icon = this.createSkillIcon(skillKey, x + 34, y + 34, 44);
    this.cardsContainer.add(icon);

    const title = this.add.text(x + 64, y + 12, info.title, {
      font: 'bold 17px Arial',
      color: '#ffffff',
    });
    this.cardsContainer.add(title);

    const level = this.add.text(x + w - 14, y + 12, `Ур. ${skill.level}`, {
      font: 'bold 13px Arial',
      color: '#d7dcff',
    }).setOrigin(1, 0);
    this.cardsContainer.add(level);

    const tipText = info.tip;
    const tipBtn = this.add.text(x + w - 14, y + 34, '?', {
      font: '13px Arial',
      color: '#b1b8ff',
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    tipBtn.on('pointerover', () => this.showTooltip(tipText));
    tipBtn.on('pointerout', () => this.hideTooltip());
    tipBtn.on('pointerdown', () => {
      if (this.tooltip) {
        this.hideTooltip();
        return;
      }
      this.showTooltip(tipText);
    });
    this.cardsContainer.add(tipBtn);

    const barBg = this.add.rectangle(x + 14, y + 64, w - 28, 10, 0x242844).setOrigin(0, 0.5);
    const barFill = this.add.rectangle(x + 14, y + 64, Math.max(6, (w - 28) * pct), 10, info.color, 0.98).setOrigin(0, 0.5);
    this.cardsContainer.add([barBg, barFill]);

    const xp = this.add.text(x + 14, y + 74, `${skill.exp} / ${expNeeded} XP`, {
      font: '11px Arial',
      color: '#96a0cf',
    });
    this.cardsContainer.add(xp);

    const isSchool = skillKey === 'schoolStudy';
    const btnLabel = isSchool ? 'Учёба на Home' : info.actionLabel;
    const btnColor = isSchool ? '#485072' : '#ffd166';
    const btnTextColor = isSchool ? '#dfe5ff' : '#0b0b0b';
    const btn = this.add.text(x + w - 14, y + h - 18, btnLabel, {
      font: 'bold 12px Arial',
      color: btnTextColor,
      backgroundColor: btnColor,
      padding: { x: 10, y: 6 },
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });

    btn.on('pointerdown', () => {
      if (isSchool) {
        UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, this.cameras.main.height - 96, 'УЧЁБА', 'Кнопка «Засесть за Учебу» находится на вкладке Дом.', false);
        return;
      }
      this.launchMinigame(skillKey, info.minigame!, skill.level);
    });

    this.cardsContainer.add(btn);
  }

  private createSkillIcon(skillKey: keyof PlayerState['skills'], x: number, y: number, size: number): Phaser.GameObjects.GameObject {
    if (this.textures.exists('floating_icons')) {
      const source = this.textures.get('floating_icons').getSourceImage() as { width: number; height: number };
      const grid = 4;
      const cellW = Math.floor(source.width / grid);
      const cellH = Math.floor(source.height / grid);
      const iconIndex: Record<keyof PlayerState['skills'], number> = {
        text: 0,
        flow: 1,
        beatmaking: 2,
        mixing: 3,
        visual: 4,
        performance: 5,
        promotion: 6,
        schoolStudy: 7,
      };

      const idx = iconIndex[skillKey] ?? 0;
      const col = idx % grid;
      const row = Math.floor(idx / grid);
      const image = this.add.image(x, y, 'floating_icons').setDisplaySize(size, size);
      image.setCrop(col * cellW, row * cellH, cellW, cellH);
      return image;
    }

    const fallback = SKILL_INFO[skillKey].fallbackIcon;
    return this.add.text(x, y, fallback, {
      font: `${Math.max(24, Math.round(size * 0.7))}px Arial`,
      color: '#ffffff',
    }).setOrigin(0.5);
  }

  private enableCardScroll(startY: number, contentHeight: number) {
    if (!this.cardsContainer) {
      return;
    }

    const { width, height } = this.cameras.main;
    const viewportHeight = height - 144;

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, startY, width, viewportHeight);
    this.cardsContainer.setMask(maskRect.createGeometryMask());

    let dragStartY = 0;
    let scrollStartY = startY;
    const dragZone = this.add.zone(width / 2, startY + viewportHeight / 2, width, viewportHeight).setInteractive();
    dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      scrollStartY = this.cardsContainer?.y ?? startY;
    });
    dragZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || !this.cardsContainer) {
        return;
      }

      const dy = pointer.y - dragStartY;
      const minY = startY - Math.max(0, contentHeight - viewportHeight);
      this.cardsContainer.y = Phaser.Math.Clamp(scrollStartY + dy, minY, startY);
    });

    this.input.on('wheel', (_pointer: unknown, _gameObjects: unknown, _dx: number, dy: number) => {
      if (!this.cardsContainer) {
        return;
      }
      const minY = startY - Math.max(0, contentHeight - viewportHeight);
      this.cardsContainer.y = Phaser.Math.Clamp(this.cardsContainer.y - dy * 0.4, minY, startY);
    });
  }

  private showTooltip(text: string) {
    this.hideTooltip();
    const { width, height } = this.cameras.main;

    const wrapWidth = Math.min(width - 52, 520);
    const body = this.add.text(0, 0, text, {
      font: '12px Arial',
      color: '#d8dbef',
      align: 'center',
      wordWrap: { width: wrapWidth },
    }).setOrigin(0.5, 0);

    const panelW = Math.min(width - 24, 560);
    const panelH = Math.max(72, body.height + 34);
    const panelY = height - 112;

    const container = this.add.container(0, 0);
    const panel = this.add.rectangle(width / 2, panelY, panelW, panelH, 0x101325, 0.96)
      .setStrokeStyle(1.5, 0x8a6bff, 0.85);
    const title = this.add.text(width / 2, panelY - panelH / 2 + 12, 'ЧТО ДАЁТ ЭТОТ НАВЫК', {
      font: 'bold 12px Arial',
      color: '#b9a4ff',
    }).setOrigin(0.5);
    body.setPosition(width / 2, panelY - panelH / 2 + 24);

    container.add([panel, title, body]);
    this.tooltip = container;
  }

  private hideTooltip() {
    this.tooltip?.destroy();
    this.tooltip = undefined;
  }

  private launchMinigame(skillKey: keyof PlayerState['skills'], gameName: string, level: number) {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    if (state.energy < 15) {
      const { width, height } = this.cameras.main;
      const toast = this.add.text(width / 2, height - 60, 'Мало энергии для тренировки!', {
        font: '14px Arial', color: '#ff4444', backgroundColor: '#110000', padding: { x: 10, y: 6 }
      }).setOrigin(0.5);
      this.tweens.add({ targets: toast, alpha: 0, delay: 1500, duration: 500, onComplete: () => toast.destroy() });
      return;
    }

    const shouldOfferSkillAd = gsm.canUseSkillAd() && Math.random() < 0.45;
    if (shouldOfferSkillAd) {
      this.showSkillAdPopup((accepted) => {
        if (accepted) {
          gsm.markSkillAdUsed();
          this.startMinigame(skillKey, gameName, level, 3);
          return;
        }
        this.startMinigame(skillKey, gameName, level, 1);
      });
      return;
    }

    this.startMinigame(skillKey, gameName, level, 1);
  }

  private startMinigame(skillKey: keyof PlayerState['skills'], gameName: string, level: number, expMultiplier: number) {
    const gsm = GameStateManager.getInstance();

    this.scene.launch(gameName, {
      config: { targetSkill: skillKey, baseExp: 50 + level * 5, skillLevel: level },
      onComplete: (exp: number, _grade: string) => {
        if (expMultiplier > 1) {
          const bonusExp = exp * (expMultiplier - 1);
          gsm.addSkillExp(skillKey, bonusExp);
          UIFactory.createFeedbackToast(
            this,
            this.cameras.main.width / 2,
            this.cameras.main.height - 92,
            'РЕКЛАМНЫЙ БУСТ',
            `x3 обучение: дополнительно +${bonusExp} XP`,
            false,
          );
        }

        // Deduct energy
        gsm.applyActionEffects(15, {});
        // Refresh this panel
        this.scene.restart();
      }
    });
  }

  private showSkillAdPopup(onDecision: (accepted: boolean) => void) {
    this.adPopup?.destroy();

    const { width, height } = this.cameras.main;
    const container = this.add.container(0, 0);

    const panelW = Math.min(width - 20, 560);
    const panel = this.add.rectangle(width / 2, height - 92, panelW, 138, 0x111325, 0.98)
      .setStrokeStyle(2, 0x3f3f66, 0.9);

    const title = this.add.text(width / 2, height - 138, 'ПРЕДЛОЖЕНИЕ РЕКЛАМЫ', {
      font: 'bold 18px Arial', color: '#ffd166'
    }).setOrigin(0.5);

    const body = this.add.text(width / 2, height - 106, 'Посмотри рекламу и получи x3 очков навыка за эту тренировку!', {
      font: '13px Arial', color: '#d6d8ef', align: 'center', wordWrap: { width: panelW - 24 }
    }).setOrigin(0.5);

    const adBtn = this.add.text(width / 2 - 112, height - 64, '[СМОТРЕТЬ РЕКЛАМУ]', {
      font: 'bold 13px Arial', color: '#0b0b0b', backgroundColor: '#ffd166', padding: { x: 12, y: 9 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const skipBtn = this.add.text(width / 2 + 112, height - 64, 'Без буста', {
      font: '13px Arial', color: '#f0f1f8', backgroundColor: '#2a2d44', padding: { x: 12, y: 9 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const closePopup = (accepted: boolean) => {
      this.adPopup?.destroy();
      this.adPopup = undefined;
      onDecision(accepted);
    };

    adBtn.on('pointerdown', () => closePopup(true));
    skipBtn.on('pointerdown', () => closePopup(false));

    container.add([panel, title, body, adBtn, skipBtn]);
    this.adPopup = container;
  }
}
