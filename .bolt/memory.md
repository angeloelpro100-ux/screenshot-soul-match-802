# Project memory

## Product intent & audience

- "Nuestro Wrapped": a personal, gift-like web experience (Spotify-Wrapped style) where someone creates and shares a sentimental recap for a specific person — photos, songs, moments, voice note, video, and an original letter.
- Two sides: a creation flow (`src/routes/crear.tsx`, multi-step editor) and a viewer/experience flow (`src/routes/index.tsx` → `src/components/experience.tsx`), with real gift content (photos, audio, video, letter) stored in a database, keyed by a share link — not in the repo.

## Brand personality & voice

- Intimate, sentimental, gift-oriented tone in Spanish. Elements have poetic names ("Cordón de tres dobleces", "Volver a sentirlo"). UI copy should stay warm and personal.

## Visual design & UX direction

- Decorative slide-based experience with distinct screen kinds: `cord` (framed intro with knot ornament and verse), `songs` (up to 6 songs with playback from a start second), `letter` (closing with letter text, voice-note player, video, and final button).
- Styling lives in `src/styles.css` via classes like `.cord-slide`, `.cord-frame`, `.cord-knot`, `.cord-title`, `.cord-verse`.

## Decisions, constraints & rationale

- Hard constraint from user: never delete or modify the original photos, figures, moments, audio, video, or the original letter. Edits are code/structure only.
- Platform asset references (`src/assets/cord-frame.asset.json`, `cord-knot.asset.json`, `memory.asset.json`) use a Lovable-only path prefix (`/__l5e/assets-v1/...`); they render inside the platform but break outside it. Known limitation, deliberately left untouched.
- Song schema/data limits (max 6 songs; title, artist, cover, start second, note) are defined in `src/lib/wrapped.ts` (`songPick`, `maxSongs`); default letter text is in the same file (`letter` constant).
- Dependency install: the standard installer fails on this project's lockfile format; the correct original package manager must be used. After install, the project compiles and passes 18 tests.

## Open questions & assumptions

- Assumed "No preview available" was caused by missing dependencies (resolved by installing them); if it recurs, next suspect is platform-hosted media paths.
- Which of the three areas (cord frame, songs, closing) the user wants redesigned next is undecided.
- Whether decorative platform assets should ever be replaced with repo-local assets is unaddressed.