import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
} from 'react';
import { useSelector } from 'react-redux';
import { getModalCount } from '@shopgate/engage/a11y/selectors';
import { INDEX_PATH } from '@shopgate/engage/core/constants';
import { useRoute } from '@shopgate/engage/core/hooks';
import { makeStyles } from '@shopgate/engage/styles';
import { useFeedScroll } from '../hooks/useFeedScroll';
import { useHeader } from '../hooks/useHeader';
import Hint from './Hint';
import Slide from './Slide';
import type { FeedVideo } from '../types';

interface FeedProps {
  code: string;
  videos: FeedVideo[];
}

const PEEK_HEIGHT = 72;

/** The choices of the customer, kept while the app runs. */
const preferences = {
  isMuted: true,
  showCaptions: true,
};

const useStyles = makeStyles({ name: 'VideoFeed' })({
  root: {
    position: 'relative',
    background: '#111',
  },
  tabBarSpace: {
    position: 'absolute',
    height: 'var(--page-content-offset-bottom, 0px)',
    visibility: 'hidden',
  },
  above: {
    position: 'absolute',
    left: 0,
    width: 1,
    pointerEvents: 'none',
    visibility: 'hidden',
  },
  aboveStart: {
    scrollSnapAlign: 'start',
  },
  aboveEnd: {
    top: 0,
    height: `calc(${PEEK_HEIGHT}px + var(--page-content-offset-bottom, 0px))`,
    scrollSnapAlign: 'end',
  },
  slide: {
    position: 'relative',
    height: '100vh',
    overflow: 'hidden',
    scrollSnapAlign: 'start',
    scrollSnapStop: 'always',
  },
});

/**
 * The endless feed: the list of videos starts again after the last one. Only the video on screen
 * and its neighbours have content, so the feed stays light however far customers scroll.
 * @returns The feed.
 */
const Feed = ({ code, videos }: FeedProps) => {
  const { classes, cx } = useStyles();
  const rootRef = useRef<HTMLDivElement>(null);
  const tabBarSpaceRef = useRef<HTMLDivElement>(null);
  const { visible, pathname } = useRoute();
  const isCovered = useSelector(getModalCount) > 0;
  const hasFailedRef = useRef(false);
  const [connectionCount, setConnectionCount] = useState(0);
  const [isMuted, setIsMuted] = useState(preferences.isMuted);
  const [showCaptions, setShowCaptions] = useState(preferences.showCaptions);

  const {
    activeIndex, isNear, slideCount, slideHeight, feedTop, tabBarSpace, isBelowWidgets,
  } = useFeedScroll({
    code,
    videoCount: videos.length,
    enabled: !!visible,
    rootRef,
    tabBarSpaceRef,
  });

  useHeader({
    rootRef,
    enabled: !!visible,
    isVideoOnScreen: activeIndex >= 0,
    isBelowWidgets,
  });

  useLayoutEffect(() => {
    const widget = rootRef.current?.closest('section');

    if (widget) widget.style.transform = 'none';
  }, []);

  useEffect(() => {
    const reloadFailedVideos = () => {
      if (!hasFailedRef.current) return;

      hasFailedRef.current = false;
      setConnectionCount(count => count + 1);
    };

    window.addEventListener('online', reloadFailedVideos);

    return () => window.removeEventListener('online', reloadFailedVideos);
  }, []);

  const handleFailure = useCallback(() => {
    hasFailedRef.current = true;
  }, []);
  const toggleSound = useCallback(() => {
    preferences.isMuted = !preferences.isMuted;
    setIsMuted(preferences.isMuted);
  }, []);
  const turnSoundOff = useCallback(() => {
    preferences.isMuted = true;
    setIsMuted(true);
  }, []);
  const toggleCaptions = useCallback(() => {
    preferences.showCaptions = !preferences.showCaptions;
    setShowCaptions(preferences.showCaptions);
  }, []);
  const centerIndex = Math.max(activeIndex, 0);

  return (
    <div ref={rootRef} className={cx(classes.root, 'video-feed')}>
      <div ref={tabBarSpaceRef} className={classes.tabBarSpace} />
      {feedTop > 0 ? (
        <>
          <div
            className={cx(classes.above, classes.aboveStart)}
            style={{
              top: -feedTop,
              height: feedTop,
            }}
          />
          <div className={cx(classes.above, classes.aboveEnd)} />
        </>
      ) : null}
      {Array.from({ length: slideCount }, (_, index) => {
        const videoIndex = index % videos.length;

        return (
          <div
            key={index}
            className={cx(classes.slide, 'video-feed__slide')}
            style={slideHeight ? {
              height: slideHeight,
              '--video-feed-tab-bar-space': `${tabBarSpace}px`,
            } as object : undefined}
            data-active={index === activeIndex ? 'true' : undefined}
          >
            {isNear && Math.abs(index - centerIndex) <= 1 ? (
              <Slide
                key={connectionCount}
                video={videos[videoIndex]}
                index={index}
                videoIndex={videoIndex}
                placement={pathname === INDEX_PATH ? 'start_page' : 'page'}
                isActive={index === activeIndex}
                isNext={index === activeIndex + 1}
                isVisible={!!visible}
                isCovered={isCovered}
                isMuted={isMuted}
                showCaptions={showCaptions}
                onToggleSound={toggleSound}
                onSoundBlocked={turnSoundOff}
                onFailed={handleFailure}
                onToggleCaptions={toggleCaptions}
              />
            ) : null}
            {index === 0 ? <Hint isVisible={!!visible && activeIndex === 0} /> : null}
          </div>
        );
      })}
    </div>
  );
};

export default Feed;
