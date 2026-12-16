import { useCallback } from 'react';
import { UIEvents } from '@shopgate/engage/core/events';
import { useAppSelector, useNavigation } from '@shopgate/engage/core/hooks';
import { getHistoryPathname } from '@shopgate/engage/core/selectors';
import type { NavigationActionHook } from '@shopgate/engage/navigation';
import { SCROLL_TO_FIRST_VIDEO, VIDEO_FEED_ICON } from '../constants';
import { VIDEO_FEED_LABEL, VIDEO_FEED_PATH } from './constants';

/**
 * Resolves the tab "Videos": it opens the configured page, or goes back to the first video when
 * that page is open already.
 * @returns The resolved action.
 */
export const useVideoFeedAction: NavigationActionHook = () => {
  const { push } = useNavigation();
  const isActive = useAppSelector(state => getHistoryPathname(state) === VIDEO_FEED_PATH);

  const onClick = useCallback(() => {
    if (isActive) {
      UIEvents.emit(SCROLL_TO_FIRST_VIDEO);
      return;
    }

    push({
      pathname: VIDEO_FEED_PATH,
      state: { isFromTabBar: true },
    });
  }, [isActive, push]);

  return {
    available: true,
    icon: VIDEO_FEED_ICON,
    label: VIDEO_FEED_LABEL,
    onClick,
    isActive,
  };
};
