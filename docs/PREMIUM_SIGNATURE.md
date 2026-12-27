# iDrive Premium Signature

Refonte visuelle de l'espace public, sans migration SQL ni changement des règles de réservation.

- Palette obsidienne/champagne et mode clair ivoire, titres éditoriaux, navigation et contrôles harmonisés.
- Accueil cinématique intégré : quatre scènes existantes, défilement automatique et contrôle manuel, respect de la préférence de réduction des animations.
- Sélection de trois modèles réels du catalogue actif (RS6, Huracán, M4 lorsque disponibles), accès Match/Experience, showroom photo multi-angles et catégories.
- Catalogue filtrable, comparateur, fiche véhicule, réservation et devis existants ; les tarifs, notices de référence, disponibilité serveur et acompte de 30 % ne changent pas.
- La photographie multi-angles conserve ses limites documentées : elle ne constitue pas un modèle 3D ni une disponibilité réelle.
- Aperçu isolé `/preview-premium` sans Supabase, Stripe ni écritures. Les pages privées conservent leurs modules.
- Recette : `node --test tests/*.test.js`, puis `node tests/premium-signature-browser.cjs` avec Chromium Playwright installé. Parcours aux largeurs 1440, 768, 390 et 320 px.
