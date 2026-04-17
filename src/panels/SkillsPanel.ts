import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import type { PlayerState } from '../core/PlayerState';
import { UIFactory } from '../ui/UIFactory';
import { I18n } from '../i18n/I18n';

// Tier label per 10-level bracket
function getSkillTierLabel(level: number): { label: string; color: string } {
  const tier = Math.floor((level - 1) / 10);
  const tiers = [
    { label: I18n.t('Новичок'),    color: '#aaaaaa' },
    { label: I18n.t('Опытный'),    color: '#50e3c2' },
    { label: I18n.t('Мастер'),     color: '#ffd166' },
    { label: I18n.t('Эксперт'),    color: '#c77dff' },
    { label: I18n.t('Легенда'),    color: '#ff6b6b' },
  ];
  return tiers[Math.min(tier, tiers.length - 1)];
}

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
    title: I18n.t('Текст'),
    actionLabel: 'Развивать Текст',
    tip: 'Даёт: сильнее лирика и панчи, выше итоговое качество релиза.',
    color: 0xff5c8a,
    minigame: 'TapGame',
    fallbackIcon: '🎤',
  },
  beatmaking: {
    title: I18n.t('Биты'),
    actionLabel: 'Развивать Биты',
    tip: 'Даёт: более мощный инструментал, стабильный рост качества треков.',
    color: 0xffc857,
    minigame: 'TimingGame',
    fallbackIcon: '🎹',
  },
  flow: {
    title: I18n.t('Флоу'),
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
    title: I18n.t('Визуал'),
    actionLabel: 'Развивать Визуал',
    tip: 'Даёт: клипы и визуальная подача становятся эффективнее, больше охвата.',
    color: 0xc18cff,
    minigame: 'HoldZoneGame',
    fallbackIcon: '📸',
  },
  performance: {
    title: I18n.t('Харизма'),
    actionLabel: 'Развивать Харизму',
    tip: 'Даёт: успешнее концерты и туры, выше прибыль и прирост фанатов.',
    color: 0x59f0d5,
    minigame: 'HoldZoneGame',
    fallbackIcon: '🎭',
  },
  promotion: {
    title: I18n.t('Промо'),
    actionLabel: 'Развивать Промо',
    tip: 'Даёт: выше охват релизов, больше просмотров и монетизации.',
    color: 0xff9b54,
    minigame: 'TapGame',
    fallbackIcon: '📣',
  },
  schoolStudy: {
    title: I18n.t('Учёба'),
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

    // ── Layout anchors: all relative to width/height ─────────────────────
    const titleFs   = Math.max(18, Math.round(width * 0.056));
    const titleY    = Math.round(height * 0.048);
    const lineY     = Math.round(height * 0.092);
    const startY    = Math.round(height * 0.125);
    const barH      = Math.max(38, Math.round(height * 0.058));
    const barY      = height - Math.round(height * 0.022) - Math.round(barH / 2);

    this.add.text(width / 2, titleY, '🏆 НАВЫКИ', {
      font: `bold ${titleFs}px Arial`, color: '#ffffff'
    }).setOrigin(0.5);

    this.add.rectangle(width / 2, lineY, width - 20, 2, 0x2f2b47, 0.9).setOrigin(0.5);

    const close = this.add.text(width - 16, Math.round(height * 0.022), '✕', {
      font: `bold ${titleFs}px Arial`, color: '#888'
    }).setOrigin(1, 0).setInteractive();
    close.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });

    const visibleSkills = SKILL_ORDER;
    this.cardsContainer = this.add.container(0, startY);

    // 2-col on all mobile/narrow, 3-col only on wide
    const cols = width >= 680 ? 3 : 2;
    const gap  = Math.max(8, Math.round(width * 0.022));
    const cardW = Math.floor((width - gap * (cols + 1)) / cols);
    // Cap cardH so that 3.5 rows always fit on any screen without forced overflow
    const maxRows = 3.5;
    const cardH = Math.min(
      Math.round(cardW * 0.78),
      Math.floor((barY - startY - gap * (Math.ceil(visibleSkills.length / cols))) / maxRows),
    );

    visibleSkills.forEach((skillKey, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = gap + col * (cardW + gap);
      const y = row * (cardH + gap);
      this.createSkillCard(skillKey, x, y, cardW, cardH, state);
    });

    const rows = Math.ceil(visibleSkills.length / cols);
    const contentHeight = rows * (cardH + gap);
    this.enableCardScroll(startY, contentHeight, barY);

    // ── Bottom info bar ────────────────────────────────────────────────────
    const barFs = Math.max(11, Math.round(width * 0.032));
    this.add.rectangle(width / 2, barY, width - 18, barH, 0x101426, 0.9).setOrigin(0.5);
    this.add.text(width / 2, barY, `Готовность к экзаменам: ${state.studyReadiness}%`, {
      font: `${barFs}px Arial`, color: '#8fc6ff'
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
    const expNeeded = GameStateManager.getSkillLevelCost(skill.level);
    const pct = Phaser.Math.Clamp(skill.exp / expNeeded, 0, 1);
    const tierInfo = getSkillTierLabel(skill.level);
    const tier = Math.floor((skill.level - 1) / 10);

    // Tier-dependent card border colour
    const tierBorderColor = tier === 0 ? info.color
      : tier === 1 ? 0x50e3c2
      : tier === 2 ? 0xffd166
      : tier === 3 ? 0xc77dff : 0xff6b6b;

    const panel = this.add.graphics();
    panel.fillStyle(0x15162b, 0.93);
    panel.fillRoundedRect(x, y, w, h, 10);
    panel.lineStyle(tier > 0 ? 2 : 1.5, tierBorderColor, 0.9);
    panel.strokeRoundedRect(x, y, w, h, 10);
    this.cardsContainer.add(panel);

    // ── Inner layout: all positions as fractions of h ───────────────────
    const iconSize  = Math.max(22, Math.round(h * 0.32));
    const iconX     = x + Math.round(h * 0.26);
    const iconY     = y + Math.round(h * 0.36);
    const titleRow  = y + Math.round(h * 0.09);
    const badgeRow  = y + Math.round(h * 0.09);
    const tipRow    = y + Math.round(h * 0.38);
    const barRow    = y + Math.round(h * 0.62);
    const xpRow     = y + Math.round(h * 0.72);
    const hintRow   = y + h - Math.round(h * 0.07);
    const titleX    = x + Math.round(h * 0.50);
    const titleFs   = Math.max(12, Math.round(w * 0.055));
    const badgeFs   = Math.max(9,  Math.round(w * 0.028));
    const bodyFs    = Math.max(9,  Math.round(w * 0.026));

    const icon = this.createSkillIcon(skillKey, iconX, iconY, iconSize);
    this.cardsContainer.add(icon);

    const title = this.add.text(titleX, titleRow, info.title, {
      font: `bold ${titleFs}px Arial`,
      color: '#ffffff',
    });
    this.cardsContainer.add(title);

    // Tier badge next to level
    const tierBadge = this.add.text(x + w - 10, badgeRow, `Ур.${skill.level} [${tierInfo.label}]`, {
      font: `bold ${badgeFs}px Arial`,
      color: tierInfo.color,
    }).setOrigin(1, 0);
    this.cardsContainer.add(tierBadge);

    const tipText = info.tip;
    const tipBtn = this.add.text(x + w - 10, tipRow, '?', {
      font: `${bodyFs + 1}px Arial`,
      color: '#b1b8ff',
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    tipBtn.on('pointerover', () => this.showTooltip(tipText));
    tipBtn.on('pointerout', () => this.hideTooltip());
    tipBtn.on('pointerdown', (_pointer: Phaser.Input.Pointer, _localX: number, _localY: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      if (this.tooltip) {
        this.hideTooltip();
        return;
      }
      this.showTooltip(tipText);
    });
    this.cardsContainer.add(tipBtn);

    const barBg   = this.add.rectangle(x + 10, barRow, w - 20, 8, 0x242844).setOrigin(0, 0.5);
    const barFill = this.add.rectangle(x + 10, barRow, Math.max(5, (w - 20) * pct), 8, tierBorderColor, 0.98).setOrigin(0, 0.5);
    this.cardsContainer.add([barBg, barFill]);

    const nextTierLevel = (tier + 1) * 10 + 1;
    const xpHint = tier > 0 ? `  (тир ${tier + 1}: x${(1 + tier * 0.7).toFixed(1)})` : '';
    const xp = this.add.text(x + 10, xpRow, `${skill.exp}/${expNeeded} XP · до тира ${nextTierLevel}ур${xpHint}`, {
      font: `${bodyFs}px Arial`,
      color: '#96a0cf',
      wordWrap: { width: w - 20 },
    });
    this.cardsContainer.add(xp);

    const trainHint = this.add.text(x + 10, hintRow, 'Тап: тренировка', {
      font: `${bodyFs}px Arial`,
      color: '#ffd166',
    }).setOrigin(0, 1);
    this.cardsContainer.add(trainHint);

    const trainZone = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    trainZone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      // Only treat as tap if finger didn't scroll (moved < 10px)
      const dist = Phaser.Math.Distance.Between(pointer.downX, pointer.downY, pointer.x, pointer.y);
      if (dist > 10) return;
      if (!info.minigame) return;
      this.launchMinigame(skillKey, info.minigame, skill.level);
    });
    this.cardsContainer.add(trainZone);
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

  private enableCardScroll(startY: number, contentHeight: number, barY: number) {
    if (!this.cardsContainer) {
      return;
    }

    const { width } = this.cameras.main;
    // viewportHeight = from startY to just above the bottom info bar
    const viewportHeight = barY - Math.round(barY * 0.025) - startY;

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, startY, width, viewportHeight);
    this.cardsContainer.setMask(maskRect.createGeometryMask());

    let dragStartY = 0;
    let scrollStartY = startY;

    const listZone = this.add.zone(width / 2, startY + viewportHeight / 2, width, viewportHeight)
      .setRectangleDropZone(width, viewportHeight)
      .setInteractive({ useHandCursor: true, draggable: true });

    const onPointerDown = (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      scrollStartY = this.cardsContainer?.y ?? startY;
    };

    const onPointerMove = (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || !this.cardsContainer) return;
      const dy = pointer.y - dragStartY;
      if (Math.abs(dy) < 4) return;
      const minY = startY - Math.max(0, contentHeight - viewportHeight);
      this.cardsContainer.y = Phaser.Math.Clamp(scrollStartY + dy, minY, startY);
    };

    listZone.on('pointerdown', onPointerDown);
    listZone.on('pointermove', onPointerMove);

    this.input.on('wheel', (_pointer: unknown, _gameObjects: unknown, _dx: number, dy: number) => {
      if (!this.cardsContainer) {
        return;
      }
      const minY = startY - Math.max(0, contentHeight - viewportHeight);
      this.cardsContainer.y = Phaser.Math.Clamp(this.cardsContainer.y - dy * 0.4, minY, startY);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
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
    const safeB = Math.max(56, Math.round(height * 0.085));
    const panelY = height - safeB - panelH / 2;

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
      const toast = this.add.text(width / 2, height - Math.max(60, Math.round(height * 0.09)), 'Мало энергии для тренировки!', {
        font: '14px Arial', color: '#ff4444', backgroundColor: '#110000', padding: { x: 10, y: 6 }
      }).setOrigin(0.5);
      this.tweens.add({ targets: toast, alpha: 0, delay: 1500, duration: 500, onComplete: () => toast.destroy() });
      return;
    }

    this.startMinigame(skillKey, gameName, level, 1);
  }

  private startMinigame(skillKey: keyof PlayerState['skills'], gameName: string, level: number, expMultiplier: number) {
    const gsm = GameStateManager.getInstance();
    
    // Bug 14 fix: Apply equipment bonuses to mini-game base exp
    const setupBonuses = gsm.getSetupBonuses();
    const equipmentBonus = setupBonuses[skillKey as keyof typeof setupBonuses] || 0;
    const baseExpWithBonus = Math.round((50 + level * 5) * (1 + equipmentBonus / 100));

    this.scene.launch(gameName, {
      config: { targetSkill: skillKey, baseExp: baseExpWithBonus, skillLevel: level },
      onComplete: (_exp: number, grade: string) => {
        const gradeIsGood = grade === 'S' || grade === 'A' || grade === 'B';
        if (gradeIsGood) {
          {
              const levelsGained = 1;
              gsm.addSkillLevel(skillKey, levelsGained);

              if (levelsGained > 1) {
                UIFactory.createFeedbackToast(
                  this,
                  this.cameras.main.width / 2,
                  this.cameras.main.height - 92,
                  I18n.t('РЕКЛАМНЫЙ БУСТ'),
                  I18n.t('x3 обучение: +{levelsGained} уровня за тренировку', { levelsGained }),
                  false,
                );
              }

              const dayEnded = gsm.applyActionEffects(15, {});
              if (dayEnded) {
                this.scene.stop();
                return;
              }

              this.offerRewardedSkillTrainingBonus(skillKey, SKILL_INFO[skillKey].title);
          }
        } else {
          UIFactory.createFeedbackToast(
            this,
            this.cameras.main.width / 2,
            this.cameras.main.height - Math.max(92, Math.round(this.cameras.main.height * 0.13)),
            I18n.t('СЛАБЫЙ РЕЗУЛЬТАТ'),
            I18n.t('За оценку C/F уровень не повышен, но энергия потрачена.'),
            true,
          );

          // Energy still goes down even on weak score.
          const dayEnded = gsm.applyActionEffects(15, {});
          if (dayEnded) {
            this.scene.stop();
            return;
          }

          // Refresh this panel
          this.scene.restart();
        }
      }
    });
  }

  private offerRewardedSkillTrainingBonus(skillKey: keyof PlayerState['skills'], label: string) {
    let adClaimed = false;

    this.time.delayedCall(160, () => {
      if (!this.scene.isActive('SkillsPanel') || this.scene.isActive('ResultRewardModal')) {
        return;
      }

      this.scene.launch('ResultRewardModal', {
        title: I18n.t('Итоги тренировки'),
        baseRewardLines: [
          I18n.t('Основная награда уже получена: +1 уровень {label}', { label }),
          I18n.t('Доходы в тренировке не удваиваются.'),
        ],
        adDescription: I18n.t('Это необязательная реклама после результата тренировки.'),
        adButtonText: I18n.t('Смотреть рекламу: получить дополнительный тренировочный бонус +1 уровень {label}', { label }),
        continueText: I18n.t('Продолжить без рекламы'),
        onReward: () => {
          if (adClaimed) {
            return;
          }
          adClaimed = true;
          GameStateManager.getInstance().addSkillLevel(skillKey, 1);
        },
        onContinue: () => this.scene.restart(),
      });
      this.scene.bringToTop('ResultRewardModal');
    });
  }

  private showSkillAdPopup(onDecision: (accepted: boolean) => void) {
    this.adPopup?.destroy();

    const { width, height } = this.cameras.main;
    const container = this.add.container(0, 0);

    const safeB2 = Math.max(56, Math.round(height * 0.085));
    const adPanelH = 138;
    const adPanelCenterY = height - safeB2 - adPanelH / 2;
    const panelW = Math.min(width - 20, 560);
    const panel = this.add.rectangle(width / 2, adPanelCenterY, panelW, adPanelH, 0x111325, 0.98)
      .setStrokeStyle(2, 0x3f3f66, 0.9);

    const title = this.add.text(width / 2, adPanelCenterY - adPanelH / 2 + 18, I18n.t('ПРЕДЛОЖЕНИЕ РЕКЛАМЫ'), {
      font: 'bold 18px Arial', color: '#ffd166'
    }).setOrigin(0.5);

    const body = this.add.text(width / 2, adPanelCenterY - adPanelH / 2 + 42, I18n.t('Посмотри рекламу и получи x3 очка навыка за эту тренировку!'), {
      font: '13px Arial', color: '#d6d8ef', align: 'center', wordWrap: { width: panelW - 24 }
    }).setOrigin(0.5);

    const adBtn = this.add.text(width / 2 - 112, adPanelCenterY + adPanelH / 2 - 24, I18n.t('[СМОТРЕТЬ РЕКЛАМУ]'), {
      font: 'bold 13px Arial', color: '#0b0b0b', backgroundColor: '#ffd166', padding: { x: 12, y: 9 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const skipBtn = this.add.text(width / 2 + 112, adPanelCenterY + adPanelH / 2 - 24, I18n.t('Без буста'), {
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
