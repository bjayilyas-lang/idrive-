# Phase 3.2 — iDrive Admin Studio

## Aperçu
Le back-office connecté adopte une identité sombre, turquoise et anthracite inspirée du visuel de référence. Le catalogue et le parcours client restent dans le design public V5. La navigation `#admin`, `#reservations`, `#planning` et `#fleetAdmin` reste réservée au profil administrateur Supabase vérifié. Le mode démo historique ne change pas (le lien `admin-reservations.html` renvoie vers son planning).

- Quatre KPI calculés à partir des enregistrements Supabase : flotte active, disponibilité aujourd'hui, demandes en attente et montant cumulé des réservations confirmées. Ce dernier n'est ni un encaissement, ni un chiffre d'affaires payé.
- Les créneaux occupés dédupliquent les véhicules actifs réservables et respectent les intervalles [début, fin[ des demandes en attente et confirmées. Le jour est celui de Paris ; pas de GPS ni de télémétrie.
- Graphique des demandes par date de création (7/14/30 jours), répartition par statut, répartition de la flotte par ville, dernières réservations et accès aux actions existantes. Les zéros/états vides correspondent à l'absence de données.
- Sélection d'un véhicule, photo réelle associée, tarifs et caractéristiques, accès à l'édition de la fiche. Si présente, la RS3 bleue issue de la référence v-07 est sélectionnée initialement.
- Navigation responsive ; le tableau des demandes peut défiler horizontalement sur mobile.

## Maquette 3D
`car-showroom.js` dessine une voiture originale **générique** en 3D native WebGL. Aucun modèle réel n'a été récupéré, aucune marque/fiche constructeur n'est imitée. La photo réelle reste l'affichage par défaut, séparée de la maquette. La couleur de la fiche inspire uniquement la peinture de la maquette.

- Rotation 360° au glisser, flèches du clavier et boutons ; zoom +/- ou Ctrl/molette ; élévation au glisser ou aux flèches haut/bas.
- Quatre ouvrants indépendants (portes), ouverture de toutes les portes, vue habitacle (toit/vitrages retirés), phares et réinitialisation.
- Aucun enregistrement de modifications d'équipement, de portes, d'états du véhicule physique ou de localisation. Aucune requête au serveur liée à la visualisation.
- WebGL indisponible : message de repli, onglet photo accessible. Les ressources et écouteurs du rendu sont libérés en quittant la vue.

Pour une reproduction fidèle de chaque véhicule, prévoir des fichiers glTF/GLB autorisés de chaque version/couleur, des maillages articulés (portes, capot/coffre éventuellement) avec pivots corrects et matériaux d'habitacle. La maquette actuelle est un prototype fonctionnel, pas une preuve de l'équipement du véhicule réel.

## Validation
`node --test tests/*.test.js` (45 tests, dont sept nouveaux) ; tests unitaires des KPI (intervalles, données vides, dates de Paris), de l'échappement HTML, des commandes 3D et de la géométrie, intégration des routes connectées et maintien des restrictions client/admin. Vérifier visuellement dans la prévisualisation Vercel avec un compte admin, sur ordinateur et mobile, notamment l'orientation des portes, l'éclairage et la prise en charge WebGL. Le Chromium local n'est pas disponible pour les tests visuels automatisés.

Aucune nouvelle migration, aucun ajout de données fictives, aucune configuration de Supabase ou de production modifiée. Si la migration Phase 3.1 n'est pas encore appliquée, les opérations de devis et d'historique exigent toujours son activation préalable.
