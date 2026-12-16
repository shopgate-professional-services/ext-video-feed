/**
 * Measures the distance of an element to the top of the page. Animations that move the element don't
 * change the result.
 * @param element The element.
 * @param scroller The scroll container of the page.
 * @returns The distance in pixels.
 */
export const getOffsetTop = (element: HTMLElement, scroller: HTMLElement) => {
  let top = 0;
  let node: HTMLElement | null = element;

  while (node && node !== scroller) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }

  return top;
};
