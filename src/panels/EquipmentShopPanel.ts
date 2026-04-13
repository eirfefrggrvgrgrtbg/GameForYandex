import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { EQUIPMENT_ITEMS, formatEquipmentBonuses, type EquipmentItem, type SetupSkillKey } from '../data/EquipmentConfig';
import { RS } from '../ui/ResponsiveScale';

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
  private viewStage = 1;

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
    if (!this.scale.listeners('resize').some(fn => (fn as any).context === this)) this.scale.on('resize', () => this.scene.restart(), this);
    if (!this.registry.get('viewStageInitialized')) {
      this.viewStage = Phaser.Math.Clamp(state.stage, 1, 5);
      this.registry.set('viewStageInitialized', true);
    }
    const stageForShop = this.viewStage;
    const stageItems = EQUIPMENT_ITEMS.filter((item) => item.minStage === stageForShop);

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

const stageTextStr = `Этап ${this.viewStage}${state.stage < this.viewStage ? ' (ЗАБЛОКИРОВАНО)' : ''}`;

    const centerStageText = this.add.text(width / 2, Math.round(height * 0.165), stageTextStr, {
      fontFamily: 'Arial',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.026), 12, 16)}px`,
      color: state.stage < this.viewStage ? '#ff5555' : '#9ad1ff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    const arrowOffset = Math.max(90, centerStageText.width / 2 + 30);

    // Draw arrows
    const arrowFs = RS.captionFs(width);
    if (this.viewStage > 1) {
      this.add.text(width / 2 - arrowOffset, Math.round(height * 0.165), '◄ Пред', { fontSize: `${arrowFs}px`, color: '#ffb26b', fontStyle: 'bold' })
        .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.viewStage--; this.scene.restart(); });
    }
    if (this.viewStage < 5) {
      this.add.text(width / 2 + arrowOffset, Math.round(height * 0.165), 'След ►', { fontSize: `${arrowFs}px`, color: '#ffb26b', fontStyle: 'bold' })
        .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.viewStage++; this.scene.restart(); });
    }

    const cardW = RS.contentW(width);
    const cardX = (width - cardW) / 2;
    const minCardH = Phaser.Math.Clamp(Math.round(height * 0.165), 120, 150);
    const gap = 10;
    const listTop = Math.round(height * 0.2);
    const viewportHeight = height - listTop - 92;

    const list = this.add.container(0, listTop);
    let y = 0;

    stageItems.forEach((item) => {
      const owned = ownedIds.has(item.id);
      const isLocked = state.stage < item.minStage;
      const canBuy = !owned && !isLocked && state.money >= item.price;
      const isMobile = width < 600;

      const btnReservedW = isMobile ? 120 : 155; 
      const textAreaWidth = cardW - 70 - btnReservedW - 10;

      const title = this.add.text(cardX + 70, y + 14, item.title, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.13), 13, 20)}px`,
        color: '#ffffff',
        fontStyle: 'bold',
        wordWrap: { width: Math.max(90, textAreaWidth) },
      });
      list.add(title);

      const effectY = title.y + title.height + 4;
      const effect = this.add.text(cardX + 70, effectY, this.getBonusLine(item), {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.1), 11, 14)}px`, 
        color: '#9fffc0',
        wordWrap: { width: Math.max(90, textAreaWidth) },
      });
      list.add(effect);

      const descY = effect.y + effect.height + 4;
      const description = this.add.text(cardX + 70, descY, item.description, {  
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.095), 10, 13)}px`,
        color: '#b9b6cf',
        wordWrap: { width: Math.max(90, textAreaWidth) },
      });
      list.add(description);

      const descBottomY = description.y + description.height;

      // Динамический расчет высоты карточки: отступ сверху + текст + отступ до цены + цена + отступ снизу
      // И гарантируем, что она не меньше базовой (minCardH)
      let dynamicCardH = Math.max(minCardH, descBottomY - y + 36);

      const bg = this.add.graphics();
      bg.fillStyle(isLocked ? 0x0f0b12 : 0x1a1525, 0.92);
      bg.fillRoundedRect(cardX, y, cardW, dynamicCardH, 14);
      bg.lineStyle(2, owned ? 0x22aa66 : 0x9d4edd, 0.7);
      bg.strokeRoundedRect(cardX, y, cardW, dynamicCardH, 14);
      // Смещаем бэкстейдж в самый низ стека элементов контейнера для этой карточки, чтобы он был позади текста
      list.addAt(bg, list.length - 3);

      const icon = this.add.text(cardX + 18, y + 14, item.icon, {
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.26), 26, 40)}px`,
      }).setOrigin(0, 0);
      list.add(icon);

      const priceLabel = owned
        ? 'Уже в сетапе'
        : `Цена: $${item.price.toLocaleString()}`;
      const price = this.add.text(cardX + 70, y + dynamicCardH - 22, priceLabel, {
        fontFamily: 'monospace',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.09), 11, 14)}px`,
        color: owned ? '#66ffb0' : '#ffde8a',
      });
      list.add(price);

      const btnLabel = owned ? 'КУПЛЕНО' : canBuy ? 'КУПИТЬ' : isLocked ? 'БЛОК' : 'ДОРОГО';    
      const btnColor = owned ? '#2a7f4f' : canBuy ? '#3a0ca3' : '#4a4a4a';      
      const btnPad = isMobile ? { x: 10, y: 8 } : { x: 15, y: 9 };
      const btn = this.add.text(cardX + cardW - 14, y + dynamicCardH / 2, btnLabel, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.12), 11, 16)}px`,
        color: '#ffffff',
        backgroundColor: btnColor,
        fontStyle: 'bold',
        padding: btnPad,
      }).setOrigin(1, 0.5);
      list.add(btn);

      if (canBuy) {
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => btn.setBackgroundColor('#5a189a'));
        btn.on('pointerout', () => btn.setBackgroundColor('#3a0ca3'));

        let pointerDownY = 0;
        btn.on('pointerdown', (p: Phaser.Input.Pointer) => {
          pointerDownY = p.y;
        });

        btn.on('pointerup', (p: Phaser.Input.Pointer) => {
          if (Math.abs(p.y - pointerDownY) > 8) return; // it was a drag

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

      y += dynamicCardH + gap;
    });

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, listTop, width, viewportHeight);
    list.setMask(maskRect.createGeometryMask());

    let dragStartY = 0;
    let listStartY = listTop;

    const listZone = this.add.zone(width / 2, listTop + viewportHeight / 2, width, viewportHeight)
      .setRectangleDropZone(width, viewportHeight)
      .setInteractive({ useHandCursor: true, draggable: true });

    listZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      listStartY = list.y;
    });

    listZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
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



