import extensionConfig from './config.json';

const { endlessFeed } = extensionConfig as { endlessFeed?: boolean | null };

export const EXTENSION_ID = '@shopgate-project/video-feed';
export const VIDEO_FEED_ACTION = `${EXTENSION_ID}/videos`;
export const VIDEO_FEED_ICON = `${EXTENSION_ID}/videos`;
export const HINT_STORAGE_KEY = 'video_feed_hint_shown';
export const SCROLL_TO_FIRST_VIDEO = 'video_feed_scroll_to_first_video';
export const MAX_PRODUCTS = 5;

/** How far the first video reaches into the screen below other widgets. */
export const PEEK_HEIGHT = 72;

/** Only "false" turns it off: the setting is missing until a merchant has saved it. */
export const IS_ENDLESS = endlessFeed !== false;
