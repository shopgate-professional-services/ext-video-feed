import { useRef } from 'react';
import '@testing-library/jest-dom';
import {
  createEvent, fireEvent, render, screen,
} from '@testing-library/react';
import { useHorizontalSwipe } from './useHorizontalSwipe';

const onSwipe = jest.fn();
const onTap = jest.fn();

/**
 * Renders a surface that uses the gesture.
 * @returns The surface.
 */
const Surface = () => {
  const targetRef = useRef<HTMLDivElement>(null);
  const handlers = useHorizontalSwipe({
    targetRef,
    onSwipe,
    onTap,
  });

  return (
    <div ref={targetRef} data-testid="target">
      <button type="button" {...handlers}>surface</button>
    </div>
  );
};

/**
 * Fires a pointer event. The test environment has no PointerEvent, so the values are added.
 * @param type The type of the event.
 * @param clientX The horizontal position.
 * @param clientY The vertical position.
 */
const pointer = (
  type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel',
  clientX: number,
  clientY = 300
) => {
  const surface = screen.getByRole('button');
  const event = createEvent[type](surface);

  Object.entries({
    clientX,
    clientY,
    pointerId: 1,
    isPrimary: true,
  }).forEach(([key, value]) => Object.defineProperty(event, key, { value }));
  fireEvent(surface, event);
};

describe('useHorizontalSwipe()', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.innerWidth = 390;
    render(<Surface />);
  });

  it.each([
    ['right', 150, 300],
    ['left', 300, 150],
  ])('recognizes a swipe to the %s', (direction, from, to) => {
    pointer('pointerDown', from);
    pointer('pointerMove', to);

    expect(screen.getByTestId('target')).toHaveAttribute('data-swipe', direction);
    expect(screen.getByTestId('target')).toHaveAttribute('data-swipe-ready', 'true');

    pointer('pointerUp', to);

    expect(onSwipe).toHaveBeenCalledWith(direction);
    expect(screen.getByTestId('target')).not.toHaveAttribute('data-swipe');
  });

  it.each([
    ['at the left edge', 10, 200],
    ['at the right edge', 380, 200],
    ['and is too short', 150, 200],
  ])('ignores a swipe that starts %s', (_, from, to) => {
    pointer('pointerDown', from);
    pointer('pointerMove', to);
    pointer('pointerUp', to);

    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('leaves vertical movements to the browser', () => {
    pointer('pointerDown', 150, 300);
    pointer('pointerMove', 160, 200);
    pointer('pointerMove', 300, 200);
    pointer('pointerUp', 300, 200);

    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('ignores a swipe that the browser takes over', () => {
    pointer('pointerDown', 150);
    pointer('pointerMove', 300);
    pointer('pointerCancel', 300);

    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('reports a tap, but not the click that ends a swipe', () => {
    fireEvent.click(screen.getByRole('button'));
    expect(onTap).toHaveBeenCalledTimes(1);

    pointer('pointerDown', 150);
    pointer('pointerMove', 300);
    pointer('pointerUp', 300);
    fireEvent.click(screen.getByRole('button'));

    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
