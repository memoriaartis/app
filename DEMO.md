# Memoria Artis prototype, demo guide

All people, workshops, quotes and agreements are fictional (`[DEMO]` collection).
Photos come from memoriaartis.ch, videos from Wikimedia Commons (CC BY-SA 4.0).

Live preview: https://c7rme6i6x6m5.eu.shellui.app/
Expires 13 Dec 2026, 08:09 Europe/Zurich (UTC+1), unless the same slug is redeployed.

## 5-minute walkthrough

1. **Sign in (30 s).** Open https://c7rme6i6x6m5.eu.shellui.app/. The Shellui shell shows
   the Memoria Artis theme (paper, ink, slate blue, Newsreader headings) and sends you to
   `/login`, with the official photograph full screen and the Memoria Artis wordmark at the
   top left. Enter your email and choose **Send magic link**, then open the link in the same
   browser. GitHub is listed on the login page but is not configured for company 6 yet; do not
   use that button. Any member of the Memoria Artis Shellui project sees the demo.
2. **Carte (45 s).** The landing view: 14 artisans across Vaud, Geneva, Neuchâtel, Jura,
   Fribourg and Valais, at commune precision, on an OpenFreeMap Positron basemap (MapLibre GL,
   no API key). Filter by trade (try *Horlogerie*), click a marker, then **Voir la fiche complète**.
3. **Professionnel (45 s).** Odile Margot, vannière in Moudon: trades, know-how she practises
   or transmits, her documented practice, her own words quoted with a source chip, sessions,
   resources and agreements. Personal contact details are never shown.
4. **Session and synced player (75 s).** From her sessions, open
   *Vidéo: montage du fond d'un panier rond*. The transcript follows the video, the passage bar
   shows annotated passages, and clicking a line or an annotation seeks the video. Annotations
   are typed: observation, the artisan's words, interpretation, each with its validation status
   and a link back to the know-how step. The rights panel shows what each use allows.
5. **Savoir-faire and graph (45 s).** Click *Tremper l'osier*: objective, steps with sensations
   and common errors, tools, sources, and a mini graph of its links. Open **Graphe** to see all
   22 sheets and 20 links (prerequisite, associated, variant), with the justification of each.
6. **Pratique documentée (30 s).** *Le fond rond selon Odile Margot*: her steps next to the
   reference steps, every step backed by a transcript quote, an annotation or a passage.
   A step without a source is flagged "à vérifier".
7. **Droits (20 s).** Agreements (signed, draft, revoked) and the usage matrix per resource.
   External AI training is a separate usage and stays refused.
8. **Recherche (10 s).** Type *osier* or *trempe*: accent-insensitive search across people,
   trades, sheets, steps, transcripts, annotations, practices and tools.

## Architecture

```
Browser
  Shellui shell (https://c7rme6i6x6m5.eu.shellui.app) sign-in, nav, theme
    iframe /app/ (this React app, @shellui/sdk)        receives the access token
      GET https://gphvlirxronwxbgscyap.supabase.co/functions/v1/archive
          Authorization: Bearer <Shellui EU access token>
Supabase edge function "archive"
  1. verifies the token with the EU JWKS (RS256, iss https://id.eu.shellui.com, aud shellui, exp)
  2. requires company_id = 6 and token_type = access
  3. in one transaction: SET LOCAL ROLE authenticated, request.jwt.claims = Shellui claims
  4. SELECT from a whitelist of archive tables; RLS decides what is visible
Postgres (RLS)
  policy shellui_readers_select on 33 tables:
    archive_collection_id IN (SELECT public.shellui_collection_ids())
  shellui_collection_ids(): collections where archive_collection_external_members has
    (issuer = iss, subject = 'user:<user_id>' or 'company:<company_id>', active)
```

- The app never holds a Supabase key. The function uses the database connection that Supabase
  injects at runtime; nothing secret is in the repo.
- `professional_contacts`, `archive_collection_members`, `storage_roots` and `integrity_checks`
  get no Shellui policy and are not in the function whitelist.
- The DEMO collection grants `company:6`, so every Memoria Artis member, whatever the sign-in
  method (email link or GitHub), can read it. Other companies see nothing.

### JWKS finding

The goal was Supabase third-party auth reading Shellui tokens directly. It does not work today:

- the EU access token has no `sub` and no `role` claim (Supabase needs `role`, and `auth.uid()`
  casts `sub` to a uuid);
- `https://id.eu.shellui.com/.well-known/openid-configuration` returns 404 (only
  `oauth-authorization-server` exists), and Supabase custom OIDC needs the discovery document.

What would make it work: identity-service adds `role: "authenticated"` and the OIDC discovery
document (behind a flag). The RLS policies above already key on `iss`, `user_id` and
`company_id`, so they would work unchanged with direct third-party auth.

### Edge-function fallback

Until then, the `archive` function is the gateway. It verifies the token itself, then hands the
claims to Postgres so RLS stays the single source of truth. It is read-only, sends
`Cache-Control: private, max-age=30` and strips `search_vector`, `user_id` and `full_text`.
Errors: 401 `missing_token` or `invalid_token`, 403 `wrong_company`, 500 `read_failed`.

## Known limitations

- Read-only. No editing, upload or validation workflow yet.
- The app loads the whole demo collection at once (about 300 KB); fine for the demo, not for a
  real archive.
- Videos are public CC illustrations, not recordings of the fictional artisans. Audio and
  document resources have no online copy; their passages are still citable.
- Not built yet, on purpose: rights dashboard, archive health, ask-the-archive, session timeline.
- Language: French and English, with a FR/EN switch in the banner (stored as `memoriaartis.lang`).
  First visit follows the browser (English if not French). The switcher also updates the shell
  language. Some longer know-how bodies, step descriptions and relationship notes for trades
  outside the basket-making walkthrough may still appear in French.
- GitHub sign-in is not configured. Use the email magic link.
