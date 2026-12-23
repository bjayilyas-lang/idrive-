# Déploiement

Mettre le contenu de ce dossier à la racine du dépôt GitHub. `index.html` doit être à la racine.

GitHub Pages : activer Pages sur la branche principale.
Vercel : importer le dépôt, framework preset `Other`, aucun build command.

## Backend facultatif (V5 phase 2)

La configuration livrée reste en mode démo. Pour activer Supabase sur une
branche de prévisualisation, suivre [docs/SUPABASE.md](docs/SUPABASE.md).
Aucune migration n'est appliquée automatiquement lors d'un déploiement Vercel
ou GitHub Pages. Ne jamais placer une clé privée dans `config.js`.
