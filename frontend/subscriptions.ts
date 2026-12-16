import { appWillStart$ } from '@shopgate/engage/core/streams';
import type { Subscriber } from '@shopgate/engage/core/types';
import { productsAdded$ } from '@shopgate/engage/cart';
import {
  addProductToFavorites$,
  favoritesDidAddItem$,
  favoritesError$,
  favoritesWillRemoveItem$,
  removeFavorites,
} from '@shopgate/engage/favorites';
import { registerIcons } from '@shopgate/engage/icons';
import { registerNavigationAction } from '@shopgate/engage/navigation';
import { getBaseProductId, getProduct } from '@shopgate/engage/product';
import { VIDEO_FEED_ACTION, VIDEO_FEED_ICON } from './constants';
import { clearMessages, showMessage } from './helpers/showMessage';
import { icons } from './icons/icons';
import { VIDEO_FEED_ADMIN_LABEL, VIDEO_FEED_LABEL } from './navigation/constants';
import { useVideoFeedAction } from './navigation/useVideoFeedAction';
import { session, type ActiveVideo } from './tracking/session';
import { trackVideoFeed } from './tracking/trackVideoFeed';

interface TrackedProduct {
  name?: string;
  price?: {
    unitPrice?: number;
    currency?: string;
  } | null;
}

interface PendingFavorite {
  video: ActiveVideo;
  method: 'button' | 'swipe';
}

/** Products on their way to the favorites, since customers move on before the request is done. */
const pendingFavorites = new Map<string, PendingFavorite>();

/**
 * Collects the product parameters of an event.
 * @param state The current state of the store.
 * @param productId The product.
 * @returns The parameters.
 */
const getProductParams = (state: object, productId: string) => {
  const product = getProduct(state, { productId }) as TrackedProduct | null;

  return {
    product_id: productId,
    product_name: product?.name,
    price: product?.price?.unitPrice,
    currency: product?.price?.currency,
  };
};

/**
 * Tells whether a product, or the product it is a variant of, belongs to the video on screen.
 * @param state The current state of the store.
 * @param productId The product.
 * @returns Whether the product belongs to the video.
 */
const isProductOfActiveVideo = (state: object, productId: string) => {
  const productIds = session.active?.productIds ?? [];

  return productIds.includes(productId)
    || productIds.includes(getBaseProductId(state, { productId }) as unknown as string);
};

/**
 * Registers the tab "Videos", tracks what customers add to the cart and to the favorites while a
 * video is on screen, and confirms the favorites with a message.
 * @param subscribe Registers a callback for a stream.
 */
const subscriptions: Subscriber = (subscribe) => {
  subscribe(appWillStart$, () => {
    registerIcons(icons);
    registerNavigationAction(VIDEO_FEED_ACTION, useVideoFeedAction, {
      tabBar: {
        label: VIDEO_FEED_LABEL,
        icon: VIDEO_FEED_ICON,
        adminLabel: {
          'en-us': VIDEO_FEED_ADMIN_LABEL,
          'de-de': VIDEO_FEED_ADMIN_LABEL,
        },
      },
    });
  });

  subscribe(productsAdded$, ({ action, getState }) => {
    const { active } = session;
    const state = getState() as object;
    const products = (action.products ?? []) as { productId: string; quantity?: number }[];

    if (!active) return;

    products
      .filter(({ productId }) => isProductOfActiveVideo(state, productId))
      .forEach(({ productId, quantity }) => {
        trackVideoFeed('video_feed_add_to_cart', active, {
          ...getProductParams(state, productId),
          quantity,
        }, state);
      });
  });

  subscribe(addProductToFavorites$, ({ action, dispatch, getState }) => {
    const { active, swiped } = session;
    const { listId, productId, showToast } = action;

    pendingFavorites.delete(productId);

    if (active && swiped && swiped.productId === productId) {
      pendingFavorites.set(productId, {
        video: swiped.video,
        method: 'swipe',
      });
    } else if (active && isProductOfActiveVideo(getState() as object, productId)) {
      pendingFavorites.set(productId, {
        video: active,
        method: 'button',
      });
    }

    session.swiped = null;

    if (pendingFavorites.has(productId) && !showToast) {
      showMessage('videoFeed.saved', () => dispatch(removeFavorites(productId, false, listId)));
    }
  });

  subscribe(favoritesWillRemoveItem$, () => {
    if (session.active) clearMessages();
  });

  subscribe(favoritesError$, () => {
    if (pendingFavorites.size) clearMessages();

    pendingFavorites.clear();
  });

  subscribe(favoritesDidAddItem$, ({ action, getState }) => {
    const state = getState() as object;

    ([] as string[]).concat(action.productId).forEach((productId) => {
      const pending = pendingFavorites.get(productId);

      if (!pending) return;

      pendingFavorites.delete(productId);
      trackVideoFeed('video_feed_add_to_wishlist', pending.video, {
        ...getProductParams(state, productId),
        method: pending.method,
      }, state);
    });
  });
};

export default subscriptions;
