# Constellations

A phone web app for a hole-punched star card. You lay the card on the phone,
and only the holes that spell out the spectator's card, number, ESP symbol or
initials light up. Every other hole stays dark.

It's plain HTML, CSS and JavaScript with no build step and no server. Everything
(calibration, settings, routines, background image) is saved on the phone.

## Using it

1. **Open it on your phone**, then add it to your home screen (iPhone Safari: Share → Add to
   Home Screen. Android Chrome: ⋮ menu → Add to Home screen). The home-screen
   version runs full screen with no browser toolbars, which keeps calibration steady.
2. **Calibrate.** Lay the card on the screen, bigger hole at the top left, and drag, pinch
   and twist the outline until every lit dot shines through a hole. The arrow
   buttons nudge by 1 px, 0.5% size and 0.25° (hold to repeat). If only one
   grid of dots is off, tap **Top grid** or **Bottom grid** and the same
   buttons move just that grid (− / + change the hole spacing). Tap
   **Unlocked** to lock the outline once it's close, so laying the card down
   doesn't move it, then finish with the buttons. **Hide bar** gets the controls
   out of the way; **Show controls** (bottom-left) brings them back. Tap **Save**.
3. **Test dots** lights all 98 reveal holes so you can check calibration.
4. **Perform.** Pick a mode and tap what to reveal. The screen goes to the stage:
   - 1st tap: a gray card outline appears. Place the card on it.
   - When the card touches down, the outline disappears, so the spectator
     sees light through every hole. Settings → Card outline can keep it for a
     few seconds or until the reveal, make it fainter, or draw only the
     card's edge (hidden by the card when lined up).
   - After the delay, the reveal (black card shape + lit dots) appears, stays
     lit, then disappears. Both are instant by default; either can fade
     instead (Settings → Timing).
   - To go back, quick-tap the invisible button in the bottom-left corner
     (works any time). Or press and hold for 1.5 s, which works only before
     the first tap or after the reveal, so the card resting on the screen
     can't cancel a routine.

| Mode | Top grid | Bottom grid | How to pick |
|---|---|---|---|
| Cards | value (A–K) | suit | tap value, then suit |
| Numbers | first digit | second digit | tap one or two digits |
| ESP | symbol | (dark) | tap symbol |
| Initials | first letter | second letter | tap two letters, or one + Show |
| Star Signs | zodiac glyph (♈…♓) | that sign's constellation (if turned on) | tap a sign, or birth month then day |
| Routines | your design | your design | tap a routine, then one of its images |

(Star Signs shows just the glyph on the top grid by default. Settings → Star signs can add the constellation, show the constellation instead, or move it to the bottom grid or both grids.)

**Builder:** a *routine* is your own named set of *images* (like the built-in
Cards or ESP sets). Make a routine, then add images to it: tap any dot to turn
it on or off (no drawing). You can start an image from a built-in reveal by
typing `QH`, `10S`, `7`, `42`, `star` or `JB` (`i:JS` forces initials J S
rather than the Jack of Spades), then change dots and save it.

**Sharing routines:** Builder → Share routines copies just your routines as
text. Whoever pastes it gets them added to their own list; their calibration
and settings aren't touched. (Settings → Backup copies everything, for moving a
whole setup to another phone, or between Safari and the home-screen app on
an iPhone.)

**Background:** Settings → Background picks what the phone shows around the
card: black, white, or your own image, such as a screenshot of your home screen
or Notes, so it looks like you just pulled out your phone. During the reveal a
black card-shaped patch sits under the card so the decoy holes stay dark. It's
trimmed a few px in from the card edge (Settings → Look) so it never peeks out
around the real card.

**Rotation:** lock rotation in the phone's own settings before performing
(iPhone: Portrait Orientation Lock in Control Center; Android: turn off
Auto-rotate). Web apps can't lock rotation on iPhone. As an imperfect fail-safe,
Settings → "Hold position if the phone rotates" counter-rotates the stage so
the wallpaper and dots stay put on the glass (`layoutStage()` in `stage.js`).

**Cleanup** (Settings → Cleanup): what happens after the reveal. No phone
lets a web app close or minimize itself, so the options are: stay on the
background (default; with your home-screen screenshot it already looks like
your home screen, and swiping up later swaps in the real one almost
invisibly), open a page after a delay, or open a page when you press and hold
the bottom-left corner.

**Backup:** everything is stored only on the phone, so Settings → Backup →
Create Backup Text copies it all as text to paste into a note. On iPhone,
Safari and the home-screen app keep separate storage: create the text in one
and restore it in the other. (The background image
isn't in the backup, so upload it again in each.)

## How the code is laid out

```
index.html              all screens as <section>s; only one is visible at a time
css/style.css           all styling (iPhone safe areas, dvh sizing, tap targets)
sw.js                   offline cache, so it works with no signal (bump VERSION after edits)
js/version.js           version label shown in Settings (bump after edits)
manifest.webmanifest    home-screen app name/icon
js/
  app.js                router: maps #home, #stage, #test, #calibrate, #builder, #settings to screens
  nav.js                perform(pattern, label): sends a pattern to the stage
  thumb.js              small card picture of a pattern (routine image tiles)
  geometry.js           WHERE the holes are on the card, and card→screen maths
  glyphs.js             WHAT each reveal looks like (7×7 dot pictures) + pattern helpers
  storage.js            saved data (localStorage) and default settings
  background.js         background image (IndexedDB) and how it's applied
  render.js             canvas drawing: dots, outline, black card patch
  screens/
    home.js             mode tabs, pickers, default forces and the "Ready to perform" button
    stage.js            performance sequence (taps, delay, fades, redirect)
    calibrate.js        drag/pinch/rotate + nudge buttons
    builder.js          routines (sets of images) and the tap-to-toggle image editor
    settings.js         settings form, built from a FIELDS list (group → section fold-outs → fields)
```

### Key ideas

- **A pattern is 98 true/false values**: index 0–48 is the top 7×7 grid, 49–97
  the bottom, each row by row, left to right. Every mode just builds a pattern
  and calls `perform(pattern)`.
- **Card units**: hole positions are stored as fractions of the card (u across,
  v down, 0–1), so they don't depend on screen size. Calibration stores where
  the card is on screen (`cx`, `cy`, `width`, `angle`), and
  `geometry.cardToScreen()` converts between them.
- The default hole positions were measured from a backlit photo of the card.
  If one grid sits a little off, fix it in Calibrate → **Top grid** /
  **Bottom grid**. To make better numbers the default, copy them from
  Settings → Card geometry into `DEFAULT_GEOMETRY` in `geometry.js` and bump
  `GEOMETRY_VERSION`.

### Recipes for adding features

- **Change a glyph:** edit its 7 rows in `glyphs.js` (`#` lit, `.` dark).
- **Add a setting:** add a default to `DEFAULT_SETTINGS` in `storage.js`, add a
  row to `FIELDS` in `screens/settings.js`, then read it from
  `store.load().settings` wherever you need it. Give the row `help: "..."` for
  a line of explanation, and `when: (s) => ...` to gray it out when another
  choice makes it irrelevant.
- **Add a mode:** add a tab button in `index.html` (`data-mode="yourmode"`),
  write a `yourmode(panel)` function in `screens/home.js` that ends by calling
  `perform(pattern)`, and add it to the lookup in `renderPanel()`.
- **Change the performance sequence:** everything is in `screens/stage.js`
  (`onTap`, `startSequence`, `finish`).

## Running it on your computer

Any static file server works. Because the app uses JavaScript modules, opening
`index.html` straight from disk won't work.

```sh
python3 -m http.server 8000
# then open http://localhost:8000 (use your browser's phone emulator)
```

To try it on your phone over Wi-Fi, open `http://<your-computer's-IP>:8000`.
Some features, like keeping the screen awake and offline mode, need HTTPS, so
use a hosted copy for real performances.

## Hosting

GitHub Pages serves this folder as-is (Settings → Pages → Deploy from branch →
`main` / root). Pages on a **private** repo needs a paid GitHub plan. Other
options: make the repo public (the page has `noindex`, but the code would be
visible), or drag the folder onto Netlify Drop or Cloudflare Pages.

## Credit

This is an original app written from scratch to work with a physical card I own.
It contains no code or assets from the card's commercial app.
