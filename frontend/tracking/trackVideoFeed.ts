import { track } from '@shopgate/engage/tracking/helpers';
import type { ActiveVideo } from './session';

type EventName =
  | 'video_feed_view'
  | 'video_feed_watched'
  | 'video_feed_product_open'
  | 'video_feed_add_to_cart'
  | 'video_feed_add_to_wishlist';

/**
 * Sends a custom event with the video on screen. Google Analytics receives the category as the
 * name of the event and the additional parameters as its parameters.
 * @param name The name of the event.
 * @param activeVideo The video the event belongs to.
 * @param params More parameters.
 * @param state The current state of the store.
 */
export const trackVideoFeed = (
  name: EventName,
  activeVideo: ActiveVideo,
  params: Record<string, string | number | undefined>,
  state: unknown
) => {
  const { position, video, placement } = activeVideo;

  track('customEvent', {
    eventCategory: name,
    additionalEventParams: {
      // Google Analytics reads no numbers from apps for dimensions.
      position: String(position),
      video,
      placement,
      ...params,
    },
  }, state);
};
