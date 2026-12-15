# Promo video

`en-US/sarfa-promo.mp4` and `ru/sarfa-promo.mp4`: 1080×1920 (9:16, for Reels, Shorts, TikTok and stories), 30 fps, H.264 with AAC stereo, about 34 seconds. The phone shows real footage of the app recorded in the iOS Simulator; the titles, phone frame, tap marks and music are drawn around it.

| Time | Scene | Footage |
| --- | --- | --- |
| 0–2.8 s | The brand ring draws itself, "Sarfa", one-line pitch | — |
| 2.4–8 s | "See where your money goes" | Cold launch: splash, Overview, scroll to budgets |
| 8–13 s | "Type “12.50 lunch”. Sarfa sorts it out." | + → "12.50 lunch at a cafe" fills the amount and picks Eating out → Done |
| 13–20 s | "Snap a receipt. The form fills itself." (Sarfa Pro) | Scan a receipt → Choose a photo → total, shop and Groceries filled in → Save |
| 20–25 s | "Paste a list from Notes. Every line, sorted." | Paste a note → four lines, each in its category → Add |
| 25–29 s | No sign-up. No internet. No ads. | — |
| 29–34 s | Icon, name, languages, "Free on iPhone and Android" | — |

The Russian cut says the same in Russian, with somoni, Russian records and a Russian receipt.

The music is original: `audio.js` synthesizes it (a 100 BPM loop in D, Web Audio rendered offline), with whooshes on scene changes and a soft click on each tap. Swap in a licensed track if you'd rather; the cuts don't depend on it.

## Files

- `composition.html`: the video, drawn frame by frame. `L.<lang>.cuts` lists the pieces of the recording each scene plays (`[from, to, speed]` in recording seconds) and `taps` where the tap marks go. Open it in Chrome with `?lang=en&still=12` to see one frame.
- `audio.js`: the soundtrack, timed from the same timeline.
- `render.mjs`: drives headless Google Chrome: renders the frames, the soundtrack and contact sheets.
- `encode.swift`: turns the frames and the soundtrack into the MP4 with AVFoundation (no ffmpeg needed).
- `render.sh`: all three for one language.
- `seed.sh`: puts the sample month (December 2026: rent, groceries, salary, budgets, a savings goal, Pro on) into the Simulator's database.
- `receipt.html`: the sample receipt photo (`?lang=ru` for the Russian one).
- `sheet.html`: a contact sheet of a clip, for finding cut points.
- `rec-start.sh`, `rec-stop.sh`: Simulator screen recording.

## Making it again

Render only (the recordings are in `clips/`, which git ignores):

```bash
store/promo/render.sh en
```

```bash
store/promo/render.sh ru
```

After a UI change, record new footage first. The 2026-12-15 takes were made on an iPhone 18 Pro Max Simulator (iOS 27) with a debug build and Metro in production mode, light appearance, the status bar at 9:41:

1. `npx expo start --no-dev --minify`, and the debug build installed on the Simulator.
2. `store/promo/seed.sh <udid> en` (quits the app and loads the sample data), then add the receipt photo: render `receipt.html` to a JPEG and `xcrun simctl addmedia <udid> receipt-en.jpg`.
3. Put the note on the clipboard with `LC_ALL=en_US.UTF-8 xcrun simctl pbcopy <udid>` (without the UTF-8 locale Cyrillic arrives garbled).
4. `store/promo/rec-start.sh <udid> store/promo/clips/en-take1.mp4`, launch the app, go through the scenes in the table, `store/promo/rec-stop.sh`.
5. Find the new cut points with a contact sheet, update `cuts` and `taps`, and render:

```bash
node store/promo/render.mjs shot "sheet.html?src=clips/en-take1.mp4&from=20&to=40&step=0.25&cols=13&w=100" /tmp/sheet.png 1400 0
```

Things the cuts step around in the 2026-12-15 takes:

- The debug build's "Downloading 100%" bar over the splash (about 0.15 s).
- iOS's "would like to paste" alert after "Paste from clipboard", which the Simulator asks every time.
- In Russian, the description is pasted instead of typed (the Simulator can't type Cyrillic), so the long press and Paste menu are cut and the empty field crossfades into the filled one.
- The Russian take stops just as "Add 4 records" is tapped, so that scene ends on the sorted list.
