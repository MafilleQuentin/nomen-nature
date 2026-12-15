# Glossaire

| Terme | Explication |
|---|---|
| **Espèce** | Groupe d'êtres vivants qui se ressemblent et peuvent se reproduire entre eux (ex. le chêne pédonculé). |
| **Nom scientifique** | Nom latin unique d'une espèce, en deux mots : le genre puis l'espèce (ex. *Quercus robur*). |
| **Nom vernaculaire** | Nom courant dans une langue (ex. « chêne pédonculé », « pedunculate oak »). |
| **Taxon** | N'importe quel groupe de la classification : espèce, genre, famille, ordre, classe, embranchement, règne. |
| **Règne** | Le plus grand groupe : animaux, plantes, champignons… |
| **Famille** | Groupe d'espèces apparentées (ex. les Fagacées regroupent chênes, hêtres, châtaigniers). |
| **Occurrence / observation** | Une trace qu'une espèce a été vue à un endroit et à une date (photo, spécimen de musée, relevé). C'est ce qui permet de dessiner la carte de répartition. |
| **Carte de répartition** | Carte des endroits où une espèce a été observée. |
| **Carte de situation** | Petite carte qui montre où se trouve un pays, entouré de ses voisins (page d'un pays). |
| **Calque (de carte)** | Une façon de colorer la même carte. Sur la carte d'un continent : « Relief » (courbes de niveau) ou « Diversité » (chaque pays coloré selon son nombre d'espèces recensées). |
| **Palier** | Tranche de nombres qui partage une même couleur sur une carte : le calque « Diversité » en a 5, de « moins de 2 000 » à « plus de 40 000 » espèces recensées. |
| **Durable Object** | Petit programme de Cloudflare qui garde un état (ici, un compteur) au même endroit pour tous les serveurs. « Identifier une plante » y compte les identifications de chaque visiteur, sur une empreinte de son adresse effacée chaque nuit. |
| **OpenStreetMap** | Carte libre du monde, dessinée par des bénévoles (licence ODbL : créditer « © contributeurs d'OpenStreetMap »). Fond de la carte d'« Autour de moi ». |
| **OpenFreeMap** | Service gratuit qui publie les données d'OpenStreetMap en tuiles vectorielles (schéma OpenMapTiles). Notre serveur les lit, avec son accord, pour dessiner le fond d'« Autour de moi ». |
| **Tuile** | Carré de carte de 256 px, repéré par son niveau de zoom et ses numéros (z/x/y). Au niveau z, le monde fait 2^z tuiles de large. Une tuile **vectorielle** contient des traits et des noms, que l'on dessine soi-même. |
| **Web Mercator** | Projection des cartes en ligne (OpenStreetMap, la plupart des sites de cartes) : les directions sont justes, les surfaces grossissent vers les pôles. Utilisée pour la carte d'« Autour de moi », qui couvre au plus 260 km. |
| **Zone floue** | Sur la carte d'« Autour de moi », cercle de 1 km de rayon qui montre qu'une espèce menacée a été vue dans le coin, sans dire où exactement. |
| **GeoNames** | Base géographique libre (CC BY 4.0) des lieux du monde, avec leurs noms dans de nombreuses langues. « Autour de moi » y prend les villes de plus de 15 000 habitants. |
| **Géolocalisation** | Position de l'appareil, donnée par le navigateur seulement si la personne l'accepte. « Autour de moi » l'arrondit à environ 1 km et ne l'enregistre jamais. |
| **GBIF** | *Global Biodiversity Information Facility* : réseau international qui rassemble les observations d'espèces du monde entier. Notre source principale. |
| **UICN / Liste rouge** | Union internationale pour la conservation de la nature. Sa Liste rouge classe les espèces selon leur risque de disparition. |
| **Statuts UICN** | LC : préoccupation mineure · NT : quasi menacée · VU : vulnérable · EN : en danger · CR : en danger critique · EW : éteinte à l'état sauvage · EX : éteinte · DD : données insuffisantes. VU, EN et CR sont les espèces dites « menacées ». |
| **Pl@ntNet** | Service scientifique gratuit d'identification des plantes par photo. |
| **CC BY, CC BY-SA, CC BY-NC, CC0** | Licences Creative Commons. BY : créditer l'auteur. SA : partager sous la même licence. NC : pas d'usage commercial. CC0 : aucune condition. |
| **WCAG AA** | Niveau de référence des règles d'accessibilité du web (contrastes, clavier, lecteurs d'écran…). |
| **Plan du site (sitemap)** | Fichiers XML qui donnent aux moteurs de recherche la liste des pages à indexer, avec leur version dans l'autre langue. Le nôtre ne liste que les pages indexables : pas de fiche courte, pas de page de recherche. `robots.txt` donne son adresse. |
| **V1** | Première version publique du site. |
| **FigJam / Figma** | Outils de conception : FigJam pour les schémas de parcours, Figma pour les maquettes. |
| **Release** | Version publiée et numérotée du projet (ex. v0.1.0), avec la liste de ses changements. |
| **Stack technique** | L'ensemble des outils et technologies avec lesquels le site est construit et hébergé. |
| **Astro** | Outil qui fabrique le site : il produit des pages HTML légères et n'envoie du JavaScript que là où c'est utile. |
| **Îlot (island)** | Morceau interactif d'une page Astro (la carte, la recherche…) ; le reste de la page reste du simple HTML. |
| **Svelte** | Outil pour écrire les parties interactives ; il produit très peu de code dans le navigateur. |
| **TypeScript** | JavaScript avec des types : beaucoup d'erreurs sont repérées avant même de lancer le site. |
| **hreflang** | Balise qui indique aux moteurs de recherche les versions d'une page dans les autres langues (`/fr` ↔ `/en`). `x-default` désigne la version à proposer quand aucune langue ne correspond. |
| **Accept-Language** | Information envoyée par le navigateur à chaque page, qui donne les langues préférées de la personne (« fr-FR, en ; q=0.8 »). La racine du site s'en sert pour choisir la langue, sans cookie. |
| **Cloudflare Workers** | Petits programmes qui tournent sur les serveurs de Cloudflare, près du visiteur. C'est notre serveur. |
| **D1** | Base de données de Cloudflare (SQLite). Elle contient notre index de recherche et nos listes. |
| **Cache** | Copie d'une page ou d'une réponse gardée de côté pour la resservir aussitôt, sans tout recalculer. |
| **API** | Porte d'entrée d'un service pour les programmes (par ex. l'API de GBIF renvoie les données d'une espèce). |
| **Projection Equal Earth** | Façon d'aplatir la Terre sur une carte qui respecte la surface des continents. |
| **EPSG:4326** | Code d'une façon simple de placer des points sur la Terre (latitude et longitude). Les tuiles GBIF sont disponibles dans ce format. |
| **Tuile vectorielle (MVT)** | Morceau de carte envoyé sous forme de données (points, formes) plutôt que d'image. GBIF en fournit pour les observations de chaque espèce ; notre serveur les lit et les redessine en Equal Earth. |
| **OpenStreetMap (OSM)** | Carte du monde libre faite par des bénévoles (rues, chemins, rivières, forêts, noms de lieux), sous licence ODbL : on doit la créditer. |
| **OpenFreeMap** | Service gratuit, sans clé ni cookies, qui fournit les tuiles vectorielles d'OpenStreetMap selon le schéma **OpenMapTiles**. Notre futur fond de carte d'« Autour de moi », avec son accord. |
| **Zone floue** | Sur la carte d'« Autour de moi », tache qui remplace le point exact d'une espèce menacée (VU, EN, CR) : on montre le lieu à 1 km près, pour ne guider personne vers elle. |
| **Natural Earth** | Cartes du monde libres (domaine public) : côtes, terres, pays. Le fond de nos cartes en vient (échelle 1:110 m). |
| **d3** | Bibliothèque JavaScript de dessin de données ; d3-geo dessine les cartes, d3-zoom gère le zoom. |
| **Recherche phonétique** | Recherche par le son plutôt que l'orthographe : « boulot » retrouve « bouleau ». |
| **Clé phonétique** | Version simplifiée d'un nom qui ne garde que son « son », selon les règles de sa langue : « boulot » et « bouleau » donnent tous deux `bUlo`. Elle est calculée pour chaque nom à l'import, et pour le texte tapé au moment de la recherche. |
| **Suggestions (autocomplétion)** | Liste d'espèces proposées sous la barre de recherche pendant la frappe. On la parcourt aux flèches du clavier ; Entrée ouvre la fiche choisie. |
| **Combobox** | Motif d'accessibilité d'un champ accompagné d'une liste de choix : le lecteur d'écran annonce la liste, le nombre de propositions et celle qui est choisie. |
| **Trigramme** | Groupe de 3 lettres qui se suivent (« chêne » → `che`, `hen`, `ene`). Un index par trigrammes retrouve un mot à partir de n'importe quel morceau. |
| **Intégration continue (GitHub Actions)** | Vérifications lancées automatiquement à chaque envoi de code : tests, accessibilité, vitesse, liens cassés. |
| **Playwright** | Outil qui pilote un vrai navigateur pour tester le site comme un visiteur : cliquer, taper au clavier, vérifier ce qui s'affiche. |
| **axe** | Outil qui vérifie automatiquement l'accessibilité d'une page (règles WCAG) ; nous le lançons depuis Playwright. |
| **Vitest** | Outil de tests unitaires : il vérifie de petites fonctions isolées (par ex. le choix de la langue d'après le navigateur), sans navigateur, en quelques millisecondes. |
| **lychee** | Outil qui vérifie que les liens d'un site ou d'une documentation ne sont pas cassés. |
| **Budget de poids** | Poids maximal autorisé pour une page (fichiers, scripts, polices). La vérification Lighthouse échoue s'il est dépassé. |
| **Lighthouse** | Outil de Google qui mesure la vitesse, l'accessibilité et le référencement d'une page. |
| **WCVP** | *World Checklist of Vascular Plants*, la liste mondiale des plantes vasculaires tenue par les jardins botaniques de Kew. Nomen y prend la forme de vie de chaque plante pour reconnaître les arbres. Licence CC BY 3.0. |
| **Forme de vie** | Allure générale d'une plante : arbre, arbuste, herbe annuelle, liane… (« tree », « shrub », « annual »… dans WCVP). |
| **Wikidata** | Base de connaissances libre (CC0) liée à Wikipédia. Nomen y trouve, pour chaque espèce, sa photo (Wikimedia Commons) et ses articles Wikipédia, grâce à l'identifiant du Catalogue of Life. |
| **QLever** | Moteur de requêtes sur Wikidata (université de Fribourg-en-Brisgau), assez rapide pour lire les 2,3 millions d'espèces en quelques secondes. |
| **Score « bien documentée »** | Note sur 10 d'une espèce (photo, nom français, article Wikipédia, nombre d'observations) : elle classe les listes. « Bien documentée » = photo, nom français et article ; ces espèces ont la fiche complète. |
| **Téléchargement SQL (GBIF)** | Demande faite à GBIF sous forme de requête SQL (ex. « nombre d'observations par espèce et par pays ») ; GBIF la calcule sur ses milliards d'observations en 15 à 20 minutes et renvoie un fichier. Il faut un compte GBIF. |
| **DOI** | Identifiant permanent d'un jeu de données ou d'un article (ex. `10.15468/dl.hjxn9v`), qui permet de le citer. GBIF en attribue un à chaque téléchargement. |
| **NE (non évaluée)** | Espèce que l'UICN n'a pas encore évaluée : la grande majorité (1,5 million sur 1,65 million d'espèces observées). Ce n'est pas un statut de menace. |
| **Sentry** | Service qui signale les erreurs du site en ligne. Chez nous, seulement celles du serveur, sans aucune donnée sur le visiteur. |
| **DSN (Sentry)** | Adresse qui permet au site d'envoyer ses erreurs à notre projet Sentry. Gardée dans les secrets Cloudflare, jamais dans le dépôt. |
| **Analyses intégrées de Cloudflare** | Statistiques (requêtes, pages vues, visites, pays) que Cloudflare calcule sur ses serveurs pour chaque domaine, sans rien ajouter dans la page : ni script, ni cookie. |
| **Site de test** | Copie du site en ligne (`test.nomenature.org`) pour vérifier une version avant de l'ouvrir au public. Les moteurs de recherche ne l'indexent pas. |
| **Vrai site (production)** | Le site ouvert au public, `nomenature.org`. Il ne reçoit que les versions publiées (fusion dans `main`) et les données du mois ; il est indexé par les moteurs de recherche, contrairement au site de test. |
| **Surveillance de disponibilité** | Un service (ici Sentry) appelle une page du site à intervalle régulier et prévient quand elle ne répond plus. Chez nous : l'accueil de `nomenature.org`, toutes les 5 minutes. |
| **Compression (gzip, brotli)** | Le serveur réduit les fichiers texte avant de les envoyer, et le navigateur les remet en état : un fichier de 65 Ko n'en pèse plus que 12. |
| **Catalogue of Life (COL) / COL XR** | Liste mondiale de référence des noms d'espèces. La version « XR » (étendue) est complétée par des milliers d'autres listes ; c'est celle qu'utilise GBIF depuis 2026. |
| **Genre** | Groupe d'espèces très proches, première partie du nom latin (*Quercus* = les chênes). Beaucoup de noms courants désignent un genre plutôt qu'une espèce (« chêne », « bouleau »). |
| **Synonyme** | Ancien ou autre nom latin d'une espèce (*Quercus pedunculata* est un synonyme de *Quercus robur*). La recherche doit les comprendre et renvoyer vers le nom accepté. |
| **Essai (spike)** | Petit développement jetable pour vérifier qu'une solution tient la route avant de bâtir dessus. |
| **Fiche espèce** | Page d'une espèce (`/fr/espece/quercus-robur`) : noms, statut, résumé Wikipédia, chiffres, espèces proches. Construite à la demande par notre serveur à partir des **fichiers de fiches** (3 000 fichiers où chaque genre est rangé en entier). |
| **Fiche courte** | Version d'une fiche espèce quand il manque le nom courant, l'article Wikipédia ou la photo : un encadré dit ce qui manque et renvoie vers GBIF. C'est le cas de presque toutes les espèces (toutes sauf les 30 224 « bien documentées »). |
| **Aperçu photo** | Sur ordinateur, la photo d'une espèce qui s'ouvre au survol (ou au focus clavier) d'une ligne de liste, avec son crédit ; Échap la ferme. Sur téléphone, une petite photo est affichée directement dans la ligne. |
| **Galerie de photos** | Sur la fiche espèce, jusqu'à 6 photos de l'espèce, chacune avec son crédit : une rangée de vignettes sous la photo permet d'afficher les autres à sa place. |
| **Photos choisies (iNaturalist)** | Les photos qu'iNaturalist retient pour présenter une espèce (« taxon photos »), choisies par ses curateurs. Utilisées pour la galerie en v1.2.0 et v1.2.1, abandonnées en v1.2.2 : l'API d'iNaturalist refuse les serveurs de Cloudflare. |
| **Annotation « vivant ou mort » (iNaturalist)** | Mention ajoutée à une observation par la communauté d'iNaturalist (vivant, mort, impossible à dire), publiée par GBIF dans le champ `vitality`. Nomen Nature écarte les photos d'animaux notés morts. |
| **Indice de présence** | Ce que montre une observation : l'être vivant lui-même, ou une trace (empreinte, os, crottes, nid…). Publié par GBIF dans `evidenceOfPresence` ; la galerie ne garde que l'être vivant. |
| **Observation « de recherche » (iNaturalist)** | Observation d'iNaturalist dont l'espèce est confirmée par la communauté ; iNaturalist les publie chez GBIF avec leurs photos (auteur et licence). Source des photos de la galerie depuis la v1.2.2. |
| **Relais de photos** | Notre serveur va chercher la photo chez Wikimedia ou iNaturalist et la renvoie au visiteur, dont le navigateur ne contacte que nomenature.org (rien n'est transmis à ces sites). La photo est gardée un an dans le cache de Cloudflare. |
| **Open Graph** | Balises qui décrivent une page quand on la partage (titre, description, image) : WhatsApp, réseaux sociaux et messageries les lisent pour afficher l'aperçu. |
| **noindex** | Consigne qui demande aux moteurs de recherche de ne pas proposer une page dans leurs résultats. Les fiches courtes la portent : on peut les visiter et les partager, mais Google ne les montre pas. |
| **WebP** | Format d'image plus léger que le JPEG, lu par tous les navigateurs récents. Wikimedia Commons le fournit pour ses vignettes. |
| **Homonyme** | Même nom latin donné à deux espèces de règnes différents (*Morus* est un mûrier et un fou de Bassan). Leurs fiches sont départagées par l'identifiant du Catalogue of Life à la fin de l'adresse. |
| **Zones d'une espèce** | Pays et continents où une espèce a été observée au moins 5 fois (GBIF) ; servent au filtre « Où » de la page de résultats. |
| **Shapefile** | Format de fichier courant pour les cartes (formes et attributs dans plusieurs fichiers). Natural Earth publie ses pays dans ce format ; notre outil de carte le lit lui-même. |
| **nLPD / RGPD** | Lois sur la protection des données : la nouvelle loi suisse (nLPD, depuis septembre 2023) et le règlement européen (RGPD), qui s'applique aux visiteurs de l'Union européenne. Elles demandent de dire qui traite quelles données, pourquoi, avec quels services, et comment exercer ses droits : c'est la page « Confidentialité ». |
| **Mentions légales** | Page qui dit qui publie le site (nom, canton, contact) et qui l'héberge, sous quelles licences sont le code et les contenus, et les limites des informations données. |
| **En-têtes de sécurité (HSTS, CSP)** | Consignes que le serveur envoie au navigateur avec chaque page. HSTS : « utilise toujours HTTPS pour ce site » ; CSP (*Content Security Policy*) : ce que la page a le droit de faire, par exemple ne jamais s'afficher dans le cadre d'un autre site. Nomen les définit dans `src/lib/securite.ts`. |
