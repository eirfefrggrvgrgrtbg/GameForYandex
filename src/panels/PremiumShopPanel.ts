import Phaser from 'phaser';
import { GameStateManager, type PremiumUpgradeKey } from '../core/GameStateManager';
import { YandexPayments } from '../core/YandexPayments';
import { UIFactory } from '../ui/UIFactory';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';

type ShopItem = {
  key: PremiumUpgradeKey;
  icon: string;
  title: string;
  effect: string;
};

const SHOP_ITEMS: ShopItem[] = [
  {
    key: 'royaltyManager',
    icon: 'RM',
    title: I18n.t(I18n.t('Менеджер роялти')),
    effect: I18n.t(I18n.t('Ежедневный пассивный доход: +20% от суммарного дохода твоего лучшего трека.')),
  },
  {
    key: 'autoHustle',
    icon: 'AT',
    title: I18n.t(I18n.t('Автотренинг')),
    effect: I18n.t(I18n.t('Каждое утро три случайных навыка автоматически получают дополнительный опыт.')),
  },
  {
    key: 'musicloudPro',
    icon: 'PRO',
    title: 'Musicloud Pro',
    effect: I18n.t(I18n.t('Постоянный глобальный бонус: +50% просмотров и +30% дохода за просмотр для всех треков.')),
  },
  {
    key: 'unlimitedCard',
    icon: 'MAX',
    title: I18n.t(I18n.t('Продюсерский пакет')),
    effect: I18n.t(I18n.t('Максимальный уровень всех навыков, высокий запас энергии и 5,000,000 игровых долларов.')),
  },
];

export default class PremiumShopPanel extends Phaser.Scene {
  private purchaseInProgress = false;

  constructor() {
    super('PremiumShopPanel');
  }

  create() {
    if (!this.scale.listeners('resize').some((fn: any) => fn.context === this)) {
      this.scale.on('resize', () => {
        if (this.scene.isActive()) this.scene.restart();
      }, this);
    }

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const paymentsReady = YandexPayments.isReady();

    UIFactory.createModalBackground(this, width, height);
    UIFactory.createHeader(this, I18n.t(I18n.t('Премиум')), width);

    const topFs = Phaser.Math.Clamp(Math.round(width * 0.03), 11, 15);
    this.add.text(
      width / 2,
      Math.round(height * 0.11),
      paymentsReady
        ? I18n.t(I18n.t('Реальные покупки Яндекс Игр. Игровые $ здесь не списываются.'))
        : I18n.t(I18n.t('Платежи доступны только через Яндекс Игры. Игровые $ здесь не списываются.')),
      {
        fontFamily: 'Arial',
        fontSize: `${topFs}px`,
        color: paymentsReady ? '#b8f2e6' : '#ffcf8a',
        align: 'center',
        wordWrap: { width: Math.min(width - 24, 700), useAdvancedWrap: true },
      },
    ).setOrigin(0.5);

    const restoreBtn = this.add.text(width / 2, Math.round(height * 0.15), I18n.t(I18n.t('ВОССТАНОВИТЬ ПОКУПКИ')), {
      fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.028), 10, 13)}px`,
      color: '#ffffff',
      backgroundColor: paymentsReady ? '#243b53' : '#555555',
      fontStyle: 'bold',
      padding: { x: 12, y: 8 },
    }).setOrigin(0.5);

    if (paymentsReady) {
      restoreBtn.setInteractive({ useHandCursor: true });
      restoreBtn.on('pointerdown', async () => {
        if (this.purchaseInProgress) return;
        this.purchaseInProgress = true;
        restoreBtn.setText(I18n.t(I18n.t('ПРОВЕРКА...')));
        const result = await YandexPayments.restorePurchases();
        UIFactory.createFeedbackToast(
          this,
          width / 2,
          Math.max(96, height * 0.18),
          I18n.t(I18n.t('ПРОВЕРКА ПОКУПОК')),
          result.message,
          false,
        );
        this.purchaseInProgress = false;
        this.time.delayedCall(650, () => this.scene.restart());
      });
    }

    const cardW = Math.min(width - 24, 720);
    const cardX = (width - cardW) / 2;
    const isMobile = RS.isMobile(width);
    const minCardH = isMobile
      ? Phaser.Math.Clamp(Math.round(height * 0.19), 146, 178)
      : Phaser.Math.Clamp(Math.round(height * 0.18), 136, 176);
    const btnW = isMobile ? 112 : 132;
    const iconAreaW = isMobile ? 78 : 88;
    const innerPad = isMobile ? 12 : 16;
    const textX = cardX + innerPad + iconAreaW;
    const textAreaW = Math.max(120, cardW - iconAreaW - btnW - innerPad * 3 - 18);
    const gap = 12;
    const listTop = Math.round(height * 0.19);
    const bottomInset = Math.max(112, Math.round(height * 0.16));
    const viewportHeight = Math.max(120, height - listTop - bottomInset);

    const list = this.add.container(0, listTop);
    let y = 0;

    SHOP_ITEMS.forEach((item) => {
      const owned = state.premiumUpgrades[item.key];
      const product = YandexPayments.getProductForUpgrade(item.key);
      const priceLabel = owned
        ? I18n.t(I18n.t('КУПЛЕНО НАВСЕГДА'))
        : product?.price ?? I18n.t(I18n.t('НЕДОСТУПНО'));
      const canBuy = paymentsReady && !owned && !!product && !this.purchaseInProgress;

      const title = this.add.text(textX, y + 16, item.title, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.14), 16, 24)}px`,
        color: '#ffffff',
        fontStyle: 'bold',
        wordWrap: { width: textAreaW, useAdvancedWrap: true },
        maxLines: 2,
      });
      list.add(title);

      const effect = this.add.text(textX, title.y + title.height + 6, item.effect, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * (isMobile ? 0.082 : 0.095)), 11, 15)}px`,
        color: '#b9b6cf',
        wordWrap: { width: textAreaW, useAdvancedWrap: true },
      });
      list.add(effect);

      const price = this.add.text(textX, effect.y + effect.height + 8, priceLabel, {
        fontFamily: 'monospace',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.09), 11, 14)}px`,
        color: owned ? '#66ffb0' : product ? '#ffde8a' : '#ff9f9f',
        wordWrap: { width: textAreaW, useAdvancedWrap: true },
      });
      list.add(price);

      const typeText = this.add.text(textX, price.y + price.height + 4, I18n.t(I18n.t('Постоянная покупка, без повторной оплаты')), {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.075), 10, 12)}px`,
        color: '#8fa6c8',
        wordWrap: { width: textAreaW, useAdvancedWrap: true },
      });
      list.add(typeText);

      const contentBottomY = typeText.y + typeText.height;
      const dynamicCardH = Math.max(minCardH, contentBottomY - y + 16);

      const bg = this.add.graphics();
      bg.fillStyle(0x1a1525, 0.92);
      bg.fillRoundedRect(cardX, y, cardW, dynamicCardH, 8);
      bg.lineStyle(2, owned ? 0x22aa66 : product ? 0x9d4edd : 0x555566, 0.78);
      bg.strokeRoundedRect(cardX, y, cardW, dynamicCardH, 8);
      list.add(bg);
      list.sendToBack(bg);

      const iconX = cardX + innerPad + iconAreaW / 2;
      const iconY = y + Math.min(44, dynamicCardH * 0.34);
      const iconBg = this.add.circle(iconX, iconY, isMobile ? 24 : 27, 0x0f172a, 0.92)
        .setStrokeStyle(1.5, 0x6d4ea1, 0.85);
      const icon = this.add.text(iconX, iconY, item.icon, {
        fontFamily: 'Arial',
        fontSize: `${Phaser.Math.Clamp(Math.round(minCardH * 0.13), 13, 18)}px`,
        color: '#d8c8ff',
        fontStyle: 'bold',
        align: 'center',
        fixedWidth: iconAreaW,
      }).setOrigin(0.5);
      list.add([iconBg, icon]);

      const btnLabel = owned ? I18n.t(I18n.t('КУПЛЕНО')) : canBuy ? I18n.t(I18n.t('ОПЛАТИТЬ')) : I18n.t(I18n.t('НЕТ ОПЛАТЫ'));
      const btnColor = owned ? '#2a7f4f' : canBuy ? '#3a0ca3' : '#4a4a4a';
      const btnFontSize = isMobile
        ? Phaser.Math.Clamp(Math.round(minCardH * 0.09), 11, 14)
        : Phaser.Math.Clamp(Math.round(minCardH * 0.11), 12, 17);

      const btn = this.add.text(cardX + cardW - 14, y + dynamicCardH / 2, btnLabel, {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
        fontSize: `${btnFontSize}px`,
        color: '#ffffff',
        backgroundColor: btnColor,
        fontStyle: 'bold',
        padding: { x: isMobile ? 10 : 14, y: 11 },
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

        btn.on('pointerup', async (p: Phaser.Input.Pointer) => {
          if (Math.abs(p.y - pointerDownY) > 8 || this.purchaseInProgress) return;

          this.purchaseInProgress = true;
          btn.disableInteractive();
          btn.setText(I18n.t(I18n.t('ОЖИДАНИЕ...')));
          btn.setBackgroundColor('#555555');

          const result = await YandexPayments.purchaseUpgrade(item.key);
          UIFactory.createFeedbackToast(
            this,
            width / 2,
            Math.max(96, height * 0.18),
            result.ok ? I18n.t(I18n.t('ПОКУПКА ЗАВЕРШЕНА')) : I18n.t(I18n.t('ПОКУПКА НЕ ЗАВЕРШЕНА')),
            result.message,
            !result.ok,
          );

          this.purchaseInProgress = false;
          this.time.delayedCall(result.ok ? 550 : 900, () => this.scene.restart());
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

    UIFactory.createCloseButton(this, width, height, I18n.t(I18n.t('ЗАКРЫТЬ МАГАЗИН')), () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}
