# Phase 3.2 — iDrive Admin Studio

## Aperçu
Le back-office connecté reprend la disposition visuelle du tableau de bord de référence tout en adoptant le thème showroom public iDrive (gris clair, cartes blanches, sidebar bleu nuit et accents orange). La nouvelle version du site public, les catégories et filtres présents dans main sont conservés. La navigation `#admin`, `#reservations`, `#planning` et `#fleetAdmin` reste réservée au profil administrateur Supabase vérifié. Le mode démo historique ne change pas (le lien `admin-reservations.html` renvoie vers son planning).

- Quatre KPI calculés à partir des enregistrements Supabase : flotte active, disponibilité aujourd'hui, demandes en attente et montant cumulé des réservations confirmées. Ce dernier n'est ni un encaissement, ni un chiffre d'affaires payé.
- Les créneaux occupés dédupliquent les véhicules actifs réservables et respectent les intervalles [début, fin[ des demandes en attente et confirmées. Le jour est celui de Paris ; pas de GPS ni de télémétrie.
- Graphique des demandes par date de création (7/14/30 jours), répartition par statut, répartition de la flotte par ville, dernières réservations et accès aux actions existantes. Les zéros/états vides correspondent à l'absence de données.
- Sélection d'un véhicule, photo réelle associée, tarifs et caractéristiques, accès à l'édition de la fiche. Si présente, la RS3 bleue issue de la référence v-07 est sélectionnée initialement.
- Navigation responsive ; le tableau des demandes peut défiler horizontalement sur mobile.

## Maquette 3D
`car-showroom.js` dessine une voiture originale **générique** en 3D native WebGL ou avec un moteur logiciel Canvas 2D (perspective et profondeur par pixel). Aucun modèle réel n'a été récupéré, aucune marque/fiche constructeur n'est imitée. La photo réelle reste l'affichage par défaut, séparée de la maquette. La couleur de la fiche inspire uniquement la peinture de la maquette.

- Rotation 360° au glisser, flèches du clavier et boutons ; zoom +/- ou Ctrl/molette ; élévation au glisser ou aux flèches haut/bas.
- Quatre ouvrants indépendants (portes), ouverture de toutes les portes, vue habitacle (toit/vitrages retirés), phares et réinitialisation.
- Aucun enregistrement de modifications d'équipement, de portes, d'états du véhicule physique ou de localisation. Aucune requête au serveur liée à la visualisation.
- WebGL indisponible : rendu logiciel automatique avec les mêmes commandes et la même géométrie. Si aucun contexte de dessin n’est disponible, onglet photo accessible. Les ressources et écouteurs du rendu sont libérés en quittant la vue.

Pour une reproduction fidèle de chaque véhicule, prévoir des fichiers glTF/GLB autorisés de chaque version/couleur, des maillages articulés (portes, capot/coffre éventuellement) avec pivots corrects et matériaux d'habitacle. La maquette actuelle est un prototype fonctionnel, pas une preuve de l'équipement du véhicule réel.

## Validation
`node --test tests/*.test.js` (49 tests, dont onze nouveaux) ; tests unitaires des KPI (intervalles, données vides, dates de Paris), de l'échappement HTML, des commandes 3D, de la géométrie et du moteur de rendu logiciel, intégration des routes connectées et maintien des restrictions client/admin. Prévisualisation Vercel initiale vérifiée avec le compte administrateur : tableau de bord, données Supabase, photo de la RS3 bleue, période 30j, navigation vers les réservations. Le thème a ensuite été harmonisé avec la vitrine showroom à la demande du propriétaire. Le navigateur distant ne prend pas en charge WebGL, d'où l'ajout du moteur logiciel. Vérification mobile et rendu WebGL matériel restant à effectuer.

Aucune nouvelle migration, aucun ajout de données fictives, aucune configuration de Supabase ou de production modifiée. Si la migration Phase 3.1 n'est pas encore appliquée, les opérations de devis et d'historique exigent toujours son activation préalable.
