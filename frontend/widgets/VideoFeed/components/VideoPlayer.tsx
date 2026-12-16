import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
} from 'react';
import { useAppEventOnReturnFromBackground } from '@shopgate/engage/core/hooks';
import { makeStyles } from '@shopgate/engage/styles';

/** Missing in the types of TypeScript's DOM library and in iOS before 15.4. */
interface VideoWithFrames {
  requestVideoFrameCallback?: (callback: () => void) => number;
}

interface VideoPlayerProps {
  src: string;
  poster?: string;
  isActive: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  /** Whether the browser may load the video before it is on screen. */
  isPreloaded: boolean;
  onTimeUpdate: (time: number, duration: number) => void;
  /** Gets the played part of the video from 0 to 1, in every frame while it plays. */
  onProgress: (progress: number) => void;
  /** The device refuses to start the video without a tap. */
  onBlocked: () => void;
  /** The device refuses to play the video with sound without a tap. */
  onSoundBlocked: () => void;
  /** The video can't be loaded, for example without a connection. */
  onFailed: () => void;
  /** Reports whether the video has to load before it can go on. */
  onWaitingChange: (isWaiting: boolean) => void;
}

/** The next video always reaches a little into the screen, behind a fixed tab bar. */
const OFF_SCREEN_RATIO = 0.15;

const useStyles = makeStyles({ name: 'VideoFeedPlayer' })({
  root: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    opacity: 0,
    transition: 'opacity 120ms',
    '&[data-has-picture]': {
      opacity: 1,
    },
  },
});

/**
 * Plays a video in a loop while it is on screen. The video stays invisible until it has a picture,
 * since WebKit shows black between the poster and the first picture.
 * @returns The video.
 */
const VideoPlayer = ({
  src,
  poster,
  isActive,
  isPlaying,
  isMuted,
  isPreloaded,
  onTimeUpdate,
  onProgress,
  onBlocked,
  onSoundBlocked,
  onFailed,
  onWaitingChange,
}: VideoPlayerProps) => {
  const { classes, cx } = useStyles();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasPicture, setHasPicture] = useState(false);

  const play = () => {
    const video = videoRef.current;

    if (video?.error) video.load();

    video?.play()?.catch((error: Error) => {
      if (error.name !== 'NotAllowedError') return;

      if (video.muted) {
        onBlocked();
        return;
      }

      video.muted = true;
      onSoundBlocked();
      video.play()?.catch(onBlocked);
    });
  };

  useLayoutEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted;
  }, [isMuted]);

  useLayoutEffect(() => {
    if (isPlaying && src) {
      play();
    } else {
      videoRef.current?.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, src]);

  const reportProgress = useCallback(() => {
    const { currentTime, duration } = videoRef.current ?? {};

    if (duration) onProgress((currentTime ?? 0) / duration);
  }, [onProgress]);

  useEffect(() => {
    if (!isPlaying) return undefined;

    let frame = requestAnimationFrame(function step() {
      reportProgress();
      frame = requestAnimationFrame(step);
    });

    return () => cancelAnimationFrame(frame);
  }, [isPlaying, reportProgress]);

  useEffect(() => {
    const video = videoRef.current;

    if (isActive || !video?.currentTime) return undefined;

    const observer = new IntersectionObserver(([{ intersectionRatio }]) => {
      if (intersectionRatio >= OFF_SCREEN_RATIO) return;

      video.currentTime = 0;
      observer.disconnect();
    }, { threshold: OFF_SCREEN_RATIO });

    observer.observe(video);

    return () => observer.disconnect();
  }, [isActive]);

  useEffect(() => {
    const video = videoRef.current;

    return () => {
      video?.pause();
      video?.removeAttribute('src');
      video?.load();
    };
  }, []);

  useAppEventOnReturnFromBackground(() => {
    if (isPlaying) play();
  });

  const handlePlaying = useCallback(() => {
    onWaitingChange(false);
    (videoRef.current as VideoWithFrames | null)?.requestVideoFrameCallback?.(() => {
      setHasPicture(true);
    });
  }, [onWaitingChange]);

  return (
    <video
      ref={videoRef}
      className={cx(classes.root, 'video-feed__video')}
      src={src || undefined}
      poster={poster}
      muted={isMuted}
      loop
      playsInline
      preload={isPreloaded ? 'auto' : 'none'}
      data-has-picture={hasPicture || undefined}
      aria-hidden
      onError={onFailed}
      onWaiting={() => onWaitingChange(true)}
      onPlaying={handlePlaying}
      onTimeUpdate={({ currentTarget: { currentTime, duration } }) => {
        if (currentTime > 0) setHasPicture(true);
        onTimeUpdate(currentTime, duration);
        reportProgress();
      }}
    >
      <track kind="captions" />
    </video>
  );
};

export default VideoPlayer;
