#!/bin/sh

set -eu

# Exécution depuis la racine du projet
cd "$(dirname "$0")/.."

# Identifiants de l'utilisateur local
HOST_UID="$(id -u)"
HOST_GID="$(id -g)"

# Exécution de Composer sans privilèges root
run_composer() {
    docker compose exec \
        --user "${HOST_UID}:${HOST_GID}" \
        -e "COMPOSER_HOME=/tmp/composer-${HOST_UID}" \
        php composer "$@"
}

# Gestion des commandes disponibles
case "${1:-help}" in
    test)
        run_composer test
        ;;

    coverage)
        run_composer test:coverage
        ;;

    help|-h|--help)
        printf '%s\n' \
            "Commandes disponibles :" \
            "  test      Exécuter les tests PHP" \
            "  coverage  Générer les rapports de couverture" \
            "  help      Afficher cette aide"
        ;;

    *)
        printf 'Commande inconnue : %s\n' "$1" >&2
        exit 1
        ;;
esac