import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { TrackManager } from '../core/TrackManager';
import { QuestManager } from '../core/QuestManager';
import type { ReleasedTrack } from '../core/TrackManager';
import { ActionsConfig } from '../data/ActionsConfig';
import { StageProgression } from '../logic/StageProgression';
import { UIFactory } from '../ui/UIFactory';
import { RS } from '../ui/ResponsiveScale';
import { CutsceneManager } from '../narrative/CutsceneManager';
import { getDaysUntilNextStage1Control, getDaysUntilStage1Final } from '../data/SchoolTimeline';
import { POST_RELEASE_DAYS } from '../data/TrackConfig';
import type { PlayerState } from '../core/PlayerState';
import { I18n } from '../i18n/I18n';

type TabKey = 'home' | 'music' | 'work' | 'career' | 'skills';

export default class HubScene extends Phaser.Scene {
  private currentTab: TabKey = 'home';
  private resizeBound = false;
  private navHeight = 72;
  private notificationsShownThisResume = false; 
  private pendingStageUp: any = null; 
  private trackWidgetContainer: Phaser.GameObjects.Container | null = null;
  private trackWidgetCollapsed = false;
  private pendingCycleComplete: string[] = []; 
  private questWidgetContainer: Phaser.GameObjects.Container | null = null;
  private questPanelCollapsed = false;
  private hudBottomY = 0;
  private debugToggleKey?: Phaser.Input.Keyboard.Key;

  // Mobile HUD track carousel
  private trackCarouselContainer: Phaser.GameObjects.Container | null = null;
  private trackCarouselMaskGfx: Phaser.GameObjects.Graphics | null = null;
  private trackCarouselTimer: Phaser.Time.TimerEvent | null = null;
  private trackCarouselIdx = 0;
  private trackCarouselRect: { x: number; y: number; w: number; h: number } | null = null;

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
  private cardsMaskGfx: Phaser.GameObjects.Graphics | null = null;

  // Scroll state for cards area (mobile-safe drag)
  private cardsBaseY = 0;
  private cardsScrollEnabled = false;
  private cardsScrollMinY = 0;
  private cardsScrollMaxY = 0;
  private cardsScrollDragging = false;
  private cardsScrollStartPointerY = 0;
  private cardsScrollStartContainerY = 0;

  constructor() {
    super('HubScene');
  }

  init(data: { tab?: TabKey } = {}) {
    this.currentTab = data.tab ?? this.currentTab;
    this.resizeBound = false;
    this.notificationsShownThisResume = false; // Reset on init
    // Reset carousel state on scene restart/resize
    this.trackCarouselIdx = 0;
    if (this.trackCarouselTimer) {
      this.trackCarouselTimer.remove(false);
      this.trackCarouselTimer = null;
    }
    this.trackCarouselContainer = null;
    this.trackCarouselMaskGfx = null;
    this.trackCarouselRect = null;
    this.cardsMaskGfx = null;
    this.cardsScrollEnabled = false;
    this.cardsScrollDragging = false;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    this.navHeight = RS.navH(height);

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off('resize', this.handleResize, this);
        this.input.off('pointerdown', this.onCardsPointerDown, this);
        this.input.off('pointermove', this.onCardsPointerMove, this);
        this.input.off('pointerup', this.onCardsPointerUp, this);
        this.input.off('pointerupoutside', this.onCardsPointerUp, this);
        this.cardsScrollDragging = false;
        this.cardsScrollEnabled = false;
        if (this.cardsMaskGfx) {
          this.cardsMaskGfx.destroy();
          this.cardsMaskGfx = null;
        }
        this.resizeBound = false;
        if (this.debugToggleKey) {
          this.debugToggleKey.off('down');
          this.debugToggleKey.destroy();
          this.debugToggleKey = undefined;
        }
      });
    }

    if (import.meta.env.DEV && this.input.keyboard) {
      this.debugToggleKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F8);
      this.debugToggleKey.on('down', () => {
        if (this.scene.isActive('DebugPanel')) {
          this.scene.stop('DebugPanel');
          return;
        }
        this.scene.launch('DebugPanel');
      });
    }

    // On mobile, start with track widget collapsed so it doesn't cover action cards
    if (RS.isMobile(width)) {
      this.trackWidgetCollapsed = true;
      this.questPanelCollapsed = true;
    }

    this.createAtmosphere(width, height);
    this.hudBottomY = this.createHUD(width, height);
    this.createPremiumShopButton(width, height);
    
    const cardsGap = Phaser.Math.Clamp(Math.round(height * 0.012), 6, 16);
    this.cardsContainer = this.add.container(0, this.hudBottomY + cardsGap);
    this.navContainer = this.add.container(0, height - this.navHeight);
    this.cardsBaseY = this.hudBottomY + cardsGap;

    this.createBottomNav(width, this.navHeight);

    this.input.on('pointerdown', this.onCardsPointerDown, this);
    this.input.on('pointermove', this.onCardsPointerMove, this);
    this.input.on('pointerup', this.onCardsPointerUp, this);
    this.input.on('pointerupoutside', this.onCardsPointerUp, this);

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
    // Cover entire viewport while preserving aspect ratio to avoid side bars.
    const bg = this.add.image(width / 2, height / 2, 'hub_bg');
    const src = bg.texture.getSourceImage() as { width?: number; height?: number };
    const texW = Math.max(1, src?.width ?? width);
    const texH = Math.max(1, src?.height ?? height);
    const scale = Math.max(width / texW, height / texH);
    bg.setScale(scale);
    this.add.rectangle(0, 0, width, height, 0x080411, 0.75).setOrigin(0);

    // Accent glow behind cards
    const glow = this.add.graphics();
    glow.fillStyle(0x7b2cbf, 0.1);
    glow.fillCircle(width / 2, height / 2, 200);
  }

  private createHUD(width: number, height: number): number {
    const pad = RS.sidePad(width);
    const panelX = pad;
    const panelW = width - pad * 2;
    const panelY = Math.round(height * 0.012);
    const isMobile = RS.isMobile(width);

    const panelH = RS.hudH(width, height);

    const bg = this.add.graphics();
    bg.fillStyle(0x1a1525, 0.9);
    bg.fillRoundedRect(panelX, panelY, panelW, panelH, RS.radius(width));
    bg.lineStyle(2, 0x9d4edd, 0.5);
    bg.strokeRoundedRect(panelX, panelY, panelW, panelH, RS.radius(width));

    const titleY = panelY + Math.round(panelH * 0.09);
    


const leftX  = panelX + Math.round(panelW * 0.04);
      const rightBlockWidth = Math.round(panelW * 0.35); // Estimated width of block
      const rightX = Math.round(width / 2) - Math.round(rightBlockWidth / 2) + Math.round(width * 0.05);

      // Adaptive row positions based on panel height
      const rowCount = isMobile ? 4 : 3;
      const rowSpacing = (panelH - Math.round(panelH * 0.22) - Math.round(panelH * 0.14)) / rowCount;
      const rowBaseY = panelY + Math.round(panelH * 0.22);
      const row1Y = rowBaseY;
      const row2Y = rowBaseY + Math.round(rowSpacing);
      const row3Y = rowBaseY + Math.round(rowSpacing * 2);
      const row4Y = isMobile ? rowBaseY + Math.round(rowSpacing * 3) : row3Y;

      // Title — larger on mobile for clear readability
      const titleFs = isMobile
        ? Math.max(14, Math.round(width * 0.038))
        : RS.captionFs(width);
      this.TopPhaseStageText = this.add.text(width / 2, titleY, '', {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${titleFs}px`,
        color: '#e0aaff',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      // Stats font — ensure minimum readability on mobile
      const statFs = isMobile
        ? Math.max(12, Math.round(width * 0.034))
        : RS.captionFs(width);

      // Column widths for overflow protection
      const leftColMaxW  = Math.max(100, Math.round(panelW * 0.35));
      const rightColMaxW = Math.max(100, Math.round(panelW * 0.45));

      const style: Phaser.Types.GameObjects.Text.TextStyle = {
        fontFamily: 'monospace',
        fontSize: `${statFs}px`,
        color: '#fff',
        wordWrap: isMobile ? { width: leftColMaxW } : undefined,
        maxLines: 1,
        align: 'left'
      };
      const rightStyle: Phaser.Types.GameObjects.Text.TextStyle = {
        ...style,
        wordWrap: isMobile ? { width: rightColMaxW } : undefined,
        align: 'left'
      };

      this.moneyText  = this.add.text(leftX, row1Y, '', style).setOrigin(0, 0);
      this.energyText = this.add.text(leftX, row2Y, '', style).setOrigin(0, 0);

      if (isMobile) {
        this.moodText  = this.add.text(leftX, row3Y, '', style).setOrigin(0, 0);
        this.studyText = this.add.text(leftX, row4Y, '', style).setOrigin(0, 0);
        this.fansText  = this.add.text(rightX, row1Y, '', rightStyle).setOrigin(0, 0);
        this.popText   = this.add.text(rightX, row2Y, '', rightStyle).setOrigin(0, 0);
      } else {
        this.studyText = this.add.text(leftX, row3Y, '', style).setOrigin(0, 0);
        this.moodText  = this.add.text(rightX, row1Y, '', rightStyle).setOrigin(0, 0);
        this.fansText  = this.add.text(rightX, row2Y, '', rightStyle).setOrigin(0, 0);
        this.popText   = this.add.text(rightX, row3Y, '', rightStyle).setOrigin(0, 0);
      }

    // Carousel clipping rect: mobile, rows 3-4 of right column
    if (isMobile) {
      const rightEdge = panelX + panelW - 6;
      this.trackCarouselRect = {
        x: rightX,
        y: row3Y - 2,
        w: rightEdge - rightX,
        h: row4Y + statFs + 6 - (row3Y - 2),
      };
    } else {
      this.trackCarouselRect = null;
    }

    const msgFs = isMobile
      ? Math.max(10, Math.round(width * 0.026))
      : RS.tinyFs(width);
    this.messageText = this.add.text(
      width / 2,
      panelY + panelH - (isMobile ? 8 : Math.round(panelH * 0.1)),
      '',
      {
        fontFamily: 'Arial',
        fontSize: `${msgFs}px`,
        color: '#ffaaaa',
        fontStyle: 'bold',
        wordWrap: { width: panelW - 20 },
      }
    ).setOrigin(0.5, 1);

    return panelY + panelH;
  }

  private createPremiumShopButton(width: number, height: number) {
    const pad = RS.sidePad(width);
    const panelX = pad;
    const panelW = width - pad * 2;
    const panelY = Math.round(height * 0.012);
    const isMobile = RS.isMobile(width);
    const isXS = RS.isXS(width);
    const panelH = RS.hudH(width, height);

    const iconRadius = Phaser.Math.Clamp(Math.round(width * 0.018), isXS ? 10 : 12, 17);
    const journalX = panelX + panelW - iconRadius - 24;
    const journalY = panelY + iconRadius + (isXS ? 4 : 8);
    const shopX = journalX - iconRadius * 2 - (isMobile ? 12 : RS.tinyFs(width) * 4);
    const shopY = journalY;
    const settingsX = shopX - iconRadius * 2 - (isMobile ? 12 : RS.tinyFs(width) * 4);
    const settingsY = journalY;

    // Bg
    const journalBg = this.add.circle(journalX, journalY, iconRadius, 0x22314f, 0.95).setStrokeStyle(1.2, 0x6d84bb, 0.8).setDepth(20).setInteractive({ useHandCursor: true });
    const shopBg = this.add.circle(shopX, shopY, iconRadius, 0x3a0ca3, 0.95).setStrokeStyle(1.2, 0xb29dff, 0.8).setDepth(20).setInteractive({ useHandCursor: true });
    const settingsBg = this.add.circle(settingsX, settingsY, iconRadius, 0x1f2937, 0.95).setStrokeStyle(1.2, 0x8b5cf6, 0.8).setDepth(20).setInteractive({ useHandCursor: true });

    // Icons
    const fontStr = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", Arial, sans-serif';
    const iconStyle = { fontSize: `${Phaser.Math.Clamp(iconRadius * 1.2, 16, Math.min(width, height) * 0.05)}px`, fontFamily: fontStr };
    const journalIcon = this.add.text(journalX, journalY, '📜', iconStyle).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21).setInteractive({ useHandCursor: true });
    const shopIcon = this.add.text(shopX, shopY, '🛒', iconStyle).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21).setInteractive({ useHandCursor: true });
    const settingsIcon = this.add.text(settingsX, settingsY, '⚙️', iconStyle).setOrigin(0.5).setPadding(0, 3, 0, 0).setDepth(21).setInteractive({ useHandCursor: true });

    // Events
    journalBg.on('pointerover', () => journalBg.setFillStyle(0x2d4268, 0.98)).on('pointerout', () => journalBg.setFillStyle(0x22314f, 0.95)).on('pointerdown', () => this.launchPanel('EventHistoryPanel'));
    journalIcon.on('pointerdown', () => this.launchPanel('EventHistoryPanel'));
    
    shopBg.on('pointerover', () => shopBg.setFillStyle(0x5a189a, 0.98)).on('pointerout', () => shopBg.setFillStyle(0x3a0ca3, 0.95)).on('pointerdown', () => this.launchPanel('PremiumShopPanel'));
    shopIcon.on('pointerdown', () => this.launchPanel('PremiumShopPanel'));
    
    settingsBg.on('pointerover', () => settingsBg.setFillStyle(0x374151, 0.98)).on('pointerout', () => settingsBg.setFillStyle(0x1f2937, 0.95)).on('pointerdown', () => this.launchPanel('SettingsPanel'));
    settingsIcon.on('pointerdown', () => this.launchPanel('SettingsPanel'));

    if (!isMobile) {
      const hintStyle = { fontFamily: 'Arial', fontSize: `${RS.tinyFs(width) - 2}px`, color: '#b5b8d6' };
      this.add.text(journalX, Math.min(panelY + panelH - 2, journalY + iconRadius + 3), I18n.t('Журнал'), hintStyle).setOrigin(0.5, 0).setDepth(21);
      this.add.text(shopX, Math.min(panelY + panelH - 2, shopY + iconRadius + 3), I18n.t('Магазин'), hintStyle).setOrigin(0.5, 0).setDepth(21);
      this.add.text(settingsX, Math.min(panelY + panelH - 2, settingsY + iconRadius + 3), I18n.t('Настр.'), hintStyle).setOrigin(0.5, 0).setDepth(21);
    }
  }

  private updateAll() {
    this.updateHUDText();
    this.rebuildCards();
    this.renderTrackLifeWidget();
    this.renderQuestWidget();
    this.renderMobileTrackCarousel();
  }

  private getHubToastY(): number {
    const h = this.cameras.main.height;
    const safeGap = Phaser.Math.Clamp(Math.round(h * 0.045), 24, 40);
    return h - this.navHeight - safeGap;
  }

  private onCardsPointerDown(pointer: Phaser.Input.Pointer) {
    if (!this.cardsScrollEnabled) return;
    

    this.cardsScrollDragging = true;
    this.cardsScrollStartPointerY = pointer.y;
    this.cardsScrollStartContainerY = this.cardsContainer.y;
  }

  private onCardsPointerMove(pointer: Phaser.Input.Pointer) {
    if (!this.cardsScrollDragging || !pointer.isDown) return;

    const nextY = Phaser.Math.Clamp(
      this.cardsScrollStartContainerY + (pointer.y - this.cardsScrollStartPointerY),
      this.cardsScrollMinY,
      this.cardsScrollMaxY,
    );
    this.cardsContainer.y = nextY;
  }

  private onCardsPointerUp() {
    this.cardsScrollDragging = false;
  }

  private applyCardsViewport(width: number, height: number, contentBottomLocal: number) {
    const maskTopY = this.cardsBaseY;
    const maskH = Math.max(0, height - maskTopY - this.navHeight);
      let finalContentBottom = contentBottomLocal + Math.round(height * 0.15);

    if (this.cardsMaskGfx) {
      this.cardsMaskGfx.destroy();
      this.cardsMaskGfx = null;
    }

    if (maskH > 0) {
      this.cardsMaskGfx = this.make.graphics();
      this.cardsMaskGfx.fillStyle(0xffffff);
      this.cardsMaskGfx.fillRect(0, maskTopY, width, maskH);
      this.cardsContainer.setMask(this.cardsMaskGfx.createGeometryMask());
      this.cardsMaskGfx.setVisible(false);
    }

    const viewportH = Math.max(0, maskH);
    const overflow = Math.max(0, finalContentBottom - viewportH);

    this.cardsScrollMinY = this.cardsBaseY - overflow;
    this.cardsScrollMaxY = this.cardsBaseY;
    this.cardsScrollEnabled = overflow > 2;

    if (!this.cardsScrollEnabled) {
      this.cardsContainer.y = this.cardsBaseY;
    } else {
      this.cardsContainer.y = Phaser.Math.Clamp(this.cardsContainer.y, this.cardsScrollMinY, this.cardsScrollMaxY);
    }
  }

  private updateHUDText() {
    const width = this.cameras.main.width;
    const isXS = RS.isMobile(width);
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const burnoutActive = gsm.isBurnoutActive(state);
    
    // Using simple translation lookup since those are core tokens
    const phaseTranslate = {
      'Morning': I18n.t('Утро'),
      'Day': I18n.t('День'),
      'Evening': I18n.t('Вечер')
    };
    const phaseStr = phaseTranslate[state.phase] || I18n.t('Утро');

    const stageName = isXS
      ? this.getCompactStageName(state.stage)
      : I18n.t(StageProgression.getStageInfoByLevel(state.stage).nameRu);
      
    const topLine = isXS
      ? `${I18n.t('Д')}${state.day} | ${phaseStr.toUpperCase()} | ${stageName.toUpperCase()}`
      : `${I18n.t('ДЕНЬ')} ${state.day} | ${phaseStr.toUpperCase()} | ${stageName.toUpperCase()}`;
    this.TopPhaseStageText.setText(topLine);

    const debtPart = state.livingCostDebt > 0 ? ` | ${I18n.t('Долг')} ${state.livingCostDebt}` : '';
    this.moneyText.setText(isXS ? `💵 ${state.money}${debtPart}` : `💵 ${I18n.t('Деньги:')} ${state.money}${debtPart}`);
    this.energyText.setText(isXS ? `⚡ ${state.energy}/100` : `⚡ ${I18n.t('Энергия:')} ${state.energy}/100`);
    
    if (state.stage === 1 && state.examsPassed === 0) {
      const daysToControl = getDaysUntilNextStage1Control(state.day);
      const daysToFinal = getDaysUntilStage1Final(state.day);
      const controlLabel = daysToControl === null
        ? `${I18n.t('финал')} ${daysToFinal}${I18n.t('д')}`
        : daysToControl === 0
          ? I18n.t('сегодня')
          : `${daysToControl}${I18n.t('д')}`;

      this.studyText.setText(
        isXS
          ? `📚 ${state.studyReadiness}% | 📝 ${controlLabel}`
          : `📚 ${I18n.t('Учёба:')} ${state.studyReadiness}% | ${I18n.t('Контр.:')} ${controlLabel}`
      );
    } else {
      this.studyText.setText(isXS ? `📚 ${I18n.t('Выпуск: ✔')}` : `📚 ${I18n.t('Школа: окончена')}`);
    }

    const burnoutSuffix = burnoutActive ? ` | 🔥 ${I18n.t('ВЫГОРАНИЕ')}` : '';
    this.moodText.setText(
      isXS
        ? `😊 ${state.mood}% 😰 ${state.stress}%`
        : `😊 ${I18n.t('Настр.:')} ${state.mood}% | 😰 ${I18n.t('Стресс:')} ${state.stress}%${burnoutSuffix}`
    );

    let fDisplay = state.fans.toString();
    if (state.fans >= 1000000) {
      fDisplay = `${Math.floor(state.fans / 1000000)}M`;
    } else if (state.fans >= 1000) {
      fDisplay = (state.fans / 1000).toFixed(1) + 'K';
    }
    this.fansText.setText(isXS ? `👥 ${fDisplay}` : `👥 ${I18n.t('Фанаты:')} ${fDisplay}`);
    this.popText.setText(isXS ? `⭐ ${state.popularity}%` : `🌟 ${I18n.t('Популярность:')} ${state.popularity}%`);

    if (state.creativeDebtLock && state.livingCostDebt > 0) {
      this.messageText.setText(`⚠ ${I18n.t('Оплати жильё')} (${state.livingCostDebt}), ${I18n.t('иначе запись треков заблокирована.')}`);
    } else if (gsm.getStoryObjectiveText()) {
      this.messageText.setText(gsm.getStoryObjectiveText() || '');
      this.messageText.setColor('#ffd27f');
    } else if (state.stage === 1) {
      const daysToControl = getDaysUntilNextStage1Control(state.day);
      const daysToFinal = getDaysUntilStage1Final(state.day);
      const schoolDone = state.examsPassed > 0;

      if (!schoolDone && daysToControl === 0) {
        this.messageText.setText(I18n.t('hub.school.controlToday'));
        this.messageText.setColor('#ff4444');
      } else if (!schoolDone && daysToControl === 1) {
        this.messageText.setText(I18n.t('hub.school.controlTomorrow'));
        this.messageText.setColor('#ffbb44');
      } else if (!schoolDone && daysToFinal === 0) {
        this.messageText.setText(I18n.t('hub.school.finalToday'));
        this.messageText.setColor('#ff4444');
      } else if (!schoolDone && daysToFinal === 1) {
        this.messageText.setText(I18n.t('hub.school.finalTomorrow'));
        this.messageText.setColor('#ffbb44');
      } else if (burnoutActive) {
        this.messageText.setText(I18n.t('hub.burnout.penaltyActive'));
        this.messageText.setColor('#ff8f6a');
      } else {
        this.messageText.setText('');
      }
    } else {
      if (burnoutActive) {
        this.messageText.setText(I18n.t('hub.burnout.reducedEfficiency'));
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
      { key: 'home', icon: '🏠', label: I18n.t('Дом') },
      { key: 'music', icon: '🎵', label: I18n.t('Музыка') },
      { key: 'work', icon: '💼', label: I18n.t('Работа') },
      { key: 'skills', icon: '🎓', label: I18n.t('Навыки') }
    ];

    if (showCareerTab) {
      tabs.splice(3, 0, { key: 'career', icon: '⭐', label: I18n.t('Карьера') });
    }

    const tabWidth = width / tabs.length;

    tabs.forEach((tab, i) => {
      const centerX = i * tabWidth + tabWidth / 2;
      
      const navIconSize = Phaser.Math.Clamp(Math.round(navHeight * 0.27), 16, 26);
      const iconTxt = this.add.text(centerX, Math.round(navHeight * 0.3), tab.icon, { fontSize: `${navIconSize}px` })
        .setOrigin(0.5)
        .setPadding(0, Math.max(2, Math.round(navIconSize * 0.2)), 0, 0);
      const labelTxt = this.add.text(centerX, Math.round(navHeight * 0.66), tab.label, { 
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: `${Phaser.Math.Clamp(Math.round(navHeight * 0.16), 10, 14)}px`, color: '#a39bc5' 
      }).setOrigin(0.5);

      const zone = this.add.zone(centerX, navHeight / 2, tabWidth, navHeight).setInteractive({ useHandCursor: true });
      
      const marker = this.add.graphics();
      marker.fillStyle(0x9d4edd, 1);
      marker.fillRect(i * tabWidth, 0, tabWidth, Math.max(3, Math.round(navHeight * 0.05)));
      marker.setVisible(this.currentTab === tab.key);

      zone.on('pointerdown', () => {
        this.currentTab = tab.key as TabKey;
        if (RS.isMobile(width) && this.currentTab === 'skills' && width <= 430) {
          this.questPanelCollapsed = true;
        }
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
    const height = this.cameras.main.height;
    const isMobile = RS.isMobile(width);
    const cardsGap = Phaser.Math.Clamp(Math.round(height * 0.012), 6, 16);
    this.cardsBaseY = this.hudBottomY + cardsGap;
    this.cardsContainer.y = this.cardsBaseY;
    this.cardsScrollEnabled = false;
    this.cardsScrollDragging = false;
    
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
          title: I18n.t('Засесть за Учебу'),
          sub: I18n.t('Поднять готовность к срезам и выпускным экзаменам.'),
          icon: '📚',
          allowedPhases: ['Morning', 'Day', 'Evening'],
          disabledReason: this.getActionUnavailableReason('do_homework', state),
          action: () => this.tryExecuteAction('do_homework'),
        });
      }
      cards.push({
        title: I18n.t('Сон и отдых'), sub: I18n.t('Пропустить фазу, снять стресс и выгорание'), icon: '🛌',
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
            ? I18n.t('hub.rest.deepRecovery')
            : I18n.t('hub.rest.normalRecovery'));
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
        title: I18n.t('Записать Музыку'),
        sub: burnoutActive
          ? I18n.t('hub.card.recordMusic.burnoutSub')
          : I18n.t('hub.card.recordMusic.sub'),
        icon: '🎙️',
        allowedPhases: ['Day', 'Evening'], // Usually studio stuff isn't done right before school
        disabledReason: debt.blocked ? I18n.t('hub.card.recordMusic.debtReason', { debt: debt.debt }) : undefined,
        action: () => {
          this.launchPanel('StudioPanel');
        }
      });
      cards.push({
        title: I18n.t('Релизы'), sub: I18n.t('hub.card.releases.sub'), icon: '📋',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchPanel('TrackHistoryPanel')
      });
      if (stageLevel >= 3) {
        cards.push({
          title: I18n.t('Концерты'), sub: I18n.t('hub.card.concerts.sub'), icon: '🎤',
          allowedPhases: ['Evening'],
          action: () => this.launchPanel('ConcertPanel')
        });
      }
      if (stageLevel >= 3) {
        cards.push({
          title: I18n.t('Клипы'), sub: I18n.t('hub.card.clips.sub'), icon: '🎬',
          allowedPhases: ['Day'], // Best lighting!
          action: () => this.launchPanel('ClipPanel')
        });
      }
    }
    else if (this.currentTab === 'work') {
      cards.push({
        title: I18n.t('Работа'),
        sub: burnoutActive
          ? I18n.t('hub.card.work.burnoutSub')
          : I18n.t('hub.card.work.sub'),
        icon: '🍔',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchPanel('WorkPanel')
      });
      cards.push({
        title: I18n.t('Магазин'), sub: I18n.t('hub.card.shop.sub'), icon: '🛒',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchPanel('EquipmentShopPanel')
      });
    }
    else if (this.currentTab === 'career') {
      if (stageLevel >= 4) {
        cards.push({
          title: I18n.t('Туры'), sub: I18n.t('hub.card.tours.sub'), icon: '🚐',
          allowedPhases: ['Morning', 'Day', 'Evening'],
          action: () => this.launchPanel('TourPanel')
        });
      }
    }
    else if (this.currentTab === 'skills') {
      cards.push({
        title: I18n.t('Текст +1'),
        sub: I18n.t('hub.card.skill.textSub'),
        icon: '📝',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('text', 'TapGame', I18n.t('Текст')),
      });
      cards.push({
        title: I18n.t('Биты +1'),
        sub: I18n.t('hub.card.skill.beatsSub'),
        icon: '🎹',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('beatmaking', 'TimingGame', I18n.t('Биты')),
      });
      cards.push({
        title: I18n.t('Флоу +1'),
        sub: I18n.t('hub.card.skill.flowSub'),
        icon: '🎤',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('flow', 'TimingGame', I18n.t('Флоу'), {
          timingRoundsOverride: 5,
          requiredSuccessHitsForLevel: 2,
        }),
      });
      cards.push({
        title: I18n.t('Сведение +1'),
        sub: I18n.t('hub.card.skill.mixingSub'),
        icon: '🎚️',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('mixing', 'TimingGame', I18n.t('Сведение')),
      });
      cards.push({
        title: I18n.t('Визуал +1'),
        sub: I18n.t('hub.card.skill.visualSub'),
        icon: '🎬',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('visual', 'HoldZoneGame', I18n.t('Визуал')),
      });
      cards.push({
        title: I18n.t('Харизма +1'),
        sub: I18n.t('hub.card.skill.charismaSub'),
        icon: '🔥',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('performance', 'HoldZoneGame', I18n.t('Харизма')),
      });
      cards.push({
        title: I18n.t('Промо +1'),
        sub: I18n.t('hub.card.skill.promoSub'),
        icon: '📣',
        allowedPhases: ['Morning', 'Day', 'Evening'],
        action: () => this.launchSkillMinigame('promotion', 'TapGame', I18n.t('Промо')),
      });
    }

    const visibleCards = cards;

    const emptyMessages: Record<TabKey, string> = {
      home: I18n.t('hub.empty.home'),
      music: I18n.t('hub.empty.music'),
      work: I18n.t('hub.empty.work'),
      career: I18n.t('hub.empty.career'),
      skills: I18n.t('hub.empty.skills'),
    };

    let yOffset = 0;
    const cardH = RS.cardH(width, height);
    const cardGap = RS.cardGap(width, height);

    // ── QUESTS SECTION ─────────────────
    if (isMobile) {
      const questsData = QuestManager.getInstance().getActiveQuests();
      if (questsData.length > 0) {
        const sectionW = RS.contentW(width);
        const sectionX = RS.contentX(width);
        const viewportH = Math.max(140, height - this.navHeight - yOffset - 8);
        const reservedCardsH = this.currentTab === 'skills'
          ? Math.max(180, Math.round(viewportH * 0.58))
          : Math.max(120, Math.round(viewportH * 0.4));
        const questBudgetH = Math.max(90, viewportH - reservedCardsH);
        const questScale = Phaser.Math.Clamp(questBudgetH / Math.max(1, questsData.length * 102), 0.78, 1);
        const questBodyFs = Math.max(9, Math.round(RS.tinyFs(width) * questScale));

        const dividerBg = this.add.graphics();
        dividerBg.fillStyle(0x121a30, 0.9);
        dividerBg.fillRoundedRect(sectionX, yOffset, sectionW, 28, 8);
        dividerBg.lineStyle(1, 0x37508a, 0.75);
        dividerBg.strokeRoundedRect(sectionX, yOffset, sectionW, 28, 8);

        const divLbl = this.add.text(sectionX + 10, yOffset + 14, `🎯 ${I18n.t('Задания')} · ${I18n.t('Этап')} ${state.stage}`, {
          fontFamily: 'Arial',
          fontSize: `${RS.tinyFs(width)}px`,
          color: '#c6d8ff',
          fontStyle: 'bold',
        }).setOrigin(0, 0.5);

        const toggleTx = this.add.text(sectionX + sectionW - 10, yOffset + 14, this.questPanelCollapsed ? '▸' : '▾', {
          fontFamily: 'Arial',
          fontSize: `${RS.bodyFs(width)}px`,
          color: '#c6d8ff',
          fontStyle: 'bold',
        }).setOrigin(1, 0.5);

        const toggleSection = () => {
          this.questPanelCollapsed = !this.questPanelCollapsed;
          this.rebuildCards();
          this.renderQuestWidget();
        };
        const headerZone = this.add.zone(sectionX, yOffset, sectionW, 28)
          .setOrigin(0)
          .setInteractive({ useHandCursor: true });
        headerZone.on('pointerdown', toggleSection);

        this.cardsContainer.add([dividerBg, divLbl, toggleTx, headerZone]);
        yOffset += 36;

        if (this.questPanelCollapsed) {
          yOffset += 4;
        } else {

          const qGapY = Math.max(6, Math.round(8 * questScale));
          const qCardW = RS.contentW(width);

          // Layout constants
          const PAD_X = Math.max(8, Math.round(10 * questScale));
          const PAD_Y = Math.max(6, Math.round(8 * questScale));
          const ICON_AREA = Phaser.Math.Clamp(Math.round(22 * questScale), 18, 28);
          const REWARD_AREA = Math.min(Math.round(96 * questScale), Math.round(qCardW * 0.34));
          const HEADER_H = Math.max(16, Math.round(20 * questScale));
          const FOOTER_H = Math.max(18, Math.round(22 * questScale));
          const GAP_H_B = Math.max(3, Math.round(4 * questScale));
          const GAP_B_F = Math.max(4, Math.round(6 * questScale));

          let questYCursor = yOffset;

          questsData.forEach(({ quest, progress }) => {
            const canClaim = progress.completed && !progress.rewardClaimed;
      const instruction = quest.description?.trim() || I18n.t('hub.quest.defaultInstruction');

            // ── Measure description height so card grows with text
            const _mDesc = this.add.text(-9999, -9999, instruction, {
              fontFamily: 'Arial',
              fontSize: `${questBodyFs}px`,
              wordWrap: { width: qCardW - PAD_X * 2 },
              maxLines: 2,
            }).setVisible(false);
            const descH = Math.ceil(_mDesc.height);
            _mDesc.destroy();

            const qCardH = PAD_Y + HEADER_H + GAP_H_B + descH + GAP_B_F + FOOTER_H + PAD_Y;
            const cardX = sectionX;
            const cardY = questYCursor;

            // ── BACKGROUND
            const qBg = this.add.graphics();
            qBg.fillStyle(canClaim ? 0x102c24 : 0x111828, 0.95);
            qBg.fillRoundedRect(cardX, cardY, qCardW, qCardH, 10);
            qBg.lineStyle(1.2, canClaim ? 0x4ade80 : 0x30466f, 0.8);
            qBg.strokeRoundedRect(cardX, cardY, qCardW, qCardH, 10);

            // ── HEADER: icon | title | reward
            const hY = cardY + PAD_Y;

            const iconTx = this.add.text(cardX + PAD_X, hY, quest.icon, {
              fontSize: '13px',
            }).setPadding(0, 2, 0, 0);

            const rewardLabel = quest.rewardLabel.length > 12
              ? `${quest.rewardLabel.slice(0, 11)}…`
              : quest.rewardLabel;
            const rewardTx = this.add.text(cardX + qCardW - PAD_X, hY, rewardLabel, {
              fontFamily: 'Arial',
              fontSize: `${questBodyFs}px`,
              color: '#ffd166',
              fontStyle: 'bold',
            }).setOrigin(1, 0);

            const titleAreaW = qCardW - PAD_X - ICON_AREA - REWARD_AREA - PAD_X;
            const titleTx = this.add.text(cardX + PAD_X + ICON_AREA, hY, quest.title, {
              fontFamily: 'Arial',
              fontSize: `${questBodyFs}px`,
              color: canClaim ? '#8ef0b5' : '#e6ecff',
              fontStyle: 'bold',
              wordWrap: { width: titleAreaW },
              maxLines: 1,
            });

            // ── BODY: description
            const bY = hY + HEADER_H + GAP_H_B;
            const instructionTx = this.add.text(cardX + PAD_X, bY, instruction, {
              fontFamily: 'Arial',
              fontSize: `${questBodyFs}px`,
              color: '#aab9db',
              wordWrap: { width: qCardW - PAD_X * 2 },
              maxLines: 2,
            });

            // ── FOOTER: left status/count + bar + right action/pct
            const fMidY = cardY + qCardH - PAD_Y - Math.round(FOOTER_H / 2);

            const target = Math.max(1, quest.target || 1);
            const current = Math.min(target, progress.current);
            const ratio = progress.completed ? 1 : Phaser.Math.Clamp(current / target, 0, 1);

            this.cardsContainer.add([qBg, iconTx, rewardTx, titleTx, instructionTx]);

            if (canClaim) {
              // Left: I18n.t('Готово к выдаче')  |  Right: I18n.t('Забрать') button
              const statusTx = this.add.text(cardX + PAD_X, fMidY, I18n.t('Готово к выдаче'), {
                fontFamily: 'Arial',
                fontSize: `${Math.max(questBodyFs - 1, 9)}px`,
                color: '#72e5a1',
                fontStyle: 'bold',
              }).setOrigin(0, 0.5);

              const claimBtn = this.add.text(cardX + qCardW - PAD_X, fMidY, I18n.t('Забрать'), {
                fontFamily: 'Arial',
                fontSize: `${questBodyFs}px`,
                color: '#0b0b0b',
                backgroundColor: '#4ade80',
                padding: { x: 8, y: 4 },
                fontStyle: 'bold',
              }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
              claimBtn.on('pointerdown', () => this.claimQuestReward(quest.id));

              this.cardsContainer.add([statusTx, claimBtn]);
            } else {
              // Left: "N/M"  |  Bar (middle)  |  Right: "XX%"
              const countLabel = `${current}/${target}`;
              const pctLabel = `${Math.round(ratio * 100)}%`;
              const smallFs = Math.max(questBodyFs - 1, 9);

              const countTx = this.add.text(cardX + PAD_X, fMidY, countLabel, {
                fontFamily: 'Arial',
                fontSize: `${smallFs}px`,
                color: '#8ca3d2',
              }).setOrigin(0, 0.5);

              const pctTx = this.add.text(cardX + qCardW - PAD_X, fMidY, pctLabel, {
                fontFamily: 'Arial',
                fontSize: `${smallFs}px`,
                color: '#9fb5de',
              }).setOrigin(1, 0.5);

              const barH = Math.max(4, Math.round(5 * questScale));
              const barStartX = cardX + PAD_X + 32;
              const barEndX = cardX + qCardW - PAD_X - 28;
              const barW = Math.max(10, barEndX - barStartX);

              const barBg = this.add.graphics();
              barBg.fillStyle(0x222c47, 0.85);
              barBg.fillRoundedRect(barStartX, fMidY - Math.round(barH / 2), barW, barH, 2);

              const barFill = this.add.graphics();
              barFill.fillStyle(0x5aa6ff, 0.95);
              barFill.fillRoundedRect(
                barStartX, fMidY - Math.round(barH / 2),
                Math.max(4, Math.round(barW * ratio)), barH, 2
              );

              this.cardsContainer.add([countTx, barBg, barFill, pctTx]);
            }

            questYCursor += qCardH + qGapY;
          });

          yOffset = questYCursor - qGapY + 6;
        }
      }
    }

    if (visibleCards.length === 0) {
      const msg = this.add.text(width / 2, yOffset + 56, emptyMessages[this.currentTab], {
        fontFamily: 'Arial', fontSize: `${RS.captionFs(width)}px`, color: '#a39bc5', align: 'center',
        wordWrap: { width: RS.contentW(width) },
      }).setOrigin(0.5);
      this.cardsContainer.add(msg);
      return;
    }

    // Skills tab: 3-column grid layout
    if (this.currentTab === 'skills') {
      const cols = width <= 480 ? 2 : 3;
      const gridGap = RS.cardGap(width, height);
      const totalWidth = RS.contentW(width);
      const startX = RS.contentX(width);
      const cellW = Math.floor((totalWidth - gridGap * (cols - 1)) / cols);
      
      const totalRows = Math.ceil(visibleCards.length / cols);
      const lastRowItems = visibleCards.length % cols || cols;
      const availableH = Math.max(120, height - RS.navH(height) - yOffset - 8);
      const idealCellH = Math.round(cellW * 0.84);
      const fitCellH = Math.floor((availableH - gridGap * (totalRows - 1)) / totalRows);
      const cellH = Phaser.Math.Clamp(
        Math.min(idealCellH, fitCellH),
        Math.max(72, Math.round(cellW * 0.58)),
        Math.round(cellW * 0.92),
      );
      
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
        const cy = yOffset + row * (cellH + gridGap);
        
        const cardBg = this.add.graphics();
        const alpha = isDisabled ? 0.42 : 0.85;
        cardBg.fillStyle(0x1a1525, alpha);
        const rad = RS.radius(width);
        cardBg.fillRoundedRect(cx, cy, cellW, cellH, rad);
        
        if (!isDisabled) {
          cardBg.lineStyle(1.5, 0x9d4edd, 0.5);
          cardBg.strokeRoundedRect(cx, cy, cellW, cellH, rad);
        } else {
          cardBg.lineStyle(1, 0x5a5773, 0.45);
          cardBg.strokeRoundedRect(cx, cy, cellW, cellH, rad);
        }
        
        const iconSize = Phaser.Math.Clamp(Math.round(cellW * 0.30), 22, 40);
        const iconTx = this.add.text(cx + cellW / 2, cy + cellH * 0.38, c.icon, {
          fontSize: `${iconSize}px`
        }).setOrigin(0.5, 0.5).setPadding(0, Math.max(3, Math.round(iconSize * 0.18)), 0, 0);
        
        const titleTx = this.add.text(cx + cellW / 2, cy + cellH * 0.78, c.title, {
          fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
          fontSize: `${Phaser.Math.Clamp(Math.round(cellW * 0.14), 11, 18)}px`,
          color: isDisabled ? '#8e8aa6' : '#fff',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: cellW - 8 },
          maxLines: 1,
        }).setOrigin(0.5);
        
        this.cardsContainer.add([cardBg, iconTx, titleTx]);
        
        const zone = this.add.zone(cx, cy, cellW, cellH).setOrigin(0).setInteractive({ useHandCursor: true });
        
        let tapDownX = 0;
        let tapDownY = 0;
        zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          tapDownX = pointer.x;
          tapDownY = pointer.y;
        });

        zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
          if (Phaser.Math.Distance.Between(pointer.x, pointer.y, tapDownX, tapDownY) > 12) {
            return;
          }
          if (isDisabled) {
            UIFactory.createFeedbackToast(
              this,
              this.cameras.main.width / 2,
              this.getHubToastY(),
              I18n.t('ДЕЙСТВИЕ НЕДОСТУПНО'),
              disabledReason || I18n.t('Условия не выполнены.'),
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

      const contentBottom = yOffset + totalRows * cellH + Math.max(0, totalRows - 1) * gridGap;
      this.applyCardsViewport(width, height, contentBottom);
      return;
    }

    // Default: vertical card list for other tabs
    visibleCards.forEach(c => {
      const phaseReason = this.getPhaseUnavailableReason(c.allowedPhases, state.phase);
      const disabledReason = c.disabledReason || phaseReason;
      const isDisabled = !!disabledReason;

      const cardBg = this.add.graphics();
      const alpha = isDisabled ? 0.42 : 0.8;
      const rad = RS.radius(width);
      
      cardBg.fillStyle(0x1a1525, alpha);
      const cw = RS.contentW(width);
      const cx = RS.contentX(width);
      const iconAreaW = Phaser.Math.Clamp(Math.round(cardH * 0.72), 48, 72);
      const titleX = cx + iconAreaW;
      const textWrapWidth = Math.max(80, cw - iconAreaW - RS.cardPad(width));
      cardBg.fillRoundedRect(cx, yOffset, cw, cardH, rad);
      
      if (!isDisabled) {
        cardBg.lineStyle(1, 0x9d4edd, 0.4);
        cardBg.strokeRoundedRect(cx, yOffset, cw, cardH, rad);
      } else {
        cardBg.lineStyle(1, 0x5a5773, 0.45);
        cardBg.strokeRoundedRect(cx, yOffset, cw, cardH, rad);
      }

      const listIconSize = Phaser.Math.Clamp(Math.round(cardH * 0.32), 20, 32);
      const iconTx = this.add.text(cx + Math.round(iconAreaW / 2), yOffset + cardH / 2, c.icon, { fontSize: `${listIconSize}px` })
        .setOrigin(0.5)
        .setPadding(0, Math.max(3, Math.round(listIconSize * 0.16)), 0, 0);
      
      const titleTx = this.add.text(titleX, yOffset + Math.round(cardH * 0.18), c.title, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${RS.bodyFs(width)}px`,
        color: isDisabled ? '#8e8aa6' : '#fff',
        fontStyle: 'bold',
        wordWrap: { width: textWrapWidth },
        maxLines: 1,
      });
      
      const subTx = this.add.text(titleX, yOffset + Math.round(cardH * 0.52), isDisabled ? disabledReason! : c.sub, {
        fontFamily: 'Arial',
        fontSize: `${RS.captionFs(width)}px`,
        color: '#a39bc5',
        wordWrap: { width: textWrapWidth },
        maxLines: 2,
      });

      this.cardsContainer.add([cardBg, iconTx, titleTx, subTx]);

      const zone = this.add.zone(cx, yOffset, cw, Math.max(cardH, RS.minTouch())).setOrigin(0).setInteractive({ useHandCursor: true });
      
      let tapDownX = 0;
      let tapDownY = 0;
      zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        tapDownX = pointer.x;
        tapDownY = pointer.y;
      });

      zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (Phaser.Math.Distance.Between(pointer.x, pointer.y, tapDownX, tapDownY) > 12) {
          return;
        }
        if (isDisabled) {
          UIFactory.createFeedbackToast(
            this,
            this.cameras.main.width / 2,
            this.getHubToastY(),
            I18n.t('ДЕЙСТВИЕ НЕДОСТУПНО'),
            disabledReason || I18n.t('Условия не выполнены.'),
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

    const contentBottom = Math.max(yOffset - cardGap, 0);
    this.applyCardsViewport(width, height, contentBottom);

  }

  private getCompactStageName(level: number): string {
    const compactByLevel: Record<number, string> = {
      1: I18n.t('Школа'),
      2: I18n.t('Локал'),
      3: I18n.t('Город'),
      4: I18n.t('Легенда'),
      5: I18n.t('Топ-1'),
    };
    return compactByLevel[level] ?? StageProgression.getStageInfoByLevel(level).nameRu;
  }

  private getPhaseUnavailableReason(allowedPhases: string[] | undefined, currentPhase: string): string | null {
    if (!allowedPhases || allowedPhases.includes(currentPhase)) {
      return null;
    }

    const labels: Record<string, string> = {
      Morning: I18n.t('phase.atMorning'),
      Day: I18n.t('phase.atDay'),
      Evening: I18n.t('phase.atEvening'),
    };
    const phases = allowedPhases.map((phase) => labels[phase] ?? phase).join(I18n.t('list.or'));

    return I18n.t('action.availablePhases', { phases });
  }

  private getActionUnavailableReason(actionId: string, state: ReturnType<typeof GameStateManager.prototype.getState>): string | undefined {
    const action = ActionsConfig.find((entry) => entry.id === actionId);
    if (!action) {
      return I18n.t('Действие не найдено.');
    }

    if (!action.allowedPhases.includes(state.phase)) {
      return this.getPhaseUnavailableReason(action.allowedPhases, state.phase) ?? undefined;
    }

    if (state.stage < action.minStage) {
      return I18n.t('action.requiredStage', { stage: action.minStage });
    }

    if (state.energy < action.energyCost) {
      return I18n.t('action.requiredEnergy', { energy: action.energyCost });
    }

    const requiredMoney = action.minMoney ?? Math.max(0, -(action.effect.money ?? 0));
    if (requiredMoney > 0 && state.money < requiredMoney) {
      return I18n.t('action.requiredMoney', { money: requiredMoney });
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

    const translatedMessage = message.startsWith('cutscene.')
      ? I18n.t(message)
      : /[\u0400-\u04FF]/u.test(message) && message.includes('Musicloud')
        ? I18n.t('cutscene.admin.monetization.body')
        : I18n.translateText(message);
    const pages = translatedMessage
      .split(/\n{2,}/)
      .map((page) => page.trim())
      .filter(Boolean);

    CutsceneManager.playOverlay(this, {
      title: I18n.t('cutscene.admin.title'),
      lines: pages.length ? pages : [I18n.t('cutscene.fallback.line')],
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
      I18n.t('ОБЗОР КРИТИКОВ ГОТОВ'),
      I18n.t(`Критики оценили: "${reviewedTrack.name}"`),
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
          I18n.t('ПРЕМИУМ АКТИВЕН'),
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
      const reason = this.getPhaseUnavailableReason(action.allowedPhases, state.phase) ?? I18n.t('Сейчас недоступно.');
      this.messageText.setText(reason);
      UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, this.getHubToastY(), I18n.t('ДЕЙСТВИЕ НЕДОСТУПНО'), reason, true);
      return;
    }
    
    if (action.energyCost > 0 && state.energy < action.energyCost) {
      const reason = I18n.t(`Нужно ${action.energyCost} энергии.`);
      this.messageText.setText(reason);
      UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, this.getHubToastY(), I18n.t('ДЕЙСТВИЕ НЕДОСТУПНО'), reason, true);
      return;
    }

    const requiredMoney = action.minMoney ?? Math.max(0, -(action.effect.money ?? 0));
    if (requiredMoney > 0 && state.money < requiredMoney) {
      const reason = I18n.t(`Нужно $${requiredMoney}.`);
      this.messageText.setText(reason);
      UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, this.getHubToastY(), I18n.t('ДЕЙСТВИЕ НЕДОСТУПНО'), reason, true);
      return;
    }

    this.messageText.setText(I18n.t(`✅ Выполнено: ${action.name}`));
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
      this.getHubToastY(),
      action.shortName || action.name,
      action.feedback || I18n.t('Действие выполнено.'),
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
        this.getHubToastY(),
        I18n.t('МАЛО ЭНЕРГИИ'),
        I18n.t('Для тренировки нужно минимум 15⚡.'),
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
              const qualityBonusText = result.qualityBonus > 0
                ? I18n.t(' | Бонус трека: +{qualityBonus}%', { qualityBonus: result.qualityBonus })
                : '';
              UIFactory.createFeedbackToast(
                this,
                this.cameras.main.width / 2,
                this.getHubToastY(),
                I18n.t('ТРЕНИРОВКА'),
                I18n.t('{label}: +1 уровень{qualityBonusText}', { label, qualityBonusText }),
                false,
              );
              
              const dayEnded = gsm.applyActionEffects(15, {});
              if (!dayEnded) {
                this.updateAll();
                this.offerRewardedSkillTrainingBonus(skillKey, label, result.qualityBonus);
              }
        } else {
          UIFactory.createFeedbackToast(
            this,
            this.cameras.main.width / 2,
            this.getHubToastY(),
            I18n.t('СЛАБЫЙ РЕЗУЛЬТАТ'),
            I18n.t('Оценка C/F: уровень не повышен.'),
            true,
          );
          const dayEnded = gsm.applyActionEffects(15, {});
          if (!dayEnded) {
            this.updateAll();
          }
        }
      },
    });
  }

  private offerRewardedSkillTrainingBonus(
    skillKey: keyof PlayerState['skills'],
    label: string,
    qualityBonus: number,
  ) {
    let adClaimed = false;
    const qualityLine = qualityBonus > 0 ? I18n.t(' и +{qualityBonus}% бонуса трека', { qualityBonus }) : '';
    const rewardLine = I18n.t('+1 уровень {label}{qualityLine}', { label, qualityLine });

    this.time.delayedCall(160, () => {
      if (!this.scene.isActive('HubScene') || this.scene.isActive('ResultRewardModal')) {
        return;
      }

      this.scene.launch('ResultRewardModal', {
        title: I18n.t('Итоги тренировки'),
        baseRewardLines: [
          I18n.t('Основная награда уже получена: +1 уровень {label}', { label }),
          qualityBonus > 0 ? I18n.t('Бонус следующего трека: +{qualityBonus}%', { qualityBonus }) : I18n.t('Бонус трека: без изменений'),
        ],
        adDescription: I18n.t('Это необязательная реклама после тренировки. Доходы здесь не удваиваются.'),
        adButtonText: I18n.t('Смотреть рекламу: получить дополнительный тренировочный бонус {rewardLine}', { rewardLine }),
        continueText: I18n.t('Продолжить без рекламы'),
        onReward: () => {
          if (adClaimed) {
            return;
          }
          adClaimed = true;
          const gsm = GameStateManager.getInstance();
          gsm.addSkillLevel(skillKey, 1);
          if (qualityBonus > 0) {
            gsm.addTrackQualityBonus(qualityBonus);
          }
          gsm.save();
          this.updateAll();
        },
      });
      this.scene.bringToTop('ResultRewardModal');
    });
  }

  // =================== MOBILE HUD TRACK CAROUSEL ===================

  private renderMobileTrackCarousel(): void {
    const width = this.cameras.main.width;
    if (!RS.isMobile(width) || !this.trackCarouselRect) return;

    // Cleanup previous render
    if (this.trackCarouselTimer) {
      this.trackCarouselTimer.remove(false);
      this.trackCarouselTimer = null;
    }
    if (this.trackCarouselContainer) {
      this.trackCarouselContainer.destroy();
      this.trackCarouselContainer = null;
    }
    if (this.trackCarouselMaskGfx) {
      this.trackCarouselMaskGfx.destroy();
      this.trackCarouselMaskGfx = null;
    }

    const tracks = TrackManager.getInstance().getActivePostReleaseTracks();
    const showNormal = tracks.length === 0;

    // fans/pop/mood are always visible (carousel only covers rows 3-4 of right column)
    if (showNormal) return;

    const { x: cx, y: cy, w: cw, h: ch } = this.trackCarouselRect;
    const slideH = ch;

    // Clamp index
    this.trackCarouselIdx = Math.min(this.trackCarouselIdx, tracks.length - 1);

    // Geometry mask so slides clip strictly to right-column bounds
    this.trackCarouselMaskGfx = this.make.graphics({ x: 0, y: 0 }, false);
    this.trackCarouselMaskGfx.fillStyle(0xffffff);
    this.trackCarouselMaskGfx.fillRect(cx, cy, cw, ch);
    const mask = new Phaser.Display.Masks.GeometryMask(this, this.trackCarouselMaskGfx);

    this.trackCarouselContainer = this.add.container(0, 0).setDepth(16).setMask(mask);

    // Font sizes: scaled to available carousel area height/width
    // Area is ~2 stat rows high — keep fonts readable but compact
    const nameFs = Math.max(13, Math.round(cw / 13));
    const carStatFs = Math.max(11, Math.round(cw / 15));
    // Approximate max chars for track name
    const maxChars = Math.max(8, Math.floor(cw / (nameFs * 0.62)));
    const barH = 3;
    const lineGap = Math.round(nameFs * 1.32); // gap between name and status rows
    const barTopOffset = lineGap + carStatFs + 4;  // y offset for the progress bar

    const buildSlide = (track: ReleasedTrack, yStart: number): Phaser.GameObjects.Container => {
      // Children are at LOCAL (cx, cy + rowOffset) so world y = cy + yStart + rowOffset.
      // Tween on slide.y moves world positions: yStart=0 is "in view", yStart=±slideH is off-screen.
      const slide = this.add.container(0, yStart);

      const displayName = track.name.length > maxChars
        ? track.name.substring(0, maxChars) + '…'
        : track.name;

      // Row 1 — track name
      const nameTx = this.add.text(cx, cy, `🎵 ${displayName}`, {
        fontFamily: 'Arial',
        fontSize: `${nameFs}px`,
        color: '#dce8ff',
        fontStyle: 'bold',
      });
      slide.add(nameTx);

      // Row 2 — day status + gain
      const dayNum = track.postReleaseDay + 1;
      const lastGain = track.dailyGains.length > 0
        ? track.dailyGains[track.dailyGains.length - 1]
        : null;
      const gainParts: string[] = [];
      if (lastGain) {
        if (lastGain.views > 0)   gainParts.push(`+${this.fmtNum(lastGain.views)}👁`);
        if (lastGain.fans > 0)    gainParts.push(`+${this.fmtNum(lastGain.fans)}👥`);
        if (lastGain.revenue > 0) gainParts.push(`+$${this.fmtNum(lastGain.revenue)}`);
      }
      // Show all gains (views / fans / revenue) — all 3 if present
      const gainStr = gainParts.join('  ');
      const statusTx = this.add.text(cx, cy + lineGap, I18n.t('trackCarousel.status.dayShort', { day: dayNum, total: POST_RELEASE_DAYS, gains: gainStr ? `  ${gainStr}` : '' }), {
        fontFamily: 'Arial',
        fontSize: `${carStatFs}px`,
        color: '#7fc8a8',
      });
      slide.add(statusTx);

      // Row 3 — mini progress bar (remaining life)
      const barW = Math.min(cw - 4, Math.round(cw * 0.85));
      const progress  = track.postReleaseDay / Math.max(1, POST_RELEASE_DAYS - 1);
      const remaining = Math.max(0, 1 - progress);

      const barBg = this.add.graphics();
      barBg.fillStyle(0x223044, 1);
      barBg.fillRoundedRect(cx, cy + barTopOffset, barW, barH, 2);
      slide.add(barBg);

      if (remaining > 0) {
        const barFg = this.add.graphics();
        barFg.fillStyle(0x5ab8ff, 0.9);
        barFg.fillRoundedRect(cx, cy + barTopOffset, Math.max(3, Math.round(barW * remaining)), barH, 2);
        slide.add(barFg);
      }

      return slide;
    };

    // Hit zone declared first so doAdvance closure can reference it
    const hitZone = this.add.zone(cx, cy, cw, ch).setOrigin(0).setInteractive({ useHandCursor: true });
    this.trackCarouselContainer.add(hitZone);

    let currentSlide = buildSlide(tracks[this.trackCarouselIdx], 0);
    this.trackCarouselContainer.add(currentSlide);
    this.trackCarouselContainer.bringToTop(hitZone);

    if (tracks.length <= 1) return; // single track — no cycling needed

    // Shared advance function: circular drum — used by both auto-timer and tap
    const doAdvance = () => {
      if (!this.trackCarouselContainer) return;
      const nextIdx = (this.trackCarouselIdx + 1) % tracks.length;
      const nextSlide = buildSlide(tracks[nextIdx], slideH);
      this.trackCarouselContainer.add(nextSlide);
      this.trackCarouselContainer.bringToTop(hitZone);

      const outSlide = currentSlide;
      this.tweens.add({
        targets: outSlide,
        y: -slideH,
        duration: 200,
        ease: 'Quad.easeInOut',
        onComplete: () => { if (outSlide.active) outSlide.destroy(); },
      });
      this.tweens.add({
        targets: nextSlide,
        y: 0,
        duration: 200,
        ease: 'Quad.easeInOut',
      });
      currentSlide = nextSlide;
      this.trackCarouselIdx = nextIdx;
    };

    // Tap = manual advance; resets auto-timer so it doesn't fire too soon after tap
    hitZone.on('pointerdown', () => {
      doAdvance();
      if (this.trackCarouselTimer) this.trackCarouselTimer.elapsed = 0;
    });

    this.trackCarouselTimer = this.time.addEvent({
      delay: 3000,
      loop: true,
      callback: doAdvance,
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

    const width  = this.cameras.main.width;
    const height = this.cameras.main.height;

    const widgetW = Phaser.Math.Clamp(Math.round(width * 0.28), 180, 240);
    const widgetX = width - widgetW - RS.sidePad(width);
    const widgetTopOffset = 6;
    const widgetY = this.hudBottomY + widgetTopOffset;
    const maxVisible = this.trackWidgetCollapsed ? 0 : Math.min(4, activeTracks.length);

    this.trackWidgetContainer = this.add.container(0, 0).setDepth(50);

    // Toggle button (collapse/expand)
    const toggleY = widgetY;
    const toggleLabel = this.trackWidgetCollapsed
      ? I18n.t('trackWidget.toggle.collapsed', { count: activeTracks.length })
      : I18n.t('trackWidget.toggle.expanded', { count: activeTracks.length });

    const toggleBtn = this.add.text(width - RS.sidePad(width), toggleY, toggleLabel, {
      fontFamily: 'Arial', fontSize: `${RS.tinyFs(width)}px`,
      color: '#b8c8ff', backgroundColor: '#1a1525',
      padding: { x: 6, y: 3 },
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(51);

    toggleBtn.on('pointerdown', () => {
      this.trackWidgetCollapsed = !this.trackWidgetCollapsed;
      this.renderTrackLifeWidget();
    });

    this.trackWidgetContainer.add(toggleBtn);

    if (maxVisible === 0) return;

    const cardH = Math.max(74, Math.round(height * 0.11));
    const cardGap = Math.max(4, Math.round(height * 0.008));
    const startY = toggleY + RS.tinyFs(width) + 8 + Math.round(height * 0.022);

    activeTracks.slice(0, maxVisible).forEach((track, i) => {
      const cardY = startY + i * (cardH + cardGap);
      this.renderTrackWidgetCard(track, widgetX, cardY, widgetW, cardH, false);
    });
  }

  private renderTrackWidgetCard(
    track: ReleasedTrack, x: number, y: number, w: number, h: number, _isMobile: boolean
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
    const maxNameLen = 16;
    const displayName = track.name.length > maxNameLen
      ? track.name.substring(0, maxNameLen) + '…'
      : track.name;

    this.trackWidgetContainer.add(
      this.add.text(textX, y + 5, `🎵 ${displayName}`, {
        fontFamily: 'Arial', fontSize: '10px',
        color: '#e0e0ff', fontStyle: 'bold',
      }).setDepth(51)
    );

    // Status line
    const dayNum = track.postReleaseDay + 1;
    const statusTexts = [
      I18n.t('trackWidget.status.building'),
      I18n.t('trackWidget.status.rising'),
      I18n.t('trackWidget.status.peak'),
      I18n.t('trackWidget.status.fading'),
    ];
    const statusIdx = Math.min(track.postReleaseDay, statusTexts.length - 1);
    const status = I18n.t('trackWidget.status.day', { day: dayNum, total: POST_RELEASE_DAYS, status: statusTexts[statusIdx] });
    
    this.trackWidgetContainer.add(
      this.add.text(textX, y + 20, status, {
        fontFamily: 'Arial', fontSize: '9px',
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
        this.add.text(textX, y + 35, gainText, {
          fontFamily: 'Arial', fontSize: '9px',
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
      I18n.t('📊 ЦИКЛ ТРЕКА ЗАВЕРШЁН'),
      I18n.t(`"${track.name}" — итоговая сводка готова`),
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
      I18n.t('📊 ЦИКЛ ТРЕКА ЗАВЕРШЁН'),
      I18n.t(`"${payoutTrack.name}" — итоговая сводка готова`),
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
    if (width < 1000) return; // Desktop-only widget; mobile quests shown inline in all tabs

    const state = GameStateManager.getInstance().getState();
    if (state.devOverrides?.taskPanelEnabled === false) {
      return;
    }

    const questsData = QuestManager.getInstance().getActiveQuests().slice(0, 2);
    if (questsData.length === 0) return;

    this.questWidgetContainer = this.add.container(0, 0).setDepth(45);

    const widgetW = 316;
    const widgetX = 16;
    const widgetTopOffset = 6;
    const widgetY = this.hudBottomY + widgetTopOffset;
    const titleW = widgetW - 74;
    const descW = widgetW - 88;
    const rowLayouts = this.questPanelCollapsed
      ? []
      : questsData.map(({ quest, progress }) => {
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
    const bgH = this.questPanelCollapsed ? 42 : 48 + rowLayouts.reduce((sum, row) => sum + row.rowH, 0);
    // Widget background
    const bg = this.add.graphics();
    bg.fillStyle(0x111525, 0.92);
    bg.fillRoundedRect(widgetX, widgetY, widgetW, bgH, 8);
    bg.lineStyle(1, 0x3a4a7a, 0.6);
    bg.strokeRoundedRect(widgetX, widgetY, widgetW, bgH, 8);
    this.questWidgetContainer!.add(bg);

    const titleStr = `🎯 ${I18n.t('Задания')} · ${I18n.t('Этап')} ${state.stage}`;
    const title = this.add.text(widgetX + 10, widgetY + 12, titleStr, {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#c6d8ff',
      fontStyle: 'bold'
    });
    const toggleBtn = this.add.text(widgetX + widgetW - 10, widgetY + 10, this.questPanelCollapsed ? '▸' : '▾', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#c6d8ff',
      fontStyle: 'bold'
    }).setOrigin(1, 0);

    const toggleDesktopSection = () => {
      this.questPanelCollapsed = !this.questPanelCollapsed;
      this.rebuildCards();
      this.renderQuestWidget();
    };
    const headerZone = this.add.zone(widgetX, widgetY, widgetW, 34)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true });
    headerZone.on('pointerdown', toggleDesktopSection);
    this.questWidgetContainer!.add([title, toggleBtn, headerZone]);

    if (this.questPanelCollapsed) {
      this.checkQuestNotifications();
      return;
    }

    let currentY = widgetY + 44;
    
    rowLayouts.forEach(({ quest, progress, rowH }) => {
      const rowTop = currentY;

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

        const claimBtn = this.add.text(widgetX + 90, footerBaseY + 8, I18n.t('ЗАБРАТЬ'), {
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
        I18n.t(`Выполнено!\n${res.quest.rewardLabel}`)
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
        I18n.t('Задание выполнено!\nЗаберите награду.')
      );
    }
  }
}

