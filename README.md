# Lernpfad

A study journey for school children in grades 1 to 13. A child sees one to three small things to do today, does them, and watches the path to the next class test fill up. Everything stays in the browser: no account, no server, no tracking.

The user interface is German. What the app does is described in the [roadmap](https://github.com/ahashem/lernpfad/issues/1), how the code is written in [CLAUDE.md](CLAUDE.md).

**How it fits together:** think of a game console. The app is the console, a path file (one test with its checklist) is a cartridge, and the profile is the save file. Changing the cartridge never touches the save file.

## Local development

Needs Node 22.18 or newer.

```sh
npm ci
npm run dev        # http://localhost:5173, all design tokens at /#/dev/tokens
npm run check      # format, lint, standards, unused code, types, unit tests
npm run build      # writes dist/
npm run size       # checks dist/ against the 200 KB budget
npm run e2e        # browser tests against dist/, so build first
```

The browser tests need `npx playwright install chromium webkit` once. To use a Chromium that is already installed, set `CHROMIUM_PATH` and add `-- --project=chromium`.

## Publishing

1. **Choose the final web address first.** Browser data belongs to the exact address, so moving later leaves every child with an empty app. Do not use `name.github.io/project`: all projects of that account would share one storage area. A domain or subdomain of its own is right.
2. Fill in `site.config.ts` (imprint and privacy page). The build warns while they are empty. What has to be there is for the owner to decide.
3. Run `npm run build` and upload `dist/` to any static host with HTTPS. Without HTTPS the app does not work offline.
4. Paths are relative, so any folder works. If the host needs an absolute path, build with `LERNPFAD_BASE=/some/path/`.
5. The content security policy is in the page as a meta tag. If the host allows headers, send the same policy (`CSP` in `vite.config.ts`) as a header and add `frame-ancestors 'none'`, which only works there.
6. Let `index.html` and `sw.js` be revalidated on each visit (`Cache-Control: no-cache`). Files in `assets/` have a hash in their name and can be cached for good.

After an update, open pages show "Neue Version verfügbar" with a button. They never reload by themselves.

## Adding a holiday calendar

The repository contains no holiday dates yet, see [Decisions](#decisions). Without a calendar only Sundays and the days that parents enter are free, and Settings says so.

1. Download the official `.ics` files for the state: school holidays, for example from the [KMK holiday page](https://www.kmk.org/service/ferienregelung.html), and public holidays. Check that their terms allow you to publish the dates. Never type dates from memory.
2. Run the script with the state, the school year, the source as parents should see it, and the files:

   ```sh
   npm run calendars -- DE-BB 2026-27 "Name of the source" holidays.ics public-holidays.ics
   ```

3. Compare the printed list with the official page, then commit `public/calendars/`.

## Adding a subject

1. `src/config/subjects.ts`: add the key, colour and icon to `SUBJECTS`, and the key to the stages that should suggest it.
2. `src/i18n/de/child.ts`: add the name and short name under `subject`.
3. `src/ui/Icon/subjectIcons.ts`: add the icon if it is new. Icons are imported one by one.

The type check fails while the name is missing. Keep existing keys: they are stored in the children's data and in path files. Parents can add any subject themselves without a code change.

## Changing the stage defaults

All values for the five stages are in `src/config/stages.ts`, their words (motto, name of a test) in `src/i18n/de/child.ts` under `stage`. Components read these values and never the grade. A change reaches new children, and existing ones wherever the parent has not set a value of their own.

## Decisions

Choices made where the description left room.

**Planning the day**
- Steps planned for a later day can still be picked for today, but come last. Swapping avoids tasks that were already shown today, as long as there are others.
- Homework that is due tomorrow or still open comes first. Homework has no faces and closes itself when everything is ticked. Children can add homework without the parent mode.
- On weekdays set to 0 tasks and on days off entered by a parent there is nothing to do. Public and school holidays only protect runs.
- An empty plan is not stored, so tasks added later on the same day still show up. "Heute neu planen" rebuilds the plan for people who edit.

**Progress**
- Taking back a tick marks the record instead of deleting it. Deleting a goal or a profile really deletes its records.
- Cups count steps that were ever rated "ganz gut" or "super". An honest lower rating later never takes a cup away.
- Steps and tasks that are removed after being worked on are archived, so their XP stays.
- The app never shows a task as late. A past date reads "noch offen".
- A tick shows "+5 XP" and a better rating shows "Von nicht so gut zu ganz gut". All faces still give the same XP, and a lower rating gets no message.
- Children set their own week goal by tapping the learning-day dots.

**Files**
- A step without tasks counts as one task with the same wording, whether it is pasted, typed or imported. That way a plain list of topics is enough to get tasks for today.
- Pasted text is only reshaped. A line with `|` or `#` is taken exactly as written; in any other line, bullets, numbering and rating symbols go and page numbers become the task. Greetings and announcements are listed next to the preview, and one tap turns them into a step.
- When pasting a checklist, "Book: text" becomes a book only if the subject has that book.
- Import from the old page: a step without tasks gets one task per hint. Ticks without a matching task become "Frühere Aufgabe". The badge `rs5` has no equivalent and is left out. The same file cannot be imported twice.
- The custom scale is free text for the target grade.

**Technology**
- No lazy loading and no memoisation, because both budgets are met without: 171 KB of JavaScript, and at most 15 ms to redraw a map with 60 stops on a processor slowed down six times.
- Zod runs without generated code, because the content security policy forbids `eval`.
- If the browser offers no database or it is full, the app continues in memory and says so in a permanent bar.
- Holiday dates are not included: the KMK's terms ask for written consent before its content is stored in other systems, and this repository is public.
