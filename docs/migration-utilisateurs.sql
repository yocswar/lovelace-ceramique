-- Mise à jour du schéma des utilisateurs sur une base existante.
-- Cette migration conserve les données et peut être relancée.

BEGIN;

-- Ajout de la colonne utilisée pour la suppression logique des utilisateurs.
ALTER TABLE utilisateur
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

COMMIT;