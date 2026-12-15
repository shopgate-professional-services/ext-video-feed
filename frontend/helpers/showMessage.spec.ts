import { UIEvents } from '@shopgate/engage/core/events';
import { showMessage } from './showMessage';

jest.mock('@shopgate/engage/core/events', () => ({ UIEvents: { emit: jest.fn() } }));
jest.mock('@shopgate/engage/core/providers', () => ({
  ToastProvider: {
    ADD: 'add',
    FLUSH: 'flush',
  },
}));

describe('showMessage()', () => {
  it('replaces the message before, outside of the event that caused it', () => {
    jest.useFakeTimers();
    showMessage('videoFeed.already_saved');

    expect(UIEvents.emit).not.toHaveBeenCalled();

    jest.runAllTimers();

    expect(jest.mocked(UIEvents.emit).mock.calls).toEqual([
      ['flush'],
      ['add', expect.objectContaining({ message: 'videoFeed.already_saved' })],
    ]);
  });
});
