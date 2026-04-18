import Phaser from 'phaser';
import { YandexAds } from '../core/YandexAds';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';
import { UIFactory } from '../ui/UIFactory';

export type ResultRewardModalData = {
  title: string;
  baseRewardLines: string[];
  adButtonText?: string;
  adDescription?: string;
  continueText?: string;
  onReward?: () => void;
  onContinue?: () => void;
};

export default class ResultRewardModal extends Phaser.Scene {
  private dataRef!: ResultRewardModalData;
  private adButtonBg?: Phaser.GameObjects.Rectangle;
  private adButtonText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private rewardGranted = false;
  private adAttempted = false;
  private closed = false;
  private resizeBound = false;

  constructor() {
    super('ResultRewardModal');
  }

  init(data: ResultRewardModalData) {
    this.dataRef = {
      ...data,
      title: I18n.translateText(data.title),
      baseRewardLines: I18n.translateText(data.baseRewardLines),
      adButtonText: data.adButtonText ? I18n.translateText(data.adButtonText) : undefined,
      adDescription: data.adDescription ? I18n.translateText(data.adDescription) : undefined,
      continueText: data.continueText ? I18n.translateText(data.continueText) : undefined,
    };
    this.rewardGranted = false;
    this.adAttempted = false;
    this.closed = false;
    this.resizeBound = false;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off('resize', this.handleResize, this);
        this.resizeBound = false;
      });
    }
    const isCompact = width < 520 || height < 620;
    const safePad = Math.max(12, RS.sidePad(width));
    const modalW = Math.min(width - safePad * 2, 620);
    const modalH = Math.min(height - 28, isCompact ? 430 : 470);
    const x = width / 2;
    const y = height / 2;
    const top = y - modalH / 2;
    const left = x - modalW / 2;
    const buttonH = isCompact ? 48 : 52;
    const buttonGap = 10;
    const hasAd = Boolean(this.dataRef.adButtonText && this.dataRef.onReward);

    this.add.rectangle(0, 0, width, height, 0x05030a, 0.72)
      .setOrigin(0)
      .setInteractive();

    const panel = this.add.graphics();
    panel.fillStyle(0x111426, 0.98);
    panel.fillRoundedRect(left, top, modalW, modalH, 8);
    panel.fillStyle(0x5b21b6, 0.18);
    panel.fillRoundedRect(left + 2, top + 2, modalW - 4, 12, 6);
    panel.lineStyle(2, 0x8b5cf6, 0.85);
    panel.strokeRoundedRect(left, top, modalW, modalH, 8);

    this.add.text(x, top + 30, this.dataRef.title, {
      fontFamily: 'Arial',
      fontSize: isCompact ? '18px' : '22px',
      color: '#f5e7ff',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: modalW - 34, useAdvancedWrap: true },
    }).setOrigin(0.5);

    this.add.text(x, top + (isCompact ? 68 : 78), this.dataRef.baseRewardLines.join('\n'), {
      fontFamily: 'Arial',
      fontSize: isCompact ? '14px' : '16px',
      color: '#dce7ff',
      align: 'center',
      lineSpacing: 6,
      wordWrap: { width: modalW - 38, useAdvancedWrap: true },
    }).setOrigin(0.5, 0);

    const adBlockY = top + (isCompact ? 178 : 198);
    const adBlockH = hasAd ? (isCompact ? 132 : 144) : 86;
    const adBlock = this.add.graphics();
    adBlock.fillStyle(0x0a1020, 0.96);
    adBlock.fillRoundedRect(left + 14, adBlockY, modalW - 28, adBlockH, 8);
    adBlock.lineStyle(1.2, hasAd ? 0xfacc15 : 0x475569, 0.75);
    adBlock.strokeRoundedRect(left + 14, adBlockY, modalW - 28, adBlockH, 8);

    const adTitle = hasAd ? I18n.t('Дополнительная награда за рекламу') : I18n.t('Дополнительной рекламы нет');
    this.add.text(x, adBlockY + 18, adTitle, {
      fontFamily: 'Arial',
      fontSize: isCompact ? '13px' : '14px',
      color: hasAd ? '#facc15' : '#94a3b8',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: modalW - 48, useAdvancedWrap: true },
    }).setOrigin(0.5);

    if (this.dataRef.adDescription) {
      this.add.text(x, adBlockY + 42, this.dataRef.adDescription, {
        fontFamily: 'Arial',
        fontSize: isCompact ? '12px' : '13px',
        color: '#b8c4dd',
        align: 'center',
        wordWrap: { width: modalW - 52, useAdvancedWrap: true },
      }).setOrigin(0.5, 0);
    }

    if (hasAd) {
      const adBtnW = Math.min(modalW - 48, 430);
      const adBtnY = adBlockY + adBlockH - buttonH / 2 - 12;
      this.adButtonBg = this.add.rectangle(x, adBtnY, adBtnW, buttonH, 0xf59e0b, 1)
        .setStrokeStyle(1, 0xfff4b8, 0.85)
        .setInteractive({ useHandCursor: true });
      this.adButtonText = this.add.text(x, adBtnY, this.dataRef.adButtonText!, {
        fontFamily: 'Arial',
        fontSize: isCompact ? '13px' : '15px',
        color: '#111111',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: adBtnW - 22, useAdvancedWrap: true },
      }).setOrigin(0.5);

      this.adButtonBg.on('pointerdown', () => this.tryRewardedAd());
      this.adButtonBg.on('pointerover', () => {
        if (!this.adAttempted && !this.rewardGranted) this.adButtonBg?.setFillStyle(0xfbbf24, 1);
      });
      this.adButtonBg.on('pointerout', () => {
        if (!this.adAttempted && !this.rewardGranted) this.adButtonBg?.setFillStyle(0xf59e0b, 1);
      });
    }

    this.statusText = this.add.text(x, top + modalH - buttonH - buttonGap - 28, '', {
      fontFamily: 'Arial',
      fontSize: isCompact ? '12px' : '13px',
      color: '#cbd5e1',
      align: 'center',
      wordWrap: { width: modalW - 40, useAdvancedWrap: true },
    }).setOrigin(0.5);

    const continueBtnW = Math.min(modalW - 48, 320);
    const continueY = top + modalH - buttonH / 2 - 16;
    const continueBg = this.add.rectangle(x, continueY, continueBtnW, buttonH, 0x4c1d95, 1)
      .setStrokeStyle(1, 0xa78bfa, 0.8)
      .setInteractive({ useHandCursor: true });
    this.add.text(x, continueY, this.dataRef.continueText ?? I18n.t('Продолжить без рекламы'), {
      fontFamily: 'Arial',
      fontSize: isCompact ? '14px' : '16px',
      color: '#ffffff',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: continueBtnW - 20, useAdvancedWrap: true },
    }).setOrigin(0.5);

    continueBg.on('pointerover', () => continueBg.setFillStyle(0x5b21b6, 1));
    continueBg.on('pointerout', () => continueBg.setFillStyle(0x4c1d95, 1));
    continueBg.on('pointerdown', () => this.closeModal());
  }

  private tryRewardedAd() {
    if (this.adAttempted || this.rewardGranted || !this.dataRef.onReward) {
      return;
    }

    this.adAttempted = true;
    this.setAdButtonState(I18n.t('Открываем рекламу...'), 0x475569, false);
    this.setStatus(I18n.t('Игра поставлена на паузу. Награда будет выдана только после полного просмотра рекламы.'), '#cbd5e1');

    let rewardedBySdk = false;

    YandexAds.showRewarded(
      () => {
        if (this.rewardGranted) {
          return;
        }
        rewardedBySdk = true;
        this.rewardGranted = true;
        this.dataRef.onReward?.();
        
        // Find the active background scene to show translation (usually HubScene, ClipPanel etc.)
        const activeScenes = this.scene.manager.getScenes(true);
        const parentScene = activeScenes.find(s => s.scene.key !== 'ResultRewardModal') || this.scene.manager.getScene('HubScene');
        if (parentScene) {
          const w = parentScene.cameras.main.width;
          const h = parentScene.cameras.main.height;
          UIFactory.createFeedbackToast(
            parentScene,
            w / 2,
            RS.closeBtnY(h) - 40,
            I18n.t('Награда получена'),
            I18n.t('Бонус успешно начислен. Обновлено!'),
            false
          );
        }
        
        // Автоматически закрываем окно сразу после рекламы
        this.closeModal();
      },
      () => {
        if (this.closed) {
          return;
        }
        if (!rewardedBySdk && !this.rewardGranted) {
          this.setAdButtonState(I18n.t('Реклама не завершена'), 0x475569, false);
          this.setStatus(I18n.t('Дополнительная награда не выдана. Можно продолжить обычный результат.'), '#ffd1d1');
        }
      },
      () => {
        if (this.closed || this.rewardGranted) {
          return;
        }
        this.setAdButtonState(I18n.t('Реклама недоступна'), 0x475569, false);
        this.setStatus(I18n.t('Сейчас рекламу показать нельзя. Основная награда уже сохранена.'), '#ffd1d1');
      },
    );
  }

  private setAdButtonState(text: string, color: number, interactive: boolean) {
    this.adButtonText?.setText(text);
    this.adButtonBg?.setFillStyle(color, 1);
    if (interactive) {
      this.adButtonBg?.setInteractive({ useHandCursor: true });
    } else {
      this.adButtonBg?.disableInteractive();
    }
  }

  private setStatus(text: string, color: string) {
    this.statusText?.setText(text);
    this.statusText?.setColor(color);
  }

  private closeModal() {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.dataRef.onContinue?.();
    this.scene.stop();
  }

  private handleResize() {
    this.scene.restart();
  }
}
