import { act, render } from '@testing-library/react';
import { useRef, type Context } from 'react';
import { ViewContext } from '@shopgate/engage/components/View';
import { useRoute } from '@shopgate/engage/core/hooks';
import { getHeightBelow } from '../../../helpers/getHeightBelow';
import { useFeedScroll } from './useFeedScroll';

const SLIDE_HEIGHT = 700;
const VIDEO_COUNT = 3;
const LAST_VIDEO = SLIDE_HEIGHT * (VIDEO_COUNT - 1);

jest.mock('@shopgate/engage/components/View', () => {
  const { createContext } = jest.requireActual('react');

  return { ViewContext: createContext(null) };
});
jest.mock('@shopgate/engage/core/events', () => ({
  UIEvents: {
    addListener: jest.fn(),
    removeListener: jest.fn(),
  },
}));
jest.mock('@shopgate/engage/core/hooks', () => ({ useRoute: jest.fn() }));
jest.mock('../../../helpers/getHeightBelow', () => ({ getHeightBelow: jest.fn() }));
jest.mock('../../../helpers/getOffsetTop', () => ({ getOffsetTop: () => 0 }));
jest.mock('./useTabBarSettings', () => ({ useTabBarSettings: () => ({}) }));

const { Provider } = ViewContext as unknown as Context<object>;

let activeIndex: number;

/**
 * Shows a feed as first widget of a page.
 * @returns The feed.
 */
const Page = ({ code, isEndless }: { code: string; isEndless: boolean }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const tabBarSpaceRef = useRef<HTMLDivElement>(null);
  const belowRef = useRef<HTMLDivElement>(null);

  ({ activeIndex } = useFeedScroll({
    code,
    videoCount: VIDEO_COUNT,
    isEndless,
    enabled: true,
    rootRef,
    tabBarSpaceRef,
    belowRef,
  }));

  return <div ref={rootRef}><div ref={tabBarSpaceRef} /></div>;
};

/**
 * Opens the page with the feed.
 * @param code The code of the widget.
 * @param params The parameters of the page.
 * @param params.heightBelow The height of the widgets below the feed.
 * @param params.scrollTop The scroll position to start with.
 * @param params.isEndless Whether the feed is endless.
 * @returns A function to scroll, the scroll container and a function to leave the page.
 */
const openPage = (code: string, params: {
  heightBelow: number;
  scrollTop?: number;
  isEndless?: boolean;
}) => {
  const { heightBelow, scrollTop = 0, isEndless = false } = params;
  const scroller = document.createElement('article');

  Object.defineProperty(scroller, 'clientHeight', { value: SLIDE_HEIGHT });
  Object.defineProperty(scroller, 'scrollHeight', {
    value: VIDEO_COUNT * SLIDE_HEIGHT + heightBelow,
  });
  scroller.scrollTop = scrollTop;
  jest.mocked(getHeightBelow).mockReturnValue(heightBelow);
  jest.mocked(useRoute).mockReturnValue({
    state: { scrollTop },
  } as unknown as ReturnType<typeof useRoute>);

  const { unmount } = render((
    <Provider value={{ contentRef: { current: scroller } }}>
      <Page code={code} isEndless={isEndless} />
    </Provider>
  ));

  return {
    scroller,
    unmount,
    scrollTo: (top: number) => act(() => {
      scroller.scrollTop = top;
      scroller.dispatchEvent(new Event('scroll'));
    }),
  };
};

/** Waits until the feed had its chance to restore the last video. */
const waitForRestoring = () => act(async () => {
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
});

describe('useFeedScroll() with an end', () => {
  beforeAll(() => {
    global.ResizeObserver = jest.fn(() => ({
      observe: jest.fn(),
      disconnect: jest.fn(),
    })) as unknown as typeof ResizeObserver;
  });

  it('leaves the last video at the end of the page, also with low widgets below', async () => {
    const { scrollTo } = openPage('low', { heightBelow: 150 });
    await waitForRestoring();

    scrollTo(LAST_VIDEO);
    expect(activeIndex).toBe(VIDEO_COUNT - 1);

    scrollTo(LAST_VIDEO + 150);
    expect(activeIndex).toBe(VIDEO_COUNT);
  });

  it('stays at the last video when nothing follows', async () => {
    const { scrollTo } = openPage('none', { heightBelow: 0 });
    await waitForRestoring();

    scrollTo(LAST_VIDEO);
    expect(activeIndex).toBe(VIDEO_COUNT - 1);
  });

  it('keeps the position below the feed when customers come back', async () => {
    const before = openPage('back', { heightBelow: 150 });
    await waitForRestoring();
    before.scrollTo(LAST_VIDEO + 150);
    before.unmount();

    const { scroller } = openPage('back', {
      heightBelow: 150,
      scrollTop: LAST_VIDEO + 150,
    });
    await waitForRestoring();

    expect(scroller.scrollTop).toBe(LAST_VIDEO + 150);
  });

  it('goes back to the last video on screen', async () => {
    const before = openPage('video', { heightBelow: 150 });
    await waitForRestoring();
    before.scrollTo(SLIDE_HEIGHT);
    before.unmount();

    const { scroller } = openPage('video', {
      heightBelow: 150,
      scrollTop: SLIDE_HEIGHT - 30,
    });
    await waitForRestoring();

    expect(scroller.scrollTop).toBe(SLIDE_HEIGHT);
    expect(activeIndex).toBe(1);
  });
});
