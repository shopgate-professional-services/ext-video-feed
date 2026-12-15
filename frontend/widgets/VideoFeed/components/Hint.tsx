import { useEffect, useState } from 'react';
import { i18n } from '@shopgate/engage/core/helpers';
import { makeStyles } from '@shopgate/engage/styles';
import { HINT_STORAGE_KEY } from '../../../constants';

interface HintProps {
  /** Whether the first video the customer sees is still on screen. */
  isVisible: boolean;
}

const DURATION = 5000;

/** Customers who leave the video earlier see the hint again. */
const READING_DURATION = 1500;

const useStyles = makeStyles({ name: 'VideoFeedHint' })(theme => ({
  root: {
    position: 'absolute',
    top: `calc(${theme.layout.safeArea.top} + ${theme.spacing(8)}px)`,
    left: '50%',
    width: 'max-content',
    maxWidth: '80%',
    padding: theme.spacing(1, 1.75),
    borderRadius: theme.shape.borderRadius,
    background: 'rgba(0, 0, 0, 0.72)',
    color: '#fff',
    fontSize: 14,
    lineHeight: 1.5,
    textAlign: 'center',
    whiteSpace: 'pre-line',
    transform: 'translateX(-50%)',
    pointerEvents: 'none',
  },
}));

/**
 * Explains the swipes when a customer sees the feed for the first time.
 * @returns The hint, or nothing once it was shown.
 */
const Hint = ({ isVisible }: HintProps) => {
  const { classes, cx } = useStyles();
  const [isNew, setIsNew] = useState(() => !localStorage.getItem(HINT_STORAGE_KEY));

  useEffect(() => {
    if (!isNew || !isVisible) return undefined;

    const startTime = Date.now();
    const finish = () => {
      localStorage.setItem(HINT_STORAGE_KEY, '1');
      setIsNew(false);
    };
    const timer = setTimeout(finish, DURATION);

    return () => {
      clearTimeout(timer);
      if (Date.now() - startTime > READING_DURATION) finish();
    };
  }, [isNew, isVisible]);

  if (!isNew || !isVisible) {
    return null;
  }

  return (
    <div className={cx(classes.root, 'video-feed__hint')}>
      {i18n.text('videoFeed.swipe_hint')}
    </div>
  );
};

export default Hint;
