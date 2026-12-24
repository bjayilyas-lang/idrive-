# Catalogue de référence — 24 décembre 2026

iDrive V5 remplace les 46 modèles génériques par 38 fiches distinctes du
[catalogue Breizh Car Location](https://breizhcarlocation.fr/nos-vehicules) :
10 citadines/premium et 28 véhicules de sport, SUV, loisirs ou événement.
La flotte de référence est associée à Rennes, et non aux anciennes villes fictives.

## Photos et données

- `fleet-data.js` contient les identifiants stables, modèles, variantes/couleurs,
  places, puissances, tarifs de départ et cautions publiés lorsqu'ils existent.
- Chaque fiche pointe vers une **photo de la galerie de son propre véhicule**
  (`/assets/img/`), et vers la page source individuelle ; les rendus de podium
  (`/assets/fleet-ai/`) et les silhouettes génériques ne sont pas utilisés.
- Les variantes proches (RS3 bleue/noire/grise/blanche, RS Q3 blanche/gris Nardo,
  A 45 S grise/rouge et BMW 120 noire/grise) ont des ID et URLs distincts.
- Les énergies et transmissions sont des indications de modèle ; les valeurs
  ambiguës restent « À confirmer ». Les données de performance/caution sont des
  références publiées et peuvent nécessiter une confirmation du loueur.
- Les prix publics « à partir de » sont repris comme bases de simulation
  journalière, et non comme devis commerciaux, et ne comprennent pas les
  conditions, promotions, forfaits et restrictions de l'agence source.
- Le Classe G Brabus est identifié comme prestation événement/mariage sur devis.
  Il reste visible, mais les demandes de réservation journalière sont bloquées
  à la fois dans l'interface et par les fonctions PostgreSQL.

Les photos sont chargées depuis les URLs publiques de la source, avec une
attribution dans la fiche. Elles ne sont ni copiées dans GitHub, ni générées,
ni présentées comme des photos appartenant à iDrive. Leur chargement dépend
du site externe : une photo retirée ou bloquée affiche « Photo indisponible »,
sans substituer une voiture différente.

**Avant publication commerciale**, confirmer l'autorisation de réutiliser les
photos et la réalité de la flotte, des disponibilités, des tarifs et des
conditions. Héberger alors les images autorisées sur un espace contrôlé
(par exemple Supabase Storage) et remplacer les URLs. L'administration
connectée permet déjà de modifier l'URL HTTPS de chaque véhicule.

## Démonstration / projet Supabase de test

Les nouveaux ID de démo ne réutilisent pas les anciens. Les réservations,
opérations, favoris et comparaisons de la nouvelle flotte utilisent les
clés locales `dr-v5-fleet-v2-*`. Les anciennes clés restent intactes dans le
navigateur ; elles ne sont pas mélangées avec le nouveau catalogue.

Pour un projet Supabase de développement isolé :

1. Appliquer les migrations dans l'ordre :
   `20261223000100_idrive_phase2.sql`, puis
   `20261224000100_fleet_photos.sql`.
2. Charger `supabase/seed.sql` **uniquement en développement ou préproduction**.
   Le fichier archive les 46 ID connus de l'ancienne graine (sans suppression
   ni modification de l'historique des réservations), ajoute les 38 nouvelles
   fiches et ne touche pas aux unités sans rapport. Il est réexécutable ;
   les nouvelles unités déjà existantes ne sont pas écrasées.
3. Exécuter `tests/sql/phase2_assertions.sql` sur ce projet de test et vérifier
   les parcours dans un navigateur. Voir [SUPABASE.md](SUPABASE.md).

Aucune base distante n'est modifiée par ce commit, ni aucune réservation sur
le site de référence. Le mode démo reste le mode par défaut.
