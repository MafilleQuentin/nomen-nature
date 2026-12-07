# Checklist qualité et mise en ligne

*Établie le 17 novembre 2026 à partir de la liste de l'utilisateur, triée et adaptée à Nomen Nature. À vérifier à chaque lot de développement et avant chaque mise en ligne.*

## Retenu tel quel

| # | Règle | Comment pour Nomen |
|---|---|---|
| 1 | **Page Politique de confidentialité** | Obligatoire (loi suisse nLPD et RGPD pour les visiteurs européens). Expliquer : géolocalisation jamais stockée, photos envoyées à Pl@ntNet pour l'identification, statistiques sans cookies. Fait le 04.12.2026 (QUE-42) : `/fr/confidentialite`, `/en/privacy` ; relu le 04.12.2026 (QUE-45). |
| 3 | **Aucun secret dans le code du navigateur** | Les clés (Pl@ntNet, etc.) restent côté serveur : le site passe par notre propre serveur, qui appelle Pl@ntNet. Le `.env` n'est jamais versionné. |
| 4 | **HTTPS obligatoire** | Redirection automatique (Cloudflare). Indispensable aussi parce que la géolocalisation et l'appareil photo ne fonctionnent qu'en HTTPS. |
| 6 | **Titres et descriptions de page** | Uniques pour chaque page et chaque espèce, en français et en anglais (balises de langue alternative). |
| 7 | **Image d'aperçu pour les réseaux sociaux** | Une image générique, et une image par fiche espèce : la photo de l'espèce (décision du 24.11.2026 : pas d'image composée photo + nom + badge, trop lourde pour l'offre gratuite de Cloudflare). |
| 8 | **Favicon** | À partir du vrai logo, une fois créé. |
| 9 | **Plan du site et robots.txt** | Plan du site en plusieurs fichiers (des milliers d'espèces) ; seulement les fiches bien documentées (les fiches courtes portent « noindex », décision du 24.11.2026). Fait le 04.12.2026 (QUE-43) : `/sitemap-index.xml`, testé par `tests/e2e/plan.spec.ts`. |
| 10 | **Texte alternatif sur les images** | Pour chaque photo : nom de l'espèce et ce qu'on voit. Engagement WCAG AA. |
| 11 | **Images compressées** | Photos redimensionnées à la taille d'affichage, formats WebP/AVIF, chargement différé. |
| 12 | **Vitesse de chargement mesurée** | Critère de réussite : rapide en 4G. Mesure Lighthouse à chaque lot, budget de poids par page. |
| 13 | **Contrastes des couleurs** | Déjà vérifiés dans le design system (au moins 4,5:1) ; à revérifier à chaque nouvel écran. |
| 14 | **Adapté au téléphone** | Déjà au cœur du projet : chaque écran est conçu en version téléphone et ordinateur. |
| 15 | **Page 404 personnalisée** | Dans le style du site, avec une recherche et un lien vers la carte. |
| 16 | **Liens cassés** | Vérification automatique (liens vers Wikipédia, UICN, GBIF, photos), par exemple dans l'intégration continue. |
| 20 | **Un seul appel à l'action clair** | Déjà une règle du style : un seul bouton ambre par écran. |

## Retenu, mais adapté

| # | Règle d'origine | Version Nomen |
|---|---|---|
| 2 | Page Conditions générales | **Mentions légales et conditions d'utilisation, courtes** : qui édite le site, licences des contenus (CC BY, CC BY-SA, CC BY-NC…), limites de l'identification (« une aide, pas une certitude »). Pas de conditions commerciales : le site est gratuit et sans compte. Fait le 04.12.2026 (QUE-42) : `/fr/mentions-legales`, `/en/legal-notice` ; relu le 04.12.2026 (QUE-45). |
| 5 | Bannière de consentement aux cookies | **Faire en sorte de ne pas en avoir besoin** : aucun cookie publicitaire ni de pistage, statistiques sans cookies. Si un jour un cookie non essentiel devient nécessaire, une bannière respectueuse (refuser aussi facile qu'accepter). |
| 17 | Validation des formulaires | Peu de formulaires en V1 : **valider la recherche et l'envoi de photo** (type et poids du fichier) côté navigateur et côté serveur, avec des messages d'erreur clairs. |
| 18 | Protection anti-spam | Pas de formulaire de contact ni de contributions en V1, donc pas de spam au sens classique. À la place : **limiter le nombre d'identifications par visiteur** pour protéger le quota Pl@ntNet (500/jour). L'anti-spam deviendra nécessaire avec les comptes et les observations (V2). |
| 19 | Mettre en place des statistiques | **Statistiques sans cookies et sans données personnelles** (déjà décidé), compatibles avec les écoles. |

## Écarté

Rien : toutes les règles servent, certaines sous une forme adaptée.

## Vérification avant l'ouverture (4 décembre 2026, QUE-45)

Sur le site de test (`test.nomenature.org`, données de novembre) : les 562 adresses du plan des pages plus des fiches, des recherches et des pages d'erreur ; Lighthouse en téléphone 4G simulé sur 7 pages types ; liens internes et externes de ces pages.

| # | Règle | Résultat |
|---|---|---|
| 1 | Confidentialité | ✅ En ligne en français et en anglais, d'après le code. ✅ Relue par Quentin le 04.12.2026 ; bandeau « texte provisoire » retiré. |
| 2 | Mentions légales | ✅ En ligne (éditeur, contact, hébergeur, licences, limites). ✅ Relues le 04.12.2026. |
| 3 | Aucun secret côté navigateur | ✅ Clés Pl@ntNet et Sentry dans les secrets Cloudflare ; `.env` et `.dev.vars` ignorés (`.env.essai`, versionné, ne contient que le nom de l'environnement). |
| 4 | HTTPS | ✅ HTTP redirigé vers HTTPS (301). Ajouté : en-têtes de sécurité sur toutes les réponses (HSTS, nosniff, politique de référent, permissions, cadres interdits). |
| 5 | Pas de bannière de cookies | ✅ Aucun cookie, aucun script de statistiques ni de traceur. |
| 6 | Titres et descriptions | ✅ Chaque page en a ; seuls doublons : les noms de pays identiques en français et en anglais (pages de langues différentes, reliées par hreflang). |
| 7 | Image d'aperçu | ✅ Photo de l'espèce sur les fiches, image générique ailleurs, avec texte alternatif. |
| 8 | Favicon | ✅ Sur chaque page (QUE-41). |
| 9 | Plan du site et robots.txt | ✅ (QUE-43). Le site de test reste « noindex » et interdit aux robots, comme prévu. |
| 10 | Texte alternatif | ✅ Aucune image sans `alt` ; les photos des cartes ont un `alt` vide parce que le nom de l'espèce est écrit juste dessous, dans le même lien. |
| 11 | Images compressées | ✅ Relais de photos à la taille d'affichage (330, 500 px…), chargement différé ; Lighthouse ne signale rien. |
| 12 | Vitesse | ✅ Performance 99 à 100 sur les 7 pages (accueil : affichage principal en 1,8 s, décalage 0,008) ; poids de 96 à 282 Ko. |
| 13 | Contrastes | ✅ Accessibilité 100 dans Lighthouse, axe sans violation dans les tests. |
| 14 | Téléphone | ✅ Aucun débordement horizontal à 375 px sur les écrans principaux. |
| 15 | Page 404 | ✅ Dans le style du site, avec la recherche, « Retour à la carte » et « Autour de moi ». |
| 16 | Liens cassés | ✅ 8 072 liens internes distincts et 150 fiches tirées au hasard répondent. Corrigé : DOI de WCVP faux dans la citation, vérification hebdomadaire des liens externes en échec depuis le 23.11 (sites qui refusent les robots). |
| 17 | Formulaires | ✅ Recherche et photos validées dans le navigateur et sur le serveur (tests des lots 5 et 9). |
| 18 | Limite par visiteur | ✅ 20 identifications par jour (lot 9). |
| 19 | Statistiques | ✅ Analyses intégrées de Cloudflare, sans script ni cookie. |
| 20 | Un seul bouton ambre | ✅ Au plus un bouton ambre visible par écran, sur ordinateur et sur téléphone. |

Critères de réussite du brief : 2 (Suisse, menacées d'abord), 3 (carte de répartition sur chaque fiche), 4 (sans compte), 5 (rapide en 4G) et 6 (photographes et sources crédités, jusque sur les cartes des listes) sont vérifiés. ✅ Le 1 (une photo d'arbre, son nom en moins de 10 secondes) a été essayé en balade par Quentin, sur son téléphone, le 04.12.2026.

## Vérification sur le vrai site (7 décembre 2026, QUE-52)

Sur `nomenature.org` (version 0.15.0, données de décembre), après le premier déploiement.

| Contrôle | Résultat |
|---|---|
| Pages du plan du site | ✅ Les 556 pages du plan des pages et 150 fiches tirées au hasard (sur 101 239 dans le plan) répondent en 200, avec titre, description, image d'aperçu, adresse canonique sur `nomenature.org`, favicon, et aucune image sans `alt`. Aucune n'est marquée « noindex » ; aucune ne renvoie au site de test. |
| Liens internes | ✅ 9 916 liens internes distincts répondent ; une seule redirection, voulue (`/` vers `/fr`). |
| Moteurs de recherche | ✅ `robots.txt` ouvert avec l'adresse du plan ; liens de langue (`hreflang` fr, en, x-default) sur les fiches. Les pages de recherche restent « noindex », comme prévu. |
| En-têtes de sécurité | ✅ HSTS, CSP (cadres interdits), nosniff, politique de référent et permissions sur les pages du serveur, les fichiers servis tels quels et la page 404. |
| Page 404 | ✅ Code 404, page « Page introuvable » du site. |
| Favicon, icônes, aperçu | ✅ `favicon.ico`, `favicon.svg`, icône de l'écran d'accueil, manifeste et image d'aperçu générique en 200. |
| `www` | ✅ `www.nomenature.org` redirige en 301 vers `nomenature.org`, en gardant le chemin et les paramètres. |
| Vitesse (Lighthouse, téléphone 4G simulé) | ✅ 10 pages types : performance 98 à 100, accessibilité, bonnes pratiques et référencement 100 (sauf la recherche, 63 en référencement parce qu'elle est volontairement « noindex »). Accueil : affichage principal en 1,7 s ; poids de 97 à 289 Ko. |
| Disponibilité | ✅ Surveillance Sentry de `https://nomenature.org/fr` toutes les 5 minutes (alerte après 3 échecs de suite, environnement `production`). |
| Identifier une plante | ⏳ À essayer sur le vrai site par Quentin (QUE-51) : la clé Pl@ntNet du vrai site n'a pas encore servi. |

Voir aussi : [Brief](01-Cadrage/Brief.md) · [Décisions](Decisions.md) · [Feuille de route](Feuille%20de%20route.md)
