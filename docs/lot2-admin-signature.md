# iDrive V5 — lot 2 : Signature Studio

Branche de validation : `idrive-v5/lot2-admin-signature`. Fondée sur le lot 1 fusionné. Aucune migration Supabase ni modification de permissions, aucun changement de prix des véhicules ni de la règle d'acompte de 30 %.

## Parcours à vérifier

- Vue d'ensemble Signature graphite/champagne, ou mode clair chaleureux mémorisé par navigateur.
- Centre d'actions : réservations en attente, devis, sessions Stripe test et montants test validés par correspondance avec le montant de la réservation.
- Agenda sur 7 jours : départs et retours confirmés, jour sélectionnable, liste des dates imminentes.
- Recherche rapide dans les données déjà chargées pour l'administrateur.
- Vue liste/Kanban des demandes, mêmes contrôles de validation et d'annulation ; export CSV des lignes filtrées sans noms clients, protection contre les formules CSV.
- Fiche du véhicule : vraie photo, informations existantes, accès direct au planning et au showroom photographique du lot 1.
- Les autres espaces d'administration utilisent les mêmes couleurs et composants. L'état des paiements est explicitement test et les montants confirmés ne sont pas un chiffre d'affaires encaissé.

## Aperçu

`/preview-admin` utilise une flotte de référence et des réservations fictives, sans charger `config.js`, ni créer de client Supabase, ni appeler Stripe. Les modifications de démonstration sont en mémoire et disparaissent au rechargement. Les devis sont vides ; aucune mutation de devis ou paiement externe n'est simulée. La production conserve les vérifications de rôle et les appels backend existants.

## Vérification

`node --test tests/*.test.js`. Recette navigateur GitHub Actions : 1440, 768, 390 et 320 px ; thèmes, recherche, Kanban et planning. Ne fusionner qu'après revue visuelle.

## Raffinement de la recette visuelle

- Graphiques à barres empilées interactives (7, 14 et 30 jours), sélection d'un jour par clic ou menu, comparaisons des cohortes de création au statut actuel. Vert pour évolution favorable, rouge pour défavorable, ambre pour dossiers en attente. Aucun bénéfice net calculé sans registre des charges. La légende de la répartition des statuts ouvre les réservations correspondantes.
- Animations ponctuelles à l'entrée dans le champ de vision, compteurs animés sans clignotement continu et respect de la préférence de mouvement réduit.
- Les cartes de réservation et le Kanban utilisent les photos de l'identifiant exact du véhicule, avec état « Photo indisponible » si nécessaire.
- Planning jour par jour : sélection d'une date, navigation hebdomadaire, recherche par client / véhicule / référence, filtre de statut et quatre catégories. Les disponibilités sont calculées indépendamment des filtres de statut. Aucun horaire n'est inventé.
- Garage photo : états disponibles, réservés, en attente, sur devis, hors catalogue ; filtres par marque et disponibilité, prochain créneau, modification, showroom et accès au planning du véhicule.
- Rafraîchissement périodique à 30 secondes des vues opérationnelles lorsque visibles, hors interaction / formulaire ou détail ouvert ; le bouton d’actualisation reste accessible. Pas de souscription temps réel.
