# iDrive Live Journey

## Aperçu et accès
- Ouvrir `/preview-live-journey#liveJourney` (compte fictif, aucune écriture Supabase ou paiement).
- En mode connecté : espace client → Live Journey, ou depuis le détail d'une réservation.
- Les dossiers présentés sont limités à l'identifiant du compte connecté. L'historique officiel utilise le service réservation existant et ses politiques d'accès. Aucune migration nécessaire.

## Fonctionnement
- Cockpit adaptatif, photos du véhicule sélectionné, indicateurs, horloge de Paris, animation de progression et apparition des cartes au défilement. Réduction des animations selon la préférence système.
- Les dates et le statut réel du dossier déterminent le parcours. La progression mesure les jours écoulés, pas le trajet ni le retrait/restitution effective. Aucun GPS, kilométrage ou paiement n'est inventé.
- Le dossier se rafraîchit toutes les 30 secondes lorsque l'onglet est visible et hors édition, ou manuellement. Les événements affichés dépendent des données du serveur.
- Checklist personnelle, souvenirs, étapes, photos ajoutées depuis la date de départ d'un dossier confirmé. 12 entrées au maximum ; édition, filtres, suppression et effacement complet avec confirmation.
- JPEG, PNG ou WebP jusqu'à 8 Mo, redimensionnés et réencodés sans métadonnées. Le navigateur stocke le carnet par compte et réservation sur cet appareil, sans chiffrement applicatif ni synchronisation serveur. Ne pas utiliser pour des données sensibles ou sur un appareil partagé. Le compte de démonstration conserve uniquement une mémoire temporaire. Si le stockage est saturé, exporter avant de quitter ; l'interface indique l'échec de sauvegarde.
- Export HTML autonome avec photos et impression/enregistrement PDF via le navigateur ; calendrier ICS pour les réservations confirmées. Aucun rapport contractuel nouveau, aucune activation Stripe.

## Recette
```sh
node --test tests/*.test.js
node tests/live-journey-browser.cjs
node tests/phase4-browser.cjs
```
Le test navigateur couvre 1440, 768, 390 et 320 px ; progression selon les dates, événements, checklist, création et édition d'une photo, export, sélection de dossiers, suppression et isolation. Les tests de parcours utilisent une API simulée, sans appel Supabase ou Stripe réel.
