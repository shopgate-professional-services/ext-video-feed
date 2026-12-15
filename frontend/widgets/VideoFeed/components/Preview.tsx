import { makeStyles } from '@shopgate/engage/styles';
import type { FeedVideo } from '../types';

interface PreviewProps {
  videos: FeedVideo[];
}

const useStyles = makeStyles({ name: 'VideoFeedPreview' })(theme => ({
  slide: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    aspectRatio: '9 / 16',
    padding: theme.spacing(2),
    background: '#111 center / cover',
    color: '#fff',
  },
  title: {
    fontSize: 18,
    lineHeight: 1.3,
    fontWeight: theme.typography.fontWeightMedium,
  },
  text: {
    marginTop: theme.spacing(0.5),
    fontSize: 14,
    lineHeight: 1.4,
  },
}));

/**
 * Shows every video once as a still image, for the page editor.
 * @returns The still images.
 */
const Preview = ({ videos }: PreviewProps) => {
  const { classes, cx } = useStyles();

  return (
    <>
      {videos.map(({ image, title, text }, index) => (
        <div
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          className={cx(classes.slide, 'video-feed__preview')}
          style={image?.url ? {
            backgroundImage: `linear-gradient(to top, rgba(0, 0, 0, 0.75), transparent 50%), url("${image.url}")`,
          } : undefined}
        >
          {title ? <div className={classes.title}>{title}</div> : null}
          {text ? <div className={classes.text}>{text}</div> : null}
        </div>
      ))}
    </>
  );
};

export default Preview;
