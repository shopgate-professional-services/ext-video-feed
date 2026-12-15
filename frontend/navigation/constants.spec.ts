/**
 * Loads the constants with settings.
 * @param config The generated configuration of the extension.
 * @returns The constants.
 */
const loadConstants = async (config: object) => {
  jest.resetModules();
  jest.doMock('@shopgate/engage/page/constants', () => ({ PAGE_PATH: '/page' }));
  jest.doMock('../config.json', () => config);

  return import('./constants');
};

describe('navigation constants', () => {
  it('uses the page of the setting, and a default while it is not saved or empty', async () => {
    expect((await loadConstants({ tabBarPage: 'reels' })).VIDEO_FEED_PATH).toBe('/page/reels');
    expect((await loadConstants({ tabBarPage: null })).VIDEO_FEED_PATH).toBe('/page/videos');
    expect((await loadConstants({})).VIDEO_FEED_PATH).toBe('/page/videos');
  });

  it('uses the name of the setting for the tab and the admin', async () => {
    expect(await loadConstants({ tabBarLabel: ' Reels ' })).toMatchObject({
      VIDEO_FEED_LABEL: 'Reels',
      VIDEO_FEED_ADMIN_LABEL: 'Reels',
    });
  });

  it('keeps the translated name while the setting is not saved or empty', async () => {
    const defaults = {
      VIDEO_FEED_LABEL: 'videoFeed.tab',
      VIDEO_FEED_ADMIN_LABEL: 'Videos',
    };

    expect(await loadConstants({})).toMatchObject(defaults);
    expect(await loadConstants({ tabBarLabel: null })).toMatchObject(defaults);
    expect(await loadConstants({ tabBarLabel: ' ' })).toMatchObject(defaults);
  });
});
