# Journal des versions

Toutes les évolutions notables du projet sont consignées ici.
Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Numérotation : [Semantic Versioning](https://semver.org/lang/fr/).

## [Non publié]

## [1.5.0] - 2026-12-16

### Modifié
- « Autour de moi » : la taille des points dépend du nombre d'observations de chaque case, comparé aux autres cases de la même carte (4, 6, 9 ou 13 px : le quart le moins observé, jusqu'à la moitié, jusqu'à 85 %, les 15 % les plus observés). La carte ne montre plus un quadrillage régulier là où tout est observé. Légende « Observations : peu … beaucoup ».

## [1.4.0] - 2026-12-15

### Ajouté
- « Autour de moi » : la carte a un vrai fond OpenStreetMap (lacs, rivières, forêts, routes et chemins, noms des villes et des lacs), dessiné par notre serveur à partir des tuiles d'OpenFreeMap ; le navigateur ne contacte aucun service de cartes. Hors du rayon, la carte est assombrie. Crédit « © OpenMapTiles · © contributeurs d'OpenStreetMap » sur la carte et légende dessous.
- Les espèces menacées (VU, EN, CR) observées autour apparaissent en zones floues de 1 km de rayon (3 au plus), jamais à leur position exacte.

### Modifié
- Les endroits où l'on a observé sont des points de 9 px, plus serrés (environ 16 sur le diamètre du cercle au lieu de 10). La carte est en Web Mercator et ne dessine plus les frontières des pays.
- Pages « Sources et crédits » et « Confidentialité » : OpenStreetMap, OpenMapTiles et OpenFreeMap ajoutés.

## [1.3.1] - 2026-12-08

### Corrigé
- Calque « Diversité » : les noms des pays ont un contour fin autour des lettres, et non plus de grosses bulles sombres (le contour était compté dans le plan de la carte, agrandi à l'écran).

## [1.3.0] - 2026-12-08

### Ajouté
- Calque « Diversité » sur la carte d'un continent : deux boutons « Relief / Diversité » ; « Diversité » colore chaque pays selon son nombre d'espèces recensées (5 paliers, du foncé au clair), avec une légende sous la carte sur ordinateur et une légende courte sur téléphone. Marche sans JavaScript.

### Corrigé
- Une fiche ne perd plus sa galerie quand GBIF met plus de 2,5 s à donner les observations d'une espèce demandée pour la première fois : cette recherche, la plus lourde, a maintenant 5 s (relevé dans Sentry).

## [1.2.3] - 2026-12-08

### Corrigé
- La galerie de photos n'affiche plus d'animal mort (une photo qui peut choquer, les enfants en particulier) ni de simple trace (empreinte, os, crottes, nid) : les observations notées ainsi sur iNaturalist sont écartées, et les animaux notés vivants passent d'abord. Une liste de photos exclues à la main couvre les cas que personne n'a notés.

## [1.2.2] - 2026-12-08

### Corrigé
- La galerie de photos (QUE-48) et la photo de secours d'iNaturalist (QUE-24) marchent en ligne : l'API d'iNaturalist répond « 429, trop de requêtes » aux serveurs de Cloudflare (relevé dans Sentry). Les photos viennent maintenant des observations d'iNaturalist publiées par GBIF (observations « de recherche », licences libres seulement, une photo par auteur, 6 au plus) ; les images passent toujours par notre serveur et chaque photo garde son crédit et son lien vers iNaturalist.

## [1.2.1] - 2026-12-08

### Corrigé
- Les fiches espèces sont de nouveau gardées en cache chez Cloudflare quand iNaturalist ne répond pas : en ligne, il ne répond pas aux serveurs de Cloudflare, et depuis la v1.2.0 aucune fiche n'était plus gardée en cache. Chaque échec d'iNaturalist est maintenant signalé à Sentry (au plus un message toutes les 10 minutes par instance du serveur), pour en trouver la cause ; la galerie (QUE-48) et la photo de secours d'iNaturalist (QUE-24) n'apparaissent pas en ligne tant qu'elle n'est pas réglée.

## [1.2.0] - 2026-12-07

### Ajouté
- Galerie de photos sur la fiche espèce : jusqu'à 6 photos, la photo de la fiche puis celles choisies pour l'espèce sur iNaturalist (licences libres seulement), chacune avec son crédit. Une rangée de vignettes sous la photo (qui défile de côté sur téléphone) affiche la photo choisie à la même place ; flèches gauche et droite au clavier. Seule la première photo est chargée d'avance ; sans JavaScript, la fiche garde sa seule photo (QUE-48).

## [1.1.0] - 2026-12-07

### Ajouté
- Photo des espèces dans les listes (résultats de recherche, page d'un continent, Autour de moi) : sur ordinateur, un aperçu de 240 px s'ouvre au survol ou au focus d'une ligne et se ferme avec Échap ; sur téléphone, une petite photo de 56 px dans chaque ligne, avec son crédit, et les courbes de niveau quand l'espèce n'a pas de photo. Les photos ne sont chargées que lorsqu'elles sont affichées (QUE-47).

## [1.0.0] - 2026-12-07

Ouverture au public de Nomen Nature sur <https://nomenature.org>.

### Ajouté
- Le vrai site est ouvert : checklist qualité vérifiée sur `nomenature.org` (pages du plan, liens internes, en-têtes de sécurité, Lighthouse 98 à 100 en performance), surveillance de disponibilité toutes les 5 minutes (QUE-52).

### Corrigé
- Déploiement du vrai site : la vérification en ligne réessaie pendant 2 minutes au plus. Au premier déploiement, le nouveau domaine n'était pas encore visible depuis GitHub et la vérification avait échoué alors que le site répondait.

## [0.15.0] - 2026-12-07

### Ajouté
- Le vrai site, `nomenature.org` : environnement Cloudflare « production », construit en mode « public » (indexable, `robots.txt` ouvert avec l'adresse du plan du site) par `npm run deploy:prod`. Il est déployé à chaque fusion dans `main` (chaque release) et après l'import mensuel des données, puis vérifié en ligne ; le site de test suit toujours `develop` (QUE-50).

## [0.14.0] - 2026-12-04

### Ajouté
- Le vrai logo, choisi parmi trois pistes : « Nomen » entre guillemets (nommer le vivant), lettres crème et guillemets menthe, dans l'en-tête. Favicon (un grand « lisible à 16 px), icônes pour l'écran d'accueil du téléphone (‹N›) et manifeste, image d'aperçu générique pour les partages des pages sans photo. Fichiers maîtres dans `docs/02-Conception/logo/` (QUE-41).
- Plan du site pour les moteurs de recherche : `/sitemap-index.xml` renvoie vers les pages (accueil, identifier, autour de moi, espèces menacées, continents, groupes, pays) et vers les fiches bien documentées, environ 99 000 adresses en 8 fichiers ; chaque adresse annonce sa version dans l'autre langue, aucune fiche courte (« noindex ») n'y figure, et les dates sont celles de l'import mensuel. Les fichiers des fiches sont préparés par l'outil des données (`tools/donnees/plan.ts`, nouvelle étape de l'import, et à l'installation d'un paquet qui n'en a pas). `robots.txt` donne l'adresse du plan ; le site de test continue de tout interdire (QUE-43).
- Pages « À propos », « Sources et crédits », « Confidentialité » et « Mentions légales », en français et en anglais, d'après les maquettes : fil d'Ariane, titre, chapô, sections, encadré « Sur cette page » sur ordinateur, date de mise à jour, liens du pied de page. La confidentialité explique ce que le site fait vraiment : position arrondie et jamais enregistrée, photos envoyées à Pl@ntNet sans être gardées, limite d'identifications sur une empreinte du jour de l'adresse IP, pays du visiteur pour l'ordre des listes, statistiques sans cookies, erreurs envoyées à Sentry sans données personnelles. Les mentions légales donnent l'éditeur (Quentin Mafille, canton de Berne, Suisse), le contact `contact@nomenature.org`, l'hébergeur et les licences. Textes relus avant l'ouverture (QUE-42, QUE-45).
- « Sources et crédits » cite les données du mois avec leurs DOI, lus dans le fichier de l'import (`sources.json`) : édition du Catalogue of Life et chaque téléchargement GBIF (nombre de lignes, licence), puis WCVP, Wikidata et GeoNames ; les citations se mettent à jour seules après chaque import (QUE-44).
- En-têtes de sécurité sur toutes les réponses, pages du serveur comme fichiers servis tels quels (`public/_headers`) : HTTPS imposé au navigateur pendant un an (HSTS), types de fichiers respectés, aucune page d'origine transmise aux autres sites, caméra et position réservées à nos pages, site impossible à afficher dans le cadre d'un autre (QUE-45).

### Modifié
- Fiche espèce : « Le savais-tu ? » au lieu de « Sais-tu ? ». Les liens vers d'autres sites (Wikipédia, GBIF, source et licence de la photo) s'ouvrent dans un nouvel onglet, sans transmettre la page d'origine ; une petite flèche oblique le montre et les lecteurs d'écran entendent « nouvel onglet » (QUE-46).
- Confidentialité : Pl@ntNet note seulement la date et l'heure de chaque demande, pour compter notre quota (d'après ses conditions, relues le 4 décembre 2026) (QUE-45).
- Vérification de la vitesse (Lighthouse) : 5 mesures par page au lieu de 3, et la médiane de chaque valeur. Un pic isolé de la machine de GitHub ne fait plus échouer une pull request ; les seuils ne changent pas.
- Fiche espèce : l'« aire principale » (ou l'« aire connue » d'une fiche courte) est un lien vers la page du continent, où l'on choisit un pays.

### Corrigé
- Citation de la World Checklist of Vascular Plants (WCVP) : son DOI n'existait pas ; elle renvoie désormais à l'article de référence (*Scientific Data*, 2021). Elle s'affichera corrigée sur « Sources et crédits » après le prochain import (QUE-45).
- Vérification hebdomadaire des liens externes, en échec depuis le 23 novembre : GBIF, l'UICN et le Catalogue of Life refusent les robots (réponse 403, la page existe), et une adresse locale de la documentation était testée (QUE-45).
- Fond de courbes de niveau absent de la page introuvable (404) et des résultats de recherche sur le site de test : la règle de la page l'emporte désormais toujours sur celle du gabarit, quel que soit l'ordre des feuilles de style.

### Sécurité
- Faille « déni de service » de `ws` (alerte npm « high »), utilisé seulement par les outils de développement de Cloudflare (miniflare) : version 8.23.1 imposée. `npm audit` ne signale plus rien ; l'ancienne alerte sur picomatch avait déjà disparu (QUE-45).

## [0.13.0] - 2026-12-02

Lot 9 terminé : « Identifier une plante ». On prend ou on choisit jusqu'à 5 photos d'une plante, réduites dans le téléphone avant l'envoi ; notre serveur les envoie à Pl@ntNet avec sa clé secrète, au plus 20 fois par jour et par visiteur, et la page montre les trois espèces les plus probables, avec leur jauge de confiance et un lien vers leur fiche. Les photos ne sont gardées nulle part. Corrigé aussi : une erreur 500 intermittente de la recherche. Prochain lot : les finitions avant l'ouverture.

### Ajouté
- Résultats de l'identification, d'après la maquette « Identifier une plante — résultats » (ordinateur et téléphone) : « Ta photo » (renvoyée dans la page, jamais gardée sur le serveur), « Qu'as-tu photographié ? » pour identifier à nouveau avec la partie de la plante, « Changer de photo » et « Ajouter une photo » (jusqu'à 5, les précédentes repartent avec leur partie), « C'est probablement… » avec les 3 propositions reliées à nos fiches (nom, nom latin, groupe et famille, statut UICN), leur jauge de confiance et « Voir la fiche », le conseil « Pas sûr ? » sous 50 % et la mention de Pl@ntNet. Écran « Pas de connexion » avec « Réessayer » si l'envoi part hors ligne (QUE-40).
- Identification par Pl@ntNet sur notre serveur : les photos envoyées sont vérifiées (1 à 5, JPEG ou PNG d'après leurs premiers octets, 10 Mo chacune au plus), puis envoyées à Pl@ntNet avec la clé secrète `PLANTNET_CLE` (jamais dans le navigateur), avec la partie de chaque photo. Limite de 20 identifications par jour et par visiteur, comptées dans un Durable Object de Cloudflare sur une empreinte du jour de l'adresse IP (rien de lisible, effacée à minuit UTC) ; « Reviens demain ! » quand le quota du jour de Pl@ntNet est presque épuisé ou dépassé. États « Photo refusée », « On n'a pas reconnu cette plante », « Pl@ntNet ne répond pas » et « Reviens demain ! » ; propositions affichées simplement en attendant QUE-40. Sans clé : « Bientôt disponible » ; en local sans clé, des réponses d'essai pour les tests (QUE-39).
- Page « Identifier une plante » (`/fr/identifier`, `/en/identify`), d'après la maquette « choisir une photo » (ordinateur et téléphone) : zone « Prends une photo ou dépose-la ici », « Prendre une photo » (appareil photo du téléphone), « Choisir une image » (ou glisser-déposer), conseils « Pour un bon résultat » et mention de confidentialité. Avec JavaScript, jusqu'à 5 photos réduites dans le navigateur (1 280 px sur le petit côté, JPEG de qualité 90) puis envoyées tout de suite ; sans JavaScript, un formulaire classique avec la partie de la plante. L'identification par Pl@ntNet arrive avec QUE-39 : un envoi affiche pour l'instant « Bientôt disponible ». Bouton « Identifier une plante » de l'accueil (QUE-38).

### Corrigé
- Accueil sur téléphone : la page sautait quand la police arrivait (le bouton « Identifier une plante » passait sous « Autour de moi », décalage de 0,13 dans Lighthouse) ; les deux boutons sont désormais l'un sous l'autre. Les suggestions de recherche ne chargent leur script que pour la barre affichée (`client:visible`).
- Recherche (page et suggestions), listes, accueil et « Autour de moi » : erreur 500 intermittente sur le site de test, quand une requête reprenait la lecture d'un fichier commencée par une autre requête déjà terminée (interdit par Cloudflare ; Sentry NOMEN-NATURE-2 et 3, depuis le 24.11.2026). Seules les lectures terminées sont désormais gardées en mémoire.

## [0.12.0] - 2026-12-02

Lot 8 terminé : « Autour de moi ». La page demande la position, arrondie à environ 1 km et jamais enregistrée, ou laisse choisir un lieu sur la carte ou par le nom d'une ville. Elle montre ensuite les espèces observées autour, dans un rayon de 5, 25 ou 100 km, sur une carte locale dessinée sur notre propre fond et dans une liste des plus observées. Plus aucun journal des requêtes, ni cache pour les pages avec un lieu. Prochain lot : « Identifier une plante ».

### Ajouté
- « Autour de moi » : les espèces observées autour du lieu, d'après la maquette (ordinateur et téléphone). Une demande à GBIF compte les observations dans la nature (ni spécimens de musée, ni fossiles, ni êtres vivants captifs) dans un rayon de 5 km, élargi à 25 puis 100 km s'il n'y a rien (« Rien à 5 km : rayon élargi à 25 km »), ou dans le rayon choisi ; elle est croisée avec les listes du mois du pays (ou du monde) pour les noms, le groupe et le statut. Liste des plus observées autour (« Oiseaux · 14 289 observations »), puces des groupes présents, « Afficher 24 espèces de plus », titre « 38 espèces observées près de toi » (ou « Plus de 1 000 »). Carte locale sur notre propre fond : courbes décoratives, frontières et côtes, cercle en pointillés ambre, lieu et hexagones où l'on a observé (tuiles de densité de GBIF). Rien n'est gardé en cache ; si GBIF ne répond pas, la page le dit (QUE-36).
- Page « Autour de moi » (`/fr/autour-de-moi`, `/en/near-me`), d'après les maquettes « demande de position » et « Position non partagée » : explication, bouton « Partager ma position » (la position, arrondie à environ 1 km, part dans l'adresse : `?lat=46.20&lon=6.14`), et en cas de refus ou d'échec, « Choisir sur la carte » et la recherche d'une ville. Choix sur la carte : la carte du monde, puis celle d'un continent, où un clic donne le point (au clavier ou sans JavaScript, chaque pays mène à son centre). Le lieu choisi s'affiche avec ses coordonnées et la ville la plus proche (« 46.20°N · 6.15°E — Genève ») ; les espèces proches arrivent avec QUE-36. Bouton « Autour de moi » de l'accueil (QUE-35).
- Import : les 31 807 villes de plus de 15 000 habitants de GeoNames (CC BY 4.0), avec leurs noms français et anglais et ceux de cinq autres langues pour la recherche (« Genf » trouve Genève), en 689 petits fichiers (`villes/recherche/…`, `villes/cases/…`) ; rien n'est envoyé à un service tiers (QUE-35).

### Modifié
- Accueil : la photo de la première espèce menacée est chargée en priorité, et Lighthouse accepte jusqu'à 3 s pour l'afficher sur cette page (téléphone en 4G lente) ; le fond de courbes de niveau de la maquette s'affiche enfin (il était écrasé par le style de base) (QUE-35).
- Vie privée : plus aucun journal des requêtes chez Cloudflare (leur adresse peut contenir le lieu d'« Autour de moi ») ; les pages avec un lieu ou une ville ne sont gardées dans aucun cache, ne sont pas indexées et n'envoient pas leur adresse (« no-referrer ») (QUE-35).

## [0.11.0] - 2026-11-30

Lot 7 terminé : les listes et l'accueil. Chaque pays a sa page, avec ses chiffres, une carte de situation et ses espèces, les menacées d'abord ; chaque groupe a sa liste, près de chez toi, sur ton continent ou dans le monde, et la page des espèces menacées les réunit toutes. La nouvelle page d'accueil propose la recherche, la carte du monde, les espèces menacées près de chez toi et les groupes. L'import mensuel lit désormais toute édition du Catalogue of Life, et le relais des photos ne sert plus de photo trop lourde. Prochain lot : « Autour de moi ».

### Ajouté
- Nouvelle page d'accueil, d'après la maquette de la direction E (ordinateur et téléphone) : « Atlas du vivant · 1,6 million d'espèces », « Apprends à nommer le vivant qui t'entoure », recherche avec suggestions, carte du monde dans son cadre, espèces menacées près du visiteur (pays de la connexion, sinon son continent, sinon le monde ; rangée qui défile sur téléphone) avec « changer » pour choisir un autre pays sans cookie ni JavaScript (`/fr?pays=fr`), « Voir toutes les espèces menacées », et « Explorer par groupe » vers les 13 listes. Les boutons « Autour de moi » et « Identifier une plante » arriveront avec les lots 8 et 9 (QUE-34).
- Listes d'un groupe, d'après la maquette « Liste d'un groupe — Oiseaux » (ordinateur et téléphone), en français (`/fr/groupe/oiseaux`) et en anglais (`/en/group/birds`), rendues par le serveur : « Groupe · 11 192 espèces observées dans le monde », filtres en liens « Où » (le pays et le continent de la connexion, le monde, ou le lieu d'un lien partagé) et « Statut » (toutes, menacées), tri, grille de cartes espèce et « Afficher 24 espèces de plus » ; sans JavaScript (QUE-33).
- Page des espèces menacées (`/fr/especes-menacees`, `/en/threatened-species`), sur le même modèle : les plus menacées d'abord, filtres « Où » et « Groupe » ; lien du menu ; bouton « Voir les N espèces menacées » du panneau des continents (QUE-33).
- Import : listes du monde entier par groupe (`listes/monde/…`, d'après les observations de chaque espèce dans le monde : 1 021 839 espèces observées au moins 5 fois, dont 37 807 menacées) ; données d'exemple complétées (QUE-33).
- Grille de cartes espèce et menu de tri communs aux pages des pays et aux listes (QUE-33).
- Pages des pays, d'après la maquette « Pays — Suisse » (ordinateur et téléphone), en français (`/fr/pays/suisse`) et en anglais (`/en/country/switzerland`), rendues par le serveur à partir des listes du mois : fil d'Ariane « Monde › Europe › Suisse », coordonnées, phrase tirée des chiffres, chiffres clés, carte de situation (le pays et ses voisins, point ambre, noms sans chevauchement), puces des groupes, tri « menacées d'abord » ou « les plus observées » (menu qui marche sans JavaScript), grille de cartes espèce avec photo créditée, « Afficher 24 espèces de plus » ; 251 pays et territoires (QUE-32).
- Outil `tools/carte/pays.ts` : cadre de chaque pays et de son plus grand morceau dans les cartes des continents, continent et position de chaque pays (`src/data/carte/pays.json`) (QUE-32).

### Modifié
- Photos des cartes espèce chargées quand 30 % de la carte est à l'écran (et non dès le premier pixel) ; budget de poids de l'accueil porté à 300 Ko, comme les autres pages avec photos, et budget de polices de ces pages à 135 Ko (les crédits des photos peuvent demander les lettres « latin étendu » de la police mono) (QUE-34).
- Accueil gardé chez Cloudflare avec une entrée par pays du visiteur, et dans le navigateur seulement (« private ») ; la barre de recherche accepte un autre texte d'exemple (QUE-34).
- Budget de poids des pages de listes avec photos (pays, groupes, espèces menacées) porté à 300 Ko, comme les fiches espèces ; Lighthouse mesure aussi la liste des oiseaux (QUE-33).
- Listes : au-delà des 500 mieux classées, les espèces menacées d'un groupe sont plafonnées à 300 (les plus graves, puis les plus observées) ; sans limite, la liste des arbres du monde pesait 1,2 Mo. Les totaux restent exacts (QUE-33).
- Les pays du panneau des continents (puces et carte) mènent à la page du pays ; l'ancienne adresse `?pays=ch` y est redirigée (QUE-32).

### Corrigé
- Import mensuel : l'édition COL26.11 du Catalogue of Life est arrivée dans un export sans les colonnes de classification (règne… genre), et l'import n'a trouvé aucune espèce (arrêté par le contrôle de la recherche, rien n'a été publié). La classification est maintenant reconstruite en remontant les parents de chaque taxon, quel que soit l'export (résultat identique octet pour octet sur l'édition d'octobre) ; l'import s'arrête net sous un million d'espèces.
- Relais des photos : quand Wikimedia refusait une vignette sur le moment (trop de demandes, panne), notre serveur envoyait la photo originale, parfois de plusieurs Mo ; il répond maintenant « indisponible » (503, sans cache) et ne sert l'original que s'il n'y a pas de vignette et qu'il pèse moins de 512 Ko ; une vignette de 330 ou 500 px de plus de 200 Ko (vu : 305 Ko au lieu de 58) est refusée de même ; une photo qui ne vient pas laisse l'image d'attente (courbes de niveau) au lieu d'une image cassée (QUE-33).
- Les rapports Lighthouse de l'intégration continue sont bien gardés (le dossier `.lighthouseci` était ignoré).
- Noms français écrits à l'anglaise, avec une majuscule à chaque mot (« L'Anguille Européenne », « Compère De Guinée ») : remis en forme à l'affichage (« L'anguille européenne », « Compère de Guinée ») ; « Bouleau á papier » → « Bouleau à papier » ; environ 1 900 noms concernés (QUE-33).
- Photos Commons dont le nom contient une virgule (« Sociable_Lapwing,_Korgalzhynskiy… ») : le relais de notre serveur répondait 404 (QUE-32).

## [0.10.0] - 2026-11-27

Lot 6 terminé : la carte. La carte du monde est sur l'accueil et chaque continent a sa page avec ses pays, dessinées par notre serveur en Equal Earth (Natural Earth) et zoomables à la souris, aux doigts et au clavier. Un panneau montre les espèces du continent ou du pays choisi (toutes, menacées, par groupe), et les courbes de niveau, calculées chaque mois à partir des observations GBIF, montrent où l'on a observé le plus d'espèces. Prochain lot : les listes et l'accueil.

### Ajouté
- Carte du monde sur l'accueil (lot 6) : continents dans des nuances de vert distinctes, chacun est un lien vers sa page ; frontières Natural Earth 1:110 m déjà projetées en Equal Earth par notre serveur, lisibles sans JavaScript (QUE-29).
- Pages des continents (`/fr/continent/europe`, `/en/continent/north-america`…), construites d'avance : fil d'Ariane « Monde › Europe », pays du continent en Natural Earth 1:50 m, voisins en sombre, noms des principaux pays sans chevauchement, en-tête du panneau (« Continent · 52°N 15°E ») ; d'après la maquette « Continent — Europe » (QUE-29).
- Zoom de la carte avec d3-zoom (16 Ko de JavaScript) : molette, glisser, pincer, boutons + et − (sur ordinateur), touches + − 0 et flèches ; les traits et les noms gardent leur taille, et davantage de pays sont nommés en zoomant ; sur téléphone, un doigt fait toujours défiler la page (QUE-29).
- Panneau des espèces sur la page d'un continent, d'après la maquette : chiffres (espèces observées, menacées, pays), puces des pays (les plus riches, puis « + N »), onglets Toutes / Menacées / Par groupe et premières espèces avec leur badge, liens vers les fiches ; tout en liens, sans JavaScript ; sur téléphone, sous la carte avec sa poignée (QUE-30).
- Choisir un pays (puce ou carte) montre ses espèces dans le panneau (`?pays=ch`), le pays entouré d'ambre sur la carte et dans le fil d'Ariane « Monde › Europe › Suisse », en attendant les pages pays du lot 7 (QUE-30).
- Import : adresse de la fiche et groupe dans chaque ligne des listes, listes « toutes » et « menacées » par région (4 014 fichiers de listes) ; données d'exemple complétées (QUE-30).
- Courbes de niveau calculées sur la carte du monde et des continents : richesse du vivant d'après les espèces distinctes observées par case d'un degré (nouvelle demande SQL à GBIF dans l'import mensuel), échelle logarithmique, terres seules, lissage, d3-contour ; niveaux propres à chaque continent sur sa page ; traits fins, une courbe sur quatre plus marquée, à épaisseur fixe au zoom ; phrase du panneau « Les courbes serrées montrent où la vie est la plus riche » (QUE-31).
- Import : courbes de niveau dans le paquet (`carte/courbes.json`, 30 Ko compressés pour le monde) ; masque des terres à un degré versionné (`src/data/carte/terres-un-degre.txt`) ; données d'exemple complétées (QUE-31).
- Outil `tools/carte/pays.ts` (lecteur shapefile sans dépendance, simplification, découpe au cadre) : 16 Ko compressés pour le monde, de 3 à 23 Ko par continent (QUE-29).

### Modifié
- Accueil rendu par le serveur (courbes de niveau du mois), gardé un jour chez Cloudflare ; 170 Ko (QUE-31).
- Pages des continents rendues par le serveur (le panneau dépend du pays et de l'onglet choisis), gardées un jour chez Cloudflare avec une entrée par pays et par onglet ; 166 Ko par page (QUE-30).

## [0.9.0] - 2026-11-27

Lot 5 terminé : la recherche. La barre de recherche propose les espèces pendant la frappe, en français, anglais et latin, même avec des fautes (« boulot » → bouleaux), et mène à une page de résultats avec « Tu voulais dire… » et des filtres par groupe, par statut et par lieu (Monde, ton pays, ton continent), qui marche sans JavaScript. Prochain lot : la carte.

### Ajouté
- Moteur de recherche en TypeScript, traduit de l'essai du lot 1 (même score, même tri) : **39/40** sur le jeu de test du lot 1, comme en Python ; lu par notre serveur (index et fiches), le navigateur ne reçoit que les résultats (QUE-27).
- Espèces proposées : « Tu voulais dire… » quand le texte n'a été trouvé que par le son (« boulot » → bouleaux), espèces les plus observées d'abord, espèces du genre visé (« birch » → bouleaux) : **55/55** recherches de test avec une bonne réponse dans les 5 premières, 54 en première (QUE-27).
- Suggestions pendant la frappe sur la barre de recherche : îlot Svelte (~15 Ko compressés), au clavier (flèches, Entrée, Échap) et au lecteur d'écran (combobox ARIA), en français, anglais et latin ; API `/api/recherche` (8 espèces, gardées en cache) ; sans JavaScript, la barre reste un formulaire vers la page de résultats (QUE-27).
- Index de la recherche : chaque nom d'espèce porte aussi l'adresse de sa fiche, ses observations, son statut, son groupe et ses noms principaux ; fichiers d'environ 96 Ko (lus par le serveur), 7 274 fichiers. Import : fiches avant l'index (QUE-27).
- Page de résultats, d'après les maquettes « boulot » (ordinateur et téléphone) et « Aucun résultat », en français (`/fr/recherche?q=…`) et en anglais (`/en/search?q=…`), rendue par le serveur avec le même moteur que les suggestions (30 espèces), **sans JavaScript** et jamais indexée : « Tu voulais dire « … » ? » avec lien vers la recherche corrigée, « N espèces pour « … » », lignes espèce (nom, nom latin, groupe, observations, badge de statut) vers les fiches (QUE-28).
- Filtres de la page de résultats, en liens : groupes présents dans les résultats (du plus fourni au moins fourni) et « Menacées seulement » (CR, EN, VU) ; sur téléphone, rangées de puces à faire défiler ; filtres sans résultat → « Retirer les filtres » (QUE-28).
- Filtre « Où » de la page de résultats : Monde, le pays et le continent du visiteur (donnés par Cloudflare pour la requête, jamais enregistrés), et le lieu d'un lien partagé ; une espèce y compte à partir de 5 observations. La page n'est plus gardée que par le navigateur (« private »), puisque ses puces dépendent du visiteur. Sur téléphone, statut et lieu partagent une rangée, qui défile jusqu'à la puce active (QUE-28).
- Import : pays et continents de chaque espèce (948 659 espèces, 4 millions de couples) dans 3 000 fichiers `zones/<n>.json` regroupés par genre comme les fiches (29 Mo, 78 Ko au plus), lus par le serveur seulement quand le filtre « Où » est choisi ; données d'exemple complétées (QUE-28).
- États de la page : « Aucune espèce trouvée » avec le bouton « Explorer par groupe » (vers l'accueil jusqu'au lot 6), texte trop court, recherche indisponible (code 503) (QUE-28).
- Composants `PuceFiltre`, `LigneEspece` et `MessageEtat` ; la barre de recherche peut être pré-remplie (QUE-28).
- Lighthouse mesure aussi la page de résultats (contrôles de référencement un par un : la page est « noindex » par choix) (QUE-28).
- Outil `evaluer-recherche.ts` : les 40 recherches du lot 1 et 15 recherches imprévues ; l'import mensuel échoue si le score passe sous 38/40 (QUE-27).

### Modifié
- Fonds de courbes de niveau (page de résultats, page introuvable) allégés : coordonnées arrondies au pixel, 37 Ko au lieu de 45 Ko compressés sur ordinateur, 9 Ko au lieu de 11 Ko sur téléphone, sans différence visible (QUE-28).

### Corrigé
- Suggestions lentes en ligne (2 à 12 secondes) : le serveur lisait la fiche de chaque espèce candidate (jusqu'à 35 fichiers, 7,5 Mo pour « fougère »). Il ne lit plus que l'index, et au plus le fichier du genre visé (QUE-27).
- Suggestions encore à 1,2-2 secondes pour un mot nouveau : le serveur lisait les 4 à 10 fichiers de l'index d'une recherche l'un après l'autre (~0,2 s chacun en ligne). Il les lit maintenant en même temps (QUE-27).

## [0.8.0] - 2026-11-24

Lot 4 terminé : la fiche espèce. Chaque espèce observée a sa page en français et en anglais : fiche complète (nom, résumé Wikipédia, « Sais-tu ? », photo créditée) ou fiche courte qui dit ce qui manque, carte de répartition des observations GBIF dessinée par notre serveur, espèces proches, cache et référencement. Prochain lot : la recherche.

### Ajouté
- Fiche espèce complète, d'après la maquette « Chêne pédonculé » (ordinateur et téléphone), en français (`/fr/espece/quercus-robur`) et en anglais (`/en/species/quercus-robur`), rendue à la demande par le serveur : fil d'Ariane, badge de statut UICN, noms courant, latin et dans l'autre langue, encadré « Sais-tu ? » (faits de Wikidata), résumé Wikipédia avec lien, chiffres (pays, observations, aire principale), 4 espèces proches, sources ; page introuvable (404) pour une espèce inconnue (QUE-22).
- Import : 3 000 fichiers de fiches où chaque genre est rangé en entier (1 648 413 espèces, 4 espèces proches chacune, faits « Sais-tu ? » pour 5 897), branchés dans l'import mensuel (QUE-22).
- Fiche courte d'une espèce peu documentée, d'après la maquette *Agrilus cyanescens* (ordinateur et téléphone) : quand il manque le nom courant, l'article Wikipédia ou la photo, encadré « Fiche courte » qui dit ce qui manque, lien vers l'espèce sur GBIF, nom latin en titre avec « Pas encore de nom français · insecte de la famille des Buprestidae », mention « Pas encore de photo », chiffres dans l'en-tête dont l'année de la dernière observation (GBIF), section « Du même genre ou de la même famille » (QUE-23).
- Photos créditées sur les fiches : photo Wikimedia Commons (vignettes WebP de 330, 500 et 960 px), sinon photo par défaut d'iNaturalist sous licence libre (JPEG de 500 px, 1024 px sur ordinateur), avec auteur, licence et liens sous la photo ; photos des espèces proches (crédit court), chargées seulement quand la carte apparaît à l'écran ; texte alternatif ; une photo trouvée sur iNaturalist suffit pour que la fiche ne soit plus « courte » (QUE-24).
- Chargement différé partagé (`ImagesDifferees`) : photos des espèces proches et fond de la carte chargés quand ils apparaissent à l'écran (QUE-24, QUE-25).
- Relais des photos par notre serveur (`/photos/commons/…`, `/photos/inaturalist/…`) : le navigateur ne contacte ni Wikimedia ni iNaturalist ; seules des adresses construites par nous sont relayées ; images gardées un an et réponses des API de Commons et d'iNaturalist 30 jours dans le cache de Cloudflare (QUE-24).
- Carte de répartition sur la fiche, d'après la maquette : terres Natural Earth en Equal Earth et un point ambre par zone d'observations GBIF (hexagones des tuiles vectorielles de GBIF, plus gros là où l'espèce est le plus observée), dessinée par notre serveur en SVG, **sans JavaScript ni bibliothèque** ; « Où le trouver ? » avec les chiffres à côté, « Où l'a-t-on observé ? » sur la fiche courte ; message si GBIF ne répond pas (QUE-25).
- Lecteur de tuiles vectorielles (format MVT) et projection Equal Earth en TypeScript, sans dépendance ; fond de carte généré par `tools/carte/fond.ts` (15 Ko compressé, commun à toutes les fiches) (QUE-25).
- Référencement des fiches : description avec le statut UICN, balises de partage (Open Graph et cartes des réseaux) sur toutes les pages, image d'aperçu = photo de l'espèce en JPEG ; **seules les fiches complètes sont indexées**, les fiches courtes portent « noindex » (QUE-26).
- Cache : fiches complètes gardées un jour chez Cloudflare (clé par déploiement, en-tête `X-Cache-Fiche`), 5 minutes dans le navigateur ; réponses de Wikipédia (7 jours), GBIF (1 jour pour la carte et la dernière observation, 30 jours pour la page de l'espèce), Commons et iNaturalist (30 jours) ; une fiche incomplète (GBIF saturé, par exemple) n'est pas gardée ; message « réessaie dans quelques minutes » sur la carte si GBIF ne répond pas ou reçoit trop de demandes (QUE-26).
- Le déploiement du site de test vérifie aussi la fiche du chêne en français et en anglais.
- Composants `BadgeStatut` (avec EX et EW, couleurs officielles de l'UICN), `Statistique` et `CarteEspece` (QUE-22).
- Données d'exemple pour les tests (`npm run donnees:installer -- --exemple`) ; la fiche du chêne pédonculé est contrôlée par Playwright, axe et Lighthouse dans l'intégration continue (QUE-22).

### Modifié
- Budget de poids des fiches espèces porté à 300 Ko (photo nette sur les écrans haute densité) ; 200 Ko pour les autres pages. Lighthouse ne fait plus de capture de la page entière, qui chargeait les photos que le visiteur ne voit pas.
- Budget de polices par page porté à 120 Ko (les 6 styles du design system sur la fiche espèce) ; poids total toujours limité à 200 Ko.

## [0.7.0] - 2026-11-23

Lot 3 terminé : les données. Un import mensuel automatique réunit le Catalogue of Life XR, les observations GBIF, la World Checklist of Vascular Plants et Wikidata pour produire l'index de la recherche, les 13 groupes courants, le statut UICN, le score « bien documentée » et les listes de 251 pays et 7 continents. Prochain lot : la fiche espèce.

### Ajouté
- Note de conception « Données » : volumes mesurés sur les vraies données (1 648 413 espèces observées, 5 986 994 couples espèce × pays) et architecture validée (QUE-18).
- Import mensuel des données en TypeScript (`npm run donnees:import`) : dernière version du Catalogue of Life XR, téléchargements SQL de GBIF (réutilisés s'ils sont récents, refus d'un résultat presque vide), index de la recherche limité aux espèces observées (7 965 fichiers `.txt`, 39/40 au jeu de test du lot 1) (QUE-18).
- Clé phonétique et normalisation de la recherche en TypeScript, partagées entre l'import et le navigateur, identiques à la version Python sur 5,1 millions de noms (QUE-18).
- Workflows « Données mensuelles » (le 20 du mois, release de données `donnees-AAAA-MM`) et « Déploiement du site de test » (après chaque fusion dans `develop` et chaque import) ; installation des données dans le site (`npm run donnees:installer`) (QUE-18).
- Les 13 groupes courants pour chaque espèce observée ; « arbres » d'après la forme de vie de la World Checklist of Vascular Plants (Kew, CC BY 3.0) (QUE-19).
- Statut UICN et score « bien documentée » (photo, nom français, article Wikipédia, observations), avec Wikidata interrogé par QLever ; 30 224 espèces bien documentées (QUE-20).
- Listes d'espèces par pays (251) et par continent (7) : par groupe, les 500 mieux classées plus toutes les menacées, à partir de 5 observations ; nom français principal choisi d'après le titre de l'article Wikipédia (QUE-21).

### Modifié
- Continents des listes d'après GBIF (continent de chaque observation) plutôt que déduits des pays.

## [0.6.0] - 2026-11-18

Lot 2 terminé : le socle du site. Gabarit bilingue fidèle aux maquettes, page 404, tests automatiques qui bloquent les fusions, et un site de test en ligne sur https://test.nomenature.org (non indexé). Prochain lot : les données.

### Ajouté
- Socle du site : projet Astro 7 + TypeScript + Svelte, adaptateur Cloudflare, configuration Wrangler, `.env.example` (QUE-11).
- Design system en CSS : variables du Figma, 16 styles de texte, polices hébergées chez nous, page de contrôle `/design-system` (QUE-12).
- Gabarit de page : en-tête, menu sur téléphone, pied de page, lien d'évitement ; composants Icône, Logo, Bouton, Bouton icône (QUE-13).
- Tests d'accessibilité automatiques (Playwright + axe) sur le site compilé, sur ordinateur et sur téléphone : aucune violation WCAG 2.2 AA, menu au clavier, lien d'évitement (`npm test`) (QUE-13).
- Site bilingue : chaque page existe en français (`/fr/…`) et en anglais (`/en/…`) avec des adresses traduites ; textes de l'interface dans les deux langues ; choix de la langue dans l'en-tête, le menu et le pied de page ; balises `hreflang` et adresse canonique ; la racine envoie vers la langue du navigateur, sans cookie (QUE-14).
- Page introuvable « Ce sentier ne mène nulle part », d'après la maquette (ordinateur et téléphone) : vrai code 404, en français ou en anglais selon l'adresse puis le navigateur, avec une barre de recherche et le retour à la carte (QUE-15).
- Intégration continue (GitHub Actions) : types et tests unitaires (Vitest), tests navigateur et accessibilité (Playwright + axe), vitesse et budget de poids par page (Lighthouse CI), liens cassés (lychee) ; liens externes vérifiés chaque semaine ; `develop` et `main` protégées, fusion par pull request seulement (QUE-16).
- Site de test en ligne sur `test.nomenature.org` (`npm run deploy:test`), jamais indexé ; suivi des erreurs du serveur avec Sentry, sans données personnelles ; `robots.txt` ; HTTPS forcé (QUE-17).

### Modifié
- Stack technique : Astro 7 au lieu d'Astro 6 ; Node 22.23.4 ou plus.
- Statistiques : analyses intégrées de Cloudflare au lieu de Web Analytics, pour n'ajouter aucun script ni tiers dans les pages.
- Index de recherche : fichiers à publier en `.txt` (Cloudflare ne compresse pas les `.tsv`).

### Sécurité
- Astro passé en 7.4.7 (avis GHSA-r3h5-4585-7x3w). Avis picomatch GHSA-fc5q-39xc-vjpf sans correctif disponible : utilisé seulement à la construction, risque accepté et suivi.

## [0.5.0] - 2026-11-18

Lot 1 terminé : essai de la recherche. La recherche tolérante aux fautes fonctionne (« boulot » trouve le bouleau) et sera servie par un index en fichiers statiques, D1 gratuit étant trop petit. Prochain lot : le socle du site.

### Ajouté
- Étape 5 découpée en 10 lots de développement (feuille de route et projet Linear « Nomen Nature — V1 »).
- Essai de la recherche : scripts de téléchargement et d'extraction des noms du Catalogue of Life XR (`tools/essai-recherche/`).
- Essai de la recherche : schéma D1 avec index par trigrammes et script de chargement dans D1 en local.
- Essai de la recherche : normalisation et clé phonétique par langue (français, anglais, latin), avec tests.
- Essai de la recherche : fonction de recherche avec tri et jeu de 40 recherches de test (40/40 dans les 5 premiers résultats).
- Essai de la recherche : index en fichiers statiques (construction, recherche « comme le navigateur », mesure du poids par recherche).

### Modifié
- Sources de données : le Catalogue of Life XR remplace la GBIF Backbone comme référentiel des noms.
- Stack technique : la recherche passe par un index en fichiers statiques au lieu de D1 (D1 gratuit limité à 500 Mo par base et 100 000 écritures par jour), sans synonymes latins (verdict du lot 1).

## [0.4.0] - 2026-11-18

Stack technique choisie : Astro + Cloudflare. Prochaine étape : le développement de la V1, lot par lot.

### Ajouté
- Stack technique choisie : Astro 6 + TypeScript, îlots Svelte, hébergement Cloudflare Workers, base Cloudflare D1, carte d3-geo en Equal Earth (`docs/02-Conception/Stack technique.md`).
- Glossaire complété avec les termes techniques de la stack.

## [0.3.0] - 2026-11-17

Maquettes terminées : toute la V1 est dessinée dans Figma. Prochaine étape : le choix de la stack technique.

### Ajouté
- Style visuel « Courbes de niveau » (direction E d'origine), choisi parmi 9 directions explorées ; note Style visuel avec la palette illustrée.
- Design system dans Figma : 73 variables (couleurs, espacements, rayons), 16 styles de texte et 13 composants (icônes, logo provisoire, bouton, bouton icône, barre de recherche, badge de statut UICN avec DD et NE, puce de groupe, carte espèce, ligne espèce, statistique, message d'état, en-tête, pied de page, carte du monde).
- 12 écrans clés : continent, pays, fiche espèce, recherche, identification d'une plante, Autour de moi (ordinateur et téléphone).
- 20 écrans secondaires : fiche peu documentée, étape photo, liste d'un groupe, menu, 6 états d'erreur, chargement, 404, politique de confidentialité, sources et crédits, à propos.
- Carte du monde réelle : frontières Natural Earth 1:110 m, projection Equal Earth (`tools/maquettes/carte_monde.py`).
- Générateurs de maquettes dans `tools/maquettes/` (trame halftone, courbes de niveau).
- Checklist qualité et mise en ligne (`docs/Checklist qualite.md`).

### Modifié
- Domaine : `nomenature.org` (réservé) au lieu de `nomennature.org`.

### Corrigé
- Les maquettes utilisaient une carte dessinée à la main, géographiquement incohérente : remplacée partout.
- Encodage du changelog (BOM UTF-8 retiré).

## [0.2.0] - 2026-11-17

Parcours utilisateurs validés. Prochaine étape : les maquettes Figma.

### Ajouté
- Parcours utilisateurs de la V1 validés : plan du site, explorer la carte, identifier une plante, autour de moi (FigJam et note dans `docs/02-Conception/`).

### Modifié
- Flux git : travail sur des branches issues de `develop`, `main` réservée aux releases.

## [0.1.0] - 2026-11-17

Fin du cadrage : le projet est défini, aucune ligne de code encore.

### Ajouté
- Brief complet de la V1 : mission, public, fonctionnalités, hors périmètre, critères de réussite.
- Étude des sources de données ouvertes (GBIF, Wikipédia, Wikimedia Commons, iNaturalist, UICN, Pl@ntNet).
- Choix du nom « Nomen Nature » après vérification des noms de domaine et des stores.
- Journal des décisions, glossaire, feuille de route.
- Coffre Obsidian dans `docs/`.
- Licence MIT.

[Non publié]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.5.0...HEAD
[1.5.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.2.3...v1.3.0
[1.2.3]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.2.2...v1.2.3
[1.2.2]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.15.0...v1.0.0
[0.15.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/MafilleQuentin/nomen-nature/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/MafilleQuentin/nomen-nature/releases/tag/v0.1.0
