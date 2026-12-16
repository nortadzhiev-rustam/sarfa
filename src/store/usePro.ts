import { requireOptionalNativeModule } from 'expo';
import * as IAP from 'expo-iap';
import { Alert, Platform } from 'react-native';
import { create } from 'zustand';
import { STRINGS } from '@/lib/strings';
import { useData } from './useData';

/**
 * The one-time Pro purchase. Create it with this id as a non-consumable in App Store Connect and
 * as a one-time product in Play Console.
 */
export const PRO_SKU = 'sarfa_pro';

/** Expo Go and web have no store module, so Pro can't be bought there. */
export const STORE_AVAILABLE = Platform.OS !== 'web' && requireOptionalNativeModule('ExpoIap') != null;

interface ProState {
  /** The store connection is open */
  connected: boolean;
  /** The store's price in the user's currency, e.g. "29,00 TJS"; null until the store answers */
  price: string | null;
  /** From the tap on Buy until the store has answered */
  buying: boolean;
  /** Paid with a method that confirms later (cash, Ask to Buy): Pro turns on when it does */
  pending: boolean;

  /** Opens the store connection, loads the price and picks up Pro bought before. Safe to call again. */
  connect(): Promise<void>;
  /** Works without a price: the store looks the product up again and reports why it can't sell it. */
  buy(): Promise<void>;
  /** Asks the store for an earlier Pro purchase on this account; `cancelled` when the person closed the sign-in. */
  restore(): Promise<'restored' | 'none' | 'cancelled' | 'failed'>;
}

const strings = () => STRINGS[useData.getState().lang].pro;

let connecting: Promise<void> | null = null;
let listening = false;
/**
 * A purchase sheet was requested and its outcome isn't handled yet. The store reports a failure
 * both to the error listener and by rejecting `requestPurchase`, and also sends failed price
 * lookups to that listener: only the first report of a purchase in flight is shown.
 */
let purchasing = false;

export const usePro = create<ProState>((set, get) => {
  /** Turns Pro on for a completed purchase and tells the store it was delivered. */
  async function deliver(purchase: IAP.Purchase) {
    if (purchase.productId !== PRO_SKU) return;
    if (purchase.purchaseState === 'pending') {
      purchasing = false;
      set({ pending: true, buying: false });
      return;
    }
    if (purchase.purchaseState !== 'purchased') return;
    await useData.getState().setPro(true);
    purchasing = false;
    set({ pending: false, buying: false });
    // Google refunds purchases that aren't acknowledged within three days; StoreKit replays
    // unfinished ones at every launch. A finished purchase needs nothing more.
    if ((purchase as IAP.PurchaseAndroid).isAcknowledgedAndroid) return;
    try {
      await IAP.finishTransaction({ purchase, isConsumable: false });
    } catch {
      // Retried at the next launch, when the store lists the purchase again.
    }
  }

  /** Ends the purchase in flight with the store's error. */
  function fail(error: unknown) {
    if (!purchasing) return;
    purchasing = false;
    const code = (error as { code?: string } | null)?.code;
    if (code === IAP.ErrorCode.DeferredPayment) {
      // Ask to Buy: the store answers later, through the purchase listener.
      set({ buying: false, pending: true });
      return;
    }
    set({ buying: false });
    if (IAP.isUserCancelledError(error)) return;
    if (code === IAP.ErrorCode.AlreadyOwned) {
      get().restore().catch(() => {});
      return;
    }
    Alert.alert(strings().error, strings().errorText);
  }

  function listen() {
    if (listening) return;
    listening = true;
    IAP.purchaseUpdatedListener((purchase) => {
      deliver(purchase).catch(() => {});
    });
    IAP.purchaseErrorListener(fail);
  }

  return {
    connected: false,
    price: null,
    buying: false,
    pending: false,

    async connect() {
      if (!STORE_AVAILABLE) return;
      if (connecting) return connecting;
      connecting = (async () => {
        try {
          listen();
          if (!get().connected) {
            await IAP.initConnection();
            set({ connected: true });
          }
        } catch {
          // Offline or the store is unavailable: the Pro screen and Buy try again.
          return;
        }
        if (!get().price) {
          try {
            const products = await IAP.fetchProducts({ skus: [PRO_SKU], type: 'in-app' });
            const product = (products ?? []).find((p) => p.id === PRO_SKU);
            if (product) set({ price: product.displayPrice });
          } catch {
            // Buy looks the product up again.
          }
        }
        try {
          // Pro bought on another phone or before a reinstall, and purchases left unfinished.
          for (const purchase of await IAP.getAvailablePurchases()) await deliver(purchase);
        } catch {
          // Picked up at the next launch or with "Restore purchase".
        }
      })().finally(() => {
        connecting = null;
      });
      return connecting;
    },

    async buy() {
      if (!STORE_AVAILABLE || get().buying) return;
      set({ buying: true });
      // Reconnects and reloads the price if the store didn't answer before.
      await get().connect();
      if (useData.getState().pro) {
        // The reconnect found an earlier purchase.
        set({ buying: false });
        return;
      }
      purchasing = true;
      try {
        const result = await IAP.requestPurchase({
          request: { apple: { sku: PRO_SKU }, google: { skus: [PRO_SKU] } },
          type: 'in-app',
        });
        // Google answers only through the listeners. StoreKit also returns the outcome once its
        // sheet closes, in case the listener hasn't delivered it.
        if (Platform.OS === 'ios' && purchasing) {
          for (const purchase of result == null ? [] : Array.isArray(result) ? result : [result]) {
            await deliver(purchase);
          }
          if (purchasing) {
            purchasing = false;
            set({ buying: false });
          }
        }
      } catch (error) {
        fail(error);
      }
    },

    async restore() {
      if (!STORE_AVAILABLE) return 'failed';
      try {
        await get().connect();
        await IAP.restorePurchases();
        const purchases = await IAP.getAvailablePurchases();
        const pro = purchases.find((p) => p.productId === PRO_SKU && p.purchaseState === 'purchased');
        if (!pro) return 'none';
        await deliver(pro);
        return 'restored';
      } catch (error) {
        return IAP.isUserCancelledError(error) ? 'cancelled' : 'failed';
      }
    },
  };
});
