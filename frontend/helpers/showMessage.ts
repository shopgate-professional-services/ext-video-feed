import { UIEvents } from '@shopgate/engage/core/events';
import { ToastProvider } from '@shopgate/engage/core/providers';

/** Removes the messages on screen, so that the next one doesn't wait for them. */
export const clearMessages = () => {
  setTimeout(() => UIEvents.emit(ToastProvider.FLUSH));
};

/**
 * Shows a message of the app and replaces the one before. Both steps run outside of React's event
 * handling: in one update, a message that is about to leave takes the new one with it.
 * @param message The key of the text.
 * @param onUndo Takes back what the message reports.
 */
export const showMessage = (message: string, onUndo?: () => void) => {
  clearMessages();
  setTimeout(() => {
    UIEvents.emit(ToastProvider.ADD, {
      id: `${message}.${Date.now()}`,
      message,
      ...(onUndo && {
        action: onUndo,
        actionLabel: 'videoFeed.undo',
      }),
    });
  });
};
