import type { ProductsWidgetInputConfig } from '@shopgate/engage/page/helpers';

/** A video as configured in the page editor. */
export interface FeedVideo {
  videoUrl?: string | null;
  image?: {
    url?: string;
    altText?: string;
  } | null;
  products?: Partial<ProductsWidgetInputConfig> | null;
  title?: string | null;
  text?: string | null;
  captionsUrl?: string | null;
}

export interface VideoFeedConfig {
  videos?: FeedVideo[];
  /** Whether the list starts again after the last video. Missing in widgets saved without it. */
  isEndless?: boolean | null;
}

/** The product data the feed reads itself. The components of the PWA get the whole product. */
export interface FeedProduct {
  id: string;
  name: string;
  featuredImageBaseUrl?: string | null;
  featuredImageUrl?: string | null;
  price?: object | null;
  stock?: {
    orderable?: boolean;
  } | null;
  flags?: {
    hasVariants?: boolean;
    hasOptions?: boolean;
  } | null;
}

export type SwipeDirection = 'left' | 'right';
