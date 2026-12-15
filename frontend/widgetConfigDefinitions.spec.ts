import fs from 'fs';
import path from 'path';

/**
 * Reads a JSON file of the root of the extension.
 * @param file The name of the file.
 * @returns The parsed content.
 */
const readJson = (file: string) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'));

/**
 * Collects the texts for the admin.
 * @param value A part of the definitions.
 * @returns The localized texts.
 */
const collectTexts = (value: unknown): object[] => {
  if (Array.isArray(value)) return value.flatMap(collectTexts);
  if (!value || typeof value !== 'object') return [];

  return Object.entries(value).flatMap(([key, item]) => (
    ['name', 'label', 'description'].includes(key) ? [item] : collectTexts(item)
  ));
};

describe('widget-config-definitions.json', () => {
  const definitions = readJson('widget-config-definitions.json');

  it('describes exactly the widgets of the extension', () => {
    const { components } = readJson('extension-config.json') as {
      components: { id: string; type: string }[];
    };

    expect(definitions.map(({ id }: { id: string }) => id))
      .toEqual(components.filter(({ type }) => type === 'widgets').map(({ id }) => id));
  });

  it('has every text in English and German', () => {
    const texts = collectTexts(definitions);

    expect(texts.length).toBeGreaterThan(0);
    texts.forEach((text) => {
      expect(Object.keys(text)).toEqual(['en-us', 'de-de']);
    });
  });
});

describe('locale', () => {
  const files = fs.readdirSync(path.join(__dirname, 'locale'));

  it('is registered for every language', () => {
    const { components } = readJson('extension-config.json') as {
      components: { path: string; type: string }[];
    };
    const registered = components.filter(({ type }) => type === 'translations');

    expect(registered.map(component => path.basename(component.path)).sort()).toEqual(files.sort());
  });

  it('has the same keys in every language', () => {
    const keys = (file: string) => Object.keys(readJson(`frontend/locale/${file}`).videoFeed);

    files.forEach((file) => {
      expect(keys(file)).toEqual(keys('en-US.json'));
    });
  });
});
