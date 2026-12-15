import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { useWidget } from '@shopgate/engage/page/hooks';
import VideoFeed from '.';

jest.mock('@shopgate/engage/page/hooks', () => ({ useWidget: jest.fn() }));
jest.mock('./components/Feed', () => ({
  __esModule: true,
  default: ({ videos }: { videos: object[] }) => <div>{`feed with ${videos.length} videos`}</div>,
}));

/**
 * Renders the widget.
 * @param videos The configured videos.
 * @param isPreview Whether the page editor shows the widget.
 * @returns The result of the rendering.
 */
const renderWidget = (videos: object[] | undefined, isPreview = false) => {
  jest.mocked(useWidget).mockReturnValue({
    code: 'w1',
    config: { videos },
    isPreview,
  } as unknown as ReturnType<typeof useWidget>);

  return render(<VideoFeed />);
};

describe('<VideoFeed />', () => {
  it('leaves out entries without a video', () => {
    renderWidget([{ videoUrl: 'https://example.com/a.mp4' }, {}, { videoUrl: '' }]);

    expect(screen.getByText('feed with 1 videos')).toBeInTheDocument();
  });

  it('renders nothing without a video', () => {
    expect(renderWidget([{}]).container).toBeEmptyDOMElement();
    expect(renderWidget(undefined).container).toBeEmptyDOMElement();
  });

  it('shows every video once as a still image in the page editor', () => {
    renderWidget([{ title: 'First' }, { title: 'Second' }], true);

    expect(screen.getByText('First')).toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
  });
});
