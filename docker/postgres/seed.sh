#!/bin/sh

set -eu

# Vérifier que les identifiants du compte applicatif sont définis.
: "${APP_DB_USER:?APP_DB_USER doit être défini}"
: "${APP_DB_PASSWORD:?APP_DB_PASSWORD doit être défini}"

# Exécuter init.sql en lui transmettant les identifiants applicatifs.
echo "Initialisation de la base et création du compte applicatif..."

psql \
    -v ON_ERROR_STOP=1 \
    -U "$POSTGRES_USER" \
    -d "$POSTGRES_DB" \
    -v app_db_user="$APP_DB_USER" \
    -v app_db_password="$APP_DB_PASSWORD" \
    -v db_name="$POSTGRES_DB" \
    -f /tmp/init.sql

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