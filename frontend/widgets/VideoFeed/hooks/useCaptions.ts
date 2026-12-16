import { useEffect, useState } from 'react';
import { logger } from '@shopgate/engage/core/helpers';
import { parseVtt, type Cue } from '../../../helpers/parseVtt';

/**
 * Loads the captions of a video.
 * @param url The address of the caption file.
 * @param enabled Whether the captions are needed already.
 * @returns The captions, empty while they load and when the file can't be read.
 */
export const useCaptions = (url: string | null | undefined, enabled: boolean) => {
  const [cues, setCues] = useState<Cue[]>([]);

  useEffect(() => {
    let isCurrent = true;

    if (!url || !enabled) return undefined;

    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Status ${response.status}`);
        return response.text();
      })
      .then((content) => {
        if (isCurrent) setCues(parseVtt(content));
      })
      .catch((error) => {
        logger.warn('Video feed: captions could not be loaded', url, error);
      });

    return () => {
      isCurrent = false;
    };
  }, [enabled, url]);

  return cues;
};
