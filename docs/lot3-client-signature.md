# Lot 3 — Espace client Signature

## Aperçu

Ouvrir `preview-client.html` dans une prévisualisation Vercel ou un serveur statique local.
Le compte Alexandre Démo et ses dossiers sont entièrement fictifs. L’aperçu n’importe pas
la configuration Supabase, ne contacte pas Stripe, ne transmet aucun email et ne persiste
pas les modifications au rechargement. Les photos de référence proviennent des galeries
déjà utilisées par iDrive ; elles ne certifient pas un parc réel. Voir [FLOTTE.md](FLOTTE.md).

## Portail authentifié

- Vue d’ensemble (photo du véhicule, départ/retour, compte à rebours, actions et indicateurs).
- Mes locations : filtres par période/statut, recherche, suivi réel des événements,
  annulation des demandes en attente, nouvelle demande avec dates réinitialisées si une
  location passée ou annulée concerne un véhicule disponible à la réservation.
- Favoris : réutilise la table existante et le catalogue ; aucuns tarifs ou stocks inventés.
- Documents : récapitulatifs et propositions imprimables/PDF, non contractuels.
- Centre de suivi : rappels calculés d’après les dates, statuts et propositions valides ;
  actualisation au retour de focus et toutes les 30 secondes lorsque l’espace est au repos.
  Aucune confirmation de prise en charge physique n’est inférée.
- Export calendrier .ics pour réservation confirmée uniquement ; dates civiles, retour
  exclusif et sans adresse/heure non renseignées.
- Compte : identité vérifiée, déconnexion, demande explicite de réinitialisation de mot
  de passe adressée au compte courant (désactivée dans l’aperçu).
- Suivi de l’acompte indicatif de 30 % et solde 70 % : uniquement registre Stripe sandbox,
  paiements réels désactivés ; états inconnus ou incohérents affichés comme tels.

L’intégration étend `connected.js` et charge `client-signature.js` et `client-signature.css`
dans `index.html`. Elle préserve le mode de démarrage et les migrations existantes.
Les dossiers, propositions et paiements du client sont filtrés selon son identifiant
authentifié en plus des politiques RLS existantes. Aucune nouvelle table ni permission
n’est nécessaire. Ne pas configurer le mode Supabase public du dépôt sans la procédure
de déploiement habituelle.

## Recette

```sh
node --test tests/*.test.js
node tests/phase4-browser.cjs
```

La recette Chromium utilise une API simulée et quatre largeurs (1440, 768, 390, 320 px).
La recette sur compte réel doit être faite séparément sur l’environnement Supabase de test.

## Hors périmètre

Paiements live, remboursements réels, contrats électroniques, pièces d’identité ou
permis, portail de dépôt de documents, SMS/email automatisés, fidélité et offres commerciales.
Ces éléments nécessitent règles métier, stockage protégé et validation distincte.
