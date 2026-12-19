# MabarPlay Design Direction (Galaxy Console)

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Identity & Audience
MabarPlay is a local party game console in the browser where a laptop or TV runs the shared screen (`/screen`) and 2 to 8 friends join from their smartphones (`/play`) as 4-way remotes and game controllers.

## Palette (2 Core + 1 Primary Accent + 1 Functional Highlight)
- **Deep Space Base (Core 1):** Radial `#1B3B78` -> `#0B2447` -> `#06142A` (dark by product purpose: living-room TV / shared screen readability without glare).
- **Console Surfaces (Core 2):** `#19376D` (card), `#11274E` (recessed dock/input), `#7B96DC` (WCAG 1.4.11 non-text border).
- **Primary Action Accent (Emerald):** `#4ADE80` -> `#22C55E` with `#062315` bold text (`7.3:1`–`9.5:1` contrast) reserved for primary launch/start CTAs.
- **Focus & Remote Highlight (Sky):** `#A5D7E8` (`7.4:1`+ on surfaces) and `#D6F5FF` -> `#8AD5EE` with `#0B2447` text (`9.4:1`+) for active remote selection and OK confirmation.
- **Secondary Action (Indigo):** `#4E67C2` -> `#3B51A3` with `#FFFFFF` text (`5.19:1`–`7.26:1` contrast across full gradient).
- **Text:** Primary `#F4F8FB` (`10.8:1`+), Secondary `#9BB2D6` (`5.38:1`+ on cards).

## Typography & Motif
- **Typeface:** Clean geometric sans (`Plus Jakarta Sans` / `Inter` / system UI sans) chosen for rapid living-room TV legibility from 2–3 meters away; tabular numerals for timers and scores.
- **Identity Motif:** Orbital ring geometry and tactile console D-Pad hardware cues repeated consistently across the TV preview, featured game emblem, and mobile 4-way remote housing.
- **Motion (Dial 1):** Hover/active press feedback and purposeful game state transitions only; zero endless pulsing loops, full `prefers-reduced-motion` support.
