# Phase 6 — Flotte intelligente & Geo Live

## Aperçu indépendant

Ouvrir `preview-fleet.html` (ou `/preview-fleet` sur Vercel).
Le registre, les locations, les coûts et les signaux GPS sont **entièrement fictifs**.
Les photos correspondent aux véhicules de référence existants ; les positions de
démonstration ne sont liées à aucun conducteur ou véhicule réel. Actions en mémoire,
aucune opération financière, aucun accès Supabase. Recharger efface les modifications.
Utiliser « Carte GPS » dans le menu, ou `/preview-fleet#fleetLive`.

## Fonctionnement

- Vue globale, 30/90/365 jours, indicateurs, diagrammes à colonnes interactifs,
  ventilation des dépenses, classement par valeur de location confirmée.
- Dossier de chaque véhicule : photo, prix, entretien, kilométrage relevé lors d'une
  intervention, historique consolidé des réservations, dépenses et entretiens.
- Planification des entretiens (alerte à l'échéance / sous 14 jours), clôture avec
  date et kilométrage facultatif. Les échéances ne sont pas un ordre automatique
  d'immobilisation : vérifier le planning et désactiver manuellement une unité si nécessaire.
- Registre des dépenses par catégorie, cents exacts, dates et libellés, idempotence
  des écritures. Pas de suppression ni de réécriture silencieuse d'une opération.
- Copilote local à règles déterministes (aucune IA externe) : alertes, occupation,
  écarts, données manquantes et accès à l'éditeur existant de nouveau véhicule.
- Les données de réservation ne sont jamais modifiées par les calculs.

### Calculs

Période civile jusqu'à aujourd'hui inclus, jour de retour exclu. Seuls les jours
qui chevauchent la période des réservations **confirmées** participent à l'occupation
et à la valeur réservée. Le montant de chaque réservation est réparti en cents
sur ses jours (répartition exacte du reste). La valeur réservée n'est pas un
encaissement : aucun paiement test Stripe n'est intégré aux recettes.

Dépenses enregistrées = sommes des frais datés de la période. Marge indicative =
valeur réservée − frais enregistrés, lorsque les dépenses et montants sont connus.
Ce calcul ne constitue pas un bénéfice comptable : il n'infère pas les charges
manquantes, la TVA, la dépréciation, le capital de financement ou les versements
réels. Le taux d'occupation est le ratio jours confirmés / jours civils de la
période × unités réservable(s) actuellement visibles ou ayant des jours confirmés ;
ce n'est pas un taux de disponibilité historique.

## Carte intégrée

Leaflet 1.9.4 (CDN épinglé, intégrité SRI) + fond photographies aériennes IGN,
WMTS `ORTHOIMAGERY.ORTHOPHOTOS` de la Géoplateforme, crédit affiché dans la carte.
Voir [documentation WMTS IGN](https://cartes.gouv.fr/aide/fr/guides-utilisateur/utiliser-les-services-de-la-geoplateforme/diffusion/wmts/)
et [documentation Leaflet](https://leafletjs.com/reference-1.9.4.html).
Le fond est chargé à la demande sur Internet (pas de téléchargement massif ni
de fonctionnement hors ligne, couverture selon le service IGN, essentiellement
France). Les photographies aériennes ne sont pas des images en direct. La liste
des véhicules reste accessible si le fond ou Leaflet est momentanément indisponible.

Mise à jour des signaux toutes les 10 s, déplacement des marqueurs sans recharger
la carte, détails au clic, cadrage, zoom, précision déclarée et date du dernier signal.
Vert = signal récent, ambre = vitesse déclarée <3 km/h avec signal récent, rouge =
dernier signal >60 s, gris = pas de position autorisée. Un signal >15 min est retiré.
Une précision de ± mètres n'est pas une garantie de présence en temps réel.
La couche cartographique reçoit des requêtes de tuiles de la zone affichée, pas de
nom de client, identifiant de traceur ou coordonnées GPS brutes dans ses requêtes.

## Supabase : avant activation réelle

Migration additive `20261225000100_fleet_intelligence.sql`. Appliquer d'abord
dans le projet de test, vérifier les politiques et la recette des comptes de test.
La config de démarrage, les réservations et paiements existants ne sont pas modifiés.
Registres accessibles uniquement aux profils admin (RLS + RPC avec vérification de rôle).
Le navigateur client n'appelle pas ces API. Les fonctions de mutation prennent un
identifiant de demande stable et contrôlent les données au serveur.

### GPS réel (non raccordé, aucun dispositif réel provisionné)

1. Choisir le fournisseur/boîtier GPS et confirmer son API, la précision, la fréquence
   de remontée, les conditions d'exploitation. Ne jamais utiliser un téléphone
   client, ni une source non autorisée, ni extrapoler des positions manquantes.
2. Valider le cadre applicable avec le responsable de traitement (information
   transparente des conducteurs, finalité, base légale, accès, conservation, droits
   et dispositif de désactivation). Limiter la collecte à ce qui est nécessaire.
3. Développer une passerelle **serveur uniquement** authentifiée auprès du fournisseur.
   Elle valide l'authenticité, la taille et la date du message, le mapping d'appareil,
   et appelle `record_fleet_position` avec la clé service côté serveur seulement.
   Le RPC refuse les valeurs hors bornes, signaux trop anciens/futurs, traceurs
   désactivés et locations qui ne sont pas confirmées, actives et explicitement
   autorisées pour cette location.
4. Un administrateur de base de données habilité configure les tables privées
   `idrive_private.fleet_trackers` (référence externe et véhicule autorisé) et
   `idrive_private.fleet_tracking_authorizations` (location, début et fin d'autorisation).
   Aucun appareil ou autorisation n'est créé ici. Ne pas exposer les tables privées
   via PostgREST et ne pas inscrire de clé du fournisseur dans le dépôt.
5. Avant toute collecte, planifier une tâche serveur de purge fréquente appelant
   `purge_fleet_positions()` (par exemple toutes les minutes) et tester la révocation.
   Définir la politique de conservation des journaux, sauvegardes et accès. Le registre
   stocke uniquement le dernier signal par unité et aucun historique de trajets.
   Le RPC de lecture filtre immédiatement les locations inactives, autorisations
   expirées/révoquées et signaux de plus de 15 minutes. Aucune identité de conducteur
   ni référence du traceur n'est renvoyée par la lecture GPS.

Ce lot ne fournit ni boîtier physique, ni abonnement télématique, ni intégration
à un fournisseur particulier, ni garantie de résolution exacte du GPS. Aucun mandat
de tracking ni collecte n'est activé par la prévisualisation ou la migration seule.

## Recette

```sh
node --test tests/*.test.js
npm install --no-save --no-package-lock --ignore-scripts playwright@1.62.1 leaflet@1.9.4
npx playwright install --only-shell chromium
node tests/phase4-browser.cjs
```

La CI utilise un conteneur PostgreSQL jetable et un schéma Auth minimal de test,
puis applique les migrations et teste les RLS/RPC et le refus de positions non
autorisées. Elle ne remplace pas une recette sur Supabase réel. Les parcours Chromium
chargent Leaflet épinglé et des tuiles de test, ne contactent ni le compte Supabase ni
un vrai service de localisation. Contrôler le fond IGN dans l'aperçu Vercel.
