# iDrive V5 — Lot 1 : expérience immersive (validation avant fusion)

Base : main après fusion de la PR #12. Pas de modification des règles métier, migrations, droits, comptes, données, paiements ni clés. L’administration reste dans son style et ses fonctionnalités actuels.

## Aperçu
Sur la prévisualisation Vercel de la branche, ouvrir `/preview-immersive`. Cet écran charge le catalogue de référence et les mêmes composants que le site, sans config Supabase, appel API, connexion ou réservation réelle. Il permet de tester l'accueil, les filtres, la comparaison, les fiches et le thème. La mise en ligne du changement attend la validation du propriétaire.

## Différences
- Accueil cinématique automatique à partir de quatre photos réelles, avec pause, navigation manuelle et respect du mouvement réduit. Animation de photos, pas une vidéo filmée.
- Direction premium Signature : graphite, champagne, ivoire et formes arrondies. Thème clair alternatif mémorisé.
- Showroom **photographique** accessible depuis l’accueil et les fiches ; le véhicule courant est sélectionné depuis la fiche ou la scène d'accueil, les autres véhicules actifs sont sélectionnables. Les 38 galeries de référence ont été recensées le 25/12/2026 sur les pages sources, soit 268 photos distinctes (92 de plus que la sélection initiale). Les visuels du bandeau de la source identifiés comme IA n'ont pas été ajoutés : seules les photos de galerie sont utilisées.
- Vues extérieures différentes, sélection par miniatures, clavier, glissement horizontal ou curseur, visite automatique facultative, habitacle/détails, zoom et déplacement de la photo agrandie. Les photos supplémentaires restent liées à l’identifiant, l’URL de la fiche et l’URL de la photo principale exacts.
- RS3 bleue : 8 photos, dont 4 extérieures (avant droit, face, arrière gauche, arrière de face). RS6 grise : 6 photos dont 3 extérieures (avant gauche, face, arrière). Les côtés précis ont été confirmés visuellement pour ces deux modèles ; ailleurs les libellés proviennent des descriptions des galeries sources. Aucune vue manquante n'est inventée, aucune photo d'un autre modèle n'est substituée. Polo : une seule vue. Ce n'est pas une rotation 360° continue, qui nécessite une séquence photographique complète prise à intervalles réguliers. Pas d'animation des portes ; les vrais clichés de l'intérieur sont présentés.
- Le prototype 3D Signature a été supprimé du showroom public à la demande du propriétaire. Aucun changement de la logique métier, administration, paiements ni des données.
- Les sources sont conservées sur chaque fiche et dans le showroom. Avant exploitation commerciale, confirmer les droits d'utilisation des photos et remplacer les références par les médias de la flotte réelle si nécessaire. Dépendance aux URL hébergées par la source : repli explicite si une photo manque.

## Contrôles
Tests Node et Chromium : parcours invité/client/admin à 1440, 768, 390 et 320 px ; contrôles du défilement, du thème et du showroom. Aucun vrai appel Supabase ou Stripe dans la recette.

## Ordre validé par le propriétaire
1. Expérience immersive : montrer l'aperçu, attendre validation explicite avant fusion.
2. Administration nouvelle génération : après validation du lot 1.
3. Fonctionnalités client : après validation du lot 2.

