<div align="center">

<a href="https://nomenature.org"><img src="public/og-nomen.png" alt="Logo Nomen sur un fond de courbes de niveau, avec l'adresse nomenature.org" width="720"></a>

### Apprends à nommer le vivant qui t'entoure

Un atlas libre et gratuit de la faune, de la flore et des champignons du monde entier :<br>
**1,6 million d'espèces**, une carte à explorer, et une plante identifiée à partir d'une simple photo.

**[🌍 Ouvrir nomenature.org](https://nomenature.org)** · [English version](https://nomenature.org/en) · [À propos](https://nomenature.org/fr/a-propos)

[![Vérifications](https://github.com/MafilleQuentin/nomen-nature/actions/workflows/verifications.yml/badge.svg?branch=develop)](https://github.com/MafilleQuentin/nomen-nature/actions/workflows/verifications.yml)
[![Version](https://img.shields.io/github/v/release/MafilleQuentin/nomen-nature?filter=v*&label=version&color=2f6b4f)](CHANGELOG.md)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-2f6b4f)](LICENSE)
![Français et anglais](https://img.shields.io/badge/langues-FR%20%C2%B7%20EN-2f6b4f)
![Non commercial](https://img.shields.io/badge/non%20commercial-pour%20toujours-f2b65a)

</div>

---

## En bref

**Nomen** veut dire « nom » en latin. Le site part d'une idée simple : on protège mieux ce que l'on sait nommer. Nomen Nature aide à **réapprendre à reconnaître la nature qui nous entoure** et fait connaître les **espèces menacées**, près de chez soi comme à l'autre bout du monde.

Il s'adresse à tout le monde, des curieux aux classes d'école : pas de compte, pas de publicité, pas de pistage.

## Ce qu'on peut y faire

| | | |
|---|---|---|
| 🗺️ | **[Explorer la carte](https://nomenature.org/fr/continent/europe)** | Le monde, puis chaque continent et chaque pays, avec ses espèces. Le calque « Diversité » colore les pays selon le nombre d'espèces recensées. |
| 🔎 | **[Chercher une espèce](https://nomenature.org/fr/recherche?q=boulot)** | En français, en anglais ou en latin, même avec des fautes : « boulot » trouve le bouleau. |
| 📍 | **[Autour de moi](https://nomenature.org/fr/autour-de-moi)** | Les espèces observées près de toi, dans un rayon de 5, 25 ou 100 km, sur une carte OpenStreetMap. La position n'est jamais enregistrée. |
| 📷 | **[Identifier une plante](https://nomenature.org/fr/identifier)** | Une photo d'une feuille, d'une fleur ou de l'écorce, et Pl@ntNet propose les trois espèces les plus probables. |
| 🦉 | **[Les fiches espèces](https://nomenature.org/fr/espece/quercus-robur)** | Photos créditées, noms, statut de menace, résumé Wikipédia, carte de répartition, espèces proches. |
| ⚠️ | **[Les espèces menacées](https://nomenature.org/fr/especes-menacees)** | Mises en avant dans chaque pays, chaque groupe, et réunies sur une page. |

## Aperçu

<p align="center">
  <img src="docs/Pieces-jointes/readme-accueil.jpg" alt="Accueil de Nomen Nature : le titre « Apprends à nommer le vivant qui t'entoure », la barre de recherche, les boutons « Autour de moi » et « Identifier une plante », et la carte du monde en courbes de niveau" width="49%">
  <img src="docs/Pieces-jointes/readme-carte-diversite.jpg" alt="Carte de l'Europe avec le calque « Diversité » : les pays plus clairs comptent plus d'espèces recensées ; à droite, les chiffres du continent et ses espèces" width="49%">
</p>

<p align="center">
  <img src="docs/Pieces-jointes/readme-telephone-carte.jpg" alt="Sur téléphone : la carte de l'Europe en mode Diversité, avec sa légende, puis les chiffres du continent" width="260">
  &nbsp;&nbsp;
  <img src="docs/Pieces-jointes/readme-telephone-identifier.jpg" alt="Sur téléphone : la page « Identifier une plante », avec les boutons « Prendre une photo » et « Choisir dans la galerie »" width="260">
</p>

## Nos engagements

- 💚 **Gratuit et non commercial, pour toujours** : ni publicité, ni abonnement.
- 🍪 **Aucun cookie non essentiel**, donc aucune bannière à cliquer.
- 📍 **La position reste chez toi** : arrondie à environ 1 km, jamais enregistrée.
- ♿ **Accessible** : niveau WCAG AA visé, vérifié automatiquement à chaque modification.
- 📱 **Léger** : chaque page pèse moins de 200 Ko (300 Ko pour une fiche avec sa photo), sans aucune requête vers un site tiers.
- 📚 **Des sources ouvertes, toujours citées** : chaque photo garde le nom de son auteur et sa licence.

## D'où viennent les données

Nomen Nature ne rédige pas sa propre encyclopédie : il met en valeur des bases scientifiques ouvertes, mises à jour **chaque mois**.

| Source | Ce qu'elle apporte |
|---|---|
| [Catalogue of Life](https://www.catalogueoflife.org) | La liste des espèces et leurs noms |
| [GBIF](https://www.gbif.org) | Les observations et les cartes de répartition |
| [Wikipédia](https://www.wikipedia.org) et [Wikimedia Commons](https://commons.wikimedia.org) | Les descriptions et les photos |
| [iNaturalist](https://www.inaturalist.org) | Des photos, publiées par GBIF |
| [Liste rouge de l'UICN](https://www.iucnredlist.org) | Les statuts de menace (la catégorie seulement) |
| [Wikidata](https://www.wikidata.org) | Des faits chiffrés sur les espèces |
| [Pl@ntNet](https://plantnet.org) | L'identification des plantes |
| [Natural Earth](https://www.naturalearthdata.com) | Les frontières des pays |
| [OpenStreetMap](https://www.openstreetmap.org/copyright), via [OpenFreeMap](https://openfreemap.org) | Le fond de carte d'« Autour de moi » |

Chaque contenu garde sa propre licence. Le détail, avec les DOI des données du mois, est sur la page [Sources et crédits](https://nomenature.org/fr/sources-et-credits).

## Où en est le projet

🟢 **En ligne depuis le 7 décembre 2026** (v1.0.0), aujourd'hui en **v1.3.1**. Les nouveautés passent d'abord par le site de test, <https://test.nomenature.org>, puis sont publiées par versions : voir le [journal des modifications](CHANGELOG.md).

<details>
<summary><b>Comment la V1 a été construite</b> (cadrage, maquettes, puis dix lots)</summary>

<br>

| Étape | |
|---|---|
| 1. Cadrage et brief | ✅ |
| 2. Parcours utilisateurs (FigJam) | ✅ |
| 3. Maquettes Figma, téléphone et ordinateur | ✅ |
| 4. Choix de la stack technique | ✅ |
| 5. Développement, en dix lots | ✅ |
| 6. Mise en ligne sur nomenature.org | ✅ v1.0.0 |

Les dix lots : essai de la recherche · socle du site (v0.6) · données (v0.7) · fiche espèce (v0.8) · recherche (v0.9) · carte (v0.10) · listes et accueil (v0.11) · Autour de moi (v0.12) · Identifier une plante (v0.13) · finitions avant l'ouverture (v0.14).

Depuis l'ouverture : photos dans les listes d'espèces, galerie de photos sur les fiches, calque « Diversité » sur la carte des continents, fond OpenStreetMap pour « Autour de moi ».

La suite : [feuille de route](docs/Feuille%20de%20route.md).

</details>

## Sous le capot

[Astro](https://astro.build) et TypeScript, servis par [Cloudflare Workers](https://workers.cloudflare.com). Les cartes sont des SVG en projection Equal Earth, zoomables avec [d3-zoom](https://d3js.org/d3-zoom) ; les suggestions de recherche sont un composant [Svelte](https://svelte.dev). Les données sont préparées chaque mois par GitHub Actions et publiées en release `donnees-AAAA-MM`. Détail : [stack technique](docs/02-Conception/Stack%20technique.md).

<details>
<summary><b>Développer en local</b></summary>

<br>

Il faut **Node 22.23.4 ou plus** (Node 24 LTS conseillé, voir `.node-version`).

```bash
npm install
npm run donnees:installer   # dernier paquet de données publié
npm run preview             # construit puis sert le site comme en ligne
```

Les textes de l'interface sont dans `src/i18n/textes.ts` (français et anglais) et les adresses des pages dans `src/lib/liens.ts`. Les secrets ne sont jamais dans le dépôt : copier `.env.example` en `.dev.vars` pour le développement local.

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement, avec le moteur de Cloudflare (workerd), sur <http://localhost:4321> |
| `npm run build` | Construit le site dans `dist/` |
| `npm run preview` | Construit puis sert le site comme en ligne (Wrangler) |
| `npm run check` | Vérifie les types (TypeScript, fichiers Astro) |
| `npm run test:unit` | Tests unitaires (Vitest), sans navigateur |
| `npm run test:e2e` | Tests dans un vrai navigateur, dont l'audit d'accessibilité axe (avant la première fois : `npx playwright install chromium`) |
| `npm test` | Tous les tests (types, unitaires, puis navigateur) |
| `npm run donnees:import` | Import des données : Catalogue of Life, observations GBIF, index de la recherche, listes, fiches (voir [`tools/donnees/`](tools/donnees/README.md)) |
| `npm run donnees:installer` | Installe le dernier paquet de données dans `public/donnees/` (`-- --exemple` : quelques fiches pour les tests, sans téléchargement) |
| `npm run deploy:test` | Publie le site de test sur <https://test.nomenature.org> (après `npx wrangler login`) |
| `npm run deploy:prod` | Publie le vrai site. Fait automatiquement à chaque fusion dans `main` |

</details>

<details>
<summary><b>Vérifications automatiques</b></summary>

<br>

À chaque envoi sur GitHub, le workflow [Vérifications](.github/workflows/verifications.yml) lance quatre vérifications en parallèle. `develop` et `main` sont protégées : on y fusionne seulement par pull request, une fois les quatre réussies.

| Vérification | Outil | Échoue si… |
|---|---|---|
| Types et tests unitaires | `astro check`, Vitest | une erreur de type, un test unitaire ou la construction échoue |
| Navigateur et accessibilité | Playwright + axe, ordinateur et téléphone | un parcours échoue ou axe trouve une violation WCAG 2.2 AA |
| Vitesse et qualité | Lighthouse CI ([réglages](lighthouserc.json)) | un score passe sous 90 (100 pour l'accessibilité), ou une page dépasse son budget : 200 Ko en tout (300 Ko pour une fiche espèce), 50 Ko de scripts, 120 Ko de polices, aucune requête vers un tiers |
| Liens cassés | lychee ([réglages](lychee.toml)) | un lien interne du site ou de la documentation est cassé |

Chaque mois, le workflow [Données mensuelles](.github/workflows/donnees.yml) met à jour les données ; le site de test est redéployé après chaque import et chaque fusion dans `develop`. Les liens vers les sites externes sont vérifiés chaque lundi ([Liens externes](.github/workflows/liens-externes.yml)).

</details>

## Documentation

Toute la documentation est dans [`docs/`](docs/Accueil.md), qui est aussi un **coffre Obsidian** : ouvre le dossier `docs` comme coffre pour naviguer dans les notes.

[Brief](docs/01-Cadrage/Brief.md) · [Style visuel](docs/02-Conception/Style%20visuel.md) · [Design system](docs/02-Conception/Design%20system.md) · [Sources de données](docs/01-Cadrage/Sources%20de%20donnees.md) · [Décisions](docs/Decisions.md) · [Glossaire](docs/Glossaire.md) · [Feuille de route](docs/Feuille%20de%20route.md)

## In English

**Nomen Nature** is a free, non-commercial atlas of the world's wildlife, plants and fungi: explore an interactive map by continent and country, discover what lives around you, identify a plant from a photo, and learn which species are threatened. No account, no ads, no tracking, in French and English. **[Visit nomenature.org/en](https://nomenature.org/en)**.

## Licence

Le code est publié sous [licence MIT](LICENSE). Les données et les médias affichés restent sous la licence de leur source, et sont crédités à leurs auteurs.

<div align="center">
<br>
<a href="https://nomenature.org"><b>nomenature.org</b></a> · pour apprendre à nommer le vivant 🌿
</div>
