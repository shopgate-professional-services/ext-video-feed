import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { useWidget } from '@shopgate/engage/page/hooks';
import VideoFeed from '.';

jest.mock('@shopgate/engage/page/hooks', () => ({ useWidget: jest.fn() }));
jest.mock('./components/Feed', () => ({
  __esModule: true,
  default: ({ videos, isEndless }: { videos: object[]; isEndless: boolean }) => (
    <div>{`${isEndless ? 'endless' : 'finite'} feed with ${videos.length} videos`}</div>
  ),
}));
jest.mock('./components/Slide', () => ({
  __esModule: true,
  default: ({ video, isActive }: { video: { title: string }; isActive: boolean }) => (
    <div>{`${video.title} ${isActive ? 'plays' : 'stands still'}`}</div>
  ),
}));

/**
 * Renders the widget.
 * @param videos The configured videos.
 * @param isPreview Whether the page editor shows the widget.
 * @param isEndless The setting for the end of the feed, undefined when it was never saved.
 * @returns The result of the rendering.
 */
const renderWidget = (
  videos: object[] | undefined,
  isPreview = false,
  isEndless: boolean | undefined = undefined
) => {
  jest.mocked(useWidget).mockReturnValue({
    code: 'w1',
    config: {
      videos,
      isEndless,
    },
    isPreview,
  } as unknown as ReturnType<typeof useWidget>);

  return render(<VideoFeed />);
};

describe('<VideoFeed />', () => {
  it('leaves out entries without a video', () => {
    renderWidget([{ videoUrl: 'https://example.com/a.mp4' }, {}, { videoUrl: '' }]);

    expect(screen.getByText('endless feed with 1 videos')).toBeInTheDocument();
  });

  it('is endless unless the setting is off', () => {
    const videos = [{ videoUrl: 'https://example.com/a.mp4' }];

    renderWidget(videos, false, true);
    expect(screen.getByText('endless feed with 1 videos')).toBeInTheDocument();

    renderWidget(videos, false, false);
    expect(screen.getByText('finite feed with 1 videos')).toBeInTheDocument();
  });

  it('renders nothing without a video', () => {
    expect(renderWidget([{}]).container).toBeEmptyDOMElement();
    expect(renderWidget(undefined).container).toBeEmptyDOMElement();
  });

  it('shows every video once without playing it in the page editor', () => {
    renderWidget([{ title: 'First' }, { title: 'Second' }], true);

    expect(screen.getByText('First stands still')).toBeInTheDocument();
    expect(screen.getByText('Second stands still')).toBeInTheDocument();
  });
});
