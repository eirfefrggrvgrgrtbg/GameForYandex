import BasePanel from './BasePanel';
import { TrackManager } from '../core/TrackManager';
import { GameStateManager } from '../core/GameStateManager';
import type { ClipMinigameResult } from '../minigames/ClipShootingGame';

export default class ClipPanel extends BasePanel {

  private getClipCostMultiplier(stage: number): number {
    const stageLevel = Math.max(1, Math.min(5, stage));
    const table: Record<number, number> = {
      1: 1,
      2: 1.2,
      3: 1.95,
      4: 3.25,
      5: 5.6,
    };
    return table[stageLevel] ?? 5.6;
  }

  private getClipCost(baseCost: number, stage: number): number {
    if (baseCost <= 0) {
      return 0;
    }
    return Math.round((baseCost * this.getClipCostMultiplier(stage)) / 10) * 10;
  }

  constructor() {
    super('ClipPanel', 'Съёмка Клипа');
    this.isActionsAutoRendered = false;
  }

  create() {
    super.create();
    this.buildUI();
  }

  private buildUI() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const tracks = TrackManager.getInstance().getAllTracks().filter(t => !t.hasShotClip && !!t.result);

    this.add.text(width / 2, 82, 'КЛИПЫ', {
      font: 'bold 24px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    this.add.text(width / 2, 108, 'Выбери трек и запусти режим съёмки', {
      font: '13px Arial', color: '#9aa3c7', align: 'center'
    }).setOrigin(0.5);

    if (tracks.length === 0) {
      this.add.text(width / 2, 208, 'Нет треков с готовым ревью для клипа.', {
        font: '16px Arial', color: '#888', align: 'center'
      }).setOrigin(0.5);

      this.add.text(width / 2, 244, 'Сними и выпусти трек, затем возвращайся в «Клипы».', {
        font: '13px Arial', color: '#a3a3b8', align: 'center'
      }).setOrigin(0.5);
      return;
    }

    const panelTop = 138;
    const panelHeight = Math.min(420, Math.max(320, height - 250));
    this.add.rectangle(width / 2, panelTop + panelHeight / 2, width * 0.88, panelHeight, 0x11162a, 0.42)
      .setStrokeStyle(1, 0x4b5a89, 0.5);

    let selectedTrackId = tracks[tracks.length - 1].id;
    let selectedTrackName = tracks[tracks.length - 1].name;

    const selectedTrackText = this.add.text(width / 2, panelTop + 34, `Выбран: "${selectedTrackName}"`, {
      font: 'bold 15px Arial', color: '#dbe4ff', align: 'center', wordWrap: { width: width * 0.72 }
    }).setOrigin(0.5);

    const ctaBtn = this.add.text(width / 2, panelTop + 82, 'СНЯТЬ КЛИП', {
      font: 'bold 24px Arial',
      color: '#0b0b0b',
      backgroundColor: '#ffd166',
      padding: { x: 30, y: 14 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    ctaBtn.on('pointerdown', () => this.showClipOptions(selectedTrackId, selectedTrackName));

    this.add.text(width / 2, panelTop + 130, 'Доступные треки:', {
      font: '13px Arial', color: '#9aa3c7'
    }).setOrigin(0.5);

    const visibleTracks = tracks.slice(-6).reverse();
    const rowStartY = panelTop + 164;
    const rowGap = 44;
    const rowBgs: Phaser.GameObjects.Rectangle[] = [];
    const rowLabels: Phaser.GameObjects.Text[] = [];

    const applySelectionStyle = () => {
      visibleTracks.forEach((track, idx) => {
        const isSelected = track.id === selectedTrackId;
        rowBgs[idx].setFillStyle(isSelected ? 0x5e5130 : 0x32384f, isSelected ? 0.96 : 0.85);
        rowBgs[idx].setStrokeStyle(1, isSelected ? 0xffd166 : 0x6b7392, isSelected ? 0.95 : 0.5);
        rowLabels[idx].setColor(isSelected ? '#fff7db' : '#dde2ff');
      });
    };

    visibleTracks.forEach((track, idx) => {
      const y = rowStartY + idx * rowGap;
      const bg = this.add.rectangle(width / 2, y, width * 0.8, 34, 0x32384f, 0.85)
        .setStrokeStyle(1, 0x6b7392, 0.5)
        .setInteractive({ useHandCursor: true });

      const title = this.add.text(width / 2, y, track.name, {
        font: '15px Arial', color: '#dde2ff',
      }).setOrigin(0.5);

      bg.on('pointerdown', () => {
        selectedTrackId = track.id;
        selectedTrackName = track.name;
        selectedTrackText.setText(`Выбран: "${selectedTrackName}"`);
        applySelectionStyle();
      });

      rowBgs.push(bg);
      rowLabels.push(title);
    });

    applySelectionStyle();

    if (tracks.length > visibleTracks.length) {
      this.add.text(width / 2, rowStartY + visibleTracks.length * rowGap + 12, `И ещё ${tracks.length - visibleTracks.length} трек(ов) в архиве`, {
        font: '11px Arial', color: '#6f7899'
      }).setOrigin(0.5);
    }
  }

  private showClipOptions(trackId: string, trackName: string) {
    this.children.removeAll();
    super.create(); // Restore bg and close button

    const width = this.cameras.main.width;
    const stage = GameStateManager.getInstance().getState().stage;
    const homeCost = this.getClipCost(50, stage);
    const decentCost = this.getClipCost(200, stage);
    const proCost = this.getClipCost(1000, stage);
    this.add.text(width / 2, 80, `Снять Клип: "${trackName}"`, { font: 'bold 20px Arial', color: '#fff' }).setOrigin(0.5);

    const createOpt = (y: number, title: string, costStr: string, optKey: 'home' | 'decent' | 'pro', moneyCost: number, energyCost: number) => {
      const bg = this.add.rectangle(width / 2, y, width * 0.8, 60, 0x223344).setInteractive();
      this.add.text(width / 2, y - 10, title, { font: 'bold 16px Arial', color: '#fff' }).setOrigin(0.5);
      this.add.text(width / 2, y + 15, costStr, { font: '14px Arial', color: '#aaa' }).setOrigin(0.5);

      bg.on('pointerdown', () => this.shootClip(trackId, optKey, moneyCost, energyCost));
    };

    createOpt(150, '🎬 Домашний клип', `💰 $${homeCost} | ⚡ 20`, 'home', homeCost, 20);
    createOpt(230, '🎥 Студийный клип', `💰 $${decentCost} | ⚡ 30`, 'decent', decentCost, 30);
    createOpt(310, '🌟 Проф. продакшн', `💰 $${proCost} | ⚡ 50`, 'pro', proCost, 50);
  }

  private shootClip(trackId: string, type: 'home' | 'decent' | 'pro', moneyCost: number, energyCost: number) {
    const mgr   = GameStateManager.getInstance();
    const state = mgr.getState();

    if (state.money < moneyCost) {
      this.showToast('Недостаточно денег!');
      return;
    }
    if (state.energy < energyCost) {
      this.showToast('Недостаточно энергии!');
      return;
    }

    // Deduct costs before launching the mini-game
    const dayEnded = mgr.applyActionEffects(energyCost, { money: -moneyCost });
    if (dayEnded) {
      this.scene.stop();
      return;
    }

    // Find the track name for the mini-game header
    const track = TrackManager.getInstance().getTrackById(trackId);
    const trackName = track?.name ?? 'Неизвестный трек';

    // Launch mini-game overlay
    this.scene.launch('ClipShootingGame', {
      config: { trackName, type },
      onComplete: (miniResult: ClipMinigameResult) => {
        this._finishShootClip(trackId, type, miniResult);
      },
    });
  }

  private _finishShootClip(
    trackId: string,
    type: 'home' | 'decent' | 'pro',
    miniResult: ClipMinigameResult
  ) {
    const mgr   = GameStateManager.getInstance();
    const state = mgr.getState();

    const result = TrackManager.getInstance().shootClip(
      trackId, type, state.popularity, state.skills.visual.level, miniResult.bonus
    );

    if (result.success) {
      mgr.addFans(result.fansGained);
    }

    // Replace screen with summary
    this.children.removeAll();
    super.create();

    const width  = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Grade-color mapping
    const gradeColors: Record<ClipMinigameResult['grade'], string> = {
      gold:   '#ffd166',
      silver: '#88ccff',
      bronze: '#cc8833',
      miss:   '#ff4455',
    };
    const gradeColor = gradeColors[miniResult.grade];

    this.add.text(width / 2, height / 2 - 90, 'КЛИП ГОТОВ', {
      font: 'bold 26px Arial', color: '#00ff88',
    }).setOrigin(0.5);

    // Mini-game result badge
    this.add.text(width / 2, height / 2 - 54, `Кадров поймано: ${miniResult.score} / 30`, {
      font: 'bold 16px Arial', color: gradeColor,
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 14, result.message, {
      font: '15px Arial', color: '#fff',
      wordWrap: { width: width * 0.82 }, align: 'center',
    }).setOrigin(0.5);

    if (result.fansGained > 0) {
      this.add.text(width / 2, height / 2 + 34, `+${result.fansGained} Фанатов`, {
        font: 'bold 20px Arial', color: '#ffcc00',
      }).setOrigin(0.5);
    }

    if (miniResult.bonus > 1.0) {
      const bonusPct = Math.round((miniResult.bonus - 1) * 100);
      this.add.text(width / 2, height / 2 + 62, `Бонус за съёмку: +${bonusPct}% к просмотрам`, {
        font: '13px Arial', color: gradeColor,
      }).setOrigin(0.5);
    }

    const backBtn = this.add.text(width / 2, height - 70, 'Назад', {
      font: '18px Arial', color: '#fff', backgroundColor: '#444', padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => {
      this.children.removeAll();
      super.create();
      this.buildUI();
    });
  }

  private showToast(msg: string) {
    const txt = this.add.text(this.cameras.main.width / 2, this.cameras.main.height - 120, msg, {
      font: '14px Arial', color: '#ffaaaa', backgroundColor: '#440000', padding: { x: 10, y: 5 }
    }).setOrigin(0.5);
    this.time.delayedCall(2000, () => txt.destroy());
  }
}
