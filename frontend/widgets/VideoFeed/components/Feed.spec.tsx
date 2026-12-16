import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { useRoute } from '@shopgate/engage/core/hooks';
import { useFeedScroll } from '../hooks/useFeedScroll';
import Feed from './Feed';

const mockPop = jest.fn();
const mockScrollToWidgetsAbove = jest.fn();

jest.mock('react-redux', () => ({ useSelector: () => 0 }));
jest.mock('@shopgate/engage/a11y/selectors', () => ({ getModalCount: jest.fn() }));
jest.mock('@shopgate/engage/core/constants', () => ({ INDEX_PATH: '/' }));
jest.mock('@shopgate/engage/core/selectors', () => ({
  getRouterStack: () => [{ id: 'first' }, { id: 'second' }],
}));
jest.mock('@shopgate/engage/core/hooks', () => ({
  useAppSelector: (selector: (state: object) => unknown) => selector({}),
  useNavigation: () => ({ pop: mockPop }),
  useRoute: jest.fn(),
}));
jest.mock('../hooks/useFeedScroll', () => ({ useFeedScroll: jest.fn() }));
jest.mock('../hooks/useHeader', () => ({ useHeader: jest.fn() }));
jest.mock('./Hint', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('./Slide', () => ({
  __esModule: true,
  default: ({ index, onClose }: { index: number; onClose?: () => void }) => (
    onClose ? <button type="button" onClick={() => onClose()}>{`close ${index}`}</button> : null
  ),
}));

/**
 * Renders the feed.
 * @param route The route of the page with the feed.
 * @param isBelowWidgets Whether customers see other widgets before the feed.
 * @param activeIndex The video on screen, -1 while other widgets are on screen.
 */
const renderFeed = (route: object, isBelowWidgets = false, activeIndex = 0) => {
  jest.mocked(useRoute).mockReturnValue({
    id: 'second',
    pathname: '/page/videos',
    visible: true,
    state: {},
    ...route,
  } as unknown as ReturnType<typeof useRoute>);
  jest.mocked(useFeedScroll).mockReturnValue({
    activeIndex,
    isNear: true,
    slideCount: 5,
    slideHeight: 700,
    feedTop: 0,
    belowHeight: 0,
    peekHeight: 121,
    tabBarSpace: 0,
    isBelowWidgets,
    scrollToWidgetsAbove: mockScrollToWidgetsAbove,
  });

  render(<Feed code="w1" videos={[{ videoUrl: 'https://example.com/a.mp4' }]} isEndless />);
};

describe('<Feed /> close button', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('leads to the widgets above the feed', () => {
    renderFeed({ pathname: '/' }, true);
    fireEvent.click(screen.getByText('close 0'));

    expect(mockScrollToWidgetsAbove).toHaveBeenCalledTimes(1);
    expect(mockPop).not.toHaveBeenCalled();
  });

  it('leads to the page before when the feed has its own page', () => {
    renderFeed({});
    fireEvent.click(screen.getByText('close 0'));

    expect(mockPop).toHaveBeenCalledWith();
    expect(mockScrollToWidgetsAbove).not.toHaveBeenCalled();
  });

  it('is missing while the first video only reaches into the screen', () => {
    renderFeed({ pathname: '/' }, true, -1);

    expect(screen.queryByText('close 0')).not.toBeInTheDocument();
  });

  it('is missing when there is nowhere to go or the tab bar opened the page', () => {
    renderFeed({ id: 'first' });
    renderFeed({ pathname: '/' });
    renderFeed({ state: { isFromTabBar: true } });

    expect(screen.queryByText('close 0')).not.toBeInTheDocument();
  });
});
