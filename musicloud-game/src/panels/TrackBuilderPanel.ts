/**
 * TrackBuilderPanel — 6-step wizard for creating a track.
 * Steps: Lyrics → Beat → Recording → Mixing → Promo → Extras (feature, clip)
 */
import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { TrackComponents } from '../data/TrackConfig';
import { TrackManager } from '../core/TrackManager';

interface StepOption {
  label: string;
  cost: number;
  quality: number;
  energyCost: number;
  desc: string;
}

const STEPS: {
  title: string;
  skill: string;
  icon: string;
  options: StepOption[];
}[] = [
  {
    title: 'ТЕКСТ',
    skill: 'text',
    icon: '✍️',
    options: [
      { label: 'Сам пишу', cost: 0,   quality: 0,  energyCost: 20, desc: 'Качество от уровня скилла "Текст"' },
      { label: 'Аутсорс (дешёвый)', cost: 30, quality: 45, energyCost: 5, desc: 'Стабильное среднее качество' },
      { label: 'Профи-автор', cost: 100, quality: 75, energyCost: 5, desc: 'Высокое качество, дорого' },
    ],
  },
  {
    title: 'БИТ',
    skill: 'beatmaking',
    icon: '🎹',
    options: [
      { label: 'Самодельный', cost: 0,  quality: 0,  energyCost: 25, desc: 'Качество от скилла "Биты"' },
      { label: 'Купить бит (дешёвый)', cost: 20, quality: 40, energyCost: 5, desc: 'Простой лупхоп бит' },
      { label: 'Купить хит-бит', cost: 80, quality: 70, energyCost: 5, desc: 'Крутой минус, дорого' },
    ],
  },
  {
    title: 'ЗАПИСЬ',
    skill: '',
    icon: '🎤',
    options: [
      { label: 'Дома (телефон)', cost: 0,  quality: 30, energyCost: 15, desc: 'Бесплатно, но слышно кухню' },
      { label: 'Дома (норм микр.)', cost: 0, quality: 55, energyCost: 15, desc: 'Требует наличия микрофона' },
      { label: 'В профи-студии', cost: 60, quality: 85, energyCost: 10, desc: 'Идеальное звучание' },
    ],
  },
  {
    title: 'СВЕДЕНИЕ',
    skill: 'mixing',
    icon: '🎚️',
    options: [
      { label: 'Сам свожу', cost: 0,  quality: 0,  energyCost: 20, desc: 'Качество от скилла "Сведение"' },
      { label: 'Онлайн-сервис', cost: 15, quality: 45, energyCost: 0, desc: 'Быстро и достаточно' },
      { label: 'Профи-звукорежиссёр', cost: 90, quality: 80, energyCost: 0, desc: 'Лучшее качество сведения' },
    ],
  },
  {
    title: 'ПРОМОУШН',
    skill: 'promotion',
    icon: '📣',
    options: [
      { label: 'Без рекламы', cost: 0,   quality: 10, energyCost: 0,  desc: 'Только органика' },
      { label: 'Соцсети сам', cost: 0,   quality: 30, energyCost: 20, desc: 'Лично постишь и продвигаешь' },
      { label: 'Платная реклама', cost: 50, quality: 60, energyCost: 0, desc: 'Хороший охват' },
      { label: 'Массовое промо', cost: 150, quality: 90, energyCost: 0, desc: 'Максимальный разгон' },
    ],
  },
];

export default class TrackBuilderPanel extends Phaser.Scene {
  private step = 0;
  private choices: number[] = [];   // option index per step
  private hasFeature = false;
  private hasClip = false;

  get totalCost(): number {
    let cost = this.choices.reduce((acc: number, optIdx: number, stepIdx: number) => acc + STEPS[stepIdx].options[optIdx].cost, 0);
    if (this.hasFeature) cost += 40;
    if (this.hasClip) cost += 60;
    return cost;
  }

  get totalEnergy(): number {
    return this.choices.reduce((acc: number, optIdx: number, stepIdx: number) => acc + STEPS[stepIdx].options[optIdx].energyCost, 0);
  }

  constructor() {
    super('TrackBuilderPanel');
  }

  init() {
    this.step = 0;
    this.choices = [];
    this.hasFeature = false;
    this.hasClip = false;
  }

  create() {
    this.renderStep();
  }

  private renderStep() {
    this.children.removeAll(true);

    const { width, height } = this.cameras.main;
    const state = GameStateManager.getInstance().getState();

    // Background
    this.add.rectangle(0, 0, width, height, 0x000000, 0.9).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0xff8844).setOrigin(0.5, 0);

    // Header
    this.add.text(width / 2, 18, '🎵 СОЗДАНИЕ ТРЕКА', {
      font: 'bold 18px Arial', color: '#ff8844'
    }).setOrigin(0.5);

    // Step progress dots
    const totalSteps = STEPS.length + 1; // +1 for extras
    for (let i = 0; i < totalSteps; i++) {
      const done = i < this.step;
      const active = i === this.step;
      const c = done ? 0x00ff88 : active ? 0xff8844 : 0x333355;
      this.add.circle(width / 2 - (totalSteps - 1) * 18 + i * 36, 44, 8, c);
    }

    if (this.step < STEPS.length) {
      this.renderChoiceStep(width, height, state);
    } else {
      this.renderExtrasStep(width, height, state);
    }

    // Cost tracker at bottom
    this.add.rectangle(width / 2, height - 28, width, 36, 0x111122).setOrigin(0.5);
    this.add.text(width / 2, height - 28,
      `Бюджет: -$${this.totalCost} / Энергия: -${this.totalEnergy}⚡ | Деньги: $${state.money} | Энергия: ${state.energy}`,
      { font: '11px monospace', color: '#aaa' }
    ).setOrigin(0.5);
  }

  private renderChoiceStep(width: number, height: number, state: ReturnType<typeof GameStateManager.prototype.getState>) {
    const stepData = STEPS[this.step];
    const skill = stepData.skill ? state.skills[stepData.skill as keyof typeof state.skills] : null;

    // Step title
    this.add.text(width / 2, 66, `ШАГ ${this.step + 1}: ${stepData.icon} ${stepData.title}`, {
      font: 'bold 20px Arial', color: '#fff'
    }).setOrigin(0.5);

    if (skill) {
      this.add.text(width / 2, 90, `Твой скилл: Ур. ${skill.level}`, {
        font: '13px Arial', color: '#8888cc'
      }).setOrigin(0.5);
    }

    const startY = 120;
    const rowH = 105;

    stepData.options.forEach((opt, i) => {
      const y = startY + i * rowH;
      const canAfford = state.money >= opt.cost + this.totalCost;
      const canEnergy = state.energy >= opt.energyCost + this.totalEnergy;
      const canDo = canAfford && canEnergy;

      // Option bg
      const bg = this.add.rectangle(width / 2, y + 40, width - 20, rowH - 8, canDo ? 0x1a1a2e : 0x111111)
        .setOrigin(0.5)
        .setStrokeStyle(2, canDo ? 0x445566 : 0x222222);

      // Label
      this.add.text(18, y + 10, opt.label, {
        font: `bold 15px Arial`, color: canDo ? '#ffffff' : '#445544'
      });

      // Quality star or skill
      const qualDisplay = opt.quality === 0 && stepData.skill
        ? `★ Зависит от скилла (Ур.${skill?.level ?? '?'})`
        : `★ Качество: ${opt.quality}`;
      this.add.text(18, y + 32, qualDisplay, {
        font: '12px Arial', color: canDo ? '#aaffaa' : '#335533'
      });

      // Description
      this.add.text(18, y + 52, opt.desc, {
        font: '11px Arial', color: canDo ? '#888' : '#444'
      });

      // Cost badge
      const costStr = opt.cost > 0 ? `-$${opt.cost}` : 'Бесплатно';
      const energyStr = opt.energyCost > 0 ? ` | -${opt.energyCost}⚡` : '';
      this.add.text(width - 18, y + 10, costStr + energyStr, {
        font: '12px Arial', color: canDo ? '#ffcc44' : '#555533'
      }).setOrigin(1, 0);

      if (canDo) {
        bg.setInteractive();
        bg.on('pointerover', () => bg.setStrokeStyle(2, 0xff8844));
        bg.on('pointerout', () => bg.setStrokeStyle(2, 0x445566));
        bg.on('pointerdown', () => this.selectOption(i));
      }
    });

    // Cancel & Back
    const cancelY = height - 50;
    
    if (this.step > 0) {
      const back = this.add.text(20, cancelY, '← Назад', {
        font: '14px Arial', color: '#aaa'
      }).setInteractive();
      back.on('pointerdown', () => {
        this.step--;
        this.choices.pop();
        this.renderStep();
      });
      
      const cancel = this.add.text(width / 2, cancelY, 'Отмена', {
        font: '14px Arial', color: '#ff4444'
      }).setOrigin(0.5, 0).setInteractive();
      cancel.on('pointerdown', () => {
        this.scene.stop();
        this.scene.resume('HubScene');
      });
    } else {
      const cancel = this.add.text(20, cancelY, '← Отмена', {
        font: '14px Arial', color: '#ff4444'
      }).setInteractive();
      cancel.on('pointerdown', () => {
        this.scene.stop();
        this.scene.resume('HubScene');
      });
    }
  }

  private renderExtrasStep(width: number, height: number, state: ReturnType<typeof GameStateManager.prototype.getState>) {
    this.add.text(width / 2, 66, 'ШАГ 6: 🌟 ДОПОЛНЕНИЯ', {
      font: 'bold 20px Arial', color: '#fff'
    }).setOrigin(0.5);
    this.add.text(width / 2, 90, 'Необязательно, но помогает', {
      font: '13px Arial', color: '#888'
    }).setOrigin(0.5);

    const makeToggle = (label: string, cost: number, desc: string, yPos: number, active: boolean, onToggle: () => void) => {
      const bg = this.add.rectangle(width / 2, yPos + 45, width - 20, 90, active ? 0x1a2a1a : 0x1a1a1a)
        .setOrigin(0.5).setStrokeStyle(2, active ? 0x00ff88 : 0x444444).setInteractive();
      this.add.text(18, yPos + 14, label, { font: 'bold 15px Arial', color: active ? '#00ff88' : '#fff' });
      this.add.text(18, yPos + 36, desc, { font: '12px Arial', color: '#777' });
      this.add.text(width - 18, yPos + 14, `-$${cost}`, { font: '13px Arial', color: '#ffcc44' }).setOrigin(1, 0);
      this.add.text(width - 18, yPos + 58, active ? '✅ ВКЛ' : '⬜ ВЫКЛ', {
        font: 'bold 13px Arial', color: active ? '#00ff88' : '#666'
      }).setOrigin(1, 0);
      bg.on('pointerdown', () => {
        const extraCost = label.includes('артист') ? 40 : 60;
        if (!active && state.money < this.totalCost + extraCost) return;
        onToggle();
        this.renderStep(); // re-render
      });
    };

    makeToggle('🎙️ Приглашённый артист', 40, 'Буст качества. Его фанаты тоже услышат.', 120, this.hasFeature, () => {
      this.hasFeature = !this.hasFeature;
    });

    makeToggle('🎬 Видеоклип', 60, '+25% просмотров при размещении.', 235, this.hasClip, () => {
      this.hasClip = !this.hasClip;
    });

    // Release button
    const relBtn = this.add.text(width / 2, 380, '🚀 ВЫПУСТИТЬ ТРЕК', {
      font: 'bold 20px Arial', color: '#000',
      backgroundColor: '#ff8844',
      padding: { x: 30, y: 16 }
    }).setOrigin(0.5).setInteractive();
    relBtn.on('pointerdown', () => this.releaseTrack());

    // Back
    const back = this.add.text(20, height - 50, '← Назад', {
      font: '14px Arial', color: '#aaa'
    }).setInteractive();
    back.on('pointerdown', () => {
      this.step--;
      this.choices.pop();
      this.renderStep();
    });

    const cancel = this.add.text(width - 20, height - 50, 'Отмена', {
      font: '14px Arial', color: '#ff4444'
    }).setOrigin(1, 0).setInteractive();
    cancel.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }

  private selectOption(idx: number) {
    this.choices.push(idx);
    this.step++;
    this.renderStep();
  }

  private releaseTrack() {
    const state = GameStateManager.getInstance().getState();
    const gsm = GameStateManager.getInstance();
    const tm = TrackManager.getInstance();

    // Deduct costs
    gsm.applyActionEffects(this.totalEnergy, { money: -this.totalCost });

    // Build component object
    const buildQuality = (stepIdx: number): number => {
      const stepData = STEPS[stepIdx];
      const optIdx = this.choices[stepIdx];
      const opt = stepData.options[optIdx];
      if (opt.quality > 0) return opt.quality;
      // Skill-based
      const skill = stepData.skill ? state.skills[stepData.skill as keyof typeof state.skills] : null;
      const level = skill?.level ?? 1;
      return Math.min(100, level * 5 + 20 + Math.random() * 15);
    };

    const components: TrackComponents = {
      lyricsQuality: buildQuality(0),
      beatQuality: buildQuality(1),
      recordingQuality: buildQuality(2),
      mixingQuality: buildQuality(3),
      promoScore: buildQuality(4),
      hasFeature: this.hasFeature,
      hasClip: this.hasClip,
    };

    const skillLevels = {
      text: state.skills.text.level,
      beatmaking: state.skills.beatmaking.level,
      mixing: state.skills.mixing.level,
    };

    const trackName = tm.generateTrackName();
    const { track, result } = tm.releaseTrack(
      trackName, state.day, components, skillLevels, state.popularity
    );

    // Apply result to game state
    gsm.applyActionEffects(0, {
      mood: Math.max(-20, Math.min(20, result.moodBoost)),
      money: result.revenue,
    });
    gsm.addFans(result.fanGain);
    gsm.addPopularity(result.popularityGain);

    // Launch result screen
    this.scene.stop();
    this.scene.launch('TrackReleasePanel', { track, result });
  }
}
