import { expect, test } from '@playwright/test';
import { child, open } from './support.ts';

/** The pictures land in test-results and are for people to look at, they are not compared. */
for (const grade of [1, 4, 6, 9, 12])
  test(`grade ${grade} fits every screen width`, async ({ page }, info) => {
    await open(page, [child(grade)]);
    for (const width of [320, 360, 820, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      await page.screenshot({ path: info.outputPath(`${grade}-${width}.png`), fullPage: true });
    }
  });
