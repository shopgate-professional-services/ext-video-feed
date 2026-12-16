/**
 * Loads the constants with settings.
 * @param config The generated configuration of the extension.
 * @returns The constants.
 */
const loadSettings = async (config: object) => {
  jest.resetModules();
  jest.doMock('./config.json', () => config);

  return import('./constants');
};

describe('IS_ENDLESS', () => {
  it('follows the setting and stays on while it is not saved', async () => {
    expect((await loadSettings({ endlessFeed: false })).IS_ENDLESS).toBe(false);
    expect((await loadSettings({ endlessFeed: true })).IS_ENDLESS).toBe(true);
    expect((await loadSettings({ endlessFeed: null })).IS_ENDLESS).toBe(true);
    expect((await loadSettings({})).IS_ENDLESS).toBe(true);
  });
});
