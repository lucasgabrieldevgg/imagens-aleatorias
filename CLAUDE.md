# Janela (imagens-aleatorias) — design rules

Identity: a museum plaque, not a glass dashboard. Warm charcoal `#171310`,
paper `#f3ead9`, solid amber `#e0a526`. Display type: Instrument Serif.
The logo is the window mark in `logo.svg` (SVG only, never an emoji icon).

Rules:
1. Solid surfaces only — no purple/blue gradients, no glassmorphism
   (`backdrop-filter`), no vignette overlays.
2. Every photo keeps its visible attribution (author, year, license)
   linking to the Commons page. Never hide or truncate the credit line.
3. UI language stays pt-BR (local audience); README is English-first.
4. Motion is purposeful (caption rise, card reveal via
   IntersectionObserver) and respects `prefers-reduced-motion`.
5. Functionality is frozen during visual work: ids, modes and the
   Commons queries do not change in a redesign commit.
