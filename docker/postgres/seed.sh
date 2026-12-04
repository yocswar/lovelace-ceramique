#!/bin/sh

set -eu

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