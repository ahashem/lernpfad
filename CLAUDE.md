# Lernpfad: rules for everyone who changes this repository

These rules are strict. `npm run check` enforces every rule marked ⚙ and must pass before each push.
A rule you cannot follow is a question for Ahmed, not a reason to work around it.
What the app does is defined in the [roadmap](https://github.com/ahashem/lernpfad/issues/1). This file defines how the code is written.
How screens look and read is defined in [DESIGN.md](DESIGN.md). Read it before you change a screen or a text.

## 1. Product rules that beat everything else

1. Never invent learning material: no exercises, vocabulary, topics, book pages, exam dates or holiday dates. The only learning content the app may ship is subject lists and topic titles in year packs. A title is either copied word for word from an official curriculum or timetable and stored with its source, page and retrieval date, or it is a suggested topic in our own words, stored with its retrieval date and always clearly labelled as a suggestion. A suggestion never says which test a topic belongs to. The app may also ship daily routines: habits in our own words, always labelled as suggestions, with the source named where one rests on a text. They never contain exercises and never belong to a test.
2. A rating gives the same XP whichever face is chosen.
3. No shame: no lost streaks, overdue labels or guilt copy.
4. Nothing leaves the device: no analytics, CDN, remote font, remote image or error reporter.
5. Imported files are untrusted: parse with Zod, cap sizes, render as plain text.

## 2. Structure

Each layer imports only from its own row and the rows above it. ⚙

| Layer | Holds | May import |
|---|---|---|
| `src/domain/`, `src/config/`, `src/i18n/` | Pure rules and types; stages, subjects, scales, templates and badges as data; all German text | each other |
| `src/db/` | Dexie schema, migrations, repositories, backup, import | the layer above |
| `src/app/` | Shared app state and hooks | the layers above |
| `src/ui/` | Reusable components, one folder each | the layers above |
| `src/screens/` | Pages that join components | all of them |

- The pure layer never touches React, Dexie, the clock or randomness. ⚙ It never touches the DOM either. Pass the time in as an argument.
- Only `db/` imports Dexie. ⚙ Everything else reads and writes through its functions, and reads stay live (`useLiveQuery`).
- `ui/` and `screens/` read stage settings, never `.grade`. ⚙ Only a form that edits the grade may turn this off, with a reason.
- **One source of truth.** Calculate XP, levels, ranks, cups and progress from the records every time. Never store a value that can be calculated. The only stored results are the ones the build prompt names: `LearnDay`, `Earned` and `TodayPlan`.
- Path file, profile and app stay separate: no type mixes a shared path with a child's progress.

## 3. Code

- Prettier decides the formatting. ⚙ Run `npm run format`.
- Write the least code that meets the requirement. No options, layers or hooks for features nobody asked for.
- One fact or rule lives in one place, from its first use. Code that merely looks alike stays separate until its third use. Search for an existing function before writing one.
- Unused files, exports and packages fail the check. ⚙ Delete them instead of keeping them for later.
- No `console` calls. ⚙ Delete commented-out code. Do not leave a `TODO`: open an issue. ⚙
- Limits: 300 lines per file, complexity 15 per function, nesting 3, 4 parameters. ⚙ Split by responsibility, not to dodge the number.
- No `any` and no `@ts-ignore`. ⚙ Use `!` only where the lines just before prove the value exists. Prefer union types to `enum`, and narrowing to `as`.
- **Check data at the door, trust it inside.** Imports, backups, calendar files and `localStorage` values are validated once, where they enter. Code behind that point does not check again.
- **No silent failures.** A failed save, import or restore is shown to the user or stops the action, and never looks like success. Await or return every promise. In an event handler, start it with `run()` or `attempt()`, which show failures. Bare promises, any other `void` and empty `.catch` handlers fail. ⚙ Ignoring an error is allowed only where nothing is lost, with a comment that says why.
- **Measure before optimising.** No caching, memoising or lazy loading without a measurement that misses a budget: 200 KB gzipped JavaScript on first load, 50 ms to redraw a map with 60 stops. `memo`, `useMemo` and `useCallback` need a disable line that states the measurement. ⚙
- Writes that belong together share one Dexie transaction.
- Dates are local `YYYY-MM-DD` strings made by `domain/dates`. Never `toISOString()`. ⚙
- Use named exports. ⚙ Files: `PascalCase.tsx` for components, `camelCase.ts` for the rest.
- Names, comments and commits are in English. German appears only in `i18n/`. ⚙
- Comments say why, never what. Most code needs none.
- React: derive during render. Use an effect only to sync with something outside React. Keys are IDs, never indexes.

## 4. CSS and accessibility

- CSS Modules with tokens only. Raw colours live in `styles/tokens.css`; only `ui/WordArt/` and `ui/Confetti/` may have their own. ⚙
- Logical properties only: `margin-inline-start`, not `margin-left`. ⚙
- No inline styles except to set custom properties or computed map positions.
- Use real `<button>`, `<a>`, `<dialog>` and `<label>` elements. Every control has an accessible name, works by keyboard and is at least `--tap` large.
- State never relies on colour alone. Respect `prefers-reduced-motion`.

## 5. Tests

**Test code never exceeds the code it covers.** ⚙ Lines without blanks and comments are counted after formatting, in two ways:

- a unit test is named after the file or `src` folder it covers (`dates.test.ts`, `domain.test.ts`) and is at most as long as that code;
- all test code together, with fixtures and browser tests, is at most as long as all code in `src/` without `i18n/`.

The limit is a ceiling, not a target. If a test does not fit, merge cases into an `it.each` table or drop the least useful one. Never pad code, squeeze several statements onto a line or move test logic elsewhere to pass.

- Test what would hurt a child or parent if it broke: domain rules, no lost or doubled progress, migrations, import limits, and the acceptance tests in the roadmap.
- Do not test types, constants, markup, styling, library behaviour or private helpers.
- One behaviour per test, named as a sentence. Test through public functions, with real objects instead of mocks.
- Domain rules go in Vitest. Playwright covers only whole user flows, one per acceptance test. No snapshot tests of markup.
- A bug fix comes with one test that failed before it.
- Never skip, weaken or retry a test to get green. `.only` and `.skip` fail. ⚙

## 6. Dependencies, commits and pull requests

- Ask Ahmed before adding a runtime dependency, a network request or a new kind of stored data.
- Every schema change has a Dexie version, an upgrade function and one test that upgrades a fixture.
- One small pull request per feature, working from end to end: rules, storage, screen, texts and test together. Never a whole version or a single layer.
- When a pull request is done, a separate reviewer checks it and merges it. What the review finds is fixed in a follow-up pull request. Only something a later fix cannot undo, such as a secret or a child's data, or a failing check holds up the merge.
- One purpose per commit and pull request. The subject is imperative, at most 72 characters, and says what changes.
- Do not reformat or refactor code your change does not need.
- Never commit secrets, build output or a child's real data, not even in fixtures.
- Turning a rule off needs one line with a reason: `// eslint-disable-next-line rule -- reason`. ⚙ Never loosen the config, the limits or this file to make your change pass.

## Before you push

Run `npm run check`. Then read your own diff once and delete what is not needed.
