import Phaser from 'phaser';
import { GameStateManager, type PremiumUpgradeKey } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';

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
    price: 199,
    effect: 'Ежедневный пассивный доход: +10% от суммарного дохода твоего лучшего трека.',
  },
  {
    key: 'autoHustle',
    icon: '⚙️',
    title: 'Автокач',
    price: 199,
    effect: 'Каждое утро: 3 случайных навыка автоматически получают +1 уровень.',
  },
  {
    key: 'musicloudPro',
    icon: '💎',
    title: 'Подписка Musicloud Pro',
    price: 399,
    effect: 'Постоянный глобальный буст: +50% просмотров и +30% дохода за просмотр для всех треков.',
  },
  {
    key: 'unlimitedCard',
    icon: '🌌',
    title: 'Безлимитная карта',
    price: 2999,
    effect: 'Условные читы: макс. уровень всех навыков, бесконечная энергия и 5,000,000 денег. Оставляет в игре только творчество!',
  },
];

export default class PremiumShopPanel extends Phaser.Scene {
  constructor() {
    super('PremiumShopPanel');
  }

  create() {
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
    const cardH = Phaser.Math.Clamp(Math.round(height * 0.18), 126, 164);
    const gap = 12;
    const listTop = Math.round(height * 0.17);
    const viewportHeight = height - listTop - 92;

    const list = this.add.container(0, listTop);
    let y = 0;

    SHOP_ITEMS.forEach((item) => {
      const owned = state.premiumUpgrades[item.key];
      const canBuy = !owned;

      const bg = this.add.graphics();
      bg.fillStyle(0x1a1525, 0.92);
      bg.fillRoundedRect(cardX, y, cardW, cardH, 14);
      bg.lineStyle(2, owned ? 0x22aa66 : 0x9d4edd, 0.7);
      bg.strokeRoundedRect(cardX, y, cardW, cardH, 14);
      list.add(bg);

      const icon = this.add.text(cardX + 20, y + 18, item.icon, {
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.28), 28, 44)}px`,
      }).setOrigin(0, 0);
      list.add(icon);

      const title = this.add.text(cardX + 74, y + 16, item.title, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.14), 16, 24)}px`,
        color: '#ffffff',
        fontStyle: 'bold',
      });
      list.add(title);

      const effect = this.add.text(cardX + 74, y + 46, item.effect, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.1), 12, 16)}px`,
        color: '#b9b6cf',
        wordWrap: { width: Math.max(160, cardW - 230) },
      });
      list.add(effect);

      const priceLabel = owned ? 'АКТИВНО (НАВСЕГДА)' : `${item.price.toLocaleString()} рублей`;
      const price = this.add.text(cardX + 74, y + cardH - 24, priceLabel, {
        fontFamily: 'monospace',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.09), 11, 14)}px`,
        color: owned ? '#66ffb0' : '#ffde8a',
      });
      list.add(price);

      const btnLabel = owned ? 'КУПЛЕНО' : 'КУПИТЬ';
      const btnColor = owned ? '#2a7f4f' : '#3a0ca3';

      const btn = this.add.text(cardX + cardW - 18, y + cardH / 2, btnLabel, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${Phaser.Math.Clamp(Math.round(cardH * 0.12), 12, 18)}px`,
        color: '#ffffff',
        backgroundColor: btnColor,
        fontStyle: 'bold',
        padding: { x: 16, y: 10 },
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

          const result = gsm.purchasePremiumUpgrade(item.key);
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

      y += cardH + gap;
    });

    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, listTop, width, viewportHeight);
    list.setMask(maskRect.createGeometryMask());

    let dragStartY = 0;
    let listStartY = listTop;
    let dragActive = false;

    const inViewport = (py: number) => py >= listTop && py <= listTop + viewportHeight;

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (inViewport(pointer.y)) {
        dragActive = true;
        dragStartY = pointer.y;
        listStartY = list.y;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || !dragActive) {
        return;
      }
      const dy = pointer.y - dragStartY;
      const minY = listTop - Math.max(0, y - viewportHeight);
      list.y = Phaser.Math.Clamp(listStartY + dy, minY, listTop);
    });

    this.input.on('pointerup', () => {
      dragActive = false;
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
