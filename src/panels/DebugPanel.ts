import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { QuestManager } from '../core/QuestManager';
import { TrackManager, type ReleasedTrack } from '../core/TrackManager';
import { StageProgression } from '../logic/StageProgression';
import { CutsceneManager } from '../narrative/CutsceneManager';
import { POST_RELEASE_DAILY_SHARE, POST_RELEASE_DAYS, type TrackComponents } from '../data/TrackConfig';
import { I18n } from '../i18n/I18n';

type DebugTab = 'Presets' | 'Stats' | 'Flags' | 'Cutscenes' | 'Tracks' | 'Tasks' | 'Time' | 'Economy';
type ObjState = ReturnType<GameStateManager['getState']>;

const TAB_ORDER: DebugTab[] = ['Presets', 'Stats', 'Flags', 'Cutscenes', 'Tracks', 'Tasks', 'Time', 'Economy'];
const TAB_TITLES: Record<DebugTab, string> = {
  Presets: 'Пресеты',
  Stats: 'Статы',
  Flags: 'Флаги',
  Cutscenes: 'Катсцены',
  Tracks: 'Треки',
  Tasks: 'Задания',
  Time: I18n.t(I18n.t('Время')),
  Economy: 'Экономика',
};

const PHASE_LABELS: Record<ObjState['phase'], string> = {
  Morning: I18n.t(I18n.t('Утро')),
  Day: I18n.t(I18n.t('День')),
  Evening: I18n.t(I18n.t('Вечер')),
};

const OBJECTIVE_STATES = ['story', 'exam', 'post_school_250', 'musicloud_letter', 'stage_transition', 'economy'];
const OBJECTIVE_STATE_LABELS: Record<string, string> = {
  story: 'Сюжет',
  exam: 'Экзамен',
  post_school_250: 'После школы: 250 фанатов',
  musicloud_letter: 'Письмо Musicloud',
  stage_transition: 'Переход этапа',
  economy: 'Экономика',
};

const LETTER_TEXT = 'Привет!\n\nМы внимательно следили за вашими релизами. Ваши треки уверенно набирают аудиторию, и мы видим в вас реальный потенциал.\n\nПлатформа принимает решение подключить вам базовую монетизацию. Продолжайте выпускать музыку — теперь ваш рост начнет приносить доход.\n\nС уважением, поддержка Musicloud.';

export default class DebugPanel extends Phaser.Scene {
  private activeTab: DebugTab = 'Presets';
  private collapsed = false;

  private panelX = 0;
  private panelY = 0;
  private panelW = 520;
  private panelH = 720;

  private headerH = 38;
  private tabH = 56;
  private viewportX = 0;
  private viewportY = 0;
  private viewportW = 0;
  private viewportH = 0;

  private root?: Phaser.GameObjects.Container;
  private content?: Phaser.GameObjects.Container;
  private snapshotText?: Phaser.GameObjects.Text;
  private maskGraphics?: Phaser.GameObjects.Graphics;

  private cursorY = 0;
  private contentHeight = 0;
  private scrollOffset = 0;

  constructor() {
    super('DebugPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.panelW = Math.min(560, Math.max(420, Math.round(width * 0.42)));
    this.panelH = Math.min(height - 20, 780);
    this.panelX = width - this.panelW - 10;
    this.panelY = 10;

    const blocker = this.add.rectangle(0, 0, width, height, 0x000000, 0.28).setOrigin(0).setInteractive();

    const panelBg = this.add.rectangle(this.panelX, this.panelY, this.panelW, this.panelH, 0x12131a, 0.97)
      .setOrigin(0)
      .setStrokeStyle(1.5, 0x4a4e62, 1);

    const panelHead = this.add.rectangle(this.panelX, this.panelY, this.panelW, this.headerH, 0x1f2130, 0.98)
      .setOrigin(0)
      .setStrokeStyle(1, 0x585f80, 0.8);

    this.root = this.add.container(0, 0, [blocker, panelBg, panelHead]);

    this.add.text(this.panelX + 10, this.panelY + this.headerH / 2, 'DEV ПАНЕЛЬ ОТЛАДКИ', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#f2c14e',
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(901);

    this.add.text(this.panelX + this.panelW - 158, this.panelY + this.headerH / 2, 'F8 открыть/закрыть', {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: '#9aa0c7',
    }).setOrigin(0, 0.5).setDepth(901);

    const collapseBtn = this.createTopButton(this.panelW - 54, this.panelY + 7, 20, 22, '-', 0x35405f, () => {
      this.collapsed = !this.collapsed;
      collapseBtn.text.setText(this.collapsed ? '+' : '-');
      this.applyCollapsedState();
    });

    this.createTopButton(this.panelW - 28, this.panelY + 7, 20, 22, 'x', 0x703742, () => {
      this.scene.stop();
    });

    this.root.add([collapseBtn.bg, collapseBtn.text]);

    this.createTabs();
    this.createContentViewport();
    this.renderActiveTab();
    this.refreshSnapshot();

    this.input.on('wheel', this.onWheel, this);
    this.input.keyboard?.on('keydown-F8', () => this.scene.stop());

    this.time.addEvent({
      delay: 450,
      loop: true,
      callback: () => {
        this.refreshSnapshot();
      },
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('wheel', this.onWheel, this);
    });

    this.scene.bringToTop('DebugPanel');
  }

  private createTabs() {
    const tabW = Math.floor((this.panelW - 18) / 4);
    const tabH = 24;
    const baseX = this.panelX + 6;
    const baseY = this.panelY + this.headerH + 4;

    TAB_ORDER.forEach((tab, index) => {
      const col = index % 4;
      const row = Math.floor(index / 4);
      const x = baseX + col * tabW;
      const y = baseY + row * (tabH + 4);

      const bg = this.add.rectangle(x, y, tabW - 4, tabH, tab === this.activeTab ? 0x5963a6 : 0x262b40, 1)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true })
        .setDepth(901);
      const text = this.add.text(x + (tabW - 4) / 2, y + tabH / 2, TAB_TITLES[tab], {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#ffffff',
      }).setOrigin(0.5).setDepth(901);

      bg.on('pointerdown', () => {
        this.activeTab = tab;
        this.renderActiveTab();
      });

      this.root?.add([bg, text]);
    });
  }

  private createContentViewport() {
    this.viewportX = this.panelX + 8;
    this.viewportY = this.panelY + this.headerH + this.tabH + 10;
    this.viewportW = this.panelW - 16;
    this.viewportH = this.panelH - this.headerH - this.tabH - 14;

    const viewportBg = this.add.rectangle(this.viewportX, this.viewportY, this.viewportW, this.viewportH, 0x0f1017, 0.92)
      .setOrigin(0)
      .setDepth(900)
      .setStrokeStyle(1, 0x2d3148, 0.7);
    this.root?.add(viewportBg);

    this.snapshotText = this.add.text(this.viewportX + 8, this.viewportY + 8, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#a4afd1',
      lineSpacing: 2,
    }).setDepth(901);

    this.content = this.add.container(this.viewportX + 8, this.viewportY + 56).setDepth(901);

    this.maskGraphics = this.make.graphics();
    this.maskGraphics.fillStyle(0xffffff);
    this.maskGraphics.fillRect(this.viewportX + 2, this.viewportY + 54, this.viewportW - 4, this.viewportH - 58);
    this.content.setMask(this.maskGraphics.createGeometryMask());
  }

  private refreshSnapshot() {
    const s = GameStateManager.getInstance().getState();
    const tracks = TrackManager.getInstance().getAllTracks();
    const activeTrack = tracks[tracks.length - 1];
    const line1 = `Д${s.day} ${PHASE_LABELS[s.phase]} | ЭТАП ${s.stage} | экзамены:${s.examsPassed} | фанаты:${s.fans}`;
    const line2 = `деньги:${s.money} энергия:${s.energy} настроение:${s.mood} стресс:${s.stress} поп:${s.popularity}`;
    const line3 = `треки:${tracks.length} активный:${activeTrack ? activeTrack.name : '-'} долг:${s.livingCostDebt}`;
    this.snapshotText?.setText(`${line1}\n${line2}\n${line3}`);
  }

  private applyCollapsedState() {
    const hidden = this.collapsed;
    this.content?.setVisible(!hidden);
    this.snapshotText?.setVisible(!hidden);

    if (this.maskGraphics) {
      this.maskGraphics.setVisible(!hidden);
    }
  }

  private renderActiveTab() {
    if (!this.content) {
      return;
    }

    this.content.removeAll(true);
    this.scrollOffset = 0;
    this.cursorY = 0;

    switch (this.activeTab) {
      case 'Presets':
        this.renderPresetsTab();
        break;
      case 'Stats':
        this.renderStatsTab();
        break;
      case 'Flags':
        this.renderFlagsTab();
        break;
      case 'Cutscenes':
        this.renderCutscenesTab();
        break;
      case 'Tracks':
        this.renderTracksTab();
        break;
      case 'Tasks':
        this.renderTasksTab();
        break;
      case 'Time':
        this.renderTimeTab();
        break;
      case 'Economy':
        this.renderEconomyTab();
        break;
      default:
        break;
    }

    this.contentHeight = this.cursorY + 12;
    this.content.y = this.viewportY + 56;
  }

  private renderPresetsTab() {
    this.addSection('Быстрые пресеты');

    this.addAction('1) Этап 1: Старт', () => {
      const gsm = GameStateManager.getInstance();
      gsm.resetForNewGame();
      this.afterMutation();
    });

    this.addAction('2) Перед финальным экзаменом', () => {
      this.setPresetBeforeFinalExam();
    });

    this.addAction('3) После экзамена / Мало фанатов', () => {
      this.setPresetAfterExamLowFans();
    });

    this.addAction('4) После экзамена / Много фанатов', () => {
      this.setPresetAfterExamHighFans();
    });

    this.addAction('5) Письмо Musicloud готово', () => {
      this.setPresetMusicloudLetterReady();
    });

    this.addAction('6) Готово к переходу этапа', () => {
      this.setPresetStageTransitionReady();
    });

    this.addAction('7) Трек выпущен: День 0', () => {
      this.setPresetTrackReleased(2, 0);
    });

    this.addAction('8) Трек выпущен: День 2', () => {
      this.setPresetTrackReleased(2, 2);
    });

    this.addAction('9) Критики готовы: Этап 1', () => {
      this.setPresetCriticsReady(1);
    });

    this.addAction('10) Критики готовы: Этап 3', () => {
      this.setPresetCriticsReady(3);
    });

    this.addAction('11) Тест заданий', () => {
      this.setPresetTaskTesting();
    });

    this.addAction('12) Стресс-тест экономики', () => {
      this.setPresetEconomyStress();
    });
  }

  private renderStatsTab() {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();

    this.addSection('Базовые статы');
    this.addNumberControl(I18n.t(I18n.t('Деньги')), state.money, (v) => this.patchState((s) => { s.money = Math.max(0, v); }), 25);
    this.addNumberControl('Энергия', state.energy, (v) => this.patchState((s) => { s.energy = Phaser.Math.Clamp(v, 0, 100); }), 10);
    this.addNumberControl('Стресс', state.stress, (v) => this.patchState((s) => { s.stress = Phaser.Math.Clamp(v, 0, 100); }), 10);
    this.addNumberControl('Настроение', state.mood, (v) => this.patchState((s) => { s.mood = Phaser.Math.Clamp(v, 0, 100); }), 10);
    this.addNumberControl(I18n.t(I18n.t('Фанаты')), state.fans, (v) => this.patchState((s) => { s.fans = Math.max(0, v); }), 100);
    this.addNumberControl(I18n.t(I18n.t('Популярность')), state.popularity, (v) => this.patchState((s) => { s.popularity = Phaser.Math.Clamp(v, 0, 100); }), 5);

    this.addSection('Прогресс');
    this.addNumberControl(I18n.t(I18n.t('День')), state.day, (v) => this.patchState((s) => { s.day = Math.max(1, v); }), 1);
    this.addCycleControl('Фаза', state.phase, ['Morning', 'Day', 'Evening'], (next) => this.patchState((s) => { s.phase = next as ObjState['phase']; }), (value) => PHASE_LABELS[value as ObjState['phase']] ?? value);
    this.addNumberControl('Этап', state.stage, (v) => this.patchState((s) => { s.stage = Phaser.Math.Clamp(v, 1, 5); }), 1);
    this.addNumberControl('Экзамены сданы', state.examsPassed, (v) => this.patchState((s) => { s.examsPassed = Math.max(0, v); }), 1);
    this.addNumberControl('Попытки экзамена', state.examAttemptsLeft, (v) => this.patchState((s) => { s.examAttemptsLeft = Phaser.Math.Clamp(v, 0, 3); }), 1);
    this.addNumberControl('Готовность к учебе', state.studyReadiness, (v) => this.patchState((s) => { s.studyReadiness = Phaser.Math.Clamp(v, 0, 100); }), 10);

    this.addSection(I18n.t(I18n.t('Навыки')));
    this.addNumberControl(I18n.t(I18n.t('Текст')), state.skills.text.level, (v) => this.patchState((s) => { s.skills.text.level = Math.max(1, v); }), 1);
    this.addNumberControl(I18n.t(I18n.t('Флоу')), state.skills.flow.level, (v) => this.patchState((s) => { s.skills.flow.level = Math.max(1, v); }), 1);
    this.addNumberControl('Битмейкинг', state.skills.beatmaking.level, (v) => this.patchState((s) => { s.skills.beatmaking.level = Math.max(1, v); }), 1);
    this.addNumberControl(I18n.t(I18n.t('Сведение')), state.skills.mixing.level, (v) => this.patchState((s) => { s.skills.mixing.level = Math.max(1, v); }), 1);
    this.addNumberControl(I18n.t(I18n.t('Визуал')), state.skills.visual.level, (v) => this.patchState((s) => { s.skills.visual.level = Math.max(1, v); }), 1);
    this.addNumberControl(I18n.t(I18n.t('Харизма')), state.skills.performance.level, (v) => this.patchState((s) => { s.skills.performance.level = Math.max(1, v); }), 1);
    this.addNumberControl(I18n.t(I18n.t('Промо')), state.skills.promotion.level, (v) => this.patchState((s) => { s.skills.promotion.level = Math.max(1, v); }), 1);

    this.addSection('Быстрые действия');
    this.addAction('+200 фанатов', () => this.patchState((s) => { s.fans += 200; }));
    this.addAction('Отметить: школа завершена', () => this.patchState((s) => { s.examsPassed = 1; s.examAttemptsLeft = 3; }));
    this.addAction('Открыть экран выпуска', () => {
      this.scene.launch('GraduationPanel');
      this.scene.bringToTop('DebugPanel');
    });
  }

  private renderFlagsTab() {
    const s = GameStateManager.getInstance().getState();
    const latest = this.getLatestTrack();
    const hasCriticPending = !!latest && !latest.reviewedDay && latest.reviewDueDay <= s.day;

    this.addSection('Игровые флаги');
    this.addToggleControl('Школа завершена (schoolCompleted)', s.examsPassed > 0, (v) => this.patchState((st) => { st.examsPassed = v ? 1 : 0; }));
    this.addToggleControl('Финальный экзамен сдан (finalExamPassed)', s.examsPassed > 0, (v) => this.patchState((st) => { st.examsPassed = v ? 1 : 0; }));
    this.addToggleControl('Катсцена выпуска просмотрена', s.devOverrides?.graduationCutsceneSeen ?? false, (v) => this.patchState((st) => { if (st.devOverrides) st.devOverrides.graduationCutsceneSeen = v; }));
    this.addToggleControl('Письмо Musicloud просмотрено', s.devOverrides?.musicloudLetterSeen ?? false, (v) => this.patchState((st) => { if (st.devOverrides) st.devOverrides.musicloudLetterSeen = v; }));
    this.addToggleControl('Монетизация Musicloud включена', s.monetizationUnlocked, (v) => this.patchState((st) => { st.monetizationUnlocked = v; }));

    const needs250 = s.stage === 1 && s.examsPassed > 0 && s.fans < 250;
    this.addToggleControl('Нужна цель 250 фанатов', needs250, (v) => this.patchState((st) => {
      if (v) {
        st.stage = 1;
        st.examsPassed = 1;
        st.fans = Math.min(st.fans, 249);
      } else {
        st.fans = Math.max(st.fans, 250);
      }
    }));

    this.addToggleControl('Временное отключение аренды', s.devOverrides?.rentDisabled ?? false, (v) => this.patchState((st) => { if (st.devOverrides) st.devOverrides.rentDisabled = v; }));
    this.addNumberControl('Текущий этап', s.stage, (v) => this.patchState((st) => { st.stage = Phaser.Math.Clamp(v, 1, 5); }), 1);
    this.addToggleControl('Ожидание перехода этапа', s.devOverrides?.stageTransitionPending ?? false, (v) => this.patchState((st) => { if (st.devOverrides) st.devOverrides.stageTransitionPending = v; }));

    this.addToggleControl('Активный трек выпущен', !!latest, (v) => {
      if (!v) {
        TrackManager.getInstance().reset();
        this.afterMutation();
        return;
      }
      this.releaseTestTrack('DEV TRACK');
      this.afterMutation();
    });

    this.addToggleControl('Ревью критиков ожидается', hasCriticPending, (v) => {
      const track = this.getLatestTrack();
      if (!track) return;
      if (v) {
        track.reviewedDay = undefined;
        track.reviewDueDay = GameStateManager.getInstance().getState().day;
      } else {
        track.reviewedDay = GameStateManager.getInstance().getState().day;
      }
      this.afterMutation();
    });

    this.addToggleControl('Ревью критиков показано', s.devOverrides?.criticReviewShown ?? false, (v) => this.patchState((st) => { if (st.devOverrides) st.devOverrides.criticReviewShown = v; }));
    this.addToggleControl('Пост-релизный цикл активен', !!latest && !latest.postReleaseComplete, (v) => {
      const track = this.getLatestTrack();
      if (!track) return;
      track.postReleaseComplete = !v;
      track.pendingPayout = !v && GameStateManager.getInstance().getState().monetizationUnlocked;
      this.afterMutation();
    });

    this.addToggleControl('Панель заданий включена', s.devOverrides?.taskPanelEnabled ?? true, (v) => this.patchState((st) => { if (st.devOverrides) st.devOverrides.taskPanelEnabled = v; }));
    this.addCycleControl('Текущее состояние цели', s.devOverrides?.currentObjectiveState ?? 'story', OBJECTIVE_STATES, (next) => this.patchState((st) => { if (st.devOverrides) st.devOverrides.currentObjectiveState = next; }), (value) => OBJECTIVE_STATE_LABELS[value] ?? value);
  }

  private renderCutscenesTab() {
    const s = GameStateManager.getInstance().getState();

    this.addSection('Тестирование катсцен');
    this.addAction('Запустить интро', () => {
      CutsceneManager.playOverlay(this, CutsceneManager.intro(undefined, s.playerName));
      this.scene.bringToTop('DebugPanel');
    });

    this.addAction('Запустить выпуск (мало фанатов)', () => {
      this.patchState((st) => {
        st.examsPassed = 1;
        st.stage = 1;
        st.fans = Math.min(st.fans, 200);
      });
      this.scene.launch('GraduationPanel');
      this.scene.bringToTop('DebugPanel');
    });

    this.addAction('Запустить выпуск (достаточно фанатов)', () => {
      this.patchState((st) => {
        st.examsPassed = 1;
        st.stage = 1;
        st.fans = Math.max(st.fans, 250);
      });
      this.scene.launch('GraduationPanel');
      this.scene.bringToTop('DebugPanel');
    });

    this.addAction('Запустить письмо Musicloud', () => {
      this.scene.launch('StoryOverlayScene', {
        title: 'MUSICLOUD',
        lines: LETTER_TEXT.split('\n\n'),
        resumeScene: 'DebugPanel',
      });
      this.scene.bringToTop('DebugPanel');
    });

    this.addAction('Запустить окно перехода этапа', () => {
      const info = StageProgression.getStageInfo(Math.max(0, s.fans));
      this.scene.launch('StageUnlockModal', { stageInfo: info });
      this.scene.bringToTop('DebugPanel');
    });

    this.addAction('Запустить плохую школьную концовку', () => {
      CutsceneManager.playOverlay(this, CutsceneManager.schoolFailEnding('DebugPanel'));
      this.scene.bringToTop('DebugPanel');
    });

    this.addSection('Флаги просмотра');
    this.addAction('Сбросить флаги просмотра', () => this.patchState((st) => {
      if (!st.devOverrides) return;
      st.devOverrides.graduationCutsceneSeen = false;
      st.devOverrides.musicloudLetterSeen = false;
      st.devOverrides.stageTransitionPending = false;
      st.devOverrides.criticReviewShown = false;
    }));

    this.addAction('Отметить флаги как просмотренные', () => this.patchState((st) => {
      if (!st.devOverrides) return;
      st.devOverrides.graduationCutsceneSeen = true;
      st.devOverrides.musicloudLetterSeen = true;
      st.devOverrides.stageTransitionPending = true;
      st.devOverrides.criticReviewShown = true;
    }));
  }

  private renderTracksTab() {
    const state = GameStateManager.getInstance().getState();
    const latest = this.getLatestTrack();

    this.addSection('Трек + критики + жизненный цикл');
    this.addAction('Создать и выпустить тестовый трек', () => {
      this.releaseTestTrack();
      this.afterMutation();
    });

    this.addAction('Трек: День 0', () => this.setLatestTrackDay(0));
    this.addAction('Трек: День 1', () => this.setLatestTrackDay(1));
    this.addAction('Трек: День 2', () => this.setLatestTrackDay(2));
    this.addAction('Трек: День 3', () => this.setLatestTrackDay(3));
    this.addAction('Трек: День 4 (завершить)', () => this.setLatestTrackDay(4));

    this.addAction('Форсировать ожидание ревью критиков', () => {
      const track = this.getLatestTrack();
      if (!track) return;
      track.reviewedDay = undefined;
      track.reviewDueDay = state.day;
      const tmAny = TrackManager.getInstance() as any;
      tmAny.reviewNotifications = tmAny.reviewNotifications || [];
      tmAny.reviewNotifications.push(track.id);
      this.afterMutation();
    });

    this.addAction('Открыть панель ревью критиков', () => {
      const track = this.getLatestTrack();
      if (!track?.result) return;
      this.scene.launch('TrackReviewPanel', { trackId: track.id });
      this.scene.bringToTop('DebugPanel');
    });

    this.addAction('Завершить пост-релизный цикл', () => {
      this.setLatestTrackDay(POST_RELEASE_DAYS);
    });

    this.addAction('Начислить выплату сейчас', () => {
      const track = this.getLatestTrack();
      if (!track) return;
      const payout = TrackManager.getInstance().consumePayout(track.id);
      if (payout) {
        this.patchState((s) => {
          s.money += payout.amount;
        });
      }
      this.afterMutation();
    });

    this.addAction('Открыть итоговую сводку трека', () => {
      const track = this.getLatestTrack();
      if (!track?.result) return;
      this.scene.launch('TrackSummaryPanel', { trackId: track.id });
      this.scene.bringToTop('DebugPanel');
    });

    this.addSection('Состояние последнего трека');
    if (!latest) {
      this.addInfoLine('Пока нет выпущенных треков.');
      return;
    }

    this.addInfoLine(`id: ${latest.id}`);
    this.addInfoLine(`название: ${latest.name}`);
    this.addInfoLine(`день ревью: ${latest.reviewDueDay} | ревью показано: ${latest.reviewedDay ?? '-'}`);
    this.addInfoLine(`день цикла: ${latest.postReleaseDay}/${POST_RELEASE_DAYS} | активен: ${!latest.postReleaseComplete}`);
    this.addInfoLine(`просмотры: ${latest.accruedViews} / ожидалось ${latest.expectedViews}`);
    this.addInfoLine(`фанаты: ${latest.accruedFanGain} / ожидалось ${latest.expectedFanGain}`);
    this.addInfoLine(`популярность: ${latest.accruedPopGain} / ожидалось ${latest.expectedPopGain}`);
    this.addInfoLine(`доход: ${latest.accruedRevenue} | выплата ожидается: ${latest.pendingPayout}`);
  }

  private renderTasksTab() {
    const qm = QuestManager.getInstance();
    const items = qm.getActiveQuests();

    this.addSection('Задания');
    this.addAction('Обновить набор заданий для текущего этапа', () => {
      qm.checkQuests();
      this.afterMutation();
    });

    this.addAction('Завершить все активные задания', () => {
      const qmAny = qm as any;
      items.forEach(({ quest }) => {
        const prog = qmAny.getOrCreateProgress(quest.id);
        prog.current = quest.target;
        prog.completed = true;
        prog.rewardClaimed = false;
      });
      this.afterMutation();
    });

    this.addAction('Сбросить все активные задания', () => {
      const qmAny = qm as any;
      items.forEach(({ quest }) => {
        const prog = qmAny.getOrCreateProgress(quest.id);
        prog.current = 0;
        prog.completed = false;
        prog.rewardClaimed = false;
      });
      this.afterMutation();
    });

    this.addAction('Забрать все доступные награды', () => {
      items.forEach(({ quest }) => {
        qm.claimReward(quest.id);
      });
      this.afterMutation();
    });

    this.addAction('Обновить UI заданий в Hub', () => {
      this.refreshHub();
      this.renderActiveTab();
    });

    this.addSection('Активные задания');
    if (items.length === 0) {
      this.addInfoLine('Нет активных заданий для текущего этапа.');
      return;
    }

    const qmAny = qm as any;
    items.forEach(({ quest, progress }) => {
      const rowY = this.cursorY;
      const title = `${quest.icon} ${quest.title} [${progress.current}/${quest.target}]`;
      const t = this.addLocalText(0, rowY + 2, title, '11px', '#cdd2ef');
      this.content?.add(t);

      const completeBtn = this.createMiniButton(this.viewportW - 180, rowY, 74, 22, 'Готово', 0x2f6f44, () => {
        const p = qmAny.getOrCreateProgress(quest.id);
        p.current = quest.target;
        p.completed = true;
        p.rewardClaimed = false;
        this.afterMutation();
      });

      const resetBtn = this.createMiniButton(this.viewportW - 98, rowY, 74, 22, 'Сброс', 0x5c3341, () => {
        const p = qmAny.getOrCreateProgress(quest.id);
        p.current = 0;
        p.completed = false;
        p.rewardClaimed = false;
        this.afterMutation();
      });

      this.content?.add([completeBtn.bg, completeBtn.text, resetBtn.bg, resetBtn.text]);
      this.cursorY += 28;
    });
  }

  private renderTimeTab() {
    this.addSection('Управление временем');

    this.addAction('+1 день', () => this.advanceDays(1));
    this.addAction('+3 дня', () => this.advanceDays(3));
    this.addAction('+7 дней', () => this.advanceDays(7));
    this.addAction('Следующая фаза дня', () => {
      GameStateManager.getInstance().advancePhase();
      this.afterMutation();
    });

    this.addAction('Мгновенно завершить день', () => {
      this.patchState((s) => {
        s.phase = 'Evening';
      });
      GameStateManager.getInstance().advancePhase();
      this.afterMutation();
    });

    this.addAction('Прокрутить до триггера критиков', () => {
      const state = GameStateManager.getInstance().getState();
      const dueDays = TrackManager.getInstance().getAllTracks()
        .filter((t) => !t.reviewedDay)
        .map((t) => t.reviewDueDay)
        .filter((d) => d > state.day);
      if (dueDays.length === 0) {
        this.advanceDays(1);
        return;
      }
      const minDay = Math.min(...dueDays);
      this.advanceDays(Math.max(0, minDay - state.day));
    });

    this.addAction('Прокрутить до триггера выплаты', () => {
      const track = TrackManager.getInstance().getAllTracks().find((t) => !t.postReleaseComplete);
      if (!track) {
        this.advanceDays(1);
        return;
      }
      const remaining = Math.max(0, POST_RELEASE_DAYS - track.postReleaseDay);
      this.advanceDays(remaining);
    });

    this.addAction('Вызвать письмо Musicloud сейчас', () => {
      this.patchState((s) => {
        s.examsPassed = Math.max(1, s.examsPassed);
        s.stage = Math.max(2, s.stage);
        s.monetizationUnlocked = true;
        s.pendingAdminMessage = LETTER_TEXT;
      });
    });
  }

  private renderEconomyTab() {
    const state = GameStateManager.getInstance().getState();

    this.addSection('Управление экономикой');
    this.addNumberControl(I18n.t(I18n.t('Деньги')), state.money, (v) => this.patchState((s) => { s.money = Math.max(0, v); }), 50);
    this.addAction('Добавить деньги (ввести сумму)', () => {
      const raw = window.prompt('Введите сумму для добавления к деньгам (можно отрицательное число):', '100000');
      if (raw === null) return;

      const normalized = raw.replace(/\s+/g, '').replace(',', '.');
      const amount = Number(normalized);
      if (!Number.isFinite(amount)) {
        window.alert('Некорректное число. Пример: 250000');
        return;
      }

      this.patchState((s) => {
        s.money = Math.max(0, s.money + Math.round(amount));
      });
    });
    this.addNumberControl('Долг', state.livingCostDebt, (v) => this.patchState((s) => { s.livingCostDebt = Math.max(0, v); }), 100);

    const rentMult = state.devOverrides?.rentMultiplier ?? 1;
    this.addCycleControl('Множитель аренды', `${rentMult.toFixed(2)}x`, ['0.00x', '0.50x', '1.00x', '2.00x'], (next) => {
      const parsed = Number(next.replace('x', ''));
      this.patchState((s) => {
        if (s.devOverrides) s.devOverrides.rentMultiplier = Number.isFinite(parsed) ? parsed : 1;
      });
    });

    this.addToggleControl('Аренда отключена', state.devOverrides?.rentDisabled ?? false, (v) => this.patchState((s) => { if (s.devOverrides) s.devOverrides.rentDisabled = v; }));
    this.addToggleControl('Недельные списания отключены', state.devOverrides?.weeklyCostsDisabled ?? false, (v) => this.patchState((s) => { if (s.devOverrides) s.devOverrides.weeklyCostsDisabled = v; }));
    this.addToggleControl('Монетизация включена', state.monetizationUnlocked, (v) => this.patchState((s) => { s.monetizationUnlocked = v; }));
    this.addToggleControl('Творческий лок включен', state.creativeDebtLock, (v) => this.patchState((s) => { s.creativeDebtLock = v; }));

    this.addAction('Применить недельный расход сейчас', () => {
      const gsmAny = GameStateManager.getInstance() as any;
      if (typeof gsmAny.applyWeeklyLivingCost === 'function') {
        gsmAny.applyWeeklyLivingCost();
      }
      GameStateManager.getInstance().save();
      this.afterMutation();
    });

    this.addAction('Стресс-пак (мало денег + высокий стресс)', () => {
      this.patchState((s) => {
        s.money = 0;
        s.livingCostDebt = Math.max(1000, s.livingCostDebt);
        s.stress = 88;
        s.mood = 18;
        s.creativeDebtLock = true;
      });
    });

    this.addInfoLine(`Недельный расход сейчас: ${GameStateManager.getInstance().getWeeklyLivingCost()}`);
  }

  private addSection(label: string) {
    const text = this.addLocalText(0, this.cursorY, label, '12px', '#f2c14e', true);
    this.content?.add(text);
    this.cursorY += 22;
  }

  private addInfoLine(text: string) {
    const line = this.addLocalText(0, this.cursorY, text, '11px', '#bfc6e8');
    this.content?.add(line);
    this.cursorY += 17;
  }

  private addAction(label: string, action: () => void) {
    const btn = this.createWideButton(0, this.cursorY, this.viewportW - 28, 24, label, 0x2f3550, action);
    this.content?.add([btn.bg, btn.text]);
    this.cursorY += 30;
  }

  private addNumberControl(label: string, value: number, setter: (next: number) => void, step: number) {
    const row = this.cursorY;
    const labelText = this.addLocalText(0, row + 5, `${label}: ${value}`, '11px', '#d6daf5');
    this.content?.add(labelText);

    const minus = this.createMiniButton(this.viewportW - 122, row, 44, 22, `-${step}`, 0x4f2f40, () => setter(value - step));
    const plus = this.createMiniButton(this.viewportW - 72, row, 44, 22, `+${step}`, 0x2f4f40, () => setter(value + step));
    this.content?.add([minus.bg, minus.text, plus.bg, plus.text]);
    this.cursorY += 28;
  }

  private addToggleControl(label: string, value: boolean, setter: (next: boolean) => void) {
    const row = this.cursorY;
    const labelText = this.addLocalText(0, row + 5, `${label}: ${value ? 'ВКЛ' : 'ВЫКЛ'}`, '11px', value ? '#9cf2b0' : '#f2a5a5');
    this.content?.add(labelText);

    const toggle = this.createMiniButton(this.viewportW - 90, row, 64, 22, 'Toggle', value ? 0x2b6f3f : 0x6f2b3a, () => setter(!value));
    this.content?.add([toggle.bg, toggle.text]);
    this.cursorY += 28;
  }

  private addCycleControl(
    label: string,
    current: string,
    values: string[],
    setter: (next: string) => void,
    valueLabeler?: (value: string) => string,
  ) {
    const row = this.cursorY;
    const displayValue = valueLabeler ? valueLabeler(current) : current;
    const labelText = this.addLocalText(0, row + 5, `${label}: ${displayValue}`, '11px', '#d6daf5');
    this.content?.add(labelText);

    const idx = Math.max(0, values.indexOf(current));
    const next = values[(idx + 1) % values.length];
    const button = this.createMiniButton(this.viewportW - 90, row, 64, 22, 'Далее', 0x355b80, () => setter(next));
    this.content?.add([button.bg, button.text]);
    this.cursorY += 28;
  }

  private addLocalText(x: number, y: number, text: string, size: string, color: string, bold = false) {
    return this.add.text(x, y, text, {
      fontFamily: 'Arial',
      fontSize: size,
      color,
      fontStyle: bold ? 'bold' : 'normal',
      wordWrap: { width: this.viewportW - 160 },
    });
  }

  private createWideButton(x: number, y: number, w: number, h: number, label: string, color: number, action: () => void) {
    const bg = this.add.rectangle(x, y, w, h, color, 1).setOrigin(0).setInteractive({ useHandCursor: true });
    const text = this.add.text(x + 8, y + h / 2, label, {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: '#ffffff',
    }).setOrigin(0, 0.5);

    bg.on('pointerdown', () => action());
    bg.on('pointerover', () => bg.setFillStyle(color + 0x111111, 1));
    bg.on('pointerout', () => bg.setFillStyle(color, 1));

    return { bg, text };
  }

  private createMiniButton(x: number, y: number, w: number, h: number, label: string, color: number, action: () => void) {
    const bg = this.add.rectangle(x, y, w, h, color, 1).setOrigin(0).setInteractive({ useHandCursor: true });
    const text = this.add.text(x + w / 2, y + h / 2, label, {
      fontFamily: 'Arial',
      fontSize: '10px',
      color: '#ffffff',
    }).setOrigin(0.5);

    bg.on('pointerdown', () => action());
    bg.on('pointerover', () => bg.setFillStyle(color + 0x0f0f0f, 1));
    bg.on('pointerout', () => bg.setFillStyle(color, 1));

    return { bg, text };
  }

  private createTopButton(offsetX: number, y: number, w: number, h: number, label: string, color: number, action: () => void) {
    const x = this.panelX + offsetX;
    const bg = this.add.rectangle(x, y, w, h, color, 1).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(901);
    const text = this.add.text(x + w / 2, y + h / 2, label, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(901);
    bg.on('pointerdown', action);
    return { bg, text };
  }

  private onWheel(pointer: Phaser.Input.Pointer, _go: unknown, _dx: number, dy: number) {
    if (!this.content) {
      return;
    }

    const inPanel = pointer.x >= this.viewportX && pointer.x <= this.viewportX + this.viewportW && pointer.y >= this.viewportY && pointer.y <= this.viewportY + this.viewportH;
    if (!inPanel) {
      return;
    }

    const maxScroll = Math.max(0, this.contentHeight - (this.viewportH - 58));
    this.scrollOffset = Phaser.Math.Clamp(this.scrollOffset + dy * 0.6, 0, maxScroll);
    this.content.y = this.viewportY + 56 - this.scrollOffset;
  }

  private patchState(mutator: (state: ObjState) => void) {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    mutator(state);
    gsm.save();
    QuestManager.getInstance().checkQuests();
    this.afterMutation();
  }

  private afterMutation() {
    this.refreshHub();
    this.refreshSnapshot();
    this.renderActiveTab();
  }

  private refreshHub() {
    const hub = this.scene.get('HubScene') as any;
    if (!hub || !hub.scene) {
      return;
    }
    if (typeof hub.updateAll === 'function') {
      hub.updateAll();
    }
  }

  private getLatestTrack(): ReleasedTrack | undefined {
    const tracks = TrackManager.getInstance().getAllTracks();
    return tracks[tracks.length - 1];
  }

  private makeDebugComponents(stage: number): TrackComponents {
    const qualityBase = stage >= 3 ? 82 : stage === 2 ? 70 : 62;
    return {
      lyricsQuality: qualityBase,
      beatQuality: qualityBase + 4,
      recordingQuality: qualityBase - 2,
      mixingQuality: qualityBase + 2,
      promoScore: stage >= 3 ? 75 : 50,
      hasFeature: stage >= 3,
      hasClip: false,
    };
  }

  private releaseTestTrack(name = 'ТЕСТОВЫЙ ТРЕК') {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const tm = TrackManager.getInstance();

    const components = this.makeDebugComponents(state.stage);
    const skills = {
      text: state.skills.text.level,
      beatmaking: state.skills.beatmaking.level,
      flow: state.skills.flow.level,
      mixing: state.skills.mixing.level,
      promotion: state.skills.promotion.level,
    };

    const released = tm.releaseTrack(
      `${name} ${Date.now().toString().slice(-4)}`,
      state.day,
      components,
      skills,
      state.popularity,
      state.stage,
      state.premiumUpgrades.musicloudPro,
      gsm.getSetupBonuses(),
      {
        fans: state.fans,
        totalReleases: state.totalReleases,
        stress: state.stress,
        burnout: state.burnout,
      },
    );

    state.totalReleases += 1;
    state.fans += released.track.accruedFanGain;
    state.popularity = Phaser.Math.Clamp(state.popularity + released.track.accruedPopGain, 0, 100);
    gsm.save();
  }

  private setLatestTrackDay(targetDay: number) {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const track = this.getLatestTrack();
    if (!track) {
      return;
    }

    const day = Phaser.Math.Clamp(targetDay, 0, POST_RELEASE_DAYS);
    const cumulative = POST_RELEASE_DAILY_SHARE.slice(0, day + 1).reduce((sum, value) => sum + value, 0);

    track.postReleaseDay = day;
    track.postReleaseComplete = day >= POST_RELEASE_DAYS;

    track.accruedViews = Math.max(1, Math.round(track.expectedViews * cumulative));
    track.accruedFanGain = Math.max(0, Math.round(track.expectedFanGain * cumulative));
    track.accruedPopGain = Math.max(0, Math.round(track.expectedPopGain * cumulative));
    track.accruedRevenue = Math.max(0, Math.round(track.expectedRevenue * cumulative));

    track.currentViews = track.accruedViews;
    if (track.result) {
      track.result.views = track.accruedViews;
      track.result.fanGain = track.accruedFanGain;
      track.result.popularityGain = track.accruedPopGain;
    }

    track.pendingPayout = track.postReleaseComplete && state.monetizationUnlocked;

    gsm.save();
    this.afterMutation();
  }

  private advanceDays(count: number) {
    const gsm = GameStateManager.getInstance();
    for (let i = 0; i < Math.max(0, count); i += 1) {
      gsm.advanceDay();
    }
    this.afterMutation();
  }

  private setPresetBeforeFinalExam() {
    const gsm = GameStateManager.getInstance();
    gsm.resetForNewGame();
    this.patchState((s) => {
      s.day = 49;
      s.phase = 'Evening';
      s.studyReadiness = 68;
      s.energy = 72;
      s.money = 85;
      s.fans = 180;
      s.popularity = 9;
      s.examsPassed = 0;
      s.stage = 1;
    });
  }

  private setPresetAfterExamLowFans() {
    const gsm = GameStateManager.getInstance();
    gsm.resetForNewGame();
    this.patchState((s) => {
      s.day = 52;
      s.phase = 'Morning';
      s.examsPassed = 1;
      s.stage = 1;
      s.fans = 620;
      s.popularity = 18;
      s.studyReadiness = 0;
      s.monetizationUnlocked = false;
      s.pendingAdminMessage = null;
      if (s.devOverrides) {
        s.devOverrides.currentObjectiveState = 'post_school_250';
      }
    });
  }

  private setPresetAfterExamHighFans() {
    const gsm = GameStateManager.getInstance();
    gsm.resetForNewGame();
    this.patchState((s) => {
      s.day = 52;
      s.phase = 'Morning';
      s.examsPassed = 1;
      s.stage = 1;
      s.fans = 920;
      s.popularity = 26;
      s.studyReadiness = 0;
      s.monetizationUnlocked = false;
      s.pendingAdminMessage = null;
      if (s.devOverrides) {
        s.devOverrides.currentObjectiveState = 'musicloud_letter';
      }
    });
  }

  private setPresetMusicloudLetterReady() {
    const gsm = GameStateManager.getInstance();
    gsm.resetForNewGame();
    this.patchState((s) => {
      s.day = 56;
      s.phase = 'Morning';
      s.examsPassed = 1;
      s.stage = 2;
      s.fans = 950;
      s.popularity = 22;
      s.monetizationUnlocked = true;
      s.pendingAdminMessage = LETTER_TEXT;
      if (s.devOverrides) {
        s.devOverrides.musicloudLetterSeen = false;
        s.devOverrides.currentObjectiveState = 'musicloud_letter';
      }
    });
  }

  private setPresetStageTransitionReady() {
    const gsm = GameStateManager.getInstance();
    gsm.resetForNewGame();
    this.patchState((s) => {
      s.day = 60;
      s.phase = 'Morning';
      s.examsPassed = 1;
      s.stage = 2;
      s.fans = 1995;
      s.popularity = 52;
      s.monetizationUnlocked = true;
      if (s.devOverrides) {
        s.devOverrides.stageTransitionPending = true;
        s.devOverrides.currentObjectiveState = 'stage_transition';
      }
    });
  }

  private setPresetTrackReleased(stage: number, dayOffset: number) {
    const gsm = GameStateManager.getInstance();
    gsm.resetForNewGame();
    this.patchState((s) => {
      s.examsPassed = 1;
      s.stage = Phaser.Math.Clamp(stage, 1, 5);
      s.fans = s.stage >= 3 ? 3000 : 900;
      s.monetizationUnlocked = s.stage >= 2;
      s.skills.text.level = 6;
      s.skills.flow.level = 6;
      s.skills.beatmaking.level = 6;
      s.skills.mixing.level = 6;
      s.skills.promotion.level = 6;
    });

    TrackManager.getInstance().reset();
    this.releaseTestTrack('ПРЕСЕТ ТРЕК');

    if (dayOffset > 0) {
      this.advanceDays(dayOffset);
      return;
    }
    this.afterMutation();
  }

  private setPresetCriticsReady(stage: number) {
    this.setPresetTrackReleased(stage, 0);
    const state = GameStateManager.getInstance().getState();
    const track = this.getLatestTrack();
    if (!track) return;

    track.reviewDueDay = state.day;
    track.reviewedDay = undefined;
    const tmAny = TrackManager.getInstance() as any;
    tmAny.reviewNotifications = tmAny.reviewNotifications || [];
    tmAny.reviewNotifications.push(track.id);
    this.afterMutation();
  }

  private setPresetTaskTesting() {
    const gsm = GameStateManager.getInstance();
    gsm.resetForNewGame();
    this.patchState((s) => {
      s.stage = 2;
      s.examsPassed = 1;
      s.fans = 1200;
      s.money = 190;
      s.skills.text.level = 3;
      s.skills.beatmaking.level = 4;
      s.totalReleases = 2;
      s.monetizationUnlocked = true;
      if (s.devOverrides) {
        s.devOverrides.taskPanelEnabled = true;
      }
    });

    const qm = QuestManager.getInstance() as any;
    qm.incrementCounter('jobs_done', 4);
    qm.checkQuests();
    this.afterMutation();
  }

  private setPresetEconomyStress() {
    const gsm = GameStateManager.getInstance();
    gsm.resetForNewGame();
    this.patchState((s) => {
      s.stage = 3;
      s.examsPassed = 1;
      s.fans = 2600;
      s.money = 0;
      s.livingCostDebt = 2400;
      s.creativeDebtLock = true;
      s.stress = 90;
      s.mood = 20;
      s.monetizationUnlocked = true;
      if (s.devOverrides) {
        s.devOverrides.currentObjectiveState = 'economy';
      }
    });
  }
}
