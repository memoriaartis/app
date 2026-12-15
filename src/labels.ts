import { getLang, tn } from './i18n';

type Pair = { fr: string; en: string };
export const L: Record<string, Record<string, Pair>> = {
  activity: {
    en_activite: { fr: 'En activité', en: 'Active' },
    retraite: { fr: 'À la retraite', en: 'Retired' },
    cessation: { fr: 'Activité cessée', en: 'Activity ended' },
    inconnu: { fr: 'Statut inconnu', en: 'Status unknown' },
  },
  recordType: {
    savoir_faire: { fr: 'Savoir-faire', en: 'Know-how' },
    competence: { fr: 'Compétence', en: 'Skill' },
    geste: { fr: 'Geste', en: 'Gesture' },
    connaissance: { fr: 'Connaissance', en: 'Knowledge' },
    processus: { fr: 'Processus', en: 'Process' },
  },
  docStatus: {
    a_documenter: { fr: 'À documenter', en: 'To document' },
    en_cours: { fr: 'En cours', en: 'In progress' },
    a_verifier: { fr: 'À vérifier', en: 'Needs a check' },
    valide: { fr: 'Validé', en: 'Validated' },
  },
  relType: {
    prerequis: { fr: 'Prérequis', en: 'Prerequisite' },
    associe: { fr: 'Associé', en: 'Associated' },
    variante_de: { fr: 'Variante de', en: 'Variant of' },
    partie_de: { fr: 'Partie de', en: 'Part of' },
  },
  statement: {
    observation: { fr: 'Observation', en: 'Observation' },
    propos_professionnel: { fr: 'Parole du professionnel', en: "The professional's words" },
    interpretation: { fr: 'Interprétation', en: 'Interpretation' },
  },
  category: {
    geste: { fr: 'Geste', en: 'Gesture' },
    contexte: { fr: 'Contexte', en: 'Context' },
    decision: { fr: 'Décision', en: 'Decision' },
    raison: { fr: 'Raison', en: 'Reason' },
    sensation: { fr: 'Sensation', en: 'Sensation' },
    contrainte: { fr: 'Contrainte', en: 'Constraint' },
    adaptation: { fr: 'Adaptation', en: 'Adaptation' },
    erreur: { fr: 'Erreur', en: 'Error' },
    correction: { fr: 'Correction', en: 'Correction' },
    resultat: { fr: 'Résultat', en: 'Result' },
    autre: { fr: 'Autre', en: 'Other' },
  },
  validation: {
    brouillon: { fr: 'Brouillon', en: 'Draft' },
    a_verifier: { fr: 'À vérifier', en: 'Needs a check' },
    valide: { fr: 'Validé', en: 'Validated' },
  },
  resType: {
    video: { fr: 'Vidéo', en: 'Video' },
    audio: { fr: 'Audio', en: 'Audio' },
    photo: { fr: 'Photos', en: 'Photos' },
    document: { fr: 'Document', en: 'Document' },
    transcription: { fr: 'Transcription', en: 'Transcript' },
    visite_3d: { fr: 'Visite 3D', en: '3D visit' },
    autre: { fr: 'Autre', en: 'Other' },
  },
  level: {
    source: { fr: 'Source conservée', en: 'Preserved source' },
    connaissance: { fr: 'Connaissance structurée', en: 'Structured knowledge' },
    restitution: { fr: 'Restitution', en: 'Restitution' },
  },
  resStatus: {
    a_traiter: { fr: 'À traiter', en: 'To process' },
    en_cours: { fr: 'En cours', en: 'In progress' },
    a_verifier: { fr: 'À vérifier', en: 'Needs a check' },
    valide: { fr: 'Validée', en: 'Validated' },
    archive: { fr: 'Archivée', en: 'Archived' },
  },
  agStatus: {
    brouillon: { fr: 'Brouillon', en: 'Draft' },
    signe: { fr: 'Signé', en: 'Signed' },
    revoque: { fr: 'Révoqué', en: 'Revoked' },
    expire: { fr: 'Expiré', en: 'Expired' },
  },
  usage: {
    conservation: { fr: 'Conservation', en: 'Preservation' },
    consultation: { fr: 'Consultation', en: 'Consultation' },
    diffusion: { fr: 'Diffusion', en: 'Distribution' },
    reutilisation: { fr: 'Réutilisation', en: 'Reuse' },
    ia_transmission_interne: { fr: 'IA de transmission interne', en: 'Internal teaching AI' },
    entrainement_ia_externe: { fr: 'Entraînement IA externe', en: 'External AI training' },
  },
  decision: {
    autorise: { fr: 'Autorisé', en: 'Allowed' },
    interdit: { fr: 'Interdit', en: 'Refused' },
    en_attente: { fr: 'En attente', en: 'Pending' },
  },
  prodType: {
    outil: { fr: 'Outil', en: 'Tool' },
    machine: { fr: 'Machine', en: 'Machine' },
    matiere: { fr: 'Matière', en: 'Material' },
    consommable: { fr: 'Consommable', en: 'Consumable' },
    autre: { fr: 'Autre', en: 'Other' },
  },
  pkh: {
    pratique: { fr: 'Pratique', en: 'Practises' },
    transmet: { fr: 'Transmet', en: 'Transmits' },
    apprend: { fr: 'Apprend', en: 'Learns' },
    a_confirmer: { fr: 'À confirmer', en: 'To confirm' },
  },
  method: {
    humaine: { fr: 'Transcription humaine', en: 'Human transcript' },
    automatique: { fr: 'Transcription automatique', en: 'Automatic transcript' },
    automatique_corrigee: { fr: 'Automatique, corrigée', en: 'Automatic, corrected' },
  },
  resRole: {
    personne_documentee: { fr: 'Personne documentée', en: 'Person documented' },
    auteur: { fr: 'Auteur', en: 'Author' },
    intervieweur: { fr: 'Intervieweur', en: 'Interviewer' },
    contributeur: { fr: 'Contributeur', en: 'Contributor' },
    ayant_droit: { fr: 'Ayant droit', en: 'Rights holder' },
  },
  sourceType: {
    passage: { fr: 'Passage', en: 'Passage' },
    transcription: { fr: 'Transcription', en: 'Transcript' },
    annotation: { fr: 'Annotation', en: 'Annotation' },
  },
};

export const lab = (group: string, v: string | null | undefined) => {
  if (!v) return '';
  const row = L[group]?.[v];
  if (!row) return v;
  return row[getLang()] ?? row.fr ?? v;
};

export const tone = (v: string | null | undefined): 'ok' | 'warn' | 'bad' | 'neutral' => {
  if (!v) return 'neutral';
  if (['valide', 'signe', 'autorise', 'en_activite', 'approved', 'archive'].includes(v)) return 'ok';
  if (['a_verifier', 'en_cours', 'en_attente', 'brouillon', 'a_traiter', 'a_documenter', 'in_review', 'draft'].includes(v)) return 'warn';
  if (['interdit', 'revoque', 'expire', 'cessation'].includes(v)) return 'bad';
  return 'neutral';
};

export function fmtDate(d?: string | null, withTime = false) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  const locale = getLang() === 'en' ? 'en-GB' : 'fr-CH';
  return dt.toLocaleDateString(locale, withTime
    ? { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' }
    : { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Zurich' });
}

export function fmtMs(ms?: number | null) {
  if (ms == null) return '';
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** @deprecated use tn() from i18n for new call sites */
export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export const count = (n: number, oneKey: string, manyKey = oneKey + '.many') => tn(n, oneKey, manyKey);
