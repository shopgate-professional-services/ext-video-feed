import {
  useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject,
} from 'react';
import { ViewContext } from '@shopgate/engage/components/View';
import { UIEvents } from '@shopgate/engage/core/events';
import { useRoute } from '@shopgate/engage/core/hooks';
import { SCROLL_TO_FIRST_VIDEO } from '../../../constants';
import { getActiveIndex, getSlideCount } from '../../../helpers/getPosition';
import { getOffsetTop } from '../../../helpers/getOffsetTop';
import { hasVisibleWidgetsAbove, hasWidgetsAbove } from '../../../helpers/widgetsAbove';
import { useTabBarSettings } from './useTabBarSettings';

interface ViewContextValue {
  contentRef?: RefObject<HTMLElement | Window | null>;
}

interface FeedScrollParams {
  /** Remembers the position of the feed while the app runs. */
  code: string;
  videoCount: number;
  enabled: boolean;
  rootRef: RefObject<HTMLDivElement>;
  /** Element as high as the space that the tab bar covers. */
  tabBarSpaceRef: RefObject<HTMLDivElement>;
}

/** The last video on screen by widget, -1 while other widgets were on screen. */
const positions = new Map<string, number>();

/**
 * Makes the page snap from video to video and reports the video on screen.
 * @param params The parameters of the feed.
 * @returns The video on screen and the measurements of the feed.
 */
export const useFeedScroll = (params: FeedScrollParams) => {
  const {
    code, videoCount, enabled, rootRef, tabBarSpaceRef,
  } = params;
  const { contentRef } = useContext(ViewContext) as unknown as ViewContextValue;
  const { state: routeState } = useRoute() as { state?: { scrollTop?: number } };
  const { variant, hideOnScroll } = useTabBarSettings();
  const isBehindTabBar = variant === 'floating' || !!hideOnScroll;

  const [size, setSize] = useState({
    slideHeight: 0,
    feedTop: 0,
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
      scroller.scrollTop = feedTop + index * slideHeight;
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
      tabBarSpace: isBehindTabBar ? tabBarSpace : 0,
      isBelowWidgets: hasVisibleWidgetsAbove(root),
    };
    const isMoved = next.slideHeight !== last.slideHeight || next.feedTop !== last.feedTop;

    if (
      isMoved
      || next.tabBarSpace !== last.tabBarSpace
      || next.isBelowWidgets !== last.isBelowWidgets
    ) {
      sizeRef.current = next;
      setSize(next);
    }

    if (isMoved && last.slideHeight && scroller.scrollTop > 0 && activeIndexRef.current >= 0) {
      shouldAlignRef.current = true;
      setAlignmentCount(count => count + 1);
    }
  }, [contentRef, getScroller, isBehindTabBar, rootRef, tabBarSpaceRef]);

  const track = useCallback(() => {
    const scroller = getScroller();

    if (!scroller || shouldAlignRef.current) return;

    const { feedTop, slideHeight, isBelowWidgets } = sizeRef.current;
    const isAtPageTop = scroller.scrollTop <= 0;
    const canSnap = !isAtPageTop || !hasWidgetsAbove(rootRef.current);
    const index = isAtPageTop && isBelowWidgets ? -1 : getActiveIndex({
      scrollTop: scroller.scrollTop,
      feedTop,
      slideHeight,
    });

    const isFeedNear = slideHeight > 0 && scroller.scrollTop > feedTop - slideHeight * 2;

    setIsNear(isFeedNear);
    scroller.style.scrollSnapType = isFeedNear && canSnap ? 'y mandatory' : '';

    if (index !== activeIndexRef.current) {
      activeIndexRef.current = index;
      positions.set(code, index);
      setActiveIndex(index);
      setSlideCount(count => Math.max(count, getSlideCount(index, videoCount)));
    }
  }, [code, getScroller, rootRef, videoCount]);

  useLayoutEffect(() => {
    const target = contentRef?.current;
    const scroller = getScroller();
    const widgets = rootRef.current?.closest('.engage__widgets');

    if (!enabled || !target || !scroller) return undefined;

    const update = () => {
      measure();
      track();
    };
    const observer = new ResizeObserver(update);
    const scrollToFirst = () => scrollToVideo(0);

    update();
    target.addEventListener('scroll', update, { passive: true });
    observer.observe(scroller);
    if (widgets) observer.observe(widgets);
    if (tabBarSpaceRef.current) observer.observe(tabBarSpaceRef.current);
    UIEvents.addListener(SCROLL_TO_FIRST_VIDEO, scrollToFirst);

    return () => {
      scroller.style.scrollSnapType = '';
      target.removeEventListener('scroll', update);
      observer.disconnect();
      UIEvents.removeListener(SCROLL_TO_FIRST_VIDEO, scrollToFirst);
    };
  }, [contentRef, enabled, getScroller, measure, rootRef, scrollToVideo, tabBarSpaceRef, track]);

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

    if (!isBack || lastIndex < 0) {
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
    slideCount,
    ...size,
  };
};
