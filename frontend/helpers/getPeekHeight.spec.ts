import { getPeekHeight } from './getPeekHeight';

/**
 * Shows a tab bar. It keeps its size while it is moved out or faded out on scroll.
 * @param width The width of the tab bar.
 * @param height The height of the tab bar.
 */
const showTabBar = (width: number, height: number) => {
  document.body.innerHTML = '<div class="theme__tab-bar__container"></div>';

  const tabBar = document.querySelector('.theme__tab-bar__container');

  Object.defineProperty(tabBar, 'offsetWidth', { value: width });
  Object.defineProperty(tabBar, 'offsetHeight', { value: height });
};

describe('getPeekHeight()', () => {
  it('stays the same while the tab bar hides on scroll', () => {
    showTabBar(390, 49);

    expect(getPeekHeight(49)).toBe(121);
    expect(getPeekHeight(0)).toBe(121);
  });

  it('counts other bars at the bottom that are higher than the tab bar', () => {
    showTabBar(390, 49);

    expect(getPeekHeight(120)).toBe(192);
  });

  it('ignores a tab bar at the side of the screen', () => {
    showTabBar(82, 658);

    expect(getPeekHeight(0)).toBe(72);
  });

  it('works without a tab bar', () => {
    document.body.innerHTML = '';

    expect(getPeekHeight(0)).toBe(72);
  });
});
