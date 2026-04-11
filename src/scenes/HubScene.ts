import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { TrackManager } from '../core/TrackManager';
import { QuestManager } from '../core/QuestManager';
import type { ReleasedTrack } from '../core/TrackManager';
import { ActionsConfig } from '../data/ActionsConfig';
import { StageProgression } from '../logic/StageProgression';
import { UIFactory } from '../ui/UIFactory';
import { CutsceneManager } from '../narrative/CutsceneManager';
import { getDaysUntilNextStage1Control, getDaysUntilStage1Final } from '../data/SchoolTimeline';
import { POST_RELEASE_DAYS } from '../data/TrackConfig';
import type { PlayerState } from '../core/PlayerState';

type TabKey = 'home' | 'music' | 'work' | 'career' | 'skills';

export default class HubScene extends Phaser.Scene {
  private currentTab: TabKey = 'home';
  private resizeBound = false;
  private navHeight = 72;
  private notificationsShownThisResume = false; // Prevent notification spam
  private pendingStageUp: any = null; // Stash stage transition until scene is awake
  private trackWidgetContainer: Phaser.GameObjects.Container | null = null;
  private trackWidgetCollapsed = false;
  private pendingCycleComplete: string[] = []; // track IDs that finished post-release cycle
  private questWidgetContainer: Phaser.GameObjects.Container | null = null;
  private hudBottomY = 0;
  private debugToggleKey?: Phaser.Input.Keyboard.Key;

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
        if (this.debugToggleKey) {
          this.debugToggleKey.off('down');
          this.debugToggleKey.destroy();
          this.debugToggleKey = undefined;
        }
      });
    }

    if (this.input.keyboard) {
      this.debugToggleKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F8);
      this.debugToggleKey.on('down', () => {
        if (this.scene.isActive('DebugPanel')) {
          this.scene.stop('DebugPanel');
          return;
        }
        this.scene.launch('DebugPanel');
      });
    }

    this.createAtmosphere(width, height);
    this.hudBottomY = this.createHUD(width, height);
    this.createPremiumShopButton(width, height);
    
    this.cardsContainer = this.add.container(0, this.hudBottomY + Math.round(height * 0.02));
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

    mgr.onTrackCycleComplete = (trackIds: string[]) => {
      this.pendingCycleComplete.push(...trackIds);
      if (this.scene.isActive()) {
        this.processPendingPayouts();
      }
    };

    this.events.on('resume', () => {
      this.updateAll();

      if (this.pendingStageUp) {
        this.playPendingStageUp();
        return; // Don't process other notifications until cutscene finishes
      }

      if (this.checkForStoryArcCutscene()) {
        this.notificationsShownThisResume = false;
        return;
      }

      // Only show notifications once per resume cycle
      if (!this.notificationsShownThisResume) {
        const hasPendingEvent = this.checkForPendingEvent();
        if (hasPendingEvent) {
          // Keep queue processing available for next resume after event is closed.
          this.notificationsShownThisResume = false;
          return;
        }

        const hasAdminMessage = this.checkForAdminMessage();
        if (hasAdminMessage) {
          this.notificationsShownThisResume = false;
          return;
        }

        this.showPremiumNotifications();
        if (!this.checkForTrackReviews()) {
          this.checkForTrackPayouts();
        }

        this.notificationsShownThisResume = true;
      }
    });
    this.events.on('wake', () => {
      this.updateAll();

      if (this.pendingStageUp) {
        this.playPendingStageUp();
        return;
      }

      if (this.checkForStoryArcCutscene()) {
        this.notificationsShownThisResume = false;
        return;
      }

      this.notificationsShownThisResume = false; // Reset on wake
      const hasPendingEvent = this.checkForPendingEvent();
      if (!hasPendingEvent) {
        const hasAdminMessage = this.checkForAdminMessage();
        if (!hasAdminMessage) {
          this.showPremiumNotifications();
          if (!this.checkForTrackReviews()) {
            this.checkForTrackPayouts();
          }
        }
      }
    });

    this.updateAll();
    
    if (this.pendingStageUp) {
      if (this.scene.isActive()) {
        this.playPendingStageUp();
      }
    } else {
      if (this.checkForStoryArcCutscene()) {
        return;
      }

      const hasPendingEvent = this.checkForPendingEvent();
      if (!hasPendingEvent) {
        const hasAdminMessage = this.checkForAdminMessage();
        if (!hasAdminMessage) {
          this.showPremiumNotifications();
          if (!this.checkForTrackReviews()) {
            this.checkForTrackPayouts();
          }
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
    }).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21);

    const shopBg = this.add.circle(shopX, shopY, iconRadius, 0x3a0ca3, 0.95)
      .setStrokeStyle(1.2, 0xb29dff, 0.8)
      .setDepth(20)
      .setInteractive({ useHandCursor: true });
    const shopIcon = this.add.text(shopX, shopY, '🛒', {
      fontSize: `${Phaser.Math.Clamp(iconRadius + 4, 14, 22)}px`,
    }).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21);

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
    this.renderTrackLifeWidget();
    this.renderQuestWidget();
  }

  private updateHUDText() {
    const width = this.cameras.main.width;
    const isMobileNarrow = width < 480;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const burnoutActive = gsm.isBurnoutActive(state);
    const phaseRu = state.phase === 'Morning' ? 'Утро' : (state.phase === 'Day' ? 'День' : 'Вечер');
    
    const stageName = isMobileNarrow
      ? this.getCompactStageName(state.stage)
      : StageProgression.getStageInfoByLevel(state.stage).nameRu;
    const topLine = isMobileNarrow
      ? `Д${state.day} | ${phaseRu.toUpperCase()} | ${stageName.toUpperCase()}`
      : `ДЕНЬ ${state.day} | ${phaseRu.toUpperCase()} | ${stageName.toUpperCase()}`;
    this.TopPhaseStageText.setText(topLine);
    
    const debtPart = state.livingCostDebt > 0 ? ` | Долг $${state.livingCostDebt}` : '';
    this.moneyText.setText(isMobileNarrow ? `💵 $${state.money}${debtPart}` : `💵 Деньги: $${state.money}${debtPart}`);
    this.energyText.setText(isMobileNarrow ? `⚡ ${state.energy}/100` : `⚡ Энергия: ${state.energy}/100`);
    if (state.stage === 1 && state.examsPassed === 0) {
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

    const burnoutSuffix = burnoutActive ? (isMobileNarrow ? ' | 🔥' : ' | 🔥 ВЫГОРАНИЕ') : '';
    this.moodText.setText(
      isMobileNarrow
        ? `😊 ${state.mood}% | 😰 ${state.stress}%${burnoutSuffix}`
        : `😊 Настр.: ${state.mood}% | 😰 Стресс: ${state.stress}%${burnoutSuffix}`
    );
    
    let fDisplay = state.fans.toString();
    if (state.fans >= 1000000) {
      fDisplay = `${Math.floor(state.fans / 1000000)}M`;
    } else if (state.fans >= 1000) {
      fDisplay = (state.fans / 1000).toFixed(1) + 'K';
    }
    this.fansText.setText(isMobileNarrow ? `👥 ${fDisplay}` : `👥 Фанаты: ${fDisplay}`);
    this.popText.setText(isMobileNarrow ? `⭐ ${state.popularity}%` : `🌟 Популярность: ${state.popularity}%`);

    if (state.creativeDebtLock && state.livingCostDebt > 0) {
      this.messageText.setText(`⚠ Оплати жильё ($${state.livingCostDebt}), иначе запись треков заблокирована.`);
    } else if (gsm.getStoryObjectiveText()) {
      this.messageText.setText(gsm.getStoryObjectiveText() || '');
      this.messageText.setColor('#ffd27f');
    } else if (state.stage === 1) {
      const daysToControl = getDaysUntilNextStage1Control(state.day);
      const daysToFinal = getDaysUntilStage1Final(state.day);
      const schoolDone = state.examsPassed > 0;

      if (!schoolDone && daysToControl === 0) {
        this.messageText.setText('⚠ СЕГОДНЯ КОНТРОЛЬНАЯ! Нужно 50% знаний.');
        this.messageText.setColor('#ff4444');
      } else if (!schoolDone && daysToControl === 1) {
        this.messageText.setText('⚠ ЗАВТРА КОНТРОЛЬНАЯ! Готовься до 50%!');
        this.messageText.setColor('#ffbb44');
      } else if (!schoolDone && daysToFinal === 0) {
        this.messageText.setText('⚠ СЕГОДНЯ ИТОГОВЫЙ ЭКЗАМЕН! Нужно 70% знаний.');
        this.messageText.setColor('#ff4444');
      } else if (!schoolDone && daysToFinal === 1) {
        this.messageText.setText('⚠ ЗАВТРА ФИНАЛ! Нужно 70% знаний.');
        this.messageText.setColor('#ffbb44');
      } else if (burnoutActive) {
        this.messageText.setText('🔥 Выгорание: работа -30%, музыка -20%, остальные действия ослаблены.');
        this.messageText.setColor('#ff8f6a');
      } else {
        this.messageText.setText('');
      }
    } else {
      if (burnoutActive) {
        this.messageText.setText('🔥 Выгорание: эффективность снижена. Отдохни, чтобы вернуться в норму.');
        this.messageText.setColor('#ff8f6a');
      } else {
        this.messageText.setText('');
      }
    }
  }

  private createBottomNav(width: number, navHeight: number) {
    const bg = this.add.graphics();
    bg.fillStyle(0x1a1525, 1);
    bg.fillRect(0, 0, width, navHeight);
    this.navContainer.add(bg);

    const state = GameStateManager.getInstance().getState();
    const showCareerTab = state.stage >= 3;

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
      
      const navIconSize = Phaser.Math.Clamp(Math.round(navHeight * 0.27), 16, 28);
      const iconTxt = this.add.text(centerX, Math.round(navHeight * 0.3), tab.icon, { fontSize: `${navIconSize}px` })
        .setOrigin(0.5)
        .setPadding(0, Math.max(2, Math.round(navIconSize * 0.2)), 0, 0);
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
    const stageLevel = state.stage;
    const burnoutActive = gsm.isBurnoutActive(state);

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
      if (state.stage === 1 && state.examsPassed === 0) {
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
          const inBurnout = gsm.isBurnoutActive(current);
          const stressRecovery = inBurnout ? 20 : 12;
          const moodRecovery = inBurnout ? 12 : 8;
          const energyRecovery = inBurnout ? 24 : 20;
          // Balanced recovery: restore some energy but not too much
          const maxEnergy = Math.max(100 - current.burnout, 50);
          current.energy = Math.min(maxEnergy, current.energy + energyRecovery);
          current.mood = Math.min(100, current.mood + moodRecovery);
          current.stress = Math.max(0, current.stress - stressRecovery);
          current.burnout = Math.max(0, current.burnout - 2); // Cures burnout!
          gsm.save();
          this.messageText.setText(inBurnout
            ? '😴 Глубокий отдых: стресс заметно снижен, выгорание отступает.'
            : '😴 Ты отдохнул. Энергия, стресс и выгорание в норме.');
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
        title: 'Записать Музыку',
        sub: burnoutActive
          ? 'Главный вход в студию: запись, продакшн и релиз. 🔥 Выгорание: качество -20%.'
          : 'Главный вход в студию: запись, продакшн и релиз',
        icon: '🎙️',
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
      if (stageLevel >= 3) {
        cards.push({
          title: 'Концерты', sub: 'Выступления в клубах и рост живой аудитории', icon: '🎤',
          allowedPhases: ['Evening'],
          action: () => this.launchPanel('ConcertPanel')
        });
      }
      if (stageLevel >= 3) {
        cards.push({
          title: 'Клипы', sub: 'Снять клип и усилить охват трека', icon: '🎬',
          allowedPhases: ['Day'], // Best lighting!
          action: () => this.launchPanel('ClipPanel')
        });
      }
    }
    else if (this.currentTab === 'work') {
      cards.push({
        title: 'Работа',
        sub: burnoutActive
          ? 'Смены для заработка на жизнь и биты. 🔥 Выгорание: доход -30%.'
          : 'Смены для заработка на жизнь и биты',
        icon: '🍔',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchPanel('WorkPanel')
      });
      cards.push({
        title: 'Магазин', sub: 'Покупка микрофонов, звуковых карт и ПК', icon: '🛒',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchPanel('EquipmentShopPanel')
      });
    }
    else if (this.currentTab === 'career') {
      if (stageLevel >= 4) {
        cards.push({
          title: 'Туры', sub: 'Гастроли по всей стране', icon: '🚐',
          allowedPhases: ['Morning', 'Day', 'Evening'],
          action: () => this.launchPanel('TourPanel')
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
        action: () => this.launchSkillMinigame('flow', 'TimingGame', 'Флоу', {
          timingRoundsOverride: 5,
          requiredSuccessHitsForLevel: 2,
        }),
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
        }).setOrigin(0.5, 0.5).setPadding(0, Math.max(3, Math.round(iconSize * 0.18)), 0, 0);
        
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

      const listIconSize = Phaser.Math.Clamp(Math.round(cardH * 0.34), 22, 34);
      const iconTx = this.add.text(cx + Math.round(cardH * 0.38), yOffset + cardH / 2, c.icon, { fontSize: `${listIconSize}px` })
        .setOrigin(0.5)
        .setPadding(0, Math.max(3, Math.round(listIconSize * 0.16)), 0, 0);
      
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

  private getCompactStageName(level: number): string {
    const compactByLevel: Record<number, string> = {
      1: 'Школа',
      2: 'Локал',
      3: 'Город',
      4: 'Легенда',
      5: 'Топ-1',
    };
    return compactByLevel[level] ?? StageProgression.getStageInfoByLevel(level).nameRu;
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

  private checkForStoryArcCutscene(): boolean {
    const gsm = GameStateManager.getInstance();

    if (gsm.tryTriggerFamilyAccidentStory()) {
      this.scene.pause();
      CutsceneManager.playOverlay(this, CutsceneManager.familyAccidentIntro(gsm.getPlayerName(), 'HubScene'));
      return true;
    }

    if (gsm.shouldStartFamilyPaymentStory()) {
      this.scene.pause();
      CutsceneManager.playOverlay(this, CutsceneManager.familyMoneyTransfer('HubScene'));
      return true;
    }

    if (gsm.shouldStartConcertUnlockStory()) {
      this.scene.pause();
      CutsceneManager.playOverlay(this, CutsceneManager.concertUnlockMonologue('HubScene'));
      return true;
    }

    // Автофинал: больше не требуем ручного нажатия кнопки.
    const state = gsm.getState();
    const canAutoRetire = state.stage >= 5 && state.money >= 2_000_000 && state.popularity >= 100;
    if (canAutoRetire && !state.retiredToThailand) {
      gsm.setRetiredToThailand();
      this.scene.pause();
      CutsceneManager.playOverlay(this, CutsceneManager.finalRetirementCutscene('EndingScene'));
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
      TrackManager.getInstance().markReviewAsShown(reviewedTrack.id);
      this.notificationsShownThisResume = false;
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
    const context = action.panel === 'StudioPanel' ? 'music' : 'general';
    const dayEnded = gsm.applyActionEffects(action.energyCost, action.effect, { context });

    if (action.skillExp) {
      Object.entries(action.skillExp).forEach(([skillKey, xp]) => {
        if (!xp || xp <= 0) {
          return;
        }
        gsm.addSkillExp(skillKey as keyof import('../core/PlayerState').PlayerState['skills'], xp, context);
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
    configOverrides: { timingRoundsOverride?: number; requiredSuccessHitsForLevel?: number } = {},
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
      config: { targetSkill: skillKey, baseExp, skillLevel, ...configOverrides },
      onComplete: (result: {
        expGained: number;
        grade: string;
        qualityBonus: number;
        levelUpQualified?: boolean;
      }) => {
        const gradePass = result.grade === 'S' || result.grade === 'A' || result.grade === 'B';
        const gradeIsGood = result.levelUpQualified ?? gradePass;
        if (gradeIsGood) {
          gsm.addSkillLevel(skillKey, 1);
          // Store quality bonus for next track release
          if (result.qualityBonus > 0) gsm.addTrackQualityBonus(result.qualityBonus);
          UIFactory.createFeedbackToast(
            this,
            this.cameras.main.width / 2,
            this.cameras.main.height - 96,
            'ТРЕНИРОВКА',
            `${label}: +1 уровень${result.qualityBonus > 0 ? `  |  Бонус трека: +${result.qualityBonus}%` : ''}`,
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

  // =================== TRACK LIFE WIDGET ===================

  private renderTrackLifeWidget() {
    // Clean up previous widget
    if (this.trackWidgetContainer) {
      this.trackWidgetContainer.destroy();
      this.trackWidgetContainer = null;
    }

    const tm = TrackManager.getInstance();
    const activeTracks = tm.getActivePostReleaseTracks();

    if (activeTracks.length === 0) return;

    const width = this.cameras.main.width;
    const isMobile = width < 480;
    const widgetW = isMobile ? Math.min(width - 10, 200) : Math.min(220, width * 0.3);
    const widgetX = width - widgetW - 8;
    const widgetTopOffset = 6;
    const widgetY = isMobile ? Math.max(90, this.hudBottomY + widgetTopOffset) : this.hudBottomY + widgetTopOffset;
    const maxVisible = this.trackWidgetCollapsed ? 0 : Math.min(4, activeTracks.length);

    this.trackWidgetContainer = this.add.container(0, 0).setDepth(50);

    // Toggle button (collapse/expand)
    const toggleY = widgetY;
    const toggleLabel = this.trackWidgetCollapsed
      ? `📈 Треки (${activeTracks.length}) ▸`
      : `📈 Треки (${activeTracks.length}) ▾`;

    const toggleBtn = this.add.text(width - 8, toggleY, toggleLabel, {
      fontFamily: 'Arial', fontSize: `${isMobile ? 10 : 11}px`,
      color: '#b8c8ff', backgroundColor: '#1a1525',
      padding: { x: 6, y: 3 },
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(51);

    toggleBtn.on('pointerdown', () => {
      this.trackWidgetCollapsed = !this.trackWidgetCollapsed;
      this.renderTrackLifeWidget();
    });

    this.trackWidgetContainer.add(toggleBtn);

    if (maxVisible === 0) return;

    const cardH = isMobile ? 56 : 86;
    const cardGap = 4;
    const startY = toggleY + 22;

    activeTracks.slice(0, maxVisible).forEach((track, i) => {
      const cardY = startY + i * (cardH + cardGap);
      this.renderTrackWidgetCard(track, widgetX, cardY, widgetW, cardH, isMobile);
    });
  }

  private renderTrackWidgetCard(
    track: ReleasedTrack, x: number, y: number, w: number, h: number, isMobile: boolean
  ) {
    if (!this.trackWidgetContainer) return;

    // Card background
    const cardBg = this.add.graphics().setDepth(50);
    cardBg.fillStyle(0x111525, 0.92);
    cardBg.fillRoundedRect(x, y, w, h, 8);
    cardBg.lineStyle(1, 0x3a4a7a, 0.6);
    cardBg.strokeRoundedRect(x, y, w, h, 8);
    this.trackWidgetContainer.add(cardBg);

    const textX = x + 8;
    const sparkW = Math.round(w * 0.26);
    const sparkX = x + w - sparkW - 6;

    // Track name (truncated)
    const maxNameLen = isMobile ? 12 : 16;
    const displayName = track.name.length > maxNameLen
      ? track.name.substring(0, maxNameLen) + '…'
      : track.name;

    this.trackWidgetContainer.add(
      this.add.text(textX, y + 5, `🎵 ${displayName}`, {
        fontFamily: 'Arial', fontSize: `${isMobile ? 9 : 10}px`,
        color: '#e0e0ff', fontStyle: 'bold',
      }).setDepth(51)
    );

    // Status line
    const dayNum = track.postReleaseDay + 1;
    const statusTexts = ['набирает обороты', 'на подъёме', 'пик интереса', 'затухает'];
    const statusIdx = Math.min(track.postReleaseDay, statusTexts.length - 1);
    const status = `День ${dayNum}/${POST_RELEASE_DAYS} · ${statusTexts[statusIdx]}`;
    
    this.trackWidgetContainer.add(
      this.add.text(textX, y + (isMobile ? 18 : 20), status, {
        fontFamily: 'Arial', fontSize: `${isMobile ? 8 : 9}px`,
        color: '#8fb8ff',
      }).setDepth(51)
    );

    // Daily gain metrics
    const lastGain = track.dailyGains.length > 0
      ? track.dailyGains[track.dailyGains.length - 1]
      : null;
    if (lastGain) {
      const gainParts = [
        `+${this.fmtNum(lastGain.views)}👁`,
        `+${this.fmtNum(lastGain.fans)}👥`,
      ];
      if (lastGain.revenue > 0) {
        gainParts.push(`+$${this.fmtNum(lastGain.revenue)}`);
      }
      const gainText = gainParts.join('  ');
      this.trackWidgetContainer.add(
        this.add.text(textX, y + (isMobile ? 33 : 35), gainText, {
          fontFamily: 'Arial', fontSize: `${isMobile ? 8 : 9}px`,
          color: '#a0ffcf',
        }).setDepth(51)
      );
    }

    // Sparkline
    if (track.dailyGains.length > 0) {
      this.drawSparkline(sparkX, y + 8, sparkW, h - 16, track.dailyGains);
    }
    // Compact widget: only key metrics to avoid text overlap.
  }

  private drawSparkline(x: number, y: number, w: number, h: number, dailyGains: ReleasedTrack['dailyGains']) {
    if (!this.trackWidgetContainer || dailyGains.length === 0) return;

    const g = this.add.graphics().setDepth(51);
    const values = dailyGains.map(d => d.views);
    const maxVal = Math.max(1, ...values);
    const minVal = Math.min(...values);
    const range = Math.max(1, maxVal - minVal);

    // Determine trend for color
    const lastVal = values[values.length - 1];
    const prevVal = values.length > 1 ? values[values.length - 2] : lastVal;
    const trendColor = lastVal >= prevVal ? 0x00e676 : 0xff5252;

    // Draw area fill
    g.beginPath();
    g.fillStyle(trendColor, 0.12);
    const stepX = values.length > 1 ? w / (values.length - 1) : w;

    values.forEach((val, i) => {
      const px = x + i * stepX;
      const py = y + h - ((val - minVal) / range) * h;
      if (i === 0) {
        g.moveTo(px, y + h);
        g.lineTo(px, py);
      } else {
        g.lineTo(px, py);
      }
    });
    g.lineTo(x + (values.length - 1) * stepX, y + h);
    g.closePath();
    g.fillPath();

    // Draw line
    g.lineStyle(1.5, trendColor, 0.8);
    g.beginPath();
    values.forEach((val, i) => {
      const px = x + i * stepX;
      const py = y + h - ((val - minVal) / range) * h;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    });
    g.strokePath();

    // Dot at last point
    const lastPx = x + (values.length - 1) * stepX;
    const lastPy = y + h - ((lastVal - minVal) / range) * h;
    g.fillStyle(trendColor, 1);
    g.fillCircle(lastPx, lastPy, 2.5);

    this.trackWidgetContainer.add(g);
  }

  private fmtNum(v: number): string {
    if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
    if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
    return String(v);
  }

  // =================== PAYOUT PROCESSING ===================

  private processPendingPayouts() {
    if (this.pendingCycleComplete.length === 0) return;

    const trackId = this.pendingCycleComplete.shift()!;
    const track = TrackManager.getInstance().getTrackById(trackId);
    if (!track) {
      // Try next
      if (this.pendingCycleComplete.length > 0) {
        this.time.delayedCall(300, () => this.processPendingPayouts());
      }
      return;
    }

    UIFactory.createFeedbackToast(
      this,
      this.cameras.main.width / 2,
      Math.max(130, this.cameras.main.height * 0.24),
      '📊 ЦИКЛ ТРЕКА ЗАВЕРШЁН',
      `"${track.name}" — итоговая сводка готова`,
      false,
    );

    this.time.delayedCall(900, () => {
      if (!this.scene.isActive('HubScene')) return;
      this.scene.pause();
      this.scene.launch('TrackSummaryPanel', { trackId: track.id });
    });
  }

  private checkForTrackPayouts(): boolean {
    const payoutTrack = TrackManager.getInstance().consumeNextPayoutNotification();
    if (!payoutTrack) return false;

    UIFactory.createFeedbackToast(
      this,
      this.cameras.main.width / 2,
      Math.max(130, this.cameras.main.height * 0.24),
      '📊 ЦИКЛ ТРЕКА ЗАВЕРШЁН',
      `"${payoutTrack.name}" — итоговая сводка готова`,
      false,
    );

    this.time.delayedCall(700, () => {
      if (!this.scene.isActive('HubScene')) return;
      this.notificationsShownThisResume = false;
      this.scene.pause();
      this.scene.launch('TrackSummaryPanel', { trackId: payoutTrack.id });
    });

    return true;
  }

  // --- QUESTS WIDGET ---

  private renderQuestWidget() {
    if (this.questWidgetContainer) {
      this.questWidgetContainer.destroy();
      this.questWidgetContainer = null;
    }

    const width = this.cameras.main.width;
    if (width < 900) return; // Only for PC/Desktop

    const state = GameStateManager.getInstance().getState();
    if (state.devOverrides?.taskPanelEnabled === false) {
      return;
    }

    const questsData = QuestManager.getInstance().getActiveQuests();
    if (questsData.length === 0) return;

    this.questWidgetContainer = this.add.container(0, 0).setDepth(45);

    const widgetW = 316;
    const widgetX = 16;
    const widgetTopOffset = 6;
    const widgetY = this.hudBottomY + widgetTopOffset;
    const titleW = widgetW - 74;
    const descW = widgetW - 88;
    const rowLayouts = questsData.map(({ quest, progress }) => {
      const measureTitle = this.add.text(-1000, -1000, quest.title, {
        fontFamily: 'Arial',
        fontSize: '13px',
        fontStyle: quest.type === 'main' ? 'bold' : undefined,
        wordWrap: { width: titleW }
      }).setVisible(false);
      const measureDesc = this.add.text(-1000, -1000, quest.description, {
        fontFamily: 'Arial',
        fontSize: '11px',
        wordWrap: { width: descW }
      }).setVisible(false);
      const rowH = Math.max(72, 18 + measureTitle.height + 4 + measureDesc.height + 20);
      measureTitle.destroy();
      measureDesc.destroy();
      return { quest, progress, rowH };
    });
    const bgH = 48 + rowLayouts.reduce((sum, row) => sum + row.rowH, 0);
    // Widget background
    const bg = this.add.graphics();
    bg.fillStyle(0x111525, 0.92);
    bg.fillRoundedRect(widgetX, widgetY, widgetW, bgH, 8);
    bg.lineStyle(1, 0x3a4a7a, 0.6);
    bg.strokeRoundedRect(widgetX, widgetY, widgetW, bgH, 8);
    this.questWidgetContainer!.add(bg);

    const titleStr = `🎯 ЗАДАНИЯ (ЭТАП ${state.stage})`;
    const title = this.add.text(widgetX + 15, widgetY + 10, titleStr, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold'
    });
    this.questWidgetContainer!.add(title);

    let currentY = widgetY + 44;
    
    rowLayouts.forEach(({ quest, progress, rowH }) => {
      const rowTop = currentY;
      const footerY = rowTop + rowH - 22;

      // Icon
      const icon = this.add.text(widgetX + 14, rowTop + 18, quest.icon, { fontSize: '20px' })
        .setOrigin(0, 0.5)
        .setPadding(0, 3, 0, 0);
      this.questWidgetContainer!.add(icon);

      // Title
      const qt = this.add.text(widgetX + 44, rowTop, quest.title, {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: quest.type === 'main' ? '#dbe7ff' : '#b8c8ff',
        fontStyle: quest.type === 'main' ? 'bold' : undefined,
        wordWrap: { width: titleW }
      });
      this.questWidgetContainer!.add(qt);

      // Action hint (secondary hierarchy)
      const actionHint = this.add.text(widgetX + 44, rowTop + qt.height + 3, quest.description, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#8ea2c9',
        wordWrap: { width: descW }
      });
      this.questWidgetContainer!.add(actionHint);

      const footerBaseY = actionHint.y + actionHint.height + 6;

      if (progress.completed && !progress.rewardClaimed) {
        // Claim Button
        const claimBg = this.add.graphics();
        claimBg.fillStyle(0x0f5132, 1);
        claimBg.fillRoundedRect(widgetX + 44, footerBaseY - 2, 92, 20, 4);
        this.questWidgetContainer!.add(claimBg);

        const claimBtn = this.add.text(widgetX + 90, footerBaseY + 8, 'ЗАБРАТЬ', {
          fontFamily: 'Arial',
          fontSize: '11px',
          color: '#4ade80',
          fontStyle: 'bold'
        }).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true }).setDepth(50);
        
        claimBtn.on('pointerdown', () => {
          this.claimQuestReward(quest.id);
        });
        
        this.questWidgetContainer!.add(claimBtn);
      } else {
        // Progress text
        const progStr = `${progress.current} / ${quest.target}`;
        const progColor = progress.completed ? '#4ade80' : '#8892b0';
        
        const qp = this.add.text(widgetX + 44, footerBaseY, progStr, {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: progColor,
          fontStyle: quest.type === 'main' ? 'bold' : undefined
        });
        this.questWidgetContainer!.add(qp);
      }

      const qr = this.add.text(widgetX + widgetW - 14, footerBaseY, quest.rewardLabel, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#fcd34d',
        fontStyle: 'bold'
      }).setOrigin(1, 0);
      this.questWidgetContainer!.add(qr);

      currentY += rowH;
    });

    this.checkQuestNotifications();
  }

  private claimQuestReward(questId: string) {
    const res = QuestManager.getInstance().claimReward(questId);
    if (res) {
      UIFactory.createToast(
        this, 
        this.cameras.main.width / 2, 
        this.cameras.main.height / 2, 
        `Выполнено!\n${res.quest.rewardLabel}`
      );
      this.updateAll();
    }
  }

  private checkQuestNotifications() {
    const completed = QuestManager.getInstance().consumeRecentlyCompleted();
    if (completed.length > 0) {
      UIFactory.createToast(
        this,
        this.cameras.main.width / 2,
        Math.max(160, this.cameras.main.height * 0.28),
        `Задание выполнено!\nЗаберите награду.`
      );
    }
  }
}

