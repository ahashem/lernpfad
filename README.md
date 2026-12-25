# Tagesetappe

The app was called Lernpfad. The repository, the stored data and the build variables keep that name.

A study journey for school children in grades 1 to 13. A child sees one to three small things to do today, does them, and watches the path to the next class test fill up. Everything stays in the browser: no account, no server, no tracking.

The user interface is German. What the app does is described in the [roadmap](https://github.com/ahashem/lernpfad/issues/1), how the code is written in [CLAUDE.md](CLAUDE.md), and how screens look and read in [DESIGN.md](DESIGN.md).

**How it fits together:** think of a game console. The app is the console, a path file (one test with its checklist) is a cartridge, and the profile is the save file. Changing the cartridge never touches the save file.

## Local development

Needs Node 22.18 or newer.

```sh
npm ci
npm run dev        # http://localhost:5173, all design tokens at /#/dev/tokens
npm run check      # format, lint, standards, unused code, types, unit tests
npm run build      # writes dist/
npm run size       # checks dist/: 200 KB of JavaScript for the first screen, 500 KB in all
npm run e2e        # browser tests against dist/, so build first
```

To set the build variables on your own machine, copy [.env.example](.env.example) to `.env` and remove the `#` before what you want to change. Git ignores `.env`. A variable set in the shell, on GitHub or on Hostinger wins over the file. `npm run dev` and `npm run build` read it; restart `npm run dev` after a change. The unit tests do not read it, but the browser tests run the app with it.

### Test children

Run `npm run dev` and open http://localhost:5173/#/dev/start. Each button there starts the app with a new test child: with an official pack, with a half year already taken over, by school type, or for Klasse 1 to 13. Test children carry the picture 🧪. With “Mit Rundgang und Hinweisen” ticked, the new child is offered the tour and sees the two notes. The next button replaces them, and “Testkinder löschen” removes them. Children with any other picture stay. The buttons for official packs are missing while `LERNPFAD_PACKS` is off. The page exists only under `npm run dev`, never in a build.

The browser tests need `npx playwright install chromium webkit` once. To use a Chromium that is already installed, set `CHROMIUM_PATH` and add `-- --project=chromium`. GitHub runs them for every pull request, in Chromium and in WebKit, the engine of Safari.

## Publishing

| | Staging | Production, later |
|---|---|---|
| Host | GitHub Pages | Hostinger |
| Address | `https://ahashem.github.io/lernpfad/` | own domain |

Both run the same app with the same pages.

### Staging on GitHub Pages

Every merge into `main` publishes it once the checks have passed. For that, the source under Settings > Pages must be "GitHub Actions". "Deploy from a branch" publishes the source files instead of the app.

Only the settings differ from production: staging has no `LERNPFAD_OWNER`. So the imprint and the privacy page say that the details are missing, and a `noindex` tag asks search engines not to list the site. It is still open to everyone who has the address, so do not give it to other families.

**Year packs:** suggested topics for Klasse 5 to 10 Gymnasium, Klasse 5 and 6 Grundschule, and Klasse 7 to 10 ISS (Berlin) and Oberschule or Gesamtschule (Brandenburg) are on in every build. Settings has a page “Pakete” that lists them. The same page offers up to four daily routines (“Alltag”) for each Klasse; they are in `public/packs/routines.json`. To switch the year packs and these routines off, set `LERNPFAD_PACKS` to `false`: for staging as a repository variable under Settings > Secrets and variables > Actions > Variables, followed by “Re-run all jobs” on the latest “Publish staging” run; on Hostinger as an environment variable.

**Trying sharing by link:** off by default. To switch it on, set the repository variable `LERNPFAD_SHARE` to `true` in the same place, or locally with `LERNPFAD_SHARE=true npm run dev`. It adds “Als Link teilen” to a saved goal, opens such links, and adds its paragraph to the privacy text.

**Muslim daily routine pack:** on in every build. It stands with the other daily routines on the page “Pakete”, and nothing is added to a child until a parent takes it over. The lists are in `public/packs/muslim.json`. It has its own switch: set `LERNPFAD_MUSLIM_PACK` to `false` in the same places. `LERNPFAD_PACKS` does not switch it off.

**What GitHub cannot do:** it ignores `dist/.htaccess`. The page itself still sets the content security policy and the referrer rule. Lost are `frame-ancestors` (other sites can show the app in a frame), `nosniff`, our own `Strict-Transport-Security` and the long caching.

**One storage area for each account:** browsers treat all of `ahashem.github.io` as one site. Publish no other project there, because its scripts could read the children's data.

**The data stays with this address.** Whoever wants to keep test data for production saves a backup here and loads it there. Do not enter the production domain in the Pages settings: GitHub would then redirect this address, and the data here could no longer be saved.

### Production on Hostinger

Hostinger builds every push to `main` itself with `npm run build` and serves `dist/` from its server in Frankfurt, the same way as [mitgeschichten.com](https://mitgeschichten.com/). Tests run only in the pull request checks; Hostinger does not run them. `vite.config.ts` writes the response headers into `.htaccess` files, which Hostinger's LiteSpeed server reads. The domain is registered at Namecheap, which also keeps its DNS and email; Hostinger only serves the site. The Cloudflare setup that came first is kept on the branch `park/cloudflare`.

**Setting up Hostinger once**

1. In hPanel, add a website as a Node.js app and import this repository from GitHub: branch `main`, framework Vite, Node.js 24, build script `build`, output directory `dist`. Turn on automatic deployment.
2. Add the environment variables `LERNPFAD_OWNER` (name and postal address in one line) and `LERNPFAD_EMAIL`, then build again. They fill the imprint and the privacy page. The email is optional, and its section on the privacy page appears only with it. This repository is public, so they must never be committed. A change shows up with the next build.
3. Check that the site has no second address: no temporary `hostingersite.com` address and no previews of pull requests. Each would be its own address with its own data. Hostinger's CDN stays off: it needs Hostinger's name servers.

**Going live** is a pull request of its own:

1. Check that the privacy page (`src/i18n/de/legal.ts`) still matches what the app and Hostinger do, and that the build has `LERNPFAD_OWNER`. Without it the imprint is empty and the build only warns.
2. In hPanel, connect the domain to the website. At Namecheap, set the `A` record of `@` to the address hPanel shows, and point `www` to the same place, so that it can lead to the address without `www`. Leave the mail records alone.
3. In hPanel, install the free SSL certificate and turn on the HTTPS redirect.
4. Check that the live site sends `Content-Security-Policy`, `Strict-Transport-Security` and `nosniff`, sends no `NEL`, `Report-To` or `Set-Cookie` header, and asks no other server, before anyone gets the address.

**Another host** works too: upload `dist/` to any static host with HTTPS. Paths are relative, so any folder works. If the host needs an absolute path, build with `LERNPFAD_BASE=/some/path/`. If it does not read `.htaccess`, set the same headers there.

After an update, open pages show "Neue Version verfügbar" with a button. They never reload by themselves.

## File formats

The backup format is published as a JSON Schema with the site, so that other people and tools can check their files:

| Format | Address |
|---|---|
| Backup, version 3 | `https://tagesetappe.de/schemas/backup-v3.json` |
| Backup, version 2 | `https://tagesetappe.de/schemas/backup-v2.json` |

On staging it is under `https://ahashem.github.io/lernpfad/schemas/`. `npm run schemas` writes it to `public/schemas/` from the rules the app reads files with, and `npm run check` fails when the two differ. A published file never changes; every new saved field gets a new version and a new file, so an older app says that the file is newer instead of dropping the field. Backups of earlier versions still load. The schema describes the format only; the app never reads or sends it.

## Adding a holiday calendar

The repository contains no holiday dates yet, see [Decisions](#decisions). Without a calendar only Sundays and the days that parents enter are free, and Settings says so.

1. Download the official `.ics` files for the state: school holidays, for example from the [KMK holiday page](https://www.kmk.org/service/ferienregelung.html), and public holidays. Check that their terms allow you to publish the dates. Never type dates from memory.
2. Run the script with the state, the school year, the source as parents should see it, and the files:

   ```sh
   npm run calendars -- DE-BB 2026-27 "Name of the source" holidays.ics public-holidays.ics
   ```

3. Compare the printed list with the official page, then commit `public/calendars/`.
4. Update the privacy page: the app may load only the files of the chosen state, which can show the host which state that is.

## Changing the logo

The drawings are in `logo/`. Replace them, keep their names and run `npm run icons`, which writes the icon files in `public/`. `favicon.svg` is drawn on a 16 px grid for the browser tab; the other three are the large icon with square corners, with round corners and in one colour.

Android and desktop Chrome offer the new icon to families who have installed the app. An iPhone keeps the old one until the app is removed from the home screen and added again. Removing it deletes its data, so save a backup first.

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

## License

Copyright © 2026 Ahmed Abdelrahman

The code is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). In plain words: anyone may use, change and share it, but whoever offers a changed version to others, also as a website, must publish its source under the same license. It comes without any warranty. The license text is what counts, not this summary.

The code license does not cover the app's name and logo. A changed version needs its own. Libraries and fonts that the app includes keep their own licenses. The build lists the libraries' licenses and notices in `third-party-licenses.txt`, next to the app.
