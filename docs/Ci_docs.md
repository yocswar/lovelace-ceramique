# Documentation de la CI

Ce document décrit le workflow GitHub Actions défini dans [`.github/workflows/ci.yml`](../.github/workflows/ci.yml). Résumé dans le [README, section 12](../README.md#12-intégration-continue-ci).

## Vue d'ensemble

```text
        pull_request / push (dev, main)
                      |
     +----------------+-----------------+
     |                |                 |
     v                v                 v
secrets-scan       front-end          backend
 (gitleaks)     (image Docker,     (PHP + PostgreSQL)
                lint, tests,
                   build)
                      \                 /
                       +-------+-------+
                               |
                               v
                            docker
                     (build sans push)
```

Les trois premiers jobs s'exécutent **en parallèle**. Le job `docker` ne démarre que si `front-end` **et** `backend` ont réussi (`secrets-scan` n'est pas une condition).

| Job | Nom affiché dans GitHub | Rôle | Durée max |
| --- | ----------------------- | ---- | --------- |
| `secrets-scan` | Secrets (gitleaks) | Détecter les secrets dans le code et l'historique Git | 5 min |
| `front-end` | `front-end` (pas de `name:` défini) | Construire l'image frontend, puis lint, tests et build | 10 min |
| `backend` | Backend (PHP) | Valider Composer, vérifier la syntaxe PHP, lancer les tests avec PostgreSQL | 10 min |
| `docker` | Docker (build sans push) | Vérifier que l'image Docker du backend se construit, sans la publier | 15 min |

## Versions utilisées

| Élément | Version | Où elle est définie |
| ------- | ------- | ------------------- |
| **Node.js** | **24** | `frontend/Dockerfile` (`node:24-alpine`). Le workflow n'utilise **pas** `actions/setup-node` : la CI teste donc avec le même Node que le développement. |
| PHP | 8.5 | `php-version` de `shivammathur/setup-php` |
| PostgreSQL | 17 | `services.postgres.image` (identique au développement) |
| `actions/checkout` | `v7` | tous les jobs |
| `gitleaks/gitleaks-action` | `v3` | `secrets-scan` |
| `shivammathur/setup-php` | `v2` | `backend` |
| `actions/cache` | `v5` | `backend` |
| `docker/setup-buildx-action` | `v4` | `docker` |
| `docker/build-push-action` | `v7` | `docker` |

**Règles de cohérence :**

- Node n'est défini qu'à **un seul endroit** : `frontend/Dockerfile`. Pour changer de version, modifier uniquement l'image de base ; la CI et Docker Compose suivent.
- Si `actions/setup-node` est un jour réintroduit (par exemple pour un cache npm hors Docker), utiliser `actions/setup-node@v7` avec `node-version: 24`, et non l'ancienne combinaison `setup-node@v4` + Node 22.
- Lors d'une montée de version d'une action, vérifier sur sa page GitHub que le tag existe et lire ses notes de version.

## Déclencheurs

```yaml
on:
  pull_request:
    branches: [dev, main]
  push:
    branches: [dev, main]
```

- **`pull_request`** : à l'ouverture d'une PR **vers** `dev` ou `main`, puis à chaque nouveau commit poussé. C'est ce qui permet de bloquer une fusion si la CI est rouge.
- **`push`** : après une fusion (ou un push direct) sur `dev` ou `main`, pour vérifier que la branche cible reste saine.

## Réglages globaux

```yaml
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read
```

| Réglage | Effet |
| ------- | ----- |
| `concurrency.group` | Une PR ou une branche = un groupe d'exécutions. |
| `cancel-in-progress: true` | Un nouveau push sur la même PR annule le run devenu obsolète (économie de minutes de CI). |
| `permissions: contents: read` | Moindre privilège : le `GITHUB_TOKEN` n'a qu'un accès en lecture au dépôt. |

## Job `secrets-scan` — gitleaks

```yaml
steps:
  - uses: actions/checkout@v7
    with:
      fetch-depth: 0
  - uses: gitleaks/gitleaks-action@v3
    env:
      GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      GITLEAKS_LICENSE: ${{ secrets.GITLEAKS_LICENSE }}
      GITLEAKS_ENABLE_COMMENTS: "false"
```

| Élément | Explication |
| ------- | ----------- |
| `fetch-depth: 0` | Récupère **tout l'historique** Git (par défaut, seul le dernier commit est cloné), pour que gitleaks analyse aussi les anciens commits. |
| `gitleaks-action` | Cherche des motifs de secrets (clés d'API, tokens, mots de passe, clés privées). Le job échoue si un secret est détecté. |
| `GITHUB_TOKEN` | Fourni automatiquement par GitHub (liste des commits d'une PR). Rien à créer. |
| `GITLEAKS_LICENSE` | Clé de licence gitleaks, exigée pour les dépôts appartenant à une **organisation** GitHub. Inutile sur un dépôt personnel ; si le secret n'existe pas, la variable est simplement vide. |
| `GITLEAKS_ENABLE_COMMENTS: "false"` | Désactive les commentaires automatiques de l'action sur les PR. |

> Un secret commité puis supprimé reste visible dans l'historique et sera détecté. S'il s'agit d'un vrai secret, il faut le **révoquer et le régénérer**, pas seulement le retirer du code.

## Job `front-end` — image Docker, lint, tests et build

Ce job n'installe pas Node sur le runner : toutes les commandes npm s'exécutent **dans l'image** `lovelace-frontend:dev`, construite depuis `frontend/Dockerfile` (Node 24, dépendances installées avec `npm ci --include=dev`).

```yaml
steps:
  - name: Récupère le code
    uses: actions/checkout@v7
  - name: Construire l'image Docker frontend
    run: docker build -t lovelace-frontend:dev ./frontend
  - name: Linter
    run: docker run --rm lovelace-frontend:dev npm run lint
  - name: Tests
    if: success() || failure()
    run: docker run --rm lovelace-frontend:dev npm test -- --run
  - name: Build frontend
    run: docker run --rm lovelace-frontend:dev npm run build
```

| Étape | Explication |
| ----- | ----------- |
| Construire l'image | Construit l'image avec les dépendances de développement (lint, Vitest). Le contexte est `./frontend`. |
| Linter | Lance ESLint. Sans `--if-present` : le script `lint` doit exister dans `package.json`. |
| Tests | `if: success() \|\| failure()` : les tests s'exécutent **même si le lint a échoué**, ce qui donne les deux retours en un seul run (ils sont ignorés seulement si le run est annulé). `-- --run` lance Vitest **une seule fois**, sans mode surveillance. |
| Build frontend | Construit le frontend avec Vite ; détecte les erreurs d'import ou de compilation. Ignoré si une étape précédente a échoué. |

## Job `backend` — PHP et PostgreSQL

Le job démarre un **conteneur de service** PostgreSQL à côté du runner, puis exécute les contrôles PHP depuis `backend/` (`defaults.run.working-directory`).

```yaml
services:
  postgres:
    image: postgres:17
    env:
      POSTGRES_USER: usertest
      POSTGRES_PASSWORD: pwdtest
      POSTGRES_DB: test
    ports: ["5432:5432"]
    options: >-
      --health-cmd "pg_isready -U usertest -d test"
      --health-interval 5s
      --health-timeout 5s
      --health-retries 10
env:
  DB_HOST: localhost
  DB_PORT: 5432
  DB_NAME: test
  DB_USER: usertest
  DB_PASSWORD: pwdtest
```

| Élément | Explication |
| ------- | ----------- |
| `services.postgres` | PostgreSQL 17 avec une base `test` jetable, détruite à la fin du job. Identifiants fictifs, propres à la CI. |
| `ports: ["5432:5432"]` | Le job tourne directement sur le runner : l'hôte est `localhost` (et non `postgres` comme dans Docker Compose). |
| `options: --health-*` | Le job attend que PostgreSQL soit **healthy** (toutes les 5 s, 10 tentatives max). |
| `env: DB_*` | Variables lues par l'application PHP. Elles doivent rester **identiques** aux `POSTGRES_*` du service. |

```yaml
steps:
  - uses: actions/checkout@v7
  - uses: shivammathur/setup-php@v2
    with:
      php-version: "8.5"
      extensions: pdo, pdo_pgsql
      tools: composer
      coverage: none
  - name: Cache Composer
    uses: actions/cache@v5
    with:
      path: ~/.composer/cache
      key: composer-${{ hashFiles('backend/composer.lock') }}
      restore-keys: composer-
  - run: composer validate --strict
  - run: composer install --no-interaction --prefer-dist --no-progress
  - name: Syntaxe PHP
    run: find . -name "*.php" -not -path "./vendor/*" -print0 | xargs -0 -n1 php -l > /dev/null
  - run: composer test --if-present
```

| Étape | Explication |
| ----- | ----------- |
| `setup-php` | Installe PHP 8.5, les extensions `pdo` et `pdo_pgsql`, et Composer. |
| `coverage: none` | Ni Xdebug ni PCOV : CI plus rapide. La couverture se mesure en local (voir [README, section 11](../README.md#11-tests-et-couverture-du-backend)). |
| `actions/cache` | Cache des paquets Composer, clé basée sur le hash de `composer.lock` ; `restore-keys` permet de repartir d'un cache plus ancien. |
| `composer validate --strict` | Vérifie `composer.json` (avertissements traités comme des erreurs). |
| `composer install …` | Installation sans question, depuis les archives, sans barre de progression. |
| Syntaxe PHP | `php -l` sur chaque `.php` hors `vendor/` ; `-print0` / `-0` gèrent les espaces dans les noms ; seules les erreurs s'affichent. |
| `composer test --if-present` | Lance PHPUnit via le script Composer `test`, s'il existe. |

## Job `docker` — build sans publication

```yaml
needs: [front-end, backend]
steps:
  - uses: actions/checkout@v7
  - uses: docker/setup-buildx-action@v4
  - uses: docker/build-push-action@v7
    with:
      push: false
      tags: lovelace-ceramique:ci
      cache-from: type=gha
      cache-to: type=gha,mode=max
```

| Élément | Explication |
| ------- | ----------- |
| `needs` | Attend la réussite de `front-end` et `backend` : inutile de construire une image si le code est déjà cassé. |
| `setup-buildx-action` | Active Buildx, nécessaire au cache avancé. |
| `push: false` | L'image est **construite mais jamais publiée** : on vérifie seulement que le `Dockerfile` fonctionne. |
| `cache-from` / `cache-to: type=gha` | Réutilise les couches Docker via le cache GitHub Actions ; `mode=max` cache aussi les stages intermédiaires. |

Sans `context` ni `file`, l'action construit le `Dockerfile` **à la racine** du dépôt. Sans `target`, c'est le **dernier stage** qui est produit : tant que `production` est le dernier stage, la CI construit l'image de production du backend PHP. L'image du frontend est construite dans le job `front-end`, pas ici.

## Reproduire la CI en local

| Job | Équivalent en local |
| --- | ------------------- |
| `secrets-scan` | `gitleaks detect --source . -v` (si gitleaks est installé) |
| `front-end` | `docker build -t lovelace-frontend:dev ./frontend`, puis `docker run --rm lovelace-frontend:dev npm run lint`, `… npm test -- --run` et `… npm run build` |
| `backend` | `./scripts/backend.sh test` et `docker compose exec php composer validate --strict` |
| `docker` | `docker build -t lovelace-ceramique:ci .` |

## Exiger la CI avant la fusion

Activer une **règle de protection de branche** sur `main` (et `dev`) : **Settings → Branches** (ou **Rules → Rulesets**), cocher **Require status checks to pass before merging**, puis sélectionner les quatre jobs. Les noms à choisir sont ceux **affichés** par GitHub :

`Secrets (gitleaks)`, `front-end`, `Backend (PHP)`, `Docker (build sans push)`

Cette règle complète l'approbation obligatoire décrite dans le [README, section 7](../README.md#7-contribution-et-conventions-git). Si le `name:` d'un job change, mettre à jour la règle.

## Points d'attention et pistes d'amélioration

- **Nom du job frontend** : il n'a pas de `name:`, GitHub affiche donc `front-end`. Pour un affichage homogène avec les autres jobs, ajouter par exemple `name: Frontend (lint + build)` — puis mettre à jour la protection de branche.
- **Cache Docker du frontend** : `docker build` dans `front-end` n'utilise pas de cache, donc `npm ci` est rejoué à chaque run. Piste : passer par `docker/build-push-action` avec `load: true` et `type=gha`.
- **Dépendance du job `docker`** : `secrets-scan` n'est pas dans `needs`. Ajouter `secrets-scan` si l'on veut bloquer le build quand un secret est détecté.
- **Tables de la base de test** : `docs/MPD.sql` n'est pas chargé. Si des tests PHP lisent ou écrivent en base, ajouter une étape qui applique ce schéma avant `composer test`.
- **`JWT_SECRET`** : non défini dans le job `backend`. Si des tests utilisent l'authentification, ajouter une valeur factice d'au moins 43 caractères dans `env` (jamais le secret réel).
- **Cache Composer** : sur les runners Ubuntu, Composer peut utiliser `~/.cache/composer`. Si le cache n'est jamais restauré, récupérer le chemin réel avec `composer config cache-files-dir`.
- **Branches surveillées** : le workflow cible `dev` et `main`, alors que le [README, section 7](../README.md#7-contribution-et-conventions-git) ne décrit que `main`. Confirmer l'usage de `dev` dans l'équipe et aligner la documentation.
- **Épinglage des actions** : les actions sont fixées sur un tag majeur. Pour plus de sécurité, on peut les épingler sur un hash de commit.

## Ajouter ou modifier une étape

1. Créer une branche `chore/ci-...` (voir [nommage des branches](../README.md#nommage-des-branches)).
2. Modifier `.github/workflows/ci.yml`.
3. Ouvrir une pull request : le workflow modifié s'exécute sur la PR, ce qui permet de le tester avant fusion.
4. Si le nom d'un job change, mettre à jour les vérifications requises dans la protection de branche.
