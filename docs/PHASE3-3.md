# Phase 3.3 — Devis personnalisés et documents de suivi

## Parcours
- Le bouton « Demander un devis » est disponible sur une fiche active marquée sur demande. Le client indique les dates souhaitées et jusqu'à 500 caractères de précisions, sans document d'identité ni données sensibles. Le serveur fixe l'identité du client et conserve un instantané du libellé/ville.
- L'administrateur voit les demandes avec filtre, montant et détails. Il peut clôturer une demande ou proposer un prix total indicatif en euros (1 à 1 000 000 €, centimes entiers). Une proposition ne peut pas être remplacée silencieusement : une nouvelle demande est nécessaire pour un autre prix.
- Les offres sont valables au plus sept jours, sans dépasser la date souhaitée de départ (acceptation possible le jour du départ). Le client peut confirmer son intérêt au montant exact, refuser l'offre ou retirer sa demande non traitée. Toute transition est vérifiée et sérialisée en base. Les demandes expirées peuvent être clôturées. Aucun de ces états ne bloque les créneaux ni ne crée une réservation, un paiement ou un contrat de location.
- Les demandes à traiter et propositions actives sont comptées dans les espaces respectifs à partir des lignes visibles, pas d'un état simulé. Le suivi inclut les dates de création, de proposition et de réponse. Pas d'envoi d'email ou de notification push ; le bouton Actualiser récupère les informations. Les formulaires de devis ne sont pas automatiquement réinitialisés lors d'un retour de focus.
- Les récapitulatifs imprimables permettent le PDF via l'impression native du navigateur, sans service tiers. Ce sont des documents informatifs, pas une facture, un contrat, une signature ou un justificatif de paiement. Ils ne contiennent ni pièce d'identité ni carte bancaire.
- La 3D générique n'est plus chargée/accessible dans l'interface, le moteur expérimental reste dans le dépôt et ses tests restent utiles. Photos réelles inchangées.

## Déploiement de recette
1. Vérifier le projet Supabase de test et l'état des migrations phases 2 et 3.1. Sauvegarder si nécessaire.
2. Appliquer une fois, après autorisation, [20261224000300_manual_quotes.sql](../supabase/migrations/20261224000300_manual_quotes.sql). Migration additive : une table RLS, trois RPC, aucun changement de tables existantes. Aucun accès anonyme ; authenticated a lecture filtrée uniquement ; RPC vérifient les rôles, la propriété et le statut.
3. Exécuter [phase33_assertions.sql](../tests/sql/phase33_assertions.sql) en recette uniquement ; transaction annulée. Confirmer également les tests des anciennes phases.
4. Essayer par deux sessions client distinctes et un admin : demande, retry, proposition, isolation, refus/acceptation, expiration et impression. Vérifier le téléphone. Si la migration manque, les devis affichent un état indisponible distinct d'une liste vide et n'empêchent pas les réservations ordinaires.
5. Avant déploiement commercial, valider les durées, tarifs, données retenues, modèles contractuels, règles de confidentialité et droits des photos.

Les tests JavaScript s'exécutent avec `node --test tests/*.test.js`. Les tests SQL doivent être exécutés sur PostgreSQL réel : les simulations Node ne prouvent pas la RLS. Les durées et limites ci-dessus sont des choix de recette modifiables après validation métier. La vérification SQL et réelle des deux comptes reste à effectuer après l'activation de la migration.

## Suite
Pour contrats définitifs, envoi d'e-mails, dépôt de documents et signature : cadrer les règles commerciales, la conservation et la confidentialité ; stockage privé et contrôle d'accès séparés avant toute collecte. Pour Stripe en phase 3.4, définir les acomptes, cautions, remboursements et conditions ; sandbox uniquement au départ.
