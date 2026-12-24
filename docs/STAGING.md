# Recette iDrive V5 — Supabase test (24 décembre 2026)

**Branche de recette uniquement. Ne pas fusionner cette configuration vers main ni la déployer en production.**
Les 38 fiches représentent un catalogue de référence externe et ne constituent pas une flotte commerciale vérifiée.

## Projet et vérifications effectuées
- Projet séparé `idrive-v5-test`, région EU Frankfurt. Seuls son URL et sa clé publishable sont utilisés dans le fichier de configuration ; aucune clé privilégiée ni mot de passe n'est commité.
- Les deux scripts de `supabase/migrations/` ont été exécutés dans le SQL Editor, dans l'ordre, et ont réussi. L'application a été faite manuellement : ne pas relancer ces migrations ni faire un reset ; vérifier/réconcilier l'historique CLI avant une future utilisation de la CLI.
- `supabase/seed.sql` appliqué dans ce projet de test uniquement.
- Contrôle SQL après `tests/sql/phase2_assertions.sql` : 38 véhicules actifs, 38 URLs photo, 1 offre sur devis, 0 réservation, 0 profil, 4 tables iDrive avec RLS activée. Résultat des assertions : OK (isolation, rôles, tarifs, disponibilité, états, idempotence). Les identités et véhicules temporaires ont été annulés par la transaction de test.
- Auth email actif, confirmation email obligatoire, login anonyme désactivé. Configuration enregistrée pour une longueur minimale de 12 caractères et le renouvellement sécurisé du mot de passe. Site URL : `http://localhost:8000/` ; redirections exactes : cette URL et `http://localhost:8000/index.html`.
- Security Advisor : 0 erreur, 5 avertissements au moment de la vérification. Trois concernent les RPC authentifiées SECURITY DEFINER prévues par le schéma (contrôles explicites d'identité/autorisation, testés par le script SQL). Les deux autres concernent `public.rls_auto_enable()`, fonction de la protection RLS automatique du projet ; examiner ces avertissements avant mise en production, sans désactiver la protection automatique.

- Vercel a automatiquement créé une prévisualisation de la branche et le statut GitHub est `success`. La [prévisualisation de test](https://idrive-git-idrive-v5-supabase-test-activation-ilyas-392a.vercel.app/) est protégée par une connexion Vercel. Son URL racine HTTPS exacte a été ajoutée aux redirections Supabase ; aucune redirection générique. Le Site URL reste local pour la recette locale. L'écran iDrive n'a pas encore pu être vérifié derrière cette protection.
- 31 tests Node locaux réussis sur les sources de la PR #3 (les modifications de cette branche ne changent que la configuration et la documentation).

## Recette fonctionnelle à faire
1. Récupérer cette branche et lancer `python3 -m http.server 8000` à la racine ; ouvrir `http://localhost:8000/`. Ne pas ouvrir directement un fichier local.
2. Effectuer l'inscription avec un compte de test contrôlé, confirmer le lien email et se reconnecter. Le fournisseur d'email par défaut de Supabase peut être limité : valider la livraison ; prévoir un SMTP adapté avant ouverture commerciale.
3. Vérifier catalogue, photos réellement affichées, favoris, nouvelle réservation et annulation. Faire une recette d'isolation avec deux clients, puis nommer un administrateur uniquement après vérification de son identité et autorisation explicite, selon [SUPABASE.md](SUPABASE.md).
4. Vérifier la réinitialisation de mot de passe, les erreurs réseau, le rechargement et l'affichage mobile. Les tests SQL et Node ne remplacent pas cette recette navigateur de bout en bout.
5. Pour une prévisualisation distante, configurer uniquement une URL de confiance exacte, sans remplacer la configuration de production ni exposer le catalogue test comme flotte réelle.
6. Avant exploitation : vérifier les droits d'usage des photos et les disponibilités/tarifs, traiter les avertissements de sécurité, mettre en place une stratégie de sauvegarde et de gestion des comptes, et approuver un plan de déploiement distinct.

La branche principale reste en mode démo.
