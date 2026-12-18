-- ============================================================
-- Migration 004 — Historique des commandes
-- Ajoute date_finalisation pour tracker le moment où une
-- commande atteint un statut terminal (terminee / livree).
-- Idempotent : relançable sans erreur.
-- ============================================================


ALTER TABLE commande
    ADD COLUMN IF NOT EXISTS date_finalisation TIMESTAMPTZ;

