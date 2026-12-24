# iDrive V5 — Phase 3.1 : parcours de réservation

## Périmètre

Cette première livraison professionnalise le parcours connecté sans modifier le mode démo ni les 38 fiches de référence. Elle ajoute :

- Devis calculé côté Supabase, en centimes, après vérification des dates, des options et de la disponibilité. L'estimation locale est explicitement indicative.
- Acceptation du devis puis enregistrement transactionnel, avec contrôle du prix affiché. Si le tarif a changé, aucun nouvel enregistrement n'est conservé ; le client doit obtenir et accepter un nouveau devis. Un retry incertain conserve le même identifiant et les mêmes montants pendant le parcours courant.
- Filtres par statut, véhicule, référence, dates ou nom du client (nom uniquement dans l'administration). Tri par date de création réelle. Le détail affiche les tarifs historiques et les options enregistrées ; il ne recalcule pas l'historique avec les tarifs courants.
- Historique de statut alimenté par un trigger de base de données : création, validation, annulation et état repris pour les réservations anciennes. Les anciens événements inconnus ne sont pas inventés. Le client voit seulement son historique et l'administrateur celui des réservations qu'il est autorisé à lire. Aucun identifiant d'opérateur ni donnée personnelle supplémentaire n'est stocké dans les événements.
- Correction du libellé bloqué « Veuillez patienter… » sur les formulaires d'authentification après une opération.

## Migration et déploiement

Le projet `idrive-v5-test` est un environnement de recette, même si une configuration de test a déjà été fusionnée vers `main`. Ne pas considérer cette configuration comme un déploiement commercial et ne pas modifier ou réinitialiser les migrations historiques.

1. Vérifier/sauvegarder le projet de test et l'état des migrations précédentes. Ne pas relancer la graine de flotte ni supprimer les utilisateurs existants.
2. Appliquer exactement une fois [la migration additive phase 3.1](../supabase/migrations/20261224000200_reservation_workflow.sql) via SQL Editor. Elle crée deux RPC, une table avec RLS explicite et un trigger ; elle initialise les états de suivi des anciennes commandes sans modifier leurs lignes. Elle prend brièvement un verrou sur les écritures de réservation pour éviter une lacune dans l'historique.
3. Lancer [les assertions SQL phase 3](../tests/sql/phase3_assertions.sql) **dans le projet de test uniquement**. Les fixtures d'utilisateurs et véhicules sont contenues dans une transaction qui s'annule à la fin. Les tests de la phase 2 doivent également rester compatibles.
4. Ouvrir la prévisualisation Vercel de la branche et autoriser uniquement son URL exacte dans les redirections Supabase si nécessaire pour les emails de test. Vérifier la connexion avec un client de test et un administrateur existant ; ne pas partager de mot de passe.
5. Vérifier en conditions réelles le devis, un changement de prix concurrent, le retry, la consultation du suivi, les filtres, l'annulation et la validation. Vérifier le responsive desktop/mobile, les photos, le Security Advisor et les journaux avant fusion.

L'ancienne RPC `create_reservation` reste disponible pour la phase 2 afin que l'application existante continue de fonctionner. Elle calcule déjà les montants côté serveur et respecte l'anti-conflit. La nouvelle interface appelle `create_reservation_quoted` ; elle **ne retombe jamais** sur l'ancien parcours si la migration manque. L'ancienne RPC pourra être retirée lors d'une migration séparée, après retrait de tous les anciens clients. La vérification du consentement au prix est effective pour la nouvelle RPC, pas pour l'ancienne.

Les deux RPC de phase 3 sont accessibles uniquement aux comptes authentifiés et contrôlent l'autorisation de réserver via les règles client du schéma. Les fonctions SECURITY DEFINER peuvent être signalées par le Security Advisor ; ne pas supprimer aveuglément leurs protections RLS/permissions et contrôler les avertissements avant production.

## Contrôles

```
node --check connected.js
node --check backend.js
node --test tests/*.test.js
```

Les tests Node utilisent des réponses simulées ; le test SQL vérifie le moteur PostgreSQL réel, pas une authentification navigateur réelle. Les tests de rôles simulent des JWT dans un contexte de recette.

## Suite de la phase 3

- 3.2 : gestion du planning, immobilisations, statistiques, exports et suivi des opérations ; éviter d'assimiler un montant réservé à un chiffre d'affaires encaissé.
- 3.3 : documents clients, contrats, notifications et gestion des devis manuels (véhicules sur demande), avec règles commerciales et de confidentialité validées.
- 3.4 : paiements Stripe en sandbox uniquement après définition des acomptes, cautions, remboursements et conditions de location. Aucun paiement, aucune collecte de carte, signature ou contrat définitif n'est inclus ici.

Les règles de caution, assurance, TVA/facturation, expiration des demandes et modification de périodes restent à décider. Pas de blocage automatique par une simple estimation ; les demandes enregistrées bloquent les créneaux comme en phase 2. Avant utilisation commerciale, confirmer les unités réellement louables, leurs tarifs, les droits des photos, les conditions, SMTP et la stratégie de protection/sauvegarde des données. 
