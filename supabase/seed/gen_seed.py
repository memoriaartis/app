#!/usr/bin/env python3
"""Generate the [DEMO] seed for the Memoria Artis archive. Every person, workshop and statement is fictional.
Output: seed.sql (idempotent: deletes then reinserts only the DEMO collection rows, by cascade-free ordered deletes)."""
import json, uuid, hashlib, os

NS = uuid.UUID("6f1d2a8e-6a11-4c1e-9d0a-6d656d6f6172")
def U(k): return str(uuid.uuid5(NS, k))
AC = U("collection:demo")
ISS = "https://id.eu.shellui.com"
out = []

def lit(v):
    if v is None: return "null"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return str(v)
    if isinstance(v, (dict, list)): return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"
    return "'" + str(v).replace("'", "''") + "'"

def ins(table, rows):
    if not rows: return
    cols = []
    for r in rows:
        for c in r:
            if c not in cols: cols.append(c)
    vals = []
    for r in rows:
        vals.append("(" + ", ".join(lit(r.get(c)) for c in cols) + ")")
    out.append(f"insert into public.{table} ({', '.join(cols)}) values\n  " + ",\n  ".join(vals) + ";")

def A(d): d = dict(d); d["archive_collection_id"] = AC; return d
def sha(k): return hashlib.sha256(k.encode()).hexdigest()

# ---------------------------------------------------------------- collection
ins("archive_collections", [{"id": AC, "code": "DEMO", "title": "[DEMO] Fonds de démonstration Memoria Artis",
    "description": "Données entièrement fictives pour la démonstration du prototype. Aucune personne, aucun atelier et aucun propos ne sont réels.",
    "collection_type": "association"}])
ins("archive_collection_external_members", [{"archive_collection_id": AC, "issuer": ISS, "subject": "company:6", "role": "lecteur"}])

# ---------------------------------------------------------------- trades
TR = {}
def trade(code, name, desc, parent=None):
    TR[code] = U("trade:" + code)
    return A({"id": TR[code], "code": code, "name": name, "description": desc, "parent_id": TR.get(parent) if parent else None})
trades = [
    trade("ART", "Artisanat", "Métiers d'art et métiers manuels documentés par le fonds."),
    trade("IND", "Industrie", "Savoir-faire industriels, documentés à l'initiative des entreprises."),
]
trades += [
    trade("BOIS", "Métiers du bois et des fibres", "Travail du bois, de l'osier et des fibres végétales.", "ART"),
    trade("METAL", "Métiers du métal", "Forge, ferronnerie et petite mécanique.", "ART"),
    trade("TERRE", "Pierre et terre", "Taille de pierre et céramique.", "ART"),
    trade("CUIR", "Cuir et papier", "Sellerie, maroquinerie et reliure.", "ART"),
]
trades += [
    trade("VANN", "Vannerie", "Tressage de l'osier et des fibres en paniers et objets.", "BOIS"),
    trade("TAV", "Tavillonnage", "Couverture de toits et façades en tavillons d'épicéa fendus.", "BOIS"),
    trade("MENU", "Menuiserie-ébénisterie", "Assemblages, mobilier et agencement en bois massif.", "BOIS"),
    trade("TONN", "Tonnellerie", "Fabrication de tonneaux et de foudres en chêne.", "BOIS"),
    trade("LUTH", "Lutherie", "Fabrication et restauration d'instruments à cordes.", "BOIS"),
    trade("FORGE", "Forge et ferronnerie", "Mise en forme du fer à chaud, outillage et ferronnerie d'art.", "METAL"),
    trade("HORL", "Horlogerie", "Assemblage, réglage et terminaison des mouvements.", "IND"),
    trade("GUILL", "Guillochage", "Décor de cadrans et de boîtes au tour à guillocher.", "HORL"),
    trade("DECOL", "Décolletage", "Usinage de pièces de précision sur décolleteuses à cames.", "IND"),
    trade("TAILLE", "Taille de pierre", "Taille et restauration de la pierre de construction.", "TERRE"),
    trade("CERAM", "Céramique", "Tournage, émaillage et cuisson de la terre.", "TERRE"),
    trade("SELL", "Sellerie", "Couture et assemblage du cuir à la main.", "CUIR"),
    trade("REL", "Reliure", "Couture, couvrure et restauration de livres.", "CUIR"),
]
ins("trades", trades)

# ---------------------------------------------------------------- organizations and locations
ORG = {}; LOC = {}
orgs = []; locs = []
def place(key, org_name, org_type, town, region, lat, lon, note=None):
    ORG[key] = U("org:" + key); LOC[key] = U("loc:" + key)
    orgs.append(A({"id": ORG[key], "name": org_name, "organization_type": org_type,
                   "description": "Atelier fictif créé pour la démonstration." if org_type == "atelier" else "Organisation fictive créée pour la démonstration."}))
    locs.append(A({"id": LOC[key], "organization_id": ORG[key], "name": f"{org_name}, {town}", "municipality": town, "region": region,
                   "country_code": "CH", "latitude": lat, "longitude": lon, "location_precision": "commune",
                   "notes": note or "Coordonnées au niveau de la commune. Aucune adresse réelle."}))
place("vann", "Atelier de vannerie des Bruyères", "atelier", "Moudon", "Vaud", 46.6687, 6.7975)
place("tav", "Atelier de tavillons du Pays-d'Enhaut", "atelier", "Château-d'Œx", "Vaud", 46.4747, 7.1316)
place("menu", "Menuiserie de la Sarine", "atelier", "Bulle", "Fribourg", 46.6193, 7.0571)
place("tonn", "Tonnellerie du Rhône", "atelier", "Sion", "Valais", 46.2331, 7.3606)
place("luth", "Atelier de lutherie du Léman", "atelier", "Lausanne", "Vaud", 46.5197, 6.6323)
place("forge", "Forge des Dranses", "atelier", "Martigny", "Valais", 46.1028, 7.0726)
place("horl", "Atelier de réglage de la Vallée", "atelier", "Le Sentier", "Vaud", 46.6078, 6.2343)
place("guill", "Atelier de guillochage des Montagnes", "atelier", "La Chaux-de-Fonds", "Neuchâtel", 47.0999, 6.8259)
place("decol", "Décolletage du Jura (fictif)", "entreprise", "Delémont", "Jura", 47.3649, 7.3445)
place("taille", "Taillerie de la pierre jaune", "atelier", "Neuchâtel", "Neuchâtel", 46.9900, 6.9293)
place("ceram", "Atelier de céramique de Carouge", "atelier", "Carouge", "Genève", 46.1810, 6.1390)
place("sell", "Sellerie des Franches-Montagnes", "atelier", "Saignelégier", "Jura", 47.2561, 6.9970)
place("rel", "Reliure de l'Ajoie", "atelier", "Porrentruy", "Jura", 47.4155, 7.0755)
place("ecole", "École romande des métiers d'art (fictive)", "ecole", "Fribourg", "Fribourg", 46.8065, 7.1620)
place("assoc", "Memoria Artis, antenne de démonstration", "association", "Yverdon-les-Bains", "Vaud", 46.7785, 6.6411)
ins("organizations", orgs); ins("locations", locs)

# ---------------------------------------------------------------- professionals
P = {}
pros = []; ptrades = []; affs = []
def pro(key, first, last, status, trades_, place_, bio, since):
    P[key] = U("pro:" + key)
    pros.append(A({"id": P[key], "first_name": first, "last_name": last, "display_name": f"{first} {last}",
                   "biography": bio + " Personnage fictif.", "activity_status": status}))
    for t in trades_: ptrades.append(A({"professional_id": P[key], "trade_id": TR[t]}))
    affs.append(A({"id": U("aff:" + key), "professional_id": P[key], "organization_id": ORG[place_], "location_id": LOC[place_],
                   "role": "Responsable d'atelier" if status == "en_activite" else "Ancienne responsable d'atelier", "start_date": since}))
pro("odile", "Odile", "Margot", "en_activite", ["VANN"], "vann", "Vannière depuis trente ans, elle cultive son propre osier sur une parcelle humide du Jorat et transmet le montage des paniers ronds.", "1994-03-01")
pro("jules", "Jules", "Perrottet", "retraite", ["VANN"], "vann", "Ancien maître vannier, il a formé Odile Margot et conserve des gestes de clôture devenus rares.", "1962-09-01")
pro("armand", "Armand", "Vuadens", "en_activite", ["TAV", "MENU"], "tav", "Tavillonneur et charpentier, il fend à la main les tavillons d'épicéa pour les chalets du Pays-d'Enhaut.", "1998-04-01")
pro("claire", "Claire", "Gaillard", "en_activite", ["MENU"], "menu", "Ébéniste, spécialiste des assemblages traditionnels sans quincaillerie.", "2006-08-15")
pro("benoit", "Benoît", "Zufferey", "en_activite", ["TONN"], "tonn", "Tonnelier, il cintre encore ses douelles au feu de copeaux pour des caves du Valais central.", "2001-02-01")
pro("lea", "Léa", "Monnier", "en_activite", ["LUTH"], "luth", "Luthière, elle accorde les tables de violon par tapotement et observation des figures de Chladni.", "2012-10-01")
pro("raphael", "Raphaël", "Crettenand", "en_activite", ["FORGE"], "forge", "Forgeron, il fabrique et répare des outils de taillandier pour les artisans de la région.", "1990-05-01")
pro("suzanne", "Suzanne", "Golay", "retraite", ["HORL"], "horl", "Régleuse pendant quarante ans, elle a réglé des spiraux à la main pour des mouvements compliqués.", "1971-01-15")
pro("marc", "Marc", "Jeanneret", "en_activite", ["GUILL", "HORL"], "guill", "Guillocheur, il travaille sur un tour à guillocher du dix-neuvième siècle restauré.", "2004-06-01")
pro("nadia", "Nadia", "Fleury", "en_activite", ["DECOL"], "decol", "Décolleteuse, elle règle des machines à cames pour des pièces de quelques dixièmes de millimètre.", "2009-03-01")
pro("pierre", "Pierre-Alain", "Robert", "en_activite", ["TAILLE"], "taille", "Tailleur de pierre, il restaure les façades en pierre jaune et transmet la lecture du lit de la pierre.", "1996-09-01")
pro("ines", "Inès", "Barras", "en_activite", ["CERAM"], "ceram", "Céramiste, elle tourne de la terre de grès et prépare ses propres émaux à la cendre.", "2010-01-10")
pro("yves", "Yves", "Aubry", "en_activite", ["SELL"], "sell", "Sellier, il coud au point sellier harnais et colliers pour les chevaux des Franches-Montagnes.", "1993-04-01")
pro("helene", "Hélène", "Chappuis", "en_activite", ["REL"], "rel", "Relieuse, elle restaure des registres anciens et coud ses cahiers sur nerfs.", "2003-11-01")
ins("professionals", pros); ins("professional_trades", ptrades); ins("professional_affiliations", affs)

# ---------------------------------------------------------------- production resources
R = {}
res_rows = []
def prod(key, typ, name, desc, attrs=None, maker=None):
    R[key] = U("prod:" + key)
    res_rows.append(A({"id": R[key], "production_resource_type": typ, "name": name, "description": desc, "manufacturer": maker, "attributes": attrs or {}}))
prod("osier_brun", "matiere", "Osier brun (Salix viminalis)", "Brins d'un an, non écorcés, triés par longueur.", {"longueur_cm": "150 à 210", "recolte": "hiver"})
prod("osier_blanc", "matiere", "Osier blanc écorcé", "Osier bouilli puis écorcé, plus souple et plus clair.", {"traitement": "écorcé au printemps"})
prod("poincon", "outil", "Poinçon de vannier", "Pointe en acier pour ouvrir le passage entre les montants.")
prod("batte", "outil", "Batte de vannier", "Masse plate en fer pour tasser les rangs.", {"masse_g": 450})
prod("secateur", "outil", "Sécateur", "Coupe nette des bouts de brins.")
prod("bac", "autre", "Bac de trempage", "Bac d'eau froide pour réhydrater l'osier sec.")
prod("epicea", "matiere", "Épicéa de montagne", "Bois à cernes serrés, abattu en hiver, sans nœuds sur la longueur du tavillon.", {"altitude_m": "1200 à 1600"})
prod("fendoir", "outil", "Fendoir à tavillons", "Lame épaisse frappée au maillet pour fendre dans le fil.")
prod("maillet", "outil", "Maillet en bois", "Maillet de frêne pour frapper le fendoir et les ciseaux.")
prod("clous", "consommable", "Clous de tavillonneur", "Clous galvanisés à tête plate.")
prod("chene", "matiere", "Chêne merrain", "Douelles de chêne fendues et séchées à l'air trois ans.")
prod("feu", "autre", "Feu de copeaux", "Brasero de copeaux de chêne placé au centre du fût.")
prod("cercles", "outil", "Cercles de travail", "Cercles de fer provisoires pour la mise en rose.")
prod("table_epicea", "matiere", "Épicéa de résonance", "Planches fendues sur quartier pour tables d'instruments.")
prod("rabot", "outil", "Rabot à table", "Petit rabot à semelle bombée pour l'épaisseur des tables.")
prod("forge", "machine", "Forge à charbon", "Foyer à soufflerie électrique, charbon de forge.")
prod("enclume", "outil", "Enclume", "Enclume à deux bigornes, 120 kg.", {"masse_kg": 120})
prod("huile", "consommable", "Huile de trempe", "Huile minérale pour la trempe douce.")
prod("acier", "matiere", "Acier au carbone C70", "Barre carrée pour outils à tranchant.")
prod("pierre_huile", "outil", "Pierre à huile", "Pierre d'affûtage fine pour le morfil.")
prod("brucelles", "outil", "Brucelles de régleuse", "Pinces fines amagnétiques.")
prod("spiral", "matiere", "Spiral en alliage", "Ressort spiral avant mise en plat.")
prod("tour_guill", "machine", "Tour à guillocher", "Tour à rosettes du dix-neuvième siècle, restauré.", {"rosettes": 24})
prod("burin", "outil", "Burin de guillocheur", "Burin en acier rapide, affûté en pointe de diamant.")
prod("decolleteuse", "machine", "Décolleteuse à cames", "Machine automatique à cames, cinq outils.", {"diametre_max_mm": 7}, "Constructeur fictif")
prod("cames", "outil", "Jeu de cames", "Cames découpées pour une pièce donnée.")
prod("boucharde", "outil", "Boucharde", "Marteau à pointes pyramidales pour dresser les faces.")
prod("ciseau_pierre", "outil", "Ciseau de tailleur", "Ciseau plat pour les ciselures.")
prod("pierre_jaune", "matiere", "Pierre jaune (calcaire)", "Calcaire tendre utilisé dans les façades de la région.")
prod("gres", "matiere", "Terre de grès", "Grès chamotté pour le tournage.")
prod("tour_potier", "machine", "Tour de potier", "Tour électrique à pédale.")
prod("alene", "outil", "Alêne", "Pointe losange pour percer le cuir.")
prod("fil_lin", "consommable", "Fil de lin poissé", "Fil ciré à la poix pour la couture sellier.")
prod("cuir", "matiere", "Cuir de vachette tanné végétal", "Cuir de 4 mm pour harnais.")
prod("cousoir", "outil", "Cousoir", "Cadre pour tendre les nerfs pendant la couture.")
prod("colle", "consommable", "Colle de peau", "Colle animale chaude.")
ins("production_resources", res_rows)

# ---------------------------------------------------------------- know-how with steps
K = {}; S = {}
kh = []; steps = []; khtr = []; khprod = []
def know(code, title, rtype, status, trades_, summary, objective, context, scope, prereq, outcome, limits, step_list, tools=(), common=()):
    K[code] = U("kh:" + code)
    kh.append(A({"id": K[code], "code": code, "title": title, "record_type": rtype, "summary": summary, "objective": objective,
                 "context": context, "scope": scope, "prerequisite_notes": prereq, "outcome_criteria": outcome,
                 "limitations": limits, "language_code": "fr", "documentation_status": status}))
    for t in trades_: khtr.append(A({"know_how_id": K[code], "trade_id": TR[t], "is_common_foundation": t in common}))
    for i, st in enumerate(step_list, 1):
        sid = U(f"step:{code}:{i}"); S[(code, i)] = sid
        row = {"id": sid, "know_how_id": K[code], "position": i, "language_code": "fr"}
        row.update(st); steps.append(A(row))
    for t in tools:
        khprod.append(A({"id": U(f"khp:{code}:{t}"), "know_how_id": K[code], "production_resource_id": R[t], "usage": "Utilisé tout au long de la fiche."}))

know("VAN-01", "Trier et calibrer l'osier", "competence", "valide", ["VANN"],
     "Trier les brins d'osier par longueur, grosseur et couleur avant tout ouvrage.",
     "Disposer de bottes homogènes pour les montants, les brins de tressage et les bordures.",
     "Le tri se fait en hiver, après la récolte, à l'abri.", "Osier brun et blanc d'un an.",
     None, "Chaque botte ne mélange pas plus de deux grosseurs voisines.", "Le calibrage à l'œil dépend de l'expérience.",
     [{"title": "Étaler la récolte", "description": "Poser les brins à plat par longueur approximative."},
      {"title": "Calibrer au pied", "description": "Mesurer la grosseur au talon entre le pouce et l'index.", "sensations": "Un brin trop sec craque sous l'ongle.", "decisions": "Les plus gros brins sont réservés aux montants."},
      {"title": "Lier les bottes", "description": "Lier par 50 brins et étiqueter longueur et usage."}], ["osier_brun", "osier_blanc", "secateur"])
know("VAN-02", "Tremper l'osier", "geste", "valide", ["VANN"],
     "Réhydrater l'osier sec pour qu'il plie sans casser.", "Obtenir des brins souples sur toute leur longueur.",
     "L'osier sec se conserve des années mais doit être trempé avant usage.", "Osier brun sec.",
     "Savoir trier l'osier.", "Un brin plié à 180 degrés autour du doigt ne se fend pas.", "Le temps dépend de la température de l'eau.",
     [{"title": "Immerger", "description": "Plonger les bottes dans l'eau froide, lestées.", "constraints": "Compter environ un jour par 30 cm de longueur en eau froide."},
      {"title": "Ressuyer", "description": "Sortir et envelopper dans une toile humide une nuit.", "sensations": "Le brin doit être souple et frais, pas gluant.", "common_errors": "Tremper trop longtemps noircit l'écorce.", "corrections": "Réduire le trempage et allonger le ressuyage."}],
     ["osier_brun", "bac"])
know("VAN-03", "Monter le fond d'un panier rond", "savoir_faire", "a_verifier", ["VANN"],
     "Croiser les montants, les lier à la paire puis ouvrir le fond en étoile régulière.",
     "Obtenir un fond plat, serré et centré, base de tout panier rond.",
     "Geste transmis à l'atelier par Jules Perrottet à Odile Margot.", "Paniers ronds de 25 à 45 cm de diamètre.",
     "Osier trié et trempé. Savoir tenir la batte.", "Fond plat posé sur la table, rayons à égale distance, aucun montant ne tourne.",
     "La fiche décrit la méthode de l'atelier. D'autres vanniers croisent quatre par quatre.",
     [{"title": "Fendre et croiser les montants", "description": "Fendre trois montants au poinçon et y glisser trois autres en croix.", "decisions": "Le nombre de montants dépend du diamètre: six pour 25 cm, huit pour 40 cm.", "common_errors": "Une fente trop longue affaiblit la croix.", "corrections": "Limiter la fente à la largeur de la croix."},
      {"title": "Lier à la paire", "description": "Faire deux tours de liage à deux brins pour bloquer la croix.", "sensations": "La croix ne doit plus bouger sous le pouce.", "constraints": "Les brins doivent rester humides."},
      {"title": "Ouvrir en étoile", "description": "Écarter les montants un par un au fil du tressage.", "decisions": "On ouvre quand le liage forme un carré net.", "adaptations": "Pour un osier plus raide, ouvrir sur deux tours au lieu d'un.", "common_errors": "Ouvrir trop vite décentre le fond.", "corrections": "Reprendre un tour à la paire avant d'ouvrir le suivant."},
      {"title": "Tresser à la paire jusqu'au diamètre", "description": "Continuer à la paire en tassant à la batte tous les trois tours.", "sensations": "Le son mat de la batte indique un rang bien tassé.", "outcome_criteria": "Le fond posé à plat ne fait pas de bosse."},
      {"title": "Rehausser les montants", "description": "Piquer les montants de côté et les relever pour la clôture.", "decisions": "Ajouter un montant de côté de chaque côté de chaque rayon."}],
     ["osier_brun", "poincon", "batte", "secateur"])
know("VAN-04", "Clôturer une bordure torsadée", "geste", "en_cours", ["VANN"],
     "Rabattre les montants en torsade pour fermer le panier.", "Une bordure solide qui ne se défait pas à l'usage.",
     "Geste conservé par Jules Perrottet, peu pratiqué aujourd'hui.", "Paniers ronds et ovales.",
     "Fond et paroi montés.", "La bordure ne bouge pas sous la main.", "Une seule variante filmée.",
     [{"title": "Plier les montants", "description": "Plier chaque montant derrière les deux suivants."},
      {"title": "Torsader", "description": "Passer devant un, derrière deux, en gardant la tension.", "sensations": "Le brin doit se tordre sans blanchir."},
      {"title": "Arrêter", "description": "Glisser les derniers bouts dans les premiers passages et couper net."}], ["osier_brun", "poincon", "secateur"])
know("BOIS-01", "Lire le fil du bois", "connaissance", "valide", ["TAV", "MENU", "TONN", "LUTH", "VANN"],
     "Reconnaître le sens des fibres pour fendre, raboter ou cintrer sans arracher.", "Anticiper la réaction du bois avant tout geste.",
     "Base commune à plusieurs métiers du bois.", "Résineux et feuillus.", None,
     "La personne prédit le sens d'arrachement d'une planche avant de la raboter.", "Connaissance largement tacite.",
     [{"title": "Observer les cernes", "description": "Lire l'orientation des cernes sur la tranche."},
      {"title": "Repérer le fil en surface", "description": "Suivre les rayons et les pores sur la face.", "sensations": "Le dos de l'ongle accroche à rebrousse-fil."},
      {"title": "Tester à l'outil", "description": "Une passe légère confirme le sens."}], [], ["TAV", "MENU", "TONN", "LUTH"])
know("BOIS-02", "Affûter un outil à tranchant", "competence", "valide", ["TAV", "MENU", "TONN", "LUTH", "FORGE", "TAILLE", "SELL", "REL"],
     "Rétablir un tranchant net sur pierre, du gros au fin, puis ôter le morfil.", "Un tranchant qui coupe le bois de bout sans écraser.",
     "Compétence partagée par de nombreux métiers.", "Ciseaux, fers de rabot, fendoirs, couteaux à parer.", None,
     "Le tranchant rase un poil de l'avant-bras.", "Les angles varient selon l'outil.",
     [{"title": "Dresser le dos", "description": "Planer le dos de l'outil sur la pierre grossière."},
      {"title": "Affûter le biseau", "description": "Tenir l'angle constant jusqu'à sentir le morfil.", "sensations": "Le morfil accroche sous le doigt passé de l'arrière vers le tranchant.", "common_errors": "Basculer le poignet arrondit le biseau.", "corrections": "Utiliser un guide ou réduire la pression."},
      {"title": "Ôter le morfil", "description": "Alterner passes légères sur le dos et le biseau, puis cuir."}], ["pierre_huile"])
know("TAV-01", "Fendre les tavillons d'épicéa", "geste", "valide", ["TAV"],
     "Fendre des bardeaux minces et réguliers dans le fil de l'épicéa.", "Obtenir des tavillons étanches et durables sans scier les fibres.",
     "Tavillons destinés aux toits et façades de chalets.", "Épicéa de montagne abattu en hiver.",
     "Lire le fil du bois. Affûter le fendoir.", "Épaisseur régulière de 5 à 7 mm sur toute la longueur.", "Le rendement dépend fortement de la qualité de la bille.",
     [{"title": "Débiter en quartiers", "description": "Fendre la bille en quartiers puis en secteurs."},
      {"title": "Fendre sur maillon", "description": "Poser le fendoir dans l'axe des rayons et frapper au maillet.", "decisions": "Si la fente dévie, on fend depuis l'autre bout.", "sensations": "Le bois chante quand la fente est franche.", "common_errors": "Fendre en travers des rayons produit un tavillon qui tuile.", "corrections": "Recentrer le fendoir sur le cœur."},
      {"title": "Parer", "description": "Amincir le bout supérieur au couteau à deux manches."}], ["epicea", "fendoir", "maillet"])
know("TAV-02", "Poser un rang de tavillons", "savoir_faire", "a_verifier", ["TAV"],
     "Poser les tavillons en triple recouvrement, joints décalés.", "Une couverture étanche qui sèche vite après la pluie.",
     "Toitures et façades exposées des Préalpes.", "Toits à pente moyenne et façades.",
     "Fendre les tavillons.", "Aucun joint aligné sur trois rangs.", "La fiche ne couvre pas les noues ni les arêtiers.",
     [{"title": "Tracer la ligne de rang", "description": "Battre un cordeau à la hauteur du pureau."},
      {"title": "Poser et clouer", "description": "Poser chaque tavillon à joint décalé et clouer à deux clous.", "decisions": "Le pureau se réduit sur les façades exposées à l'ouest.", "constraints": "Clouer hors de la partie visible du rang suivant."},
      {"title": "Contrôler l'alignement", "description": "Vérifier le décalage des joints sur trois rangs.", "outcome_criteria": "Pas de joint traversant."}], ["clous", "maillet"])
know("MEN-01", "Réaliser un assemblage à queue d'aronde", "savoir_faire", "valide", ["MENU"],
     "Tracer, scier et ajuster des queues d'aronde à la main.", "Un assemblage d'angle qui tient sans colle ni vis.",
     "Tiroirs et coffres en bois massif.", "Feuillus de 15 à 25 mm.", "Lire le fil du bois. Affûter les ciseaux.",
     "L'assemblage entre à la main, sans jour.", "Méthode queues d'abord.",
     [{"title": "Tracer au trusquin", "description": "Reporter l'épaisseur des pièces sur les deux faces."},
      {"title": "Scier les queues", "description": "Scier côté chute, la lame inclinée selon la pente.", "decisions": "Pente de 1 pour 6 dans les résineux, 1 pour 8 dans les feuillus durs."},
      {"title": "Évider au ciseau", "description": "Évider à moitié par chaque face.", "common_errors": "Évider d'un seul côté fait éclater la face opposée."},
      {"title": "Ajuster", "description": "Présenter, marquer les points durs, reprendre au ciseau.", "sensations": "Il entre en frappant à la main, pas au maillet."}], ["maillet"])
know("TON-01", "Cintrer les douelles au feu", "savoir_faire", "a_verifier", ["TONN"],
     "Assouplir les douelles par le feu et l'eau pour refermer le fût.", "Un fût cintré sans fente, prêt pour le bousinage.",
     "Fûts de 225 litres pour le vin du Valais.", "Chêne merrain séché à l'air.", "Lire le fil du bois.",
     "Aucune douelle fendue, rose refermée régulièrement.", "Le temps de chauffe varie avec l'humidité du bois.",
     [{"title": "Mettre en rose", "description": "Dresser les douelles dans un cercle de travail."},
      {"title": "Chauffer et mouiller", "description": "Allumer le feu de copeaux au centre et mouiller l'extérieur.", "sensations": "La paume posée doit supporter la chaleur trois secondes.", "constraints": "Ne jamais laisser la flamme lécher le bois sans humidité."},
      {"title": "Serrer au câble", "description": "Refermer progressivement avec le câble et poser les cercles.", "common_errors": "Serrer trop tôt fend la douelle.", "corrections": "Remouiller et attendre deux minutes."}], ["chene", "feu", "cercles"])
know("LUT-01", "Accorder une table de violon", "savoir_faire", "en_cours", ["LUTH"],
     "Ajuster l'épaisseur de la table jusqu'aux modes de vibration recherchés.", "Une table qui répond de façon équilibrée.",
     "Fabrication d'instruments neufs.", "Tables en épicéa de résonance.", "Lire le fil du bois.",
     "Figures nettes et fréquences dans la plage visée.", "Méthode propre à l'atelier.",
     [{"title": "Tapoter et écouter", "description": "Tenir la table aux nœuds et tapoter.", "sensations": "Un son clair et long."},
      {"title": "Observer les figures", "description": "Saupoudrer et faire vibrer pour voir les lignes nodales."},
      {"title": "Reprendre au rabot", "description": "Amincir localement selon les figures.", "decisions": "On s'arrête dès que les deux modes sont à une octave."}], ["table_epicea", "rabot"])
know("FOR-01", "Lire la couleur du métal chaud", "connaissance", "valide", ["FORGE"],
     "Associer la couleur du fer à sa température de travail.", "Forger dans la bonne plage sans brûler l'acier.",
     "Forge à charbon, lumière tamisée.", "Aciers au carbone.", None,
     "La personne nomme la plage de température à 50 degrés près.", "Dépend de l'éclairage ambiant.",
     [{"title": "Tamiser la lumière", "description": "Travailler à l'ombre pour lire les couleurs."},
      {"title": "Nommer les couleurs", "description": "Du rouge sombre au jaune clair, associer chaque teinte à une plage.", "sensations": "Les étincelles blanches indiquent que l'acier brûle."}], ["forge"])
know("FOR-02", "Tremper et revenir un ciseau", "savoir_faire", "valide", ["FORGE"],
     "Durcir le tranchant par trempe puis le revenir pour éviter qu'il casse.", "Un ciseau dur au tranchant et tenace au corps.",
     "Outils pour charpentiers et tailleurs de pierre de la région.", "Acier au carbone C70.",
     "Lire la couleur du métal chaud. Affûter.", "La lime glisse sur le tranchant et mord sur le corps.", "Valable pour les aciers non alliés.",
     [{"title": "Chauffer au rouge cerise", "description": "Chauffer le tiers avant de l'outil, régulièrement.", "decisions": "On arrête quand l'aimant ne colle plus.", "sensations": "La couleur doit être uniforme, sans point jaune."},
      {"title": "Tremper", "description": "Plonger la pointe dans l'huile en mouvement vertical.", "constraints": "Huile à environ 50 degrés.", "common_errors": "Tremper à plat déforme la lame.", "corrections": "Entrer pointe en avant, bien droit."},
      {"title": "Blanchir et revenir", "description": "Poncer une face puis laisser la chaleur du corps remonter.", "sensations": "On guette la couleur paille puis le brun.", "decisions": "Paille pour le bois, brun-violet pour la pierre."},
      {"title": "Contrôler à la lime", "description": "Passer la lime sur le tranchant et sur le corps.", "outcome_criteria": "La lime glisse sur le tranchant."}], ["forge", "enclume", "huile", "acier"])
know("HOR-01", "Mettre en plat un spiral", "geste", "valide", ["HORL"],
     "Corriger la planéité d'un spiral à la brucelle sous loupe.", "Un spiral qui respire à plat, sans toucher le pont.",
     "Réglage de mouvements mécaniques.", "Spiraux plats en alliage.", None,
     "Les spires restent parallèles en vue de côté.", "Geste très dépendant de la vue et du toucher.",
     [{"title": "Observer de côté", "description": "Repérer les spires qui montent ou descendent."},
      {"title": "Corriger à la brucelle", "description": "Tordre très légèrement au point coudé.", "sensations": "On ne sent presque rien, il faut regarder.", "common_errors": "Corriger trop loin du défaut."}], ["brucelles", "spiral"])
know("MET-01", "Affûter un burin de graveur", "competence", "valide", ["GUILL"],
     "Affûter la face et le dessous du burin selon des angles précis.", "Un burin qui coupe le laiton sans arracher.",
     "Guillochage et gravure.", "Burins en acier rapide.", "Affûter un outil à tranchant.",
     "Le copeau sort en spirale régulière.", "Angles propres à chaque décor.",
     [{"title": "Affûter la face", "description": "Tenir l'angle de 45 degrés sur la pierre fine."},
      {"title": "Polir le dessous", "description": "Polir au disque jusqu'au miroir."}], ["burin", "pierre_huile"])
know("GUI-01", "Guillocher un cadran au tour à main", "savoir_faire", "a_verifier", ["GUILL"],
     "Graver un motif rayonnant en suivant une rosette, passe après passe.", "Un décor régulier qui accroche la lumière.",
     "Cadrans en argent et en laiton.", "Motifs rayonnants et en grain d'orge.", "Affûter un burin de graveur.",
     "Aucune passe ne chevauche la suivante, profondeur constante.", "La fiche ne couvre pas la préparation des rosettes.",
     [{"title": "Choisir la rosette", "description": "Monter la rosette du motif et régler la touche.", "decisions": "Le nombre de bosses fixe le nombre de rayons."},
      {"title": "Régler la profondeur", "description": "Régler la butée au centième.", "constraints": "Le cadran ne supporte que 0,05 mm par passe."},
      {"title": "Graver passe par passe", "description": "Tourner la manivelle à vitesse constante en avançant d'une division.", "sensations": "Le chant du burin doit rester régulier.", "common_errors": "Un à-coup de manivelle marque un rayon.", "corrections": "Reprendre la passe en entier, jamais localement."}],
     ["tour_guill", "burin"])
know("DEC-01", "Régler une came de décolleteuse", "processus", "en_cours", ["DECOL"],
     "Caler et régler les cames pour une nouvelle pièce.", "Une série conforme dès les premières pièces.",
     "Production de pièces horlogères.", "Décolleteuses à cames.", None,
     "Les cotes critiques sont dans la tolérance sur 50 pièces.", "Documentation à l'initiative de l'entreprise fictive.",
     [{"title": "Lire le plan", "description": "Identifier les cotes critiques et l'ordre des opérations."},
      {"title": "Caler les cames", "description": "Monter les cames et régler les leviers.", "decisions": "On commence par l'outil de tronçonnage."},
      {"title": "Usiner les premières pièces", "description": "Mesurer et corriger au centième.", "sensations": "Le bruit de coupe change quand l'outil s'use."}], ["decolleteuse", "cames"])
know("PIE-00", "Lire le lit de la pierre", "connaissance", "valide", ["TAILLE"],
     "Reconnaître le sens de sédimentation de la pierre.", "Poser la pierre sur son lit pour qu'elle dure.",
     "Pierre calcaire des façades.", "Calcaires tendres.", None,
     "La personne indique le lit sur un bloc non marqué.", "Certaines pierres sont presque isotropes.",
     [{"title": "Mouiller la face", "description": "L'eau révèle les veines de sédimentation."},
      {"title": "Sonner la pierre", "description": "Frapper légèrement pour repérer les fils."}], ["pierre_jaune"])
know("PIE-01", "Dresser une face à la boucharde", "savoir_faire", "valide", ["TAILLE"],
     "Ciseler les arêtes puis dresser la face à la boucharde.", "Une face plane et régulière.",
     "Restauration de façades.", "Pierre jaune.", "Lire le lit de la pierre. Affûter le ciseau.",
     "La règle posée en diagonale ne laisse pas passer la lumière.", "Bouchardage manuel seulement.",
     [{"title": "Ciseler les arêtes", "description": "Tailler une ciselure de 2 cm sur le pourtour."},
      {"title": "Dégrossir", "description": "Abattre le surplus au ciseau."},
      {"title": "Boucharder", "description": "Frapper à coups réguliers en croisant les passes.", "sensations": "Le son devient plus clair quand la face est dressée."}], ["boucharde", "ciseau_pierre", "pierre_jaune"])
know("CER-01", "Centrer la terre sur le tour", "geste", "valide", ["CERAM"],
     "Amener la motte au centre exact du tour par pressions successives.", "Une motte qui tourne sans voile.",
     "Tournage de pièces utilitaires.", "Grès chamotté.", None,
     "Les mains posées immobiles ne sentent plus de battement.", "Geste appris par répétition.",
     [{"title": "Taper la motte", "description": "Fixer la motte au centre approximatif."},
      {"title": "Monter et descendre", "description": "Monter la terre en cône puis la redescendre.", "sensations": "La terre devient lisse et silencieuse sous les paumes.", "common_errors": "Trop d'eau ramollit la base."}], ["gres", "tour_potier"])
know("SEL-01", "Coudre au point sellier", "geste", "valide", ["SELL", "REL"],
     "Coudre à deux aiguilles dans les mêmes trous pour un point indécousable.", "Une couture qui tient même si un point casse.",
     "Harnais, colliers et maroquinerie.", "Cuir de 2 à 5 mm.", None,
     "Points réguliers, inclinés, tous identiques.", "Fil de lin poissé uniquement.",
     [{"title": "Piquer", "description": "Marquer et percer à l'alêne en gardant l'angle."},
      {"title": "Coudre à deux aiguilles", "description": "Passer une aiguille de chaque côté dans le même trou.", "decisions": "Toujours passer la même aiguille en premier.", "sensations": "On serre jusqu'à sentir le fil mordre le cuir."}], ["alene", "fil_lin", "cuir"], ["SELL", "REL"])
know("REL-01", "Coudre un livre sur nerfs", "savoir_faire", "a_verifier", ["REL"],
     "Coudre les cahiers sur des nerfs tendus au cousoir.", "Un corps d'ouvrage souple et solide.",
     "Restauration de registres.", "Cahiers in-octavo et in-quarto.", "Coudre au point sellier.",
     "Le livre s'ouvre à plat sans forcer la couture.", "La fiche ne couvre pas la couvrure.",
     [{"title": "Préparer le cousoir", "description": "Tendre les nerfs à l'écartement des grecques."},
      {"title": "Coudre cahier par cahier", "description": "Entourer chaque nerf et faire la chaînette en tête et en queue.", "sensations": "La tension du fil doit être égale à chaque cahier."},
      {"title": "Coller le dos", "description": "Encoller à la colle de peau chaude."}], ["cousoir", "fil_lin", "colle"])
ins("know_how", kh); ins("know_how_steps", steps); ins("know_how_trades", khtr); ins("know_how_production_resources", khprod)

rels = []
def rel(a, b, t, why): rels.append(A({"id": U(f"rel:{a}:{b}:{t}"), "know_how_id": K[a], "target_know_how_id": K[b], "relationship_type": t, "justification": why}))
rel("VAN-02", "VAN-01", "prerequis", "On ne trempe que des bottes triées.")
rel("VAN-03", "VAN-02", "prerequis", "Le fond se monte avec de l'osier trempé.")
rel("VAN-03", "BOIS-01", "associe", "Lire le fil de l'osier évite les cassures à l'ouverture.")
rel("VAN-04", "VAN-03", "prerequis", "La clôture suppose un fond et une paroi montés.")
rel("TAV-01", "BOIS-01", "prerequis", "Fendre exige de lire le fil.")
rel("TAV-01", "BOIS-02", "prerequis", "Un fendoir émoussé écrase les fibres.")
rel("TAV-02", "TAV-01", "prerequis", "On pose des tavillons fendus.")
rel("MEN-01", "BOIS-01", "prerequis", "Le sens du fil guide la scie et le ciseau.")
rel("MEN-01", "BOIS-02", "prerequis", "Les ciseaux doivent couper net.")
rel("TON-01", "BOIS-01", "prerequis", "Les douelles se cintrent dans le fil.")
rel("LUT-01", "BOIS-01", "prerequis", "La table est fendue sur quartier.")
rel("FOR-02", "FOR-01", "prerequis", "La trempe se décide à la couleur.")
rel("FOR-02", "BOIS-02", "associe", "Le ciseau trempé est ensuite affûté.")
rel("MET-01", "BOIS-02", "variante_de", "Affûtage spécialisé pour les burins.")
rel("GUI-01", "MET-01", "prerequis", "Un burin mal affûté arrache le métal.")
rel("PIE-01", "PIE-00", "prerequis", "On dresse la face selon le lit.")
rel("PIE-01", "FOR-02", "associe", "Les ciseaux de tailleur sont trempés à la forge.")
rel("REL-01", "SEL-01", "prerequis", "Même logique de couture tendue.")
rel("HOR-01", "GUI-01", "associe", "Même atelier, même exigence de précision visuelle.")
rel("DEC-01", "HOR-01", "associe", "Les pièces décolletées alimentent le réglage.")
ins("know_how_relationships", rels)
ins("step_know_how", [A({"know_how_step_id": S[("VAN-03", 1)], "used_know_how_id": K["VAN-01"], "notes": "Choix des montants les plus gros."}),
                      A({"know_how_step_id": S[("TAV-01", 2)], "used_know_how_id": K["BOIS-01"], "notes": "Lecture des rayons avant chaque frappe."}),
                      A({"know_how_step_id": S[("FOR-02", 1)], "used_know_how_id": K["FOR-01"], "notes": "Rouge cerise."}),
                      A({"know_how_step_id": S[("GUI-01", 3)], "used_know_how_id": K["MET-01"], "notes": "Burin repassé toutes les dix passes."})])

pkh = []
def pk(p, k, t="pratique", d=None): pkh.append(A({"professional_id": P[p], "know_how_id": K[k], "relationship_type": t, "specific_details": d}))
for k in ["VAN-01", "VAN-02", "VAN-03"]: pk("odile", k)
pk("odile", "VAN-04", "apprend", "En cours d'apprentissage auprès de Jules Perrottet.")
for k in ["VAN-03", "VAN-04"]: pk("jules", k, "transmet")
for k in ["TAV-01", "TAV-02", "BOIS-01", "BOIS-02"]: pk("armand", k)
for k in ["MEN-01", "BOIS-01", "BOIS-02"]: pk("claire", k)
pk("claire", "MEN-01", "transmet") if False else None
for k in ["TON-01", "BOIS-01"]: pk("benoit", k)
pk("lea", "LUT-01"); pk("lea", "BOIS-01", "a_confirmer")
for k in ["FOR-01", "FOR-02", "BOIS-02"]: pk("raphael", k)
pk("suzanne", "HOR-01", "transmet")
for k in ["GUI-01", "MET-01"]: pk("marc", k)
pk("nadia", "DEC-01")
for k in ["PIE-00", "PIE-01"]: pk("pierre", k)
pk("ines", "CER-01")
pk("yves", "SEL-01")
pk("helene", "REL-01"); pk("helene", "SEL-01")
ins("professional_know_how", pkh)

# ---------------------------------------------------------------- sessions, resources, files
SES = {}
sessions = []; csp = []
def session(key, title, place_, start, hours, pros_, context, protocol, lead):
    SES[key] = U("ses:" + key)
    from datetime import datetime, timedelta
    st = datetime.fromisoformat(start)
    sessions.append(A({"id": SES[key], "title": title, "location_id": LOC[place_], "started_at": start + "+01:00",
                       "ended_at": (st + timedelta(hours=hours)).isoformat() + "+01:00", "context": context, "protocol": protocol,
                       "session_lead": lead, "notes": "Session fictive.", "language_code": "fr"}))
    for p, role in pros_: csp.append(A({"collection_session_id": SES[key], "professional_id": P[p], "role": role}))
session("vann", "Montage d'un panier rond à l'atelier des Bruyères", "vann", "2026-02-12T09:00:00", 6, [("odile", "personne documentée"), ("jules", "témoin et transmetteur")],
        "Première session de collecte, consacrée au fond et à la clôture des paniers ronds.", "Deux caméras (mains et plan large), micro-cravate, entretien de commentaire le lendemain.", "Équipe de démonstration")
session("tav", "Fente et pose de tavillons sur un raccard", "tav", "2026-03-18T08:30:00", 7, [("armand", "personne documentée")],
        "Chantier de réfection d'une façade, conditions réelles de travail.", "Caméra portée, photos de détail, relevé des outils.", "Équipe de démonstration")
session("forge", "Trempe d'outils à la Forge des Dranses", "forge", "2026-04-22T13:00:00", 4, [("raphael", "personne documentée")],
        "Fabrication d'un ciseau de tailleur de pierre de la trempe au contrôle.", "Caméra fixe sur l'enclume, thermomètre infrarouge pour calibrer les couleurs.", "Équipe de démonstration")
session("ceram", "Tournage de bols en grès", "ceram", "2026-05-06T10:00:00", 3, [("ines", "personne documentée")],
        "Centrage et tournage de pièces utilitaires.", "Caméra zénithale et plan rapproché des mains.", "Équipe de démonstration")
session("guill", "Guillochage d'un cadran en argent", "guill", "2026-06-10T14:00:00", 3, [("marc", "personne documentée")],
        "Décor rayonnant d'un cadran, captation sous loupe.", "Macro-objectif, éclairage rasant, entretien enregistré.", "Équipe de démonstration")
session("rel", "Entretien croisé sellerie et reliure", "assoc", "2026-09-15T09:30:00", 5, [("yves", "intervenant"), ("helene", "intervenante")],
        "Comparaison du point sellier et de la couture sur nerfs.", "Entretien à deux voix, démonstrations filmées.", "Équipe de démonstration")
session("ecole", "Atelier de transmission à l'école", "ecole", "2026-10-21T13:30:00", 4, [("odile", "formatrice"), ("claire", "formatrice")],
        "Test de consultation de l'archive par des apprentis.", "Observation, questionnaire, enregistrement audio.", "Équipe de démonstration")
ins("collection_sessions", sessions); ins("collection_session_professionals", csp)

RES = {}; F = {}
resources = []; files = []; copies = []; rkh = []; rpro = []; rprod = []
VIDEO = {
  "vann": ("https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4b/The_Art_of_Basket_Weaving.webm/The_Art_of_Basket_Weaving.webm.480p.vp9.webm",
           "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4b/The_Art_of_Basket_Weaving.webm/The_Art_of_Basket_Weaving.webm.360p.mpeg4.mov", 25734,
           "The Art of Basket Weaving, NiferO, CC BY-SA 4.0, Wikimedia Commons"),
  "forge": ("https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e3/A_Blacksmith_at_work.webm/A_Blacksmith_at_work.webm.480p.vp9.webm",
            "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e3/A_Blacksmith_at_work.webm/A_Blacksmith_at_work.webm.360p.mpeg4.mov", 504335,
            "A Blacksmith at work, Dagentle, CC BY-SA 4.0, Wikimedia Commons"),
  "ceram": ("https://upload.wikimedia.org/wikipedia/commons/transcoded/5/56/Pottery_on_porters_wheel.webm/Pottery_on_porters_wheel.webm.480p.vp9.webm",
            "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/56/Pottery_on_porters_wheel.webm/Pottery_on_porters_wheel.webm.360p.mpeg4.mov", 111706,
            "Pottery on porters wheel, Alvin Ategyeka, CC BY-SA 4.0, Wikimedia Commons"),
}
def resource(key, ses, title, typ, level, desc, prov, ctx, date, status, kh_=(), pros_=(), prods_=(), duration=None, pages=None, mime=None, fname=None, size=1000000):
    RES[key] = U("res:" + key)
    resources.append(A({"id": RES[key], "collection_session_id": SES.get(ses), "title": title, "archival_level": level, "resource_type": typ,
                        "description": desc, "provenance": prov, "context": ctx, "source_date": date, "date_precision": "jour" if date else "inconnue",
                        "language_code": "fr", "status": status, "metadata_language_code": "fr"}))
    fid = U("file:" + key + ":orig"); F[key] = fid
    files.append(A({"id": fid, "resource_id": RES[key], "version_role": "original", "version_number": 1, "original_filename": fname,
                    "mime_type": mime, "format": fname.rsplit(".", 1)[-1].upper(), "size_bytes": size, "sha256": sha(fname), "duration_ms": duration,
                    "page_count": pages, "ingestion_status": "verifie", "notes": "Fichier fictif."}))
    if key in VIDEO:
        cid = U("file:" + key + ":consult")
        files.append(A({"id": cid, "resource_id": RES[key], "derived_from_file_id": fid, "version_role": "consultation", "version_number": 1,
                        "original_filename": fname.rsplit(".", 1)[0] + "_consultation.webm", "mime_type": "video/webm", "format": "WEBM",
                        "size_bytes": size // 8, "duration_ms": duration, "ingestion_status": "present",
                        "notes": "Vidéo d'illustration sous licence libre, ne montre pas la personne fictive. Crédit: " + VIDEO[key][3]}))
        copies.append(A({"id": U("copy:" + key + ":webm"), "file_id": cid, "copy_role": "principale", "storage_system": "autre", "storage_location": VIDEO[key][0]}))
        copies.append(A({"id": U("copy:" + key + ":mov"), "file_id": cid, "copy_role": "sauvegarde", "storage_system": "autre", "storage_location": VIDEO[key][1]}))
    for k in kh_: rkh.append(A({"resource_id": RES[key], "know_how_id": K[k]}))
    for p, role in pros_: rpro.append(A({"resource_id": RES[key], "professional_id": P[p], "role": role}))
    for pr, t in prods_: rprod.append(A({"resource_id": RES[key], "production_resource_id": R[pr], "relationship_type": t}))

resource("vann", "vann", "Vidéo: montage du fond d'un panier rond", "video", "source", "Plan des mains, montage complet d'un fond de 30 cm.",
         "Captation de l'équipe de démonstration, caméra mains.", "Atelier, lumière naturelle, osier brun trempé la veille.", "2026-02-12", "a_verifier",
         ["VAN-03", "VAN-02"], [("odile", "personne_documentee"), ("jules", "contributeur")], [("osier_brun", "utilisation"), ("batte", "utilisation")], VIDEO["vann"][2], None, "video/mp4", "DEMO_vannerie_fond_cam1.mp4", 2400000000)
resource("vann_itw", "vann", "Entretien: commentaire du montage", "audio", "source", "Odile Margot commente la vidéo du fond, avec les remarques de Jules Perrottet.",
         "Enregistrement de l'équipe de démonstration.", "Visionnage commenté, le lendemain de la captation.", "2026-02-13", "valide",
         ["VAN-03", "VAN-04"], [("odile", "personne_documentee"), ("jules", "personne_documentee")], [], 1860000, None, "audio/wav", "DEMO_vannerie_entretien.wav", 320000000)
resource("vann_photos", "vann", "Photos: étapes du fond", "photo", "source", "Série de 24 photos des étapes du fond.", "Photos de l'équipe de démonstration.",
         "Prises entre deux étapes, fond posé sur l'établi.", "2026-02-12", "valide", ["VAN-03"], [("odile", "personne_documentee")], [], None, None, "image/jpeg", "DEMO_vannerie_photos.zip", 180000000)
resource("vann_accord", "vann", "Accord de collecte signé, Odile Margot", "document", "source", "Scan de l'accord de collecte et d'usage.", "Remis par la personne documentée.",
         "Signé avant la session.", "2026-02-10", "archive", [], [("odile", "ayant_droit")], [], None, 3, "application/pdf", "DEMO_accord_margot.pdf", 420000)
resource("tav", "tav", "Vidéo: fente de tavillons", "video", "source", "Fente de vingt tavillons depuis une bille d'épicéa.", "Captation de l'équipe de démonstration.",
         "Chantier en extérieur, temps sec.", "2026-03-18", "a_traiter", ["TAV-01"], [("armand", "personne_documentee")], [("fendoir", "utilisation"), ("epicea", "utilisation")], 1240000, None, "video/mp4", "DEMO_tavillons_fente.mp4", 1900000000)
resource("tav_accord", "tav", "Accord de collecte signé, Armand Vuadens", "document", "source", "Scan de l'accord de collecte.", "Remis par la personne documentée.", "Signé sur le chantier.", "2026-03-18", "archive", [], [("armand", "ayant_droit")], [], None, 2, "application/pdf", "DEMO_accord_vuadens.pdf", 380000)
resource("forge", "forge", "Vidéo: trempe d'un ciseau de tailleur", "video", "source", "Chauffe, trempe, revenu et contrôle d'un ciseau.", "Captation de l'équipe de démonstration, caméra fixe.",
         "Forge à charbon, lumière tamisée.", "2026-04-22", "a_verifier", ["FOR-02", "FOR-01"], [("raphael", "personne_documentee")], [("forge", "utilisation"), ("huile", "utilisation"), ("enclume", "utilisation")], VIDEO["forge"][2], None, "video/mp4", "DEMO_forge_trempe.mp4", 3100000000)
resource("forge_accord", "forge", "Accord de collecte, Raphaël Crettenand (brouillon)", "document", "source", "Projet d'accord en attente de signature.", "Préparé par l'association.", "Envoyé après la session.", "2026-04-25", "en_cours", [], [("raphael", "ayant_droit")], [], None, 2, "application/pdf", "DEMO_accord_crettenand.pdf", 210000)
resource("ceram", "ceram", "Vidéo: centrage et tournage d'un bol", "video", "source", "Centrage de la motte puis montée d'un bol.", "Captation de l'équipe de démonstration.", "Atelier, caméra zénithale.", "2026-05-06", "valide",
         ["CER-01"], [("ines", "personne_documentee")], [("tour_potier", "utilisation"), ("gres", "utilisation")], VIDEO["ceram"][2], None, "video/mp4", "DEMO_ceramique_bol.mp4", 900000000)
resource("ceram_accord", "ceram", "Accord de collecte signé, Inès Barras", "document", "source", "Scan de l'accord.", "Remis par la personne documentée.", "Signé avant la session.", "2026-05-06", "archive", [], [("ines", "ayant_droit")], [], None, 2, "application/pdf", "DEMO_accord_barras.pdf", 300000)
resource("guill", "guill", "Vidéo macro: guillochage d'un cadran", "video", "source", "Vingt passes rayonnantes sur un cadran en argent.", "Captation de l'équipe de démonstration, macro.", "Éclairage rasant.", "2026-06-10", "a_traiter",
         ["GUI-01", "MET-01"], [("marc", "personne_documentee")], [("tour_guill", "utilisation")], 980000, None, "video/mp4", "DEMO_guillochage.mp4", 1500000000)
resource("guill_manuel", None, "Manuel du tour à guillocher (copie)", "document", "source", "Copie d'un manuel d'atelier du tour à rosettes.", "Fourni par l'atelier fictif.", "Document technique, réglage des rosettes.", None, "a_verifier",
         ["GUI-01"], [], [("tour_guill", "documentation")], None, 64, "application/pdf", "DEMO_manuel_tour.pdf", 28000000)
resource("rel_itw", "rel", "Entretien croisé: point sellier et couture sur nerfs", "audio", "source", "Yves Aubry et Hélène Chappuis comparent leurs coutures.", "Enregistrement de l'équipe de démonstration.", "Entretien à deux voix.", "2026-09-15", "a_verifier",
         ["SEL-01", "REL-01"], [("yves", "personne_documentee"), ("helene", "personne_documentee")], [("fil_lin", "representation")], 2700000, None, "audio/wav", "DEMO_entretien_cuir_papier.wav", 450000000)
resource("fiche_van", None, "Fiche de restitution: le fond du panier rond", "document", "restitution", "Fiche illustrée destinée aux apprentis.", "Rédigée par l'équipe de démonstration.", "Synthèse validée avec la professionnelle.", "2026-03-01", "valide",
         ["VAN-03"], [("odile", "contributeur")], [], None, 4, "application/pdf", "DEMO_fiche_fond_panier.pdf", 2200000)
resource("ecole_audio", "ecole", "Enregistrement: retours des apprentis", "audio", "connaissance", "Retours d'apprentis après consultation de l'archive.", "Enregistrement de l'équipe de démonstration.", "Atelier de transmission.", "2026-10-21", "a_verifier",
         ["VAN-03", "MEN-01"], [("odile", "intervieweur"), ("claire", "intervieweur")], [], 2100000, None, "audio/wav", "DEMO_retours_apprentis.wav", 300000000)
ins("resources", resources); ins("files", files); ins("file_copies", copies); ins("resource_know_how", rkh); ins("resource_professionals", rpro); ins("resource_production_resources", rprod)

# ---------------------------------------------------------------- passages, transcripts, segments, annotations
SP = {}; passages = []
def passage(key, res, title, start=None, end=None, pages=None):
    SP[key] = U("sp:" + key)
    row = {"id": SP[key], "file_id": F[res], "title": title, "title_language_code": "fr"}
    if pages: row.update({"locator_type": "pages", "start_page": pages[0], "end_page": pages[1]})
    elif start is not None: row.update({"locator_type": "temps", "start_ms": start, "end_ms": end})
    else: row.update({"locator_type": "integral"})
    passages.append(A(row))
TRS = {}; transcripts = []; segs = []
def transcript(key, res, method, status, lines):
    """lines: (start_ms, end_ms, speaker_key or None, speaker_name, text)"""
    TRS[key] = U("tr:" + key)
    transcripts.append(A({"id": TRS[key], "source_file_id": F[res], "version_number": 1, "language_code": "fr", "method": method,
                          "tool_version": "démo 0.1" if method != "humaine" else None, "status": status,
                          "full_text": "\n".join(f"{n}: {t}" for _, _, _, n, t in lines)}))
    for i, (a, b, pk_, name, text) in enumerate(lines, 1):
        pkey = f"{key}:seg{i}"
        passage(pkey, res, f"Segment {i}", a, b)
        segs.append(A({"id": U("seg:" + pkey), "transcript_id": TRS[key], "source_file_id": F[res], "source_passage_id": SP[pkey], "position": i,
                       "professional_id": P.get(pk_) if pk_ else None, "speaker_name": name, "text": text, "language_code": "fr"}))

transcript("vann", "vann", "automatique_corrigee", "a_verifier", [
  (0, 4200, "odile", "Odile Margot", "Je prends six montants, les plus gros de la botte, ceux qu'on a gardés exprès."),
  (4200, 8600, "odile", "Odile Margot", "Je fends les trois premiers au poinçon, juste la largeur de la croix, pas plus."),
  (8600, 12400, "jules", "Jules Perrottet", "Pas plus long, sinon la croix travaille et tout le fond tourne."),
  (12400, 16300, "odile", "Odile Margot", "Deux tours à la paire pour bloquer. Là, sous le pouce, ça ne doit plus bouger."),
  (16300, 20500, "odile", "Odile Margot", "J'ouvre un montant à chaque passage. Si l'osier est raide, j'attends un tour de plus."),
  (20500, 25700, "jules", "Jules Perrottet", "Écoute la batte. Quand ça sonne mat, le rang est tassé."),
])
transcript("forge", "forge", "humaine", "valide", [
  (0, 38000, "raphael", "Raphaël Crettenand", "On chauffe seulement le tiers avant, sinon tout l'outil devient cassant."),
  (38000, 95000, "raphael", "Raphaël Crettenand", "Rouge cerise, régulier. Je vérifie à l'aimant: quand il ne colle plus, c'est le moment."),
  (95000, 150000, "raphael", "Raphaël Crettenand", "Dans l'huile, pointe en avant, bien droit. À plat, la lame se tord."),
  (150000, 230000, "raphael", "Raphaël Crettenand", "Je blanchis une face pour voir les couleurs monter. Paille, puis brun."),
  (230000, 320000, "raphael", "Raphaël Crettenand", "Pour la pierre, j'attends le brun-violet. Pour le bois, la paille suffit."),
  (320000, 410000, "raphael", "Raphaël Crettenand", "On recommence si la couleur dépasse le bleu. Le tranchant serait trop tendre."),
  (410000, 504000, "raphael", "Raphaël Crettenand", "La lime glisse sur le tranchant et mord sur le corps. Il est bon."),
])
transcript("ceram", "ceram", "automatique", "brouillon", [
  (0, 18000, "ines", "Inès Barras", "Je tape la motte au centre, à peu près. Le tour fera le reste."),
  (18000, 42000, "ines", "Inès Barras", "Je monte en cône, je redescends. Trois fois, parfois quatre."),
  (42000, 70000, "ines", "Inès Barras", "Quand c'est centré, la terre devient silencieuse sous les paumes."),
  (70000, 95000, "ines", "Inès Barras", "Pas trop d'eau, sinon la base ramollit et le bol s'affaisse."),
  (95000, 111000, "ines", "Inès Barras", "J'ouvre avec le pouce, en gardant le coude contre la hanche."),
])
transcript("vann_itw", "vann_itw", "humaine", "valide", [
  (0, 240000, "odile", "Odile Margot", "Le fond, c'est ce que Jules m'a appris en premier. Tout le reste en dépend."),
  (240000, 610000, "jules", "Jules Perrottet", "Moi je croisais quatre par quatre. Elle fait trois par trois, c'est plus simple pour les petits paniers."),
  (610000, 1100000, "odile", "Odile Margot", "La bordure torsadée, je ne la maîtrise pas encore. Il faut garder la tension sans blanchir le brin."),
  (1100000, 1860000, "jules", "Jules Perrottet", "Ça vient avec les mains. On ne peut pas l'écrire complètement."),
])
transcript("rel_itw", "rel_itw", "automatique_corrigee", "a_verifier", [
  (0, 600000, "yves", "Yves Aubry", "Au point sellier, si un point casse, la couture tient quand même."),
  (600000, 1400000, "helene", "Hélène Chappuis", "Sur nerfs, c'est la même idée de tension égale, mais le fil entoure le nerf."),
  (1400000, 2700000, "yves", "Yves Aubry", "Toujours la même aiguille en premier, sinon le point change d'inclinaison."),
])
# Extra passages (pages and long ranges)
passage("guill_manuel:p12", "guill_manuel", "Réglage des rosettes", pages=(12, 15))
passage("fiche_van:p2", "fiche_van", "Schéma de la croix", pages=(2, 2))
passage("tav:fente", "tav", "Fente sur maillon", 180000, 420000)
passage("guill:passes", "guill", "Passes rayonnantes", 120000, 600000)
passage("ecole:retours", "ecole_audio", "Retours sur la fiche du fond", 300000, 900000)
passage("vann_photos:all", "vann_photos", "Série complète")
ins("source_passages", passages); ins("transcripts", transcripts); ins("transcript_segments", segs)

AN = {}; ann = []
def annotate(key, sp, k, step, pro_, stype, cat, content, status, validator=None):
    AN[key] = U("an:" + key)
    row = {"id": AN[key], "source_passage_id": SP[sp], "know_how_id": K[k] if k else None, "know_how_step_id": S[(k, step)] if step else None,
           "professional_id": P.get(pro_) if pro_ else None, "statement_type": stype, "category": cat, "content": content,
           "author": "Équipe de démonstration", "validation_status": status, "language_code": "fr"}
    if validator: row.update({"validated_by_professional_id": P[validator], "validated_at": "2026-03-02T10:00:00+01:00"})
    ann.append(A(row))
annotate("v1", "vann:seg1", "VAN-03", 1, None, "observation", "geste", "Six montants choisis parmi les plus gros de la botte.", "valide", "odile")
annotate("v2", "vann:seg2", "VAN-03", 1, "odile", "propos_professionnel", "contrainte", "La fente ne doit pas dépasser la largeur de la croix.", "valide", "odile")
annotate("v3", "vann:seg3", "VAN-03", 1, "jules", "propos_professionnel", "raison", "Une fente trop longue fait travailler la croix et tourner le fond.", "valide", "jules")
annotate("v4", "vann:seg4", "VAN-03", 2, "odile", "propos_professionnel", "sensation", "La croix est bloquée quand elle ne bouge plus sous le pouce.", "a_verifier")
annotate("v5", "vann:seg5", "VAN-03", 3, None, "interpretation", "adaptation", "L'attente d'un tour supplémentaire compense probablement un osier insuffisamment trempé.", "a_verifier")
annotate("v6", "vann:seg6", "VAN-03", 4, "jules", "propos_professionnel", "sensation", "Le son mat de la batte indique un rang tassé.", "valide", "jules")
annotate("f1", "forge:seg1", "FOR-02", 1, "raphael", "propos_professionnel", "decision", "Seul le tiers avant de l'outil est chauffé.", "valide", "raphael")
annotate("f2", "forge:seg2", "FOR-02", 1, None, "observation", "geste", "Contrôle à l'aimant avant la trempe.", "valide", "raphael")
annotate("f3", "forge:seg3", "FOR-02", 2, "raphael", "propos_professionnel", "erreur", "Tremper à plat tord la lame.", "valide", "raphael")
annotate("f4", "forge:seg4", "FOR-02", 3, None, "observation", "sensation", "Montée des couleurs de revenu visible sur la face blanchie.", "a_verifier")
annotate("f5", "forge:seg5", "FOR-02", 3, "raphael", "propos_professionnel", "decision", "Brun-violet pour la pierre, paille pour le bois.", "valide", "raphael")
annotate("f6", "forge:seg6", "FOR-02", 3, None, "interpretation", "correction", "Le retour au bleu imposerait une nouvelle trempe complète.", "brouillon")
annotate("f7", "forge:seg7", "FOR-02", 4, None, "observation", "resultat", "Contrôle final à la lime sur le tranchant et le corps.", "valide", "raphael")
annotate("c1", "ceram:seg3", "CER-01", 2, "ines", "propos_professionnel", "sensation", "La terre centrée devient silencieuse sous les paumes.", "a_verifier")
annotate("c2", "ceram:seg4", "CER-01", 2, None, "interpretation", "erreur", "L'excès d'eau semble être l'erreur la plus fréquente chez les apprentis.", "brouillon")
annotate("c3", "ceram:seg2", "CER-01", 2, None, "observation", "geste", "Trois montées et descentes en cône avant centrage.", "a_verifier")
annotate("i1", "vann_itw:seg2", "VAN-03", None, "jules", "propos_professionnel", "contexte", "Variante historique: croisement quatre par quatre.", "valide", "jules")
annotate("i2", "vann_itw:seg3", "VAN-04", 2, "odile", "propos_professionnel", "contrainte", "Garder la tension sans blanchir le brin.", "valide", "odile")
annotate("t1", "tav:fente", "TAV-01", 2, None, "observation", "geste", "Le fendoir est replacé dans l'axe des rayons à chaque frappe.", "a_verifier")
annotate("t2", "tav:fente", "TAV-01", 2, None, "interpretation", "raison", "Fendre dans les rayons limite le tuilage du tavillon.", "brouillon")
annotate("g1", "guill:passes", "GUI-01", 3, None, "observation", "geste", "Vitesse de manivelle constante sur chaque passe.", "a_verifier")
annotate("g2", "guill_manuel:p12", "GUI-01", 1, None, "observation", "contexte", "Le manuel associe une rosette à chaque famille de motifs.", "valide", "marc")
annotate("s1", "rel_itw:seg1", "SEL-01", None, "yves", "propos_professionnel", "raison", "Le point sellier tient même si un point casse.", "valide", "yves")
annotate("s2", "rel_itw:seg2", "REL-01", 2, "helene", "propos_professionnel", "geste", "Le fil entoure le nerf avec une tension égale.", "a_verifier")
annotate("e1", "ecole:retours", "VAN-03", None, None, "observation", "resultat", "Les apprentis retrouvent l'étape 3 grâce au passage vidéo cité.", "a_verifier")
ins("annotations", ann)

# ---------------------------------------------------------------- documented practices
DP = {}; practices = []; psteps = []; psrc = []
def practice(key, pro_, trade_, k, title, cond, desc, status, place_, validator=None, ver=1):
    DP[key] = U("dp:" + key)
    row = {"id": DP[key], "professional_id": P[pro_], "trade_id": TR[trade_], "know_how_id": K[k], "version_number": ver, "title": title,
           "practice_conditions": cond, "description": desc, "location_id": LOC[place_], "validation_status": status, "language_code": "fr"}
    if validator: row.update({"validated_by_professional_id": P[validator], "validated_at": "2026-03-05T16:00:00+01:00"})
    practices.append(A(row))
def pstep(key, i, k, ref, title, desc, **kw):
    sid = U(f"ps:{key}:{i}")
    row = {"id": sid, "practice_id": DP[key], "know_how_id": K[k], "reference_step_id": S.get((k, ref)) if ref else None, "position": i,
           "title": title, "description": desc, "language_code": "fr"}
    row.update(kw); psteps.append(A(row)); return sid
def psource(key, k, step_id, sp, stype, note, seg=None, an=None):
    psrc.append(A({"id": U(f"psrc:{key}:{sp}:{stype}:{seg}:{an}"), "practice_id": DP[key], "know_how_id": K[k], "practice_step_id": step_id,
                   "source_passage_id": SP[sp], "source_type": stype, "transcript_segment_id": U("seg:" + seg) if seg else None,
                   "annotation_id": AN[an] if an else None, "assignment_notes": note}))

practice("odile-fond", "odile", "VANN", "VAN-03", "Le fond rond selon Odile Margot", "Osier brun trempé la veille, paniers de 25 à 35 cm.",
         "Méthode trois par trois, ouverture progressive selon la raideur de l'osier.", "valide", "vann", "odile")
a = pstep("odile-fond", 1, "VAN-03", 1, "Croix trois par trois", "Fente limitée à la largeur de la croix.", decisions="Six montants pour 30 cm.")
b = pstep("odile-fond", 2, "VAN-03", 2, "Deux tours à la paire", "Bloquer la croix avant d'ouvrir.", sensations="La croix ne bouge plus sous le pouce.")
c = pstep("odile-fond", 3, "VAN-03", 3, "Ouverture selon l'osier", "Ouvrir un montant par passage, ou un tour plus tard si l'osier est raide.", adaptations="Un tour d'attente pour l'osier raide.")
d = pstep("odile-fond", 4, "VAN-03", 4, "Tassage à l'oreille", "Tasser à la batte tous les trois tours.", sensations="Son mat.")
psource("odile-fond", "VAN-03", a, "vann:seg2", "transcription", "Propos sur la longueur de fente.", seg="vann:seg2")
psource("odile-fond", "VAN-03", a, "vann:seg3", "annotation", "Raison donnée par le transmetteur.", an="v3")
psource("odile-fond", "VAN-03", b, "vann:seg4", "passage", "Plan rapproché du blocage.")
psource("odile-fond", "VAN-03", c, "vann:seg5", "annotation", "Interprétation à vérifier.", an="v5")
psource("odile-fond", "VAN-03", d, "vann:seg6", "transcription", "Remarque sur le son de la batte.", seg="vann:seg6")
psource("odile-fond", "VAN-03", None, "fiche_van:p2", "passage", "Schéma de restitution validé.")

practice("jules-fond", "jules", "VANN", "VAN-03", "Le fond rond selon Jules Perrottet (variante historique)", "Osier d'une ancienne parcelle, grands paniers de marché.",
         "Croisement quatre par quatre, décrit en entretien.", "a_verifier", "vann")
e = pstep("jules-fond", 1, "VAN-03", 1, "Croix quatre par quatre", "Huit montants croisés quatre par quatre.")
psource("jules-fond", "VAN-03", e, "vann_itw:seg2", "annotation", "Variante décrite en entretien.", an="i1")

practice("raphael-trempe", "raphael", "FORGE", "FOR-02", "Trempe d'un ciseau de tailleur à la Forge des Dranses", "Acier C70, huile à 50 degrés, lumière tamisée.",
         "Trempe à l'huile et revenu au brun-violet pour la pierre.", "valide", "forge", "raphael")
f1 = pstep("raphael-trempe", 1, "FOR-02", 1, "Chauffe du tiers avant", "Chauffe régulière contrôlée à l'aimant.")
f2 = pstep("raphael-trempe", 2, "FOR-02", 2, "Trempe pointe en avant", "Mouvement vertical dans l'huile.", common_errors="Trempe à plat.")
f3 = pstep("raphael-trempe", 3, "FOR-02", 3, "Revenu brun-violet", "Arrêt au brun-violet pour un ciseau de tailleur.", decisions="Brun-violet pour la pierre.")
f4 = pstep("raphael-trempe", 4, "FOR-02", 4, "Contrôle à la lime", "La lime glisse sur le tranchant.")
psource("raphael-trempe", "FOR-02", f1, "forge:seg1", "annotation", "Décision de chauffe partielle.", an="f1")
psource("raphael-trempe", "FOR-02", f1, "forge:seg2", "transcription", "Contrôle à l'aimant.", seg="forge:seg2")
psource("raphael-trempe", "FOR-02", f2, "forge:seg3", "annotation", "Erreur à éviter.", an="f3")
psource("raphael-trempe", "FOR-02", f3, "forge:seg5", "annotation", "Choix de la couleur de revenu.", an="f5")
psource("raphael-trempe", "FOR-02", f4, "forge:seg7", "transcription", "Critère de réussite.", seg="forge:seg7")

practice("ines-centrage", "ines", "CERAM", "CER-01", "Centrage du grès selon Inès Barras", "Grès chamotté, tour électrique, bols de 12 cm.",
         "Trois montées en cône, eau limitée.", "a_verifier", "ceram")
g1 = pstep("ines-centrage", 1, "CER-01", 2, "Montées en cône", "Trois montées et descentes.", sensations="Terre silencieuse.")
psource("ines-centrage", "CER-01", g1, "ceram:seg3", "annotation", "Sensation de centrage.", an="c1")
psource("ines-centrage", "CER-01", g1, "ceram:seg2", "transcription", "Description du geste.", seg="ceram:seg2")

practice("armand-fente", "armand", "TAV", "TAV-01", "Fente des tavillons selon Armand Vuadens", "Épicéa de 1400 m, abattu en janvier.",
         "Fente sur maillon dans l'axe des rayons.", "brouillon", "tav")
h1 = pstep("armand-fente", 1, "TAV-01", 2, "Fente dans les rayons", "Replacer le fendoir à chaque frappe.")
psource("armand-fente", "TAV-01", h1, "tav:fente", "annotation", "Observation du placement.", an="t1")

practice("marc-guill", "marc", "GUILL", "GUI-01", "Décor rayonnant selon Marc Jeanneret", "Cadran argent, rosette à 24 bosses.",
         "Passes de 0,05 mm, burin repassé toutes les dix passes.", "a_verifier", "guill")
m1 = pstep("marc-guill", 1, "GUI-01", 1, "Rosette à 24 bosses", "Choix de la rosette du motif.")
m2 = pstep("marc-guill", 2, "GUI-01", 3, "Passes régulières", "Vitesse constante de manivelle.")
psource("marc-guill", "GUI-01", m1, "guill_manuel:p12", "annotation", "Référence au manuel.", an="g2")
psource("marc-guill", "GUI-01", m2, "guill:passes", "annotation", "Observation macro.", an="g1")

practice("yves-sellier", "yves", "SELL", "SEL-01", "Point sellier pour harnais selon Yves Aubry", "Cuir de 4 mm, fil de lin poissé.",
         "Même aiguille en premier, serrage jusqu'à ce que le fil morde.", "valide", "sell", "yves")
y1 = pstep("yves-sellier", 1, "SEL-01", 2, "Deux aiguilles, même ordre", "Toujours la même aiguille en premier.")
psource("yves-sellier", "SEL-01", y1, "rel_itw:seg1", "annotation", "Raison de la solidité.", an="s1")
psource("yves-sellier", "SEL-01", y1, "rel_itw:seg3", "transcription", "Ordre des aiguilles.", seg="rel_itw:seg3")

practice("helene-nerfs", "helene", "REL", "REL-01", "Couture sur nerfs selon Hélène Chappuis", "Registres in-quarto, nerfs doubles.",
         "Tension égale à chaque cahier.", "brouillon", "rel")
z1 = pstep("helene-nerfs", 1, "REL-01", 2, "Entourer le nerf", "Tension égale à chaque cahier.")
psource("helene-nerfs", "REL-01", z1, "rel_itw:seg2", "annotation", "Comparaison avec le point sellier.", an="s2")
ins("documented_practices", practices); ins("practice_steps", psteps); ins("practice_sources", psrc)

# ---------------------------------------------------------------- agreements and rights
AG = {}; ags = []; rights = []
def agreement(key, title, pro_, status, evidence, signed, cond):
    AG[key] = U("ag:" + key)
    ags.append(A({"id": AG[key], "title": title, "professional_id": P[pro_], "organization_id": ORG["assoc"], "evidence_resource_id": RES.get(evidence) if evidence else None,
                  "status": status, "signed_on": signed, "conditions": cond}))
agreement("odile", "Accord de collecte et d'usage, Odile Margot", "odile", "signe", "vann_accord", "2026-02-10", "Consultation interne et école partenaire. Diffusion publique d'extraits après validation.")
agreement("armand", "Accord de collecte, Armand Vuadens", "armand", "signe", "tav_accord", "2026-03-18", "Conservation et consultation interne uniquement.")
agreement("raphael", "Accord de collecte, Raphaël Crettenand", "raphael", "brouillon", None, None, "En attente de signature. Aucun usage hors conservation.")
agreement("ines", "Accord de collecte, Inès Barras", "ines", "signe", "ceram_accord", "2026-05-06", "Diffusion libre des vidéos de tournage avec mention du nom.")
agreement("jules", "Accord de collecte, Jules Perrottet", "jules", "revoque", None, None, "Révoqué à la demande de la personne pour la diffusion. Conservation maintenue.")
def right(key, res, ag, usage, decision, audience, frm=None, until=None, cond=None, acc=None):
    rights.append(A({"id": U("right:" + key), "resource_id": RES[res], "agreement_id": AG[ag], "usage": usage, "decision": decision,
                     "target_audience": audience, "authorized_from": frm, "authorized_until": until, "access_condition": acc, "conditions": cond}))
right("v-cons", "vann", "odile", "conservation", "autorise", "interne", "2026-02-10")
right("v-consult", "vann", "odile", "consultation", "autorise", "école partenaire", "2026-02-10", "2031-02-10", "Accès sur compte nominatif.", "compte école")
right("v-diff", "vann", "odile", "diffusion", "en_attente", "public", None, None, "Extraits à valider par la professionnelle.")
right("v-ia", "vann", "odile", "ia_transmission_interne", "autorise", "interne", "2026-02-10", None, "Réponses citant toujours la source.")
right("v-ext", "vann", "odile", "entrainement_ia_externe", "interdit", "tous")
right("vi-cons", "vann_itw", "jules", "conservation", "autorise", "interne")
right("vi-diff", "vann_itw", "jules", "diffusion", "interdit", "public", None, None, "Accord révoqué pour la diffusion.")
right("t-cons", "tav", "armand", "conservation", "autorise", "interne", "2026-03-18")
right("t-diff", "tav", "armand", "diffusion", "interdit", "public")
right("f-cons", "forge", "raphael", "conservation", "en_attente", "interne", None, None, "Accord non signé.")
right("c-cons", "ceram", "ines", "conservation", "autorise", "interne", "2026-05-06")
right("c-diff", "ceram", "ines", "diffusion", "autorise", "public", "2026-05-06", None, "Mention du nom obligatoire.")
right("c-reu", "ceram", "ines", "reutilisation", "en_attente", "écoles", None, None, "Demande en cours.")
right("fv-diff", "fiche_van", "odile", "diffusion", "autorise", "public", "2026-03-01")
ins("agreements", ags); ins("resource_rights", rights)

# ---------------------------------------------------------------- translations
ins("translations", [
  A({"id": U("tl:1"), "know_how_id": K["VAN-03"], "field_name": "title", "language_code": "en", "translated_text": "Building the base of a round basket", "review_status": "approved"}),
  A({"id": U("tl:2"), "know_how_id": K["FOR-02"], "field_name": "title", "language_code": "en", "translated_text": "Hardening and tempering a chisel", "review_status": "approved"}),
  A({"id": U("tl:3"), "know_how_id": K["TAV-01"], "field_name": "title", "language_code": "de", "translated_text": "Schindeln aus Fichte spalten", "review_status": "in_review"}),
  A({"id": U("tl:4"), "annotation_id": AN["v6"], "field_name": "content", "language_code": "en", "translated_text": "The dull sound of the rapping iron means the row is packed.", "review_status": "draft"}),
])

# ---------------------------------------------------------------- write
order_delete = ["translations", "resource_rights", "agreements", "practice_sources", "practice_steps", "documented_practices", "annotations",
  "transcript_segments", "transcripts", "source_passages", "resource_production_resources", "resource_professionals", "resource_know_how",
  "file_copies", "files", "resources", "collection_session_professionals", "collection_sessions", "professional_know_how", "step_know_how",
  "know_how_relationships", "know_how_production_resources", "know_how_trades", "know_how_steps", "know_how", "production_resources",
  "professional_affiliations", "professional_trades", "professionals", "locations", "organizations", "trades", "archive_collection_external_members"]
head = "-- [DEMO] seed, generated by gen_seed.py. All data is fictional.\nbegin;\nset constraints all deferred;\n"
for t in order_delete: head += f"delete from public.{t} where archive_collection_id = '{AC}';\n"
head += f"delete from public.archive_collections where id = '{AC}';\n"
sql = head + "\n".join(out) + "\ncommit;\n"
open(os.path.join(os.path.dirname(__file__), "seed.sql"), "w").write(sql)
print(len(sql), "bytes")
