import { act, render } from '@testing-library/react';
import { session } from '../../../tracking/session';
import { trackVideoFeed } from '../../../tracking/trackVideoFeed';
import { useWatchTracking } from './useWatchTracking';

jest.mock('react-redux', () => ({ useStore: () => ({ getState: () => 'state' }) }));
jest.mock('../../../tracking/trackVideoFeed', () => ({ trackVideoFeed: jest.fn() }));

const activeVideo = {
  position: 2,
  video: 'Summer',
  placement: 'page' as const,
  productIds: ['hat'],
};

let reportProgress: ReturnType<typeof useWatchTracking>;

interface VideoProps {
  isActive: boolean;
}

/**
 * Uses the hook like a slide of the feed.
 * @returns Nothing.
 */
const Video = ({ isActive }: VideoProps) => {
  reportProgress = useWatchTracking({
    activeVideo,
    isActive,
    isVisible: true,
  });

  return null;
};

describe('useWatchTracking()', () => {
  it('tracks one view and the watched time, also across the loop of the video', () => {
    const { rerender } = render(<Video isActive />);

    expect(session.active).toBe(activeVideo);

    act(() => {
      [0.5, 1, 1.5, 2, 0.25, 0.75].forEach(time => reportProgress(time, 2));
    });

    expect(trackVideoFeed).toHaveBeenCalledTimes(1);
    expect(trackVideoFeed).toHaveBeenCalledWith('video_feed_view', activeVideo, {}, 'state');

    rerender(<Video isActive={false} />);

    expect(session.active).toBeNull();
    expect(trackVideoFeed).toHaveBeenLastCalledWith('video_feed_watched', activeVideo, {
      seconds: 3,
      percent: 100,
    }, 'state');
  });
});
