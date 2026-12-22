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

The browser tests need `npx playwright install chromium webkit` once. To use a Chromium that is already installed, set `CHROMIUM_PATH` and add `-- --project=chromium`. GitHub runs them for every pull request, in Chromium and in WebKit, the engine of Safari.

## Publishing

The first version goes on GitHub Pages, at `https://ahashem.github.io/lernpfad/`. Cloudflare with an own domain comes later.

### GitHub Pages

A merge never publishes anything. Every version goes out by hand:

1. Once: under Settings > Secrets and variables > Actions, add the repository secret `LERNPFAD_OWNER` (name and postal address in one line) and, if wanted, `LERNPFAD_EMAIL`. Use secrets, not variables: the logs of this public repository are public. Both values are still visible to everyone in the imprint of the site. Without a name the workflow stops before it publishes.
2. Once: under Settings > Pages, set the source to "GitHub Actions". Never choose "Deploy from a branch", which publishes the source files.
3. Check that the last Check run on `main` is green. Then, under Actions > "Publish on GitHub Pages", choose "Run workflow" on `main`. The site is public to everyone from then on.

**What GitHub cannot do:** it ignores `dist/_headers`. The page itself still sets the content security policy and the referrer rule. Lost are `frame-ancestors` (other sites can show the app in a frame), `nosniff`, our own `Strict-Transport-Security` and the long caching.

**One storage area for each account:** browsers treat all of `ahashem.github.io` as one site. Publish no other project there, because its scripts could read the children's data.

**Moving to an own domain:** the data does not move with the app. Families save a backup at the old address and load it at the new one. So keep the old address running with a notice that says so, and do not enter the domain in the Pages settings: GitHub would then redirect the old address, and nobody could reach the old data to save it.

### Cloudflare, later

Once connected, Cloudflare builds and publishes every merge into `main` as static files. GitHub needs no secrets for that. `wrangler.jsonc` holds the settings of the site, `vite.config.ts` the response headers. The test addresses that Cloudflare offers are switched off, because browser data belongs to the exact address. To try the site with its real headers, run `npm run build && npm run serve` and open http://localhost:4173.

**Setting up Cloudflare once**

1. Under Workers & Pages, import this repository with the name `lernpfad`, the build command `npm run build` and the deploy command `npx wrangler deploy`. Switch off builds for other branches, because each would get a public address.
2. Add the build variables `LERNPFAD_OWNER` (name and postal address in one line) and `LERNPFAD_EMAIL`. They fill the imprint and the privacy page; both stay empty without a name. The email is optional, and its section on the privacy page appears only with it. This repository is public, so they must never be committed. A change shows up with the next build.
3. Add the domain to the same account and set it up so that the site keeps its promises:

   | Setting | Value | Why |
   |---|---|---|
   | Web Analytics | off | no tracking |
   | Network Error Logging | off | browsers would report to another address |
   | Bot Fight Mode | off | it sets a cookie |
   | Always Use HTTPS | on | `http://` is another address with its own data, and cannot work offline |
   | Browser Cache TTL | Respect Existing Headers | the default of 4 hours delays updates |

**Going live** is a pull request of its own:

1. Change the privacy page (`src/i18n/de/legal.ts`) from GitHub to Cloudflare (the git history has the earlier text), and let the build fail instead of warn while the name is missing.
2. Add the final address to `wrangler.jsonc`: `"routes": [{ "pattern": "example.org", "custom_domain": true }]`.
3. After the merge, check that the live site sends no `NEL`, `Report-To` or `Set-Cookie` header and asks no other server, before anyone gets the address.

**Another host** works too: upload `dist/` to any static host with HTTPS. Paths are relative, so any folder works. If the host needs an absolute path, build with `LERNPFAD_BASE=/some/path/`. If it does not read `dist/_headers`, set the same headers there.

After an update, open pages show "Neue Version verfügbar" with a button. They never reload by themselves.

## Adding a holiday calendar

The repository contains no holiday dates yet, see [Decisions](#decisions). Without a calendar only Sundays and the days that parents enter are free, and Settings says so.

1. Download the official `.ics` files for the state: school holidays, for example from the [KMK holiday page](https://www.kmk.org/service/ferienregelung.html), and public holidays. Check that their terms allow you to publish the dates. Never type dates from memory.
2. Run the script with the state, the school year, the source as parents should see it, and the files:

   ```sh
   npm run calendars -- DE-BB 2026-27 "Name of the source" holidays.ics public-holidays.ics
   ```

3. Compare the printed list with the official page, then commit `public/calendars/`.
4. Update the privacy page: the app may load only the files of the chosen state, which can show the host which state that is.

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
- Homework comes first when no other day with tasks is left before it is due, or when it is still open. It is then always in the plan for today, even if that makes the plan longer than usual. Homework added later in the day joins the plan. Homework has no faces and closes itself when everything is ticked. Children can add homework without the parent mode.
- On weekdays set to 0 tasks and on days off entered by a parent there is nothing to do. Public and school holidays only protect runs.
- An empty plan is not stored, so tasks added later on the same day still show up. "Heute neu planen" rebuilds the plan for people who edit and keeps what is already done.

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
- There is no import from the page that came before this app. Every child starts fresh.
- The custom scale is free text for the target grade.

**Technology**
- No lazy loading and no memoisation, because both budgets are met without: 171 KB of JavaScript, and at most 15 ms to redraw a map with 60 stops on a processor slowed down six times.
- Zod runs without generated code, because the content security policy forbids `eval`.
- If the browser offers no database or it is full, the app continues in memory and says so in a permanent bar.
- Holiday dates are not included: the KMK's terms ask for written consent before its content is stored in other systems, and this repository is public.
