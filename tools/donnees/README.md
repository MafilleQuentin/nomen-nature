# Import des données (lots 3 et 4)

Outils de l'import mensuel de Nomen Nature, en TypeScript (Node 22.18 ou plus les exécute directement). Architecture et volumes : note [Données](../../docs/02-Conception/Donnees.md).

Les fichiers téléchargés et produits vont dans `tools/donnees/data/`, ignoré par git.

## Outils

| Fichier | Rôle |
|---|---|
| [`col.ts`](col.ts) | Trouve la dernière version du Catalogue of Life XR, télécharge l'export ColDP (~180 Mo), reconstruit la classification en remontant les parents (l'export n'a pas toujours ses colonnes de classification), prend la table des noms courants dans l'archive mensuelle (~35 Mo sur 1,4 Go) et écrit `taxons.tsv`, `noms.tsv` et `version.json` dans `data/col/<clé>/` ; s'arrête sous un million d'espèces |
| [`gbif-sql.ts`](gbif-sql.ts) | Téléchargements SQL de GBIF : valider, demander, attendre, télécharger. `obtenir` réutilise un résultat identique de moins de 25 jours du compte, sinon demande et attend (~20 minutes), et **refuse un résultat presque vide**. Identifiants dans `.env` (`GBIF_UTILISATEUR`, `GBIF_MOT_DE_PASSE`) |
| [`gbif.ts`](gbif.ts) | Obtient les quatre téléchargements et écrit `data/gbif/especes.tsv` (id, observations, statut UICN), `pays.tsv`, `continents.tsv`, `cases.tsv` (espèces distinctes par case d'un degré, pour les courbes de niveau de la carte, lot 6) et `gbif.json` (DOI, licences, citations). Attend une requête identique déjà en cours plutôt que d'en demander une autre |
| [`groupes.ts`](groupes.ts) | Range chaque espèce observée dans l'un des 13 groupes courants (classification du Catalogue of Life ; « arbres » d'après la forme de vie de WCVP, Kew, CC BY 3.0, téléchargé chaque mois s'il a plus de 30 jours) ; écrit `data/groupes.tsv` |
| [`score.ts`](score.ts) | Statut UICN et score « bien documentée » : photo et articles Wikipédia lus dans Wikidata (par QLever), nom français du Catalogue of Life ; écrit `data/especes.tsv` (groupe, statut, observations, score, nom français, Wikidata, photo, articles) |
| [`listes.ts`](listes.ts) | Listes par pays et par continent : par groupe, les 500 espèces les mieux classées plus les menacées (5 observations au moins), et un résumé par région ; dans `data/paquet/listes/` ; pour le panneau de la carte (lot 6), adresse de la fiche et groupe dans chaque ligne, et deux listes de plus par région : `toutes.json` et `menacees.json` ; depuis le lot 7, les mêmes listes pour le monde entier (`listes/monde/`) et au plus 300 menacées par liste au-delà des 500 |
| [`zones.ts`](zones.ts) | Pays et continents de chaque espèce (5 observations au moins) pour le filtre « Où » de la recherche (lot 5) : 3 000 fichiers `zones/<n>.json`, même numéro que les fiches ; format dans [`src/lib/recherche/lieux.ts`](../../src/lib/recherche/lieux.ts) |
| [`fiches.ts`](fiches.ts) | Données des fiches espèces (lot 4) : une ligne par espèce observée (noms, statut, groupe, classification, observations, pays, continent principal, Wikidata, photo, articles, faits « Sais-tu ? », 4 espèces proches), regroupées par genre dans 3 000 fichiers `fiches/<n>.json` ; format dans [`src/lib/especes/fiche.ts`](../../src/lib/especes/fiche.ts) |
| [`villes.ts`](villes.ts) | Villes d'« Autour de moi » (lot 8) : les villes de plus de 15 000 habitants de GeoNames (CC BY 4.0), avec leurs noms français, anglais et de cinq autres langues (archive de ~200 Mo lue en flux une fois par mois, noms gardés dans `data/geonames/noms.tsv`) ; `villes/recherche/<2 lettres>.json` pour chercher une ville et `villes/cases/<lat>_<lon>.json` (cases de 10 degrés) pour nommer un lieu ; format dans [`src/lib/autour/villes.ts`](../../src/lib/autour/villes.ts) |
| [`exemple.ts`](exemple.ts) | Extrait quelques fiches du paquet et un index de recherche réduit à ces espèces pour les tests (`tests/fixtures/donnees/`, installé par `npm run donnees:installer -- --exemple`) |
| [`evaluer-recherche.ts`](evaluer-recherche.ts) | Qualité de la recherche (lot 5) : les 40 recherches du lot 1 et des recherches imprévues, sur le moteur seul et sur les espèces proposées par le site ; lancé par l'import mensuel, qui échoue sous 38/40 |
| [`index-recherche.ts`](index-recherche.ts) | Construit l'index de la recherche (dictionnaires `noms`, `cles`, `courts` et `manifeste.json`) à partir du Catalogue of Life et des espèces observées, en fichiers `.txt` d'environ 64 Ko, dans `data/index/` |
| [`import.ts`](import.ts) | `npm run donnees:import` : enchaîne Catalogue of Life, GBIF, groupes, score, fiches, index, zones, courbes de niveau ([`tools/carte/courbes.ts`](../carte/courbes.ts)) et listes, villes, écrit `sources.json` (éditions, DOI, licences, citations), puis le plan du site des fiches ; le paquet est le dossier `data/paquet/` |
| [`installer.ts`](installer.ts) | `npm run donnees:installer` : installe le paquet de la dernière release GitHub « donnees-AAAA-MM » dans `public/donnees/` avant la construction du site (`--local` : le paquet construit sur ce poste ; `--exemple` : le petit paquet des tests) |
| [`notes-release.ts`](notes-release.ts) | Texte de la release de données |
| [`plan.ts`](plan.ts) | Plan du site des fiches (lot 10, QUE-43) : `plan/especes-<n>.xml` (10 000 fiches chacun, seulement les langues où la fiche est complète) et `plan/index.json` ; lancé par l'import et par l'installation d'un paquet qui n'a pas encore de plan |
| [`requetes/`](requetes/) | Les requêtes SQL envoyées à GBIF : espèces observées, espèces par pays, diagnostic des colonnes |
| [`mesurer.ts`](mesurer.ts) | Mesures du 23.11.2026 (volumes, statuts UICN, lien avec le COL XR) |
| [`zip.ts`](zip.ts) | Lit un seul fichier dans un zip, local ou distant (requêtes partielles), sans dépendance |

La clé phonétique de la recherche est dans [`src/lib/recherche/phonetique.ts`](../../src/lib/recherche/phonetique.ts), partagée avec le navigateur ; l'adresse d'une fiche et le numéro de son fichier, dans [`src/lib/especes/adresse.ts`](../../src/lib/especes/adresse.ts), partagés avec le serveur.

## Chaque mois, sur GitHub

- Workflow [Données mensuelles](../../.github/workflows/donnees.yml) : le 20 du mois (une fois sur `main`), ou à la main. Import, paquet zippé, release « donnees-AAAA-MM » (qui ne prend pas la place de « latest »).
- Workflow [Déploiement du site de test](../../.github/workflows/deploiement-test.yml) : après chaque import réussi et chaque fusion dans `develop`. Installe le paquet, construit, déploie sur https://test.nomenature.org et vérifie quelques adresses.
- Secrets GitHub : `GBIF_UTILISATEUR`, `GBIF_MOT_DE_PASSE`, `CLOUDFLARE_API_TOKEN` (deux politiques : le compte, pour *Workers Scripts*, et le domaine nomenature.org, pour *Workers Routes*), `CLOUDFLARE_ACCOUNT_ID`.

## Utilisation

```bash
node tools/donnees/col.ts                      # dernière version du Catalogue of Life XR
node tools/donnees/gbif.ts                     # observations GBIF (réutilise ou demande, ~20 minutes)
node tools/donnees/gbif-sql.ts etat            # derniers téléchargements du compte
node --max-old-space-size=6144 tools/donnees/index-recherche.ts tools/donnees/data/col/<clé>
```

## Résultats

**Catalogue of Life XR, COL26.10 XR** (extraction du 23.11.2026, 1 minute) : 2 382 960 espèces, 278 301 genres et 18 517 familles acceptés ; 2 679 778 noms latins, 84 456 noms courants français et 353 829 anglais (52 748 espèces avec un nom français, 174 321 avec un nom anglais). **Identique à l'extraction Python du lot 1**, ligne à ligne, à un détail près : 13 noms contenant des guillemets sont désormais écrits tels quels (Python les entourait de guillemets supplémentaires).

**GBIF** (préparation du 23.11.2026, 24 secondes en réutilisant les téléchargements du jour) : 1 648 413 espèces avec leur nombre d'observations et leur statut UICN, 5 986 994 couples espèce × pays.

**Index de la recherche** (construction du 23.11.2026) : 1 648 413 espèces observées, 181 312 genres et 12 646 familles qui en contiennent ; **7 965 fichiers** (noms 3 790, clés 3 845, débuts courts 329), 97 Mo en gzip, 81 Mo en brotli. Évalué avec le jeu de 40 recherches du lot 1 (`evaluer.py --fichiers`, inchangé) : **39/40** dans les 5 premiers, 32/40 en premier, 60 Ko par première recherche en médiane, 212 Ko au pire. Même qualité que le lot 1 (10 868 fichiers, 231 Ko au pire) ; le seul échec reste le synonyme latin *Quercus pedunculata*, écarté par le verdict du lot 1.

**Groupes courants** (23.11.2026, 13 secondes) : 1 421 754 espèces observées dans un des 13 groupes, dont 55 709 arbres ; 226 659 hors groupes (crustacés, vers, algues…) ; 96 % des plantes vasculaires reliées à WCVP. Détail : note [Données](../../docs/02-Conception/Donnees.md#groupes-courants-que-19-valide-le-23112026).

**Score** (23.11.2026, 25 secondes) : 30 224 espèces « bien documentées » (photo, nom français, article) ; 2 704 à 10/10, 1 302 675 à 0. Détail : note [Données](../../docs/02-Conception/Donnees.md).

**Listes** (23.11.2026, 28 secondes) : 251 pays et 7 continents, 3 498 fichiers. Import complet : **4 minutes** (téléchargements GBIF réutilisés), paquet de 11 464 fichiers.

**Fiches** (23.11.2026, 1 min 20 s) : 1 648 413 espèces dans **3 000 fichiers** (148 Ko en médiane, 1 Mo au plus pour le genre *Hieracium* et ses 3 599 espèces, lu en 3 ms ; 502 Mo en tout) ; 381 homonymes départagés par leur identifiant ; 5 897 espèces avec un fait « Sais-tu ? » (surtout des masses et des envergures d'oiseaux : Wikidata en a peu) ; 1 642 293 avec au moins une espèce proche. Paquet : 14 464 fichiers, sous la limite de 20 000.

Sources : Catalogue of Life (CC BY 4.0, citer l'édition et son DOI, dans `version.json`) ; GBIF (**CC BY-NC 4.0** pour nos téléchargements, car certaines sources interdisent l'usage commercial : compatible avec un site non commercial ; citer le DOI de chaque téléchargement, dans `gbif.json`) ; Wikidata (CC0) ; WCVP (CC BY 3.0, Govaerts R (ed.), Royal Botanic Gardens, Kew ; article de référence https://doi.org/10.1038/s41597-021-00997-6).
