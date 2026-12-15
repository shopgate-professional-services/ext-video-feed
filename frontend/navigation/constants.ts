import { PAGE_PATH } from '@shopgate/engage/page/constants';
import extensionConfig from '../config.json';

const DEFAULT_PAGE = 'videos';
const DEFAULT_ADMIN_LABEL = 'Videos';

/** The settings only arrive here once a merchant has saved them. */
const { tabBarPage, tabBarLabel } = extensionConfig as {
  tabBarPage?: string | null;
  tabBarLabel?: string | null;
};
const customLabel = tabBarLabel?.trim();

/** The page with the feed. */
export const VIDEO_FEED_PATH = `${PAGE_PATH}/${tabBarPage || DEFAULT_PAGE}`;

/** The name of the tab, the text of the merchant or an i18n key. */
export const VIDEO_FEED_LABEL = customLabel || 'videoFeed.tab';

/** The name of the tab in the theme settings of the admin, which does not translate it. */
export const VIDEO_FEED_ADMIN_LABEL = customLabel || DEFAULT_ADMIN_LABEL;
