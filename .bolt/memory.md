# Project memory

## Product intent & audience

- "Nuestro Wrapped": a personal, gift-like web experience (Spotify-Wrapped style) for a single specific recipient — photos, songs, moments, voice note, video, and an original letter. Not a multi-user creation platform.
- Two access modes: a public gift viewer at `/` (opens the gift directly, no login, no create options) and a hidden editor at `/crear` reachable only by typing the URL — unlinked from all menus, buttons, and UI text. Route names must not be changed (e.g. `/create` was declined in favor of existing `/crear`).
- Multiple wraps/screens exist; wrap 3 is "Cordón de tres dobleces" and is the only one with the braided rope border. Screens include title, "voto" (verse), decorative elements, songs, letter, etc.
- Gift content (photos, audio, video, letter) is stored in the project database (Lovable Cloud), keyed by share link — not in the repo. The viewer reads from that DB.

## Brand personality & voice

## Visual design & UX direction

- Decorative slide-based experience: `cord` (framed intro with knot ornament and verse), `songs` (up to 6 songs with playback from a start second), `letter` (closing with letter, voice-note player, video, final button).
- Cordón frame aesthetic is code-drawn: three braided strands (rosa, dorada, vino) forming a rounded frame with soft, loose, organic waves; discreet knots at the four corner crossings; large central three-strand knot ornament; corner lilies. No hard shadow, slightly translucent rope styling.
- Frame code lives in `src/components/brand.tsx`, wired into the `cord` screen in `src/components/experience.tsx`; frame styles in `src/styles.css`. Old `cord-frame.asset.json` image is no longer rendered but kept in the project.
- Corner lilies: on mobile, slightly enlarged and pushed outward so only inner profile shows — no clipping, no overlap (mobile media-query block of `src/styles.css`). Lilies must be preserved on all wraps.
- Waiting/empty states use the existing welcome screen (with "Ver un ejemplo") and a lily loading screen.

## Decisions, constraints & rationale

- Hard constraint: never delete or modify original photos, figures, moments, audio, video, or the original letter. Edits are code/structure only. Songs, Modo Rojo additions, and gift content untouched; never add a 7th song.
- Braided rope border renders only on wrap 3.
- Public-facing creation UX removed: `/` is gift-only. Editor kept as hidden local mode for the owner.
- Code-drawn border replaced the platform-hosted frame image (asset can't be edited directly); lilies kept as-is per request.
- Platform asset references (`cord-knot.asset.json`, `memory.asset.json`) use a Lovable-only path prefix (`/__l5e/assets-v1/...`); render inside the platform but break outside it.
- Root route resilience: `/` never shows a blank/error page — DB failure or unpublished gift falls back to the welcome screen; loading shows the lily waiting screen. `public/_redirects` (Cloudflare fallback) verified inside the published build output.
- Editor persistence: editor work is also saved to browser-local storage (texts, photos, songs, voice note, video) alongside normal save, surviving reloads/connection loss. Export/Import JSON buttons (after "Empezar un regalo nuevo") allow full backup/restore and moving between devices; export/import operate on the current browser's editor data only.
- A file-signing helper needed its own DB connection; fixed to match connection usage patterns elsewhere in the file.
- Song schema/limits (max 6; title, artist, cover, start second, note) and default letter text are in `src/lib/wrapped.ts`.
- Dependency install: standard installer fails on this lockfile; use the project's original package manager. Project compiles and passes 18 tests after changes.

## Open questions & assumptions

- Whether decorative platform assets should be replaced with repo-local assets is unaddressed — knot ornament and memory assets still rely on platform paths.
- Old `cord-frame.asset.json` kept as fallback; user may want it removed later.
- User has not yet given feedback on the braided border look (looseness, knot placement, colors), the mobile lily adjustments, or the local editor persistence/JSON export-import flow.
- Hidden editor at `/crear` is URL-only access with no auth; whether protection matters is unconfirmed.