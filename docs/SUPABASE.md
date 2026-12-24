# iDrive V5 — activation Supabase (phase 2)

## État livré

Le dépôt est livré en **mode démo par défaut**. La phase 1 conserve ses pages, ses
données locales et ses 14 tests. Le mode connecté réutilise la feuille de style,
les règles de dates et le principe des étapes de réservation, mais possède ses
propres vues alimentées exclusivement par Supabase : authentification, catalogue,
comparaison, favoris, réservations, planning et gestion de la flotte.

Aucun projet distant n'est créé ou modifié par ce dépôt. Aucun identifiant réel,
secret ou compte administrateur n'est fourni. Tester d'abord dans un projet
de développement isolé.

## 1. Créer/configurer un projet de développement

Dans le tableau de bord Supabase, créer ou choisir un projet de test et conserver
son URL et sa clé **publishable** (`sb_publishable_…`). Pour un nouveau projet,
choisir une région adaptée à vos utilisateurs et aux besoins de traitement des
données. Le navigateur n'a jamais besoin d'une clé `sb_secret_` ou
`service_role` : ces clés contournent les protections RLS.

Dans Authentication :
- Activer le fournisseur email/mot de passe et **Confirm email**.
- Définir au moins 12 caractères pour le mot de passe ; envisager la protection
  des mots de passe compromis et les limites/debits de connexion selon le plan.
- Configurer le Site URL et les Redirect URLs : autoriser uniquement l'origine
  et le chemin exact de l'environnement de test (par exemple
  `http://localhost:8000/` et `http://localhost:8000/index.html`).
- Pour le lien de confirmation/récupération en production, enregistrer
  explicitement les URLs Vercel réelles. Configurer un expéditeur SMTP
  approprié avant toute utilisation commerciale.
- Vérifier les réglages de session et effectuer une recette de confirmation
  email/récupération de mot de passe.

Le mode connecté utilise Supabase Auth avec PKCE ; il n'accepte qu'une identité
vérifiée par `getUser()` et un profil protégé par RLS.

## 2. Installer le schéma

Dans SQL Editor du **projet de développement**, exécuter une seule fois, dans cet ordre :

1. [`supabase/migrations/20261223000100_idrive_phase2.sql`](../supabase/migrations/20261223000100_idrive_phase2.sql).
2. [`supabase/migrations/20261224000100_fleet_photos.sql`](../supabase/migrations/20261224000100_fleet_photos.sql).

Si la première migration est déjà installée, appliquer uniquement la seconde. Celle-ci ajoute les URLs des photos et sources ainsi que le mode sur devis, sans modifier l’historique des réservations.

La migration est transactionnelle et suppose un projet neuf (ou un schéma
vierge sans tables iDrive homonymes). Pour un projet existant, inspecter et
sauvegarder le schéma avant toute adaptation. En environnement CLI, initialiser
la configuration du projet et appliquer la migration suivant les pratiques
de versionnement Supabase ; ne pas lancer de reset sur un projet distant.

### Modèle de données

| Relation | Utilité | Accès navigateur |
|---|---|---|
| `auth.users` | Identités et sessions gérées par Supabase | Via Supabase Auth uniquement |
| `profiles` | Nom affiché et rôle contrôlé par la base | Son profil ; admin peut lire les profils |
| `vehicles` | Une ligne par unité physique, tarif en centimes | Lecture des actifs et des véhicules réservés ; ajout/édition admin uniquement |
| `reservations` | Client, véhicule, dates, options, état et prix enregistré | Ses réservations ; admin peut lire toutes ; écriture via RPC uniquement |
| `favorites` | Favoris synchronisés par compte | Lire/ajouter/retirer uniquement ses favoris |

Le compte est créé avec le rôle `client` par un trigger. Ni les métadonnées
éditables, ni une valeur de localStorage, ni le choix d'un onglet de connexion
ne permettent de devenir admin. L'interface masque les routes non autorisées,
mais **PostgreSQL est l'autorité**.

- `available_vehicle_ids` retourne uniquement les identifiants disponibles.
- `create_reservation` déduit le propriétaire de `auth.uid()`, calcule le prix
  en centimes, verrouille l'unité, enregistre une demande `pending` et utilise
  une clé de requête par utilisateur pour éviter les doublons en cas de retry.
- Une contrainte d'exclusion GiST interdit deux périodes actives qui se
  chevauchent, même lors de requêtes concurrentes. Le jour du retour est exclu.
- `review_reservation` autorise les transitions de statut : l'admin valide ou
  annule ; le client peut annuler uniquement une demande en attente qui lui appartient.
- Les rôles `anon` et `authenticated` ne disposent d'aucune écriture directe
  sur `reservations` et `profiles`. Les fonctions sensibles ont des grants
  explicites, un search_path vide et des contrôles d'identité.

### Parc de démonstration facultatif

Le schéma ne contient initialement **aucun véhicule**. Sur un projet de test
uniquement, exécuter [`supabase/seed.sql`](../supabase/seed.sql) pour retrouver
38 fiches de référence du catalogue Breizh Car Location, avec photos externes individuelles. Cette graine est réexécutable, archive seulement les ID connus de l’ancienne graine et ne contient ni clients ni réservations fictifs. Voir [FLOTTE.md](FLOTTE.md).

**Ne pas appliquer cette graine à un parc commercial sans validation.** Pour
la production, ajouter les unités réelles via l'administration ; une ligne
correspond à un véhicule que l'on peut réserver individuellement.

## 3. Activer le mode connecté sur une branche de test

Dans `config.js`, remplacer uniquement les champs publics :

```js
window.IDRIVE_CONFIG = Object.freeze({
  mode: 'supabase',
  supabaseUrl: 'https://VOTRE-REFERENCE.supabase.co',
  publishableKey: 'sb_publishable_VOTRE_CLE_PUBLIQUE'
});
```

Ne pas copier de clé secrète, de mot de passe, de token de session ou de
chaîne de connexion PostgreSQL dans GitHub, le navigateur ou un message.
Si le SDK, le projet ou le profil est indisponible, le mode connecté échoue
sans basculer vers les comptes démo. Le SDK v2 est chargé à la version épinglée
dans `boot.js`. Pour une production exigeante, vérifier et auto-héberger
l'artefact, établir une CSP adaptée au domaine Supabase et vérifier les
dépendances lors du déploiement.

Lancer : `python3 -m http.server 8000` puis ouvrir `http://localhost:8000/`.
Pour une prévisualisation Vercel, conserver une branche de test distincte et
autoriser son URL de redirection exacte.

## 4. Désigner le premier administrateur

1. Créer le compte normalement via le formulaire et confirmer son email.
2. Un opérateur autorisé du projet vérifie l'UUID et l'adresse email dans
   Authentication → Users.
3. Depuis SQL Editor, en tant que propriétaire du projet, exécuter la commande
   suivante **uniquement** pour le compte explicitement autorisé :

```sql
-- Remplacer l'UUID par l'UUID vérifié du compte autorisé.
update public.profiles
set role = 'admin'
where id = '00000000-0000-0000-0000-000000000000'
  and exists (
    select 1 from auth.users u
    where u.id = profiles.id and u.email_confirmed_at is not null
  )
returning id, role;
```

L'UUID nul est un emplacement à remplacer, pas un compte. Aucun client ne
peut lancer cette mise à jour par la Data API. Se reconnecter pour actualiser
les droits. Pour retirer l'accès, l'opérateur repasse explicitement le rôle
à `client`.

## 5. Recette obligatoire avant fusion/activation commerciale

```sh
node --check app.js
node --check backend.js
node --check connected.js
node --check boot.js
node --test tests/*.test.js
```

Les tests Node comprennent les 14 tests de la phase 1 et des tests de
l'adaptateur/du mode connecté avec un service simulé. Ils ne constituent pas
une preuve que la migration fonctionne sur une vraie instance PostgreSQL.

Dans un projet **jetable/de test** contenant les deux migrations, exécuter
[`tests/sql/phase2_assertions.sql`](../tests/sql/phase2_assertions.sql) en tant
que postgres. Le script crée des identités et véhicules de test dans une
transaction puis effectue un rollback. Il doit passer sans erreur ; en cas
d'erreur, vérifier que la transaction est annulée. Les politiques sont
testées avec des identités JWT simulées, et non par un contournement du client.

Puis réaliser des tests navigateur réels avec deux comptes clients et un
administrateur :
- inscription, email de vérification, login, reset, logout et restauration ;
- isolation des réservations/favoris (client A ne lit pas celles de B) ;
- impossible de modifier le rôle, tarif ou propriétaire depuis la Data API ;
- deux demandes simultanées pour les mêmes dates : une seule doit réussir ;
- prix serveur identique au tarif du véhicule et aux options ; réessai même
  UUID sans doublon ; sens des jours, changement d'heure, annulation ;
- synchronisation après actualisation sur deux appareils, desktop/mobile ;
- inspecter les Security Advisors Supabase et les journaux d'accès.

## Limites assumées

- Les demandes commencent en attente ; aucun paiement ni email transactionnel
  de réservation n'est traité. La confirmation est effectuée par un admin ;
  les règles commerciales, expiration des demandes et paiements relèvent
  de la phase 3.
- Les données sont partagées entre appareils via la base ; actualisation
  manuelle, après mutation et au retour au premier plan (hors édition en cours).
  Pas d'abonnement Realtime pour l'instant.
- Comparateur connecté limité à la session de navigation, favoris persistés.
  Les modules financiers, GPS, assistant IA et statistiques avancées restent
  dans le mode démo de la phase 1 et ne présentent pas de données fictives
  dans le mode connecté.
- Les données locales du prototype ne sont pas importées vers le backend.
  Ne pas saisir de documents de permis ou de paiement ; définir une politique
  de rétention/suppression et les processus de gestion de comptes avant lancement.
- La migration et les tests SQL doivent être validés sur un projet réel :
  PostgreSQL/Supabase et un navigateur exploitable ne sont pas fournis dans
  l'environnement de développement de cette modification.

## Références officielles

- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/database/functions
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/reference/javascript/auth-getuser
- https://supabase.com/docs/reference/javascript/auth-signup
- https://supabase.com/docs/reference/javascript/auth-onauthstatechange
