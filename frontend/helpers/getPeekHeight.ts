import { PEEK_HEIGHT } from '../constants';

/**
 * Measures the tab bar at the bottom of the screen, also while it is hidden on scroll.
 * @returns The height in pixels, 0 without a tab bar or when it stands at the side of the screen.
 */
const getTabBarHeight = () => {
  const tabBar = document.querySelector<HTMLElement>('.theme__tab-bar__container');

  return tabBar && tabBar.offsetWidth > tabBar.offsetHeight ? tabBar.offsetHeight : 0;
};

/**
 * Calculates how far the first video reaches into the screen below other widgets. The tab bar
 * always counts with its full height: if the result changed while it hides on scroll, the page
 * would move to a new position, which shows or hides the tab bar again, without an end.
 * @param tabBarSpace The space that the tab bar covers at the moment.
 * @returns The height in pixels.
 */
export const getPeekHeight = (tabBarSpace: number) => (
  PEEK_HEIGHT + Math.max(tabBarSpace, getTabBarHeight())
);
