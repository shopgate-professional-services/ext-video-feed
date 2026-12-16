import { makeStyles } from '@shopgate/engage/styles';
import Slide from './Slide';
import type { FeedVideo } from '../types';

interface PreviewProps {
  videos: FeedVideo[];
}

const useStyles = makeStyles({ name: 'VideoFeedPreview' })({
  slide: {
    position: 'relative',
    // The page editor shows the header all the time, so one video fills the space below it.
    height: 'calc(100vh - var(--app-bar-height, 0px) - var(--page-content-offset-bottom, 0px))',
    overflow: 'hidden',
    background: '#111',
    // A click selects the widget in the page editor instead of using the buttons of the feed.
    '&::after': {
      content: '""',
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 1,
    },
  },
});

/** Nothing happens in the preview. */
const noop = () => undefined;

/**
 * Shows every video once as customers see it, with its preview image instead of the video, for the
 * page editor.
 * @returns The videos.
 */
const Preview = ({ videos }: PreviewProps) => {
  const { classes, cx } = useStyles();

  return (
    <div className="video-feed">
      {videos.map((video, index) => (
        <div
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          className={cx(classes.slide, 'video-feed__slide', 'video-feed__preview')}
        >
          <Slide
            video={video}
            index={index}
            videoIndex={index}
            placement="page"
            isActive={false}
            isNext={false}
            isVisible={false}
            isCovered={false}
            isMuted
            showCaptions
            onToggleSound={noop}
            onSoundBlocked={noop}
            onFailed={noop}
            onToggleCaptions={noop}
            onClose={noop}
          />
        </div>
      ))}
    </div>
  );
};

export default Preview;
