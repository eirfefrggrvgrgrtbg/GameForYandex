import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { TrackManager } from '../core/TrackManager';
import { ActionsConfig } from '../data/ActionsConfig';
import { StageProgression } from '../logic/StageProgression';
import { UIFactory } from '../ui/UIFactory';
import { CutsceneManager } from '../narrative/CutsceneManager';

type TabKey = 'home' | 'music' | 'work' | 'career' | 'skills';

export default class HubScene extends Phaser.Scene {
  private currentTab: TabKey = 'home';
  private resizeBound = false;
  private navHeight = 72;
  
  // Text elements
  private TopPhaseStageText!: Phaser.GameObjects.Text;
  private moneyText!: Phaser.GameObjects.Text;
  private energyText!: Phaser.GameObjects.Text;
  private moodText!: Phaser.GameObjects.Text;
  private fansText!: Phaser.GameObjects.Text;
  private popText!: Phaser.GameObjects.Text;
  private studyText!: Phaser.GameObjects.Text;

  private messageText!: Phaser.GameObjects.Text;

  // Containers
  private cardsContainer!: Phaser.GameObjects.Container;
  private navContainer!: Phaser.GameObjects.Container;

  constructor() {
    super('HubScene');
  }

  init(data: { tab?: TabKey } = {}) {
    this.currentTab = data.tab ?? this.currentTab;
    this.resizeBound = false;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    this.navHeight = Phaser.Math.Clamp(Math.round(height * 0.11), 72, 110);

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off('resize', this.handleResize, this);
        this.resizeBound = false;
      });
    }

    this.createAtmosphere(width, height);
    const hudBottomY = this.createHUD(width, height);
    this.createPremiumShopButton(width);
    
    this.cardsContainer = this.add.container(0, hudBottomY + Math.round(height * 0.02));
    this.navContainer = this.add.container(0, height - this.navHeight);

    this.createBottomNav(width, this.navHeight);

    // Initial state event bus
    const mgr = GameStateManager.getInstance();
    
    mgr.onDayEnd = () => {
      if (mgr.checkEndingConditions()) {
        this.scene.stop();
        this.scene.start('EndingScene');
        return;
      }
      this.scene.pause();
      this.scene.launch('EndOfDayPanel');
    };

    mgr.onStageUp = (stageInfo) => {
      const now = mgr.getState();
      const avgSkill = (
        now.skills.text.level +
        now.skills.flow.level +
        now.skills.beatmaking.level +
        now.skills.mixing.level +
        now.skills.promotion.level
      ) / 5;

      this.scene.pause();
      this.scene.launch('StoryOverlayScene', {
        title: `ФАЗА ${stageInfo.level}: ${stageInfo.nameRu}`,
        lines: [
          stageInfo.description,
          `Фанаты: ${now.fans} | Популярность: ${now.popularity}% | Средний скилл: ${avgSkill.toFixed(1)}`,
          `Открыто: ${stageInfo.newUnlocks.slice(0, 2).join(', ')}`,
          'Город становится тесным. Пора играть по-взрослому.',
        ],
        resumeScene: 'HubScene',
      });
    };

    mgr.onEndingTriggered = () => {
      this.scene.stop();
      this.scene.start('EndingScene');
    };

    this.events.on('resume', () => {
      this.updateAll();
      const hasPendingEvent = this.checkForPendingEvent();
      if (!hasPendingEvent) {
        const hasAdminMessage = this.checkForAdminMessage();
        if (!hasAdminMessage) {
          this.showPremiumNotifications();
          this.checkForTrackReviews();
        }
      }
    });
    this.events.on('wake', () => {
      this.updateAll();
      const hasPendingEvent = this.checkForPendingEvent();
      if (!hasPendingEvent) {
        const hasAdminMessage = this.checkForAdminMessage();
        if (!hasAdminMessage) {
          this.showPremiumNotifications();
          this.checkForTrackReviews();
        }
      }
    });
    
    this.updateAll();
    const hasPendingEvent = this.checkForPendingEvent();
    if (!hasPendingEvent) {
      const hasAdminMessage = this.checkForAdminMessage();
      if (!hasAdminMessage) {
        this.showPremiumNotifications();
        this.checkForTrackReviews();
      }
    }
  }

  private handleResize() {
    this.scene.restart({ tab: this.currentTab });
  }

  private createAtmosphere(width: number, height: number) {
    // Basic stylized background layer
    this.add.image(width / 2, height / 2, 'hub_bg').setDisplaySize(height, height);
    this.add.rectangle(0, 0, width, height, 0x080411, 0.75).setOrigin(0);

    // Accent glow behind cards
    const glow = this.add.graphics();
    glow.fillStyle(0x7b2cbf, 0.1);
    glow.fillCircle(width / 2, height / 2, 200);
  }

  private createHUD(width: number, height: number): number {
    const panelX = Math.round(width * 0.02);
    const panelW = width - panelX * 2;
    const panelY = Math.round(height * 0.015);
    const panelH = Phaser.Math.Clamp(Math.round(height * 0.2), 124, 190);

    const bg = this.add.graphics();
    bg.fillStyle(0x1a1525, 0.9);
    bg.fillRoundedRect(panelX, panelY, panelW, panelH, 12);
    bg.lineStyle(2, 0x9d4edd, 0.5);
    bg.strokeRoundedRect(panelX, panelY, panelW, panelH, 12);

    const titleY = panelY + Math.round(panelH * 0.12);
    const leftX = panelX + Math.round(panelW * 0.04);
    const rightX = panelX + Math.round(panelW * 0.53);
    const row1Y = panelY + Math.round(panelH * 0.34);
    const row2Y = panelY + Math.round(panelH * 0.5);
    const row3Y = panelY + Math.round(panelH * 0.66);

    this.TopPhaseStageText = this.add.text(width / 2, titleY, '', {
      fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.02), 13, 21)}px`, color: '#e0aaff', fontStyle: 'bold'
    }).setOrigin(0.5);

    const style = {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.018), 12, 18)}px`,
      color: '#fff',
    };
    
    this.moneyText = this.add.text(leftX, row1Y, '', style);
    this.energyText = this.add.text(leftX, row2Y, '', style);
    this.studyText = this.add.text(leftX, row3Y, '', style);

    this.moodText = this.add.text(rightX, row1Y, '', style);
    this.fansText = this.add.text(rightX, row2Y, '', style);
    this.popText = this.add.text(rightX, row3Y, '', style);

    this.messageText = this.add.text(width / 2, panelY + panelH - Math.round(panelH * 0.12), '', {
      fontFamily: 'Arial', fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.015), 10, 14)}px`, color: '#ffaaaa', fontStyle: 'bold'
    }).setOrigin(0.5);

    return panelY + panelH;
  }

  private createPremiumShopButton(width: number) {
    const chipFontSize = Phaser.Math.Clamp(Math.round(width * 0.022), 10, 13);
    const chipPadX = Phaser.Math.Clamp(Math.round(width * 0.014), 8, 12);
    const chipPadY = 6;

    const journalChip = this.add.text(width - 16, 14, '📜 ЖУРНАЛ', {
      fontFamily: 'Arial',
      fontSize: `${chipFontSize}px`,
      color: '#c9d2ff',
      backgroundColor: '#22314f',
      padding: { x: chipPadX, y: chipPadY },
    }).setOrigin(1, 0).setDepth(20).setInteractive({ useHandCursor: true });

    const shopChip = this.add.text(width - 16, 46, '🛒 МАГАЗИН', {
      fontFamily: 'Arial',
      fontSize: `${chipFontSize}px`,
      color: '#ffe08a',
      backgroundColor: '#3a0ca3',
      padding: { x: chipPadX, y: chipPadY },
    }).setOrigin(1, 0).setDepth(20).setInteractive({ useHandCursor: true });

    journalChip.on('pointerover', () => journalChip.setBackgroundColor('#2d4268'));
    journalChip.on('pointerout', () => journalChip.setBackgroundColor('#22314f'));
    journalChip.on('pointerdown', () => this.launchPanel('EventHistoryPanel'));

    shopChip.on('pointerover', () => shopChip.setBackgroundColor('#5a189a'));
    shopChip.on('pointerout', () => shopChip.setBackgroundColor('#3a0ca3'));
    shopChip.on('pointerdown', () => this.launchPanel('PremiumShopPanel'));
  }

  private updateAll() {
    this.updateHUDText();
    this.rebuildCards();
  }

  private updateHUDText() {
    const state = GameStateManager.getInstance().getState();
    const phaseRu = state.phase === 'Morning' ? 'Утро' : (state.phase === 'Day' ? 'День' : 'Вечер');
    
    const stageName = StageProgression.getStageName(state.fans);
    this.TopPhaseStageText.setText(`ДЕНЬ ${state.day} | ${phaseRu.toUpperCase()} | ${stageName.toUpperCase()}`);
    
    const debtPart = state.livingCostDebt > 0 ? ` | ДОЛГ $${state.livingCostDebt}` : '';
    this.moneyText.setText(`💵 $${state.money}${debtPart}`);
    this.energyText.setText(`⚡ ${state.energy}/100`);
    this.studyText.setText(`📚 ${state.studyReadiness}%`);

    this.moodText.setText(`😊 ${state.mood}% | 😰 ${state.stress}%`);
    
    let fDisplay = state.fans.toString();
    if (state.fans > 1000) fDisplay = (state.fans / 1000).toFixed(1) + 'K';
    this.fansText.setText(`👥 ${fDisplay}`);
    this.popText.setText(`🌟 ${state.popularity}%`);

    if (state.creativeDebtLock && state.livingCostDebt > 0) {
      this.messageText.setText(`⚠ Оплати жильё ($${state.livingCostDebt}), иначе запись треков заблокирована.`);
    } else if (this.messageText.text.startsWith('⚠ Оплати жильё')) {
      this.messageText.setText('');
    }
  }

  private createBottomNav(width: number, navHeight: number) {
    const bg = this.add.graphics();
    bg.fillStyle(0x1a1525, 1);
    bg.fillRect(0, 0, width, navHeight);
    this.navContainer.add(bg);

    const tabs = [
      { key: 'home', icon: '🏠', label: 'Дом' },
      { key: 'music', icon: '🎵', label: 'Музыка' },
      { key: 'work', icon: '💼', label: 'Работа' },
      { key: 'career', icon: '⭐', label: 'Карьера' },
      { key: 'skills', icon: '🎓', label: 'Навыки' }
    ];

    const tabWidth = width / tabs.length;

    tabs.forEach((tab, i) => {
      const centerX = i * tabWidth + tabWidth / 2;
      
      const iconTxt = this.add.text(centerX, Math.round(navHeight * 0.3), tab.icon, { fontSize: `${Phaser.Math.Clamp(Math.round(navHeight * 0.27), 16, 28)}px` }).setOrigin(0.5);
      const labelTxt = this.add.text(centerX, Math.round(navHeight * 0.66), tab.label, { 
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: `${Phaser.Math.Clamp(Math.round(navHeight * 0.15), 10, 14)}px`, color: '#a39bc5' 
      }).setOrigin(0.5);

      const zone = this.add.zone(centerX, navHeight / 2, tabWidth, navHeight).setInteractive({ useHandCursor: true });
      
      const marker = this.add.graphics();
      marker.fillStyle(0x9d4edd, 1);
      marker.fillRect(i * tabWidth, 0, tabWidth, Math.max(3, Math.round(navHeight * 0.05)));
      marker.setVisible(this.currentTab === tab.key);

      zone.on('pointerdown', () => {
        this.currentTab = tab.key as TabKey;
        this.navContainer.getAll().forEach(child => {
          if (child instanceof Phaser.GameObjects.Graphics && child !== bg) {
            child.setVisible(false);
          }
          if (child instanceof Phaser.GameObjects.Text && child.style.fontSize === '10px') {
             child.setColor('#a39bc5');
          }
        });
        marker.setVisible(true);
        labelTxt.setColor('#ffffff');
        this.rebuildCards();
      });

      this.navContainer.add([iconTxt, labelTxt, zone, marker]);
      
      if (this.currentTab === tab.key) {
        labelTxt.setColor('#ffffff');
      }
    });

    const border = this.add.graphics();
    border.lineStyle(1, 0x3a0ca3, 1);
    border.moveTo(0, 0);
    border.lineTo(width, 0);
    border.strokePath();
    this.navContainer.add(border);
  }

  private rebuildCards() {
    this.cardsContainer.removeAll(true);
    const width = this.cameras.main.width;
    
    const state = GameStateManager.getInstance().getState();
    const gsm = GameStateManager.getInstance();
    const level = StageProgression.getStageLevel(state.fans);

    type CardDef = {
      title: string;
      sub: string;
      icon: string;
      action: () => void;
      allowedPhases?: string[];
      disabledReason?: string;
    };
    const cards: CardDef[] = [];

    if (this.currentTab === 'home') {
      if (state.stage === 1) {
        cards.push({
          title: 'Засесть за Учебу',
          sub: 'Качает школьный навык и готовность к экзаменам.',
          icon: '📚',
          allowedPhases: ['Morning', 'Day', 'Evening'],
          disabledReason: this.getActionUnavailableReason('do_homework', state),
          action: () => this.tryExecuteAction('do_homework'),
        });
      }
      cards.push({
        title: 'Сон и отдых', sub: 'Пропустить текущую фазу и восстановиться', icon: '🛌',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => {
          const current = gsm.getState();
          current.energy = Math.min(100, current.energy + 28);
          current.mood = Math.min(100, current.mood + 6);
          current.stress = Math.max(0, current.stress - 8);
          gsm.save();
          this.messageText.setText('😴 Ты отдохнул и перешёл к следующей фазе.');
          gsm.advancePhase();
          this.updateAll();
        },
      });
    } 
    else if (this.currentTab === 'music') {
      const debt = gsm.getCreativeDebtSnapshot();
      cards.push({
        title: 'Записать Музыку', sub: 'Главный вход в студию: запись, продакшн и релиз', icon: '🎙️',
        allowedPhases: ['Day', 'Evening'], // Usually studio stuff isn't done right before school
        disabledReason: debt.blocked ? `Погаси долг за жильё: $${debt.debt}.` : undefined,
        action: () => {
          this.launchPanel('StudioPanel');
        }
      });
      if (state.stage > 1 && level >= 3) {
        cards.push({
          title: 'Клипы', sub: 'Снять клип и усилить охват трека', icon: '🎬',
          allowedPhases: ['Day'], // Best lighting!
          action: () => this.launchPanel('ClipPanel')
        });
      }
    }
    else if (this.currentTab === 'work') {
      cards.push({
        title: 'Подработки', sub: 'Тяжелый труд за копейки', icon: '🍔',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchPanel('WorkPanel')
      });
    }
    else if (this.currentTab === 'career') {
      if (level >= 3) {
        cards.push({
          title: 'Концерты', sub: 'Выступления в клубах города', icon: '🎤',
          allowedPhases: ['Evening'], // Concerts are usually evening
          action: () => this.launchPanel('ConcertPanel')
        });
      }
      if (level >= 4) {
        cards.push({
          title: 'Туры', sub: 'Гастроли по всей стране', icon: '🚐',
          allowedPhases: ['Morning', 'Day', 'Evening'],
          action: () => this.launchPanel('TourPanel')
        });
      }
      
      if (level >= 5) {
        cards.push({
          title: 'На пенсию в Таиланд', sub: 'Завершить игру', icon: '🌴',
          allowedPhases: ['Morning', 'Day', 'Evening'],
          action: () => this.launchPanel('RetirementChoiceModal')
        });
      }
    }
    else if (this.currentTab === 'skills') {
      cards.push({
        title: 'Дерево навыков', sub: 'Улучшить читку, тексты и мастеринг', icon: '🧠',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchPanel('SkillsPanel')
      });
    }

    const visibleCards = cards;

    if (visibleCards.length === 0) {
      const emptyMessages: Record<TabKey, string> = {
        home: 'Сейчас на этой вкладке\nнет доступных действий.',
        music: 'Музыкальные активности\nоткроются позже.',
        work: 'Сейчас нет доступных\nподработок.',
        career: 'Карьера откроется\nна следующей фазе развития.',
        skills: 'Сейчас на этой вкладке\nнет доступных действий.',
      };

      const msg = this.add.text(width / 2, 56, emptyMessages[this.currentTab], {
        fontFamily: 'Arial', fontSize: '14px', color: '#a39bc5', align: 'center'
      }).setOrigin(0.5);
      this.cardsContainer.add(msg);
      return;
    }

    let yOffset = 0;
    const cardH = Phaser.Math.Clamp(Math.round(this.cameras.main.height * 0.11), 82, 108);
    const cardGap = Math.max(10, Math.round(this.cameras.main.height * 0.014));

    visibleCards.forEach(c => {
      const phaseReason = this.getPhaseUnavailableReason(c.allowedPhases, state.phase);
      const disabledReason = c.disabledReason || phaseReason;
      const isDisabled = !!disabledReason;

      const cardBg = this.add.graphics();
      const alpha = isDisabled ? 0.42 : 0.8;
      
      cardBg.fillStyle(0x1a1525, alpha);
      const cw = Math.min(width - 20, 600);
      const cx = (width - cw) / 2;
      cardBg.fillRoundedRect(cx, yOffset, cw, cardH, 12);
      
      if (!isDisabled) {
        cardBg.lineStyle(1, 0x9d4edd, 0.4);
        cardBg.strokeRoundedRect(cx, yOffset, cw, cardH, 12);
      } else {
        cardBg.lineStyle(1, 0x5a5773, 0.45);
        cardBg.strokeRoundedRect(cx, yOffset, cw, cardH, 12);
      }

      const iconTx = this.add.text(cx + Math.round(cardH * 0.38), yOffset + cardH / 2, c.icon, { fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.34), 22, 34)}px` }).setOrigin(0.5);
      
      const titleTx = this.add.text(cx + Math.round(cardH * 0.76), yOffset + Math.round(cardH * 0.22), c.title, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.22), 14, 22)}px`, color: isDisabled ? '#8e8aa6' : '#fff', fontStyle: 'bold'
      });
      
      const subTx = this.add.text(cx + Math.round(cardH * 0.76), yOffset + Math.round(cardH * 0.58), isDisabled ? disabledReason! : c.sub, {
        fontFamily: 'Arial', fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.16), 11, 14)}px`, color: '#a39bc5'
      });

      this.cardsContainer.add([cardBg, iconTx, titleTx, subTx]);

      const zone = this.add.zone(cx, yOffset, cw, Math.max(cardH, 56)).setOrigin(0).setInteractive({ useHandCursor: true });
      
      zone.on('pointerdown', () => {
        if (isDisabled) {
          UIFactory.createFeedbackToast(
            this,
            this.cameras.main.width / 2,
            this.cameras.main.height - 96,
            'ДЕЙСТВИЕ НЕДОСТУПНО',
            disabledReason || 'Условия не выполнены.',
            true,
          );
          return;
        }

        this.tweens.add({
          targets: [cardBg, iconTx, titleTx, subTx],
          alpha: 0.5,
          yoyo: true,
          duration: 100,
          onComplete: c.action
        });
      });
      
      this.cardsContainer.add(zone);

      yOffset += cardH + cardGap;
    });
  }

  private getPhaseUnavailableReason(allowedPhases: string[] | undefined, currentPhase: string): string | null {
    if (!allowedPhases || allowedPhases.includes(currentPhase)) {
      return null;
    }

    const labels: Record<string, string> = {
      Morning: 'утром',
      Day: 'днём',
      Evening: 'вечером',
    };

    return `Доступно ${allowedPhases.map((phase) => labels[phase] ?? phase).join(' или ')}`;
  }

  private getActionUnavailableReason(actionId: string, state: ReturnType<typeof GameStateManager.prototype.getState>): string | undefined {
    const action = ActionsConfig.find((entry) => entry.id === actionId);
    if (!action) {
      return 'Действие не найдено.';
    }

    if (!action.allowedPhases.includes(state.phase)) {
      return this.getPhaseUnavailableReason(action.allowedPhases, state.phase) ?? undefined;
    }

    if (state.stage < action.minStage) {
      return `Откроется на этапе ${action.minStage}.`;
    }

    if (state.energy < action.energyCost) {
      return `Нужно ${action.energyCost} энергии.`;
    }

    const requiredMoney = action.minMoney ?? Math.max(0, -(action.effect.money ?? 0));
    if (requiredMoney > 0 && state.money < requiredMoney) {
      return `Нужно $${requiredMoney}.`;
    }

    return undefined;
  }

  private launchPanel(key: string) {
    this.messageText.setText('');
    this.scene.pause();
    this.scene.launch(key);
  }

  private checkForPendingEvent(): boolean {
    const state = GameStateManager.getInstance().getState();
    if (state.pendingEventId) {
      this.scene.pause();
      this.scene.launch('EventModal');
      return true;
    }
    return false;
  }

  private checkForAdminMessage(): boolean {
    const message = GameStateManager.getInstance().consumeAdminMessage();
    if (!message) {
      return false;
    }

    this.scene.pause();

    if (message === CutsceneManager.PHASE_2_LINE) {
      CutsceneManager.playOverlay(this, CutsceneManager.phase2Transition('HubScene'));
      return true;
    }

    CutsceneManager.playOverlay(this, {
      title: 'АДМИНИСТРАЦИЯ MUSICLOUD',
      lines: [message],
      resumeScene: 'HubScene',
    });
    return true;
  }

  private checkForTrackReviews(): boolean {
    const reviewedTrack = TrackManager.getInstance().consumeNextReviewNotification();
    if (!reviewedTrack || !reviewedTrack.result) {
      return false;
    }

    UIFactory.createFeedbackToast(
      this,
      this.cameras.main.width / 2,
      Math.max(130, this.cameras.main.height * 0.24),
      'ОБЗОР КРИТИКОВ ГОТОВ',
      `Критики оценили: "${reviewedTrack.name}"`,
      false,
    );

    this.time.delayedCall(700, () => {
      if (!this.scene.isActive('HubScene')) {
        return;
      }
      this.scene.pause();
      this.scene.launch('TrackReviewPanel', { trackId: reviewedTrack.id });
    });

    return true;
  }

  private showPremiumNotifications(): boolean {
    const messages = GameStateManager.getInstance().consumePremiumNotifications();
    if (messages.length === 0) {
      return false;
    }

    const maxToShow = Math.min(4, messages.length);
    for (let i = 0; i < maxToShow; i += 1) {
      this.time.delayedCall(i * 380, () => {
        if (!this.scene.isActive('HubScene')) {
          return;
        }

        UIFactory.createFeedbackToast(
          this,
          this.cameras.main.width / 2,
          Math.max(120, this.cameras.main.height * 0.2),
          'ПРЕМИУМ АКТИВЕН',
          messages[i],
          false,
        );
      });
    }

    return true;
  }

  private tryExecuteAction(actionId: string) {
    const action = ActionsConfig.find(a => a.id === actionId);
    if (!action) return;
    
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    
    if (!action.allowedPhases.includes(state.phase)) {
      const reason = this.getPhaseUnavailableReason(action.allowedPhases, state.phase) ?? 'Сейчас недоступно.';
      this.messageText.setText(reason);
      UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, this.cameras.main.height - 96, 'ДЕЙСТВИЕ НЕДОСТУПНО', reason, true);
      return;
    }
    
    if (action.energyCost > 0 && state.energy < action.energyCost) {
      const reason = `Нужно ${action.energyCost} энергии.`;
      this.messageText.setText(reason);
      UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, this.cameras.main.height - 96, 'ДЕЙСТВИЕ НЕДОСТУПНО', reason, true);
      return;
    }

    const requiredMoney = action.minMoney ?? Math.max(0, -(action.effect.money ?? 0));
    if (requiredMoney > 0 && state.money < requiredMoney) {
      const reason = `Нужно $${requiredMoney}.`;
      this.messageText.setText(reason);
      UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, this.cameras.main.height - 96, 'ДЕЙСТВИЕ НЕДОСТУПНО', reason, true);
      return;
    }

    this.messageText.setText(`✅ Выполнено: ${action.name}`);
    gsm.applyActionEffects(action.energyCost, action.effect);

    if (action.skillExp) {
      Object.entries(action.skillExp).forEach(([skillKey, xp]) => {
        if (!xp || xp <= 0) {
          return;
        }
        gsm.addSkillExp(skillKey as keyof import('../core/PlayerState').PlayerState['skills'], xp);
      });
    }

    UIFactory.createFeedbackToast(
      this,
      this.cameras.main.width / 2,
      this.cameras.main.height - 96,
      action.shortName || action.name,
      action.feedback || 'Действие выполнено.',
      false,
    );

    this.updateAll();
  }
}
