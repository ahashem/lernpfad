import { expect, test, type Page } from '@playwright/test';
import { child, open, openFirstStep } from './support.ts';

type Failing = { full: boolean; broken: 'open' | 'none' | 'all' };
type Methods = Record<string, (this: object, ...args: unknown[]) => unknown>;

/** Lets a test switch on a full disk, or lose the open connection or the whole database. */
const breakable = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as Failing,
      store = IDBObjectStore.prototype as unknown as Methods,
      db = IDBDatabase.prototype as unknown as Methods,
      dead = new WeakSet();
    const add = store.add!,
      transaction = db.transaction!;
    // As on a real disk, the request itself fails, a moment later: here because its key is taken.
    for (const name of ['add', 'put']) {
      const real = store[name]!;
      store[name] = function (...args) {
        const request = real.apply(this, args);
        return w.full ? add.apply(this, args) : request;
      };
    }
    const error = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'error')!;
    Object.defineProperty(IDBRequest.prototype, 'error', {
      get(this: IDBRequest) {
        const e = error.get!.call(this) as DOMException | null;
        return e && w.full ? new DOMException('full', 'QuotaExceededError') : e;
      },
    });
    db.transaction = function (...args) {
      if (w.broken === 'open') {
        dead.add(this);
        w.broken = 'none';
      }
      if (w.broken === 'all' || dead.has(this)) throw new DOMException('lost', 'UnknownError');
      return transaction.apply(this, args);
    };
  });
const boxes = (page: Page) =>
  page.getByRole('region', { name: 'Aufgaben für heute' }).getByRole('checkbox');
/** Breaks the database and ticks the first tasks in the same moment. */
const breakAndTick = async (page: Page, state: Partial<Failing>, count = 1) => {
  await expect(boxes(page).first()).toBeVisible();
  await boxes(page).evaluateAll(
    (all, [broken, n]) => {
      Object.assign(window, broken);
      all.slice(0, n).forEach((x) => (x as HTMLElement).click());
    },
    [state, count] as const,
  );
};
const NOT_SAVED = 'Fortschritt wird gerade nicht gespeichert.';
const UNREADABLE = /nicht erreichbar.*Bitte lade die Seite neu/;

test('on a full disk a rating goes on in memory', async ({ page }) => {
  await breakable(page);
  await open(page, [child(9)]);
  await openFirstStep(page);
  await page.evaluate(() => Object.assign(window, { full: true }));
  await page.getByRole('button', { name: 'ganz gut', exact: true }).click();
  await expect(page.getByRole('button', { name: 'ganz gut', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('alert')).toHaveText(NOT_SAVED);
});

test('two ticks that fail at once are both kept', async ({ page }) => {
  await breakable(page);
  await open(page, [child(9)]);
  await breakAndTick(page, { full: true }, 2);
  await expect(page.getByRole('alert')).toHaveText(NOT_SAVED);
  await expect(boxes(page).nth(0)).toBeChecked();
  await expect(boxes(page).nth(1)).toBeChecked();
});

test('a lost connection is opened again and the tick is saved', async ({ page }) => {
  await breakable(page);
  await open(page, [child(9)]);
  await breakAndTick(page, { broken: 'open' });
  await expect(boxes(page).first()).toBeChecked();
  await page.reload();
  await expect(boxes(page).first()).toBeChecked();
});

test('data that cannot be read never looks deleted', async ({ page }) => {
  await breakable(page);
  await open(page, [child(9)]);
  await breakAndTick(page, { broken: 'all' });
  await expect(page.getByRole('alert')).toHaveText(UNREADABLE);
  await expect(page.getByRole('status').getByText(/nicht geklappt/)).toBeVisible();
  await page.addInitScript(() => Object.assign(window, { broken: 'all' }));
  await page.reload();
  await expect(page.getByRole('alert')).toHaveText(UNREADABLE);
});

test('a browser that never opens a database starts again on the next visit', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('blocked', 'InvalidStateError');
    };
  });
  await open(page, [child(9)]);
  await expect(page.getByRole('alert')).toHaveText(NOT_SAVED);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Ich habe eine Sicherung' })).toBeVisible();
});
