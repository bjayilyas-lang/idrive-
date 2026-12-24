# iDrive V5 — Phase 4 · Interface et expérience

Branche dérivée de la phase 3.4 (PR #10), sans modification de `config.js`, des migrations SQL, des Edge Functions ou des règles de paiement.

## Fonctionnalités

- Accueil responsive : composition bleu nuit/orange, photo du modèle de référence, recherche, catégories, sélection, transitions non essentielles désactivables via `prefers-reduced-motion`.
- Catalogue public : projection du fichier `fleet-data.js` déjà présent dans le dépôt, sans lecture des tables privées ni accès démo en cas d'erreur d'authentification. Marque, catégorie, ville, énergie, recherche accent-insensible, tri tarifaire (sur devis en dernier), comparaison de 3 modèles maximum. Ce catalogue est **illustratif** ; il n'annonce aucune disponibilité réelle. Connexion requise pour réserver, dates et modèle repris si la fiche existe dans le projet connecté. En mode démo local, aucune réservation réelle.
- Catalogue authentifié : filtres interactifs, favoris Supabase, comparaison alignée, disponibilité serveur explicitement vérifiée, état vide, suggestions de véhicules similaires.
- Fiche : zoom sur photo réelle référencée (aucune image générique/3D), caractéristiques issues des données, dates et estimation indicative. Une seule image est disponible par fiche dans le schéma actuel ; pas de photos intérieures inventées. Les liens source et crédits sont conservés. Une galerie multi-photos nécessite les fichiers autorisés et un stockage dédié.
- Réservation : devis serveur et idempotence inchangés ; acompte indicatif 30 % et solde 70 % calculés au centime ; aucun débit. Le tarif, la disponibilité et les droits restent validés côté serveur.
- Espace client : raccourcis, suivi des états réels, favoris, documents, devis et paiements test conservés.
- Admin : alertes de demandes à traiter, lien direct vers dossier, filtrage du planning et de la flotte, créneaux cliquables, actualisation manuelle et périodique optionnelle sur la vue d'ensemble visible et inactive. Pas de GPS ni de transport Realtime Supabase ajouté.
- Accessibilité : boutons nommés, focus, états sélectionnés, menu mobile avec état, comparaison défilable, réduction des animations, dialogue photo natif.

## Vérification

`node --test tests/*.test.js` (74 tests au moment de la rédaction). `node --check` sur les scripts principaux.
`node tests/phase4-browser.cjs` : recette navigateur isolée avec adaptateur simulé (Playwright et Chromium requis). L'environnement d'exécution de cette livraison ne disposait pas du binaire Chromium utilisable ; ne pas considérer la recette navigateur automatisée comme réussie. Recette manuelle sur la preview Vercel à 1 363 px : accueil, photo RS3 chargée, recherche Audi RS3 (4 résultats), sélection de deux modèles, comparaison, fiche détaillée, zoom photo et redirection d'une réservation vers l'authentification validés. La partie mobile et les mutations authentifiées restent à tester sur la preview.

## Déploiement

Une prévisualisation séparée doit être vérifiée sur ordinateur et téléphone. La configuration versionnée reste en mode Supabase sur cette branche de recette ; le mode démo demeure disponible via configuration locale. Le catalogue public utilise volontairement uniquement les références versionnées : ouverture de la flotte Supabase réelle aux visiteurs et ajout de photos sous licence restent des décisions de publication distinctes. Ne fusionner qu'après la recette visuelle et le parcours connecté. Aucun changement de permission Supabase ni activation Stripe.
