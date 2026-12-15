# Memoria Artis, prototype

Prototype of the Memoria Artis archive of craft know-how, built as a Shellui child app.
Shellui handles sign-in, navigation and the theme. The archive lives in Supabase and is read
through one edge function that checks the Shellui token. All data is fictional demo data.

- Demo script and architecture: [DEMO.md](DEMO.md)
- Decisions log: [NOTES.md](NOTES.md)
- Shellui docs: https://shellui.com
- Brand source: https://memoriaartis.ch
- Live preview: https://c7rme6i6x6m5.eu.shellui.app/

## Live preview

The EU Shellui preview is at [https://c7rme6i6x6m5.eu.shellui.app/](https://c7rme6i6x6m5.eu.shellui.app/)
(slug `c7rme6i6x6m5`). It expires on 13 Dec 2026 at 08:09 Europe/Zurich (UTC+1) unless the same
slug is redeployed, which resets the 7-day TTL. Sign in with an email magic link. The login page
also shows Continue with GitHub, but no GitHub OAuth app is configured for company 6 yet, so
that button will not complete a sign-in.


## Language

The app is in French and English. A FR/EN switch sits in the demo banner and is stored in
`localStorage` under `memoriaartis.lang`. On a first visit, the app follows the browser language
(English if the language is not French). When the app runs in the Shellui shell, the switcher
also updates the shell language (sidebar and login). The shell login page has its own language
control because both `en` and `fr` are enabled in `shellui.config.json`.

Most of the demo content has an English overlay in the frontend (trades, bios, session titles,
the basket-making walkthrough, workshop visits). Some longer know-how bodies for other trades,
step descriptions, relationship notes and practice-source notes stay in French until they are
translated. The database is unchanged.

## Run

```bash
npm install
npm run build          # shellui build (shell) + vite build (app in dist/web/app)
npx shellui login      # once, device login for company 6
npm run deploy         # preview on https://<slug>.eu.shellui.app (7-day TTL, reset by each deploy)
npm run start:app      # the app alone on http://localhost:5173 (no session, shows the sign-in hint)
```

## Desktop app (macOS and Windows)

The same app ships as a native macOS and Windows app through Shellui's Tauri 2 support
([docs](https://docs.shellui.com/tauri/)). The generated wrapper lives in `dist/app/` and is not committed.

- Download: the `.dmg` files of the latest [release](https://github.com/sebastienbarbier/memoriaartis/releases)
  (`MemoriaArtis-arm64.dmg` for Apple silicon, `MemoriaArtis-x64.dmg` for Intel). Every push to `main`
  also uploads them as workflow artifacts (Actions, "Desktop build").
- Build locally on a Mac with Rust and the Xcode Command Line Tools: `npm ci && npm run build:app`.
  The dmg is in `dist/app/src-tauri/target/release/bundle/dmg/`.
- Publish a release: push an annotated tag such as `v0.1.2-desktop`.

The build is ad-hoc signed (no Apple Developer account, so it is not notarized). macOS still
warns on the first launch. Drag Memoria Artis from the disk image to Applications, eject the
disk image, then right-click the app, choose Open, and confirm. If macOS still blocks it, run:

```bash
xattr -cr "/Applications/Memoria Artis.app"
```

Then right-click Open again.

Sign-in opens the system browser and returns to the app through the `memoriaartis://` link
(`auth.desktopScheme` in `shellui.config.json`, scheme registered in `tauri.conf.json`). The Shellui admin
must list `memoriaartis` as the desktop redirect scheme of company 6 for sign-in to complete.
`build:app` first builds the app into `static/app/` (generated, gitignored): the Shellui build hook
rebuilds `dist/web/` from `static/`, so the app lands under `/app/` next to the shell.

### Windows

- Download: `MemoriaArtis-x64-setup.exe` (installs for the current user, no admin rights) or
  `MemoriaArtis-x64.msi` from the latest release, or the `MemoriaArtis-x64-windows` workflow artifact.
  The repository is private, so whoever downloads needs read access, or gets the file from you.
- The build is not code signed. SmartScreen shows "Windows protected your PC": More info, then Run anyway.
- It needs WebView2, part of Windows 11 and up-to-date Windows 10. The installer downloads it otherwise.
- Build locally on Windows with Rust (MSVC) and the Visual Studio C++ Build Tools:
  `npm ci && node scripts/patch-shellui-windows.mjs && npm run build:app:win`. The installers are in
  `dist/app/src-tauri/target/release/bundle/nsis/` and `.../msi/`.
- `scripts/patch-shellui-windows.mjs` patches `@shellui/cli` 0.10.1, which cannot start the Tauri CLI on
  Windows. Drop it once a Shellui release fixes that.
- Sign-in uses the same `memoriaartis://` link: the installer registers the scheme and the single-instance
  plugin hands the link to the running app.

## Layout

| Path | What |
| --- | --- |
| `shellui.config.json` | Shell config: company 6, login, desktop scheme, navigation, theme, CSP |
| `tauri.conf.json` | Desktop product name, bundle id, icon (`static/icon.png`) and sign-in scheme |
| `themes/memoriaartis.json` | Shell theme from memoriaartis.ch colors and fonts |
| `src/` | React app (hash routes, one per nav entry). The map uses MapLibre GL and OpenFreeMap (Positron), no API key. |
| `supabase/migrations/` | Lean RLS migration for Shellui readers |
| `supabase/seed/` | Generator and SQL for the `[DEMO]` collection |
| `supabase/functions/archive/` | Edge function: verifies the Shellui token, serves read-only data |

## Credits

- Photos and fonts (Manrope, Newsreader, SIL OFL): memoriaartis.ch, files listed in `public/brand/SOURCES.md`.
- Map tiles: OpenStreetMap contributors (ODbL), shown on the map.
- Illustration videos: Wikimedia Commons, CC BY-SA 4.0, credited under each player.
