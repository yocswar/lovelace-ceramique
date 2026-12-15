-- Mise à jour du schéma des commandes sur une base existante.
-- Cette migration conserve les données et peut être relancée.

BEGIN;

-- Ajout du statut intermédiaire avant la finalisation.
ALTER TYPE statut_commande
ADD VALUE IF NOT EXISTS 'a_finaliser' BEFORE 'terminee';

-- Ajout de la colonne utilisée pour la suppression logique des tickets.
ALTER TABLE commande_ticket
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

COMMIT;