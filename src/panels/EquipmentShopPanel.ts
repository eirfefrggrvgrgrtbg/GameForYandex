import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { EQUIPMENT_ITEMS, formatEquipmentBonuses, type EquipmentItem, type SetupSkillKey } from '../data/EquipmentConfig';

const SKILL_LABELS: Record<SetupSkillKey, string> = {
  text: 'Текст',
  beatmaking: 'Биты',
  flow: 'Флоу',
  mixing: 'Сведение',
  promotion: 'Промо',
  visual: 'Визуал',
  performance: 'Харизма',
};

export default class EquipmentShopPanel extends Phaser.Scene {
  private returnTo = 'HubScene';

  constructor() {
    super('EquipmentShopPanel');
  }

  init(data: { returnTo?: string }) {
    this.returnTo = data?.returnTo || 'HubScene';
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const ownedIds = new Set(gsm.getOwnedEquipmentIds());
    const stageForShop = Phaser.Math.Clamp(state.stage, 1, 3);
    const stageItems = EQUIPMENT_ITEMS.filter((item) => item.minStage === stageForShop).slice(0, 6);

    UIFactory.createModalBackground(this, width, height);
    UIFactory.createHeader(this, 'Магазин оборудования', width);

    const balanceText = this.add.text(width / 2, Math.round(height * 0.11), `Баланс: $${state.money.toLocaleString()}`, {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.038), 14, 20)}px`,
      color: '#b8f2e6',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const setupBonuses = gsm.getSetupBonuses();
    const summary = this.formatSetupSummary(setupBonuses);
    this.add.text(width / 2, Math.round(height * 0.145), `Мой Сетап: ${ownedIds.size} предметов${summary ? ` | ${summary}` : ''}`, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.027), 11, 14)}px`,
      color: '#c9c6df',
      align: 'center',
      wordWrap: { width: Math.min(width - 24, 700) },
    }).setOrigin(0.5);

    this.add.text(width / 2, Math.round(height * 0.165), `Этап ${stageForShop}: показано ${stageItems.length} предметов`, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.023), 10, 13)}px`,
      color: '#9ad1ff',
      align: 'center',
    }).setOrigin(0.5);

    const cardW = Math.min(width - 24, 700);
    const cardX = (width - cardW) / 2;
    const cardH = Phaser.Math.Clamp(Math.round(height * 0.165), 120, 150);
    const gap = 10;
    const listTop = Math.round(height * 0.2);
    const viewportHeight = height - listTop - 92;

    const list = this.add.container(0, listTop);
    let y = 0;

    stageItems.forEach((item) => {
      const owned = ownedIds.has(item.id);
      const canBuy = !owned && state.money >= item.price;

      const bg = this.add.graphics();
      bg.fillStyle(0x1a1525, 0.92);
      bg.fillRoundedRect(cardX, y, cardW, cardH, 14);
      bg.lineStyle(2, owned ? 0x22aa66 : 0x9d4edd, 0.7);
      bg.strokeRoundedRect(cardX, y, cardW, cardH, 14);
      list.add(bg);

      const icon = this.add.text(cardX + 18, y + 14, item.icon, {
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.26), 26, 40)}px`,
      }).setOrigin(0, 0);
      list.add(icon);

      const title = this.add.text(cardX + 70, y + 14, item.title, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.13), 15, 22)}px`,
        color: '#ffffff',
        fontStyle: 'bold',
      });
      list.add(title);

      const effect = this.add.text(cardX + 70, y + 42, this.getBonusLine(item), {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.1), 11, 15)}px`,
        color: '#9fffc0',
      });
      list.add(effect);

      const description = this.add.text(cardX + 70, y + 62, item.description, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.095), 11, 14)}px`,
        color: '#b9b6cf',
        wordWrap: { width: Math.max(160, cardW - 230) },
      });
      list.add(description);

      const priceLabel = owned
        ? 'Уже в сетапе'
        : `Цена: $${item.price.toLocaleString()}`;
      const price = this.add.text(cardX + 70, y + cardH - 22, priceLabel, {
        fontFamily: 'monospace',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.09), 11, 14)}px`,
        color: owned ? '#66ffb0' : '#ffde8a',
      });
      list.add(price);

      const btnLabel = owned ? 'КУПЛЕНО' : canBuy ? 'КУПИТЬ' : 'НЕДОСТУПНО';
      const btnColor = owned ? '#2a7f4f' : canBuy ? '#3a0ca3' : '#4a4a4a';
      const btn = this.add.text(cardX + cardW - 18, y + cardH / 2, btnLabel, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.12), 12, 18)}px`,
        color: '#ffffff',
        backgroundColor: btnColor,
        fontStyle: 'bold',
        padding: { x: 15, y: 9 },
      }).setOrigin(1, 0.5);
      list.add(btn);

      if (canBuy) {
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => btn.setBackgroundColor('#5a189a'));
        btn.on('pointerout', () => btn.setBackgroundColor('#3a0ca3'));
        btn.on('pointerdown', () => {
          const result = gsm.purchaseEquipment(item.id);
          UIFactory.createFeedbackToast(
            this,
            width / 2,
            Math.max(90, height * 0.16),
            result.ok ? 'Покупка завершена' : 'Покупка не удалась',
            result.message,
            !result.ok,
          );

          if (result.ok) {
            this.time.delayedCall(450, () => this.scene.restart({ returnTo: this.returnTo }));
          }
        });
      }

      y += cardH + gap;
    });

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, listTop, width, viewportHeight);
    list.setMask(maskRect.createGeometryMask());

    const dragZone = this.add.zone(width / 2, listTop + viewportHeight / 2, width, viewportHeight).setInteractive();
    let dragStartY = 0;
    let listStartY = listTop;

    dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      listStartY = list.y;
    });

    dragZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) {
        return;
      }
      const dy = pointer.y - dragStartY;
      const minY = listTop - Math.max(0, y - viewportHeight);
      list.y = Phaser.Math.Clamp(listStartY + dy, minY, listTop);
    });

    this.input.on('wheel', (_pointer: unknown, _go: unknown, _dx: number, dy: number) => {
      const minY = listTop - Math.max(0, y - viewportHeight);
      list.y = Phaser.Math.Clamp(list.y - dy * 0.36, minY, listTop);
    });

    UIFactory.createCloseButton(this, width, height, 'ЗАКРЫТЬ МАГАЗИН', () => this.closeBack());

    balanceText.setDepth(3);
  }

  private getBonusLine(item: EquipmentItem): string {
    const raw = formatEquipmentBonuses(item);
    if (!raw) {
      return 'Бонусов нет';
    }

    return raw
      .split(' • ')
      .map((part) => {
        const [key, value] = part.split(' ');
        const skillKey = key as SetupSkillKey;
        const label = SKILL_LABELS[skillKey] || key;
        return `${label} ${value}`;
      })
      .join(' • ');
  }

  private formatSetupSummary(bonuses: Record<SetupSkillKey, number>): string {
    const parts = Object.entries(bonuses)
      .filter(([, value]) => value > 0)
      .map(([key, value]) => `${SKILL_LABELS[key as SetupSkillKey]} +${value}`);

    return parts.slice(0, 3).join(' • ');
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
