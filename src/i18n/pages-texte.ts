// Textes des pages à propos, sources et crédits, confidentialité et mentions légales (lot 10,
// QUE-42), en français et en anglais. D'après les maquettes du 17.11.2026, complétées avec ce que
// le code fait réellement (décembre 2026). Relus avant l'ouverture (QUE-45, 4 décembre 2026) :
// tout changement de ce que fait le site (données, services, cookies) doit s'y retrouver.
//
// Écriture : liens [texte](adresse) ; {contact} pour l'adresse de contact (src/lib/pages-texte.ts).
// Les mentions de « sources » (DOI de l'import) sont ajoutées par la page, depuis sources.json.
import type { Langue } from "./langues.ts";
import type { ContenuPageTexte } from "../lib/pages-texte.ts";

export type PageTexte = "aPropos" | "sources" | "confidentialite" | "mentionsLegales";

const DEPOT = "https://github.com/MafilleQuentin/nomen-nature";

const fr: Record<PageTexte, ContenuPageTexte> = {
  confidentialite: {
    titrePage: "Confidentialité — Nomen Nature",
    description: "Ce que Nomen Nature fait, et surtout ne fait pas, de tes informations : aucun compte, aucun cookie, position et photos jamais enregistrées.",
    nom: "Confidentialité",
    titre: "Ta vie privée, simplement",
    chapo: "Ce que Nomen fait — et surtout ne fait pas — de tes informations.",
    miseAJour: "2026-12-15",
    sommaire: true,
    sections: [
      {
        id: "en-bref",
        titre: "En bref",
        paragraphes: [
          "Nomen Nature ne te demande aucun compte, ne dépose aucun cookie et ne vend aucune donnée. Le site fonctionne sans que tu aies à dire qui tu es.",
          "Ton navigateur ne contacte que nomenature.org : les photos des espèces passent par notre serveur et les polices de caractères sont hébergées chez nous. Les autres sites ne sont contactés que si tu cliques sur un lien vers eux.",
        ],
      },
      {
        id: "position",
        titre: "Ta position",
        paragraphes: [
          "Elle n'est utilisée que si tu appuies sur « Autour de moi » et que tu l'acceptes dans ton navigateur. Elle est arrondie à environ 1 km, puis placée dans l'adresse de la page, pour que notre serveur demande à GBIF les espèces observées autour de ce point. GBIF ne reçoit que ce point, rien d'autre qui te concerne.",
          "Elle n'est jamais enregistrée : la page n'est gardée dans aucun cache, notre serveur ne tient pas de journal des adresses demandées, et ton navigateur ne la transmet pas aux sites vers lesquels tu cliques. Tu peux aussi choisir une ville ou un point sur la carte, sans donner ta position.",
        ],
      },
      {
        id: "photos",
        titre: "Tes photos",
        paragraphes: [
          "Quand tu identifies une plante, tes photos (cinq au plus) sont réduites dans ton appareil, puis envoyées à notre serveur, qui les transmet à Pl@ntNet, le service scientifique qui reconnaît l'espèce. Notre serveur les garde en mémoire le temps de la réponse, puis les oublie : il ne les enregistre pas et ne les publie pas. D'après sa documentation, Pl@ntNet ne garde pas non plus les images reçues par son service d'identification : il note seulement la date et l'heure de chaque demande, pour compter le quota de Nomen, sans rien qui te concerne.",
        ],
      },
      {
        id: "limite",
        titre: "La limite d'identifications",
        paragraphes: [
          "Pour qu'une seule personne n'épuise pas le quota quotidien que Pl@ntNet nous accorde, chaque visiteur peut faire 20 identifications par jour. Pour les compter, notre serveur calcule une empreinte à partir de ton adresse IP et d'une clé qui change chaque jour : on ne peut ni retrouver l'adresse à partir de l'empreinte, ni relier deux jours entre eux.",
          "Seuls l'empreinte et le nombre d'identifications du jour sont gardés, chez Cloudflare, et tout est effacé chaque nuit à minuit (heure UTC). Ton adresse IP elle-même n'est pas enregistrée.",
        ],
      },
      {
        id: "pays",
        titre: "Ton pays",
        paragraphes: [
          "Cloudflare indique à notre serveur le pays d'où vient chaque visite. Il sert seulement à te proposer d'abord les espèces de ton pays (accueil, recherche, listes) et n'est enregistré avec rien qui te concerne.",
        ],
      },
      {
        id: "statistiques",
        titre: "Statistiques de visite",
        paragraphes: [
          "Nous comptons les visites et les pages vues avec les statistiques intégrées de Cloudflare, calculées sur ses serveurs, sans cookie et sans script dans ta page. Aucune bannière de cookies n'est donc nécessaire.",
        ],
      },
      {
        id: "erreurs",
        titre: "Erreurs du serveur",
        paragraphes: [
          "Quand notre serveur rencontre une erreur, un rapport est envoyé à Sentry pour que nous puissions la corriger. Il ne contient ni ton adresse IP, ni cookies, ni en-têtes, ni ce que tu as envoyé, ni les paramètres de l'adresse (donc jamais ta position). Rien de Sentry n'est chargé dans ton navigateur.",
        ],
      },
      {
        id: "services",
        titre: "Services utilisés",
        paragraphes: ["Chacun ne reçoit que ce qui est indiqué ici."],
        liste: [
          "Hébergement et sécurité : Cloudflare, Inc. (États-Unis). Comme tout hébergeur, il voit passer ton adresse IP pour acheminer et protéger le site.",
          "Identification des plantes : Pl@ntNet (France), qui reçoit tes photos.",
          "Espèces autour d'un lieu : GBIF (Danemark), qui reçoit le point arrondi.",
          "Fond de carte d'« Autour de moi » : notre serveur demande à OpenFreeMap les morceaux de carte de la zone (environ 7 km de côté au plus près), sans ton adresse IP ni ton point exact, et les garde pour tous les visiteurs.",
          "Erreurs du serveur : Sentry, de Functional Software, Inc. (États-Unis), sans données personnelles.",
          "Textes et photos des espèces : notre serveur les demande à Wikipédia, Wikimedia Commons et iNaturalist, sans rien qui te concerne.",
        ],
      },
      {
        id: "droits",
        titre: "Tes droits",
        paragraphes: [
          "La loi suisse sur la protection des données (nLPD) et, si tu vis dans l'Union européenne, le RGPD te donnent le droit de savoir quelles données te concernent, de les faire corriger ou effacer. Comme Nomen ne garde aucune donnée qui permette de te reconnaître, il n'y a en principe rien à consulter ni à effacer — mais tu peux toujours nous écrire : {contact}.",
          "Responsable : l'éditeur du site, voir les [mentions légales](/fr/mentions-legales).",
        ],
      },
    ],
  },
  mentionsLegales: {
    titrePage: "Mentions légales — Nomen Nature",
    description: "Qui publie Nomen Nature, qui l'héberge, sous quelles licences, et les limites de ce que le site peut garantir.",
    nom: "Mentions légales",
    titre: "Qui publie Nomen",
    chapo: "Les informations légales du site, en clair.",
    miseAJour: "2026-12-04",
    sommaire: true,
    sections: [
      {
        id: "editeur",
        titre: "Éditeur",
        paragraphes: ["Nomen Nature est publié à titre personnel et non commercial par Quentin Mafille, canton de Berne, Suisse.", "Contact : {contact}."],
      },
      {
        id: "hebergeur",
        titre: "Hébergeur",
        paragraphes: ["Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis ([cloudflare.com](https://www.cloudflare.com))."],
      },
      {
        id: "non-commercial",
        titre: "Un site non commercial",
        paragraphes: ["Nomen Nature est gratuit, sans publicité ni abonnement, pour toujours. Il ne vend rien et ne collecte aucune donnée pour en tirer profit."],
      },
      {
        id: "licences",
        titre: "Licences",
        paragraphes: [
          `Le code du site est libre (licence MIT) et publié sur [GitHub](${DEPOT}).`,
          "Les textes, photos et données des espèces restent sous la licence de leurs auteurs, indiquée à côté de chaque photo et sur la page [Sources et crédits](/fr/sources-et-credits).",
        ],
      },
      {
        id: "limites",
        titre: "Limites",
        paragraphes: [
          "L'identification d'une plante par photo est une aide, pas une certitude : ne mange jamais une plante ou un champignon sur la seule foi de Nomen.",
          "Les données viennent de bases scientifiques ouvertes et sont mises à jour chaque mois. Elles sont fournies telles quelles, sans garantie d'exactitude ni d'exhaustivité. Une erreur repérée ? Écris-nous : {contact}.",
        ],
      },
      {
        id: "liens",
        titre: "Liens vers d'autres sites",
        paragraphes: ["Les fiches renvoient vers Wikipédia, GBIF et les pages des photos. Ces sites ont leurs propres règles ; Nomen n'est pas responsable de leur contenu."],
      },
      {
        id: "vie-privee",
        titre: "Vie privée",
        paragraphes: ["Ce que le site fait de tes informations : voir la [politique de confidentialité](/fr/confidentialite)."],
      },
    ],
  },
  aPropos: {
    titrePage: "À propos — Nomen Nature",
    description: "Nomen Nature, un atlas libre et gratuit des animaux, des plantes et des champignons du monde entier, pour apprendre à nommer le vivant.",
    nom: "À propos",
    titre: "Apprendre à nommer le vivant",
    chapo: "Nomen Nature est un atlas libre et gratuit des animaux, des plantes et des champignons du monde entier.",
    miseAJour: "2026-12-04",
    sommaire: false,
    sections: [
      {
        id: "pourquoi",
        titre: "Pourquoi Nomen ?",
        paragraphes: [
          "On ne sait plus toujours faire la différence entre un chêne et un bouleau : on dit simplement « un arbre ». Nomen veut redonner un nom au vivant — nomen veut dire « nom » en latin — et faire connaître les espèces menacées.",
        ],
      },
      {
        id: "comment",
        titre: "Comment ça marche ?",
        paragraphes: [
          "Nomen ne rédige pas sa propre encyclopédie : il met en valeur des bases scientifiques ouvertes (GBIF, Wikipédia, UICN, Pl@ntNet) et crédite toujours leurs auteurs. Le détail est sur la page [Sources et crédits](/fr/sources-et-credits).",
        ],
      },
      {
        id: "principes",
        titre: "Nos principes",
        paragraphes: ["Gratuit et sans publicité, pour toujours. Aucun compte obligatoire. Aucun pistage. Accessible à toutes et à tous, y compris en classe."],
      },
      {
        id: "qui",
        titre: "Qui fait Nomen ?",
        paragraphes: [`Un projet indépendant, né en Suisse, dont le [code est ouvert](${DEPOT}). Une idée, une erreur repérée ? Écris-nous : {contact}.`],
      },
    ],
  },
  sources: {
    titrePage: "Sources et crédits — Nomen Nature",
    description: "D'où viennent les informations de Nomen Nature : GBIF, Catalogue of Life, Wikipédia, Wikimedia Commons, iNaturalist, UICN, Pl@ntNet, et leurs licences.",
    nom: "Sources et crédits",
    titre: "D'où viennent les informations",
    chapo: "Nomen s'appuie sur des bases de données ouvertes et sur le travail de milliers de scientifiques, photographes et bénévoles. Merci à elles et à eux.",
    miseAJour: "2026-12-15",
    sommaire: true,
    sections: [
      {
        id: "observations",
        titre: "Espèces et observations",
        paragraphes: [
          "[GBIF](https://www.gbif.org) — Global Biodiversity Information Facility. Données sous licences CC0, CC BY et CC BY-NC selon les jeux de données. Chaque mise à jour mensuelle passe par des téléchargements GBIF qui ont leur propre identifiant DOI, cités plus bas.",
        ],
      },
      {
        id: "classification",
        titre: "Classification",
        paragraphes: ["[Catalogue of Life](https://www.catalogueoflife.org), édition indiquée plus bas (CC BY 4.0)."],
      },
      {
        id: "descriptions",
        titre: "Descriptions",
        paragraphes: ["Wikipédia (CC BY-SA 4.0). Chaque résumé renvoie vers l'article complet et ses auteurs."],
      },
      {
        id: "photos",
        titre: "Photos",
        paragraphes: [
          "Wikimedia Commons et iNaturalist. Chaque photo est créditée à son auteur, avec sa licence (CC BY, CC BY-SA, CC BY-NC ou CC0). La photo et les articles de chaque espèce sont trouvés grâce à Wikidata (CC0).",
        ],
      },
      {
        id: "statuts",
        titre: "Statuts de conservation",
        paragraphes: [
          "Liste rouge de l'UICN : seulement la catégorie (LC, VU, EN…), telle que GBIF l'associe aux observations, mise à jour chaque mois. Les textes et les cartes de l'UICN ne sont pas repris.",
        ],
      },
      {
        id: "faits",
        titre: "« Le savais-tu ? »",
        paragraphes: ["Longévité, taille, masse et envergure : Wikidata (CC0)."],
      },
      {
        id: "groupes",
        titre: "Groupes des plantes",
        paragraphes: ["Arbres, fleurs, fougères : formes de vie de la World Checklist of Vascular Plants (WCVP, Royal Botanic Gardens, Kew)."],
      },
      {
        id: "identification",
        titre: "Identification des plantes",
        paragraphes: ["[Pl@ntNet](https://plantnet.org), service scientifique gratuit."],
      },
      {
        id: "cartographie",
        titre: "Cartographie",
        paragraphes: [
          "Natural Earth (domaine public), projection Equal Earth. Cartes de répartition et « Autour de moi » : cartes des observations de GBIF. Fond de carte d'« Autour de moi » : © contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), schéma [OpenMapTiles](https://openmaptiles.org), tuiles d'[OpenFreeMap](https://openfreemap.org). Villes : [GeoNames](https://www.geonames.org) (CC BY 4.0).",
        ],
      },
      {
        id: "polices-et-code",
        titre: "Polices et code",
        paragraphes: [`Space Grotesk et IBM Plex (licence SIL OFL). Le code de Nomen est libre (licence MIT) et publié sur [GitHub](${DEPOT}).`],
      },
    ],
  },
};

const en: Record<PageTexte, ContenuPageTexte> = {
  confidentialite: {
    titrePage: "Privacy — Nomen Nature",
    description: "What Nomen Nature does, and above all does not do, with your information: no account, no cookies, location and photos never stored.",
    nom: "Privacy",
    titre: "Your privacy, simply",
    chapo: "What Nomen does — and above all does not do — with your information.",
    miseAJour: "2026-12-15",
    sommaire: true,
    sections: [
      {
        id: "in-short",
        titre: "In short",
        paragraphes: [
          "Nomen Nature never asks you to create an account, sets no cookies and sells no data. The site works without you having to say who you are.",
          "Your browser only contacts nomenature.org: species photos go through our server and fonts are hosted by us. Other sites are only contacted if you click a link to them.",
        ],
      },
      {
        id: "location",
        titre: "Your location",
        paragraphes: [
          "It is only used if you tap “Near me” and allow it in your browser. It is rounded to about 1 km, then placed in the page address, so that our server can ask GBIF for the species observed around that point. GBIF only receives that point, nothing else about you.",
          "It is never stored: the page is not kept in any cache, our server keeps no log of requested addresses, and your browser does not pass it on to sites you click through to. You can also pick a city or a point on the map instead of sharing your location.",
        ],
      },
      {
        id: "photos",
        titre: "Your photos",
        paragraphes: [
          "When you identify a plant, your photos (five at most) are resized on your device, then sent to our server, which passes them on to Pl@ntNet, the scientific service that recognises the species. Our server keeps them in memory while waiting for the answer, then forgets them: it does not store or publish them. According to its documentation, Pl@ntNet does not keep the images sent to its identification service either: it only records the date and time of each request, to count Nomen's quota, with nothing about you.",
        ],
      },
      {
        id: "limit",
        titre: "The identification limit",
        paragraphes: [
          "So that no single person uses up the daily quota Pl@ntNet gives us, each visitor can make 20 identifications a day. To count them, our server computes a fingerprint from your IP address and a key that changes every day: the address cannot be recovered from the fingerprint, and two days cannot be linked.",
          "Only the fingerprint and the day's number of identifications are kept, at Cloudflare, and everything is deleted every night at midnight (UTC). Your IP address itself is not stored.",
        ],
      },
      {
        id: "country",
        titre: "Your country",
        paragraphes: [
          "Cloudflare tells our server which country each visit comes from. It is only used to show you your country's species first (home page, search, lists) and is not stored with anything about you.",
        ],
      },
      {
        id: "statistics",
        titre: "Visit statistics",
        paragraphes: [
          "We count visits and page views with Cloudflare's built-in statistics, computed on its servers, without cookies and without any script in your page. That is why no cookie banner is needed.",
        ],
      },
      {
        id: "errors",
        titre: "Server errors",
        paragraphes: [
          "When our server hits an error, a report is sent to Sentry so that we can fix it. It contains no IP address, no cookies, no headers, nothing you sent and no address parameters (so never your location). Nothing from Sentry is loaded in your browser.",
        ],
      },
      {
        id: "services",
        titre: "Services we use",
        paragraphes: ["Each one only receives what is listed here."],
        liste: [
          "Hosting and security: Cloudflare, Inc. (United States). Like any host, it sees your IP address in order to deliver and protect the site.",
          "Plant identification: Pl@ntNet (France), which receives your photos.",
          "Species around a place: GBIF (Denmark), which receives the rounded point.",
          "“Near me” background map: our server asks OpenFreeMap for the map pieces of the area (about 7 km across at the closest), without your IP address or your exact point, and keeps them for all visitors.",
          "Server errors: Sentry, by Functional Software, Inc. (United States), without personal data.",
          "Species texts and photos: our server requests them from Wikipedia, Wikimedia Commons and iNaturalist, with nothing about you.",
        ],
      },
      {
        id: "rights",
        titre: "Your rights",
        paragraphes: [
          "The Swiss Federal Act on Data Protection (FADP) and, if you live in the European Union, the GDPR give you the right to know what data concerns you, and to have it corrected or deleted. Since Nomen keeps no data that could identify you, there is in principle nothing to look up or delete — but you can always write to us: {contact}.",
          "Controller: the publisher of the site, see the [legal notice](/en/legal-notice).",
        ],
      },
    ],
  },
  mentionsLegales: {
    titrePage: "Legal notice — Nomen Nature",
    description: "Who publishes Nomen Nature, who hosts it, under which licences, and the limits of what the site can guarantee.",
    nom: "Legal notice",
    titre: "Who publishes Nomen",
    chapo: "The site's legal information, in plain words.",
    miseAJour: "2026-12-04",
    sommaire: true,
    sections: [
      {
        id: "publisher",
        titre: "Publisher",
        paragraphes: ["Nomen Nature is published privately and non-commercially by Quentin Mafille, canton of Bern, Switzerland.", "Contact: {contact}."],
      },
      {
        id: "host",
        titre: "Host",
        paragraphes: ["Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, United States ([cloudflare.com](https://www.cloudflare.com))."],
      },
      {
        id: "non-commercial",
        titre: "A non-commercial site",
        paragraphes: ["Nomen Nature is free, with no ads and no subscription, forever. It sells nothing and collects no data for profit."],
      },
      {
        id: "licences",
        titre: "Licences",
        paragraphes: [
          `The site's code is free software (MIT licence), published on [GitHub](${DEPOT}).`,
          "Species texts, photos and data remain under their authors' licences, shown next to each photo and on the [Sources and credits](/en/sources-and-credits) page.",
        ],
      },
      {
        id: "limits",
        titre: "Limits",
        paragraphes: [
          "Identifying a plant from a photo is a help, not a certainty: never eat a plant or a mushroom on the word of Nomen alone.",
          "The data comes from open scientific databases and is updated every month. It is provided as is, with no guarantee of accuracy or completeness. Spotted a mistake? Write to us: {contact}.",
        ],
      },
      {
        id: "links",
        titre: "Links to other sites",
        paragraphes: ["Species pages link to Wikipedia, GBIF and the photos' pages. Those sites have their own rules; Nomen is not responsible for their content."],
      },
      {
        id: "privacy",
        titre: "Privacy",
        paragraphes: ["What the site does with your information: see the [privacy policy](/en/privacy)."],
      },
    ],
  },
  aPropos: {
    titrePage: "About — Nomen Nature",
    description: "Nomen Nature, a free and open atlas of the world's animals, plants and fungi, to learn to name living things.",
    nom: "About",
    titre: "Learning to name living things",
    chapo: "Nomen Nature is a free and open atlas of the animals, plants and fungi of the whole world.",
    miseAJour: "2026-12-04",
    sommaire: false,
    sections: [
      {
        id: "why",
        titre: "Why Nomen?",
        paragraphes: [
          "We can't always tell an oak from a birch any more: we just say “a tree”. Nomen wants to give living things their names back — nomen means “name” in Latin — and to raise awareness of threatened species.",
        ],
      },
      {
        id: "how",
        titre: "How does it work?",
        paragraphes: [
          "Nomen does not write its own encyclopaedia: it showcases open scientific databases (GBIF, Wikipedia, IUCN, Pl@ntNet) and always credits their authors. The details are on the [Sources and credits](/en/sources-and-credits) page.",
        ],
      },
      {
        id: "principles",
        titre: "Our principles",
        paragraphes: ["Free and ad-free, forever. No account needed. No tracking. Accessible to everyone, including in the classroom."],
      },
      {
        id: "who",
        titre: "Who makes Nomen?",
        paragraphes: [`An independent project, born in Switzerland, with [open code](${DEPOT}). An idea, a mistake you spotted? Write to us: {contact}.`],
      },
    ],
  },
  sources: {
    titrePage: "Sources and credits — Nomen Nature",
    description: "Where Nomen Nature's information comes from: GBIF, Catalogue of Life, Wikipedia, Wikimedia Commons, iNaturalist, IUCN, Pl@ntNet, and their licences.",
    nom: "Sources and credits",
    titre: "Where the information comes from",
    chapo: "Nomen relies on open databases and on the work of thousands of scientists, photographers and volunteers. Thank you to all of them.",
    miseAJour: "2026-12-15",
    sommaire: true,
    sections: [
      {
        id: "observations",
        titre: "Species and observations",
        paragraphes: [
          "[GBIF](https://www.gbif.org) — Global Biodiversity Information Facility. Data under CC0, CC BY and CC BY-NC licences depending on the dataset. Each monthly update goes through GBIF downloads that have their own DOI, cited below.",
        ],
      },
      {
        id: "classification",
        titre: "Classification",
        paragraphes: ["[Catalogue of Life](https://www.catalogueoflife.org), edition given below (CC BY 4.0)."],
      },
      {
        id: "descriptions",
        titre: "Descriptions",
        paragraphes: ["Wikipedia (CC BY-SA 4.0). Each summary links to the full article and its authors."],
      },
      {
        id: "photos",
        titre: "Photos",
        paragraphes: [
          "Wikimedia Commons and iNaturalist. Each photo is credited to its author, with its licence (CC BY, CC BY-SA, CC BY-NC or CC0). Each species' photo and articles are found through Wikidata (CC0).",
        ],
      },
      {
        id: "status",
        titre: "Conservation status",
        paragraphes: [
          "IUCN Red List: the category only (LC, VU, EN…), as GBIF attaches it to observations, updated every month. IUCN texts and maps are not reproduced.",
        ],
      },
      {
        id: "facts",
        titre: "“Did you know?”",
        paragraphes: ["Lifespan, size, mass and wingspan: Wikidata (CC0)."],
      },
      {
        id: "plant-groups",
        titre: "Plant groups",
        paragraphes: ["Trees, flowers, ferns: life forms from the World Checklist of Vascular Plants (WCVP, Royal Botanic Gardens, Kew)."],
      },
      {
        id: "identification",
        titre: "Plant identification",
        paragraphes: ["[Pl@ntNet](https://plantnet.org), a free scientific service."],
      },
      {
        id: "maps",
        titre: "Maps",
        paragraphes: [
          "Natural Earth (public domain), Equal Earth projection. Range maps and “Near me”: GBIF observation maps. “Near me” background map: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), [OpenMapTiles](https://openmaptiles.org) schema, tiles from [OpenFreeMap](https://openfreemap.org). Cities: [GeoNames](https://www.geonames.org) (CC BY 4.0).",
        ],
      },
      {
        id: "fonts-and-code",
        titre: "Fonts and code",
        paragraphes: [`Space Grotesk and IBM Plex (SIL OFL licence). Nomen's code is free software (MIT licence), published on [GitHub](${DEPOT}).`],
      },
    ],
  },
};

const contenus: Record<Langue, Record<PageTexte, ContenuPageTexte>> = { fr, en };

export function contenuPageTexte(page: PageTexte, langue: Langue): ContenuPageTexte {
  return contenus[langue][page];
}

/** Section des citations de l'import du mois (page des sources, QUE-44). */
export const textesCitations: Record<Langue, { id: string; titre: string; date: string; intro: string; sansDonnees: string }> = {
  fr: {
    id: "citations",
    titre: "Citations et DOI",
    date: "Données de la mise à jour du {date}.",
    intro: "Pour citer les données de Nomen Nature dans un travail, cite ces sources :",
    sansDonnees: "Les citations des données du mois, avec leurs identifiants DOI, s'affichent ici après chaque mise à jour.",
  },
  en: {
    id: "citations",
    titre: "Citations and DOIs",
    date: "Data from the update of {date}.",
    intro: "To cite Nomen Nature's data in your work, please cite these sources:",
    sansDonnees: "The citations of this month's data, with their DOIs, are shown here after each update.",
  },
};
