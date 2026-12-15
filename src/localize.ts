import type { Row, Tables } from './data';
import { getLang, type Lang } from './i18n';
import { PHRASE_EN, FIELD_EN } from './content-en';

const SKIP = new Set([
  'id', 'archive_collection_id', 'code', 'first_name', 'last_name', 'display_name',
  'municipality', 'region', 'country_code', 'speaker_name', 'session_lead',
  'title_language_code', 'metadata_language_code', 'mime_type', 'ingestion_status',
  'date_precision', 'copy_role', 'storage_system', 'tool_version', 'original_filename',
  'language_code', 'field_name', 'review_status', 'locator_type', 'version_role',
  'resource_type', 'record_type', 'activity_status', 'collection_type', 'organization_type',
  'location_precision', 'statement_type', 'category', 'validation_status',
  'documentation_status', 'relationship_type', 'archival_level', 'method', 'decision',
  'usage', 'production_resource_type', 'source_type', 'status', 'issuer', 'subject',
]);

function isIsoDate(v: string) {
  return /^\d{4}-\d{2}-\d{2}/.test(v);
}

/** English for a stored French value, if we have one. */
export function enFor(value: unknown, id?: string, field?: string): string | null {
  if (typeof value !== 'string' || !value) return null;
  if (id && field && FIELD_EN[id]?.[field]) return FIELD_EN[id][field];
  if (PHRASE_EN[value]) return PHRASE_EN[value];
  return null;
}

export function localizeValue(value: unknown, id?: string, field?: string): unknown {
  if (getLang() !== 'en') return value;
  if (typeof value !== 'string') return value;
  const en = enFor(value, id, field);
  return en ?? value;
}

function localizeRow(row: Row, approved: Map<string, string>): Row {
  const id = row.id as string | undefined;
  const out: Row = { ...row };
  for (const [field, value] of Object.entries(row)) {
    if (SKIP.has(field) || field.endsWith('_id') || typeof value !== 'string' || !value || isIsoDate(value)) continue;
    const key = id ? `${id}:${field}` : '';
    const fromTable = key ? approved.get(key) : undefined;
    const en = fromTable ?? enFor(value, id, field);
    if (en) out[field] = en;
  }
  return out;
}

/** Approved English rows from the archive translations table (review_status approved or valide). */
function approvedMap(translations: Row[] | undefined): Map<string, string> {
  const m = new Map<string, string>();
  for (const tr of translations ?? []) {
    if (tr.language_code !== 'en') continue;
    if (tr.review_status && !['approved', 'valide', 'validé'].includes(tr.review_status)) continue;
    const entity = tr.know_how_id || tr.annotation_id || tr.resource_id || tr.professional_id || tr.trade_id;
    if (!entity || !tr.field_name || !tr.translated_text) continue;
    m.set(`${entity}:${tr.field_name}`, tr.translated_text);
  }
  return m;
}

/** Returns a copy of the archive tables with English overlay applied when the active language is English. */
export function localizeTables(raw: Tables, lang: Lang = getLang()): Tables {
  if (lang !== 'en') return raw;
  const approved = approvedMap(raw.translations);
  const out: Tables = {};
  for (const [name, rows] of Object.entries(raw)) {
    if (name === 'translations') {
      out[name] = rows;
      continue;
    }
    out[name] = rows.map((r) => localizeRow(r, approved));
  }
  return out;
}
