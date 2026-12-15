/**
 * Collects the widgets of the page before the feed, also those that show nothing.
 * @param element An element of the feed.
 * @returns The containers of the widgets.
 */
const getSectionsAbove = (element: HTMLElement | null) => {
  const sections: HTMLElement[] = [];
  let section = element?.closest('section')?.previousElementSibling;

  while (section) {
    sections.push(section as HTMLElement);
    section = section.previousElementSibling;
  }

  return sections;
};

/**
 * Tells whether the page has other widgets before the feed, even if they are still empty.
 * @param element An element of the feed.
 * @returns Whether there are widgets above the feed.
 */
export const hasWidgetsAbove = (element: HTMLElement | null) => (
  getSectionsAbove(element).length > 0
);

/**
 * Tells whether customers see other widgets before the feed.
 * @param element An element of the feed.
 * @returns Whether there are visible widgets above the feed.
 */
export const hasVisibleWidgetsAbove = (element: HTMLElement | null) => (
  getSectionsAbove(element).some(({ offsetHeight }) => offsetHeight > 0)
);
