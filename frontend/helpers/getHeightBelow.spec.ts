import { getHeightBelow } from './getHeightBelow';

/**
 * Builds a page with the feed.
 * @param bottom The end of the widgets of the page.
 * @returns The feed, which ends at 1000.
 */
const createFeed = (bottom: number) => {
  document.body.innerHTML = '<div class="engage__widgets"><div class="video-feed"></div></div>';

  const feed = document.querySelector('.video-feed') as HTMLElement;
  const widgets = document.querySelector('.engage__widgets') as HTMLElement;

  feed.getBoundingClientRect = () => ({ bottom: 1000 }) as DOMRect;
  widgets.getBoundingClientRect = () => ({ bottom }) as DOMRect;

  return feed;
};

describe('getHeightBelow()', () => {
  it('measures up to the end of the last widget', () => {
    expect(getHeightBelow(createFeed(1450.6))).toBe(451);
  });

  it('is 0 when the feed is the last widget', () => {
    expect(getHeightBelow(createFeed(1000.3))).toBe(0);
  });
});
