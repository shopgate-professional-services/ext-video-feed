import { productsAdded$ } from '@shopgate/engage/cart';
import { appWillStart$ } from '@shopgate/engage/core/streams';
import {
  addProductToFavorites$,
  favoritesDidAddItem$,
  favoritesError$,
  favoritesWillRemoveItem$,
  removeFavorites,
} from '@shopgate/engage/favorites';
import { registerIcons } from '@shopgate/engage/icons';
import { registerNavigationAction } from '@shopgate/engage/navigation';
import { track } from '@shopgate/engage/tracking/helpers';
import { VIDEO_FEED_ACTION, VIDEO_FEED_ICON } from './constants';
import { clearMessages, showMessage } from './helpers/showMessage';
import subscriptions from './subscriptions';
import { session, type ActiveVideo } from './tracking/session';

jest.mock('@shopgate/engage/cart', () => ({ productsAdded$: 'productsAdded$' }));
jest.mock('@shopgate/engage/core/streams', () => ({ appWillStart$: 'appWillStart$' }));
jest.mock('@shopgate/engage/favorites', () => ({
  addProductToFavorites$: 'addProductToFavorites$',
  favoritesDidAddItem$: 'favoritesDidAddItem$',
  favoritesError$: 'favoritesError$',
  favoritesWillRemoveItem$: 'favoritesWillRemoveItem$',
  removeFavorites: jest.fn((...args) => ['remove', ...args]),
}));
jest.mock('@shopgate/engage/icons', () => ({ registerIcons: jest.fn() }));
jest.mock('@shopgate/engage/navigation', () => ({ registerNavigationAction: jest.fn() }));
jest.mock('@shopgate/engage/product', () => ({
  getBaseProductId: (_: unknown, { productId }: { productId: string }) => (
    productId.startsWith('shirt-') ? 'shirt' : productId
  ),
  getProduct: (_: unknown, { productId }: { productId: string }) => ({
    name: `Name of ${productId}`,
    price: {
      unitPrice: 20,
      currency: 'EUR',
    },
  }),
}));
jest.mock('@shopgate/engage/tracking/helpers', () => ({ track: jest.fn() }));
jest.mock('./helpers/showMessage', () => ({
  clearMessages: jest.fn(),
  showMessage: jest.fn(),
}));
jest.mock('./navigation/constants', () => ({
  VIDEO_FEED_ADMIN_LABEL: 'Reels',
  VIDEO_FEED_LABEL: 'Reels',
}));
jest.mock('./navigation/useVideoFeedAction', () => ({ useVideoFeedAction: jest.fn() }));

type Callback = (params: object) => void;

const dispatch = jest.fn();

/**
 * Runs the callback that is registered for a stream.
 * @param stream The stream.
 * @param action The action of the stream.
 */
const emit = (stream: unknown, action: object = {}) => {
  const subscribe = jest.fn();

  subscriptions(subscribe as unknown as Parameters<typeof subscriptions>[0]);

  const [, callback] = subscribe.mock.calls.find(([name]) => name === stream) as [
    unknown,
    Callback,
  ];

  callback({
    action,
    dispatch,
    getState: () => ({}),
  });
};

describe('subscriptions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    session.swiped = null;
    session.active = {
      position: 7,
      video: 'Summer',
      placement: 'page',
      productIds: ['shirt', 'hat'],
    };
  });

  it('registers the icon and the tab bar entry before the app starts', () => {
    emit(appWillStart$);

    expect(registerIcons).toHaveBeenCalledWith({ [VIDEO_FEED_ICON]: expect.stringContaining('<svg') });
    expect(registerNavigationAction).toHaveBeenCalledWith(
      VIDEO_FEED_ACTION,
      expect.any(Function),
      {
        tabBar: {
          label: 'Reels',
          icon: VIDEO_FEED_ICON,
          adminLabel: {
            'en-us': 'Reels',
            'de-de': 'Reels',
          },
        },
      }
    );
  });

  it('tracks a variant of a product of the video that is added to the cart', () => {
    emit(productsAdded$, {
      products: [
        {
          productId: 'shirt-m',
          quantity: 2,
        },
        { productId: 'sofa' },
      ],
    });

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('customEvent', {
      eventCategory: 'video_feed_add_to_cart',
      additionalEventParams: {
        position: '7',
        video: 'Summer',
        placement: 'page',
        product_id: 'shirt-m',
        product_name: 'Name of shirt-m',
        price: 20,
        currency: 'EUR',
        quantity: 2,
      },
    }, {});
  });

  it('tracks a saved product for the video it was saved on, with the way it was saved', () => {
    const video = session.active as ActiveVideo;

    emit(addProductToFavorites$, { productId: 'shirt' });
    session.swiped = {
      productId: 'hat',
      video,
    };
    session.active = {
      ...video,
      position: 8,
    };
    emit(addProductToFavorites$, { productId: 'hat' });
    session.active = null;
    emit(favoritesDidAddItem$, { productId: ['hat', 'shirt'] });
    emit(favoritesDidAddItem$, { productId: 'hat' });

    const calls = jest.mocked(track).mock.calls as unknown[][];

    expect(calls).toHaveLength(2);
    expect(calls.map(call => (
      call[1] as { additionalEventParams: { method: string; position: string } }
    ).additionalEventParams)).toEqual([
      expect.objectContaining({
        product_id: 'hat',
        method: 'swipe',
        position: '7',
      }),
      expect.objectContaining({
        product_id: 'shirt',
        method: 'button',
        position: '7',
      }),
    ]);
  });

  it('confirms a product that is saved on the video, with a way back', () => {
    emit(addProductToFavorites$, {
      productId: 'hat',
      listId: 'list',
    });

    expect(showMessage).toHaveBeenCalledTimes(1);
    expect(showMessage).toHaveBeenCalledWith('videoFeed.saved', expect.any(Function));

    jest.mocked(showMessage).mock.calls[0][1]?.();

    expect(removeFavorites).toHaveBeenCalledWith('hat', false, 'list');
    expect(dispatch).toHaveBeenCalledWith(['remove', 'hat', false, 'list']);
  });

  it('leaves the confirmation to the PWA where it shows one itself, and on other pages', () => {
    emit(addProductToFavorites$, {
      productId: 'hat',
      showToast: true,
    });
    session.active = null;
    emit(addProductToFavorites$, { productId: 'hat' });

    expect(showMessage).not.toHaveBeenCalled();
  });

  it('forgets a swipe without a chosen list once the customer has left the feed', () => {
    session.swiped = {
      productId: 'hat',
      video: session.active as ActiveVideo,
    };
    session.active = null;
    emit(addProductToFavorites$, { productId: 'hat' });
    emit(favoritesDidAddItem$, { productId: 'hat' });

    expect(showMessage).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it('makes room for the message about a removed product while a video is on screen', () => {
    emit(favoritesWillRemoveItem$);
    expect(clearMessages).toHaveBeenCalledTimes(1);

    session.active = null;
    emit(favoritesWillRemoveItem$);
    expect(clearMessages).toHaveBeenCalledTimes(1);
  });

  it('forgets a product that could not be saved', () => {
    emit(addProductToFavorites$, { productId: 'hat' });
    emit(favoritesError$);
    emit(favoritesDidAddItem$, { productId: 'hat' });

    expect(track).not.toHaveBeenCalled();
    expect(clearMessages).toHaveBeenCalledTimes(1);
  });

  it('tracks nothing while no video is on screen', () => {
    session.active = null;

    emit(productsAdded$, { products: [{ productId: 'hat' }] });
    emit(addProductToFavorites$, { productId: 'hat' });
    emit(favoritesDidAddItem$, { productId: 'hat' });

    expect(track).not.toHaveBeenCalled();
  });
});
