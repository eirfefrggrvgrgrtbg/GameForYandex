import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { CareerManager } from '../logic/CareerManager';
import type { ConcertSessionResult } from '../logic/CareerManager';
import { RS } from '../ui/ResponsiveScale';
import { getConcertScenariosByTier, type ConcertAnswer, type ConcertAnswerEffects, type ConcertScenario, type ConcertTier } from '../data/ConcertScenarios';
import { I18n } from '../i18n/I18n';

type Totals = {
  money: number;
  fans: number;
  listens: number;
  popularity: number;
  stress: number;
  mood: number;
};

type TierPalette = {
  primary: number;
  secondary: number;
  glow: number;
};

const BG_BY_TIER: Record<ConcertTier, string> = {
  niche: 'concert_bg_1',
  medium: 'concert_bg_2',
  high: 'concert_bg_3',
};

const PALETTE_BY_TIER: Record<ConcertTier, TierPalette> = {
  niche: { primary: 0x56e4b8, secondary: 0x6cb7ff, glow: 0x2ef1c6 },
  medium: { primary: 0x6cb7ff, secondary: 0xffdd7a, glow: 0x6f8dff },
  high: { primary: 0xff9f73, secondary: 0xff6f9a, glow: 0xff885b },
};

export default class ConcertRunPanel extends Phaser.Scene {
  private tier: ConcertTier = 'niche';
  private scenarios: ConcertScenario[] = [];
  private currentIndex = 0;
  private totals: Totals = {
    money: 0,
    fans: 0,
    listens: 0,
    popularity: 0,
    stress: 0,
    mood: 0,
  };
  private notes: string[] = [];
  private progressText?: Phaser.GameObjects.Text;
  private questionContainer?: Phaser.GameObjects.Container;
  private backButton?: Phaser.GameObjects.Text;
  private titleText?: Phaser.GameObjects.Text;
  private subtitleText?: Phaser.GameObjects.Text;
  private result?: ConcertSessionResult;
  private answeringLocked = false;
  private adClaimed = false;
  private currentPalette: TierPalette = PALETTE_BY_TIER.niche;

  constructor() {
    super('ConcertRunPanel');
  }

  init(data: { tier?: ConcertTier } = {}) {
    if (data?.tier) {
      this.tier = data.tier;
    }
    this.resetRunState();
  }

  private resetRunState() {
    this.scenarios = [];
    this.currentIndex = 0;
    this.totals = {
      money: 0,
      fans: 0,
      listens: 0,
      popularity: 0,
      stress: 0,
      mood: 0,
    };
    this.notes = [];
    this.result = undefined;
    this.answeringLocked = false;
    this.adClaimed = false;
  }

  create() {
    const gsm = GameStateManager.getInstance();
    if (gsm.isDayEndPending()) {
      this.closeToHub(true);
      return;
    }

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const state = gsm.getState();
    const cfg = CareerManager.getConcertModeConfig(this.tier, state.stage, state.fans);
    this.currentPalette = PALETTE_BY_TIER[this.tier];
    const blockedReason = this.getBlockedReason(cfg.minStage, cfg.minFans, cfg.energyCost, cfg.entryCost);

    if (blockedReason) {
      UIFactory.createFeedbackToast(this, width / 2, RS.closeBtnY(height) - 40, I18n.t('КОНЦЕРТ НЕДОСТУПЕН'), blockedReason, true);
      this.time.delayedCall(300, () => this.cancelToSelection());
      return;
    }

    this.drawBackground(width, height);

    this.titleText = UIFactory.createHeader(this, cfg.title, width);
    const titleY = RS.panelHeaderY(height);
    const isMobile = RS.isMobile(width);
    
    const subtitleY = titleY + (isMobile ? 26 : 34);
    this.subtitleText = this.add.text(width / 2, subtitleY, `${cfg.venue} • Риск: ${cfg.riskLabel}`, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.032), 11, 14)}px`,
      color: '#f1d4ff',
      align: 'center',
    }).setOrigin(0.5);

    const progressY = subtitleY + (isMobile ? 20 : 26);
    this.progressText = this.add.text(width / 2, progressY, '', {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.032), 11, 14)}px`,
      color: '#b9ffe6',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.backButton = this.add.text(16, RS.panelHeaderY(height) - 10, '← Назад', {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.034), 12, 15)}px`,
      color: '#ffd5ef',
      backgroundColor: '#3a1d58',
      padding: { x: isMobile ? 8 : 10, y: isMobile ? 4 : 5 },
    }).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cancelToSelection());

    const pool = getConcertScenariosByTier(this.tier);
    if (pool.length < cfg.questionCount) {
      UIFactory.createFeedbackToast(this, width / 2, RS.closeBtnY(height) - 40, I18n.t('ОШИБКА ДАННЫХ'), I18n.t('Недостаточно сценариев для этого концерта.'), true);
      this.time.delayedCall(300, () => this.cancelToSelection());
      return;
    }

    this.scenarios = Phaser.Utils.Array.Shuffle(pool.slice()).slice(0, cfg.questionCount);
    this.renderCurrentQuestion();
  }

  private drawBackground(width: number, height: number) {
    const bgKey = BG_BY_TIER[this.tier];
    if (this.textures.exists(bgKey)) {
      this.addCoverImage(bgKey, width / 2, height / 2, width, height);
    } else {
      UIFactory.createModalBackground(this, width, height);
    }

    const shade = this.add.graphics();
    shade.fillGradientStyle(0x05030a, 0x120721, 0x2f143e, 0x05030a, 0.86);
    shade.fillRect(0, 0, width, height);
    this.add.rectangle(0, 0, width, height, 0x000000, 0.32).setOrigin(0);

    const lightA = this.add.circle(width * 0.2, height * 0.34, Math.min(width, height) * 0.18, this.currentPalette.secondary, 0.08);
    const lightB = this.add.circle(width * 0.82, height * 0.66, Math.min(width, height) * 0.2, this.currentPalette.glow, 0.07);
    this.tweens.add({
      targets: lightA,
      alpha: 0.15,
      y: lightA.y - 22,
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: lightB,
      alpha: 0.14,
      y: lightB.y + 18,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private renderCurrentQuestion() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const scenario = this.scenarios[this.currentIndex];

    if (!scenario) {
      this.resolveConcert();
      return;
    }

    this.questionContainer?.destroy(true);
    this.questionContainer = this.add.container(0, 0);
    this.questionContainer.setAlpha(0);
    this.questionContainer.y += 14;

    if (this.progressText) {
      this.progressText.setText(`Сценарий ${this.currentIndex + 1}/${this.scenarios.length}`);
    }

    const answersCount = scenario.answers.length;
    const isMobile = RS.isMobile(width);
    
    // Привязываем карточку к уже вычисленному `progressText`
    const progressY = this.progressText ? this.progressText.y : height * 0.12;
    const questionCardY = progressY + (isMobile ? 38 : 46);
    const questionCardH = Phaser.Math.Clamp(Math.round(height * 0.205), 92, Math.round(height * 0.27));
    const questionCardW = Math.min(width - 24, 720);
    const questionCardX = (width - questionCardW) / 2;

    const sceneTag = this.add.text(width / 2, questionCardY - (isMobile ? 16 : 22), 'СИТУАЦИЯ НА СЦЕНЕ', {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.026), 10, 12)}px`,
      color: '#f4d8ff',
      align: 'center',
    }).setOrigin(0.5);

    const questionBg = this.add.graphics();
    questionBg.fillStyle(0x0d1120, 0.86);
    questionBg.fillRoundedRect(questionCardX, questionCardY, questionCardW, questionCardH, 14);
    questionBg.fillStyle(this.currentPalette.primary, 0.12);
    questionBg.fillRoundedRect(questionCardX + 2, questionCardY + 2, questionCardW - 4, 10, 8);
    questionBg.lineStyle(2, this.currentPalette.secondary, 0.78);
    questionBg.strokeRoundedRect(questionCardX, questionCardY, questionCardW, questionCardH, 14);

    const questionGlow = this.add.graphics();
    questionGlow.fillStyle(this.currentPalette.glow, 0.07);
    questionGlow.fillRoundedRect(questionCardX - 3, questionCardY - 3, questionCardW + 6, questionCardH + 6, 16);

    const questionText = this.add.text(width / 2, questionCardY + questionCardH / 2, scenario.text, {
      fontFamily: '"Helvetica Neue", Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.04), 15, 24)}px`,
      color: '#ffffff',
      align: 'center',
      wordWrap: { width: questionCardW - 26, useAdvancedWrap: true },
    }).setOrigin(0.5);

    this.questionContainer.add([questionGlow, sceneTag, questionBg, questionText]);

    const answersTop = questionCardY + questionCardH + Math.max(10, Math.round(height * 0.018));
    const answersBottom = height - Math.max(10, Math.round(height * 0.02));
    const baseGap = Phaser.Math.Clamp(Math.round(height * 0.012), 5, 10);
    const availableAnswersH = Math.max(110, answersBottom - answersTop);
    let gap = baseGap;
    let cardHeight = Math.floor((availableAnswersH - gap * (answersCount - 1)) / Math.max(1, answersCount));
    if (cardHeight < 62) {
      gap = Math.max(4, Math.round(baseGap * 0.7));
      cardHeight = Math.floor((availableAnswersH - gap * (answersCount - 1)) / Math.max(1, answersCount));
    }
    cardHeight = Phaser.Math.Clamp(cardHeight, 58, 130);

    scenario.answers.forEach((answer, idx) => {
      const y = answersTop + idx * (cardHeight + gap);
      const option = this.createAnswerCard(answer, y, cardHeight, idx);
      this.questionContainer?.add(option);
    });

    this.tweens.add({
      targets: this.questionContainer,
      alpha: 1,
      y: 0,
      duration: 230,
      ease: 'Quad.easeOut',
    });
  }

  private createAnswerCard(answer: ConcertAnswer, y: number, h: number, idx: number): Phaser.GameObjects.Container {
    const width = this.cameras.main.width;
    const cardW = Math.min(width - 24, 720);
    const x = (width - cardW) / 2;

    const container = this.add.container(0, 0);

    const bg = this.add.graphics();
    bg.fillStyle(0x12192a, 0.9);
    bg.fillRoundedRect(x, y, cardW, h, 12);
    bg.fillStyle(this.currentPalette.primary, 0.1);
    bg.fillRoundedRect(x + 2, y + 2, cardW - 4, 8, 6);
    bg.lineStyle(1.5, this.currentPalette.secondary, 0.65);
    bg.strokeRoundedRect(x, y, cardW, h, 12);

    const badgeR = Phaser.Math.Clamp(Math.round(h * 0.16), 10, 14);
    const choiceBadge = this.add.circle(x + 20 + badgeR, y + h / 2, badgeR, this.currentPalette.secondary, 0.92);
    const choiceLabel = this.add.text(choiceBadge.x, choiceBadge.y, String.fromCharCode(65 + idx), {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(badgeR * 0.95), 10, 13)}px`,
      fontStyle: 'bold',
      color: '#07121d',
    }).setOrigin(0.5);

    const label = this.add.text(x + 34 + badgeR * 2, y + h / 2, answer.text, {
      fontFamily: '"Helvetica Neue", Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(h * 0.22), 13, 20)}px`,
      color: '#f8f5ff',
      wordWrap: { width: cardW - (42 + badgeR * 2), useAdvancedWrap: true },
    }).setOrigin(0, 0.5);

    const zone = this.add.zone(x, y, cardW, h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      if (this.answeringLocked) {
        return;
      }
      bg.clear();
      bg.fillStyle(0x1f2740, 0.95);
      bg.fillRoundedRect(x, y, cardW, h, 12);
      bg.fillStyle(this.currentPalette.glow, 0.12);
      bg.fillRoundedRect(x + 2, y + 2, cardW - 4, 8, 6);
      bg.lineStyle(2, 0xffd166, 0.88);
      bg.strokeRoundedRect(x, y, cardW, h, 12);
      this.tweens.add({
        targets: [choiceBadge, choiceLabel],
        scaleX: 1.08,
        scaleY: 1.08,
        duration: 120,
        ease: 'Quad.easeOut',
      });
    });

    zone.on('pointerout', () => {
      if (this.answeringLocked) {
        return;
      }
      bg.clear();
      bg.fillStyle(0x12192a, 0.9);
      bg.fillRoundedRect(x, y, cardW, h, 12);
      bg.fillStyle(this.currentPalette.primary, 0.1);
      bg.fillRoundedRect(x + 2, y + 2, cardW - 4, 8, 6);
      bg.lineStyle(1.5, this.currentPalette.secondary, 0.65);
      bg.strokeRoundedRect(x, y, cardW, h, 12);
      this.tweens.add({
        targets: [choiceBadge, choiceLabel],
        scaleX: 1,
        scaleY: 1,
        duration: 120,
        ease: 'Quad.easeOut',
      });
    });

    zone.on('pointerdown', () => {
      if (this.answeringLocked) {
        return;
      }
      this.answeringLocked = true;

      bg.clear();
      bg.fillStyle(0x1f3b2a, 0.92);
      bg.fillRoundedRect(x, y, cardW, h, 12);
      bg.lineStyle(2, 0x7cffcb, 0.95);
      bg.strokeRoundedRect(x, y, cardW, h, 12);

      this.applyEffects(answer.effects);
      this.time.delayedCall(180, () => {
        this.currentIndex += 1;
        this.answeringLocked = false;
        this.renderCurrentQuestion();
      });
    });

    container.add([bg, choiceBadge, choiceLabel, label, zone]);
    return container;
  }

  private addCoverImage(key: string, x: number, y: number, w: number, h: number): Phaser.GameObjects.Image {
    const image = this.add.image(x, y, key);
    const frame = this.textures.getFrame(key);

    if (!frame) {
      return image.setDisplaySize(w, h);
    }

    const srcW = frame.cutWidth;
    const srcH = frame.cutHeight;
    const targetRatio = w / h;
    const srcRatio = srcW / srcH;

    if (srcRatio > targetRatio) {
      const cropW = Math.round(srcH * targetRatio);
      const cropX = Math.round((srcW - cropW) / 2);
      image.setCrop(cropX, 0, cropW, srcH);
    } else if (srcRatio < targetRatio) {
      const cropH = Math.round(srcW / targetRatio);
      const cropY = Math.round((srcH - cropH) / 2);
      image.setCrop(0, cropY, srcW, cropH);
    }

    return image.setDisplaySize(w, h);
  }

  private applyEffects(effects: ConcertAnswerEffects) {
    this.totals.money += effects.money;
    this.totals.fans += effects.fans;
    this.totals.listens += effects.listens;
    this.totals.popularity += effects.popularity;
    this.totals.stress += effects.stress;
    this.totals.mood += effects.mood;

    if (effects.note) {
      this.notes.push(effects.note);
    }
  }

  private resolveConcert() {
    const totals: ConcertAnswerEffects = {
      money: this.totals.money,
      fans: this.totals.fans,
      listens: this.totals.listens,
      popularity: this.totals.popularity,
      stress: this.totals.stress,
      mood: this.totals.mood,
    };

    this.result = CareerManager.resolveConcertSession(this.tier, totals);
    this.renderResult();
  }

  private renderResult() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const result = this.result;

    if (!result) {
      return;
    }

    this.questionContainer?.destroy(true);
    this.questionContainer = undefined;
    this.progressText?.destroy();
    this.progressText = undefined;
    this.backButton?.destroy();
    this.backButton = undefined;
    this.subtitleText?.destroy();
    this.subtitleText = undefined;

    const title = result.success ? 'КОНЦЕРТ УДАЛСЯ' : 'КОНЦЕРТ ЗАВЕРШЕН';
    this.titleText?.setText(title);

    const panelW = Math.min(width - 22, 760);
    const panelH = Math.round(height * 0.68);
    const panelX = (width - panelW) / 2;
    const panelY = Math.round(height * 0.14);

    const bg = this.add.graphics();
    bg.fillStyle(0x0d1120, 0.92);
    bg.fillRoundedRect(panelX, panelY, panelW, panelH, 16);
    bg.fillStyle(this.currentPalette.primary, 0.09);
    bg.fillRoundedRect(panelX + 2, panelY + 2, panelW - 4, 14, 8);
    bg.lineStyle(2, result.success ? this.currentPalette.primary : 0xff9aa2, 0.92);
    bg.strokeRoundedRect(panelX, panelY, panelW, panelH, 16);

    this.add.text(width / 2, panelY + 28, result.summary, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#ffffff',
      align: 'center',
      wordWrap: { width: panelW - 26, useAdvancedWrap: true },
    }).setOrigin(0.5);

    const metricCardW = Math.floor((panelW - 32 - 10) / 2);
    const metricCardH = 56;
    const metricStartY = panelY + 58;

    const metrics = [
      { label: I18n.t('Деньги'), value: `${this.formatSigned(result.moneyDelta)} (чистыми)`, accent: 0x6dffb8 },
      { label: I18n.t('Фанаты'), value: this.formatSigned(result.fansDelta), accent: 0x8ac7ff },
      { label: I18n.t('Прослушивания'), value: this.formatSigned(result.listensDelta), accent: 0xffdf73 },
      { label: I18n.t('Популярность'), value: this.formatSigned(result.popularityDelta), accent: 0xff9bd6 },
      { label: I18n.t('Стресс / Настроение'), value: `${this.formatSigned(result.stressDelta)} / ${this.formatSigned(result.moodDelta)}`, accent: 0xffa882 },
      { label: I18n.t('XP Харизмы'), value: `+${result.performanceExp}`, accent: 0xb9a1ff },
    ];

    metrics.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = panelX + 12 + col * (metricCardW + 10);
      const y = metricStartY + row * (metricCardH + 8);

      const card = this.add.graphics();
      card.fillStyle(0x11182a, 0.88);
      card.fillRoundedRect(x, y, metricCardW, metricCardH, 10);
      card.fillStyle(item.accent, 0.16);
      card.fillRoundedRect(x + 2, y + 2, metricCardW - 4, 8, 6);
      card.lineStyle(1.2, item.accent, 0.7);
      card.strokeRoundedRect(x, y, metricCardW, metricCardH, 10);

      this.add.text(x + 8, y + 16, item.label, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#cdd8ff',
      }).setOrigin(0, 0.5);

      this.add.text(x + 8, y + 38, item.value, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
        fontStyle: 'bold',
      }).setOrigin(0, 0.5);
    });

    const notesY = metricStartY + 3 * (metricCardH + 8) + 4;
    const notesH = panelY + panelH - notesY - 14;
    const notesBg = this.add.graphics();
    notesBg.fillStyle(0x0e1320, 0.9);
    notesBg.fillRoundedRect(panelX + 12, notesY, panelW - 24, notesH, 12);
    notesBg.lineStyle(1.2, 0x6d4ea1, 0.55);
    notesBg.strokeRoundedRect(panelX + 12, notesY, panelW - 24, notesH, 12);

    const noteLines: string[] = [];
    if (result.affectedTracks.length > 0) {
      const shown = result.affectedTracks.slice(0, 2).join(', ');
      const extra = result.affectedTracks.length > 2 ? ` (+${result.affectedTracks.length - 2})` : '';
      noteLines.push(`Треки с бустом: ${shown}${extra}`);
    }

    const sampleNotes = [...this.notes.slice(0, 2), ...result.notes].slice(0, 4);
    sampleNotes.forEach((note) => noteLines.push(`• ${note.length > 96 ? `${note.slice(0, 93)}...` : note}`));
    if (noteLines.length === 0) {
      noteLines.push('• Концерт завершен. Подробностей нет.');
    }

    this.add.text(panelX + 20, notesY + 18, noteLines.join('\n'), {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#d6dcff',
      lineSpacing: 5,
      wordWrap: { width: panelW - 40, useAdvancedWrap: true },
    });

    UIFactory.createCloseButton(this, width, height, result.dayEnded ? 'ДАЛЕЕ' : 'В ХАБ', () => {
      this.closeToHub(result.dayEnded);
    });
    this.offerRewardedConcertBonus(result);
  }

  private offerRewardedConcertBonus(result: ConcertSessionResult) {
    if (result.moneyDelta <= 0 || this.adClaimed) {
      return;
    }

    this.time.delayedCall(160, () => {
      if (!this.scene.isActive('ConcertRunPanel') || this.scene.isActive('ResultRewardModal')) {
        return;
      }

      this.scene.launch('ResultRewardModal', {
        title: I18n.t('Итоги концерта'),
        baseRewardLines: [
          `Основной доход уже получен: +$${result.moneyDelta}`,
          `Фанаты: ${this.formatSigned(result.fansDelta)} | Прослушивания: ${this.formatSigned(result.listensDelta)}`,
        ],
        adDescription: 'Это необязательная реклама. Продолжить можно без просмотра.',
        adButtonText: `Смотреть рекламу: удвоить доход концерта +$${result.moneyDelta}`,
        continueText: result.dayEnded ? I18n.t('Продолжить без рекламы') : 'В хаб без рекламы',
        onReward: () => {
          if (this.adClaimed) {
            return;
          }
          this.adClaimed = true;
          GameStateManager.getInstance().applyActionEffects(0, { money: result.moneyDelta }, { consumePhase: false });
        },
      });
      this.scene.bringToTop('ResultRewardModal');
    });
  }

  private closeToHub(dayEnded: boolean) {
    this.scene.stop('ConcertRunPanel');
    if (this.scene.isPaused('ConcertPanel') || this.scene.isActive('ConcertPanel')) {
      this.scene.stop('ConcertPanel');
    }

    if (!dayEnded && this.scene.isPaused('HubScene')) {
      this.scene.resume('HubScene');
    }
  }

  private cancelToSelection() {
    this.scene.stop('ConcertRunPanel');
    if (this.scene.isPaused('ConcertPanel')) {
      this.scene.resume('ConcertPanel');
    }
  }

  private getBlockedReason(minStage: number, minFans: number, energyCost: number, entryCost: number): string | undefined {
    const state = GameStateManager.getInstance().getState();

    if (state.stage < minStage) {
      return `Нужен этап ${minStage}.`;
    }
    if (state.fans < minFans) {
      return `Нужно минимум ${minFans} фанатов.`;
    }
    if (state.energy < energyCost) {
      return `Нужно энергии: ${energyCost}.`;
    }
    if (state.money < entryCost) {
      return `Нужно денег: $${entryCost}.`;
    }

    return undefined;
  }

  private formatSigned(value: number): string {
    if (value > 0) {
      return `+${value}`;
    }
    return `${value}`;
  }
}
