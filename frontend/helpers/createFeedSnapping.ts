interface FeedEdges {
  /** Scroll position of the first video. */
  firstVideo: number;
  /** Scroll position of the last video, infinite when the list starts again. */
  lastVideo: number;
  slideHeight: number;
  /** Where the page rests above the feed, while the first video only reaches into the screen. */
  restAbove: number;
  /** Where the page rests below the feed. */
  restBelow: number;
}

interface FeedSnappingParams {
  /** The scroll container of the page. */
  scroller: HTMLElement;
  /** Returns the current measurements, or null while snapping is off. */
  getEdges: () => FeedEdges | null;
}

/** Distance in pixels that counts as "on the video", scroll positions can be fractions. */
const TOLERANCE = 1;
/** How far a page glides after the finger has left, in milliseconds of its speed. */
const GLIDE_TIME = 500;
/** The feed catches a gliding page when it needs less than this time to the video. */
const CATCH_TIME = 200;
/** Duration of a movement from a standstill. */
const DURATION = 500;
const MIN_DURATION = 200;
const MAX_DURATION = 800;
/** The speed is measured over this time. */
const SPEED_TIME = 100;
/** Without a scroll event for this long the page stands still. */
const IDLE_TIME = 80;
/** The part of the way to the other side that is enough to go there. */
const SWITCH_RATIO = 0.35;
/** Frames until WebKit and Chrome have dropped the momentum of a page that can't scroll. */
const LOCKED_FRAMES = 3;

/**
 * Makes the page snap to the videos. Between the videos that is up to CSS. Outside of them CSS
 * snapping has to be off, since iOS cuts every swipe to about a third of its way as long as a page
 * has snap points. The page scrolls as usual there, and the feed catches it at its first or last
 * video at the speed it has at that moment.
 * @param params The parameters of the feed.
 * @returns Handlers for the events of the scroll container.
 */
export const createFeedSnapping = (params: FeedSnappingParams) => {
  const { scroller, getEdges } = params;
  let isTouching = false;
  /** Whether the finger has left and the page may still move. */
  let isGliding = false;
  let isSnapping = false;
  let isStopped = false;
  let speed = 0;
  let positions: { top: number; time: number }[] = [];
  let frame = 0;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let idleFrame = 0;
  /** A place that the page could not get to, so that it doesn't try again and again. */
  let missedTarget: number | null = null;
  let unlock: (() => void) | null = null;

  const setSnapping = (isOn: boolean) => {
    isSnapping = isOn;
    scroller.style.scrollSnapType = isOn ? 'y mandatory' : '';
  };

  const isOnVideos = ({ firstVideo, lastVideo }: FeedEdges, top: number) => (
    top >= firstVideo - TOLERANCE && top <= lastVideo + TOLERANCE
  );

  const getVideoBefore = ({ firstVideo, slideHeight }: FeedEdges, top: number) => (
    firstVideo + Math.max(0, Math.floor((top - firstVideo) / slideHeight)) * slideHeight
  );

  const stopMoving = () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(idleFrame);
    clearTimeout(idleTimer);
    frame = 0;
    unlock?.();
  };

  /** Takes over from the momentum of the page. Setting the position alone doesn't end it. */
  const lock = () => {
    const { overflowY } = scroller.style;

    scroller.style.overflowY = 'hidden';
    unlock = () => {
      scroller.style.overflowY = overflowY;
      unlock = null;
    };
  };

  /**
   * Finds the place for a page that would stop between a video and the widgets, or between two
   * videos.
   * @param edges The measurements.
   * @param top The scroll position where the page would stop.
   * @returns The scroll position to go to, or null when the page can stay.
   */
  const getTarget = (edges: FeedEdges, top: number) => {
    const {
      firstVideo, lastVideo, slideHeight, restAbove, restBelow,
    } = edges;

    if (top <= restAbove + TOLERANCE || top >= restBelow - TOLERANCE) return null;

    const ratio = speed > 0 ? SWITCH_RATIO : 1 - SWITCH_RATIO;
    const pick = (from: number, to: number) => (
      top - from > (to - from) * (speed ? ratio : 0.5) ? to : from
    );

    if (top < firstVideo) return pick(restAbove, firstVideo);
    if (top > lastVideo) return pick(lastVideo, restBelow);

    const before = getVideoBefore(edges, top);

    return pick(before, Math.min(before + slideHeight, lastVideo));
  };

  /** Goes to the place where a page that stands still belongs. */
  function settle() {
    const edges = getEdges();

    if (isTouching || frame) return;

    isGliding = false;
    speed = 0;
    positions = [];

    if (!edges || isSnapping) return;

    const top = scroller.scrollTop;
    const target = getTarget(edges, top) ?? top;

    if (Math.abs(target - top) > TOLERANCE && target !== missedTarget) {
      moveTo(target);
    } else if (isOnVideos(edges, top)) {
      setSnapping(true);
    }
  }

  function moveTo(target: number) {
    const start = scroller.scrollTop;
    const distance = target - start;
    // Short ways get less time, otherwise a slow page would creep to the video.
    const maxDuration = Math.min(MAX_DURATION, MIN_DURATION + Math.abs(distance));
    const isTowards = speed * distance > 0;
    const duration = isTowards
      ? Math.min(maxDuration, Math.max(MIN_DURATION, (3 * distance) / speed))
      : Math.min(maxDuration, DURATION);
    // Any faster, the page would move past the target and come back.
    const speedLimit = (3 * Math.abs(distance)) / duration;
    const startSpeed = isTowards
      ? Math.sign(speed) * Math.min(Math.abs(speed), speedLimit)
      : speed;
    let startTime = 0;
    let frames = 0;

    stopMoving();
    setSnapping(false);
    lock();

    const step = (time: number) => {
      startTime = startTime || time;
      frames += 1;

      if (frames === LOCKED_FRAMES) unlock?.();

      const progress = Math.min(1, (time - startTime) / duration);

      if (progress < 1) {
        // A curve that starts with the speed of the page and ends without any.
        scroller.scrollTop = start
          + distance * (3 * progress ** 2 - 2 * progress ** 3)
          + startSpeed * duration * (progress ** 3 - 2 * progress ** 2 + progress);
        frame = requestAnimationFrame(step);
        return;
      }

      unlock?.();
      scroller.scrollTop = target;
      missedTarget = Math.abs(scroller.scrollTop - target) > TOLERANCE ? target : null;
      frame = 0;
      speed = 0;
      positions = [];
      isGliding = false;
      // Turns snapping on again, or goes on when the measurements have changed on the way.
      settle();
    };

    frame = requestAnimationFrame(step);
  }

  /** Waits until the page stands still. A busy device reports the last movements late. */
  const waitForIdle = () => {
    clearTimeout(idleTimer);
    cancelAnimationFrame(idleFrame);

    if (isStopped) return;

    idleTimer = setTimeout(() => {
      const top = scroller.scrollTop;

      idleFrame = requestAnimationFrame(() => {
        idleFrame = requestAnimationFrame(() => {
          if (scroller.scrollTop === top) {
            settle();
          } else {
            waitForIdle();
          }
        });
      });
    }, IDLE_TIME);
  };

  const catchPage = (edges: FeedEdges) => {
    const { firstVideo, lastVideo, slideHeight } = edges;
    const top = scroller.scrollTop;
    const end = top + speed * GLIDE_TIME;

    if (!speed) return;

    if (isOnVideos(edges, top)) {
      // The finger has moved past the first or last video before it left.
      const before = getVideoBefore(edges, top);
      const after = Math.min(before + slideHeight, lastVideo);
      const target = getTarget(edges, Math.min(Math.max(end, before), after));

      if (target !== null) moveTo(target);
      return;
    }

    const edge = top < firstVideo ? firstVideo : lastVideo;
    const time = (edge - top) / speed;

    if (time > 0 && time <= CATCH_TIME) {
      moveTo(edge);
      return;
    }

    const isEndBetween = top < firstVideo ? end < firstVideo : end > lastVideo;

    // Where the page would stop halfway, it goes on to the place it is meant for right away.
    if (!isEndBetween || getTarget(edges, top) === null) return;

    const target = getTarget(edges, end);

    if (target !== null) moveTo(target);
  };

  const update = () => {
    const edges = getEdges();

    if (frame) return;

    if (!edges || !isOnVideos(edges, scroller.scrollTop)) {
      if (isSnapping) setSnapping(false);
    } else if (!isSnapping && !isTouching && !isGliding) {
      setSnapping(true);
    }

    if (!isTouching && !isSnapping) waitForIdle();
  };

  const handleTouchEnd = ({ touches }: TouchEvent) => {
    const isStillTouching = Array.from(touches)
      .some(({ target }) => scroller.contains(target as Node | null));

    if (isStillTouching) return;

    isTouching = false;
    isGliding = true;
    waitForIdle();
  };

  return {
    /** Has to be called after the page has moved or the measurements have changed. */
    update,
    /**
     * Scrolls smoothly to a position.
     * @param top The scroll position.
     */
    scrollTo: (top: number) => {
      speed = 0;
      moveTo(top);
    },
    /** Has to be called when something else is about to move the page. */
    release: () => {
      stopMoving();
      setSnapping(false);
      isGliding = false;
    },
    handleScroll: () => {
      if (frame) return;

      const top = scroller.scrollTop;
      const time = performance.now();

      // Several events, since a busy device reports them late and then too close to each other.
      positions = [...positions.filter(position => time - position.time < SPEED_TIME), {
        top,
        time,
      }];

      const [first] = positions;

      speed = time - first.time > SPEED_TIME / 4 ? (top - first.top) / (time - first.time) : 0;

      update();

      if (!isGliding) return;

      const edges = getEdges();

      if (edges && !isSnapping) catchPage(edges);
    },
    handleTouchStart: ({ target }: TouchEvent) => {
      stopMoving();
      missedTarget = null;
      isTouching = true;
      isGliding = false;
      speed = 0;
      positions = [];

      // The element can be gone when the finger leaves, its events don't reach the page then.
      ['touchend', 'touchcancel'].forEach((name) => {
        target?.addEventListener(name, handleTouchEnd as EventListener, {
          once: true,
          passive: true,
        });
      });
    },
    handleTouchEnd,
    stop: () => {
      isStopped = true;
      stopMoving();
      setSnapping(false);
    },
  };
};
