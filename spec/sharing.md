# Results and sharing

## Card
1080x1080 PNG rendered on a 2D canvas (`src/share/share-card.ts`):
* Top 60%: the final race frame (copied from the WebGL canvas right after a render), cropped to fill, with a subtle ink vignette at the bottom for legibility.
* Checkered strip.
* Big total time (display font), nickname + kart name, lap times with the best lap starred, "New PB!" sticker if applicable.
* Footer: "School Kart · Fairfield Intermediate Grand Prix", date, and the game URL so friends can play.

## Message text
`🏁 I did the Fairfield Grand Prix in 1:58.342 (best lap 0:38.911)! Can you beat me? https://davidjcrawford.github.io/school-kart/`

## Options (always shown)
1. **Share…** native share sheet with the PNG file (`navigator.canShare({files})`). Hidden when unsupported.
2. **WhatsApp**: saves the picture, then opens `https://wa.me/?text=…`.
3. **Email**: saves the picture, then opens `mailto:?subject=…&body=…`.
4. **Save picture**: downloads `school-kart-<time>.png`.
5. **Copy picture**: clipboard image.
Hint line: "Messenger Kids: use Share… if it's on this Chromebook, or Save picture and attach it in the app."

All actions run from a click/keypress (user activation). Failures show a small inline message, never a dead end.
