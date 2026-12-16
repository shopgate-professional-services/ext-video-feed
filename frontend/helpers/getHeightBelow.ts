/**
 * Measures the widgets below the feed.
 * @param element An element of the feed.
 * @returns The height in pixels, 0 without widgets below the feed.
 */
export const getHeightBelow = (element: HTMLElement) => {
  const widgets = element.closest('.engage__widgets');

  return widgets
    ? Math.round(widgets.getBoundingClientRect().bottom - element.getBoundingClientRect().bottom)
    : 0;
};
