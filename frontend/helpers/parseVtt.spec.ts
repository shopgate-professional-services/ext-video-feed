import { parseVtt } from './parseVtt';

describe('parseVtt()', () => {
  it('reads times with and without hours, several lines and Windows line ends', () => {
    const content = [
      'WEBVTT', '',
      '1', '00:00.600 --> 00:03.400 align:start', 'First <b>line</b>', 'Second line', '',
      '01:00:01.000 --> 01:00:02.500', 'Later',
    ].join('\r\n');

    expect(parseVtt(content)).toEqual([
      {
        start: 0.6,
        end: 3.4,
        text: 'First line\nSecond line',
      },
      {
        start: 3601,
        end: 3602.5,
        text: 'Later',
      },
    ]);
  });

  it('ignores notes, cues without text and other files', () => {
    expect(parseVtt('WEBVTT\n\nNOTE a comment\n\n00:01.000 --> 00:02.000\n')).toEqual([]);
    expect(parseVtt('<html><body>Not found</body></html>')).toEqual([]);
  });
});
