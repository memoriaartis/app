import shellui from '@shellui/sdk';
import { withWorkshops } from './workshops';

export type Row = Record<string, any>;
export type Tables = Record<string, Row[]>;

const ARCHIVE_URL =
  import.meta.env.VITE_ARCHIVE_URL ?? 'https://gphvlirxronwxbgscyap.supabase.co/functions/v1/archive';

export function currentToken(): string | null {
  const s: any = shellui.initialSettings;
  // Dev builds only: lets a local headless check inject a token. Stripped from production builds.
  if (import.meta.env.DEV && (window as any).__MA_TEST_TOKEN__) return (window as any).__MA_TEST_TOKEN__;
  return (s && s.accessToken) || null;
}

export class ArchiveError extends Error {
  constructor(public code: string, message: string, public status?: number) {
    super(message);
  }
}

/** Waits for the shell to hand over an access token (it arrives with the settings). */
async function waitForToken(timeoutMs = 8000): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const t = currentToken();
    if (t) return t;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new ArchiveError('no_token', "Le shell n'a pas transmis de jeton de session.");
}

async function get(token: string): Promise<Response> {
  try {
    return await fetch(ARCHIVE_URL, { headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new ArchiveError('network', "Impossible de joindre l'archive. Vérifiez la connexion.");
  }
}

export async function fetchArchive(): Promise<Tables> {
  const token = await waitForToken();
  let res = await get(token);
  if (res.status === 401) {
    // The shell refreshes expired sessions and pushes new settings; give it a moment.
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const fresh = currentToken();
      if (fresh && fresh !== token) {
        res = await get(fresh);
        break;
      }
    }
  }
  if (res.status === 401) throw new ArchiveError('invalid_token', 'Session expirée ou jeton refusé. Rechargez la page ou reconnectez-vous.');
  if (res.status === 403) throw new ArchiveError('wrong_company', "Ce compte n'appartient pas au projet Memoria Artis.");
  if (!res.ok) throw new ArchiveError('server', `L'archive a répondu avec une erreur (${res.status}). Réessayez dans un instant.`, res.status);
  const body = await res.json();
  return body.data as Tables;
}

/** Indexed view of the archive, built once. */
export type Archive = ReturnType<typeof buildArchive>;

const by = (rows: Row[], key = 'id') => new Map(rows.map((r) => [r[key], r]));
const group = (rows: Row[], key: string) => {
  const m = new Map<string, Row[]>();
  for (const r of rows) {
    const k = r[key];
    if (k == null) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(r);
  }
  return m;
};

const NUMERIC = ['start_ms', 'end_ms', 'duration_ms', 'size_bytes', 'start_page', 'end_page', 'page_count', 'position', 'latitude', 'longitude', 'version_number'];

export function buildArchive(raw: Tables) {
  // Postgres bigint and numeric columns arrive as strings.
  const t: Tables = {};
  for (const [name, rows] of Object.entries(raw)) {
    t[name] = rows.map((r) => {
      const o = { ...r };
      for (const k of NUMERIC) if (typeof o[k] === 'string' && o[k] !== '') o[k] = Number(o[k]);
      return o;
    });
  }
  Object.assign(t, withWorkshops(t));
  const tb = (n: string) => t[n] ?? [];
  const pos = (a: Row, b: Row) => (a.position ?? 0) - (b.position ?? 0);
  const a = {
    raw: t,
    segBySource: group(tb('transcript_segments'), 'source_passage_id'),
    collection: tb('archive_collections')[0] ?? null,
    trades: by(tb('trades')),
    orgs: by(tb('organizations')),
    locations: by(tb('locations')),
    pros: by(tb('professionals')),
    prodRes: by(tb('production_resources')),
    knowHow: by(tb('know_how')),
    steps: by(tb('know_how_steps')),
    sessions: by(tb('collection_sessions')),
    resources: by(tb('resources')),
    files: by(tb('files')),
    passages: by(tb('source_passages')),
    transcripts: by(tb('transcripts')),
    segments: by(tb('transcript_segments')),
    annotations: by(tb('annotations')),
    practices: by(tb('documented_practices')),
    practiceSteps: by(tb('practice_steps')),
    agreements: by(tb('agreements')),
    rights: tb('resource_rights'),
    translations: tb('translations'),
    // relations
    tradeChildren: group(tb('trades'), 'parent_id'),
    proTrades: group(tb('professional_trades'), 'professional_id'),
    tradePros: group(tb('professional_trades'), 'trade_id'),
    proAff: group(tb('professional_affiliations'), 'professional_id'),
    proKh: group(tb('professional_know_how'), 'professional_id'),
    khPros: group(tb('professional_know_how'), 'know_how_id'),
    khSteps: group([...tb('know_how_steps')].sort(pos), 'know_how_id'),
    khTrades: group(tb('know_how_trades'), 'know_how_id'),
    tradeKh: group(tb('know_how_trades'), 'trade_id'),
    relsFrom: group(tb('know_how_relationships'), 'know_how_id'),
    relsTo: group(tb('know_how_relationships'), 'target_know_how_id'),
    rels: tb('know_how_relationships'),
    khTools: group(tb('know_how_production_resources'), 'know_how_id'),
    stepUses: group(tb('step_know_how'), 'know_how_step_id'),
    sessionPros: group(tb('collection_session_professionals'), 'collection_session_id'),
    proSessions: group(tb('collection_session_professionals'), 'professional_id'),
    sessionRes: group(tb('resources'), 'collection_session_id'),
    resFiles: group(tb('files'), 'resource_id'),
    fileCopies: group(tb('file_copies'), 'file_id'),
    resKh: group(tb('resource_know_how'), 'resource_id'),
    khRes: group(tb('resource_know_how'), 'know_how_id'),
    resPros: group(tb('resource_professionals'), 'resource_id'),
    proRes: group(tb('resource_professionals'), 'professional_id'),
    resTools: group(tb('resource_production_resources'), 'resource_id'),
    filePassages: group(tb('source_passages'), 'file_id'),
    fileTranscripts: group(tb('transcripts'), 'source_file_id'),
    trSegments: group([...tb('transcript_segments')].sort(pos), 'transcript_id'),
    passageAnn: group(tb('annotations'), 'source_passage_id'),
    khAnn: group(tb('annotations'), 'know_how_id'),
    proAnn: group(tb('annotations'), 'professional_id'),
    proPractices: group(tb('documented_practices'), 'professional_id'),
    khPractices: group(tb('documented_practices'), 'know_how_id'),
    practiceStepsBy: group([...tb('practice_steps')].sort(pos), 'practice_id'),
    practiceSources: group(tb('practice_sources'), 'practice_id'),
    resRights: group(tb('resource_rights'), 'resource_id'),
    agRights: group(tb('resource_rights'), 'agreement_id'),
    proAgreements: group(tb('agreements'), 'professional_id'),
  };
  return a;
}

/** The resource a source passage belongs to (passage -> file -> resource). */
export function passageResource(a: Archive, passageId: string): Row | null {
  const p = a.passages.get(passageId);
  if (!p) return null;
  const f = a.files.get(p.file_id);
  return f ? a.resources.get(f.resource_id) ?? null : null;
}

/** Playable media URLs for a resource (consultation copies). */
export function mediaSources(a: Archive, resourceId: string): string[] {
  const urls: string[] = [];
  for (const f of a.resFiles.get(resourceId) ?? []) {
    for (const c of a.fileCopies.get(f.id) ?? []) {
      if (c.storage_location && /^https:\/\//.test(c.storage_location)) urls.push(c.storage_location);
    }
  }
  return urls;
}

export function mediaCredit(a: Archive, resourceId: string): string | null {
  for (const f of a.resFiles.get(resourceId) ?? []) {
    if (f.version_role === 'consultation' && f.notes) return f.notes;
  }
  return null;
}

export function originalFile(a: Archive, resourceId: string): Row | null {
  return (a.resFiles.get(resourceId) ?? []).find((f) => f.version_role === 'original') ?? null;
}

/** Trade ancestry, root first. */
export function tradePath(a: Archive, tradeId: string): Row[] {
  const out: Row[] = [];
  let cur = a.trades.get(tradeId);
  let guard = 0;
  while (cur && guard++ < 10) {
    out.unshift(cur);
    cur = cur.parent_id ? a.trades.get(cur.parent_id) : undefined;
  }
  return out;
}
