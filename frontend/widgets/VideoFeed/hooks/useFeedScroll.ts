import {
  useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject,
} from 'react';
import { ViewContext } from '@shopgate/engage/components/View';
import { UIEvents } from '@shopgate/engage/core/events';
import { useRoute } from '@shopgate/engage/core/hooks';
import { SCROLL_TO_FIRST_VIDEO } from '../../../constants';
import { createFeedSnapping } from '../../../helpers/createFeedSnapping';
import { getActiveIndex, getSlideCount } from '../../../helpers/getPosition';
import { getHeightBelow } from '../../../helpers/getHeightBelow';
import { getOffsetTop } from '../../../helpers/getOffsetTop';
import { getPeekHeight } from '../../../helpers/getPeekHeight';
import { hasVisibleWidgetsAbove, hasWidgetsAbove } from '../../../helpers/widgetsAbove';
import { useTabBarSettings } from './useTabBarSettings';

interface ViewContextValue {
  contentRef?: RefObject<HTMLElement | Window | null>;
}

interface FeedScrollParams {
  /** Remembers the position of the feed while the app runs. */
  code: string;
  videoCount: number;
  /** Whether the list starts again after the last video. */
  isEndless: boolean;
  enabled: boolean;
  rootRef: RefObject<HTMLDivElement>;
  /** Element as high as the space that the tab bar covers. */
  tabBarSpaceRef: RefObject<HTMLDivElement>;
  /** Element at the place where the page rests when customers have left the feed at its end. */
  belowRef: RefObject<HTMLDivElement>;
}

/** The last video on screen by widget, -1 while other widgets were on screen. */
const positions = new Map<string, number>();

/**
 * Makes the page snap from video to video and reports the video on screen.
 * @param params The parameters of the feed.
 * @returns The video on screen, the measurements of the feed and the way back to the widgets above.
 */
export const useFeedScroll = (params: FeedScrollParams) => {
  const {
    code, videoCount, isEndless, enabled, rootRef, tabBarSpaceRef, belowRef,
  } = params;
  const { contentRef } = useContext(ViewContext) as unknown as ViewContextValue;
  const { state: routeState } = useRoute() as { state?: { scrollTop?: number } };
  const { variant, hideOnScroll } = useTabBarSettings();
  const isBehindTabBar = variant === 'floating' || !!hideOnScroll;

  const [size, setSize] = useState({
    slideHeight: 0,
    feedTop: 0,
    belowHeight: 0,
    peekHeight: 0,
    tabBarSpace: 0,
    isBelowWidgets: false,
  });
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isNear, setIsNear] = useState(false);
  const [alignmentCount, setAlignmentCount] = useState(0);
  const [slideCount, setSlideCount] = useState(() => (
    getSlideCount(positions.get(code) ?? 0, videoCount)
  ));

  const sizeRef = useRef(size);
  const activeIndexRef = useRef(activeIndex);
  const lastIndexRef = useRef(positions.get(code) ?? -1);
  const isRestoredRef = useRef(false);
  const shouldAlignRef = useRef(false);
  const snappingRef = useRef<ReturnType<typeof createFeedSnapping> | null>(null);

  const getScroller = useCallback(() => {
    const element = contentRef?.current;

    return element === window
      ? document.scrollingElement as HTMLElement
      : element as HTMLElement | null | undefined;
  }, [contentRef]);

  const scrollToVideo = useCallback((index: number) => {
    const scroller = getScroller();
    const { feedTop, slideHeight } = sizeRef.current;

    if (scroller) {
      snappingRef.current?.release();
      scroller.scrollTop = feedTop + index * slideHeight;
    }
  }, [getScroller]);

  const scrollToWidgetsAbove = useCallback(() => {
    const scroller = getScroller();
    const { feedTop, peekHeight } = sizeRef.current;

    if (!scroller) return;

    const top = Math.max(0, feedTop + peekHeight - scroller.clientHeight);

    // From later videos the way back would rush through all the others.
    if (activeIndexRef.current > 0) {
      snappingRef.current?.release();
      scroller.scrollTop = top;
    } else {
      snappingRef.current?.scrollTo(top);
    }
  }, [getScroller]);

  const measure = useCallback(() => {
    const scroller = getScroller();
    const root = rootRef.current;

    if (!scroller || !root) return;

    const isWindow = contentRef?.current === window;
    const tabBarSpace = tabBarSpaceRef.current?.offsetHeight ?? 0;
    const height = isWindow ? window.innerHeight : scroller.clientHeight;
    const last = sizeRef.current;
    const next = {
      slideHeight: height - (isBehindTabBar ? 0 : tabBarSpace),
      feedTop: getOffsetTop(root, scroller),
      belowHeight: isEndless ? 0 : getHeightBelow(root),
      peekHeight: getPeekHeight(tabBarSpace),
      tabBarSpace: isBehindTabBar ? tabBarSpace : 0,
      isBelowWidgets: hasVisibleWidgetsAbove(root),
    };
    const isMoved = next.slideHeight !== last.slideHeight || next.feedTop !== last.feedTop;

    if (
      isMoved
      || next.belowHeight !== last.belowHeight
      || next.peekHeight !== last.peekHeight
      || next.tabBarSpace !== last.tabBarSpace
      || next.isBelowWidgets !== last.isBelowWidgets
    ) {
      sizeRef.current = next;
      setSize(next);
    }

    const isVideoOnScreen = activeIndexRef.current >= 0
      && (isEndless || activeIndexRef.current < videoCount);

    if (isMoved && last.slideHeight && scroller.scrollTop > 0 && isVideoOnScreen) {
      shouldAlignRef.current = true;
      setAlignmentCount(count => count + 1);
    }
  }, [contentRef, getScroller, isBehindTabBar, isEndless, rootRef, tabBarSpaceRef, videoCount]);

  const getEdges = useCallback(() => {
    const scroller = getScroller();
    const {
      feedTop, slideHeight, belowHeight, peekHeight, tabBarSpace,
    } = sizeRef.current;

    // While the widgets above are still loading, the first video is at the top of the page.
    const isLoading = !scroller || !slideHeight
      || (scroller.scrollTop <= 0 && hasWidgetsAbove(rootRef.current));

    if (isLoading) return null;

    const belowTop = feedTop + (belowRef.current?.offsetTop ?? 0);
    // The end of the page moves with a tab bar that hides on scroll. That must not move the page.
    const pageEnd = scroller.scrollHeight - scroller.clientHeight
      - (hideOnScroll ? tabBarSpace : 0);

    return {
      firstVideo: feedTop,
      lastVideo: isEndless ? Infinity : feedTop + (videoCount - 1) * slideHeight,
      slideHeight,
      restAbove: Math.max(0, feedTop + peekHeight - scroller.clientHeight),
      restBelow: belowHeight > 0 ? Math.min(belowTop, pageEnd) : Infinity,
    };
  }, [belowRef, getScroller, hideOnScroll, isEndless, rootRef, videoCount]);

  const track = useCallback(() => {
    const scroller = getScroller();

    if (!scroller || shouldAlignRef.current) return;

    const {
      feedTop, slideHeight, belowHeight, isBelowWidgets,
    } = sizeRef.current;
    const isAtPageTop = scroller.scrollTop <= 0;
    // Low widgets below the feed can't push the last video out of the screen.
    const isAtPageEnd = belowHeight > 0
      && scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 1;
    const position = isAtPageTop && isBelowWidgets ? -1 : getActiveIndex({
      scrollTop: scroller.scrollTop,
      feedTop,
      slideHeight,
    });
    const index = isAtPageEnd ? Math.max(position, videoCount) : position;

    setIsNear(slideHeight > 0 && scroller.scrollTop > feedTop - slideHeight * 2);
    snappingRef.current?.update();

    if (index !== activeIndexRef.current) {
      activeIndexRef.current = index;
      positions.set(code, index);
      setActiveIndex(index);
      setSlideCount(count => Math.max(count, getSlideCount(index, videoCount)));
    }
  }, [code, getScroller, videoCount]);

  useLayoutEffect(() => {
    const target = contentRef?.current;
    const scroller = getScroller();
    const widgets = rootRef.current?.closest('.engage__widgets');

    if (!enabled || !target || !scroller) return undefined;

    const update = () => {
      measure();
      track();
    };
    const snapping = createFeedSnapping({
      scroller,
      getEdges,
    });
    const handleScroll = () => {
      update();
      snapping.handleScroll();
    };
    const observer = new ResizeObserver(update);
    const scrollToFirst = () => scrollToVideo(0);
    const listeners = {
      scroll: handleScroll,
      touchstart: snapping.handleTouchStart,
      touchend: snapping.handleTouchEnd,
      touchcancel: snapping.handleTouchEnd,
    } as unknown as Record<string, EventListener>;

    snappingRef.current = snapping;
    update();
    Object.entries(listeners).forEach(([name, listener]) => {
      target.addEventListener(name, listener, { passive: true });
    });
    observer.observe(scroller);
    if (widgets) observer.observe(widgets);
    if (tabBarSpaceRef.current) observer.observe(tabBarSpaceRef.current);
    UIEvents.addListener(SCROLL_TO_FIRST_VIDEO, scrollToFirst);

    return () => {
      snapping.stop();
      snappingRef.current = null;
      Object.entries(listeners).forEach(([name, listener]) => {
        target.removeEventListener(name, listener);
      });
      observer.disconnect();
      UIEvents.removeListener(SCROLL_TO_FIRST_VIDEO, scrollToFirst);
    };
  }, [
    contentRef, enabled, getEdges, getScroller, measure, rootRef, scrollToVideo, tabBarSpaceRef,
    track,
  ]);

  const { slideHeight } = size;

  useLayoutEffect(() => {
    if (!shouldAlignRef.current) return;

    shouldAlignRef.current = false;
    scrollToVideo(activeIndexRef.current);
  }, [alignmentCount, scrollToVideo]);

  useEffect(() => {
    if (!slideHeight || isRestoredRef.current) return undefined;

    const { current: lastIndex } = lastIndexRef;
    const isBack = !hasWidgetsAbove(rootRef.current) || !!routeState?.scrollTop;

    const wasVideoOnScreen = lastIndex >= 0 && (isEndless || lastIndex < videoCount);

    if (!isBack || !wasVideoOnScreen) {
      isRestoredRef.current = true;
      positions.set(code, activeIndexRef.current);
      return undefined;
    }

    const frame = requestAnimationFrame(() => {
      isRestoredRef.current = true;
      activeIndexRef.current = lastIndex;
      positions.set(code, lastIndex);
      setActiveIndex(lastIndex);
      setIsNear(true);
      scrollToVideo(lastIndex);
    });

    return () => cancelAnimationFrame(frame);
    // The last position is restored once, with the first measurement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideHeight]);

  return {
    activeIndex,
    isNear,
    slideCount: isEndless ? slideCount : videoCount,
    scrollToWidgetsAbove,
    ...size,
  };
};
