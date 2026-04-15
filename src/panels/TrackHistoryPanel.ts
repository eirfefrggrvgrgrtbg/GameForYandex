/**
 * TrackHistoryPanel — Shows all released tracks and the best track.
 */
import Phaser from 'phaser';
import { TrackManager } from '../core/TrackManager';
import type { TrackReleaseResult } from '../data/TrackConfig';
import { GameStateManager } from '../core/GameStateManager';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';

const GRADE_COLORS: Record<TrackReleaseResult['grade'], string> = {
  S: '#FFD700', A: '#00FF88', B: '#88CCFF', C: '#FFAA00', F: '#FF4444'
};

const STATUS_COLORS: Record<TrackReleaseResult['status'], string> = {
  flop: '#ff5d73',
  norm: '#9fb3c8',
  hit: '#00ff88',
};

const STATUS_SHORT: Record<TrackReleaseResult['status'], string> = {
  flop: 'ФЛОП',
  norm: 'НОРМ',
  hit: I18n.t(I18n.t('ХИТ')),
};

export default class TrackHistoryPanel extends Phaser.Scene {
  constructor() {
    super('TrackHistoryPanel');
  }

  create() {
    const { width, height } = this.cameras.main;
    const viewportPad = Phaser.Math.Clamp(Math.round(width * 0.018), 6, 12);
    const panelW = Math.min(width - viewportPad * 2, 390);
    const panelX = (width - panelW) / 2;
    const panelR = 10;
    const currentDay = GameStateManager.getInstance().getState().day;
    const tm = TrackManager.getInstance();
    const tracks = tm.getAllTracks().slice().reverse();
    const best = tm.getBestTrack();

    this.add.rectangle(0, 0, width, height, 0x050510, 0.8).setOrigin(0);
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a0510, 0x1f0f33, 0x180b29, 0x05020a, 1);
    bg.fillRect(0, 0, width, height);

    const scale = Phaser.Math.Clamp(panelW / 390, 0.82, 1);
    const titleFs = Phaser.Math.Clamp(Math.round(RS.titleFs(width) * scale), 18, 34);
    const bodyFs = Phaser.Math.Clamp(Math.round(RS.bodyFs(width) * scale), 12, 18);
    const captionFs = Phaser.Math.Clamp(Math.round(RS.captionFs(width) * scale), 10, 15);
    const tinyFs = Phaser.Math.Clamp(Math.round(RS.tinyFs(width) * scale), 9, 13);
    const statFs = Phaser.Math.Clamp(Math.round(panelW * 0.024), 8, 11);
    const rightInset = Phaser.Math.Clamp(Math.round(18 * scale), 14, 20);
    const headerY = Math.max(24, Math.round(height * 0.05));

    this.add.text(width / 2, headerY, '📋 МОИ ТРЕКИ', {
      fontFamily: 'Arial',
      fontSize: `${titleFs}px`,
      color: '#8844ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const close = this.add.text(panelX + panelW - rightInset + 2, headerY - Math.round(10 * scale), '✕', {
      fontFamily: 'Arial',
      fontSize: `${Math.round(titleFs * 1.04)}px`,
      color: '#555',
      fontStyle: 'bold',
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(80);
    close.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });

    let yCursor = headerY + titleFs + Math.round(8 * scale);
    if (best?.result) {
      const b = best.result;
      const bColor = GRADE_COLORS[b.grade];
      const bannerH = Phaser.Math.Clamp(Math.round(62 * scale), 50, 72);

      const g = this.add.graphics();
      g.fillStyle(0x111122, 1);
      g.fillRoundedRect(panelX, yCursor, panelW, bannerH, panelR);
      g.lineStyle(2, 0xffd700, 0.95);
      g.strokeRoundedRect(panelX, yCursor, panelW, bannerH, panelR);

      this.add.text(panelX + 8, yCursor + 5, '🏆 ЛУЧШИЙ ТРЕК:', {
        fontFamily: 'Arial',
        fontSize: `${tinyFs}px`,
        color: '#aaa',
        fontStyle: 'bold',
      });

      this.add.text(panelX + 8, yCursor + 7 + tinyFs, `"${best.name}"`, {
        fontFamily: 'Arial',
        fontSize: `${captionFs}px`,
        color: bColor,
        fontStyle: 'bold',
        wordWrap: { width: panelW * 0.58 },
        maxLines: 1,
      });

      this.add.text(panelX + panelW - rightInset, yCursor + 7 + tinyFs, `${b.grade} ${b.criticScore}/50 ${STATUS_SHORT[b.status]}`, {
        fontFamily: 'Arial',
        fontSize: `${captionFs}px`,
        color: bColor,
        fontStyle: 'bold',
      }).setOrigin(1, 0);

      yCursor += bannerH + Math.round(10 * scale);
    }

    const btnY = RS.closeBtnY(height);
    const listTop = yCursor;
    const listBottom = btnY - Math.max(18, Math.round(20 * scale));
    const listH = Math.max(96, listBottom - listTop);

    if (tracks.length === 0) {
      this.add.text(width / 2, listTop + listH / 2, 'Треки ещё не выпущены.\nЗайди в Студию и начни!', {
        fontFamily: 'Arial',
        fontSize: `${bodyFs}px`,
        color: '#555',
        align: 'center',
      }).setOrigin(0.5);

      const newBtnEmpty = this.add.text(width / 2, btnY, '+ Новый трек', {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(RS.buttonFs(width) * scale), 14, 18)}px`,
        color: '#000',
        backgroundColor: '#ff8844',
        padding: {
          x: Phaser.Math.Clamp(Math.round(18 * scale), 14, 22),
          y: Phaser.Math.Clamp(Math.round(8 * scale), 6, 10),
        },
        fontStyle: 'bold',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(80);
      newBtnEmpty.on('pointerdown', () => {
        this.scene.stop();
        this.scene.launch('TrackBuilderPanel');
      });
      return;
    }

    const rowH = Phaser.Math.Clamp(Math.round(80 * scale), 66, 88);
    const rowGap = Phaser.Math.Clamp(Math.round(6 * scale), 4, 8);
    const totalH = tracks.length * (rowH + rowGap) - rowGap;
    const maxScroll = Math.max(0, totalH - listH);

    const scrollCont = this.add.container(0, listTop);
    const maskG = this.make.graphics();
    maskG.setVisible(false);
    maskG.fillStyle(0xffffff);
    maskG.fillRect(panelX, listTop, panelW, listH);
    scrollCont.setMask(maskG.createGeometryMask());

    const gradeFs = Phaser.Math.Clamp(Math.round(32 * scale), 22, 34);
    const leftX = panelX + 10;
    const rightX = panelX + panelW - rightInset;
    const rightColW = Phaser.Math.Clamp(Math.round(panelW * 0.34), 104, 138);
    const rightW = Phaser.Math.Clamp(Math.round(panelW * 0.34), 108, 140);
    const nameX = leftX + Math.round(gradeFs * 0.9) + 8;
    const nameWrapW = Math.max(80, panelW - rightW - (nameX - panelX) - 10);
    const fmtV = (v: number) => (v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v));

    tracks.forEach((track, i) => {
      const y = i * (rowH + rowGap);
      const r = track.result;
      const gc = r ? GRADE_COLORS[r.grade] : '#9fb3c8';
      const isBest = track.id === best?.id;

      const rowBg = this.add.graphics();
      rowBg.fillStyle(isBest ? 0x111100 : 0x0d0d1e, 1);
      rowBg.fillRoundedRect(panelX, y, panelW, rowH, 8);
      rowBg.lineStyle(1, isBest ? 0xffd700 : 0x222233, isBest ? 0.9 : 1);
      rowBg.strokeRoundedRect(panelX, y, panelW, rowH, 8);
      scrollCont.add(rowBg);

      const gradeTx = this.add.text(leftX, y + Math.round(rowH * 0.14), r ? r.grade : '…', {
        fontFamily: 'Arial',
        fontSize: `${gradeFs}px`,
        color: gc,
        fontStyle: 'bold',
      });
      scrollCont.add(gradeTx);

      const nameTx = this.add.text(nameX, y + 6, `"${track.name}"`, {
        fontFamily: 'Arial',
        fontSize: `${captionFs}px`,
        color: '#fff',
        fontStyle: 'bold',
        wordWrap: { width: nameWrapW },
        maxLines: 1,
      });
      scrollCont.add(nameTx);

      const dayTx = this.add.text(nameX, y + 8 + captionFs, `День ${track.day}`, {
        fontFamily: 'Arial',
        fontSize: `${tinyFs}px`,
        color: '#666',
      });
      scrollCont.add(dayTx);

      if (r?.viralHit) {
        const viral = this.add.text(nameX, y + 10 + captionFs + tinyFs, '🔥 ВИРУС', {
          fontFamily: 'Arial',
          fontSize: `${tinyFs}px`,
          color: '#ff4488',
          fontStyle: 'bold',
        });
        scrollCont.add(viral);
      }

      if (track.postReleaseComplete && r) {
        const views = this.add.text(rightX, y + 6, `${fmtV(r.views)}`, {
          fontFamily: 'Arial',
          fontSize: `${statFs}px`,
          color: '#88CCFF',
          fontStyle: 'bold',
        }).setOrigin(1, 0);
        const status = this.add.text(rightX, y + 8 + statFs, `${r.grade} ${r.criticScore}/50 ${STATUS_SHORT[r.status]}`, {
          fontFamily: 'Arial',
          fontSize: `${statFs}px`,
          color: STATUS_COLORS[r.status],
          fontStyle: 'bold',
        }).setOrigin(1, 0);
        const gains = this.add.text(rightX, y + 10 + statFs * 2, `+$${track.accruedRevenue || r.revenue} / +${fmtV(track.accruedFanGain || r.fanGain)}`, {
          fontFamily: 'Arial',
          fontSize: `${statFs}px`,
          color: '#aaffaa',
          fontStyle: 'bold',
        }).setOrigin(1, 0);
        this.trimTextToWidth(views, rightColW);
        this.trimTextToWidth(status, rightColW);
        this.trimTextToWidth(gains, rightColW);
        scrollCont.add([views, status, gains]);
      } else {
        const daysLeft = Math.max(0, 4 - track.postReleaseDay);
        const daysUntilReview = Math.max(0, track.reviewDueDay - currentDay);
        const views = this.add.text(rightX, y + 6, `${fmtV(track.currentViews)}`, {
          fontFamily: 'Arial',
          fontSize: `${statFs}px`,
          color: '#88CCFF',
          fontStyle: 'bold',
        }).setOrigin(1, 0);
        const statusLine = daysUntilReview > 0
          ? `Д${track.postReleaseDay + 1}/4 · ревью ${daysUntilReview}д`
          : `Д${track.postReleaseDay + 1}/4 · осталось ${daysLeft}д`;
        const stat2 = this.add.text(rightX, y + 8 + statFs, statusLine, {
          fontFamily: 'Arial',
          fontSize: `${statFs}px`,
          color: '#ffcc88',
          fontStyle: 'bold',
        }).setOrigin(1, 0);
        const stat3 = this.add.text(rightX, y + 10 + statFs * 2, 'в процессе', {
          fontFamily: 'Arial',
          fontSize: `${statFs}px`,
          color: '#9999aa',
        }).setOrigin(1, 0);
        this.trimTextToWidth(views, rightColW);
        this.trimTextToWidth(stat2, rightColW);
        this.trimTextToWidth(stat3, rightColW);
        scrollCont.add([views, stat2, stat3]);
      }
    });

    let scrollY = 0;
    let dragStartY = 0;
    let dragStartScroll = 0;
    const setScroll = (val: number) => {
      scrollY = Phaser.Math.Clamp(val, 0, maxScroll);
      scrollCont.y = listTop - scrollY;
    };

    if (maxScroll > 0) {
      const scrollZone = this.add.zone(panelX + panelW / 2, listTop + listH / 2, panelW, listH)
        .setOrigin(0.5)
        .setInteractive();
      scrollZone.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
        dragStartY = ptr.y;
        dragStartScroll = scrollY;
      });
      scrollZone.on('pointermove', (ptr: Phaser.Input.Pointer) => {
        if (!ptr.isDown) return;
        setScroll(dragStartScroll + (dragStartY - ptr.y));
      });
      this.input.on('wheel', (_p: unknown, _g: unknown, _dx: number, dy: number) => {
        setScroll(scrollY + dy * 0.6);
      });
    }

    const newBtn = this.add.text(width / 2, btnY, '+ Новый трек', {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(RS.buttonFs(width) * scale), 14, 18)}px`,
      color: '#000',
      backgroundColor: '#ff8844',
      padding: {
        x: Phaser.Math.Clamp(Math.round(18 * scale), 14, 22),
        y: Phaser.Math.Clamp(Math.round(8 * scale), 6, 10),
      },
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(80);
    newBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.launch('TrackBuilderPanel');
    });
  }

  private trimTextToWidth(textObj: Phaser.GameObjects.Text, maxWidth: number) {
    let content = textObj.text;
    if (textObj.width <= maxWidth) return;

    while (content.length > 2 && textObj.width > maxWidth) {
      content = `${content.slice(0, -2)}…`;
      textObj.setText(content);
    }
  }
}
