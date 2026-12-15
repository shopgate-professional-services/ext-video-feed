export interface Cue {
  /** Start in seconds. */
  start: number;
  /** End in seconds. */
  end: number;
  text: string;
}

const TIMING = /((?:\d+:)?\d{2}:\d{2}\.\d{3})\s+-->\s+((?:\d+:)?\d{2}:\d{2}\.\d{3})/;

/**
 * Converts a time of a caption file to seconds.
 * @param time The time, e.g. `01:02.500`.
 * @returns The seconds.
 */
const toSeconds = (time: string) => (
  time.split(':').reduce((total, part) => total * 60 + Number(part), 0)
);

/**
 * Reads the captions of a WebVTT file.
 * @param content The content of the file.
 * @returns The captions.
 */
export const parseVtt = (content: string): Cue[] => (
  content.replace(/\r\n?/g, '\n').split(/\n{2,}/).reduce<Cue[]>((cues, block) => {
    const lines = block.split('\n');
    const timingIndex = lines.findIndex(line => TIMING.test(line));
    const [, start, end] = lines[timingIndex]?.match(TIMING) ?? [];
    const text = lines.slice(timingIndex + 1).join('\n').replace(/<[^>]*>/g, '').trim();

    return start && text
      ? [...cues, {
        start: toSeconds(start),
        end: toSeconds(end),
        text,
      }]
      : cues;
  }, [])
);
