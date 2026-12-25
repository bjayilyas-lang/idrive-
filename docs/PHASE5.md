# Phase 5.1 — Recette automatisée et préparation Stripe sandbox

À partir de `main` après fusion des PR #10 et #11, sans modification de `config.js`, des migrations SQL, des droits Supabase et des réservations.

## Recette automatique

- `node --test tests/*.test.js` : tests unitaires, contrats des adaptateurs et HTTP Stripe simulé.
- `node tests/phase4-browser.cjs` : Chromium/Playwright avec API et images de test isolées. Parcours invité → comparaison → authentification fictive → réservation fictive → espace client, puis accès admin et planning filtré à 1 440, 768, 390 et 320 px. Aucun accès aux données ni aux services de production.
- Workflow `.github/workflows/recette.yml` : CI sur PR et sur main, sans secret. Tests CPU et navigateur distincts ; les tests ne doivent pas être considérés verts tant que le job a effectivement réussi.
- Installation locale facultative : `npm install --no-save --no-package-lock playwright@1.62.1` puis `npx playwright install chromium` ; ou `CHROMIUM_PATH=/chemin/vers/chromium node tests/phase4-browser.cjs`.

## Corrections issues de la recette

- Le filtre texte invité ne reconstruit plus les cartes une deuxième fois au changement de focus si les filtres sont inchangés : le premier clic sur le comparateur reste effectif.
- Le bouton de devis se réactive à la fin de la vérification de disponibilité : l’étape Options n’est plus bloquée en état de chargement.
- Le tableau de bord admin conserve son tableau et sa navigation dans des zones de défilement locales, sans débordement à l’échelle de la page.
- Les boutons de navigation admin gardent un nom accessible sur tablette, même lorsque leur texte est masqué visuellement.

## Durcissement sandbox

Les fonctions Edge gardent la même API publique et la méthode de validation serveur. Les handlers HTTP sont isolés dans `_shared/http-test.mjs` pour les tester avec des adaptateurs injectés. Lecture streaming avec limites de 1 KiB (checkout) et 256 KiB (webhook) même lorsque Content-Length manque ou ment. JSON/UTF-8 stricts, identifiant client vérifié, montant et origine côté serveur, URL Stripe test liée à la session exacte, confirmation de la liaison en base. Les erreurs de signature, de fournisseur et d'écriture refusent la confirmation. Le navigateur n'accepte qu'une URL Checkout test exacte. Aucun paiement live, solde encaissé ni réservation modifiée.

## Avant activation de Stripe en test uniquement

1. Vérifier la prévisualisation et la CI ; confirmer l'accès au compte Stripe de test.
2. Déployer les deux Edge Functions dans **idrive-v5-test**, puis configurer le webhook de test (événements `checkout.session.completed` et `checkout.session.expired`).
3. Stocker les clés de test et le secret HMAC dans le gestionnaire de secrets Supabase ; ne pas coller les secrets dans GitHub ou le chat. Définir les origines exactes de recette, pourcentage `30` et activation serveur uniquement quand le déploiement est prêt.
4. Activer le bouton Stripe uniquement sur une prévisualisation dédiée et tester sur des fixtures isolées. Vérifier la session, le retour non probant, le webhook, les doublons, les échecs et les limites d'accès. Aucun encaissement réel.
5. Faire valider la gestion annulation/session et le remboursement de test avant toute discussion de production. La concurrence annulation/paiement n'est pas résolue par cette phase ; l'administration doit toujours traiter les dossiers signalés. Les migrations phases 3.3/3.4 sont déjà installées sur le projet test (24 décembre 2026), ne pas les rejouer.

85 tests Node réussis localement le 25 décembre 2026. La recette navigateur n'a pas pu démarrer localement : aucun exécutable Chromium disponible. Résultats CI à vérifier séparément. La configuration publique et les fonctions actives sur Supabase restent inchangées.
