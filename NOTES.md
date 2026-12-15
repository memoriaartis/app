# Decisions log

Sébastien asked for decisions to be made and written down here rather than waiting.
Times are Europe/Zurich.

## 5 Dec 2026

- **Repo**: private `sebastienbarbier/memoriaartis`, default gh identity.
- **Stack**: Vite, React 19, TypeScript, `@shellui/sdk` 0.10.1. Shell built by `shellui build`
  into `dist/web`, app built by Vite into `dist/web/app` (base `/app/`). Hash routes match the
  nav paths, so a shell URL `/professionnels/<id>` opens the iframe at `#/professionnels/<id>`.
- **Auth**: direct Supabase third-party auth is not possible yet (no `sub`, no `role`, no OIDC
  discovery on the EU issuer). Fallback: edge function `archive` verifies the Shellui token
  (JWKS, issuer, audience, exp, `company_id` 6) and reads as `authenticated` with the Shellui
  claims, so RLS decides. Details in DEMO.md.
- **Who sees the demo**: grant `company:6` in `archive_collection_external_members`, so any
  Memoria Artis member sees it whatever the sign-in method. No per-user rows to maintain.
- **Migration**: one lean, additive migration (`shellui_readers`): a members table, a
  SECURITY DEFINER helper, and one extra SELECT policy per archive table. No existing policy
  or table changed. `professional_contacts` and internal tables excluded.
- **Seed**: idempotent generator (`supabase/seed/gen_seed.py`), fixed uuid5 ids, deletes and
  reinserts only the DEMO collection. Romandie towns at commune precision, no addresses, no
  real contacts. Every person is fictional and says so in the biography.
- **Login**: `oauth` (github) plus `magic_link`. Company 6 has no GitHub OAuth app yet
  (`identity_list_oauth_social_apps` returned none). The live login page still shows Continue
  with GitHub; that button will not complete a sign-in until an OAuth app is added. Use the
  email magic link. GitHub OAuth app callback URL:
  `https://id.eu.shellui.com/api/v1/oauth/callback`.
- **Theme**: `themes/memoriaartis.json` from memoriaartis.ch (`site.css` tokens: paper
  `#f2eee5`, ink `#242823`, accent `#35434c`, stone `#e8e2d8`, line `#cdc7bc`), Manrope body,
  Newsreader headings, fonts self-hosted. The app follows the shell light or dark mode.
- **Media**: brand photos copied into `public/brand/images` with sources in
  `public/brand/SOURCES.md`. Videos are Wikimedia Commons CC BY-SA 4.0, streamed from
  upload.wikimedia.org and credited under the player.
- **CSP**: the shell CSP gets `connect-src` for the Supabase project through config. It has no
  media option, so `scripts/media-csp.mjs` adds `media-src 'self' https://upload.wikimedia.org`
  to `dist/web/_headers` after the build.
- **Map**: Leaflet with OSM tiles and visible attribution, slightly desaturated to match the
  paper theme, trade filter, profile card on marker click. Markers sharing a town are offset.
- **Graph**: hand-written SVG force layout (no extra dependency), deterministic so it looks
  the same at every demo.
- **Search**: client side, accent-insensitive, ranked (people and know-how first), with facets.
- **Data loading**: one request, cached 5 minutes in sessionStorage so moving between nav
  entries (separate iframes) stays instant.
- **Hosting**: `shellui deploy` with the saved CLI session. First attempt (5 Dec, about 18:00)
  returned HTTP 403 "Company does not have hosting access". `GET /hosting/v1/access` for
  company 6 says `status: none`. Hosting access is a waitlist: a company owner requests it
  (`POST /hosting/v1/access/request`) and Shellui staff approve it. Not requested yet; waiting
  for Sébastien's go.

- **Hosting approval** (5 Dec, 18:40): access request for company 6 is pending (note attached). Running the
  `approve_hosting_access 6` management command in the EU hosting-service container was attempted through the
  Coolify application exec API, which answered 404: the instance runs Coolify 4.7.10 and the exec endpoint needs
  4.8.0 or later (and a `terminal`-only token). No SSH key on the box. Waiting for a staff approval path.
- **Polish round 1**: lazy-loaded pages (the map library only loads on the map), eager hero image, pin hover no longer
  displaces markers, soft page transition (disabled with reduced motion).

- **Local e2e (5 Dec, evening):** `npm run dev` with a real Shellui CLI token against the live
  `archive` function: every nav page and detail (including a playable CC video with transcript
  and annotations) loaded data, no console errors. Production `vite preview` at `/app/` shows
  "Connexion requise" without a shell token, fonts return 200, no console errors.
  Fixes from that pass: search now keeps `?q=` on deep links; font files are bundled under `/app/`.

## 6 Dec 2026

- **Hosting approved**: Sébastien ran `python manage.py approve_hosting_access 6` in the EU
  hosting container at 08:05 Europe/Zurich. Company 6 access is `approved`.
- **Live preview**: slug `c7rme6i6x6m5`, https://c7rme6i6x6m5.eu.shellui.app/, first deploy at
  08:07, redeploy at 08:09 after adding `static/favicon.svg` (the shell requested `/favicon.svg`
  and that 404 showed up as a console error). Expires 13 Dec 2026, 08:09 Europe/Zurich (UTC+1)
  unless redeployed. `hosting.slug` is in `shellui.config.json`.
- **Verification**: `/`, `/login`, `/app/`, config, theme fonts, brand assets and `/app/` JS/CSS
  all return 200. Unauthenticated visits redirect to `/login?next=/carte`. Magic-link form is
  visible (email field + Send magic link). Archive function CORS is `Access-Control-Allow-Origin: *`,
  so no origin allowlist change was needed. After the favicon redeploy, a headless Chromium pass
  found no console errors and no failed same-origin requests.
- **Sign-in for the demo**: magic link only. GitHub is still not configured.

- **Login photograph**: the Shellui login view keeps the panel image in a left column and hides the brand on desktop. A same-origin `panelUrl` (`/login-panel.html`) plus theme CSS (`/themes/memoriaartis/login.css`) make the photograph cover the whole viewport, including mobile, and place the official wordmark (logo.png plus "Memoria Artis" in Newsreader, inverted on the photo, as on memoriaartis.ch) at the top left. The form sits on a frosted card so it stays readable. memoriaartis.ch does not publish an SVG logo; the official file is `assets/brand/logo.png` (256px, already in `static/brand/logo.png`).
- **Map tiles**: `tile.openstreetmap.org` blocked the preview (tile usage policy). The Carte page now uses MapLibre GL JS with the OpenFreeMap Positron style (`https://tiles.openfreemap.org/styles/positron`). No account and no API key. Attribution comes from the style (OpenFreeMap, © OpenMapTiles, data from OpenStreetMap). CSP `connect-src` includes `https://tiles.openfreemap.org`. Leaflet was removed.


## 6 Dec 2026, visit the workshop (prototype)

- **Feature**: a "Visiter l'atelier" button on the profile page and on the map card opens a full-screen 3D Gaussian splat viewer (orbit, fly with ZQSD or WASD, pinch zoom, loading bar, close button, Escape, WebGL 2 fallback message). Each workshop is also a resource of type `visite_3d` (label "Visite 3D"), linked to its professional and to that person's session, so the resources list, session page, search and profile agree.
- **Mock, no database change**: `src/workshops.ts` holds the list. `professionalId` is the existing seed id (uuid5 of `pro:<key>`). `withWorkshops()` adds the resource rows when the professional exists. TODO: replace with a `workshop_capture_url` field or a resource file once the schema allows it.
- **Workshops**: Claire Gaillard (menuiserie, Bulle) via the official SuperSplat player iframe, because that scene is not downloadable; Inès Barras (céramique, Carouge) self-hosted.
- **Viewer**: PlayCanvas engine 2.24.3 plus its `CameraControls` script (the SuperSplat engine), lazy-loaded chunk of about 570 kB gzip, nothing added to the initial bundle. It reads SOG (`meta.json`) and compressed or plain PLY, which is what SuperSplat exports, so a capture edited in SuperSplat drops in as `public/workshops/<name>/` plus one entry in `workshops.ts`. SuperSplat-exported scenes are stored upside down, hence the 180 degree roll.
- **Captures**: "Ceramic Studio" by victorsaliba, CC BY-NC 4.0 (non-commercial, demo only), copied unchanged to `public/workshops/atelier-ceramique/` (19 MB, see CREDITS.txt there). "woodworking shop" by crocro has no published reuse license, so it is only shown through superspl.at's own player. Credits and license are shown in the viewer.
- **Hosting limit**: the hosting upload cap is `HOSTING_MAX_UPLOAD_BYTES` (default 100 MB, compressed archive). This build is about 36 MB.

## 6 Dec 2026, English

- **Languages**: French kept as is; English added with lean dictionaries (`src/ui-strings.ts`,
  `src/labels.ts`) and a frontend overlay for seed content (`src/content-en.ts`, `localizeTables`
  in the archive provider). No i18next, no database change.
- **Choice**: `memoriaartis.lang` in localStorage, otherwise the browser language (English if not
  French). A FR/EN switch sits in the demo banner. `shellui.config.json` lists `["en", "fr"]` so
  the shell login shows a language control. Nav labels are bilingual. Nav items have
  `canUpdateSettings: true` so the in-app switcher can update the shell language.
- **Coverage**: chrome, login (shell copy), navigation, map, profiles, sessions and resources,
  workshop visits, empty and error states. High-visibility seed fields and the five-minute demo
  path (Odile, basket video and transcript, Tremper l'osier / Monter le fond) have English.
  Remaining French is mostly longer know-how bodies, step descriptions, relationship
  justifications and practice-source notes for other trades.

