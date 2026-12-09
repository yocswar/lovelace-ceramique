#!/bin/sh

set -eu

# Vérifier que le mot de passe du compte applicatif de la base de donnée est défini.
: "${APP_DB_PASSWORD:?APP_DB_PASSWORD doit être défini}"

# Création du compte applicatif et attribution de ses droits.
echo "Création du compte applicatif..."

psql \
    -v ON_ERROR_STOP=1 \
    -U "$POSTGRES_USER" \
    -d "$POSTGRES_DB" \
    -v app_db_password="$APP_DB_PASSWORD" <<'SQL'


CREATE USER lovelace_app
WITH PASSWORD :'app_db_password';

GRANT CONNECT ON DATABASE lovelace
TO lovelace_app;

GRANT SELECT, INSERT, UPDATE, DELETE
ON ALL TABLES IN SCHEMA public
TO lovelace_app;

GRANT USAGE ON SCHEMA public
TO lovelace_app;

GRANT USAGE, SELECT
ON ALL SEQUENCES IN SCHEMA public
TO lovelace_app;

SQL

# Chargement facultatif des données de démonstration.

if [ "${POSTGRES_SEED_DEMO:-false}" = "true" ]; then
    echo "Chargement des données de démonstration..."

    psql \
        -v ON_ERROR_STOP=1 \
        -U "$POSTGRES_USER" \
        -d "$POSTGRES_DB" \
        -f /tmp/seed.sql
else
    echo "Chargement des données de démonstration désactivé."
fi