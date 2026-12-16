import { createFeedSnapping } from './createFeedSnapping';

const FIRST_VIDEO = 1600;
const SLIDE_HEIGHT = 800;
const LAST_VIDEO = FIRST_VIDEO + 2 * SLIDE_HEIGHT;
const REST_ABOVE = 900;
const REST_BELOW = LAST_VIDEO + 750;
const FRAME = 16;

type Snapping = ReturnType<typeof createFeedSnapping>;

const touchEnd = { touches: [] } as unknown as TouchEvent;

let edges: NonNullable<ReturnType<Parameters<typeof createFeedSnapping>[0]['getEdges']>>;

let scroller: HTMLElement;
let snapping: Snapping;

/**
 * Creates a page with the feed.
 * @param isEndless Whether the list starts again after the last video.
 */
const createPage = (isEndless = false) => {
  scroller = document.createElement('article');
  scroller.style.overflowY = 'auto';
  edges = {
    firstVideo: FIRST_VIDEO,
    lastVideo: isEndless ? Infinity : LAST_VIDEO,
    slideHeight: SLIDE_HEIGHT,
    restAbove: REST_ABOVE,
    restBelow: isEndless ? Infinity : REST_BELOW,
  };
  snapping = createFeedSnapping({
    scroller,
    getEdges: () => edges,
  });
};

/**
 * Creates the event of a finger that touches the screen.
 * @param target The touched element.
 * @returns The event.
 */
const touchStart = (target: HTMLElement = scroller) => ({ target }) as unknown as TouchEvent;

const isSnapping = () => scroller.style.scrollSnapType === 'y mandatory';

const scrollTo = (top: number) => {
  scroller.scrollTop = top;
  snapping.handleScroll();
};

/**
 * Swipes and lets the page glide like a browser does, until the feed takes over or it stands still.
 * @param from The scroll position where the finger leaves the screen.
 * @param speed The speed in pixels per millisecond.
 * @returns The fastest movement between two frames after the finger has left.
 */
const swipe = (from: number, speed: number) => {
  let top = from;
  let current = speed;
  let fastest = 0;

  snapping.handleTouchStart(touchStart());

  for (let i = 4; i >= 0; i -= 1) {
    scrollTo(from - i * speed * FRAME);
    jest.advanceTimersByTime(FRAME);
  }

  snapping.handleTouchEnd(touchEnd);

  for (let i = 0; i < 400; i += 1) {
    const before = scroller.scrollTop;

    if (scroller.style.overflowY !== 'hidden' && before === top && Math.abs(current) > 0.02) {
      top += current * FRAME;
      current *= 0.968;
      scrollTo(top);
    }

    jest.advanceTimersByTime(FRAME);
    fastest = Math.max(fastest, Math.abs(scroller.scrollTop - before) / FRAME);
  }

  return fastest;
};

describe('createFeedSnapping()', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    createPage();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('leaves snapping to CSS between the videos only', () => {
    scrollTo(REST_ABOVE);
    expect(isSnapping()).toBe(false);

    scrollTo(FIRST_VIDEO);
    expect(isSnapping()).toBe(true);

    scrollTo(LAST_VIDEO);
    expect(isSnapping()).toBe(true);

    scrollTo(LAST_VIDEO + 20);
    expect(isSnapping()).toBe(false);
  });

  it('catches a swipe from the widgets above at the first video, without speeding it up', () => {
    const fastest = swipe(300, 3.5);

    expect(scroller.scrollTop).toBe(FIRST_VIDEO);
    expect(fastest).toBeLessThan(3.6);
    expect(isSnapping()).toBe(true);
    expect(scroller.style.overflowY).toBe('auto');
  });

  it('catches a swipe from the widgets below at the last video', () => {
    swipe(REST_BELOW + 600, -3);

    expect(scroller.scrollTop).toBe(LAST_VIDEO);
  });

  it('leaves the page alone when it stops before the feed', () => {
    swipe(100, 1);

    expect(scroller.scrollTop).toBeGreaterThan(500);
    expect(scroller.scrollTop).toBeLessThan(REST_ABOVE);
    expect(isSnapping()).toBe(false);
  });

  it('lets customers leave the feed with the whole way of their swipe', () => {
    swipe(FIRST_VIDEO - 60, -2.5);

    expect(scroller.scrollTop).toBeLessThan(500);
  });

  it('never stops between the widgets and a video', () => {
    swipe(REST_ABOVE + 20, 0.2);
    expect(scroller.scrollTop).toBe(REST_ABOVE);

    swipe(REST_ABOVE + 100, 0.9);
    expect(scroller.scrollTop).toBe(FIRST_VIDEO);

    swipe(FIRST_VIDEO - 20, -0.2);
    expect(scroller.scrollTop).toBe(FIRST_VIDEO);

    swipe(LAST_VIDEO + 60, 0.9);
    expect(scroller.scrollTop).toBe(REST_BELOW);
  });

  it('goes to a video when the finger has moved past the first one', () => {
    swipe(FIRST_VIDEO + 60, 0.1);
    expect(scroller.scrollTop).toBe(FIRST_VIDEO);

    snapping.release();
    swipe(FIRST_VIDEO + 60, 1.5);
    expect(scroller.scrollTop).toBe(FIRST_VIDEO + SLIDE_HEIGHT);
  });

  it('stops when the finger touches the screen', () => {
    scrollTo(REST_ABOVE);
    snapping.scrollTo(FIRST_VIDEO);
    jest.advanceTimersByTime(200);
    snapping.handleTouchStart(touchStart());

    const { scrollTop } = scroller;

    jest.advanceTimersByTime(1000);
    expect(scrollTop).toBeGreaterThan(REST_ABOVE);
    expect(scrollTop).toBeLessThan(FIRST_VIDEO);
    expect(scroller.scrollTop).toBe(scrollTop);
    expect(scroller.style.overflowY).toBe('auto');
  });

  it('notices the end of a touch on an element that is gone by then', () => {
    const button = document.createElement('button');
    scroller.append(button);
    scrollTo(FIRST_VIDEO);
    snapping.handleTouchStart(touchStart(button));
    scrollTo(FIRST_VIDEO - 100);
    button.remove();
    button.dispatchEvent(Object.assign(new Event('touchend'), { touches: [] }));
    jest.advanceTimersByTime(1500);

    expect(scroller.scrollTop).toBe(FIRST_VIDEO);
    expect(isSnapping()).toBe(true);
  });

  it('waits as long as a busy device still moves the page', () => {
    snapping.handleTouchStart(touchStart());
    scrollTo(REST_ABOVE - 100);
    snapping.handleTouchEnd(touchEnd);
    jest.advanceTimersByTime(85);
    // The device has moved the page, the event follows later.
    scroller.scrollTop = REST_ABOVE + 500;
    jest.advanceTimersByTime(1500);

    expect(scroller.scrollTop).toBe(FIRST_VIDEO);
  });

  it('moves on when widgets change their height', () => {
    scrollTo(FIRST_VIDEO - 1);
    snapping.scrollTo(FIRST_VIDEO);
    edges = {
      ...edges,
      firstVideo: FIRST_VIDEO + 200,
      lastVideo: LAST_VIDEO + 200,
      restAbove: REST_ABOVE + 200,
    };
    jest.advanceTimersByTime(2000);
    expect(scroller.scrollTop).toBe(FIRST_VIDEO + 200);
    expect(isSnapping()).toBe(true);

    scrollTo(REST_ABOVE + 200);
    edges = {
      ...edges,
      restAbove: REST_ABOVE,
    };
    snapping.update();
    jest.advanceTimersByTime(2000);
    expect(scroller.scrollTop).toBe(REST_ABOVE);
  });

  it('does not try again to reach a place behind the end of the page', () => {
    const END = REST_ABOVE + 500;
    let top = 0;
    const setTop = jest.fn((value: number) => {
      top = Math.min(value, END);
    });

    Object.defineProperty(scroller, 'scrollTop', {
      get: () => top,
      set: setTop,
    });
    scrollTo(END);
    jest.advanceTimersByTime(1500);
    setTop.mockClear();
    snapping.handleScroll();
    jest.advanceTimersByTime(3000);

    expect(setTop).not.toHaveBeenCalled();
  });

  it('has no end when the list starts again', () => {
    createPage(true);
    scrollTo(LAST_VIDEO + 20 * SLIDE_HEIGHT);

    expect(isSnapping()).toBe(true);
  });

  it('cleans up', () => {
    scrollTo(FIRST_VIDEO);
    snapping.scrollTo(REST_ABOVE);
    snapping.stop();
    snapping.handleTouchEnd(touchEnd);
    jest.advanceTimersByTime(1000);

    expect(scroller.scrollTop).toBe(FIRST_VIDEO);
    expect(isSnapping()).toBe(false);
    expect(scroller.style.overflowY).toBe('auto');
  });
});
