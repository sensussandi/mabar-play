# MabarPlay Design Direction (Galaxy Console)

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Identity & Audience
MabarPlay is a local party game console in the browser where a laptop or TV runs the shared screen (`/screen`) and 2 to 8 friends join from their smartphones (`/play`) as 4-way remotes and game controllers.

## Palette (2 Core + 1 Primary Accent + 1 Functional Highlight)
- **Deep Space Base (Core 1):** Radial `#1B3B78` -> `#0B2447` -> `#06142A` (dark by product purpose: living-room TV / shared screen readability without glare).
- **Console Surfaces (Core 2):** `#19376D` (card), `#11274E` (recessed dock/input), `#7B96DC` (WCAG 1.4.11 non-text border).
- **Primary Action Accent (Matte Emerald):** Solid `#22C55E` (hover `#34D399`) with `#052012` ink (`7.54:1`–`8.94:1` contrast) and a crisp `2px` dark-emerald bottom lip (`#14532D`) — zero candy gradients, zero outer glow.
- **Focus & Confirm Highlight (Matte Sky):** Solid `#A5D7E8` (hover `#BDE4F2`) with `#071A34` ink (`11.18:1`–`12.88:1` contrast) for remote `OK` confirmation and active focus selection.
- **Secondary Action (Matte Console Surface):** Solid `#1D3564` (hover `#274580`) with `#F4F8FB` ink (`11.27:1` contrast) and `1px solid #5B79BD` border — quiet hierarchy so only the single primary CTA pops.
- **Text:** Primary `#F4F8FB` (`10.8:1`+), Secondary `#9BB2D6` (`5.38:1`+ on cards).

## Typography & Motif
- **Typeface:** Clean geometric sans (`Plus Jakarta Sans` / `Inter` / system UI sans) chosen for rapid living-room TV legibility from 2–3 meters away; tabular numerals for timers and scores.
- **Identity Motif:** Orbital ring geometry and tactile console D-Pad hardware cues repeated consistently across the TV preview, featured game emblem, and mobile 4-way remote housing.
- **Motion (Dial 1):** Hover/active press feedback and purposeful game state transitions only; zero endless pulsing loops, full `prefers-reduced-motion` support.
