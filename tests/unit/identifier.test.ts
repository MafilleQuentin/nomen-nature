// « Identifier une plante » (lot 9, QUE-38 et QUE-39) : règles des photos partagées par le navigateur et
// le serveur, réponse de Pl@ntNet, compteurs et serveur de l'identification (cloudflare:workers doublé).
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CompteurIdentifications } from "../../src/lib/identifier/compteur.ts";
import { dimensionsReduites, estImage, estPartie, MAX_OCTETS, MAX_PHOTOS, PARTIES } from "../../src/lib/identifier/photos.ts";
import {
  adresseIdentification,
  corpsIdentification,
  jourUtc,
  LIMITE_VISITEUR,
  lireIssue,
  partiesDesPhotos,
  prochainMinuit,
  propositions,
  reponseEssai,
  SEUIL_QUOTA,
  typeDeLImage,
  verifierPhotos,
} from "../../src/lib/identifier/plantnet.ts";
import { empreinte, identifier } from "../../src/lib/identifier/serveur.ts";

const environnement = env as Record<string, unknown>;

describe("photos d'une identification", () => {
  it("réduit le petit côté à 1 280 px, sans jamais agrandir", () => {
    expect(dimensionsReduites(4000, 3000)).toEqual([1707, 1280]);
    expect(dimensionsReduites(3000, 4000)).toEqual([1280, 1707]);
    expect(dimensionsReduites(800, 600)).toEqual([800, 600]);
    expect(dimensionsReduites(1, 1)).toEqual([1, 1]);
  });

  it("reconnaît une image par son type ou son extension (HEIC compris)", () => {
    expect(estImage("image/jpeg", "a.jpg")).toBe(true);
    expect(estImage("", "IMG_0001.HEIC")).toBe(true);
    expect(estImage("text/plain", "notes.txt")).toBe(false);
  });

  it("parties de la plante de Pl@ntNet, « je ne sais pas » d'abord ; 5 photos au plus", () => {
    expect(PARTIES[0]).toBe("auto");
    expect(estPartie("leaf")).toBe(true);
    expect(estPartie("racine")).toBe(false);
    expect(MAX_PHOTOS).toBe(5);
  });
});

// ——— QUE-39 : vérification de l'envoi, réponse de Pl@ntNet, compteurs et serveur ———

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);

describe("envoi vérifié par le serveur", () => {
  it("type réel d'après les premiers octets", () => {
    expect(typeDeLImage(JPEG)).toBe("image/jpeg");
    expect(typeDeLImage(PNG)).toBe("image/png");
    expect(typeDeLImage(new TextEncoder().encode("<svg"))).toBeUndefined();
  });

  it("une partie par photo, ou la même pour toutes ; « auto » si inconnue", () => {
    expect(partiesDesPhotos(["leaf", "flower"], 2)).toEqual(["leaf", "flower"]);
    expect(partiesDesPhotos(["bark"], 3)).toEqual(["bark", "bark", "bark"]);
    expect(partiesDesPhotos(["racine"], 1)).toEqual(["auto"]);
    expect(partiesDesPhotos([], 2)).toEqual(["auto", "auto"]);
  });

  it("de 1 à 5 photos JPEG ou PNG de 10 Mo au plus", () => {
    const photo = (octets: Uint8Array) => ({ nom: "p.jpg", octets });
    expect(verifierPhotos([], [])).toBe("aucune");
    expect(verifierPhotos([photo(new Uint8Array())], [])).toBe("aucune");
    expect(
      verifierPhotos(
        Array.from({ length: 6 }, () => photo(JPEG)),
        [],
      ),
    ).toBe("trop");
    expect(verifierPhotos([photo(new TextEncoder().encode("GIF89a"))], [])).toBe("format");
    const lourde = new Uint8Array(MAX_OCTETS + 1);
    lourde.set(JPEG);
    expect(verifierPhotos([photo(lourde)], [])).toBe("poids");
    expect(verifierPhotos([photo(JPEG), photo(PNG)], ["leaf"])).toEqual([
      { nom: "p.jpg", type: "image/jpeg", octets: JPEG, partie: "leaf" },
      { nom: "p.jpg", type: "image/png", octets: PNG, partie: "leaf" },
    ]);
  });

  it("demande à Pl@ntNet : clé, langue et 3 propositions ; chaque image suivie de sa partie", () => {
    const adresse = new URL(adresseIdentification("CLE", "fr"));
    expect(`${adresse.origin}${adresse.pathname}`).toBe("https://my-api.plantnet.org/v2/identify/all");
    expect(adresse.searchParams.get("api-key")).toBe("CLE");
    expect(adresse.searchParams.get("lang")).toBe("fr");
    expect(adresse.searchParams.get("nb-results")).toBe("3");
    const corps = corpsIdentification([
      { nom: "a.jpg", type: "image/jpeg", octets: JPEG, partie: "leaf" },
      { nom: "b.png", type: "image/png", octets: PNG, partie: "flower" },
    ]);
    expect(corps.getAll("organs")).toEqual(["leaf", "flower"]);
    expect(corps.getAll("images")).toHaveLength(2);
  });

  it("réponse de Pl@ntNet : propositions triées, 404 non reconnue, 429 quota, le reste indisponible", () => {
    const essai = reponseEssai("feuille.jpg");
    const issue = lireIssue(essai.statut, essai.corps);
    expect(issue).toMatchObject({ etat: "resultats", restant: 420 });
    if (issue.etat !== "resultats") throw new Error("résultats attendus");
    expect(issue.propositions.map((p) => [p.nomLatin, p.nomCourant, p.score])).toEqual([
      ["Quercus robur", "Chêne pédonculé", 0.87],
      ["Quercus petraea", "Chêne sessile", 0.09],
      ["Quercus pubescens", "Chêne pubescent", 0.02],
    ]);
    expect(lireIssue(404, undefined)).toEqual({ etat: "non-reconnue" });
    expect(lireIssue(429, undefined)).toEqual({ etat: "quota" });
    expect(lireIssue(503, undefined)).toEqual({ etat: "indisponible" });
    expect(lireIssue(200, { results: [] })).toEqual({ etat: "non-reconnue" });
    const deux = propositions({
      results: [
        { score: 0.1, species: { scientificNameWithoutAuthor: "A" } },
        { score: 0.6, species: { scientificNameWithoutAuthor: "B" } },
      ],
    });
    expect(deux.map((p) => p.nomLatin)).toEqual(["B", "A"]);
  });

  it("jour UTC et prochain minuit UTC", () => {
    const date = new Date("2026-12-02T23:30:00+01:00");
    expect(jourUtc(date)).toBe("2026-12-02");
    expect(new Date(prochainMinuit(date)).toISOString()).toBe("2026-12-03T00:00:00.000Z");
  });
});

/** Stockage de Durable Object en mémoire, avec son alarme. */
function stockage() {
  const valeurs = new Map<string, unknown>();
  const etat = { alarme: null as number | null };
  return {
    valeurs,
    etat,
    get: async <T>(cle: string) => valeurs.get(cle) as T | undefined,
    put: async (cle: string, valeur: unknown) => void valeurs.set(cle, valeur),
    deleteAll: async () => valeurs.clear(),
    getAlarm: async () => etat.alarme,
    setAlarm: async (moment: number) => void (etat.alarme = moment),
  };
}

const nouveauCompteur = (memoire = stockage()) => new CompteurIdentifications({ storage: memoire } as never, {} as never);

describe("compteurs (Durable Object)", () => {
  it("20 identifications par jour, puis refus ; un nouveau jour repart de zéro ; tout est effacé à minuit", async () => {
    const memoire = stockage();
    const compteur = nouveauCompteur(memoire);
    for (let i = 1; i <= LIMITE_VISITEUR; i++) expect(await compteur.reserver("2026-12-02", LIMITE_VISITEUR)).toEqual({ accepte: true, nombre: i });
    expect(await compteur.reserver("2026-12-02", LIMITE_VISITEUR)).toEqual({ accepte: false, nombre: LIMITE_VISITEUR });
    expect(memoire.etat.alarme).toBe(prochainMinuit());
    expect(await compteur.reserver("2026-12-03", LIMITE_VISITEUR)).toEqual({ accepte: true, nombre: 1 });
    await compteur.alarm();
    expect(memoire.valeurs.size).toBe(0);
  });

  it("quota du jour de Pl@ntNet noté, oublié le lendemain", async () => {
    const compteur = nouveauCompteur();
    expect(await compteur.restant("2026-12-02")).toBeUndefined();
    await compteur.noterRestant("2026-12-02", 37);
    expect(await compteur.restant("2026-12-02")).toBe(37);
    expect(await compteur.restant("2026-12-03")).toBeUndefined();
  });
});

describe("serveur de l'identification", () => {
  /** Envoi du formulaire, comme le navigateur. */
  const envoi = (fichiers: { nom: string; octets: Uint8Array }[], parties: string[] = [], ip = "203.0.113.7") => {
    const donnees = new FormData();
    for (const f of fichiers) donnees.append("photo", new Blob([f.octets as Uint8Array<ArrayBuffer>], { type: "image/jpeg" }), f.nom);
    for (const p of parties) donnees.append("partie", p);
    return new Request("http://localhost/fr/identifier", { method: "POST", body: donnees, headers: { "CF-Connecting-IP": ip } });
  };
  const photo = (nom = "a.jpg") => [{ nom, octets: JPEG }];

  /** Compteurs en mémoire, comme les Durable Objects. */
  const compteurs = () => {
    const instances = new Map<string, CompteurIdentifications>();
    return {
      instances,
      idFromName: (nom: string) => ({ toString: () => nom }),
      get: (id: { toString(): string }) => {
        const nom = id.toString();
        if (!instances.has(nom)) instances.set(nom, nouveauCompteur());
        return instances.get(nom) as CompteurIdentifications;
      },
    };
  };

  beforeEach(() => {
    for (const cle of Object.keys(environnement)) delete environnement[cle];
    vi.unstubAllGlobals();
  });

  it("sans clé : « Bientôt disponible » (site de test avant QUE-37)", async () => {
    environnement["ENVIRONNEMENT"] = "test";
    expect(await identifier(envoi(photo()), "fr")).toEqual({ etat: "bientot" });
  });

  it("en local sans clé : réponses d'essai choisies par le nom de la photo", async () => {
    environnement["ENVIRONNEMENT"] = "local";
    expect(await identifier(envoi(photo("feuille.jpg")), "fr")).toMatchObject({ etat: "resultats" });
    expect(await identifier(envoi(photo("inconnue.jpg")), "fr")).toEqual({ etat: "non-reconnue" });
    expect(await identifier(envoi(photo("quota.jpg")), "fr")).toEqual({ etat: "limite", raison: "quota" });
    expect(await identifier(envoi(photo("limite.jpg")), "fr")).toEqual({ etat: "limite", raison: "visiteur" });
    expect(await identifier(envoi(photo("panne.jpg")), "fr")).toEqual({ etat: "indisponible" });
    expect(await identifier(envoi([{ nom: "texte.jpg", octets: new TextEncoder().encode("bonjour") }]), "fr")).toEqual({ etat: "invalide", erreur: "format" });
  });

  it("avec la clé : appelle Pl@ntNet, note le quota, refuse au-delà de 20 par visiteur et sous le seuil du quota", async () => {
    const espaces = compteurs();
    environnement["PLANTNET_CLE"] = "CLE-SECRETE";
    environnement["COMPTEUR_IDENTIFICATIONS"] = espaces;
    const appels: { adresse: string; organs: FormDataEntryValue[] }[] = [];
    let restant = 300;
    vi.stubGlobal("fetch", async (adresse: string, options: { body: FormData }) => {
      appels.push({ adresse, organs: options.body.getAll("organs") });
      const corps = { ...reponseEssai("feuille.jpg").corps, remainingIdentificationRequests: restant };
      return new Response(JSON.stringify(corps), { status: 200 });
    });
    const resultat = await identifier(
      envoi(
        [
          { nom: "a.jpg", octets: JPEG },
          { nom: "b.jpg", octets: JPEG },
        ],
        ["leaf", "flower"],
      ),
      "en",
    );
    expect(resultat).toMatchObject({ etat: "resultats" });
    expect(appels[0]?.adresse).toContain("api-key=CLE-SECRETE");
    expect(appels[0]?.adresse).toContain("lang=en");
    expect(appels[0]?.organs).toEqual(["leaf", "flower"]);
    expect(await espaces.get(espaces.idFromName("quota")).restant(jourUtc())).toBe(300);
    // L'adresse IP n'apparaît nulle part : seulement son empreinte du jour.
    expect([...espaces.instances.keys()].some((nom) => nom.includes("203.0.113.7"))).toBe(false);
    // 20 par visiteur : la 21e est refusée sans appeler Pl@ntNet ; un autre visiteur passe.
    for (let i = 2; i <= LIMITE_VISITEUR; i++) await identifier(envoi(photo()), "fr");
    expect(await identifier(envoi(photo()), "fr")).toEqual({ etat: "limite", raison: "visiteur" });
    expect(appels).toHaveLength(LIMITE_VISITEUR);
    expect(await identifier(envoi(photo(), [], "198.51.100.9"), "fr")).toMatchObject({ etat: "resultats" });
    // Quota du jour presque épuisé : « Reviens demain » sans appeler Pl@ntNet.
    restant = SEUIL_QUOTA - 1;
    await identifier(envoi(photo(), [], "192.0.2.1"), "fr");
    const avant = appels.length;
    expect(await identifier(envoi(photo(), [], "192.0.2.2"), "fr")).toEqual({ etat: "limite", raison: "quota" });
    expect(appels).toHaveLength(avant);
  });

  it("avec la clé : 429 de Pl@ntNet = quota épuisé ; pas de réponse = indisponible", async () => {
    environnement["PLANTNET_CLE"] = "CLE";
    environnement["COMPTEUR_IDENTIFICATIONS"] = compteurs();
    vi.stubGlobal("fetch", async () => new Response("", { status: 429 }));
    expect(await identifier(envoi(photo()), "fr")).toEqual({ etat: "limite", raison: "quota" });
    environnement["COMPTEUR_IDENTIFICATIONS"] = compteurs();
    vi.stubGlobal("fetch", async () => {
      throw new Error("délai dépassé");
    });
    expect(await identifier(envoi(photo()), "fr")).toEqual({ etat: "indisponible" });
  });

  it("empreinte du visiteur : la même pour un jour, différente le lendemain", async () => {
    const lundi = await empreinte("203.0.113.7", "2026-12-07", "sel");
    expect(lundi).toMatch(/^[0-9a-f]{64}$/);
    expect(await empreinte("203.0.113.7", "2026-12-07", "sel")).toBe(lundi);
    expect(await empreinte("203.0.113.7", "2026-12-08", "sel")).not.toBe(lundi);
  });
});
