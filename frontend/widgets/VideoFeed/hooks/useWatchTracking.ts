import { useCallback, useEffect, useRef } from 'react';
import { useStore } from 'react-redux';
import { session, type ActiveVideo } from '../../../tracking/session';
import { trackVideoFeed } from '../../../tracking/trackVideoFeed';

const VIEW_SECONDS = 1;

interface WatchTrackingParams {
  activeVideo: ActiveVideo;
  isActive: boolean;
  /** Whether the page with the feed is on screen. */
  isVisible: boolean;
}

/**
 * Tracks that a video was seen and how long it was watched, and shares the video on screen with the
 * subscriptions.
 * @param params The video and whether it is on screen.
 * @returns A callback that takes the playback position of the video.
 */
export const useWatchTracking = (params: WatchTrackingParams) => {
  const { activeVideo, isActive, isVisible } = params;
  const store = useStore();
  const videoRef = useRef(activeVideo);
  const progress = useRef({
    last: 0,
    seconds: 0,
    duration: 0,
    isViewTracked: false,
  });

  videoRef.current = activeVideo;

  useEffect(() => {
    if (isActive && isVisible) {
      session.active = activeVideo;
    }
  }, [activeVideo, isActive, isVisible]);

  useEffect(() => {
    const { current } = progress;

    if (!isActive || !isVisible) return undefined;

    return () => {
      const { seconds, duration } = current;

      session.active = null;

      if (seconds >= VIEW_SECONDS) {
        trackVideoFeed('video_feed_watched', videoRef.current, {
          seconds: Math.round(seconds),
          percent: duration ? Math.min(100, Math.round((seconds / duration) * 100)) : undefined,
        }, store.getState());
      }

      current.seconds = 0;
    };
  }, [isActive, isVisible, store]);

  useEffect(() => {
    if (!isActive) {
      progress.current.isViewTracked = false;
    }
  }, [isActive]);

  return useCallback((time: number, duration: number) => {
    const { current } = progress;
    const step = time - current.last;

    current.last = time;
    current.duration = duration;

    if (step > 0 && step < 1) {
      current.seconds += step;
    }

    if (!current.isViewTracked && current.seconds >= VIEW_SECONDS) {
      current.isViewTracked = true;
      trackVideoFeed('video_feed_view', videoRef.current, {}, store.getState());
    }
  }, [store]);
};
