# iDrive Command Center — cockpit d'administration
## Aperçu
`/preview-command#commandCenter` utilise le simulateur administrateur existant, avec des données fictives isolées et sans connexion Supabase ni Stripe. La route connectée `/#commandCenter` est réservée au profil administrateur vérifié.
## Fonctionnalités
- Périodes glissantes 7/30/90 jours, incluant la date du jour en heure de Paris ; comparaison avec la période précédente de durée identique. Encaissements et solde net hors cautions : écritures déclarées Business Center uniquement, jamais les paiements Stripe sandbox ni le montant des contrats. Les barres exposent les recettes et charges brutes, les détails présentent le solde de flux net.
- Indicateurs et diagrammes animés, révélations au défilement, commandes clavier et préférence de réduction des animations respectée, thèmes clair et sombre.
- Répartition des véhicules par état (catalogue existant), carte des vrais véhicules et lien vers leur fiche d'entretien, planning des 7 prochains jours avec noms clients, photos et lien vers la réservation.
- Centre de priorités calculé à partir des réservations en attente, entretiens dus ou à venir sous 14 jours, montants restant à rapprocher des locations commencées, contrôles départ/retour non enregistrés (dossiers en cours ou terminés la veille), devis et demandes privées. Ce sont des informations à examiner, pas des confirmations de retard, des ordres de paiement ou des notifications envoyées. Les actions les plus urgentes apparaissent d'abord.
- Accès direct aux modules existants ; GPS : nombre de positions récentes/anciennes/manquantes des véhicules effectivement loués, selon les contrôles de validité existants (récent ≤ 60 s). Le lien carte ouvre la carte intégrée, aucun déplacement fictif en production.
- Actualisation par le mécanisme de rafraîchissement connecté existant (30 secondes lorsque l'onglet est visible et sans interaction), et bouton Actualiser. Les sources auxiliaires ne sont interrogées qu'à l'ouverture/actualisation du cockpit et après vérification du profil. Le cockpit ne possède aucune action d'écriture. En cas d'erreur, source signalée et valeur indisponible plutôt que zéro inventé.
## Déploiement
Aucune migration supplémentaire. La disponibilité des données financières, GPS, entretien, inspections et Club dépend des migrations antérieures, du rapprochement des écritures et, pour le GPS, du matériel et de l'intégration déjà nécessaires. Pas de flux GPS simulé en production. La vue d'ensemble existante et le parcours client sont conservés.
## Recette
`node --test tests/*.test.js` ; `node tests/command-center-browser.cjs` (Playwright Chromium, largeurs 1440/768/390/320 px). Tests de droits de navigation également dans la recette phase 4.
