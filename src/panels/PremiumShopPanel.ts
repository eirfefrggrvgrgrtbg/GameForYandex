import Phaser from 'phaser';
import { GameStateManager, type PremiumUpgradeKey } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import { RS } from '../ui/ResponsiveScale';

type ShopItem = {
  key: PremiumUpgradeKey;
  icon: string;
  title: string;
  price: number;
  effect: string;
};

const SHOP_ITEMS: ShopItem[] = [
  {
    key: 'royaltyManager',
    icon: '👑',
    title: 'Менеджер Роялти',
    price: 49,
    effect: 'Ежедневный пассивный доход: +20% от суммарного дохода твоего лучшего трека.',
  },
  {
    key: 'autoHustle',
    icon: '⚙️',
    title: 'Автокач',
    price: 99,
    effect: 'Каждое утро: 3 случайных навыка автоматически получают +1 уровень.',
  },
  {
    key: 'musicloudPro',
    icon: '💎',
    title: 'Подписка Musicloud Pro',
    price: 199,
    effect: 'Постоянный глобальный буст: +50% просмотров и +30% дохода за просмотр для всех треков.',
  },
  {
    key: 'unlimitedCard',
    icon: '🌌',
    title: 'Безлимитная карта',
    price: 499,
    effect: 'Условные читы: макс. уровень всех навыков, бесконечная энергия и 5,000,000 денег. Оставляет в игре только творчество!',
  },
];

export default class PremiumShopPanel extends Phaser.Scene {
  constructor() {
    super('PremiumShopPanel');
  }

  create() {      if (!this.scale.listeners('resize').some((fn: any) => fn.context === this)) {
        this.scale.on('resize', () => {
          if (this.scene.isActive()) this.scene.restart();
        }, this);
      }
          const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();

    UIFactory.createModalBackground(this, width, height);
    UIFactory.createHeader(this, 'Премиум-магазин', width);

    const moneyText = this.add.text(width / 2, Math.round(height * 0.12), `Баланс: $${state.money.toLocaleString()}`, {
      fontFamily: 'monospace',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.038), 14, 20)}px`,
      color: '#b8f2e6',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const cardW = Math.min(width - 24, 700);
    const cardX = (width - cardW) / 2;
    const isMobile = RS.isMobile(width);
    
    // Calculate base height but allow dynamic scaling
    const minCardH = isMobile
      ? Phaser.Math.Clamp(Math.round(height * 0.185), 136, 164)
      : Phaser.Math.Clamp(Math.round(height * 0.18), 126, 164);
      
    // text area for effect/price is the space to the left of the button        
    const btnW = isMobile ? 100 : 120;
      const textAreaW = cardW - 74 - btnW - 14;       
    const gap = 12;
    const listTop = Math.round(height * 0.17);
    // Bottom inset must clear the close button (safe zone ~max(56,h*0.075) + button height)
    const bottomInset = Math.max(110, Math.round(height * 0.16));
    const viewportHeight = height - listTop - bottomInset;

    const list = this.add.container(0, listTop);
    let y = 0;

    SHOP_ITEMS.forEach((item) => {
      const owned = state.premiumUpgrades[item.key];
      const canBuy = !owned;

      const title = this.add.text(cardX + 74, y + 16, item.title, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.14), 16, 24)}px`,
        color: '#ffffff',
        fontStyle: 'bold',
        wordWrap: { width: Math.max(120, textAreaW) }
      });
      list.add(title);

      const effectFontSize = isMobile
        ? Phaser.Math.Clamp(Math.round(minCardH * 0.082), 10, 12)
        : Phaser.Math.Clamp(Math.round(minCardH * 0.1), 11, 16);
      
      const effectY = title.y + title.height + 6;
      const effect = this.add.text(cardX + 74, effectY, item.effect, {
        fontFamily: 'Arial',
        fontSize: `${effectFontSize}px`,
        color: '#b9b6cf',
        wordWrap: { width: Math.max(120, textAreaW) },
      });
      list.add(effect);

      const priceLabel = owned ? 'АКТИВНО (НАВСЕГДА)' : `${item.price.toLocaleString()} руб.`;
      const price = this.add.text(cardX + 74, effect.y + effect.height + 6, priceLabel, {
        fontFamily: 'monospace',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.09), 10, 14)}px`,
        color: owned ? '#66ffb0' : '#ffde8a',
      });
      list.add(price);

      const contentBottomY = price.y + price.height;
      const dynamicCardH = Math.max(minCardH, contentBottomY - y + 16);

      const bg = this.add.graphics();
      bg.fillStyle(0x1a1525, 0.92);
      bg.fillRoundedRect(cardX, y, cardW, dynamicCardH, 14);
      bg.lineStyle(2, owned ? 0x22aa66 : 0x9d4edd, 0.7);
      bg.strokeRoundedRect(cardX, y, cardW, dynamicCardH, 14);
      list.add(bg);
      list.sendToBack(bg);

      const icon = this.add.text(cardX + 20, y + 18, item.icon, {
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.28), 28, 44)}px`,
      }).setOrigin(0, 0);
      list.add(icon);

      const btnLabel = owned ? 'КУПЛЕНО' : 'КУПИТЬ';
      const btnColor = owned ? '#2a7f4f' : '#3a0ca3';
      const btnFontSize = isMobile
        ? Phaser.Math.Clamp(Math.round(minCardH * 0.1), 11, 15)
        : Phaser.Math.Clamp(Math.round(minCardH * 0.12), 12, 18);
      const btnPad = isMobile ? { x: 10, y: 8 } : { x: 16, y: 10 };

      const btn = this.add.text(cardX + cardW - 14, y + dynamicCardH / 2, btnLabel, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${btnFontSize}px`,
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

          const result = gsm.purchasePremiumUpgrade(item.key, item.price);
          UIFactory.createFeedbackToast(
            this,
            width / 2,
            Math.max(90, height * 0.16),
            result.ok ? 'Покупка завершена' : 'Покупка не удалась',
            result.message,
            !result.ok,
          );

          if (result.ok) {
            this.time.delayedCall(500, () => this.scene.restart());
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
      .setInteractive({ useHandCursor: true, draggable: true })
      .setDepth(10);
      
    list.setDepth(20);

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

    UIFactory.createCloseButton(this, width, height, 'ЗАКРЫТЬ МАГАЗИН', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });

    moneyText.setDepth(3);
  }
}

