# iDrive V5 — Lot 1 : expérience immersive (validation avant fusion)

Base : main après fusion de la PR #12. Pas de modification des règles métier, migrations, droits, comptes, données, paiements ni clés. L’administration reste dans son style et ses fonctionnalités actuels.

## Aperçu
Sur la prévisualisation Vercel de la branche, ouvrir `/preview-immersive`. Cet écran charge le catalogue de référence et les mêmes composants que le site, sans config Supabase, appel API, connexion ou réservation réelle. Il permet de tester l'accueil, les filtres, la comparaison, les fiches et le thème. La mise en ligne du changement attend la validation du propriétaire.

## Différences
- Accueil cinématique à défilement manuel ou lecture/pause sur demande, avec photos réelles des quatre modèles mis en avant (RS3 bleue, Huracán blanche, M4 noire et RS6 grise). Pas de vidéo prétendant montrer une voiture de référence.
- 138 liens de photos complémentaires issus des galeries de leurs fiches Breizh Car Location, 176 photos distinctes en tout, 37 galeries multi-angles. Polo R-Line : une photo disponible. Les liens sont attachés à la référence exacte (identifiant, URL fiche et URL photo principale) pour éviter toute confusion après modification d'un véhicule.
- Vue plein cadre, boutons Extérieur/Habitacle/Détails selon les photos présentes, miniatures, clavier et glissement tactile, agrandissement. Ce n'est pas une vraie rotation 360°, ni un modèle 3D ouvrant les portes. Il faut une série de prises de vue à 360° ou un modèle 3D fidèle fourni/autorisé pour l'ajouter.
- Thème sombre mémorisé localement sur la vitrine et les parcours clients connectés, Studio admin inchangé. Mise en page téléphone/tablette et réduction des animations selon la préférence système.
- Photos de référence déjà liées au catalogue. Sources conservées sur chaque fiche, aucun avis ni disponibilité de l'agence source copiés. Avant exploitation commerciale, confirmer les droits d'utilisation des photos et remplacer les références par les médias de la flotte réelle si nécessaire. Dépendance aux URL hébergées par la source : repli explicite si une photo manque.

## Contrôles
Tests Node et Chromium : parcours invité/client/admin à 1440, 768, 390 et 320 px ; contrôles du défilement, du thème et du showroom. Aucun vrai appel Supabase ou Stripe dans la recette.

## Ordre validé par le propriétaire
1. Expérience immersive : montrer l'aperçu, attendre validation explicite avant fusion.
2. Administration nouvelle génération : après validation du lot 1.
3. Fonctionnalités client : après validation du lot 2.

### Révision Signature — après retour du propriétaire (25 décembre 2026)

- Vitrine par défaut graphite, champagne et ivoire, boutons arrondis et nouvelle composition photographique. Thème clair toujours sélectionnable et mémorisé.
- L'accueil lance automatiquement la séquence de quatre voitures réelles (animation de cadrage, apparition et changement toutes les 6,5 s). Pause et navigation manuelles, arrêt si onglet masqué, préférence système de réduction des animations respectée, pas de son. Ce n'est pas une vidéo filmée.
- Showroom 360° accessible depuis l'accueil et les fiches : **étude de sportive originale**, distincte de toute voiture photographiée. Rendu 3D natif WebGL et secours logiciel sans CDN ni données transmises ; rotation, angles, zoom, portes articulées, coupe de l'habitacle, phares et teintes. Cette étude ne représente pas exactement l'Audi ou un autre modèle commercial de la flotte. Les photos réelles sont séparées. Pour le prochain niveau de fidélité, prévoir des modèles GLB/GLTF autorisés et riggés ou prises de vue 360° autorisées.
- Recette : tests Node des changements de géométrie, du rendu logiciel et de la couleur ; scénarios Chromium des thèmes, des commandes du showroom, du défilement automatique et des anciens parcours.
- La prévisualisation isolée reste sans connexion ni paiement ; aucune fusion de la PR ou publication production sans validation. Les droits d'exploitation des photos de référence doivent être confirmés avant publication commerciale.
