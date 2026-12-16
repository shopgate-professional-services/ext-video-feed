import { act, fireEvent, render } from '@testing-library/react';
import VideoPlayer from './VideoPlayer';

jest.mock('@shopgate/engage/core/hooks', () => ({ useAppEventOnReturnFromBackground: jest.fn() }));
jest.mock('@shopgate/engage/styles', () => ({
  makeStyles: () => () => () => ({
    classes: {},
    cx: () => '',
  }),
}));

const onBlocked = jest.fn();
const onSoundBlocked = jest.fn();
const onFailed = jest.fn();
const play = jest.fn();
const onProgress = jest.fn();

/**
 * Creates the video.
 * @param isMuted Whether the sound is off.
 * @param isActive Whether the video is on screen.
 * @returns The video.
 */
const getPlayer = (isMuted: boolean, isActive = true) => (
  <VideoPlayer
    src="https://example.com/a.mp4"
    isActive={isActive}
    isPlaying={isActive}
    isMuted={isMuted}
    isPreloaded
    onTimeUpdate={jest.fn()}
    onProgress={onProgress}
    onBlocked={onBlocked}
    onSoundBlocked={onSoundBlocked}
    onFailed={onFailed}
    onWaitingChange={jest.fn()}
  />
);

/**
 * Renders a video that plays.
 * @param isMuted Whether the sound is off.
 * @returns The video element and a function to render it again.
 */
const renderPlayer = async (isMuted: boolean) => {
  let result = {} as ReturnType<typeof render>;

  await act(async () => {
    result = render(getPlayer(isMuted));
  });

  return {
    video: result.container.querySelector('video') as HTMLVideoElement,
    rerender: result.rerender,
  };
};

describe('<VideoPlayer />', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    play.mockImplementation(async () => undefined);
    Object.assign(HTMLMediaElement.prototype, {
      play,
      pause: jest.fn(),
      load: jest.fn(),
    });
  });

  it('reports a device that refuses to start videos', async () => {
    play.mockRejectedValue(new DOMException('', 'NotAllowedError'));
    await renderPlayer(true);

    expect(onBlocked).toHaveBeenCalledTimes(1);
    expect(onSoundBlocked).not.toHaveBeenCalled();
  });

  it('goes on without sound when the device refuses the sound', async () => {
    play.mockRejectedValueOnce(new DOMException('', 'NotAllowedError'));
    await renderPlayer(false);

    expect(play).toHaveBeenCalledTimes(2);
    expect(onSoundBlocked).toHaveBeenCalledTimes(1);
    expect(onBlocked).not.toHaveBeenCalled();
  });

  it('ignores a start that a pause interrupts', async () => {
    play.mockRejectedValue(new DOMException('', 'AbortError'));
    await renderPlayer(true);

    expect(onBlocked).not.toHaveBeenCalled();
  });

  it('shows the video only once it has a picture', async () => {
    const { video } = await renderPlayer(true);

    fireEvent.playing(video);
    fireEvent.timeUpdate(video);
    expect(video.dataset.hasPicture).toBeUndefined();

    video.currentTime = 0.2;
    fireEvent.timeUpdate(video);
    expect(video.dataset.hasPicture).toBe('true');
  });

  it('shows the video with its first picture where the device reports pictures', async () => {
    const { video } = await renderPlayer(true);
    let reportPicture: () => void = jest.fn();

    Object.assign(video, {
      requestVideoFrameCallback: (callback: () => void) => {
        reportPicture = callback;
      },
    });
    fireEvent.playing(video);
    expect(video.dataset.hasPicture).toBeUndefined();

    act(() => reportPicture());
    expect(video.dataset.hasPicture).toBe('true');
  });

  it('goes back to the start only after the video has left the screen', async () => {
    let reportRatio: (entries: { intersectionRatio: number }[]) => void = jest.fn();

    window.IntersectionObserver = class {
      constructor(callback: typeof reportRatio) {
        reportRatio = callback;
      }

      observe = jest.fn();

      disconnect = jest.fn();
    } as unknown as typeof IntersectionObserver;

    const { video, rerender } = await renderPlayer(true);

    video.currentTime = 3;
    rerender(getPlayer(true, false));
    reportRatio([{ intersectionRatio: 0.4 }]);
    expect(video.currentTime).toBe(3);

    reportRatio([{ intersectionRatio: 0 }]);
    expect(video.currentTime).toBe(0);
  });

  it('reports the progress in every frame while it plays, not only with the events of the video', async () => {
    const { video, rerender } = await renderPlayer(true);
    const nextFrames = () => act(async () => {
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
    });

    Object.defineProperty(video, 'duration', { value: 10 });
    video.currentTime = 2;
    await nextFrames();
    expect(onProgress).toHaveBeenLastCalledWith(0.2);

    video.currentTime = 2.5;
    await nextFrames();
    expect(onProgress).toHaveBeenLastCalledWith(0.25);

    await act(async () => rerender(getPlayer(true, false)));
    onProgress.mockClear();
    await nextFrames();
    expect(onProgress).not.toHaveBeenCalled();
  });
});
