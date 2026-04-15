import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { EQUIPMENT_ITEMS, type EquipmentItem, type SetupSkillKey } from '../data/EquipmentConfig';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';

const SKILL_LABELS: Record<SetupSkillKey, string> = {
  text: I18n.t(I18n.t('Текст')),
  beatmaking: I18n.t(I18n.t('Биты')),
  flow: I18n.t(I18n.t('Флоу')),
  mixing: I18n.t(I18n.t('Сведение')),
  promotion: I18n.t(I18n.t('Промо')),
  visual: I18n.t(I18n.t('Визуал')),
  performance: I18n.t(I18n.t('Харизма')),
};

export default class EquipmentShopPanel extends Phaser.Scene {
  private returnTo = 'HubScene';
  private viewStage = 1;
  private purchasing = false;

  constructor() {
    super('EquipmentShopPanel');
  }

  init(data: { returnTo?: string }) {
    this.returnTo = data?.returnTo || 'HubScene';
    this.purchasing = false;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const ownedIds = new Set(gsm.getOwnedEquipmentIds());

    if (!this.scale.listeners('resize').some((fn: any) => fn.context === this)) {
      this.scale.on('resize', () => {
        if (this.scene.isActive()) this.scene.restart({ returnTo: this.returnTo });
      }, this);
    }

    const savedStage = this.registry.get('equipmentShopViewStage');
    if (typeof savedStage !== 'number') {
      this.viewStage = Phaser.Math.Clamp(state.stage, 1, 5);
      this.registry.set('equipmentShopViewStage', this.viewStage);
    } else {
      this.viewStage = Phaser.Math.Clamp(savedStage, 1, 5);
    }

    const stageItems = EQUIPMENT_ITEMS.filter((item) => item.minStage === this.viewStage);
    const isMobile = RS.isMobile(width);
    const cardW = RS.contentW(width);
    const cardX = RS.contentX(width);
    const listTop = Math.round(height * (isMobile ? 0.205 : 0.2));
    const closeY = RS.closeBtnY(height);
    const viewportHeight = Math.max(130, closeY - listTop - Math.max(58, Math.round(height * 0.05)));
    const gap = isMobile ? 10 : 12;

    UIFactory.createModalBackground(this, width, height);
    UIFactory.createHeader(this, I18n.t(I18n.t('Магазин оборудования')), width);

    this.add.text(width / 2, Math.round(height * 0.11), `Баланс: $${state.money.toLocaleString()}`, {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.038), 14, 20)}px`,
      color: '#b8f2e6',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(3);

    const setupSummary = this.formatSetupSummary(gsm.getSetupBonuses());
    this.add.text(width / 2, Math.round(height * 0.145), `Мой сетап: ${ownedIds.size} предметов${setupSummary ? ` | ${setupSummary}` : ''}`, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.027), 11, 14)}px`,
      color: '#c9c6df',
      align: 'center',
      wordWrap: { width: Math.min(width - 24, 700), useAdvancedWrap: true },
    }).setOrigin(0.5);

    this.createStageSwitcher(width, height, state.stage);

    const list = this.add.container(0, listTop).setDepth(20);
    let contentHeight = 0;

    stageItems.forEach((item) => {
      const cardH = this.createItemCard(list, item, {
        x: cardX,
        y: contentHeight,
        width: cardW,
        minHeight: Phaser.Math.Clamp(Math.round(height * 0.165), 120, 154),
        isMobile,
        owned: ownedIds.has(item.id),
        locked: state.stage < item.minStage,
        canBuy: !ownedIds.has(item.id) && state.stage >= item.minStage && state.money >= item.price,
      });
      contentHeight += cardH + gap;
    });

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, listTop, width, viewportHeight);
    list.setMask(maskRect.createGeometryMask());

    let dragStartY = 0;
    let listStartY = listTop;
    const minListY = () => listTop - Math.max(0, contentHeight - viewportHeight);
    const setListY = (nextY: number) => {
      list.y = Phaser.Math.Clamp(nextY, minListY(), listTop);
    };

    const listZone = this.add.zone(width / 2, listTop + viewportHeight / 2, width, viewportHeight)
      .setInteractive({ useHandCursor: true })
      .setDepth(1);

    listZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      listStartY = list.y;
    });

    listZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      setListY(listStartY + pointer.y - dragStartY);
    });

    this.input.on('wheel', (_pointer: unknown, _go: unknown, _dx: number, dy: number) => {
      setListY(list.y - dy * 0.36);
    });

    UIFactory.createCloseButton(this, width, height, I18n.t(I18n.t('Закрыть магазин')), () => this.closeBack());
  }

  private createStageSwitcher(width: number, height: number, playerStage: number) {
    const y = Math.round(height * 0.165);
    const stageText = `Этап ${this.viewStage}${playerStage < this.viewStage ? ' (заблокировано)' : ''}`;
    const center = this.add.text(width / 2, y, stageText, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.026), 12, 16)}px`,
      color: playerStage < this.viewStage ? '#ff8888' : '#9ad1ff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    const arrowOffset = Math.max(92, center.width / 2 + 34);
    const arrowFs = RS.captionFs(width);

    if (this.viewStage > 1) {
      this.add.text(width / 2 - arrowOffset, y, '< Пред', {
        fontFamily: 'Arial',
        fontSize: `${arrowFs}px`,
        color: '#ffb26b',
        fontStyle: 'bold',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.viewStage -= 1;
        this.registry.set('equipmentShopViewStage', this.viewStage);
        this.scene.restart({ returnTo: this.returnTo });
      });
    }

    if (this.viewStage < 5) {
      this.add.text(width / 2 + arrowOffset, y, 'След >', {
        fontFamily: 'Arial',
        fontSize: `${arrowFs}px`,
        color: '#ffb26b',
        fontStyle: 'bold',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.viewStage += 1;
        this.registry.set('equipmentShopViewStage', this.viewStage);
        this.scene.restart({ returnTo: this.returnTo });
      });
    }
  }

  private createItemCard(
    list: Phaser.GameObjects.Container,
    item: EquipmentItem,
    layout: {
      x: number;
      y: number;
      width: number;
      minHeight: number;
      isMobile: boolean;
      owned: boolean;
      locked: boolean;
      canBuy: boolean;
    },
  ): number {
    const { x, y, width, minHeight, isMobile, owned, locked, canBuy } = layout;
    const btnW = isMobile ? 96 : 118;
    const btnH = Math.max(RS.minTouch(), isMobile ? 44 : 48);
    const iconAreaW = isMobile ? 76 : 86;
    const sidePad = isMobile ? 12 : 16;
    const textX = x + iconAreaW + sidePad;
    const textW = Math.max(100, width - iconAreaW - btnW - sidePad * 4);

    const title = this.add.text(textX, y + 14, item.title, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(minHeight * 0.13), 13, 20)}px`,
      color: '#ffffff',
      fontStyle: 'bold',
      wordWrap: { width: textW, useAdvancedWrap: true },
      maxLines: 2,
    });
    list.add(title);

    const bonus = this.add.text(textX, title.y + title.height + 4, this.getBonusLine(item), {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(minHeight * 0.1), 11, 14)}px`,
      color: '#9fffc0',
      wordWrap: { width: textW, useAdvancedWrap: true },
    });
    list.add(bonus);

    const description = this.add.text(textX, bonus.y + bonus.height + 4, item.description, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(minHeight * 0.095), 10, 13)}px`,
      color: '#b9b6cf',
      wordWrap: { width: textW, useAdvancedWrap: true },
    });
    list.add(description);

    const contentBottom = description.y + description.height;
    const cardH = Math.max(minHeight, contentBottom - y + 38);

    const bg = this.add.graphics();
    bg.fillStyle(locked ? 0x0f0b12 : 0x1a1525, 0.92);
    bg.fillRoundedRect(x, y, width, cardH, 8);
    bg.lineStyle(2, owned ? 0x22aa66 : 0x9d4edd, 0.72);
    bg.strokeRoundedRect(x, y, width, cardH, 8);
    list.addAt(bg, Math.max(0, list.length - 3));

    const iconX = x + sidePad + iconAreaW / 2;
    const iconY = y + Math.min(42, cardH * 0.32);
    const iconBg = this.add.circle(iconX, iconY, isMobile ? 24 : 27, 0x0f172a, 0.92)
      .setStrokeStyle(1.5, 0x6d4ea1, 0.85);
    const icon = this.add.text(iconX, iconY, item.icon, {
      fontSize: `${Phaser.Math.Clamp(Math.round(minHeight * 0.2), 22, 32)}px`,
      align: 'center',
      fixedWidth: iconAreaW,
    }).setOrigin(0.5);
    list.add([iconBg, icon]);

    const priceLabel = owned ? I18n.t(I18n.t('Уже в сетапе')) : `Цена: $${item.price.toLocaleString()}`;
    const price = this.add.text(textX, y + cardH - 23, priceLabel, {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(minHeight * 0.09), 11, 14)}px`,
      color: owned ? '#66ffb0' : '#ffde8a',
    });
    list.add(price);

    const btnLabel = owned ? I18n.t(I18n.t('КУПЛЕНО')) : canBuy ? I18n.t(I18n.t('КУПИТЬ')) : locked ? I18n.t(I18n.t('БЛОК')) : I18n.t(I18n.t('ДОРОГО'));
    const btnColor = owned ? 0x2a7f4f : canBuy ? 0x3a0ca3 : 0x4a4a4a;
    const btnX = x + width - sidePad - btnW / 2;
    const btnY = y + cardH / 2;
    const btnBg = this.add.rectangle(btnX, btnY, btnW, btnH, btnColor, 1)
      .setOrigin(0.5)
      .setStrokeStyle(1, canBuy ? 0xb29dff : 0x666666, 0.75);
    const btnText = this.add.text(btnX, btnY, btnLabel, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(minHeight * 0.11), 11, 15)}px`,
      color: '#ffffff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);
    list.add([btnBg, btnText]);

    if (canBuy) {
      this.bindBuyButton(btnBg, btnText, item, btnLabel, btnColor);
    }

    return cardH;
  }

  private bindBuyButton(
    btnBg: Phaser.GameObjects.Rectangle,
    btnText: Phaser.GameObjects.Text,
    item: EquipmentItem,
    label: string,
    color: number,
  ) {
    btnBg.setInteractive({ useHandCursor: true });
    btnBg.on('pointerover', () => btnBg.setFillStyle(0x5a189a, 1));
    btnBg.on('pointerout', () => btnBg.setFillStyle(color, 1));

    let pointerDownY = 0;
    let pointerDownX = 0;
    btnBg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointerDownX = pointer.x;
      pointerDownY = pointer.y;
    });

    btnBg.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.purchasing) return;
      const moved = Phaser.Math.Distance.Between(pointerDownX, pointerDownY, pointer.x, pointer.y);
      if (moved > 10) return;

      this.purchasing = true;
      btnBg.disableInteractive();
      btnBg.setFillStyle(0x4a4a4a, 1);
      btnText.setText('...');

      const result = GameStateManager.getInstance().purchaseEquipment(item.id);
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        Math.max(90, this.cameras.main.height * 0.16),
        result.ok ? I18n.t(I18n.t('Покупка завершена')) : I18n.t(I18n.t('Покупка не удалась')),
        result.message,
        !result.ok,
      );

      if (result.ok) {
        this.time.delayedCall(350, () => this.scene.restart({ returnTo: this.returnTo }));
        return;
      }

      this.time.delayedCall(350, () => {
        if (!btnBg.scene) return;
        this.purchasing = false;
        btnBg.setFillStyle(color, 1);
        btnText.setText(label);
        btnBg.setInteractive({ useHandCursor: true });
      });
    });
  }

  private getBonusLine(item: EquipmentItem): string {
    const parts = Object.entries(item.bonuses)
      .filter(([, value]) => typeof value === 'number' && value > 0)
      .map(([key, value]) => `${SKILL_LABELS[key as SetupSkillKey] || key} +${value}`);

    return parts.length > 0 ? parts.join(' | ') : I18n.t(I18n.t('Бонусов нет'));
  }

  private formatSetupSummary(bonuses: Record<SetupSkillKey, number>): string {
    return Object.entries(bonuses)
      .filter(([, value]) => value > 0)
      .map(([key, value]) => `${SKILL_LABELS[key as SetupSkillKey]} +${value}`)
      .slice(0, 3)
      .join(' | ');
  }

  private closeBack() {
    this.scene.stop();
    if (this.scene.isPaused(this.returnTo)) {
      this.scene.resume(this.returnTo);
      return;
    }
    if (!this.scene.isActive(this.returnTo)) {
      this.scene.launch(this.returnTo);
    }
  }
}
