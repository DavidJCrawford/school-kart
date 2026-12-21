# Design system

Quality bar: impeccable.style (see `kb/design/design-principles.md`). Menus are expressive; the HUD is purely functional. Tokens live in `src/ui/tokens.css`. Change them there and here together.

## Colour (OKLCH)

| Token | Value | Role |
|-------|-------|------|
| `--ink` | `oklch(24% 0.06 265)` | Text, outlines, scrims. Deep navy, never pure black. |
| `--ink-soft` | `oklch(40% 0.05 265)` | Secondary text on paper only |
| `--paper` | `oklch(98.5% 0.006 250)` | Panels, light text on ink |
| `--paper-dim` | `oklch(93% 0.012 250)` | Inset wells, disabled fills |
| `--red` / `--red-deep` | `oklch(62% 0.22 28)` / `oklch(47% 0.19 28)` | Primary action ("Race", "Share"), kart Rocket |
| `--yellow` / `--yellow-deep` | `oklch(88% 0.17 95)` / `oklch(70% 0.16 78)` | Records, highlights, focus ring |
| `--blue` / `--blue-deep` | `oklch(64% 0.16 250)` / `oklch(48% 0.16 255)` | Secondary actions, ghost |
| `--green` | `oklch(74% 0.19 150)` | Ahead of ghost, positive |
| `--orange` | `oklch(75% 0.17 55)` | Orange mini-turbo, warnings |
| `--pink` | `oklch(72% 0.17 350)` | Kart Bubblegum only |

Rules: white text on red/blue/ink; ink text on yellow/green/orange/paper. Never grey text on a colour. No gradients on text, no glows.

## Type
* **Display:** Bricolage Grotesque (variable), weight 800, width 85, tight tracking (-0.01em). Titles, big numbers, buttons.
* **UI/body:** Figtree (variable), 500/700.
* **Numbers:** timers use per-digit fixed-width cells so they never jiggle.
* Scale (px at 1366x768): 14 · 16 · 20 · 28 · 40 · 64 · 120 (countdown).
* Line length ≤ 60ch. Sentence case everywhere except the countdown "GO!".

## Space, shape, depth
* 4 px base: 4, 8, 12, 16, 24, 32, 48, 64.
* Radii: 10 (chips), 16 (buttons), 24 (panels). Nothing fully pill-shaped except toggles.
* **Sticker outline**: panels and buttons carry a 3 px `--ink` outline. Depth comes from an inner bottom bevel (`inset 0 -4px 0 rgb(0 0 0 / .18)`), not drop shadows.
* Accent tilt: hero labels sit at -2° to -3° like stickers. Max one tilted element per screen.

## Components
* **Button** (`.btn`): 52 px tall, 24 px side padding, display font 20 px. Variants: primary (red), secondary (paper), ghost (transparent on ink, paper outline). Pressed: translateY(2px) and bevel shrinks. Focus: 4 px yellow ring outside the outline.
* **Panel** (`.panel`): paper fill, sticker outline, 24 radius, 32 padding.
* **Kart swatch**: 3D-rendered kart thumbnails are out of scope; a colour chip with the kart's name and number; selected state gets a yellow ring and a check.
* **Text field**: 52 px, paper-dim fill, ink outline 3 px, 16 radius.
* **Timer cell**: fixed-width digit boxes.
* **Toast/banner**: "Wrong way", "New record!" in yellow with ink text, slide in from top.

## Screens
* **Title**: the whole school from high above (live 3D, gently drifting), framed in the space right of the title panel so players learn the layout; ink scrim on the left third fading out by 56%. At race start the camera swoops down to the kart. Big tilted "School Kart" wordmark, sub-line "Fairfield Intermediate Grand Prix", buttons Race / Garage / How to play, best time chip, award stickers (yellow pills with a pizza emoji, slightly tilted) once earned, fan-made disclaimer and OpenStreetMap credit in the footer.
* **Garage**: nickname field, ghost toggle, sound toggle, "Next: pick a ride" primary.
* **Pick your ride** (before every race): three cards side by side (one column under 760 px), each with a rendered three-quarter picture of the vehicle in the chosen colour, name, one-line character, and three stat rows (Top speed, Acceleration, Grip) as five red pips. Selected card turns yellow; clicking it again (or Enter) races. Below: six colour swatches (numbered), "Race!" primary and Back.
* **HUD** (no panels, no decoration): top-left lap counter "Lap 2/3" with two small pill buttons stacked under it, "Restart ⌫" and "Quit" (the only clickable HUD elements; it never takes keyboard focus because Space is the drift key); top-centre race time; top-right best lap; under the time a delta pill vs ghost at each lap line; bottom-left minimap (canvas 180x180); bottom-right speed bar with turbo charge colour. All HUD text has a 3 px ink text outline (paint-order stroke) to read over any background.
* **Countdown**: three lamps on the gantry in-world plus giant centred numerals that pop (scale 1.4 → 1, 180 ms).
* **Pause**: ink scrim, centred panel, three buttons.
* **Results**: checkered band at the top (the one decorative pattern, because it means "finish"), total time huge, lap list with best-lap star, "New personal best!" sticker if earned, award stickers earned in that race, buttons Share (primary), Race again, Garage.
* **Share sheet**: preview of the card, buttons: Share… (native, if supported), WhatsApp, Email, Save picture, Copy picture; Messenger Kids hint.

## Motion
* Menus: 200-260 ms, `cubic-bezier(.22,1,.36,1)` (ease-out-quint). No bounce on dialogs.
* Game moments (countdown, record sticker) may overshoot slightly: `cubic-bezier(.34,1.56,.64,1)` for ≤ 300 ms.
* Respect `prefers-reduced-motion`: drop scale/slide, keep fades.

## Accessibility
* All menus work with keyboard and gamepad, with a visible focus ring.
* **Touch layout (phones/tablets only, `html.touch`)**: two big rounded steering keys ◀ ▶ bottom-left (paper with ink outline, lit yellow when held); bottom-right a big green Gas disc with smaller yellow Drift and red Brake discs; "Back on track" and pause pills top-right under the best lap. The minimap is hidden on phones and sits above the steering keys on tablets (height 600 px or more); the speed bar moves to bottom-centre. Respects safe-area insets. Key hints (⌫, Enter) are hidden.
* **Short landscape screens (height ≤ 500 px, i.e. phones)**: compact title (54 px wordmark, no footer note), picker cards in a row with short thumbnails and no blurb, scrollable panels, smaller HUD. The Chromebook (768 px tall) never hits this rule.
* Contrast ≥ 4.5:1 for text.
* No information by colour alone (delta pill shows + / −).

## World look
* The map is one clean rectangle square to the school (see `spec/track.md`); outside is a quiet hedge green. The title overview shows it square-on, edges parallel to the screen.
* The lap is marked, not paved: faint tint, dashed white chalk edge lines, orange cones (white band) along both edges; a worn dirt band with ruts on the field.
* The player's kart shows as a pale silhouette of its body colour wherever a roof or tree hides it.
