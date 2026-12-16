import {
  memo, useCallback, useMemo, useRef, useState,
} from 'react';
import { useDispatch, useStore } from 'react-redux';
import { HeartIcon, ChevronIcon } from '@shopgate/engage/components';
import { CircularProgress } from '@shopgate/engage/components/v2';
import { i18n } from '@shopgate/engage/core/helpers';
import { useNavigation } from '@shopgate/engage/core/hooks';
import {
  addFavorite,
  fetchFavoritesListsWithItems,
  getFavoritesLists,
  isRelativeProductOnList,
  toggleFavoriteWithListChooser,
} from '@shopgate/engage/favorites';
import { WidgetContext } from '@shopgate/engage/page/components/Widgets';
import { useWidget } from '@shopgate/engage/page/hooks';
import { getProductRoute } from '@shopgate/engage/product';
import { keyframes, makeStyles } from '@shopgate/engage/styles';
import { showMessage } from '../../../helpers/showMessage';
import CaptionsIcon from '../../../icons/CaptionsIcon';
import CloseIcon from '../../../icons/CloseIcon';
import PlayIcon from '../../../icons/PlayIcon';
import SoundIcon from '../../../icons/SoundIcon';
import { session, type ActiveVideo } from '../../../tracking/session';
import { trackVideoFeed } from '../../../tracking/trackVideoFeed';
import { useCaptions } from '../hooks/useCaptions';
import { useHorizontalSwipe } from '../hooks/useHorizontalSwipe';
import { useMessagePosition } from '../hooks/useMessagePosition';
import { useWatchTracking } from '../hooks/useWatchTracking';
import ProductCards from './ProductCards';
import VideoPlayer from './VideoPlayer';
import type { FeedProduct, FeedVideo, SwipeDirection } from '../types';

interface SlideProps {
  video: FeedVideo;
  /** Number of the slide in the feed, it goes on when the list starts again. */
  index: number;
  /** Number of the video in the configured list. */
  videoIndex: number;
  placement: ActiveVideo['placement'];
  isActive: boolean;
  isNext: boolean;
  /** Whether the page with the feed is on screen. */
  isVisible: boolean;
  /** Whether something lies over the feed, such as the sheet to pick a size. */
  isCovered: boolean;
  isMuted: boolean;
  showCaptions: boolean;
  onToggleSound: () => void;
  onSoundBlocked: () => void;
  onFailed: () => void;
  onToggleCaptions: () => void;
  /** Leaves the feed, missing when there is nowhere to go. */
  onClose?: () => void;
}

const SCRIM_HEIGHT = 64;

const fadeIn = keyframes({
  from: {
    opacity: 0,
  },
  to: {
    opacity: 1,
  },
});

/**
 * Cuts a text after a number of lines.
 * @param lines The number of lines.
 * @returns The styles.
 */
const clamp = (lines: number) => ({
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical' as const,
  WebkitLineClamp: lines,
  overflow: 'hidden',
  overflowWrap: 'anywhere' as const,
});

const useStyles = makeStyles({ name: 'VideoFeedSlide' })(theme => ({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    '--video-feed-swipe': 0,
  },
  media: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundPosition: 'center',
    backgroundSize: 'cover',
    transform: 'translateX(calc(var(--video-feed-swipe) * 0.4px))',
    transition: 'transform 200ms',
    '[data-swipe] > &': {
      transition: 'none',
    },
  },
  surface: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    color: '#fff',
    touchAction: 'pan-y',
    background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.6), transparent 130px)',
  },
  play: {
    position: 'absolute',
    top: '42%',
    left: '50%',
    display: 'grid',
    placeItems: 'center',
    width: 72,
    height: 72,
    margin: -36,
    borderRadius: '50%',
    background: 'rgba(0, 0, 0, 0.55)',
  },
  loading: {
    position: 'absolute',
    top: '42%',
    left: '50%',
    margin: -20,
    animation: `${fadeIn} 200ms 800ms both`,
  },
  controls: {
    position: 'absolute',
    top: `calc(${theme.layout.safeArea.top} + ${theme.spacing(1)}px)`,
    left: theme.spacing(0.75),
    display: 'flex',
  },
  close: {
    position: 'absolute',
    top: `calc(${theme.layout.safeArea.top} + ${theme.spacing(1)}px)`,
    right: theme.spacing(0.75),
    animation: `${fadeIn} 200ms`,
  },
  control: {
    display: 'grid',
    placeItems: 'center',
    width: 46,
    height: 46,
    color: '#fff',
    '&[aria-pressed="false"]': {
      opacity: 0.75,
    },
  },
  swipe: {
    position: 'absolute',
    top: '42%',
    width: 92,
    marginTop: -52,
    padding: theme.spacing(1.25, 0.5, 1),
    borderRadius: theme.shape.borderRadius,
    background: 'rgba(0, 0, 0, 0.62)',
    color: '#fff',
    fontSize: 14,
    fontWeight: theme.typography.fontWeightMedium,
    textAlign: 'center',
    opacity: 0,
    pointerEvents: 'none',
  },
  swipeRight: {
    left: theme.spacing(1.75),
    '[data-swipe="right"] > &': {
      opacity: 1,
    },
  },
  swipeLeft: {
    right: theme.spacing(1.75),
    '[data-swipe="left"] > &': {
      opacity: 1,
    },
  },
  swipeIcon: {
    display: 'grid',
    placeItems: 'center',
    width: 60,
    height: 60,
    margin: '0 auto 6px',
    border: '2px solid #fff',
    borderRadius: '50%',
    fontSize: 30,
    '[data-swipe-ready="true"] &': {
      background: '#fff',
      color: '#111',
    },
  },
  content: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: SCRIM_HEIGHT,
    paddingBottom: 'var(--video-feed-tab-bar-space, 0px)',
    background: `linear-gradient(to bottom, transparent, rgba(0, 0, 0, 0.6) ${SCRIM_HEIGHT}px, rgba(0, 0, 0, 0.8))`,
    color: '#fff',
    pointerEvents: 'none',
    transition: 'padding-bottom 200ms ease-in-out',
  },
  captions: {
    display: 'table',
    maxWidth: `calc(100% - ${theme.spacing(4)}px)`,
    margin: theme.spacing(0, 2, 1.5),
    padding: theme.spacing(0.5, 1.25),
    borderRadius: 4,
    background: 'rgba(0, 0, 0, 0.72)',
    fontSize: 16,
    lineHeight: 1.35,
    whiteSpace: 'pre-line',
  },
  title: {
    margin: theme.spacing(0, 2),
    fontSize: 18,
    lineHeight: 1.3,
    fontWeight: theme.typography.fontWeightMedium,
    ...clamp(2),
  },
  text: {
    margin: theme.spacing(0.5, 2, 0),
    fontSize: 14,
    lineHeight: 1.4,
    ...clamp(3),
  },
  footer: {
    padding: theme.spacing(1.5, 0),
  },
  progress: {
    height: 3,
    margin: theme.spacing(1.75, 2, 0),
    borderRadius: 2,
    background: 'rgba(255, 255, 255, 0.32)',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    background: '#fff',
    transform: 'scaleX(0)',
    transformOrigin: 'left',
  },
}));

/**
 * One video of the feed with its products and buttons.
 * @returns The slide.
 */
const Slide = ({
  video,
  index,
  videoIndex,
  placement,
  isActive,
  isNext,
  isVisible,
  isCovered,
  isMuted,
  showCaptions,
  onToggleSound,
  onSoundBlocked,
  onFailed,
  onToggleCaptions,
  onClose,
}: SlideProps) => {
  const { classes, cx } = useStyles();
  const dispatch = useDispatch() as unknown as (action: unknown) => unknown;
  const store = useStore();
  const { push } = useNavigation();
  const widget = useWidget();

  const rootRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [products, setProducts] = useState<FeedProduct[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [caption, setCaption] = useState('');
  const [isWaiting, setIsWaiting] = useState(true);

  const {
    image, title, text, captionsUrl,
  } = video;
  const cues = useCaptions(captionsUrl, isActive);

  const activeVideo = useMemo<ActiveVideo>(() => ({
    position: index + 1,
    video: title || String(videoIndex + 1),
    placement,
    productIds: products.map(({ id }) => id),
  }), [index, placement, products, title, videoIndex]);

  const trackProgress = useWatchTracking({
    activeVideo,
    isActive,
    isVisible,
  });

  const handleTimeUpdate = useCallback((time: number, duration: number) => {
    trackProgress(time, duration);
    setCaption(cues.find(({ start, end }) => time >= start && time < end)?.text ?? '');
  }, [cues, trackProgress]);

  const handleProgress = useCallback((progress: number) => {
    if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress})`;
  }, []);

  const openProduct = useCallback((product: FeedProduct, method: 'tap' | 'swipe' | 'cart') => {
    trackVideoFeed('video_feed_product_open', activeVideo, {
      product_id: product.id,
      product_name: product.name,
      method,
    }, store.getState());
    push({
      pathname: getProductRoute(product.id),
      state: { title: product.name },
    });
  }, [activeVideo, push, store]);

  const saveProduct = useCallback(async ({ id }: FeedProduct) => {
    await dispatch(fetchFavoritesListsWithItems());

    const state = store.getState() as object;
    const isSaved = !!isRelativeProductOnList(state, { productId: id });
    const [list, ...otherLists] = getFavoritesLists(state) as { id: string }[];

    if (isSaved) {
      showMessage('videoFeed.already_saved');
      return;
    }

    if (!list) {
      showMessage('videoFeed.not_saved');
      return;
    }

    session.swiped = {
      productId: id,
      video: activeVideo,
    };

    if (otherLists.length) {
      dispatch(toggleFavoriteWithListChooser(id));
      return;
    }

    dispatch(addFavorite(id, list.id, undefined, undefined, false));
  }, [activeVideo, dispatch, store]);

  const handleSwipe = useCallback((direction: SwipeDirection) => {
    const cards = cardsRef.current;
    const cardWidth = cards?.scrollWidth && products.length
      ? cards.scrollWidth / products.length
      : 1;
    const front = Math.min(
      Math.round((cards?.scrollLeft ?? 0) / cardWidth),
      products.length - 1
    );
    const product = products[front];

    if (!product) return;

    if (direction === 'right') {
      saveProduct(product);
    } else {
      openProduct(product, 'swipe');
    }
  }, [openProduct, products, saveProduct]);

  const swipeHandlers = useHorizontalSwipe({
    targetRef: rootRef,
    onSwipe: handleSwipe,
    onTap: useCallback(() => setIsPaused(paused => !paused), []),
  });

  useMessagePosition(infoRef, isActive && isVisible);

  const isPlaying = isActive && isVisible && !isCovered && !isPaused;
  const productContext = useMemo(() => ({
    ...widget,
    code: `${widget.code}-video-${videoIndex}`,
  }), [videoIndex, widget]);

  return (
    <div ref={rootRef} className={cx(classes.root, 'video-feed__slide-content')}>
      <div
        className={classes.media}
        style={image?.url ? { backgroundImage: `url("${image.url}")` } : undefined}
      >
        <VideoPlayer
          src={(video.videoUrl ?? '').trim()}
          poster={image?.url}
          isActive={isActive}
          isPlaying={isPlaying}
          isMuted={isMuted}
          isPreloaded={isActive || isNext}
          onTimeUpdate={handleTimeUpdate}
          onProgress={handleProgress}
          onBlocked={() => setIsPaused(true)}
          onSoundBlocked={onSoundBlocked}
          onFailed={() => {
            setIsPaused(true);
            onFailed();
          }}
          onWaitingChange={setIsWaiting}
        />
      </div>
      <button
        type="button"
        className={cx(classes.surface, 'video-feed__surface')}
        aria-label={i18n.text(isPaused ? 'videoFeed.play' : 'videoFeed.pause')}
        {...swipeHandlers}
      >
        {isPaused ? <span className={classes.play}><PlayIcon /></span> : null}
        {isPlaying && isWaiting ? (
          <span className={classes.loading}>
            <CircularProgress color="inherit" />
          </span>
        ) : null}
      </button>
      <div className={cx(classes.swipe, classes.swipeRight)} aria-hidden>
        <span className={classes.swipeIcon}><HeartIcon /></span>
        {i18n.text('videoFeed.save')}
      </div>
      <div className={cx(classes.swipe, classes.swipeLeft)} aria-hidden>
        <span className={classes.swipeIcon}><ChevronIcon /></span>
        {i18n.text('videoFeed.product')}
      </div>
      <div className={cx(classes.controls, 'video-feed__controls')}>
        <button
          type="button"
          className={classes.control}
          aria-label={i18n.text(isMuted ? 'videoFeed.sound_on' : 'videoFeed.sound_off')}
          onClick={onToggleSound}
        >
          <SoundIcon muted={isMuted} />
        </button>
        {cues.length || (widget.isPreview && captionsUrl) ? (
          <button
            type="button"
            className={classes.control}
            aria-pressed={showCaptions}
            aria-label={i18n.text(showCaptions ? 'videoFeed.captions_off' : 'videoFeed.captions_on')}
            onClick={onToggleCaptions}
          >
            <CaptionsIcon isOff={!showCaptions} />
          </button>
        ) : null}
      </div>
      {onClose ? (
        <button
          type="button"
          className={cx(classes.control, classes.close, 'video-feed__close')}
          aria-label={i18n.text('videoFeed.close')}
          onClick={() => onClose()}
        >
          <CloseIcon />
        </button>
      ) : null}
      <div className={cx(classes.content, 'video-feed__content')}>
        {showCaptions && caption ? (
          <p className={cx(classes.captions, 'video-feed__captions')}>{caption}</p>
        ) : null}
        <div ref={infoRef}>
          {title ? <h2 className={cx(classes.title, 'video-feed__title')}>{title}</h2> : null}
          {text ? <p className={cx(classes.text, 'video-feed__text')}>{text}</p> : null}
          <div className={classes.footer}>
            <WidgetContext.Provider value={productContext}>
              <ProductCards
                cardsRef={cardsRef}
                products={video.products}
                positionKey={`${widget.code}-${index}`}
                onChange={setProducts}
                onOpen={openProduct}
              />
            </WidgetContext.Provider>
            <div className={cx(classes.progress, 'video-feed__progress')} aria-hidden>
              <div ref={progressRef} className={classes.progressBar} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(Slide);
