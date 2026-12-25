# Phase 7.1 — iDrive Business Center

## Démonstrations isolées

- Ouvrir `/preview-business` : onglets Vue financière, Encaissements, Charges, Facturation, Prévisions et Rapports. Les mouvements, factures et objectifs sont fictifs et modifiables en mémoire ; un rechargement réinitialise les données.
- Ouvrir `/preview-client-test` : identifiants **publics, fictifs, uniquement pour cet aperçu** : `client-test@example.invalid` / `iDriveDemo2026!`. Le client peut réserver un véhicule, puis ouvrir Paiements test, simuler la validation et simuler l'acompte de 30 %. Ni carte, ni appel Stripe, ni email, ni Supabase, ni journal Business Center ; pas d'authentification de production. Les données sont perdues au rechargement.
- Le compte administrateur et l'identité client réelle ne sont pas modifiés.

## Données, calculs et limites

Le Business Center ne lit **jamais** `test_payments` pour faire du chiffre d'affaires. Les mouvements réels ne deviennent visibles que lorsqu'un administrateur habilité rapproche un justificatif d'une opération déjà réalisée (virement, espèces, carte hors sandbox ou autre). Aucune entrée automatique née d'une réservation, d'une facture ou d'un simulation : aucun accès bancaire ou Stripe live. Les références uniques doivent représenter les lignes du justificatif (pas de coordonnées de paiement ou de numéro de carte).

- Encaissements bruts : acomptes et soldes encaissés déclarés. Nets = bruts moins remboursements de location datés du mois. La règle existante de 30 % (arrondi au centime) et 70 % borne les imputations au dossier. Un remboursement est un mouvement distinct relié à son original, cumul limité au reçu d'origine. Le statut de réservation n'est pas modifié ; une réservation annulée reste dans l'historique financier.
- Cautions : reçues et restituées à part, jamais incluses dans les recettes de location ou le solde de flux opérationnels. Le montant encore détenu est calculé jusqu'à la fin de la période sélectionnée. Une empreinte bancaire non débitée n'est pas un encaissement de caution.
- Charges : paiements effectivement réalisés déclarés (par catégorie), moins remboursements de dépenses. Les coûts engagés dans le registre Flotte sont affichés séparément et jamais additionnés aux flux. Enregistrer leur paiement une seule fois après contrôle du justificatif.
- Solde des flux = encaissements nets moins charges nettes ; ni bénéfice comptable ni solde du compte bancaire. Aucune TVA, comptabilisation d'amortissement, financement ou fiscalité inférés.
- Objectif = cible mensuelle des encaissements nets, modifiable par l'administration. Comparaison au mois précédent **complet** ; le mois courant est partiel.
- Prévision = reste à encaisser des locations actuellement confirmées dont les départs sont à venir dans les trois mois affichés (mois civil courant et deux suivants). Les départs déjà commencés sont présentés séparément. Ni paiement garanti, ni prédiction des réservations futures, ni date d'encaissement certaine.
- Facturation : registre de références externes des factures intégrales déjà émises (un dossier, une référence), montant dérivé de la réservation ; récapitulatif préparatoire imprimable, explicitement non fiscal. La production de factures fiscales définitives, numérotation officielle, TVA, avoirs et signature nécessiteront les informations de la société, sa situation fiscale et l'outil de facturation validé. Ce module ne délivre pas de facture réglementaire ni de reçu bancaire.
- Rapports : chaque mois calculé automatiquement depuis les enregistrements à l'ouverture et à l'actualisation. Sélection de mois antérieurs, export rapport CSV, journal CSV (colonnes entrées/sorties), références factures CSV, impression / sauvegarde PDF. Pas d'envoi périodique ni d'instantané planifié côté serveur. Les CSV sont des exports préparatoires et non un FEC réglementaire ; champs textuels neutralisés contre l'injection de formules. Les corrections tardives sont reflétées à la prochaine actualisation, pas de clôture comptable automatique.

## Activation Supabase

Migration additive `20261226000100_business_center.sql`. Appliquer et tester dans le projet de recette **avant** activation commerciale. RLS lecture admin seulement, pas d'écriture directe. RPC admin à identifiant stable + vérifications des montants, dates, références, allocations, remboursements et concurrence. Journal append-only ; enregistrer un remboursement réel distinct pour un versement remboursé. Une erreur de saisie qui ne correspond pas à un mouvement réel nécessite une procédure administrative de correction/audit (ne pas inventer un remboursement). Objectifs avec comparaison optimiste de la valeur antérieure. Le navigateur n'active aucun paiement ni ne contacte aucune banque. Aucun identifiant réel dans le dépôt. En mode connecté, si la migration n'est pas appliquée, le Business Center indique « indisponible » plutôt que des chiffres à zéro.

## Tests

`node --test tests/*.test.js` ; CI PostgreSQL isolé avec `tests/sql/business_center_assertions.sql` ; Chromium quatre largeurs pour le Business Center, deux pour le compte client. Les données dans les scripts sont fictives. Les tests de recette ne prouvent pas la mise en service d'un projet réel.
