# Tagesetappe: brand, design and wording

For everyone who builds or changes a screen. It describes the app as it is, so that a new screen looks and reads like the others.
[CLAUDE.md](CLAUDE.md) says how the code is written and wins where the two differ. ⚙ means that `npm run check` or a browser test already checks the rule. Everything else is checked by looking.

**The aim:** a child opens the app, sees what to do today and does it. Of two designs, take the one with less to read and fewer things to tap.

**How the parts fit:** the look is a school uniform. The two skins are its summer and winter version, the subject colour is the name tag, and the motto is the one badge a child may choose.

## 1. Logo

- The name is **Tagesetappe**, in one word. Code takes it from `APP_NAME`. The old name "Lernpfad" stays only in the repository, stored data and build variables.
- The mark is **6C, Stage peak**. Its sources are in `logo/`; `npm run icons` makes the files in `public/`. Never edit those by hand.
- Logo colours: ground `#123527`, white, yellow `#F2B11B`. Do not recolour, tilt, outline or animate the mark, and never redraw it.
- Below 32 px use `favicon.svg`, which is drawn for that size. For one colour use `icon-monochrome.svg`.
- Leave a quarter of the mark's width free on every side.
- The logo is for the icon, the browser tab and pages about the app. It is not a button, a badge or a picture inside the child's day.
- It will be looked at again in 2027, before the app opens to more families. Do not build anything that would be hard to swap.

## 2. Two skins

| | Waldpfad `wald` | Heft `heft` |
|---|---|---|
| Default for | Klasse 1 to 6 | Klasse 7 to 13 |
| Feels like | a path through a forest | a squared exercise book |
| Font | Nunito | Lexend |
| Corners: control, panel | 12, 16 px | 6, 8 px |
| Header | green, with the motto in coloured letters | white, plain motto |
| Headings | plain | yellow marker (`data-marker`) |

- Look at every new screen in both skins. A family can choose either one in any class.
- Skins differ only through tokens and `data-marker`. No component asks which skin is on; the map's grid is the one exception.
- There is no dark theme.

## 3. Colour

Each colour has one job. All values are in `src/styles/tokens.css`. ⚙

| Token | Job | Never |
|---|---|---|
| `--c-ink`, `--c-ink-soft` | text; soft for the second line | soft for anything the child must do |
| `--c-primary` | the one main action | decoration |
| `--c-sun` | chosen, today, next, XP | text, or the only sign of a state |
| `--c-success` | done, safe | "correct answer" |
| `--c-danger` | deleting for good, form errors | dates, open tasks, low ratings |
| `--s-*` through `--subject` | which subject it is | a state |
| `--c-rate-1` to `--c-rate-4` | the four faces, always with their word | text |

- Text needs 4.5:1, borders and shapes that carry meaning 3:1. ⚙ for the pairs in `e2e/tokens.spec.ts`; add a pair there when you use a new one.
- Yellow on white is only 1.9:1 in Waldpfad and 1.4:1 in Heft. Put dark ink on it, and give the state a second sign: a border, an icon or a word.
- `--c-danger` as text goes on `--c-panel` (5.0:1). On the Waldpfad page it has only 4.3:1.
- White text goes on the 16 subject colours, never on yellow. The lightest is amber with 4.7:1.
- Cup colours are for the cup picture, with the cup's name next to it.

## 4. Type

| Class | Base size | Motto | Celebration | Read aloud |
|---|---|---|---|---|
| 1 to 2 | 20 px | coloured letters | full | yes |
| 3 to 4 | 18 px | coloured letters | full | yes |
| 5 to 6 | 16 px | coloured letters | full | no |
| 7 to 10 | 16 px | plain | reduced | no |
| 11 to 13 | 16 px | plain | short message | no |

These are defaults from `src/config/stages.ts`. Parents can change them, so read the stage settings and never the class. ⚙

- Use the `--fs-*` sizes, so that text grows with the base size. The smallest is `--fs-xs`, 13 px. Only emoji may have a fixed pixel size.
- Page title `--fs-2xl`, section `--fs-xl`, group `--fs-lg`, text `--fs-md`, second line `--fs-sm` or `--fs-xs`.
- Three weights: 400 for text, 700 for labels, 800 for headings and buttons. No capitals for emphasis.
- Lilita One is only for the motto in coloured letters. The app's name is set in Lexend 600, as in the chosen logo.
- Test long German words at 20 px: "Naturwissenschaften", "Hausaufgabe". They may hyphenate but never break without a hyphen.

## 5. Space, shape and components

- Gaps come from `--sp-*`: 8 px inside a group, 12 px between groups, 16 px as panel padding.
- White panels on the page colour. No shadows: only the stops on the map have one.
- Everything you can tap is at least 48 px (`--tap`) high and wide.
- Look in `src/ui/` before building. Buttons, fields and chips come from `src/ui/shared.module.css`.

| Need | Use |
|---|---|
| The one main action | `primary`, once per card or dialog |
| Another action | `btn` |
| A quiet way out ("Später", "Jetzt nicht") | `ghost` |
| Deleting for good | `danger` |
| Choosing one or several words | `chip`: yellow with a dark border when chosen |
| Choosing a picture or colour | 3 px dark border when chosen |
| Where you are now (page, day) | dark line or border |
| A task to tick | box, then a tick and struck-through text |
| Progress | `Bar`, with the number as text |

- In a dialog the main action is last. In a card it is first.
- A dialog is for a question or a short form, a sheet for a step or a day, a page for everything longer.

## 6. Icons and pictures

- Take an icon from Tabler (`@tabler/icons-react`, outline). Do not draw or combine your own. Only the four faces and the summit are drawn.
- For a picture a child chooses, use a plain emoji. The list is in `EmojiPicker.tsx`.
- **Never use** musical instruments or notes, unicorns or other mythical creatures, lucky charms (four-leaf clover, horseshoe), or rainbows. This also covers emoji, badges, confetti and pictures of the app. Music has an ear.
- Sizes: 18 px in a subject badge, 20 or 22 px beside text, 24 px in a large button.
- An icon next to a word is hidden from screen readers. An icon alone has a name from `i18n/`. Only close, move, delete, edit, settings, the lock and the child's picture may stand alone.
- One meaning per icon: lock = needs an adult, tick = done, medal = badges, cup = safe steps in a subject.

## 7. Wording

The app is written in simple German, all of it in `src/i18n/`. ⚙

**Everyone**
- Say "du" to children and students, and "ihr" to parents, because a family uses the app together. A screen for parents that students from Klasse 7 also open needs a second version with "du" (`…Neutral`). Never mix the two on one screen.
- One thought per sentence, at most 15 words on a child's screen. Say what to do, then why if it is needed.
- A button says what happens: "Eintragen", "Schuljahr starten". Never "OK", "Ja" or "Absenden".
- An exclamation mark only for praise. Quotation marks are „…“. Numbers are digits.
- Words that fit everyone: "Lehrkraft", "erwachsene Person". No forms with a star or colon.
- No English where a German word is common. "Level" and "XP" stay.

**By reader**

| Reader | Tone | Example |
|---|---|---|
| Klasse 1 to 6 | warm, concrete, short | "Mehr ist heute nicht nötig." |
| Klasse 7 to 13 | the same words, no cuteness, no "euer Kind" | "Dein Fortschritt wird nicht weitergegeben." |
| Parents | "ihr", calm, exact, names the consequence | "Den Termin tragt ihr ein, sobald ihr ihn kennt." |

"Euer Kind" also belongs only in the version for parents.

**Never:** "zu spät", "verpasst", "überfällig", "leider", "falsch", a lost run, a comparison with others, a promise of a grade. The one exception is the motto "Sicher zur Note 1" for Klasse 5 and 6, which Ahmed chose to keep. A past date reads "noch offen". Praise names what was done, not what the child is.

**One word for one thing**

| Word | Means |
|---|---|
| Ziel | a test, project, homework or routine |
| Abschnitt | a group of steps |
| Schritt | one stop on the path |
| Aufgabe | one thing to tick |
| Paket | several goals from one link or file |
| Löschen | gone for good |
| Entfernen | out of this list, nothing the child did is lost |
| Ablegen | put away, can be opened again |
| Rückgängig machen | take back the last larger change |
| das Schloss | the button that opens the parent area |

"Etappe" belongs to the name of the app and is not a word for a section or a step.

Dates: "Mi., 20. Januar" in a sentence, "20.01.2027" in lists of files. Up to a test: "in 5 Tagen", "morgen", "heute".

## 8. Phone first

- Build for 320 px, then widen. Check 320 px with 20 px text, 390 px, 820 px and 1440 px.
- Nothing scrolls sideways, except the row of subject filters. ⚙
- In a row, the name gets the room. Bars, dates and buttons shrink, wrap or go first. A name never becomes narrower than 8 letters.
- Use the breakpoints that exist: 359, 699, 999 and 1279 px. Prefer rows that wrap by themselves.
- The bar at the bottom has three places and stays that way. Keep `env(safe-area-inset-*)` on everything fixed.
- The first screen of a day shows one task and its button without scrolling.

## 9. Accessibility

- Every state has a second sign besides colour. Selection is also set with `aria-pressed`, `aria-checked` or `aria-current`.
- Everything works by keyboard, focus stays visible, and focus returns to where it came from. `Dialog` does this for you.
- Movement stops with `prefers-reduced-motion` and with "Ruhiger Modus". Only the motto and the ring around the next step may move by themselves.
- Check with "Mehr Abstand im Text" and "Sehr groß" switched on.
- A short message (`toast`) disappears after 1.8 seconds. Use it only for a result of up to eight words. Instructions and errors stay on the screen until the next action.

## 10. Patterns

**Empty state.** One sentence on what is missing and the button that fills it. No sad picture. "Heute frei" is good news, not an empty state. If only an adult can fill it, show the lock and "mit Eltern".

**Parent area.** Locked by holding the lock for 1.5 seconds, by default for Klasse 1 to 6. A child sees what is locked and why, never a dead button. Lock what changes the plan, and leave open what a child does daily: ticking, rating, homework, own week goal. It is child-proofing, not a password; do not call it safe.

**Confirming.** Ask only if something is lost. If it can be taken back, do it and offer "Rückgängig machen". The dialog is centred: the action or question as title, one or two sentences on what goes and what stays, then "Abbrechen" and the action with its verb. For good means `danger`. Deleting a whole child also asks for the nickname.

**Undo.** Before it runs, show what goes and what stays. Never remove something the child has worked on.

**Form.** Labels stand above the field, never only inside it. An error appears next to the save button, says what to do ("Bitte wähle den Tag aus.") and keeps what was typed. A form does not close when someone taps beside it.

**Celebration.** One per action, for work done and not for opening the app. The amount follows the stage. The child can close it with one tap.

**Suggestions.** Always labelled as a suggestion from the app and not from the school. Suggested topics are never ticked in advance.

## 11. Known deviations

The app does not follow the guide here yet. Do not copy these places. Whoever fixes one deletes its row.

| Place | Today | Should be |
|---|---|---|
| `Goals.module.css` `.meter` | at 320 px with the pencil the goal's name is 20 px wide, one letter per line | the bar gives way to the name |
| `feedback.ts` `toast` | errors and instructions such as `firstDay.askParent` vanish after 1.8 s | stay until the next action |
| `Header.module.css` `.tabs` | at 320 px with 20 px text "Hausaufgabe" breaks into "Hausaufgab" and "e" | fits, or hyphenates |
| `ResetStep.tsx` | deletes ticks for good with a `primary` button | `danger` |
| `LookBackDialog.tsx`, `StartYearDialog.tsx` | a tap beside the form closes it and the input is lost | `dismissable={false}` |
| `Rating.tsx`, "Wirklich super?" | the main action comes first in the dialog | last |
| `Intro.module.css` `.name` | the app's name is set in Lilita One | Lexend 600 |
| `ShelfScreen.tsx`, `Adopted.tsx` | confirmation without "Abbrechen" | the pattern in section 10 |
| `parent.ts` `gateText`, `child.ts` `askAdult` | "Halte „Eltern“ gedrückt", but the button shows only a lock | "das Schloss" |
| `child.ts` `goals.safe`, badge `section-safe` | "Etappe" means a step in one and a section in the other | "Schritte", "Abschnitt" |
| `parent.ts`, parts of `share.ts` and `shelf.ts` | "du" and "dein Kind" to parents | "ihr" and "euer Kind" |
| `parent.ts`, `share.ts`, `shelf.ts`, `adopt.ts`, `undo.ts`, `packSend.ts`, `packsPage.ts`, `muslimPack.ts` | only a few texts have a version for students from Klasse 7 | a "du" version (`…Neutral`) for each that addresses the reader |
| `child.ts` `time.left` | "heute!", "morgen!" | without the exclamation mark |
| `child.ts` `rank` | "Entdecker", "Kartenleser" and others are male forms | words that fit everyone |
| `Goals.module.css` `.filter` | a chosen subject is dark | yellow with a dark border, like `chip` |
| `Header.module.css` `.tabs` from 700 px | the current page has only a yellow ground, 1.4:1 in Heft | the dark line of the phone bar |
| `index.html` `theme-color` | the phone's status bar stays green in Heft | the colour of the header |
| `Header.module.css` `.ring`, `PathMap.module.css` and `WeekPath.module.css` `.circle` | numbers in fixed pixels | `--fs-*` |
| Subject edge on rows | 4, 5 and 8 px | 4 px, `--bw-stop` |
| `tokens.css` | `--icon-sm`, `--icon-lg`, `--t-mid`, `--t-toast`, `--z-dialog` are used nowhere | delete |

## Before you open the pull request

1. Open the screen in both skins at 320 px with "Sehr groß", and at 390 px.
2. Read every new text aloud. Would a tired child understand it at once?
3. Count the `primary` buttons per card or dialog: one.
4. Switch off colour in your mind: is every state still clear?
5. Use it once with the keyboard only.
