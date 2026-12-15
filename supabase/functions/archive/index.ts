// Memoria Artis archive gateway.
// Verifies a Shellui EU access token against the identity JWKS, then reads the archive as the
// Postgres role `authenticated` with the token claims, so the RLS policies decide what is visible.
// Read only. professional_contacts and the other internal tables are never queried.
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";
import postgres from "npm:postgres@3.4.5";

const ISSUER = Deno.env.get("SHELLUI_ISSUER") ?? "https://id.eu.shellui.com";
const AUDIENCE = Deno.env.get("SHELLUI_AUDIENCE") ?? "shellui";
const COMPANY_ID = Number(Deno.env.get("SHELLUI_COMPANY_ID") ?? "6");
const JWKS = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks.json`), { cacheMaxAge: 15 * 60 * 1000 });

const TABLES = [
  "archive_collections", "trades", "organizations", "locations", "professionals", "professional_trades",
  "professional_affiliations", "professional_know_how", "production_resources", "know_how", "know_how_steps",
  "know_how_trades", "know_how_relationships", "know_how_production_resources", "step_know_how",
  "collection_sessions", "collection_session_professionals", "resources", "files", "file_copies",
  "resource_know_how", "resource_professionals", "resource_production_resources", "source_passages",
  "transcripts", "transcript_segments", "annotations", "documented_practices", "practice_steps",
  "practice_sources", "agreements", "resource_rights", "translations",
];
// Columns never sent to the browser.
const HIDDEN = new Set(["search_vector", "user_id", "full_text"]);

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2, idle_timeout: 20 });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", ...extra } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "GET") return json(405, { error: "method_not_allowed" });

  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return json(401, { error: "missing_token" });

  let claims: Record<string, unknown>;
  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer: ISSUER, audience: AUDIENCE, algorithms: ["RS256"] });
    claims = payload as Record<string, unknown>;
  } catch (_e) {
    return json(401, { error: "invalid_token" });
  }
  if (Number(claims.company_id) !== COMPANY_ID || (claims.token_type && claims.token_type !== "access")) {
    return json(403, { error: "wrong_company" });
  }

  const dbClaims = JSON.stringify({
    iss: claims.iss, user_id: String(claims.user_id ?? ""), company_id: claims.company_id,
    role: "authenticated", sub: `shellui:${claims.user_id ?? ""}`,
  });

  try {
    const data = await sql.begin(async (tx) => {
      await tx`set local role authenticated`;
      await tx`select set_config('request.jwt.claims', ${dbClaims}, true)`;
      const out: Record<string, unknown[]> = {};
      for (const t of TABLES) {
        const rows = await tx.unsafe(`select * from public.${t}`);
        out[t] = rows.map((r: Record<string, unknown>) => {
          for (const k of Object.keys(r)) if (HIDDEN.has(k)) delete r[k];
          return r;
        });
      }
      return out;
    });
    return json(200, { generated_at: new Date().toISOString(), data }, { "Cache-Control": "private, max-age=30" });
  } catch (e) {
    console.error("archive read failed", e instanceof Error ? e.message : e);
    return json(500, { error: "read_failed" });
  }
});
