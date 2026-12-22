import { expect, test } from '@playwright/test';
import { SWATCHES } from '../src/domain/types.ts';

const TEXT: [text: string, ground: string][] = [
  ...['page', 'panel', 'sunken', 'map'].map((x): [string, string] => ['--c-ink', `--c-${x}`]),
  ...['page', 'panel', 'sunken'].map((x): [string, string] => ['--c-ink-soft', `--c-${x}`]),
  ['--c-header-ink', '--c-header'],
  ['--c-on-sun', '--c-sun'],
  ...['primary', 'danger', 'success'].map((x): [string, string] => ['--c-on-color', `--c-${x}`]),
  ...SWATCHES.map((x): [string, string] => ['--c-on-color', `--s-${x}`]),
];
const SHAPES: [string, string][] = [
  ['--c-line-strong', '--c-panel'],
  ['--c-line-strong', '--c-sunken'],
  ['--c-locked', '--c-panel'],
];

for (const skin of ['wald', 'heft'])
  test(`every text and shape has enough contrast in ${skin}`, async ({ page }) => {
    await page.goto('http://localhost:5173/#/dev/tokens');
    if (skin === 'heft') await page.getByRole('button', { name: 'wald' }).click();
    await expect(page.locator(`html[data-skin=${skin}]`)).toBeAttached();
    const low = await page.evaluate(
      ([text, shapes]) => {
        const style = getComputedStyle(document.documentElement),
          c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
        const light = (token: string) => {
          c.fillStyle = style.getPropertyValue(token);
          c.fillRect(0, 0, 1, 1);
          const [r = 0, g = 0, b = 0] = [...c.getImageData(0, 0, 1, 1).data].map((v) =>
            v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
          );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const ratio = ([a, b]: [string, string]) => {
          const [x, y] = [light(a), light(b)];
          return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
        };
        const below = (min: number) => (p: [string, string]) => ratio(p) < min;
        return [...text.filter(below(4.5)), ...shapes.filter(below(3))].map(
          (p) => `${p.join(' on ')}: ${ratio(p).toFixed(2)}`,
        );
      },
      [TEXT, SHAPES] as const,
    );
    expect(low).toEqual([]);
  });
