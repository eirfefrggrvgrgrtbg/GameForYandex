const fs = require('fs');
const path = require('path');

const targetPath = path.join(__dirname, 'src', 'panels', 'TrackBuilderPanel.ts');

const newContent = `import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import type { PlayerState } from '../core/PlayerState';
import { TrackComponents } from '../data/TrackConfig';
import { TrackManager } from '../core/TrackManager';
import { UIFactory } from '../ui/UIFactory';

type TrackBuildSkillKey = Exclude<keyof PlayerState['skills'], 'schoolStudy'>;

interface TrackDefinition {
  id: number;
  title: string;
  skillKey?: TrackBuildSkillKey;
  color: number;
  options: {
    label: string;
    cost: number;
    energyCost: number;
    baseQuality: number;
    desc: string;
    minSkillLevel?: number;
    isFeatCatalog?: boolean;
  }[];
}

const DAW_TRACKS: TrackDefinition[] = [
  {
    id: 0,
    title: 'ДОРОЖКА 1: БИТ',
    skillKey: 'beatmaking',
    color: 0xff3366,
    options: [
      { label: 'Сделать самому', cost: 0, energyCost: 11, baseQuality: 0, desc: 'Зависит от навыка битов.' },
      { label: 'Лизинг', cost: 25, energyCost: 3, baseQuality: 48, desc: 'Базовый бит.' },
      { label: 'Эксклюзив', cost: 100, energyCost: 3, baseQuality: 80, desc: 'Серьёзный звук.' },
    ]
  },
  {
    id: 1,
    title: 'ДОРОЖКА 2: ТЕКСТ',
    skillKey: 'text',
    color: 0x33ccff,
    options: [
      { label: 'Черновик сам', cost: 0, energyCost: 8, baseQuality: 0, desc: 'Зависит от навыка текста.' },
      { label: 'С референсами', cost: 18, energyCost: 11, baseQuality: 24, desc: 'Чуть стабильнее.' },
      { label: 'Гострайтер', cost: 85, energyCost: 3, baseQuality: 68, desc: 'Качественный текст.' },
    ]
  },
  {
    id: 2,
    title: 'ДОРОЖКА 3: ВОКАЛ',
    skillKey: 'flow',
    color: 0x66ff33,
    options: [
      { label: 'Домашний дубль', cost: 0, energyCost: 9, baseQuality: 0, desc: 'Зависит от навыка флоу.' },
      { label: 'Аренда будки', cost: 45, energyCost: 6, baseQuality: 60, desc: 'Чище звук.' },
      { label: 'Профи-студия', cost: 130, energyCost: 5, baseQuality: 84, desc: 'Топовый контроль.', minSkillLevel: 3 },
    ]
  },
  {
    id: 3,
    title: 'ДОРОЖКА 4: ФИТЫ (Опц.)',
    color: 0xaa33ff,
    options: [
      { label: 'Писать соло', cost: 0, energyCost: 0, baseQuality: 0, desc: 'Без гостя на треке.' },
      { label: 'Открыть каталог фитов', cost: 0, energyCost: 0, baseQuality: 0, desc: 'Выбрать 1 из 300 артистов.', isFeatCatalog: true },
    ]
  },
  {
    id: 4,
    title: 'ДОРОЖКА 5: СВЕДЕНИЕ',
    skillKey: 'mixing',
    color: 0xffcc00,
    options: [
      { label: 'Свести самому', cost: 0, energyCost: 10, baseQuality: 0, desc: 'Зависит от навыка сведения.' },
      { label: 'Онлайн мастеринг', cost: 30, energyCost: 2, baseQuality: 48, desc: 'Базовое качество.' },
      { label: 'Профи-инженер', cost: 110, energyCost: 0, baseQuality: 80, desc: 'Отличный звук.' },
    ]
  },
  {
    id: 5,
    title: 'ДОРОЖКА 6: ПРОМО',
    skillKey: 'promotion',
    color: 0xff5500,
    options: [
      { label: 'Органика', cost: 0, energyCost: 0, baseQuality: 15, desc: 'Только алгоритмы.' },
      { label: 'Промо руками', cost: 0, energyCost: 8, baseQuality: 35, desc: 'Посты и комьюнити.' },
      { label: 'Таргет-реклама', cost: 70, energyCost: 0, baseQuality: 62, desc: 'Платный охват.' },
      { label: 'Промо-агентство', cost: 190, energyCost: 0, baseQuality: 90, desc: 'Максимум показов.', minSkillLevel: 2 },
    ]
  }
];

export default class TrackBuilderPanel extends Phaser.Scene {
  private trackStates: { filled: boolean; optionIndex: number }[] = [];
  private mainLayout!: Phaser.GameObjects.Container;
  private popupLayer!: Phaser.GameObjects.Container;
  private trackNameDraft = '';

  constructor() {
    super('TrackBuilderPanel');
  }

  init() {
    // Only re-init if not already set or array sizes match to prevent reset bug on resume
    if (this.trackStates.length !== DAW_TRACKS.length) {
        this.trackStates = DAW_TRACKS.map(() => ({ filled: false, optionIndex: -1 }));
    }
    this.trackNameDraft = TrackManager.getInstance().generateTrackName();
  }

  private getStageCostMultiplier(stage: number): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const multipliers: Record<number, number> = { 1: 1, 2: 1.08, 3: 1.75, 4: 2.7, 5: 4.2 };
    return multipliers[stageLevel] ?? 4.2;
  }

  private getOptionCostForStage(baseCost: number, stage: number): number {
    if (baseCost <= 0) return 0;
    return Math.max(1, Math.round((baseCost * this.getStageCostMultiplier(stage)) / 5) * 5);
  }

  create() {
    const debt = GameStateManager.getInstance().getCreativeDebtSnapshot();
    if (debt.blocked) {
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        this.cameras.main.height - 95,
        'ТВОРЧЕСТВО ЗАБЛОКИРОВАНО',
        \`Погаси долг за жильё: $\${debt.debt}.\`,
        true,
      );
      this.time.delayedCall(800, () => this.closeToStudio());
      return;
    }

    this.mainLayout = this.add.container(0, 0);
    this.popupLayer = this.add.container(0, 0);
    this.popupLayer.setDepth(100);

    this.events.on('resume', this.renderDAW, this);

    this.renderDAW();
  }

  private renderDAW() {
    this.mainLayout.removeAll(true);
    
    const { width, height } = this.cameras.main;
    
    // Background DAW aesthetic
    this.mainLayout.add(this.add.rectangle(0, 0, width, height, 0x1a1c29).setOrigin(0));
    this.mainLayout.add(this.add.rectangle(width / 2, 0, width, 40, 0x222436).setOrigin(0.5, 0));
    
    const headerTitle = this.add.text(width / 2, 20, '🎛️ СТУДИЯ', {
      font: 'bold 16px monospace', color: '#ffb26b'
    }).setOrigin(0.5);
    this.mainLayout.add(headerTitle);

    // Tracks
    const startY = 70;
    const trackHeight = 35;
    const spacing = 42;
    const cw = Math.min(width - 30, 700);
    const cx = (width - cw) / 2;

    const feat = GameStateManager.getInstance().getSelectedFeat();

    DAW_TRACKS.forEach((def, index) => {
      const y = startY + index * spacing;
      const state = this.trackStates[index];

      // If Feat was selected via catalog, auto-fill track 4
      if (index === 3 && feat && !state.filled) {
         state.filled = true;
         state.optionIndex = 1; // "Выбрать из каталога"
      } else if (index === 3 && !feat && state.filled && state.optionIndex === 1) {
         // Feat was cleared? Reset to unfilled
         state.filled = false;
         state.optionIndex = -1;
      }

      // Track background
      const trackBg = this.add.rectangle(width / 2, y + trackHeight/2, cw, trackHeight, 0x0f1015)
        .setOrigin(0.5)
        .setStrokeStyle(1.5, 0x3a3d52);
      this.mainLayout.add(trackBg);

      // Track header label
      const trackLabelBg = this.add.rectangle(cx, y + trackHeight/2, Math.max(130, cw * 0.28), trackHeight, 0x2a2d44).setOrigin(0, 0.5);
      const trackLabel = this.add.text(cx + 8, y + trackHeight/2, def.title, {
        font: 'bold 11px Arial', color: '#ffffff', wordWrap: { width: cw * 0.28 - 10 }
      }).setOrigin(0, 0.5);
      
      this.mainLayout.add([trackLabelBg, trackLabel]);

      if (!state.filled) {
        // Empty state
        const placeholder = this.add.text(cx + (cw * 0.28) + 15, y + trackHeight/2, '➕ Нажми, чтобы добавить', {
          font: '13px Arial', color: '#555877'
        }).setOrigin(0, 0.5);
        this.mainLayout.add(placeholder);

        trackBg.setInteractive({ useHandCursor: true });
        trackBg.on('pointerdown', () => this.openTrackPopup(def, index));
        trackBg.on('pointerover', () => trackBg.setStrokeStyle(1.5, def.color));
        trackBg.on('pointerout', () => trackBg.setStrokeStyle(1.5, 0x3a3d52));
      } else {
        // Filled state - draw waveform
        const waveformW = cw * 0.72;
        const waveformX = cx + (cw * 0.28);
        const waveGraphics = this.add.graphics();
        waveGraphics.fillStyle(def.color, 0.15);
        waveGraphics.fillRect(waveformX, y, waveformW, trackHeight);
        
        waveGraphics.lineStyle(1.5, def.color, 0.8);
        for (let wx = waveformX + 10; wx < waveformX + waveformW - 10; wx += 6) {
          const wh = Phaser.Math.Between(5, trackHeight - 8);
          waveGraphics.moveTo(wx, y + trackHeight/2 - wh/2);
          waveGraphics.lineTo(wx, y + trackHeight/2 + wh/2);
        }
        this.mainLayout.add(waveGraphics);

        const option = def.options[state.optionIndex];
        let displayLabel = option.label;
        if (index === 3 && option.isFeatCatalog && feat) {
            displayLabel = \`Фит: \${feat.name}\`;
        }

        const selectedText = this.add.text(waveformX + 16, y + trackHeight/2, \`✔ \${displayLabel}\`, {
          font: 'bold 12px Arial', color: '#ffffff',
          backgroundColor: '#000000aa', padding: { x: 6, y: 3 }
        }).setOrigin(0, 0.5);
        this.mainLayout.add(selectedText);
        
        // Allowed to reset track to pick again
        trackBg.setInteractive({ useHandCursor: true });
        trackBg.on('pointerdown', () => {
           if (index === 3 && option.isFeatCatalog) {
               this.scene.pause();
               this.scene.launch('FeatPanel', { returnTo: 'TrackBuilderPanel' });
           } else {
               this.openTrackPopup(def, index); // Let them choose a different one
           }
        });
      }
    });

    const isAllFilled = this.trackStates.every(ts => ts.filled);

    // Render & Release Button
    const btnY = startY + DAW_TRACKS.length * spacing + 30;
    const releaseBtn = this.add.text(width / 2, btnY, isAllFilled ? '🚀 ВЫПУСТИТЬ ТРЕК' : 'ВЫПУСТИТЬ ТРЕК (Заполни все дорожки)', {
      font: 'bold 16px Arial',
      color: isAllFilled ? '#0b0b0b' : '#6f6f84',
      backgroundColor: isAllFilled ? '#ff8844' : '#2a2d44',
      padding: { x: 30, y: 12 }
    }).setOrigin(0.5);
    this.mainLayout.add(releaseBtn);

    if (isAllFilled) {
      releaseBtn.setInteractive({ useHandCursor: true });
      releaseBtn.on('pointerdown', () => this.promptForRelease());
    }

    // Cancel / Footer
    const cancel = this.add.text(20, height - 30, '← Отмена', {
      font: '14px Arial', color: '#ff5555'
    }).setInteractive({ useHandCursor: true });
    cancel.on('pointerdown', () => this.closeToStudio());
    this.mainLayout.add(cancel);
  }

  private openTrackPopup(def: TrackDefinition, index: number) {
    this.popupLayer.removeAll(true);
    this.mainLayout.setAlpha(0.2);

    const { width, height } = this.cameras.main;
    const gsm = GameStateManager.getInstance();
    const gState = gsm.getState();
    const stage = gState.stage;

    // Overlay BG
    const bg = this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0);
    this.popupLayer.add(bg);

    const popupW = Math.min(width - 30, 500);
    const popupH = Math.max(300, def.options.length * 85 + 80);
    const px = width / 2;
    const py = height / 2;

    const panel = this.add.rectangle(px, py, popupW, popupH, 0x141628)
      .setOrigin(0.5).setStrokeStyle(2, def.color);
    this.popupLayer.add(panel);

    const title = this.add.text(px, py - popupH/2 + 25, def.title, {
      font: 'bold 18px Arial', color: '#ffffff'
    }).setOrigin(0.5);
    this.popupLayer.add(title);

    const closeBtn = this.add.text(px + popupW/2 - 20, py - popupH/2 + 25, '✖', {
      font: '20px Arial', color: '#ff5555'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => this.closePopup());
    this.popupLayer.add(closeBtn);

    const cardYStart = py - popupH/2 + 75;
    const cardH = 75;
    
    // If they already paid for a track previously and they change it, we technically don't refund them right now.
    // To be nice, let's keep it simple: choosing just deducts cost.
    
    def.options.forEach((opt, optIndex) => {
      const scaledCost = this.getOptionCostForStage(opt.cost, stage);
      
      let blocker = '';
      if (gState.money < scaledCost) blocker = \`Нужно $\${scaledCost}\`;
      else if (gState.energy < opt.energyCost) blocker = \`Слабость (-\${opt.energyCost}⚡)\`;
      else if (opt.minSkillLevel && def.skillKey && gState.skills[def.skillKey].level < opt.minSkillLevel) {
        blocker = \`Нужен уровень \${opt.minSkillLevel}\`;
      }

      const cardY = cardYStart + optIndex * (cardH + 10);
      const isLocked = blocker !== '';

      const cardBg = this.add.rectangle(px, cardY, popupW - 30, cardH, isLocked ? 0x222222 : 0x1e213a)
        .setOrigin(0.5).setStrokeStyle(1.5, isLocked ? 0x333333 : 0x4a4e76);
      
      const labelText = this.add.text(px - (popupW/2) + 30, cardY - 18, opt.label, {
        font: 'bold 15px Arial', color: isLocked ? '#666666' : '#ffffff'
      });
      const descText = this.add.text(px - (popupW/2) + 30, cardY + 5, opt.desc, {
        font: '12px Arial', color: isLocked ? '#555555' : '#aab0d4'
      });
      
      const costText = this.add.text(px + (popupW/2) - 30, cardY, 
        (scaledCost > 0 ? \`-\$\${scaledCost} \` : 'Бесплатно ') +
        (opt.energyCost > 0 ? \`|-\${opt.energyCost}⚡\` : ''), {
        font: 'bold 14px monospace', color: isLocked ? '#666666' : '#ffb26b'
      }).setOrigin(1, 0.5);

      this.popupLayer.add([cardBg, labelText, descText, costText]);

      if (isLocked) {
        const lockText = this.add.text(px + (popupW/2) - 30, cardY + 22, blocker, {
          font: '12px Arial', color: '#ff5555'
        }).setOrigin(1, 0.5);
        this.popupLayer.add(lockText);
      } else {
        cardBg.setInteractive({ useHandCursor: true });
        cardBg.on('pointerover', () => cardBg.setStrokeStyle(1.5, def.color));
        cardBg.on('pointerout', () => cardBg.setStrokeStyle(1.5, 0x4a4e76));
        cardBg.on('pointerdown', () => this.selectOption(index, optIndex, opt, scaledCost));
      }
    });
  }

  private closePopup() {
    this.popupLayer.removeAll(true);
    this.mainLayout.setAlpha(1);
  }

  private selectOption(trackIndex: number, optionIndex: number, opt: any, scaledCost: number) {
    if (opt.isFeatCatalog) {
       this.closePopup();
       this.trackStates[trackIndex] = { filled: true, optionIndex };
       this.scene.pause();
       this.scene.launch('FeatPanel', { returnTo: 'TrackBuilderPanel' });
       return;
    }

    const gsm = GameStateManager.getInstance();
    
    // Clear feat if track 4 is "Писать соло"
    if (trackIndex === 3 && !opt.isFeatCatalog) {
       gsm.clearSelectedFeat();
    }

    const dayEnded = gsm.applyActionEffects(opt.energyCost, { money: -scaledCost });
    
    if (dayEnded) {
      this.scene.stop();
      return;
    }

    this.trackStates[trackIndex] = { filled: true, optionIndex };
    this.closePopup();
    this.renderDAW();
  }

  private promptForRelease() {
    const feat = GameStateManager.getInstance().getSelectedFeat();
    const featCost = feat ? feat.fee : 0;
    
    if (GameStateManager.getInstance().getState().money < featCost) {
       UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, 50, 'ОШИБКА', \`Не хватает $\${featCost} для оплаты фита!\`, true);
       return;
    }

    const typed = window.prompt('🔥 НАЗВАНИЕ НОВОГО ТРЕКА 🔥', this.trackNameDraft);
    if (!typed || typed.trim().length === 0) return;
    
    this.trackNameDraft = typed.replace(/\\s+/g, ' ').trim().slice(0, 30);
    this.executeRelease();
  }

  private getSetupBonusForSkill(skillKey?: TrackBuildSkillKey): number {
    if (!skillKey) return 0;
    const setupBonuses = GameStateManager.getInstance().getSetupBonuses();
    return setupBonuses[skillKey] ?? 0;
  }

  private scoreFromTrack(trackIndex: number, gState: ReturnType<typeof GameStateManager.prototype.getState>): number {
    const def = DAW_TRACKS[trackIndex];
    const option = def.options[this.trackStates[trackIndex].optionIndex];
    if (!def.skillKey) return 0;

    const baseSkillLevel = gState.skills[def.skillKey].level;
    const setupBonus = this.getSetupBonusForSkill(def.skillKey);
    const effectiveSkill = baseSkillLevel + setupBonus;

    const base = option.baseQuality > 0 ? option.baseQuality : 18;
    const skillMultiplier = option.baseQuality > 0 ? 1.9 : 6.8;
    const variance = Phaser.Math.Between(-6, 10);
    const value = Math.round(base + effectiveSkill * skillMultiplier + variance);
    return Phaser.Math.Clamp(value, 1, 100);
  }

  private scorePromo(trackIndex: number, gState: ReturnType<typeof GameStateManager.prototype.getState>): number {
    const def = DAW_TRACKS[trackIndex];
    const option = def.options[this.trackStates[trackIndex].optionIndex];
    const setupBonuses = GameStateManager.getInstance().getSetupBonuses();
    const promoSkill = gState.skills.promotion.level + (setupBonuses.promotion ?? 0);
    const variance = Phaser.Math.Between(-5, 8);
    const value = Math.round(option.baseQuality + promoSkill * 3.2 + variance);
    return Phaser.Math.Clamp(value, 5, 100);
  }

  private executeRelease() {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const selectedFeat = gsm.getSelectedFeat();
    
    if (selectedFeat && selectedFeat.fee > 0) {
        gsm.applyActionEffects(0, { money: -selectedFeat.fee });
    }

    const featQualityBonus = selectedFeat?.qualityBonus ?? 0;
    const featPromoBonus = selectedFeat?.promoBonus ?? 0;

    // track index: 0=Beat, 1=Lyrics, 2=Vocals, 4=Mixing, 5=Promo
    const calculatedPromo = this.scorePromo(5, state);

    const components: TrackComponents = {
      beatQuality: Phaser.Math.Clamp(this.scoreFromTrack(0, state) + Math.round(featQualityBonus * 0.8), 1, 100),
      lyricsQuality: Phaser.Math.Clamp(this.scoreFromTrack(1, state) + featQualityBonus, 1, 100),
      recordingQuality: Phaser.Math.Clamp(this.scoreFromTrack(2, state) + Math.round(featQualityBonus * 0.6), 1, 100),
      mixingQuality: Phaser.Math.Clamp(this.scoreFromTrack(4, state) + Math.round(featQualityBonus * 0.55), 1, 100),
      promoScore: Phaser.Math.Clamp(calculatedPromo + featPromoBonus, 5, 100),
      hasFeature: !!selectedFeat,
      hasClip: false,
    };

    const skillLevels = {
      text: state.skills.text.level,
      beatmaking: state.skills.beatmaking.level,
      flow: state.skills.flow.level,
      mixing: state.skills.mixing.level,
      promotion: state.skills.promotion.level,
    };

    const setupBonuses = gsm.getSetupBonuses();
    const { track, dropViews, reviewDueDay } = TrackManager.getInstance().releaseTrack(
      this.trackNameDraft,
      state.day,
      components,
      skillLevels,
      state.popularity,
      state.stage,
      state.premiumUpgrades.musicloudPro,
      setupBonuses,
    );

    gsm.incrementReleases();

    const live = gsm.getState();
    live.mood = Math.min(100, live.mood + 2);
    if (selectedFeat) {
      live.fans = Math.max(0, live.fans + selectedFeat.fanBoost);
      live.popularity = Math.min(100, live.popularity + 1);
      gsm.clearSelectedFeat();
    }
    gsm.save();

    this.scene.stop();
    this.events.off('resume', this.renderDAW, this);
    this.scene.launch('TrackReleasePanel', { track, dropViews, reviewDueDay });
  }

  private closeToStudio() {
    this.scene.stop();
    this.events.off('resume', this.renderDAW, this);
    this.scene.launch('StudioPanel');
  }
}
`

fs.writeFileSync(targetPath, newContent, 'utf8');
console.log('patched TrackBuilderPanel');
