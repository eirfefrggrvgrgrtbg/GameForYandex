import { I18n } from '../i18n/I18n';
import { GameStateManager, type PremiumUpgradeKey } from './GameStateManager';
import { YandexAds } from './YandexAds';

export type PremiumProductConfig = {
  key: PremiumUpgradeKey;
  productId: string;
  consumable: boolean;
};

export type YandexCatalogProduct = {
  id: string;
  title: string;
  description: string;
  imageURI: string;
  price: string;
  priceValue: string;
  priceCurrencyCode: string;
  getPriceCurrencyImage?: (size: 'small' | 'medium' | 'svg') => string;
};

type YandexPurchase = {
  productID: string;
  purchaseToken?: string;
  developerPayload?: string;
};

export type PremiumPurchaseResult = {
  ok: boolean;
  status: 'success' | 'already-owned' | 'unavailable' | 'cancelled' | 'error';
  message: string;
};

export const PREMIUM_PRODUCTS: PremiumProductConfig[] = [
  { key: 'royaltyManager', productId: 'royaltyManager', consumable: false },
  { key: 'autoHustle', productId: 'autoHustle', consumable: false },
  { key: 'musicloudPro', productId: 'musicloudPro', consumable: false },
  { key: 'unlimitedCard', productId: 'unlimitedCard', consumable: false },
];

export class YandexPayments {
  private static payments: any = null;
  private static catalog = new Map<string, YandexCatalogProduct>();
  private static initStarted = false;
  private static initDone = false;
  private static lastError: string | null = null;

  static async init(): Promise<void> {
    if (this.initStarted) {
      return;
    }
    this.initStarted = true;

    const ysdk = YandexAds.ysdkInstance;
    if (!ysdk) {
      this.lastError = 'Yandex Games SDK is unavailable.';
      this.initDone = true;
      return;
    }

    try {
      this.payments = await ysdk.getPayments();
      await this.refreshCatalog();
      this.lastError = null;
    } catch (err) {
      this.payments = null;
      this.lastError = this.errorToText(err);
      console.warn('[YandexPayments] Payments unavailable:', err);
    } finally {
      this.initDone = true;
    }
  }

  static isReady(): boolean {
    return !!this.payments;
  }

  static isInitialized(): boolean {
    return this.initDone;
  }

  static getLastError(): string | null {
    return this.lastError;
  }

  static getProduct(productId: string): YandexCatalogProduct | undefined {
    return this.catalog.get(productId);
  }

  static getProductForUpgrade(key: PremiumUpgradeKey): YandexCatalogProduct | undefined {
    const config = this.getConfigByKey(key);
    return config ? this.getProduct(config.productId) : undefined;
  }

  static async refreshCatalog(): Promise<void> {
    if (!this.payments?.getCatalog) {
      return;
    }

    const products = await this.payments.getCatalog() as YandexCatalogProduct[];
    this.catalog.clear();
    products.forEach((product) => {
      if (product?.id) {
        this.catalog.set(product.id, product);
      }
    });
  }

  static async restorePurchases(): Promise<{ restored: PremiumUpgradeKey[]; message: string }> {
    if (!this.payments) {
      return { restored: [], message: I18n.t('Платежи Яндекс Игр сейчас недоступны.') };
    }

    try {
      const purchases = await this.payments.getPurchases() as YandexPurchase[];
      const restored: PremiumUpgradeKey[] = [];

      for (const purchase of purchases) {
        const config = this.getConfigByProductId(purchase.productID);
        if (!config) {
          // Если неизвестный или удаленный тестовый товар случайно завис, очищаем его, чтобы пройти модерацию (п. 1.13.1)
          if (purchase.purchaseToken) {
            try {
              await this.payments.consumePurchase(purchase.purchaseToken);
            } catch (ignore) {}
          }
          continue;
        }

        const grant = GameStateManager.getInstance().grantPremiumUpgradeFromPayment(config.key);
        if (grant.ok && !grant.alreadyOwned) {
          restored.push(config.key);
        }

        if (config.consumable && purchase.purchaseToken) {
          await this.payments.consumePurchase(purchase.purchaseToken);
        }
      }

      return {
        restored,
        message: restored.length > 0
          ? I18n.t('Покупки восстановлены и применены.')
          : I18n.t('Новых покупок для восстановления нет.'),
      };
    } catch (err) {
      console.warn('[YandexPayments] Failed to restore purchases:', err);
      return { restored: [], message: I18n.t('Не удалось получить список покупок.') };
    }
  }

  static async purchaseUpgrade(key: PremiumUpgradeKey): Promise<PremiumPurchaseResult> {
    const state = GameStateManager.getInstance().getState();
    if (state.premiumUpgrades[key]) {
      return {
        ok: true,
        status: 'already-owned',
        message: I18n.t('Улучшение уже куплено и активно.'),
      };
    }

    const config = this.getConfigByKey(key);
    if (!config) {
      return {
        ok: false,
        status: 'error',
        message: I18n.t('Товар не найден в конфигурации игры.'),
      };
    }

    if (!this.payments) {
      return {
        ok: false,
        status: 'unavailable',
        message: I18n.t('Платежи Яндекс Игр сейчас недоступны. Попробуйте открыть игру на платформе Яндекс Игр.'),
      };
    }

    try {
      const purchase = await this.payments.purchase({
        id: config.productId,
        developerPayload: JSON.stringify({ key, source: 'premium_shop' }),
      }) as YandexPurchase;

      const grant = GameStateManager.getInstance().grantPremiumUpgradeFromPayment(key);
      if (!grant.ok) {
        return {
          ok: false,
          status: 'error',
          message: grant.message,
        };
      }

      if (config.consumable && purchase.purchaseToken) {
        await this.payments.consumePurchase(purchase.purchaseToken);
      }

      return {
        ok: true,
        status: 'success',
        message: grant.message,
      };
    } catch (err) {
      const text = this.errorToText(err);
      const cancelled = /cancel|close|abort|user|отмен/i.test(text);
      console.warn('[YandexPayments] Purchase failed:', err);
      return {
        ok: false,
        status: cancelled ? 'cancelled' : 'error',
        message: cancelled
          ? I18n.t('Оплата не завершена. Деньги не списаны, товар не выдан.')
          : I18n.t('Покупка не прошла. Проверьте товар в консоли Яндекс Игр и повторите попытку.'),
      };
    }
  }

  private static getConfigByKey(key: PremiumUpgradeKey): PremiumProductConfig | undefined {
    return PREMIUM_PRODUCTS.find((product) => product.key === key);
  }

  private static getConfigByProductId(productId: string): PremiumProductConfig | undefined {
    return PREMIUM_PRODUCTS.find((product) => product.productId === productId);
  }

  private static errorToText(err: unknown): string {
    if (err instanceof Error) {
      return err.message;
    }
    if (typeof err === 'string') {
      return err;
    }
    try {
      return JSON.stringify(err);
    } catch {
      return 'Unknown payment error';
    }
  }
}
