# iDrive Exclusif — Private Club

## Aperçus
- Client : `/preview-exclusive#exclusive`
- Administration : `/preview-exclusive-admin#exclusiveAdmin`

Les deux aperçus utilisent des jeux de données fictifs distincts en mémoire. Les opérations ne sont ni synchronisées entre ces aperçus ni conservées après rechargement. Aucun paiement, notification externe ni réservation réelle.

## Fonctionnement connecté
L'espace client est accessible depuis l'onglet Exclusif et le portail client. L'administration dispose d'un onglet iDrive Exclusif.
- Carte digitale (non bancaire), statistiques animées, points validés, historique, progression et statuts Silver (0), Gold (500), Platinum (2 000), Black Edition (5 000). Seuils proposés pour cette phase ; points sans valeur monétaire, aucun tarif ou avantage garanti par le statut seul.
- Les administrateurs enregistrent les ajustements motivés. Un solde ne peut être négatif ; les écritures sont immuables et les réessais avec le même identifiant sont idempotents.
- Les administrateurs créent et publient des offres de type avantage, véhicule lié au catalogue ou événement daté, choisissent le niveau requis, modifient les offres avec contrôle de version ou reviennent en brouillon. Une publication n'altère ni disponibilité ni prix du véhicule.
- Le serveur vérifie statut de publication, niveau requis, date et activité du véhicule au moment d'une demande. Le client peut demander une invitation, manifester son intérêt, contacter la conciergerie, retirer une demande en attente et consulter la réponse. Les décisions administratives sont visibles sur son compte ; prise en charge ne signifie pas réservation confirmée. Au plus dix demandes ouvertes par compte ; une demande ouverte par sélection.
- Aucune attribution automatique sur les réservations expirées ou paiements sandbox : les points sont validés par l'équipe. Aucun e-mail/SMS automatique.

## Migration et sécurité
Appliquer `supabase/migrations/20261226000300_exclusive_club.sql` **dans le projet de recette** après les migrations existantes, puis valider avant production. Les tables RLS isolent points et demandes par compte, offres publiées lisibles par les membres. Les mutations passent exclusivement par quatre RPC sécurisées ; aucun accès direct en écriture. Si la migration n'est pas appliquée, l'interface affiche un état indisponible plutôt que des chiffres fictifs. L'administration peut consulter les profils client nécessaires à la gestion des points. Les demandes ne doivent pas contenir de coordonnées bancaires, pièces d'identité ou informations sensibles.

## Tests
`node --test tests/*.test.js`; `node tests/exclusive-browser.cjs`; assertions PostgreSQL `tests/sql/exclusive_assertions.sql`. Les tests touchent uniquement les données de démonstration et la base CI jetable. 
