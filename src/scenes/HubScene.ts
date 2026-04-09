import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { TrackManager } from '../core/TrackManager';
import { ActionsConfig } from '../data/ActionsConfig';
import { StageProgression } from '../logic/StageProgression';
import { UIFactory } from '../ui/UIFactory';
import { CutsceneManager } from '../narrative/CutsceneManager';
import { getDaysUntilNextStage1Control, getDaysUntilStage1Final } from '../data/SchoolTimeline';
import type { PlayerState } from '../core/PlayerState';

type TabKey = 'home' | 'music' | 'work' | 'career' | 'skills';

export default class HubScene extends Phaser.Scene {
  private currentTab: TabKey = 'home';
  private resizeBound = false;
  private navHeight = 72;
  private notificationsShownThisResume = false; // Prevent notification spam
  private pendingStageUp: any = null; // Stash stage transition until scene is awake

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
    this.notificationsShownThisResume = false; // Reset on init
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
    this.createPremiumShopButton(width, height);
    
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
      // Queue the cutscene. If scene is paused, it will play on resume.
      // If scene is awake, it will be caught by updateAll / manually.
      this.pendingStageUp = stageInfo;

      if (this.scene.isActive()) {
        this.playPendingStageUp();
      }
    };

    mgr.onEndingTriggered = () => {
      this.scene.stop();
      this.scene.start('EndingScene');
    };

    this.events.on('resume', () => {
      this.updateAll();

      if (this.pendingStageUp) {
        this.playPendingStageUp();
        return; // Don't process other notifications until cutscene finishes
      }

      // Only show notifications once per resume cycle
      if (!this.notificationsShownThisResume) {
        this.notificationsShownThisResume = true;
        const hasPendingEvent = this.checkForPendingEvent();
        if (!hasPendingEvent) {
          const hasAdminMessage = this.checkForAdminMessage();
          if (!hasAdminMessage) {
            this.showPremiumNotifications();
            this.checkForTrackReviews();
          }
        }
      }
    });
    this.events.on('wake', () => {
      this.updateAll();

      if (this.pendingStageUp) {
        this.playPendingStageUp();
        return;
      }

      this.notificationsShownThisResume = false; // Reset on wake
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
    
    if (this.pendingStageUp) {
      if (this.scene.isActive()) {
        this.playPendingStageUp();
      }
    } else {
      const hasPendingEvent = this.checkForPendingEvent();
      if (!hasPendingEvent) {
        const hasAdminMessage = this.checkForAdminMessage();
        if (!hasAdminMessage) {
          this.showPremiumNotifications();
          this.checkForTrackReviews();
        }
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
    const isMobileNarrow = width < 480;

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
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.018), isMobileNarrow ? 10 : 12, 21)}px`, color: '#e0aaff', fontStyle: 'bold'
    }).setOrigin(0.5);

    const style = {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.017), isMobileNarrow ? 10 : 12, 17)}px`,
      color: '#fff',
    };
    
    this.moneyText = this.add.text(leftX, row1Y, '', style);
    this.energyText = this.add.text(leftX, row2Y, '', style);
    this.studyText = this.add.text(leftX, row3Y, '', style);

    this.moodText = this.add.text(rightX, row1Y, '', style);
    this.fansText = this.add.text(rightX, row2Y, '', style);
    this.popText = this.add.text(rightX, row3Y, '', style);

    this.messageText = this.add.text(width / 2, panelY + panelH - Math.round(panelH * 0.12), '', {
      fontFamily: 'Arial', fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.014), isMobileNarrow ? 9 : 10, 14)}px`, color: '#ffaaaa', fontStyle: 'bold'
    }).setOrigin(0.5);

    return panelY + panelH;
  }

  private createPremiumShopButton(width: number, height: number) {
    const panelX = Math.round(width * 0.02);
    const panelW = width - panelX * 2;
    const panelY = Math.round(height * 0.015);
    const panelH = Phaser.Math.Clamp(Math.round(height * 0.2), 124, 190);
    const isMobileNarrow = width < 480;

    const iconRadius = Phaser.Math.Clamp(Math.round(width * 0.016), isMobileNarrow ? 10 : 12, 17);
    const journalX = panelX + panelW - iconRadius - 10;
    const journalY = panelY + iconRadius + (isMobileNarrow ? 4 : 8);
    const shopX = journalX - iconRadius * 2 - 10;
    const shopY = journalY;

    const journalBg = this.add.circle(journalX, journalY, iconRadius, 0x22314f, 0.95)
      .setStrokeStyle(1.2, 0x6d84bb, 0.8)
      .setDepth(20)
      .setInteractive({ useHandCursor: true });
    const journalIcon = this.add.text(journalX, journalY, '📜', {
      fontSize: `${Phaser.Math.Clamp(iconRadius + 4, 14, 22)}px`,
    }).setOrigin(0.5).setDepth(21);

    const shopBg = this.add.circle(shopX, shopY, iconRadius, 0x3a0ca3, 0.95)
      .setStrokeStyle(1.2, 0xb29dff, 0.8)
      .setDepth(20)
      .setInteractive({ useHandCursor: true });
    const shopIcon = this.add.text(shopX, shopY, '🛒', {
      fontSize: `${Phaser.Math.Clamp(iconRadius + 4, 14, 22)}px`,
    }).setOrigin(0.5).setDepth(21);

    if (!isMobileNarrow) {
      const hintStyle: Phaser.Types.GameObjects.Text.TextStyle = {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.011), 8, 10)}px`,
        color: '#b5b8d6',
      };
      this.add.text(journalX, Math.min(panelY + panelH - 2, journalY + iconRadius + 3), 'Журнал', hintStyle).setOrigin(0.5, 0).setDepth(21);
      this.add.text(shopX, Math.min(panelY + panelH - 2, shopY + iconRadius + 3), 'Магазин', hintStyle).setOrigin(0.5, 0).setDepth(21);
    }

    journalBg.on('pointerover', () => journalBg.setFillStyle(0x2d4268, 0.98));
    journalBg.on('pointerout', () => journalBg.setFillStyle(0x22314f, 0.95));
    journalBg.on('pointerdown', () => this.launchPanel('EventHistoryPanel'));

    shopBg.on('pointerover', () => shopBg.setFillStyle(0x5a189a, 0.98));
    shopBg.on('pointerout', () => shopBg.setFillStyle(0x3a0ca3, 0.95));
    shopBg.on('pointerdown', () => this.launchPanel('PremiumShopPanel'));

    journalIcon.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.launchPanel('EventHistoryPanel'));
    shopIcon.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.launchPanel('PremiumShopPanel'));
  }

  private updateAll() {
    this.updateHUDText();
    this.rebuildCards();
  }

  private updateHUDText() {
    const width = this.cameras.main.width;
    const isMobileNarrow = width < 480;
    const state = GameStateManager.getInstance().getState();
    const phaseRu = state.phase === 'Morning' ? 'Утро' : (state.phase === 'Day' ? 'День' : 'Вечер');
    
    const stageName = isMobileNarrow ? this.getCompactStageName(state.fans) : StageProgression.getStageName(state.fans);
    const topLine = isMobileNarrow
      ? `Д${state.day} | ${phaseRu.toUpperCase()} | ${stageName.toUpperCase()}`
      : `ДЕНЬ ${state.day} | ${phaseRu.toUpperCase()} | ${stageName.toUpperCase()}`;
    this.TopPhaseStageText.setText(topLine);
    
    const debtPart = state.livingCostDebt > 0 ? ` | Долг $${state.livingCostDebt}` : '';
    this.moneyText.setText(isMobileNarrow ? `💵 $${state.money}${debtPart}` : `💵 Деньги: $${state.money}${debtPart}`);
    this.energyText.setText(isMobileNarrow ? `⚡ ${state.energy}/100` : `⚡ Энергия: ${state.energy}/100`);
    if (state.stage === 1) {
      const daysToControl = getDaysUntilNextStage1Control(state.day);
      const daysToFinal = getDaysUntilStage1Final(state.day);
      const controlLabel = daysToControl === null
        ? `финал ${daysToFinal}д`
        : daysToControl === 0
          ? 'сегодня'
          : `${daysToControl}д`;

      this.studyText.setText(
        isMobileNarrow
          ? `📚 ${state.studyReadiness}% | 📝 ${controlLabel}`
          : `📚 Учёба: ${state.studyReadiness}% | Контр.: ${controlLabel}`
      );
    } else {
      this.studyText.setText(isMobileNarrow ? '📚 Выпуск: ✔' : '📚 Школа: окончена');
    }

    this.moodText.setText(isMobileNarrow ? `😊 ${state.mood}% | 😰 ${state.stress}%` : `😊 Настр.: ${state.mood}% | 😰 Стресс: ${state.stress}%`);
    
    let fDisplay = state.fans.toString();
    if (state.fans > 1000) fDisplay = (state.fans / 1000).toFixed(1) + 'K';
    this.fansText.setText(isMobileNarrow ? `👥 ${fDisplay}` : `👥 Фанаты: ${fDisplay}`);
    this.popText.setText(isMobileNarrow ? `⭐ ${state.popularity}%` : `🌟 Популярность: ${state.popularity}%`);

    if (state.creativeDebtLock && state.livingCostDebt > 0) {
      this.messageText.setText(`⚠ Оплати жильё ($${state.livingCostDebt}), иначе запись треков заблокирована.`);
    } else if (state.stage === 1) {
      const daysToControl = getDaysUntilNextStage1Control(state.day);
      const daysToFinal = getDaysUntilStage1Final(state.day);

      if (daysToControl === 0) {
        this.messageText.setText('⚠ СЕГОДНЯ КОНТРОЛЬНАЯ! Нужно 50% знаний.');
        this.messageText.setColor('#ff4444');
      } else if (daysToControl === 1) {
        this.messageText.setText('⚠ ЗАВТРА КОНТРОЛЬНАЯ! Готовься до 50%!');
        this.messageText.setColor('#ffbb44');
      } else if (daysToFinal === 0) {
        this.messageText.setText('⚠ СЕГОДНЯ ИТОГОВЫЙ ЭКЗАМЕН! Нужно 70% знаний.');
        this.messageText.setColor('#ff4444');
      } else if (daysToFinal === 1) {
        this.messageText.setText('⚠ ЗАВТРА ФИНАЛ! Нужно 70% знаний.');
        this.messageText.setColor('#ffbb44');
      } else {
        this.messageText.setText('');
      }
    } else {
      this.messageText.setText('');
    }
  }

  private createBottomNav(width: number, navHeight: number) {
    const bg = this.add.graphics();
    bg.fillStyle(0x1a1525, 1);
    bg.fillRect(0, 0, width, navHeight);
    this.navContainer.add(bg);

    const state = GameStateManager.getInstance().getState();
    const level = StageProgression.getStageLevel(state.fans);
    const showCareerTab = level >= 3;

    if (!showCareerTab && this.currentTab === 'career') {
      this.currentTab = 'home';
    }

    const tabs: Array<{ key: TabKey; icon: string; label: string }> = [
      { key: 'home', icon: '🏠', label: 'Дом' },
      { key: 'music', icon: '🎵', label: 'Музыка' },
      { key: 'work', icon: '💼', label: 'Работа' },
      { key: 'skills', icon: '🎓', label: 'Навыки' }
    ];

    if (showCareerTab) {
      tabs.splice(3, 0, { key: 'career', icon: '⭐', label: 'Карьера' });
    }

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
    const isMobileNarrow = width < 480;
    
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
          sub: 'Поднять готовность к срезам и выпускным экзаменам.',
          icon: '📚',
          allowedPhases: ['Morning', 'Day', 'Evening'],
          disabledReason: this.getActionUnavailableReason('do_homework', state),
          action: () => this.tryExecuteAction('do_homework'),
        });
      }
      cards.push({
        title: 'Сон и отдых', sub: 'Пропустить фазу, снять стресс и выгорание', icon: '🛌',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => {
          const current = gsm.getState();
          // Balanced recovery: restore some energy but not too much
          const maxEnergy = Math.max(100 - current.burnout, 50);
          current.energy = Math.min(maxEnergy, current.energy + 20);
          current.mood = Math.min(100, current.mood + 8);
          current.stress = Math.max(0, current.stress - 12);
          current.burnout = Math.max(0, current.burnout - 2); // Cures burnout!
          gsm.save();
          this.messageText.setText('😴 Ты отдохнул. Энергия, стресс и выгорание в норме.');
          const dayEnded = gsm.advancePhase();
          if (!dayEnded) {
            this.updateAll();
          }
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
      cards.push({
        title: 'Релизы', sub: 'Список всех треков и текущих результатов', icon: '📋',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchPanel('TrackHistoryPanel')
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
        title: 'Подработки и магазин', sub: 'Смены + быстрый вход в оборудование', icon: '🍔',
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
        title: 'Текст +1',
        sub: 'Тап-ритм на скорость. Награда за S/A/B.',
        icon: '📝',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('text', 'TapGame', 'Текст'),
      });
      cards.push({
        title: 'Биты +1',
        sub: 'Тайминг-попадания в зону.',
        icon: '🎹',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('beatmaking', 'TimingGame', 'Биты'),
      });
      cards.push({
        title: 'Флоу +1',
        sub: 'Держи такт и набирай точность.',
        icon: '🎤',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('flow', 'TimingGame', 'Флоу'),
      });
      cards.push({
        title: 'Сведение +1',
        sub: 'Тайминг-сессия для чистого микса.',
        icon: '🎚️',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('mixing', 'TimingGame', 'Сведение'),
      });
      cards.push({
        title: 'Визуал +1',
        sub: 'Удержание в зоне и контроль.',
        icon: '🎬',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('visual', 'HoldZoneGame', 'Визуал'),
      });
      cards.push({
        title: 'Харизма +1',
        sub: 'Контроль подачи и энергии.',
        icon: '🔥',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('performance', 'HoldZoneGame', 'Харизма'),
      });
      cards.push({
        title: 'Промо +1',
        sub: 'Тап-режим для буста охвата.',
        icon: '📣',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('promotion', 'TapGame', 'Промо'),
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
    const cardH = isMobileNarrow
      ? Phaser.Math.Clamp(Math.round(this.cameras.main.height * 0.125), 96, 126)
      : Phaser.Math.Clamp(Math.round(this.cameras.main.height * 0.11), 82, 108);
    const cardGap = Math.max(10, Math.round(this.cameras.main.height * 0.014));

    // Skills tab: 3-column grid layout
    if (this.currentTab === 'skills') {
      const cols = 3;
      const gridGap = 10;
      const totalWidth = Math.min(width - 40, 520);
      const startX = (width - totalWidth) / 2;
      const cellW = Math.floor((totalWidth - gridGap * (cols - 1)) / cols);
      const cellH = Math.round(cellW * 0.85);
      
      const totalRows = Math.ceil(visibleCards.length / cols);
      const lastRowItems = visibleCards.length % cols || cols;
      
      visibleCards.forEach((c, idx) => {
        const phaseReason = this.getPhaseUnavailableReason(c.allowedPhases, state.phase);
        const disabledReason = c.disabledReason || phaseReason;
        const isDisabled = !!disabledReason;
        
        const row = Math.floor(idx / cols);
        let col = idx % cols;
        
        // Center last row if not full
        let rowStartX = startX;
        if (row === totalRows - 1 && lastRowItems < cols) {
          const lastRowWidth = lastRowItems * cellW + (lastRowItems - 1) * gridGap;
          rowStartX = (width - lastRowWidth) / 2;
          col = idx - (totalRows - 1) * cols;
        }
        
        const cx = rowStartX + col * (cellW + gridGap);
        const cy = row * (cellH + gridGap);
        
        const cardBg = this.add.graphics();
        const alpha = isDisabled ? 0.42 : 0.85;
        cardBg.fillStyle(0x1a1525, alpha);
        cardBg.fillRoundedRect(cx, cy, cellW, cellH, 12);
        
        if (!isDisabled) {
          cardBg.lineStyle(1.5, 0x9d4edd, 0.5);
          cardBg.strokeRoundedRect(cx, cy, cellW, cellH, 12);
        } else {
          cardBg.lineStyle(1, 0x5a5773, 0.45);
          cardBg.strokeRoundedRect(cx, cy, cellW, cellH, 12);
        }
        
        const iconSize = Math.round(cellW * 0.32);
        const iconTx = this.add.text(cx + cellW / 2, cy + cellH * 0.38, c.icon, {
          fontSize: `${iconSize}px`
        }).setOrigin(0.5, 0.5);
        
        const titleTx = this.add.text(cx + cellW / 2, cy + cellH * 0.78, c.title, {
          fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
          fontSize: `${Math.round(cellW * 0.14)}px`,
          color: isDisabled ? '#8e8aa6' : '#fff',
          fontStyle: 'bold',
          align: 'center',
        }).setOrigin(0.5);
        
        this.cardsContainer.add([cardBg, iconTx, titleTx]);
        
        const zone = this.add.zone(cx, cy, cellW, cellH).setOrigin(0).setInteractive({ useHandCursor: true });
        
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
            targets: [cardBg, iconTx, titleTx],
            alpha: 0.5,
            yoyo: true,
            duration: 100,
            onComplete: c.action
          });
        });
        
        this.cardsContainer.add(zone);
      });
      return;
    }

    // Default: vertical card list for other tabs
    visibleCards.forEach(c => {
      const phaseReason = this.getPhaseUnavailableReason(c.allowedPhases, state.phase);
      const disabledReason = c.disabledReason || phaseReason;
      const isDisabled = !!disabledReason;

      const cardBg = this.add.graphics();
      const alpha = isDisabled ? 0.42 : 0.8;
      
      cardBg.fillStyle(0x1a1525, alpha);
      const cw = Math.min(width - 20, 600);
      const cx = (width - cw) / 2;
      const titleX = cx + Math.round(cardH * 0.76);
      const textWrapWidth = Math.max(120, cw - Math.round(cardH * 0.76) - 14);
      cardBg.fillRoundedRect(cx, yOffset, cw, cardH, 12);
      
      if (!isDisabled) {
        cardBg.lineStyle(1, 0x9d4edd, 0.4);
        cardBg.strokeRoundedRect(cx, yOffset, cw, cardH, 12);
      } else {
        cardBg.lineStyle(1, 0x5a5773, 0.45);
        cardBg.strokeRoundedRect(cx, yOffset, cw, cardH, 12);
      }

      const iconTx = this.add.text(cx + Math.round(cardH * 0.38), yOffset + cardH / 2, c.icon, { fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.34), 22, 34)}px` }).setOrigin(0.5);
      
      const titleTx = this.add.text(titleX, yOffset + Math.round(cardH * 0.2), c.title, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.2), isMobileNarrow ? 12 : 14, 22)}px`,
        color: isDisabled ? '#8e8aa6' : '#fff',
        fontStyle: 'bold',
        wordWrap: { width: textWrapWidth },
      });
      
      const subTx = this.add.text(titleX, yOffset + Math.round(cardH * 0.54), isDisabled ? disabledReason! : c.sub, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.15), isMobileNarrow ? 10 : 11, 14)}px`,
        color: '#a39bc5',
        wordWrap: { width: textWrapWidth },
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

  private getCompactStageName(fans: number): string {
    const level = StageProgression.getStageLevel(fans);
    const compactByLevel: Record<number, string> = {
      1: 'Школа',
      2: 'Локал',
      3: 'Город',
      4: 'Легенда',
      5: 'Топ-1',
    };
    return compactByLevel[level] ?? StageProgression.getStageName(fans);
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

  private playPendingStageUp() {
    if (!this.pendingStageUp) return;

    const info = this.pendingStageUp;
    this.pendingStageUp = null; // Clear so it only plays once

    this.scene.pause();
    CutsceneManager.playOverlay(this, CutsceneManager.stageTransition(info.level, info.nameRu, 'HubScene'));
  }

  private checkForAdminMessage(): boolean {
    const message = GameStateManager.getInstance().consumeAdminMessage();
    if (!message) {
      return false;
    }

    this.scene.pause();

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
    const dayEnded = gsm.applyActionEffects(action.energyCost, action.effect);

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

    if (dayEnded) {
      return;
    }

    this.updateAll();
  }

  private launchSkillMinigame(
    skillKey: keyof PlayerState['skills'],
    gameName: string,
    label: string,
  ) {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();

    if (state.energy < 15) {
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        this.cameras.main.height - 96,
        'МАЛО ЭНЕРГИИ',
        'Для тренировки нужно минимум 15⚡.',
        true,
      );
      return;
    }

    const skillLevel = state.skills[skillKey].level;
    const baseExp = Math.round(50 + skillLevel * 5);

    this.scene.launch(gameName, {
      config: { targetSkill: skillKey, baseExp, skillLevel },
      onComplete: (_exp: number, grade: string) => {
        const gradeIsGood = grade === 'S' || grade === 'A' || grade === 'B';
        if (gradeIsGood) {
          gsm.addSkillLevel(skillKey, 1);
          UIFactory.createFeedbackToast(
            this,
            this.cameras.main.width / 2,
            this.cameras.main.height - 96,
            'ТРЕНИРОВКА',
            `${label}: +1 уровень`,
            false,
          );
        } else {
          UIFactory.createFeedbackToast(
            this,
            this.cameras.main.width / 2,
            this.cameras.main.height - 96,
            'СЛАБЫЙ РЕЗУЛЬТАТ',
            'Оценка C/F: уровень не повышен.',
            true,
          );
        }

        const dayEnded = gsm.applyActionEffects(15, {});
        if (dayEnded) {
          return;
        }

        this.updateAll();
      },
    });
  }

}
