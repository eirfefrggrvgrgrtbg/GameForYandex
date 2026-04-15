import { I18n } from '../i18n/I18n';
import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { YandexLeaderboards, CareerLeaderboardName, LeaderboardEntry, LeaderboardResult } from '../core/YandexLeaderboards';
import { EndingInfo, EndingResolver } from '../logic/EndingResolver';
import {
  buildCareerResultPayload,
  CareerResultPayload,
  getEndingBonus,
} from '../logic/CareerResultsCalculator';

type MobileView = 'result' | 'score' | 'time';

interface CareerResultsSceneData {
  ending?: EndingInfo;
}

export default class CareerResultsPanel extends Phaser.Scene {
  private ending!: EndingInfo;
  private result!: CareerResultPayload;
  private selectedBoard: CareerLeaderboardName = 'career_score';
  private mobileView: MobileView = 'result';
  private scoreBoard: LeaderboardResult = this.emptyLeaderboard(I18n.t('Загрузка таблицы очков...'));
  private timeBoard: LeaderboardResult = this.emptyLeaderboard(I18n.t('Загрузка таблицы времени...'));
  private submitMessage = I18n.t('Локальный результат готов. Таблицы лидеров загружаются.');
  private syncStarted = false;
  private resizeBound = false;
  private wheelHandler?: (_pointer: Phaser.Input.Pointer, _objects: Phaser.GameObjects.GameObject[], _dx: number, dy: number) => void;

  constructor() {
    super('CareerResultsPanel');
  }

  init(data?: CareerResultsSceneData) {
    const state = GameStateManager.getInstance().getState();
    this.ending = data?.ending || EndingResolver.resolveEnding(state);
    this.result = buildCareerResultPayload(state, this.ending);
    this.selectedBoard = 'career_score';
    this.mobileView = 'result';
    this.scoreBoard = this.emptyLeaderboard(I18n.t('Загрузка таблицы очков...'));
    this.timeBoard = this.emptyLeaderboard(I18n.t('Загрузка таблицы времени...'));
    this.submitMessage = I18n.t('Локальный результат готов. Таблицы лидеров загружаются.');
    this.syncStarted = false;
  }

  create() {
    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off('resize', this.handleResize, this);
        if (this.wheelHandler) {
          this.input.off('wheel', this.wheelHandler);
          this.wheelHandler = undefined;
        }
        this.resizeBound = false;
      });
    }

    this.render();
    this.syncLeaderboards();
  }

  private handleResize() {
    this.scene.restart({ ending: this.ending });
  }

  private async syncLeaderboards() {
    if (this.syncStarted) return;
    this.syncStarted = true;

    const submission = await YandexLeaderboards.submitCareerResults(
      this.result.resultId,
      this.result.careerScore,
      this.result.careerTimeMs,
    );
    this.submitMessage = submission.message;
    this.render();

    const limit = this.isMobileLayout() ? 5 : 10;
    const [scoreBoard, timeBoard] = await Promise.all([
      YandexLeaderboards.loadLeaderboard('career_score', limit),
      YandexLeaderboards.loadLeaderboard('career_time', limit),
    ]);

    this.scoreBoard = scoreBoard;
    this.timeBoard = timeBoard;
    this.render();
  }

  private async refreshLeaderboards() {
    this.submitMessage = I18n.t('Обновляем таблицы лидеров...');
    this.render();

    const limit = this.isMobileLayout() ? 5 : 10;
    const [scoreBoard, timeBoard] = await Promise.all([
      YandexLeaderboards.loadLeaderboard('career_score', limit),
      YandexLeaderboards.loadLeaderboard('career_time', limit),
    ]);

    this.scoreBoard = scoreBoard;
    this.timeBoard = timeBoard;
    this.submitMessage = I18n.t('Таблицы лидеров обновлены.');
    this.render();
  }

  private render() {
    if (this.wheelHandler) {
      this.input.off('wheel', this.wheelHandler);
      this.wheelHandler = undefined;
    }
    this.children.removeAll(true);

    const W = this.cameras.main.width;
    const H = this.cameras.main.height;
    const isMobile = this.isMobileLayout();
    const safeTop = Math.max(16, Math.round(H * 0.025));
    const safeBottom = Math.max(18, Math.round(H * 0.035));
    const panelX = isMobile ? 12 : Math.max(24, Math.round(W * 0.055));
    const panelW = isMobile ? W - 24 : Math.min(1180, W - panelX * 2);
    const titleY = safeTop + 18;
    const actionsH = isMobile ? 116 : 78;
    const panelY = isMobile ? safeTop + 56 : safeTop + 64;
    const panelH = Math.max(260, H - panelY - actionsH - safeBottom);

    this.drawBackground(W, H);

    this.add.text(W / 2, titleY, I18n.t('Итоги карьеры'), {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(W * 0.032), 22, 34)}px`,
      fontStyle: 'bold',
      color: '#e7b6ff',
      align: 'center',
      wordWrap: { width: panelW },
    }).setOrigin(0.5);

    this.add.text(W / 2, titleY + 31, this.submitMessage, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(W * 0.015), 11, 15)}px`,
      color: '#aeb8ce',
      align: 'center',
      wordWrap: { width: panelW },
    }).setOrigin(0.5, 0);

    this.drawPanel(panelX, panelY, panelW, panelH);

    const viewport = {
      x: panelX + 14,
      y: panelY + 14,
      w: panelW - 28,
      h: panelH - 28,
    };

    const content = this.add.container(viewport.x, viewport.y);
    let contentHeight = 0;

    if (isMobile) {
      contentHeight = this.renderMobile(content, viewport.w);
    } else {
      contentHeight = this.renderDesktop(content, viewport.w, viewport.h);
    }

    this.enablePanelScroll(content, viewport, contentHeight);
    this.renderActions(W, H, safeBottom, isMobile);
  }

  private renderDesktop(container: Phaser.GameObjects.Container, width: number, height: number): number {
    const gap = 18;
    const leftW = Math.min(430, Math.round(width * 0.42));
    const rightW = width - leftW - gap;
    const cardH = Math.max(480, height - 6);

    const left = this.add.container(0, 0);
    this.drawInnerCard(left, 0, 0, leftW, cardH, 0x151122);
    this.renderResultCard(left, 18, 18, leftW - 36);
    container.add(left);

    const right = this.add.container(leftW + gap, 0);
    this.drawInnerCard(right, 0, 0, rightW, cardH, 0x111521);
    this.renderLeaderboardTabs(right, 18, 18, rightW - 36);
    this.renderLeaderboardTable(right, 18, 74, rightW - 36, cardH - 102, this.selectedBoard, false);
    container.add(right);

    return cardH + 4;
  }

  private renderMobile(container: Phaser.GameObjects.Container, width: number): number {
    this.renderMobileTabs(container, 0, 0, width);
    const bodyY = 58;

    if (this.mobileView === 'result') {
      const cardH = 622;
      this.drawInnerCard(container, 0, bodyY, width, cardH, 0x151122);
      this.renderResultCard(container, 16, bodyY + 16, width - 32);
      return bodyY + cardH + 16;
    }

    const board = this.mobileView === 'score' ? 'career_score' : 'career_time';
    const cardH = 430;
    this.drawInnerCard(container, 0, bodyY, width, cardH, 0x111521);
    this.renderLeaderboardTable(container, 14, bodyY + 18, width - 28, cardH - 36, board, true);
    return bodyY + cardH + 16;
  }

  private renderResultCard(container: Phaser.GameObjects.Container, x: number, y: number, width: number) {
    const titleFs = Phaser.Math.Clamp(Math.round(width * 0.06), 18, 26);
    const scoreFs = Phaser.Math.Clamp(Math.round(width * 0.13), 34, 54);

    container.add(this.add.text(x, y, this.result.endingTitle, {
      fontFamily: 'Arial',
      fontSize: `${titleFs}px`,
      fontStyle: 'bold',
      color: '#ffffff',
      wordWrap: { width },
    }).setOrigin(0, 0));

    container.add(this.add.text(x, y + 54, this.formatNumber(this.result.careerScore), {
      fontFamily: 'Arial',
      fontSize: `${scoreFs}px`,
      fontStyle: 'bold',
      color: '#f5c842',
      wordWrap: { width },
    }).setOrigin(0, 0));

    container.add(this.add.text(x, y + 110, I18n.t('Финальный счет'), {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#9aa5bd',
      fontStyle: 'bold',
    }).setOrigin(0, 0));

    const timeText = this.formatTime(this.result.careerTimeMs);
    this.addMetricPill(container, x, y + 138, width, I18n.t('Время карьеры'), timeText);
    this.addMetricPill(container, x, y + 184, width, I18n.t('Финальная сцена'), `Этап ${this.result.finalStage}`);
    this.addMetricPill(container, x, y + 230, width, I18n.t('Бонус этапа'), `+${this.formatNumber(this.result.stageBonus)}`);
    this.addMetricPill(container, x, y + 276, width, I18n.t('Бонус финала'), `+${this.formatNumber(getEndingBonus(this.result.endingType))}`);

    const metricsY = y + 342;
    const colGap = 10;
    const colW = (width - colGap) / 2;
    const rows = [
      [I18n.t('Фанаты'), this.formatNumber(this.result.fans)],
      [I18n.t('Деньги'), `$${this.formatNumber(this.result.money)}`],
      [I18n.t('Популярность'), `${this.result.popularity}%`],
      [I18n.t('Релизы'), this.formatNumber(this.result.totalReleases)],
      [I18n.t('Концерты'), this.formatNumber(this.result.totalConcerts)],
      [I18n.t('Туры'), this.formatNumber(this.result.totalTours)],
      [I18n.t('Легендарные моменты'), this.formatNumber(this.result.legendaryMoments)],
      [I18n.t('Тип финала'), this.getEndingTypeLabel(this.result.endingType)],
    ];

    rows.forEach((row, index) => {
      const rx = x + (index % 2) * (colW + colGap);
      const ry = metricsY + Math.floor(index / 2) * 68;
      this.addSmallMetric(container, rx, ry, colW, row[0], row[1]);
    });
  }

  private renderLeaderboardTabs(container: Phaser.GameObjects.Container, x: number, y: number, width: number) {
    const gap = 10;
    const btnW = (width - gap) / 2;
    this.addSegmentButton(container, x, y, btnW, 42, I18n.t('Топ очки'), this.selectedBoard === 'career_score', () => {
      this.selectedBoard = 'career_score';
      this.render();
    });
    this.addSegmentButton(container, x + btnW + gap, y, btnW, 42, I18n.t('Топ время'), this.selectedBoard === 'career_time', () => {
      this.selectedBoard = 'career_time';
      this.render();
    });
  }

  private renderMobileTabs(container: Phaser.GameObjects.Container, x: number, y: number, width: number) {
    const gap = 8;
    const btnW = (width - gap * 2) / 3;
    this.addSegmentButton(container, x, y, btnW, 44, I18n.t('Мой итог'), this.mobileView === 'result', () => {
      this.mobileView = 'result';
      this.render();
    });
    this.addSegmentButton(container, x + btnW + gap, y, btnW, 44, I18n.t('Очки'), this.mobileView === 'score', () => {
      this.mobileView = 'score';
      this.render();
    });
    this.addSegmentButton(container, x + (btnW + gap) * 2, y, btnW, 44, I18n.t('Время'), this.mobileView === 'time', () => {
      this.mobileView = 'time';
      this.render();
    });
  }

  private renderLeaderboardTable(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    boardName: CareerLeaderboardName,
    compact: boolean,
  ) {
    const board = boardName === 'career_score' ? this.scoreBoard : this.timeBoard;
    const title = boardName === 'career_score' ? 'career_score' : 'career_time';
    const rankText = board.playerEntry?.rank
      ? `Ваше место: #${board.playerEntry.rank}`
      : board.status === 'unauthorized'
        ? I18n.t('Войдите, чтобы сохранить свой результат')
        : I18n.t('Ваше место появится после записи результата');

    container.add(this.add.text(x, y, title, {
      fontFamily: 'Arial',
      fontSize: compact ? '16px' : '18px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0, 0));

    container.add(this.add.text(x, y + 26, rankText, {
      fontFamily: 'Arial',
      fontSize: compact ? '12px' : '13px',
      color: board.status === 'unauthorized' ? '#f5c842' : '#aeb8ce',
      wordWrap: { width },
    }).setOrigin(0, 0));

    if (board.status === 'unauthorized') {
      this.addTextButton(container, x, y + 54, Math.min(width, 250), 38, I18n.t('Войти для сохранения'), 0x3f18b8, async () => {
        await YandexLeaderboards.openAuthDialog();
        this.refreshLeaderboards();
      });
    }

    const tableY = y + (board.status === 'unauthorized' ? 104 : 62);
    const rowH = compact ? 42 : 46;
    const visibleRows = Math.max(1, Math.floor((height - (tableY - y) - 42) / rowH));
    const rows = board.entries.slice(0, visibleRows);

    if (rows.length === 0) {
      container.add(this.add.text(x, tableY + 16, board.message, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#9aa5bd',
        wordWrap: { width },
        lineSpacing: 4,
      }).setOrigin(0, 0));
      return;
    }

    rows.forEach((entry, index) => {
      const rowY = tableY + index * rowH;
      this.drawLeaderboardRow(container, x, rowY, width, rowH - 6, entry, boardName);
    });
  }

  private drawLeaderboardRow(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    entry: LeaderboardEntry,
    boardName: CareerLeaderboardName,
  ) {
    const bg = this.add.graphics();
    bg.fillStyle(entry.isPlayer ? 0x31215c : 0x0d101b, entry.isPlayer ? 0.95 : 0.8);
    bg.fillRoundedRect(x, y, width, height, 8);
    bg.lineStyle(1, entry.isPlayer ? 0xf5c842 : 0x30364d, entry.isPlayer ? 0.9 : 0.55);
    bg.strokeRoundedRect(x, y, width, height, 8);
    container.add(bg);

    const rank = entry.rank !== null ? `#${entry.rank}` : '-';
    container.add(this.add.text(x + 10, y + height / 2, rank, {
      fontFamily: 'Arial',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#f5c842',
    }).setOrigin(0, 0.5));

    container.add(this.add.text(x + 58, y + height / 2, this.truncate(entry.playerName, 18), {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0, 0.5));

    const score = boardName === 'career_time'
      ? this.formatTime(entry.score)
      : (entry.formattedScore || this.formatNumber(entry.score));
    container.add(this.add.text(x + width - 10, y + height / 2, score, {
      fontFamily: 'Arial',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#a7f3d0',
    }).setOrigin(1, 0.5));
  }

  private addMetricPill(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    label: string,
    value: string,
  ) {
    const g = this.add.graphics();
    g.fillStyle(0x0d101b, 0.86);
    g.fillRoundedRect(x, y, width, 36, 8);
    g.lineStyle(1, 0x30364d, 0.7);
    g.strokeRoundedRect(x, y, width, 36, 8);
    container.add(g);

    container.add(this.add.text(x + 12, y + 18, label, {
      fontFamily: 'Arial',
      fontSize: '12px',
      color: '#9aa5bd',
    }).setOrigin(0, 0.5));

    container.add(this.add.text(x + width - 12, y + 18, value, {
      fontFamily: 'Arial',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(1, 0.5));
  }

  private addSmallMetric(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    label: string,
    value: string,
  ) {
    const g = this.add.graphics();
    g.fillStyle(0x101522, 0.78);
    g.fillRoundedRect(x, y, width, 56, 8);
    g.lineStyle(1, 0x2e3350, 0.55);
    g.strokeRoundedRect(x, y, width, 56, 8);
    container.add(g);

    container.add(this.add.text(x + 10, y + 9, label, {
      fontFamily: 'Arial',
      fontSize: '11px',
      color: '#9aa5bd',
      wordWrap: { width: width - 20 },
    }).setOrigin(0, 0));

    container.add(this.add.text(x + 10, y + 32, value, {
      fontFamily: 'Arial',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
      wordWrap: { width: width - 20 },
    }).setOrigin(0, 0));
  }

  private addSegmentButton(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    active: boolean,
    onClick: () => void,
  ) {
    const color = active ? 0x4c1d95 : 0x1f2433;
    const bg = this.add.rectangle(x, y, width, height, color, 1).setOrigin(0);
    bg.setStrokeStyle(1, active ? 0xe7b6ff : 0x40465f, active ? 0.9 : 0.7);
    bg.setInteractive({ useHandCursor: true }).on('pointerdown', onClick);
    container.add(bg);

    container.add(this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.floor(width / 10), 12, 15)}px`,
      fontStyle: 'bold',
      color: active ? '#ffffff' : '#b9c0d4',
      align: 'center',
      wordWrap: { width: width - 10 },
    }).setOrigin(0.5));
  }

  private addTextButton(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    color: number,
    onClick: () => void,
  ) {
    const bg = this.add.rectangle(x, y, width, height, color, 1).setOrigin(0);
    bg.setStrokeStyle(1, 0xffffff, 0.15);
    bg.setInteractive({ useHandCursor: true }).on('pointerdown', onClick);
    container.add(bg);

    container.add(this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: 'Arial',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      align: 'center',
      wordWrap: { width: width - 12 },
    }).setOrigin(0.5));
  }

  private renderActions(W: number, H: number, safeBottom: number, isMobile: boolean) {
    const gap = isMobile ? 8 : 12;
    const btnH = isMobile ? 48 : 46;
    const y = H - safeBottom - (isMobile ? btnH * 2 + gap : btnH);
    const maxW = Math.min(760, W - 24);

    if (isMobile) {
      const w = Math.max(140, (maxW - gap) / 2);
      const x = (W - (w * 2 + gap)) / 2;
      this.addSceneButton(x, y, w, btnH, I18n.t('Играть снова'), 0x3f18b8, () => this.playAgain());
      this.addSceneButton(x + w + gap, y, w, btnH, I18n.t('Главное меню'), 0x2d3345, () => this.openMainMenu());
      this.addSceneButton((W - maxW) / 2, y + btnH + gap, maxW, btnH, I18n.t('Обновить таблицу'), 0x1f6f8b, () => this.refreshLeaderboards());
      return;
    }

    const w = (maxW - gap * 2) / 3;
    const x = (W - maxW) / 2;
    this.addSceneButton(x, y, w, btnH, I18n.t('Играть снова'), 0x3f18b8, () => this.playAgain());
    this.addSceneButton(x + w + gap, y, w, btnH, I18n.t('Главное меню'), 0x2d3345, () => this.openMainMenu());
    this.addSceneButton(x + (w + gap) * 2, y, w, btnH, I18n.t('Обновить'), 0x1f6f8b, () => this.refreshLeaderboards());
  }

  private addSceneButton(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    color: number,
    onClick: () => void,
  ) {
    const bg = this.add.rectangle(x, y, width, height, color, 1).setOrigin(0);
    bg.setStrokeStyle(1, 0xffffff, 0.18);
    bg.setInteractive({ useHandCursor: true }).on('pointerdown', onClick);

    this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.floor(width / 12), 13, 16)}px`,
      fontStyle: 'bold',
      color: '#ffffff',
      align: 'center',
      wordWrap: { width: width - 14 },
    }).setOrigin(0.5);
  }

  private enablePanelScroll(
    container: Phaser.GameObjects.Container,
    viewport: { x: number; y: number; w: number; h: number },
    contentHeight: number,
  ) {
    const maskShape = this.make.graphics();
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(viewport.x, viewport.y, viewport.w, viewport.h);
    maskShape.setVisible(false);
    container.setMask(maskShape.createGeometryMask());

    const maxScroll = Math.max(0, contentHeight - viewport.h);
    if (maxScroll <= 0) return;

    let startPointerY = 0;
    let startContainerY = container.y;
    const dragZone = this.add.zone(viewport.x, viewport.y, viewport.w, viewport.h).setOrigin(0);
    dragZone.setInteractive();
    dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      startPointerY = pointer.y;
      startContainerY = container.y;
    });
    dragZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      const nextY = Phaser.Math.Clamp(startContainerY + pointer.y - startPointerY, viewport.y - maxScroll, viewport.y);
      container.y = nextY;
    });

    this.wheelHandler = (_pointer, _objects, _dx, dy) => {
      if (_pointer.x < viewport.x || _pointer.x > viewport.x + viewport.w) return;
      if (_pointer.y < viewport.y || _pointer.y > viewport.y + viewport.h) return;
      container.y = Phaser.Math.Clamp(container.y - dy * 0.55, viewport.y - maxScroll, viewport.y);
    };
    this.input.on('wheel', this.wheelHandler);
  }

  private drawBackground(W: number, H: number) {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x070911, 0x10071e, 0x191123, 0x05060d, 1);
    bg.fillRect(0, 0, W, H);
    bg.fillStyle(0x7b2cbf, 0.08);
    bg.fillCircle(W * 0.18, H * 0.22, Math.min(190, W * 0.25));
    bg.fillStyle(0x1f6f8b, 0.07);
    bg.fillCircle(W * 0.82, H * 0.7, Math.min(230, W * 0.3));
  }

  private drawPanel(x: number, y: number, width: number, height: number) {
    const g = this.add.graphics();
    g.fillStyle(0x0b0c14, 0.92);
    g.fillRoundedRect(x, y, width, height, 8);
    g.lineStyle(1, 0x7b2cbf, 0.75);
    g.strokeRoundedRect(x, y, width, height, 8);
  }

  private drawInnerCard(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
  ) {
    const g = this.add.graphics();
    g.fillStyle(color, 0.95);
    g.fillRoundedRect(x, y, width, height, 8);
    g.lineStyle(1, 0x49506d, 0.65);
    g.strokeRoundedRect(x, y, width, height, 8);
    container.add(g);
  }

  private playAgain() {
    GameStateManager.getInstance().resetForNewGame();
    this.scene.start('HubScene');
  }

  private openMainMenu() {
    this.scene.start('MainMenuScene');
  }

  private emptyLeaderboard(message: string): LeaderboardResult {
    return {
      entries: [],
      playerEntry: null,
      status: 'unavailable',
      message,
    };
  }

  private isMobileLayout(): boolean {
    const W = this.cameras.main.width;
    const H = this.cameras.main.height;
    return W < 760 || H < 560;
  }

  private formatNumber(value: number): string {
    return Math.floor(value || 0).toLocaleString('ru-RU');
  }

  private formatTime(ms: number): string {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const hours = Math.floor(minutes / 60);
    const restMinutes = minutes % 60;

    if (hours > 0) {
      return `${hours}:${String(restMinutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    return `${restMinutes}:${String(seconds).padStart(2, '0')}`;
  }

  private getEndingTypeLabel(type: string): string {
    switch (type) {
      case 'good':
        return I18n.t('хороший');
      case 'best':
        return I18n.t('лучший');
      case 'elite':
      case 'secret':
        return I18n.t('элитный');
      default:
        return I18n.t('обычный');
    }
  }

  private truncate(value: string, max: number): string {
    if (value.length <= max) return value;
    return `${value.slice(0, Math.max(1, max - 1))}…`;
  }
}
