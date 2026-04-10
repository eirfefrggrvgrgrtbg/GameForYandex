import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { CareerManager } from '../logic/CareerManager';
import type { ConcertSessionResult } from '../logic/CareerManager';
import { getConcertScenariosByTier, type ConcertAnswer, type ConcertAnswerEffects, type ConcertScenario, type ConcertTier } from '../data/ConcertScenarios';

type Totals = {
  money: number;
  fans: number;
  listens: number;
  popularity: number;
  stress: number;
  mood: number;
};

const BG_BY_TIER: Record<ConcertTier, string> = {
  niche: 'concert_bg_1',
  medium: 'concert_bg_2',
  high: 'concert_bg_3',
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
  private result?: ConcertSessionResult;
  private answeringLocked = false;

  constructor() {
    super('ConcertRunPanel');
  }

  init(data: { tier?: ConcertTier } = {}) {
    if (data?.tier) {
      this.tier = data.tier;
    }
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
    const blockedReason = this.getBlockedReason(cfg.minStage, cfg.minFans, cfg.energyCost, cfg.entryCost);

    if (blockedReason) {
      UIFactory.createFeedbackToast(this, width / 2, height - 96, 'КОНЦЕРТ НЕДОСТУПЕН', blockedReason, true);
      this.time.delayedCall(300, () => this.cancelToSelection());
      return;
    }

    this.drawBackground(width, height);

    UIFactory.createHeader(this, cfg.title, width);
    this.add.text(width / 2, 78, `${cfg.venue} • Риск: ${cfg.riskLabel}`, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#f1d4ff',
      align: 'center',
    }).setOrigin(0.5);

    this.progressText = this.add.text(width / 2, 102, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#8ef7c9',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.backButton = this.add.text(16, 34, '← Назад', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffd5ef',
      backgroundColor: '#3a1d58',
      padding: { x: 10, y: 5 },
    }).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cancelToSelection());

    const pool = getConcertScenariosByTier(this.tier);
    if (pool.length < cfg.questionCount) {
      UIFactory.createFeedbackToast(this, width / 2, height - 96, 'ОШИБКА ДАННЫХ', 'Недостаточно сценариев для этого концерта.', true);
      this.time.delayedCall(300, () => this.cancelToSelection());
      return;
    }

    this.scenarios = Phaser.Utils.Array.Shuffle(pool.slice()).slice(0, cfg.questionCount);
    this.renderCurrentQuestion();
  }

  private drawBackground(width: number, height: number) {
    const bgKey = BG_BY_TIER[this.tier];
    if (this.textures.exists(bgKey)) {
      this.add.image(width / 2, height / 2, bgKey).setDisplaySize(width, height);
    } else {
      UIFactory.createModalBackground(this, width, height);
    }

    const shade = this.add.graphics();
    shade.fillGradientStyle(0x05030a, 0x120721, 0x2f143e, 0x05030a, 0.86);
    shade.fillRect(0, 0, width, height);
    this.add.rectangle(0, 0, width, height, 0x000000, 0.32).setOrigin(0);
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

    if (this.progressText) {
      this.progressText.setText(`Сценарий ${this.currentIndex + 1}/${this.scenarios.length}`);
    }

    const questionCardY = 136;
    const questionCardH = Math.round(height * 0.23);
    const questionCardW = Math.min(width - 24, 720);
    const questionCardX = (width - questionCardW) / 2;

    const questionBg = this.add.graphics();
    questionBg.fillStyle(0x130e1d, 0.84);
    questionBg.fillRoundedRect(questionCardX, questionCardY, questionCardW, questionCardH, 14);
    questionBg.lineStyle(2, 0xff89d2, 0.65);
    questionBg.strokeRoundedRect(questionCardX, questionCardY, questionCardW, questionCardH, 14);

    const questionText = this.add.text(width / 2, questionCardY + questionCardH / 2, scenario.text, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.04), 15, 24)}px`,
      color: '#ffffff',
      align: 'center',
      wordWrap: { width: questionCardW - 26, useAdvancedWrap: true },
    }).setOrigin(0.5);

    this.questionContainer.add([questionBg, questionText]);

    const answersTop = questionCardY + questionCardH + 16;
    const cardHeight = Phaser.Math.Clamp(Math.round(height * 0.13), 86, 130);
    const gap = 10;

    scenario.answers.forEach((answer, idx) => {
      const y = answersTop + idx * (cardHeight + gap);
      const option = this.createAnswerCard(answer, y, cardHeight);
      this.questionContainer?.add(option);
    });
  }

  private createAnswerCard(answer: ConcertAnswer, y: number, h: number): Phaser.GameObjects.Container {
    const width = this.cameras.main.width;
    const cardW = Math.min(width - 24, 720);
    const x = (width - cardW) / 2;

    const container = this.add.container(0, 0);

    const bg = this.add.graphics();
    bg.fillStyle(0x1e1429, 0.9);
    bg.fillRoundedRect(x, y, cardW, h, 12);
    bg.lineStyle(1.5, 0x8dd0ff, 0.55);
    bg.strokeRoundedRect(x, y, cardW, h, 12);

    const label = this.add.text(x + 14, y + h / 2, answer.text, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(h * 0.24), 14, 22)}px`,
      color: '#f8f5ff',
      wordWrap: { width: cardW - 28, useAdvancedWrap: true },
    }).setOrigin(0, 0.5);

    const zone = this.add.zone(x, y, cardW, h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      if (this.answeringLocked) {
        return;
      }
      bg.clear();
      bg.fillStyle(0x302041, 0.95);
      bg.fillRoundedRect(x, y, cardW, h, 12);
      bg.lineStyle(2, 0xffd166, 0.8);
      bg.strokeRoundedRect(x, y, cardW, h, 12);
    });

    zone.on('pointerout', () => {
      if (this.answeringLocked) {
        return;
      }
      bg.clear();
      bg.fillStyle(0x1e1429, 0.9);
      bg.fillRoundedRect(x, y, cardW, h, 12);
      bg.lineStyle(1.5, 0x8dd0ff, 0.55);
      bg.strokeRoundedRect(x, y, cardW, h, 12);
    });

    zone.on('pointerdown', () => {
      if (this.answeringLocked) {
        return;
      }
      this.answeringLocked = true;

      bg.clear();
      bg.fillStyle(0x1f3b2a, 0.92);
      bg.fillRoundedRect(x, y, cardW, h, 12);
      bg.lineStyle(2, 0x7cffcb, 0.9);
      bg.strokeRoundedRect(x, y, cardW, h, 12);

      this.applyEffects(answer.effects);
      this.time.delayedCall(180, () => {
        this.currentIndex += 1;
        this.answeringLocked = false;
        this.renderCurrentQuestion();
      });
    });

    container.add([bg, label, zone]);
    return container;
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

    const title = result.success ? 'КОНЦЕРТ УДАЛСЯ' : 'СЛОЖНЫЙ КОНЦЕРТ';
    UIFactory.createHeader(this, title, width);

    const panelW = Math.min(width - 22, 720);
    const panelH = Math.round(height * 0.62);
    const panelX = (width - panelW) / 2;
    const panelY = Math.round(height * 0.16);

    const bg = this.add.graphics();
    bg.fillStyle(0x0f0d17, 0.9);
    bg.fillRoundedRect(panelX, panelY, panelW, panelH, 16);
    bg.lineStyle(2, result.success ? 0x66ffbf : 0xff9aa2, 0.8);
    bg.strokeRoundedRect(panelX, panelY, panelW, panelH, 16);

    this.add.text(width / 2, panelY + 34, result.summary, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      align: 'center',
      wordWrap: { width: panelW - 26, useAdvancedWrap: true },
    }).setOrigin(0.5);

    const lines: string[] = [
      `Деньги: ${this.formatSigned(result.moneyDelta)} (чистыми)`,
      `Фанаты: ${this.formatSigned(result.fansDelta)}`,
      `Прослушивания: ${this.formatSigned(result.listensDelta)}`,
      `Популярность: ${this.formatSigned(result.popularityDelta)}`,
      `Стресс: ${this.formatSigned(result.stressDelta)} | Настроение: ${this.formatSigned(result.moodDelta)}`,
      `XP Харизмы: +${result.performanceExp}`,
    ];

    if (result.affectedTracks.length > 0) {
      lines.push(`Треки с бустом: ${result.affectedTracks.join(', ')}`);
    }

    const sampleNotes = [...this.notes.slice(0, 2), ...result.notes].slice(0, 4);
    sampleNotes.forEach((note) => lines.push(`• ${note}`));

    this.add.text(panelX + 14, panelY + 76, lines.join('\n'), {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#d4d9ff',
      lineSpacing: 5,
      wordWrap: { width: panelW - 28, useAdvancedWrap: true },
    });

    UIFactory.createCloseButton(this, width, height, result.dayEnded ? 'ДАЛЕЕ' : 'В ХАБ', () => {
      this.closeToHub(result.dayEnded);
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
