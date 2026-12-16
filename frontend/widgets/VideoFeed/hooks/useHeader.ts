import { useLayoutEffect, type RefObject } from 'react';
import { injectGlobal } from '@shopgate/engage/styles';

const TRANSITION_DURATION = 250;

injectGlobal({
  '#AppHeader[data-video-feed]': {
    position: 'absolute',
    left: 0,
    right: 0,
    transition: `transform ${TRANSITION_DURATION}ms, visibility 0s`,
  },
  '#AppHeader[data-video-feed="hidden"]': {
    transform: 'translateY(-100%)',
    visibility: 'hidden',
    transition: `transform ${TRANSITION_DURATION}ms, visibility 0s ${TRANSITION_DURATION}ms`,
  },
});

const HEADER_HEIGHT = 'calc(var(--app-bar-height, 0px) + var(--sg-search-bar-height, 0px))';

interface HeaderParams {
  rootRef: RefObject<HTMLDivElement>;
  enabled: boolean;
  isVideoOnScreen: boolean;
  /** Whether customers see other widgets before the feed. */
  isBelowWidgets: boolean;
  /** Whether customers have left the feed at its end. */
  isPastFeed: boolean;
}

/**
 * Lays the header over the page as long as the page shows the feed, so that the videos keep their
 * height, and moves the header away while a video is on screen. Widgets above the feed still start
 * below the header.
 * @param params The parameters of the header.
 */
export const useHeader = (params: HeaderParams) => {
  const {
    rootRef, enabled, isVideoOnScreen, isBelowWidgets, isPastFeed,
  } = params;

  useLayoutEffect(() => {
    const header = document.getElementById('AppHeader');
    const content = rootRef.current?.closest<HTMLElement>('.engage__view__content__scrollable-content');
    const hasOwnOverlay = !!header && 'overlay' in header.dataset;

    if (!enabled || !header || !content) return undefined;

    header.style.transition = 'none';
    header.dataset.videoFeed = isBelowWidgets ? 'visible' : 'hidden';

    const timer = setTimeout(() => {
      header.style.transition = '';
    }, TRANSITION_DURATION);

    if (!isBelowWidgets) {
      content.style.paddingTop = '0px';
    } else if (!hasOwnOverlay) {
      content.style.paddingTop = HEADER_HEIGHT;
    }

    return () => {
      clearTimeout(timer);
      header.style.transition = '';
      delete header.dataset.videoFeed;
      content.style.paddingTop = '';
    };
  }, [enabled, isBelowWidgets, rootRef]);

  useLayoutEffect(() => {
    if (!enabled || !isVideoOnScreen) return undefined;

    document.documentElement.dataset.videoFeed = 'true';

    return () => {
      delete document.documentElement.dataset.videoFeed;
    };
  }, [enabled, isVideoOnScreen]);

  useLayoutEffect(() => {
    const header = document.getElementById('AppHeader');

    if (!enabled || !header) return;

    const isVisible = isPastFeed || (isBelowWidgets && !isVideoOnScreen);

    header.dataset.videoFeed = isVisible ? 'visible' : 'hidden';
  }, [enabled, isBelowWidgets, isPastFeed, isVideoOnScreen]);
};
