import { useLayoutEffect, type RefObject } from 'react';
import { injectGlobal } from '@shopgate/engage/styles';

const MESSAGE_SPACE = '--video-feed-message-space';

injectGlobal({
  'html[data-video-feed] .ui-material__snack-bar': {
    bottom: `calc(var(${MESSAGE_SPACE}, 0px) + max(var(--footer-height, 0px), var(--safe-area-inset-bottom, 0px)))`,
    pointerEvents: 'none',
    '& > * > *': {
      pointerEvents: 'auto',
    },
    '& button': {
      color: 'inherit',
    },
  },
});

/**
 * Shows the messages of the app right above the texts and products of the video instead of on top
 * of them.
 * @param elementRef The element that the messages must not cover.
 * @param enabled Whether the video is on screen.
 */
export const useMessagePosition = (elementRef: RefObject<HTMLElement>, enabled: boolean) => {
  useLayoutEffect(() => {
    const element = elementRef.current;

    if (!enabled || !element) return undefined;

    const { style } = document.documentElement;
    const observer = new ResizeObserver(() => {
      style.setProperty(MESSAGE_SPACE, `${element.offsetHeight}px`);
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
      style.removeProperty(MESSAGE_SPACE);
    };
  }, [enabled, elementRef]);
};
