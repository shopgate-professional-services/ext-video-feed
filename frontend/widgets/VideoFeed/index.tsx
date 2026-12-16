import { useMemo } from 'react';
import { useWidget } from '@shopgate/engage/page/hooks';
import Feed from './components/Feed';
import Preview from './components/Preview';
import type { VideoFeedConfig } from './types';

/**
 * Widget for a feed of full-screen videos with products.
 * @returns The feed, videos that stand still in the page editor, or nothing without a video.
 */
const VideoFeed = () => {
  const { code, config, isPreview } = useWidget<VideoFeedConfig>();
  const videos = useMemo(
    () => (config?.videos ?? []).filter(video => !!video?.videoUrl),
    [config]
  );

  if (isPreview) {
    return <Preview videos={config?.videos ?? []} />;
  }

  return videos.length ? (
    <Feed code={code} videos={videos} isEndless={config?.isEndless !== false} />
  ) : null;
};

export default VideoFeed;
