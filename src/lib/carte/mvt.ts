// Lecture des tuiles vectorielles (format Mapbox Vector Tile, protobuf), sans dépendance.
// - `lireTuile` (lot 4, QUE-25), pour les tuiles de densité de GBIF : pour chaque objet d'une
//   couche, ses propriétés et le centre de sa géométrie (point, ou centre d'un hexagone).
// - `lireGeometries` (QUE-53), pour le fond OpenStreetMap d'« Autour de moi » : la géométrie
//   entière des objets, seulement pour les couches demandées (les autres sont sautées sans être lues).
// Coordonnées de tuile (0 à `etendue`).
//
// Format : https://github.com/mapbox/vector-tile-spec (version 2).

export interface ObjetTuile {
  /** Centre de l'objet, en coordonnées de tuile. */
  x: number;
  y: number;
  proprietes: Record<string, string | number | boolean>;
}

export interface CoucheTuile {
  nom: string;
  etendue: number;
  objets: ObjetTuile[];
}

/** Lecteur protobuf minimal : entiers variables, longueurs, nombres à virgule. */
class Lecteur {
  position = 0;
  private readonly octets: Uint8Array;
  readonly fin: number;
  constructor(octets: Uint8Array, fin = octets.length) {
    this.octets = octets;
    this.fin = fin;
  }

  get termine(): boolean {
    return this.position >= this.fin;
  }

  varint(): number {
    let resultat = 0;
    let decalage = 0;
    for (;;) {
      if (this.position >= this.fin) throw new Error("Tuile tronquée.");
      const octet = this.octets[this.position++] ?? 0;
      resultat += (octet & 0x7f) * 2 ** decalage;
      if (octet < 0x80) return resultat;
      decalage += 7;
      if (decalage > 63) throw new Error("Entier trop long.");
    }
  }

  /** Sous-lecteur pour un champ de longueur donnée (message, chaîne, liste compactée). */
  sousLecteur(): Lecteur {
    const longueur = this.varint();
    const debut = this.position;
    this.position += longueur;
    if (this.position > this.fin) throw new Error("Tuile tronquée.");
    const lecteur = new Lecteur(this.octets, this.position);
    lecteur.position = debut;
    return lecteur;
  }

  texte(): string {
    const l = this.sousLecteur();
    return new TextDecoder().decode(this.octets.subarray(l.position, l.fin));
  }

  flottant(octets: 4 | 8): number {
    const vue = new DataView(this.octets.buffer, this.octets.byteOffset + this.position, octets);
    this.position += octets;
    return octets === 4 ? vue.getFloat32(0, true) : vue.getFloat64(0, true);
  }

  /** Saute un champ selon son type de fil. */
  sauter(type: number): void {
    if (type === 0) this.varint();
    else if (type === 1) this.position += 8;
    else if (type === 2) this.position += this.varint();
    else if (type === 5) this.position += 4;
    else throw new Error(`Type de champ inconnu : ${type}.`);
  }
}

const zigzag = (n: number) => (n % 2 === 0 ? n / 2 : -(n + 1) / 2);

function lireValeur(l: Lecteur): string | number | boolean {
  let valeur: string | number | boolean = "";
  while (!l.termine) {
    const cle = l.varint();
    const champ = Math.floor(cle / 8);
    const type = cle & 7;
    if (champ === 1) valeur = l.texte();
    else if (champ === 2) valeur = l.flottant(4);
    else if (champ === 3) valeur = l.flottant(8);
    else if (champ === 4 || champ === 5) valeur = l.varint();
    else if (champ === 6) valeur = zigzag(l.varint());
    else if (champ === 7) valeur = l.varint() !== 0;
    else l.sauter(type);
  }
  return valeur;
}

/** Centre d'une géométrie : moyenne des sommets (suffisant pour un point ou un hexagone). */
function centre(commandes: number[]): { x: number; y: number } | undefined {
  let x = 0;
  let y = 0;
  let somme = { x: 0, y: 0, n: 0 };
  for (let i = 0; i < commandes.length; ) {
    const commande = commandes[i++] ?? 0;
    const id = commande & 7;
    const nombre = commande >> 3;
    if (id === 7) continue; // fermeture
    for (let k = 0; k < nombre; k++) {
      x += zigzag(commandes[i++] ?? 0);
      y += zigzag(commandes[i++] ?? 0);
      somme = { x: somme.x + x, y: somme.y + y, n: somme.n + 1 };
    }
  }
  return somme.n ? { x: somme.x / somme.n, y: somme.y / somme.n } : undefined;
}

/** Objet brut : étiquettes (clés et valeurs), type de géométrie et commandes. */
interface ObjetBrut {
  proprietes: Record<string, string | number | boolean>;
  type: number;
  commandes: number[];
}

/** Choix d'un objet d'après sa couche, ses propriétés et son type, avant de décoder sa géométrie. */
export type FiltreObjet = (couche: string, proprietes: Record<string, string | number | boolean>, type: number) => boolean;

function lireCouche(l: Lecteur, filtre?: FiltreObjet, champs?: ReadonlySet<string>): { nom: string; etendue: number; objets: ObjetBrut[] } {
  let nom = "";
  let etendue = 4096;
  const cles: string[] = [];
  // Valeurs lues seulement quand un objet s'en sert (une tuile d'OpenStreetMap porte chaque nom en dizaines de langues).
  const brutesValeurs: Lecteur[] = [];
  const valeurs: (string | number | boolean | undefined)[] = [];
  const brutes: Lecteur[] = [];
  while (!l.termine) {
    const cle = l.varint();
    const champ = Math.floor(cle / 8);
    const type = cle & 7;
    if (champ === 1) nom = l.texte();
    else if (champ === 2) brutes.push(l.sousLecteur());
    else if (champ === 3) cles.push(l.texte());
    else if (champ === 4) brutesValeurs.push(l.sousLecteur());
    else if (champ === 5) etendue = l.varint();
    else l.sauter(type);
  }
  const objets: ObjetBrut[] = [];
  for (const f of brutes) {
    const etiquettes: number[] = [];
    let geometrie: Lecteur | undefined;
    let typeGeometrie = 0;
    while (!f.termine) {
      const cle = f.varint();
      const champ = Math.floor(cle / 8);
      const type = cle & 7;
      if (champ === 2 && type === 2) {
        const liste = f.sousLecteur();
        while (!liste.termine) etiquettes.push(liste.varint());
        f.position = liste.fin;
      } else if (champ === 4 && type === 2) {
        // Géométrie décodée seulement si l'objet est gardé (souvent la plus grosse partie de la tuile).
        geometrie = f.sousLecteur();
        f.position = geometrie.fin;
      } else if (champ === 3 && type === 0) typeGeometrie = f.varint();
      else f.sauter(type);
    }
    const proprietes: ObjetBrut["proprietes"] = {};
    for (let i = 0; i + 1 < etiquettes.length; i += 2) {
      const k = cles[etiquettes[i] ?? -1];
      if (k === undefined || (champs && !champs.has(k))) continue;
      const iv = etiquettes[i + 1] ?? -1;
      const brute = brutesValeurs[iv];
      if (!brute) continue;
      const v = (valeurs[iv] ??= lireValeur(brute)); // lue une seule fois
      proprietes[k] = v;
    }
    if (filtre && !filtre(nom, proprietes, typeGeometrie)) continue;
    const commandes: number[] = [];
    while (geometrie && !geometrie.termine) commandes.push(geometrie.varint());
    objets.push({ proprietes, type: typeGeometrie, commandes });
  }
  return { nom, etendue, objets };
}

/** Couches d'une tuile, lues par `lire` ; `garder` choisit les couches par leur nom avant de les lire. */
function parcourir<T>(octets: Uint8Array, lire: (l: Lecteur) => T | undefined, garder: (nom: string) => boolean = () => true): T[] {
  const l = new Lecteur(octets);
  const couches: T[] = [];
  while (!l.termine) {
    const cle = l.varint();
    if (Math.floor(cle / 8) === 3 && (cle & 7) === 2) {
      const sous = l.sousLecteur();
      if (garder(nomDeLaCouche(sous))) {
        const couche = lire(sous);
        if (couche) couches.push(couche);
      }
      l.position = sous.fin;
    } else l.sauter(cle & 7);
  }
  return couches;
}

/** Nom d'une couche (champ 1, le premier en pratique), sans lire ses objets. */
function nomDeLaCouche(couche: Lecteur): string {
  const debut = couche.position;
  let nom = "";
  while (!couche.termine) {
    const cle = couche.varint();
    if (Math.floor(cle / 8) === 1 && (cle & 7) === 2) {
      nom = couche.texte();
      break;
    }
    couche.sauter(cle & 7);
  }
  couche.position = debut;
  return nom;
}

/** Couches d'une tuile vectorielle. Lève une erreur si la tuile est illisible. */
export function lireTuile(octets: Uint8Array): CoucheTuile[] {
  return parcourir(octets, (l) => {
    const { nom, etendue, objets } = lireCouche(l);
    return {
      nom,
      etendue,
      objets: objets.flatMap((o) => {
        const c = centre(o.commandes);
        return c ? [{ ...c, proprietes: o.proprietes }] : [];
      }),
    };
  });
}

/** Objet avec sa géométrie : point (1), ligne (2) ou polygone (3). */
export interface ObjetGeometrie {
  type: 1 | 2 | 3;
  proprietes: Record<string, string | number | boolean>;
  /** Parties de la géométrie (points, lignes ou anneaux), chacune en [x0, y0, x1, y1…]. */
  parties: number[][];
}

export interface CoucheGeometrie {
  nom: string;
  etendue: number;
  objets: ObjetGeometrie[];
}

/** Parties d'une géométrie : chaque « aller à » commence une nouvelle partie. */
function parties(commandes: number[]): number[][] {
  const resultat: number[][] = [];
  let partie: number[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < commandes.length; ) {
    const commande = commandes[i++] ?? 0;
    const id = commande & 7;
    const nombre = commande >> 3;
    if (id === 7) continue; // fermeture : l'anneau se referme à l'affichage
    for (let k = 0; k < nombre; k++) {
      x += zigzag(commandes[i++] ?? 0);
      y += zigzag(commandes[i++] ?? 0);
      if (id === 1) {
        if (partie.length) resultat.push(partie);
        partie = [];
      }
      partie.push(x, y);
    }
  }
  if (partie.length) resultat.push(partie);
  return resultat;
}

/**
 * Couches demandées d'une tuile vectorielle, avec la géométrie de leurs objets (seulement ceux que
 * garde `filtre`, s'il y en a un). Lève une erreur si la tuile est illisible.
 */
export function lireGeometries(octets: Uint8Array, noms: ReadonlySet<string>, filtre?: FiltreObjet, champs?: ReadonlySet<string>): CoucheGeometrie[] {
  return parcourir(
    octets,
    (l) => {
      const { nom, etendue, objets } = lireCouche(l, filtre, champs);
      return {
        nom,
        etendue,
        objets: objets.flatMap((o) => (o.type >= 1 && o.type <= 3 ? [{ type: o.type as 1 | 2 | 3, proprietes: o.proprietes, parties: parties(o.commandes) }] : [])),
      };
    },
    (nom) => noms.has(nom),
  );
}
