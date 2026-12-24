# Project memory

## Product intent & audience

- "Nuestro Wrapped": a personal, gift-like web experience (Spotify-Wrapped style) for a single specific recipient — photos, songs, moments, voice note, video, and an original letter. Not a multi-user creation platform.
- Two access modes: a public gift viewer at `/` (opens the gift directly, no login, no create options) and a hidden editor at `/crear` reachable only by typing the URL — unlinked from all menus, buttons, and UI text.
- Multiple wraps/screens exist; wrap 3 is "Cordón de tres dobleces" and is the only one with the braided rope border. Screens include a title, a "voto" (verse), decorative elements, songs, letter, etc.
- Gift content (photos, audio, video, letter) is stored in the project database (Lovable Cloud), keyed by share link — not in the repo. The viewer reads from that DB; no localStorage or preview session used for opening the gift.

## Brand personality & voice

## Visual design & UX direction

- Decorative slide-based experience with distinct screen kinds: `cord` (framed intro with knot ornament and verse), `songs` (up to 6 songs with playback from a start second), `letter` (closing with letter text, voice-note player, video, and final button).
- Cordón frame aesthetic is code-drawn: three braided strands (rosa, dorada, vino) forming a rounded frame with soft, loose, organic waves; small discreet knots where strands cross at the four corners; large central three-strand knot ornament; corner lilies. No hard shadow, slightly translucent rope styling.
- Frame code lives in `src/components/brand.tsx`, wired into the `cord` screen in `src/components/experience.tsx`; frame styles in `src/styles.css`. Old platform image (`cord-frame.asset.json`) is no longer rendered but kept in the project.
- Corner lilies: on mobile, slightly enlarged and pushed outward toward corners so only inner profile shows — no clipping, no overlap. Adjustments in the mobile media-query block of `src/styles.css`. Lilies must be preserved on all wraps.

## Decisions, constraints & rationale

- Hard constraint: never delete or modify the original photos, figures, moments, audio, video, or the original letter. Edits are code/structure only. Songs, Modo Rojo additions, and gift content untouched; never add a 7th song.
- Braided rope border renders only on wrap 3; no other wrap/screen.
- Public-facing creation UX removed (user request): `/` is gift-only; create button, login screen, and `/crear` redirects eliminated from public navigation. Editor kept as hidden/local mode for the owner only.
- Solution replaced the platform-hosted frame image with a code-drawn border because the image asset can't be edited directly. Lilies kept as-is (untouched per request).
- Platform asset references (`cord-knot.asset.json`, `memory.asset.json`, formerly `cord-frame.asset.json`) use a Lovable-only path prefix (`/__l5e/assets-v1/...`); they render inside the platform but break outside it.
- Song schema/limits (max 6; title, artist, cover, start second, note) and default letter text are in `src/lib/wrapped.ts`.
- Dependency install: standard installer fails on this lockfile; use the project's original package manager. Project compiles and passes 18 tests after changes.
- Decorative mobile refinements done in styles only (`src/styles.css` media queries), components untouched.

## Open questions & assumptions

- Whether decorative platform assets should be replaced with repo-local assets is unaddressed — knot ornament and memory assets still rely on platform paths.
- Old `cord-frame.asset.json` kept as fallback; user may want it removed later.
- User has not yet given feedback on the braided border look (looseness, knot placement, colors) or the mobile lily adjustments.
- Hidden editor at `/crear` is URL-only access with no auth; user hasn't requested protection, but unauthorized visitors typing the URL could reach it — whether that matters is unconfirmed.