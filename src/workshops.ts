import { getLang } from './i18n';
import type { Row, Tables } from './data';

/**
 * Prototype mock: 3D "visit the workshop" captures. Nothing is stored in the database.
 * TODO: replace with a `workshop_capture_url` (or a resource file of type `visite_3d`) once the schema allows it.
 * `professionalId` is the seed id of an existing professional (uuid5 of "pro:<key>" in supabase/seed/gen_seed.py).
 * Each workshop is also exposed as a resource of that professional (see withWorkshops), so the profile,
 * the map card, the session and the resources list all agree.
 */
export type Capture =
  | { kind: 'splat'; parts: string[]; start?: { position: number[]; target: number[]; fov?: number } }
  | { kind: 'embed'; url: string };

export type Workshop = {
  id: string;
  professionalId: string;
  title: { fr: string; en: string };
  description: { fr: string; en: string };
  date: string;
  capture: Capture;
  credit: { text: { fr: string; en: string }; license: { fr: string; en: string }; licenseUrl: string; url: string };
};

const BASE = import.meta.env.BASE_URL;

export const WORKSHOPS: Workshop[] = [
  {
    id: 'visite-menuiserie-gaillard',
    professionalId: '844c683a-b5a9-5e36-a650-5d28d330ccb6', // Claire Gaillard, menuiserie-ébénisterie, Bulle
    title: { fr: "Visite 3D de l'atelier, Menuiserie de la Sarine", en: "3D visit of the workshop, Sarine joinery" },
    description: { fr: "Capture en splats gaussiens d'un atelier de menuiserie: établi, panneau d'outils et perceuse à colonne. Visite libre à la souris ou au doigt.", en: "A Gaussian splat capture of a joinery workshop: workbench, tool board and a pillar drill. Move freely with a mouse or your finger." },
    date: '2026-12-06',
    // Not downloadable from SuperSplat, so it is shown through the official SuperSplat player.
    capture: { kind: 'embed', url: 'https://superspl.at/s?id=286ffdf1' },
    credit: { text: { fr: '« woodworking shop » par crocro, SuperSplat', en: '"woodworking shop" by crocro, SuperSplat' }, license: { fr: 'Pas de licence de réutilisation publiée, affichée via le lecteur officiel SuperSplat', en: 'No published reuse licence; shown through the official SuperSplat player' }, licenseUrl: 'https://superspl.at/scene/286ffdf1', url: 'https://superspl.at/scene/286ffdf1' },
  },
  {
    id: 'visite-ceramique-barras',
    professionalId: '2a47512d-73b6-5c79-b737-95d825530543', // Inès Barras, céramique, Carouge
    title: { fr: "Visite 3D de l'atelier, Atelier de céramique de Carouge", en: "3D visit of the workshop, Carouge ceramics workshop" },
    description: { fr: "Capture en splats gaussiens d'un atelier de céramique: plan de travail central, étagères d'émaux et fenêtre sur la rue. Visite libre à la souris ou au doigt.", en: "A Gaussian splat capture of a ceramics workshop: central worktop, glaze shelves and a window on the street. Move freely with a mouse or your finger." },
    date: '2026-12-06',
    capture: {
      kind: 'splat',
      parts: ['0_0', '0_1'].map((p) => `${BASE}workshops/atelier-ceramique/${p}/meta.json`),
      start: { position: [2.229, 1.654, -0.153], target: [-3.359, 1.004, -0.286], fov: 65 },
    },
    credit: { text: { fr: '« Ceramic Studio » par victorsaliba, SuperSplat', en: '"Ceramic Studio" by victorsaliba, SuperSplat' }, license: { fr: 'CC BY-NC 4.0', en: 'CC BY-NC 4.0' }, licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/', url: 'https://superspl.at/scene/13b9a601' },
  },
];

export const workshopOfPro = (proId: string) => WORKSHOPS.find((w) => w.professionalId === proId);
export const workshopOfResource = (resId: string) => WORKSHOPS.find((w) => w.id === resId);

/** Adds each workshop as a resource (type visite_3d) linked to its professional and to that person's session. */
export function withWorkshops(t: Tables): Tables {
  const pros = new Set((t.professionals ?? []).map((p) => p.id));
  const resources: Row[] = [];
  const links: Row[] = [];
  for (const w of WORKSHOPS) {
    if (!pros.has(w.professionalId)) continue;
    const session = (t.collection_session_professionals ?? []).find((r) => r.professional_id === w.professionalId);
    resources.push({
      id: w.id, collection_session_id: session?.collection_session_id ?? null, title: w.title[getLang()], description: w.description[getLang()],
      resource_type: 'visite_3d', archival_level: 'source', status: 'a_verifier', source_date: w.date,
      provenance: getLang() === 'en'
        ? `Illustration capture (prototype): ${w.credit.text.en}.`
        : `Capture d'illustration (prototype): ${w.credit.text.fr}.`,
      context: getLang() === 'en'
        ? 'An immersive visit of the workshop, mock data on the interface side.'
        : "Visite immersive de l'atelier, données simulées côté interface.",
    });
    links.push({ resource_id: w.id, professional_id: w.professionalId, role: 'personne_documentee' });
  }
  return { ...t, resources: [...(t.resources ?? []), ...resources], resource_professionals: [...(t.resource_professionals ?? []), ...links] };
}
