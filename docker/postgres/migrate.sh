#!/bin/sh
set -eu

DIR="${MIGRATIONS_DIR:-/migrations}"

ts()  { date '+%Y-%m-%d %H:%M:%S'; }
log() { printf '%s [migrate] %s\n' "$(ts)" "$*"; }
err() { printf '%s [migrate] ERREUR : %s\n' "$(ts)" "$*" >&2; }

# Toute sortie en erreur (y compris hors boucle) est tracée
trap 'rc=$?; if [ "$rc" -ne 0 ]; then err "Migration interrompue (code $rc)"; fi' EXIT

# "012_add_users.sql" -> 12
num_of() { basename "$1" | sed -E 's/^0*([0-9]+)_.*/\1/'; }

log "Démarrage (dossier : $DIR)"

# Création de la table de suivi au premier passage
exists=$(psql -tAq -c "SELECT to_regclass('public.system') IS NOT NULL")
if [ "$exists" = "f" ]; then
    baseline="${MIGRATE_BASELINE:-0}"
    if [ "$baseline" = "latest" ]; then
        baseline=0
        for f in "$DIR"/*.sql; do
            [ -e "$f" ] || continue
            n=$(num_of "$f")
            if [ "$n" -gt "$baseline" ]; then baseline=$n; fi
        done
    fi
    log "Table system absente, création (baseline = $baseline)"
    psql -v ON_ERROR_STOP=1 -q -v b="$baseline" <<'SQL'
CREATE TABLE public.system (
    id             INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    last_migration INT NOT NULL DEFAULT 0,
    last_script    TEXT,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.system (id, last_migration) VALUES (1, :b);
SQL
fi

last=$(psql -tAq -c "SELECT last_migration FROM public.system WHERE id = 1")
log "Dernière migration appliquée : $last"

applied=0
skipped=0
out=$(mktemp)

for f in "$DIR"/*.sql; do
    [ -e "$f" ] || continue
    name=$(basename "$f")
    num=$(num_of "$f")

    if [ "$num" -le "$last" ]; then
        skipped=$((skipped + 1))
        continue
    fi

    log "-> Application de $name ..."
    start=$(date +%s)

    # Script + mise à jour de system dans UNE transaction :
    # en cas d'échec, rien n'est enregistré et le script sera rejoué.
    if psql -v ON_ERROR_STOP=1 --single-transaction -q \
        -f "$f" \
        -c "UPDATE public.system SET last_migration = $num, last_script = '$name', updated_at = now() WHERE id = 1" \
        >"$out" 2>&1; then

        duration=$(( $(date +%s) - start ))
        # Affiche les NOTICE / sorties éventuelles du script
        if [ -s "$out" ]; then sed 's/^/     | /' "$out"; fi
        log "   OK : $name appliqué en ${duration}s"
        applied=$((applied + 1))
    else
        rc=$?
        err "$name a échoué (psql code $rc). Transaction annulée, rien n'a été enregistré."
        sed 's/^/     | /' "$out" >&2
        err "Dernière migration valide : $last. Corrige $name puis relance 'docker compose up'."
        rm -f "$out"
        exit 1
    fi
    last=$num
done

rm -f "$out"
log "Terminé : $applied appliquée(s), $skipped déjà passée(s). Base à jour (version $last)."