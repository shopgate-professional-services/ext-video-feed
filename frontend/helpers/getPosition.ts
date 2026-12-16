interface PositionParams {
  scrollTop: number;
  /** Distance between the top of the page and the first video. */
  feedTop: number;
  slideHeight: number;
}

/**
 * Finds the video on screen.
 * @param params The measurements of the page.
 * @returns The index of the video, or -1 while mostly other widgets are on screen.
 */
export const getActiveIndex = (params: PositionParams) => {
  const { scrollTop, feedTop, slideHeight } = params;

  if (!slideHeight || scrollTop < feedTop - slideHeight / 2) {
    return -1;
  }

  return Math.max(0, Math.round((scrollTop - feedTop) / slideHeight));
};

/**
 * Calculates how many slides the page needs, so that customers never reach the end. The list is
 * always added as a whole.
 * @param index The index of the video on screen.
 * @param videoCount The number of videos in the list.
 * @returns The number of slides.
 */
export const getSlideCount = (index: number, videoCount: number) => (
  Math.ceil((Math.max(index, 0) + 5) / videoCount) * videoCount
);
