import {
  useCallback, useRef, type MouseEvent, type PointerEvent, type RefObject,
} from 'react';
import type { SwipeDirection } from '../types';

/** Swipes that start this close to the edge belong to the back and forward gestures. */
export const EDGE_SIZE = 24;
export const SWIPE_DISTANCE = 90;

const START_DISTANCE = 10;

interface HorizontalSwipeParams {
  /** Element that receives the state of the swipe as data attributes and custom property. */
  targetRef: RefObject<HTMLElement>;
  onSwipe: (direction: SwipeDirection) => void;
  onTap: () => void;
}

interface Drag {
  pointerId: number;
  x: number;
  y: number;
  isSwipe: boolean;
}

/**
 * Recognizes swipes to the left and to the right. Vertical movements stay with the browser.
 * @param params The parameters of the gesture.
 * @returns The event handlers for the surface of the gesture.
 */
export const useHorizontalSwipe = (params: HorizontalSwipeParams) => {
  const { targetRef, onSwipe, onTap } = params;
  const drag = useRef<Drag | null>(null);
  const wasDragged = useRef(false);

  const showDistance = useCallback((distance: number) => {
    const target = targetRef.current;

    if (!target) return;

    target.style.setProperty('--video-feed-swipe', String(distance));

    if (distance) {
      target.dataset.swipe = distance > 0 ? 'right' : 'left';
      target.dataset.swipeReady = String(Math.abs(distance) >= SWIPE_DISTANCE);
    } else {
      delete target.dataset.swipe;
      delete target.dataset.swipeReady;
    }
  }, [targetRef]);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    const isAtEdge = event.clientX < EDGE_SIZE || event.clientX > window.innerWidth - EDGE_SIZE;

    wasDragged.current = false;
    drag.current = isAtEdge || !event.isPrimary ? null : {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      isSwipe: false,
    };
  }, []);

  const onPointerMove = useCallback((event: PointerEvent<HTMLElement>) => {
    const { current } = drag;

    if (current?.pointerId !== event.pointerId) return;

    const x = event.clientX - current.x;
    const y = event.clientY - current.y;

    if (!current.isSwipe) {
      if (Math.hypot(x, y) < START_DISTANCE) return;

      wasDragged.current = true;

      if (Math.abs(x) < Math.abs(y)) {
        drag.current = null;
        return;
      }

      current.isSwipe = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }

    showDistance(x);
  }, [showDistance]);

  const finish = useCallback((event: PointerEvent<HTMLElement>) => {
    const { current } = drag;

    if (current?.pointerId !== event.pointerId) return;

    const distance = event.clientX - current.x;

    drag.current = null;

    if (!current.isSwipe) return;

    showDistance(0);

    if (event.type === 'pointerup' && Math.abs(distance) >= SWIPE_DISTANCE) {
      onSwipe(distance > 0 ? 'right' : 'left');
    }
  }, [onSwipe, showDistance]);

  const onClick = useCallback((event: MouseEvent<HTMLElement>) => {
    if (wasDragged.current) {
      event.preventDefault();
      wasDragged.current = false;
      return;
    }

    onTap();
  }, [onTap]);

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: finish,
    onPointerCancel: finish,
    onClick,
  };
};
