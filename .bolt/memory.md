# Project memory

## Product intent & audience

- "Nuestro Wrapped": a personal, gift-like web experience (Spotify-Wrapped style) where someone creates and shares a sentimental recap for a specific person — photos, songs, moments, voice note, video, and an original letter.
- Two sides: a creation flow (`src/routes/crear.tsx`, multi-step editor) and a viewer/experience flow (`src/routes/index.tsx` → `src/components/experience.tsx`), with real gift content (photos, audio, video, letter) stored in a database, keyed by a share link — not in the repo.
- Multiple wraps/screens exist; wrap 3 is "Cordón de tres dobleces" and is the only one with the braided rope border. Screens include a title, a "voto" (verse), decorative elements, songs, letter, etc.

## Brand personality & voice

## Visual design & UX direction

- Decorative slide-based experience with distinct screen kinds: `cord` (framed intro with knot ornament and verse), `songs` (up to 6 songs with playback from a start second), `letter` (closing with letter text, voice-note player, video, and final button).
- Cordón frame aesthetic now code-drawn rather than image-based: three braided strands (rosa, dorada, vino) forming a rounded frame with soft, loose, organic waves; small discreet knots where strands cross at the four corners; large central three-strand knot ornament kept; corner lilies kept. No hard shadow, slightly translucent rope styling.
- The code-drawn frame lives in `src/components/brand.tsx` and is wired into the `cord` screen in `src/components/experience.tsx`; frame styles in `src/styles.css`. The old platform image (`cord-frame.asset.json`) is no longer rendered but intentionally kept in the project.
- Corner lilies: on mobile, they are slightly enlarged and pushed outward toward the corners so only their inner profile shows — no clipping issues, no overlap with text, photos, or figures. Adjustments live in the mobile media-query block in `src/styles.css`.

## Decisions, constraints & rationale

- Hard constraint from user: never delete or modify the original photos, figures, moments, audio, video, or the original letter. Edits are code/structure only. Songs, Modo Rojo additions, and gift content must remain untouched; never add a 7th song.
- Braided rope border must render only on wrap 3; other wraps/screens must not have it.
- User scoped a redesign to the Cordón border only; the solution replaced the platform-hosted frame image with a code-drawn border because the image asset can't be edited directly.
- Platform asset references (`cord-knot.asset.json`, `memory.asset.json`, and formerly `cord-frame.asset.json`) use a Lovable-only path prefix (`/__l5e/assets-v1/...`); they render inside the platform but break outside it.
- Song schema/data limits (max 6 songs; title, artist, cover, start second, note) are defined in `src/lib/wrapped.ts` (`songPick`, `maxSongs`); default letter text is in the same file (`letter` constant).
- Dependency install: the standard installer fails on this project's lockfile format; the correct original package manager must be used. After install, the project compiles and passes 18 tests.
- Decorative mobile refinements (e.g., lily sizing/positioning) are done in styles only (`src/styles.css` media queries), keeping components untouched.

## Open questions & assumptions

- Whether decorative platform assets should ever be replaced with repo-local assets is unaddressed — the cord frame already moved to code; the knot ornament and memory assets still rely on platform paths.
- Old `cord-frame.asset.json` kept as a fallback; user may want it removed later.
- User has not yet given feedback on the new braided border look (looseness, knot placement, colors).
- User has not yet confirmed the mobile lily adjustments look right (size, outward offset, no overlap).