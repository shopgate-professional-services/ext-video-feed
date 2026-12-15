import { getActiveIndex, getSlideCount } from './getPosition';

describe('getActiveIndex()', () => {
  /**
   * Measures a page with widgets above the feed.
   * @param scrollTop The scroll position.
   * @returns The index of the video.
   */
  const getIndex = (scrollTop: number) => getActiveIndex({
    scrollTop,
    feedTop: 1000,
    slideHeight: 800,
  });

  it('reports no video while other widgets fill most of the screen', () => {
    expect(getIndex(0)).toBe(-1);
    expect(getIndex(599)).toBe(-1);
  });

  it('reports the video that fills most of the screen', () => {
    expect(getIndex(600)).toBe(0);
    expect(getIndex(1399)).toBe(0);
    expect(getIndex(1401)).toBe(1);
  });

  it('reports no video before the page is measured', () => {
    expect(getActiveIndex({
      scrollTop: 0,
      feedTop: 0,
      slideHeight: 0,
    })).toBe(-1);
  });
});

describe('getSlideCount()', () => {
  it('always adds the whole list and stays ahead of the customer', () => {
    expect(getSlideCount(-1, 5)).toBe(5);
    expect(getSlideCount(1, 5)).toBe(10);
    expect(getSlideCount(0, 1)).toBe(5);
    expect(getSlideCount(40, 3)).toBe(45);
  });
});
