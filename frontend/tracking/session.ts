export interface ActiveVideo {
  /** Running number of the video in this visit of the feed, starting at 1. */
  position: number;
  /** Title of the video, or its number in the list. */
  video: string;
  placement: 'page' | 'start_page';
  productIds: string[];
}

interface Session {
  /** The video on screen. */
  active: ActiveVideo | null;
  /** The product the customer saves with a swipe, until the PWA takes over. */
  swiped: {
    productId: string;
    video: ActiveVideo;
  } | null;
}

/** Shared between the widget and the subscriptions. */
export const session: Session = {
  active: null,
  swiped: null,
};
