import { expect, test, type Page } from '@playwright/test';
import { APP, child, open, openFirstStep, openSettings } from './support.ts';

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

/** Version 1 as it was released: the key of each table, then its indexes. */
const VERSION_1 = {
  profiles: ['id'],
  subjects: ['id', 'profileId'],
  goals: ['id', 'profileId'],
  ticks: ['id', 'profileId', 'goalId'],
  ratings: ['id', 'profileId', 'goalId'],
  opened: ['id', 'profileId', 'goalId'],
  results: ['id', 'profileId', 'goalId'],
  learnDays: ['profileId+day', 'profileId'],
  freeDays: ['id', 'profileId'],
  earned: ['profileId+badgeId', 'profileId'],
  plans: ['profileId+day', 'profileId'],
};
const goalsIn = (page: Page) =>
  page.evaluate(async () => {
    const done = <T>(r: IDBRequest<T>) =>
      new Promise<T>((ok, fail) => {
        r.onsuccess = () => ok(r.result);
        r.onerror = () => fail(r.error!);
      });
    const db = await done(indexedDB.open('lernpfad'));
    const goals = await done<unknown[]>(db.transaction('goals').objectStore('goals').getAll());
    db.close();
    return { version: db.version, goals };
  });

/** A database as an earlier version of the app left it. */
async function seed(
  page: Page,
  version: number,
  tables: Record<string, string[]>,
  rows: Record<string, object[]>,
) {
  await page.route('**/empty', (r) => r.fulfill({ contentType: 'text/html', body: '<p>' }));
  await page.goto(`${APP}empty`);
  await page.evaluate(
    ([version, tables, records]) =>
      new Promise<void>((ok, fail) => {
        const request = indexedDB.open('lernpfad', version);
        request.onerror = () => fail(request.error!);
        request.onupgradeneeded = () => {
          for (const [name, [key, ...indexes]] of Object.entries(tables)) {
            const keyPath = key!.includes('+') ? key!.split('+') : key!,
              table = request.result.createObjectStore(name, { keyPath });
            for (const x of indexes) table.createIndex(x, x);
            for (const row of records[name] ?? []) table.add(row);
          }
        };
        request.onsuccess = () => {
          request.result.close();
          ok();
        };
      }),
    [version, tables, rows] as const,
  );
}

test('a child with the rainbow picture gets the sun with version 10', async ({ page }) => {
  const { profile, subjects, goals } = child(9);
  // Version 9 had one table more than version 1. Dexie stores it as 90.
  await seed(
    page,
    90,
    { ...VERSION_1, shelf: ['id'] },
    {
      profiles: [{ ...profile, emoji: '🌈' }],
      subjects,
      goals,
    },
  );
  await page.goto(APP);
  await openSettings(page);
  await expect(page.getByRole('button', { name: /☀/ })).toHaveAttribute('aria-pressed', 'true');
});

test('version 1 data survives the upgrade, a new school year and its undo', async ({ page }) => {
  const { profile, subjects, goals } = child(9),
    rows: Record<string, object[]> = {
      profiles: [{ ...profile, emoji: '🦄' }],
      subjects,
      goals,
    };
  await seed(page, 10, VERSION_1, rows); // Dexie stores version 1 as 10
  await page.goto(APP);
  await expect(page.getByRole('heading', { name: 'Test 1' })).toBeVisible();
  expect(await goalsIn(page)).toEqual({ version: 120, goals });
  await expect(page.getByRole('button', { name: 'Rundgang starten' })).toHaveCount(0);

  await openSettings(page);
  await expect(page.getByRole('button', { name: /🦒/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /vorbereiten$/ }).click();
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Schuljahr starten' }).click();
  await expect.poll(() => goalsIn(page)).toMatchObject({ goals: [{ shelvedIn: '2026-27' }] });
  await page.getByRole('button', { name: 'Start des Schuljahres rückgängig machen' }).click();
  await expect.poll(() => goalsIn(page)).toEqual({ version: 120, goals });
});
