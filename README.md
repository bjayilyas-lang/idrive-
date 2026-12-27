# iDrive · DRIVE/RENT V5

Prototype interactif de location automobile, sans compilation : 38 véhicules de référence, catalogue, comparateur, favoris, parcours de réservation, espace client et administration.

## Démarrage local

Ouvrir `index.html` ou lancer `python3 -m http.server 8000` à la racine puis ouvrir http://localhost:8000.

Comptes **publics de démonstration** : `client/client`, `admin/admin`. Ne pas saisir de véritable donnée personnelle ; il n'existe ni serveur, ni authentification de production, ni paiement, ni envoi d'email.

## V5 · phase 1

- `styles.css` : styles d'origine et corrections d'accessibilité/navigation.
- `core.js` : règles pures (dates civiles, prix, périodes, conflits, stockage et rôles démo).
- `app.js` : vues et interactions ; aucune compilation nécessaire.
- Réservations et opérations fictives dans le stockage local du navigateur ; session démo par onglet.
- Recherche ville/dates, contrôles de disponibilité, devis recalculé et conservation des étapes. Une réservation n'est confirmée que dans ce navigateur.
- Planning relié aux réservations locales, semaines navigables, indicateurs calculés et assistant à réponses prédéfinies.

### Vérifications

```sh
node --check app.js
node --test tests/*.test.js
```

Le contrôle des rôles côté interface ne constitue pas un contrôle d'accès de production. Les données sont propres au navigateur ; aucune synchronisation multi-utilisateur ou garantie de concurrence. Les réservations, opérations et disponibilités restent des exemples. Les 38 fiches et leurs photos de galerie sont des références externes ; leur usage commercial et la flotte réelle doivent être confirmés. La gestion des véhicules physiques, les comptes sécurisés, le serveur, les paiements, le GPS et l'IA sont des phases ultérieures.

## Flotte et photos

Les modèles et couleurs du catalogue Breizh Car Location ont été intégrés dans le mode démo et la graine Supabase. Les fiches affichent une photo de leur propre galerie, sans silhouette de substitution. Voir [docs/FLOTTE.md](docs/FLOTTE.md) pour les sources et les droits d’usage.

## Phase 2 — Supabase

Une intégration facultative de Supabase a été ajoutée, sans modifier la
configuration de production par défaut (`mode: 'demo'`). Le mode connecté
ne charge pas l'application démo : Supabase Auth gère les sessions, les
données sont stockées dans PostgreSQL et les droits sont vérifiés par RLS.

- `config.js`, `boot.js`, `backend.js`, `connected.js` : configuration publique,
  démarrage exclusif, adaptateur Supabase et vues connectées.
- `supabase/migrations/` : schéma, rôles, politiques et RPC de réservation.
- `supabase/seed.sql` : 38 fiches de référence **illustratives**, uniquement pour un projet de test.
- `tests/sql/phase2_assertions.sql` : recette PostgreSQL transactionnelle à lancer
  sur un projet isolé.

**Guide complet : [docs/SUPABASE.md](docs/SUPABASE.md).** N'activer le mode
connecté qu'après validation de la migration, des politiques et des tests
navigateur. Aucun secret ne doit être commité dans ce dépôt public.

## Phase 3.1 — réservations professionnelles (recette)

Parcours connecté avec devis serveur vérifié, refus d'un montant périmé, suivi des statuts protégé par RLS et filtres de réservation. La migration additive et la recette sont documentées dans [docs/PHASE3.md](docs/PHASE3.md). Ne pas activer commercialement la flotte de test, ni fusionner avant la validation Supabase et navigateur réelle. Aucun paiement n'est traité.

## Phase 3.2 — Admin Studio

Tableau de bord connecté et maquette 3D interactive : voir [docs/PHASE3-2.md](docs/PHASE3-2.md).

## Phase 3.3 — devis personnalisés et documents de suivi

Les prestations sur devis ont un parcours distinct des réservations classiques. Les clients demandent une proposition, l'administration fixe un montant indicatif et le client peut confirmer son intérêt, sans paiement ni blocage de créneau. Des récapitulatifs imprimables et des indicateurs de suivi sont disponibles. La maquette 3D générique est masquée : seules les photos des véhicules sont affichées.

Voir [docs/PHASE3-3.md](docs/PHASE3-3.md) pour la migration, les règles de recette et les fonctionnalités volontairement reportées.

## Phase 3.4 — Paiements Stripe en sandbox

Première recette de Checkout hébergé : acompte test de 30 % d'une réservation confirmée (solde de 70 % affiché, non encaissé), montant côté serveur et suivi par webhook. Aucun encaissement réel, aucune collecte de carte sur iDrive. Les fonctions restent désactivées tant que la configuration de recette n'est pas définie. Voir [docs/PHASE3-4.md](docs/PHASE3-4.md).

## Phase 4 — Expérience showroom et interface

Accueil public, catalogue de référence sans connexion, recherche instantanée, filtres et comparaison, visionneuse photo, réservation connectée avec estimation de l’acompte et du solde, suivi client et outils de gestion. Voir [docs/PHASE4.md](docs/PHASE4.md). Stripe reste désactivé ; les règles de réservation et les politiques Supabase ne changent pas.

## Phase 5.1 — Recette et préparation des paiements sandbox

Automatisation des parcours sur ordinateur et mobile, tests HTTP isolés des fonctions Stripe et durcissement des contrôles du checkout et du webhook. Aucun secret ni accès réel nécessaire aux tests. Voir [docs/PHASE5.md](docs/PHASE5.md). Stripe reste désactivé jusqu'à la recette de l'intégration.

## Expérience immersive — lot 1 (aperçu)

Prévisualisation autonome : `preview-immersive.html` (sans Supabase ni réservation réelle). Accueil cinématique automatique, showroom photo interactif (268 photographies de référence réparties sur les 38 fiches, angles disponibles uniquement), mode sombre et interactions tactiles. Voir [docs/EXPERIENCE-IMMERSIVE.md](docs/EXPERIENCE-IMMERSIVE.md).

## Expérience Signature — lot 3 (espace client, aperçu)

Prévisualisation autonome : `preview-client.html`. Le portail authentifié propose
une vue d’ensemble des locations, des filtres, le suivi des dossiers, les favoris,
des récapitulatifs imprimables, les rappels et l’export calendrier, sans modifier
les migrations ni activer les paiements réels. Voir [docs/lot3-client-signature.md](docs/lot3-client-signature.md).

## Phase 6 — Flotte intelligente & Geo Live (aperçu)

Prévisualisation autonome : `preview-fleet.html`. Dossiers véhicules, entretiens,
dépenses, diagrammes, copilote de gestion et carte aérienne IGN avec simulation
GPS distincte. La migration additive prépare des registres réservés à l’administration
et une lecture de dernières positions autorisées ; aucun GPS réel n’est connecté.
Voir [docs/FLEET-INTELLIGENCE.md](docs/FLEET-INTELLIGENCE.md).

## Phase 7.1 — Business Center (aperçu)

`preview-business.html` offre le cockpit financier liquid glass, rapprochement des
encaissements déclarés et charges payées, cautions séparées, objectifs, prévisions
contractuelles et rapport mensuel exportable. `preview-client-test.html` offre un
compte public **isolé** et une simulation de réservation/acompte sans paiement.
Ni Stripe live, ni facturation fiscale, ni migration de production activée.
Voir [docs/BUSINESS-CENTER.md](docs/BUSINESS-CENTER.md).

## Phase 7.2 — Smart Checking
Aperçu isolé `/preview-checking` : inspections départ/retour guidées, six photos, dommages annotés, relevés, signature manuscrite, historique et PDF natif. Migration additive Supabase admin-only à valider en recette. Voir [docs/SMART-CHECKING.md](docs/SMART-CHECKING.md).

### Immersive Universe
Aperçu isolé : `/preview-universe#home`. Scènes photographiques automatiques, éclairage adapté au modèle, studio multi-angles intégré, galerie et catalogue harmonisés. Voir [la documentation de recette](docs/IMMERSIVE-UNIVERSE.md).

### iDrive Match
Configurateur de préférences, classement explicable, plafond journalier et places stricts, comparaison et navigation vers les fiches. Aperçu isolé : `/preview-match#match`. Voir [la documentation de recette](docs/MATCH.md).

### iDrive Experience
Créez un projet de week-end, road trip, mariage ou événement depuis `#journeyExperience`. Programme et budget indicatifs, sélection de véhicules, carnet téléchargeable/imprimable, dates transférées vers le parcours existant. Voir [la documentation Experience](docs/EXPERIENCE.md) et l'aperçu isolé `/preview-experience#journeyExperience`.

### iDrive Live Journey
Cockpit de location dans l'espace client, suivi des dates et du statut, historique officiel, checklist et carnet photo exportable. Aperçu isolé : `/preview-live-journey#liveJourney`. Le carnet reste local à l'appareil (mémoire temporaire en démo) ; aucun GPS réel. Voir [la documentation de recette](docs/LIVE_JOURNEY.md).

### iDrive Exclusif
Private Club, carte digitale, points validés, sélection privée, événements et conciergerie. Aperçus isolés : `/preview-exclusive#exclusive` (client) et `/preview-exclusive-admin#exclusiveAdmin` (administration). Migration additive requise pour le registre connecté, aucune réduction ou réservation automatique. Voir [la documentation de recette](docs/EXCLUSIVE.md).

## iDrive Command Center

Cockpit admin centralisé : périodes 7/30/90 jours, flux déclarés, état flotte, planning, priorités et raccourcis. [Documentation](docs/COMMAND_CENTER.md). Aperçu isolé : `/preview-command#commandCenter`.

### Premium Signature

La refonte éditoriale publique est documentée dans [docs/PREMIUM_SIGNATURE.md](docs/PREMIUM_SIGNATURE.md). Aperçu isolé : `/preview-premium`.

### iDrive Next Generation
Aperçu isolé des six modules à `/preview-next-generation#innovation` : Concierge, Digital Pass, Dynamic Pricing, Stories, Delivery et Intelligence. Sélecteur de rôle client/admin ; aucune transaction réelle. La migration et la fonction IA facultative sont documentées dans [docs/NEXT_GENERATION.md](docs/NEXT_GENERATION.md).

## iDrive V6 — Signature Services

[Présentation des modules, limites et déploiement](docs/V6.md). Aperçu isolé : `/preview-v6#v6`.
