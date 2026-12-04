# Lovelace Céramique

Application web SaaS pour artisans potiers et céramistes — projet collectif Ada Tech School (CDA).

**Nom de l'application :** PotterPilot. « Lovelace Céramique » désigne actuellement le projet.

## Sommaire

1. [Contexte et objectifs](#1-contexte-et-objectifs)
2. [Profils et droits envisagés](#2-profils-et-droits-envisagés)
3. [Fonctionnalités prévues pour la V1](#3-fonctionnalités-prévues-pour-la-v1)
4. [Environnement technique](#4-environnement-technique)
5. [Installation et démarrage](#5-installation-et-démarrage)
6. [API — Healthcheck](#6-api--healthcheck)
7. [Contribution et conventions Git](#7-contribution-et-conventions-git)
8. [Outils et organisation du travail](#8-outils-et-organisation-du-travail)
9. [ADR — Décisions d'architecture](#9-adr--décisions-darchitecture)
10. [Tests automatisés du frontend](#10-tests-automatisés-du-frontend)
11. [Tests et couverture du backend](#11-tests-et-couverture-du-backend)
12. [Intégration continue (CI)](#12-intégration-continue-ci)

## 1. Contexte et objectifs

L'application facilite le suivi de la production dans les petits ateliers de céramique : **façonnage → séchage → engobage/peinture → émaillage → cuisson → contrôle qualité**. Elle indique l'étape de chaque objet, les échéances (ex. 24 h de séchage), les tâches attribuées et les pertes (casse, fissure, craquelage) pour respecter les délais.

- **Cible :** les céramistes qui fabriquent plusieurs objets par jour et suivent plusieurs productions en parallèle.
- **Problème :** chaque matin, Claire, céramiste et fondatrice d'un atelier, perd du temps à retrouver l'avancement des pièces, ce qui provoque des retards et réduit la satisfaction des clients.
- **Contraintes non négociables :** coût maîtrisé (budget limité) et simplicité d'usage au quotidien.

## 2. Profils et droits envisagés

| Profil | Responsabilités prévues |
| ------ | ----------------------- |
| **Administrateur** | Créer, supprimer et configurer les étapes, définir les échéances, déplacer les objets, ajouter des membres et attribuer des rôles ; dispose aussi des droits de contribution. |
| **Contributeur** | Créer, attribuer et valider des tâches, faire progresser les objets dans le workflow, selon les droits retenus. |

> Les permissions exactes seront précisées avant l'implémentation de l'authentification et de l'autorisation.

## 3. Fonctionnalités prévues pour la V1

- Authentification (organisation, puis individuelle), page de connexion, gestion des mots de passe.
- Gestion des rôles et des droits.
- Création et gestion des étapes de production (droits Admin).
- Création, liste et attribution des tâches.
- Suivi des délais de fabrication, séchage et cuisson, pour une pièce ou un volume.
- Suivi des pertes par étape (casse, fissure, craquelage…).

> Priorisation détaillée (MoSCoW) : [docs/MOSCOW.md](docs/MOSCOW.md).

## 4. Environnement technique

| Couche | Technologies |
| ------ | ------------ |
| Frontend | React, Vite, JavaScript (JSX), CSS, ESLint — Node 24 (image Docker) |
| Tests frontend | Vitest, React Testing Library, jsdom, jest-dom, user-event |
| Backend | PHP 8.5, PHP-FPM, PDO PostgreSQL, API HTTP/JSON |
| Tests backend | PHPUnit, Xdebug (couverture), Shell POSIX, Composer |
| Base de données | PostgreSQL 17, pgAdmin 4 |
| Infrastructure | Docker Compose, Nginx |
| CI | GitHub Actions, gitleaks, Docker Buildx |
| Développement | Git, GitHub, Visual Studio Code |

### Architecture de développement

```text
Navigateur → React + Vite (:5173) → proxy Vite (/api → nginx:80)
           → Nginx (:8080) → PHP-FPM 8.5 → PostgreSQL 17
```

Docker exécute Node, Nginx, PHP, PostgreSQL et pgAdmin. Le proxy de `frontend/vite.config.js` redirige `/api` vers Nginx : les composants appellent donc `fetch('/api/healthcheck')` sans URL absolue.

### Dockerfile du backend (multi-stage)

| Stage | Contenu |
| ----- | ------- |
| `base` | Configuration PHP commune, extensions PostgreSQL, Composer |
| `development` | Base + Xdebug (désactivé par défaut) ; utilisé par Docker Compose |
| `production` | Dépendances de production uniquement (ni Xdebug, ni PHPUnit) |

```bash
docker build --target production -t potterpilot-php:production .
```

> Le frontend a son propre `frontend/Dockerfile` (image `lovelace-frontend:dev`, basée sur `node:24-alpine`).

## 5. Installation et démarrage

### Prérequis

- **Git** et un éditeur de code (ex. Visual Studio Code).
- **Docker** avec les plugins **Compose** et **Buildx**.
- **OpenSSL** (pour générer `JWT_SECRET`).
- Node.js et npm : **inutile en local**, ils sont fournis par l'image Docker du frontend.

```bash
git --version
docker --version
docker compose version
docker buildx version
openssl version
```

> `docker compose version` et `docker buildx version` doivent chacun renvoyer une version. Sinon, installer le plugin manquant (inclus dans Docker Desktop ; séparé avec Docker Engine sous Linux).

**Windows + WSL 2 :** démarrer Docker Desktop, activer l'intégration de la distribution dans **Settings → Resources → WSL Integration** et lancer les commandes depuis cet environnement.

### Étape 1 — Cloner le dépôt

```bash
git clone https://github.com/yocswar/lovelace-ceramique.git lovelace-ceramique
cd lovelace-ceramique
```

### Étape 2 — Configurer l'environnement

```bash
cp .env.example .env
```

**Ne jamais commiter `.env`.** Dans ce fichier, remplacer `a-remplir` par un `JWT_SECRET` aléatoire (≥ 32 octets, soit 43 caractères minimum en base64) :

```bash
openssl rand -base64 32
```

```dotenv
JWT_SECRET=<valeur-générée-par-la-commande>
```

> Chaque développeur génère **sa propre** valeur ; ne jamais réutiliser un exemple ni partager un secret réel.

### Étape 3 — Démarrer les services Docker

```bash
docker compose up -d --build
docker compose ps
```

| Service | Accès par défaut | Remarque |
| ------- | ---------------- | -------- |
| Frontend React | http://localhost:5173 | Serveur Vite (développement) |
| Nginx / API PHP | http://localhost:8080 | Port publié par Docker |
| PHP-FPM | `php:9000` | Réseau Docker interne |
| PostgreSQL | `postgres:5432` | Hôte interne Docker |
| pgAdmin | http://localhost:5050 | Administration BDD |

Les ports dépendent du `.env`. Vérifier que PostgreSQL est **healthy**. Le service `frontend` construit `lovelace-frontend:dev` depuis `frontend/Dockerfile` (`node:24-alpine`) ; les dépendances sont installées avec `npm ci --include=dev` et Vite démarre avec le conteneur : aucun `npm install` ni `npm run dev` sur la machine hôte.

### Étape 4 — Générer l'autoloader PHP et vérifier le backend

Composer est déjà dans le conteneur PHP.

```bash
docker compose exec php composer install
docker compose exec php composer dump-autoload   # obligatoire avant le healthcheck, à refaire à chaque nouvelle classe
curl -i http://localhost:8080/api/healthcheck
```

Un `HTTP 200` avec `"status":"ok"` confirme que PHP exécute `SELECT 1` dans PostgreSQL.

### Étape 5 — Accéder à pgAdmin

Ouvrir http://localhost:5050. À la première ouverture, définir un **mot de passe maître** personnel (non fourni par le projet). Puis **Register → Server** :

| Champ | Valeur de développement |
| ----- | ----------------------- |
| Name | Lovelace |
| Host name/address | `postgres` (et non `localhost`, car pgAdmin tourne sous Docker) |
| Port | `5432` |
| Maintenance database / Username | `lovelace` |
| Password | `lovelace_dev` |

Ces valeurs doivent correspondre à celles du `.env`.

### Étape 6 — Créer les tables et alimenter la base

Depuis la racine du dépôt, services démarrés. Le 6.1 est **obligatoire**, le 6.2 (données de démo) recommandé.

```bash
# 6.1 — Tables
docker compose cp docs/MPD.sql postgres:/tmp/lovelace-ceramique-MPD.sql
docker compose exec postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /tmp/lovelace-ceramique-MPD.sql'

# 6.2 — Données de test (après 6.1)
docker compose cp docs/seed.sql postgres:/tmp/lovelace-ceramique-seed.sql
docker compose exec postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /tmp/lovelace-ceramique-seed.sql'
```

> Le nom du fichier doit être **identique** dans `cp` et dans `psql -f`. Avec `ON_ERROR_STOP=1`, le script s'arrête à la première erreur ; le rejouer peut échouer (données déjà présentes).

Vérification dans pgAdmin : **Databases → lovelace → Schemas → public → Tables**.

### Étape 7 — Tester l'inscription et la connexion

1. Vérifier le frontend : `docker compose ps frontend` (sinon `docker compose up -d frontend`).
2. Ouvrir http://localhost:5173, **créer un compte**, se **déconnecter**, puis se **reconnecter**.
3. Vérifier dans pgAdmin que l'utilisateur apparaît dans la table correspondante.

### Arrêter et redémarrer

- Arrêt : `docker compose down` — redémarrage : `docker compose up --build -d`.
- **Éviter `docker compose down -v`** : il supprime les volumes et donc les données PostgreSQL (il faudra rejouer l'étape 6).

### Dépannage rapide

| Problème | Vérification |
| -------- | ------------ |
| Docker introuvable dans WSL | Docker Desktop démarré et intégration WSL activée |
| `docker compose` / `buildx` inconnu | Installer le plugin manquant (voir [Prérequis](#prérequis)) |
| Frontend indisponible ou dépendances manquantes | `docker compose logs frontend`, puis `docker compose up -d --build frontend` |
| PostgreSQL indisponible | `docker compose ps` et `docker compose logs postgres` |
| Erreur PHP / Nginx | `docker compose logs php` et `docker compose logs nginx` |
| Classe PHP introuvable | `docker compose exec php composer dump-autoload` |
| Erreur d'authentification / JWT | `JWT_SECRET` renseigné (43 caractères min.), puis `docker compose up -d` |
| `psql` : fichier introuvable | Même nom dans `docker compose cp` et `psql -f` |
| Erreur de connexion dans React | Comparer `curl -i http://localhost:8080/api/healthcheck` et `curl -i http://localhost:5173/api/healthcheck` : si seule la seconde échoue, vérifier Vite et son proxy |

## 6. API — Healthcheck

`GET /api/healthcheck` — accès direct http://localhost:8080/api/healthcheck ou via Vite http://localhost:5173/api/healthcheck.

Exécute `SELECT 1` via PDO pour vérifier la connexion PostgreSQL.

```json
{
  "status": "ok",
  "database": "connected",
  "result": 1,
  "message": "Connexion PostgreSQL OK"
}
```

Échec du service : `503`. Route inconnue : `404`.

## 7. Contribution et conventions Git

- Partir d'un `main` à jour : `git switch main && git pull`, puis `git switch -c feature/ma-feature` (une branche par fonctionnalité ou correction).
- Ouvrir une **pull request** avant toute fusion vers `main` : **au moins une approbation** et **CI verte** ([section 12](#12-intégration-continue-ci)) sont requises.
- Utiliser [Conventional Commits](https://www.conventionalcommits.org/) : `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`.

### Nommage des branches

| Préfixe | Usage | Exemple |
| ------- | ----- | ------- |
| `feature/` | Nouvelle fonctionnalité | `feature/catalogue-pieces` |
| `fix/` | Correction de bug | `fix/validation-email` |
| `docs/` | Documentation | `docs/readme-installation` |
| `refactor/` | Restructuration du code | `refactor/separation-services` |
| `chore/` | Configuration, dépendances, outils | `chore/mise-a-jour-dependances` |

## 8. Outils et organisation du travail

**Outils :** Git, Docker Desktop, Visual Studio Code, outils d'IA (ChatGPT, Claude, GitHub Copilot, Qwen), Excalidraw (wireframes), Figma (prototypage).

**Rythme envisagé :** sprints de 1 à 2 semaines. Daily vers 16 h 15–16 h 30 après les cours ; sprint planning le jeudi et sprint review + rétrospective le mercredi, une semaine sur deux, après la spécialisation DevOps.

**Équipe :** Goundoba D (Scrum master), Esteban (Reviewer), Maxence Fournier, Victor et Emmanuel (Développeurs), Tom (Chef de projet).

## 9. ADR — Décisions d'architecture

Voir [docs/ADR.md](docs/ADR.md).

## 10. Tests automatisés du frontend

Les tests utilisent **Vitest** et **React Testing Library**, installés dans l'image `lovelace-frontend:dev` à sa construction.

| Outil | Rôle |
| ----- | ---- |
| [Vitest](https://vitest.dev/) | Définir et exécuter les tests, simuler des fonctions |
| [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) + `@testing-library/dom` | Monter les composants et interroger le DOM |
| `@testing-library/user-event` | Simuler clics, saisies, clavier |
| `@testing-library/jest-dom` | Assertions DOM (`toBeInTheDocument`…) |
| `jsdom` | DOM simulé, sans navigateur |

**Organisation :** `vite.config.js` configure Vitest (`environment: "jsdom"`), `src/tests/setup.js` charge jest-dom et nettoie le DOM après chaque test. Les tests sont placés à côté du code : `.test.js` (fonctions) et `.test.jsx` (composants), par exemple `src/components/TicketMenu/TicketMenu.test.jsx`.

Commandes (depuis la racine du dépôt, services démarrés) :

```bash
docker compose exec frontend npm test -- --run                      # une seule fois
docker compose exec frontend npm test                               # mode surveillance (q pour quitter)
docker compose exec frontend npm test -- --run TicketMenu.test.jsx  # un fichier précis

# Sans démarrer les services (comme en CI) : tests sur les fichiers intégrés à l'image
docker compose build frontend
docker run --rm lovelace-frontend:dev npm test -- --run
```

**Quand reconstruire l'image ?** `frontend/src` est monté dans le conteneur (`./frontend/src:/app/src`) : les modifications de code et de tests sont immédiates. Reconstruire (`docker compose up -d --build frontend`) après un changement de dépendance, de `vite.config.js`, `package.json`, `package-lock.json` ou `Dockerfile`, ou avant tout `docker run --rm` (sans volume).

**Bonnes pratiques :** tester les fonctions métier avec Vitest et les comportements avec Testing Library ; privilégier les scénarios utiles (affichage, formulaires, erreurs) ; simuler les dépendances externes ; versionner tests, `package.json` et `package-lock.json`, mais pas `node_modules/`.

## 11. Tests et couverture du backend

PHPUnit exécute les tests ; Xdebug mesure la couverture. Prérequis : services Docker démarrés et dépendances Composer installées dans le conteneur PHP.

Les commandes dépendent du système :

- **Windows** (PowerShell / CMD) : commandes `docker compose exec` directes.
- **macOS et Linux** (ou Windows avec WSL) : script `./scripts/backend.sh`, qui nécessite un shell POSIX.

### Windows

```bash
docker compose exec php composer install
docker compose exec php composer test
docker compose exec php composer test:coverage
```

### macOS et Linux

| Commande | Description |
| -------- | ----------- |
| `./scripts/backend.sh help` | Afficher les commandes disponibles |
| `./scripts/backend.sh test` | Exécuter les tests PHP |
| `./scripts/backend.sh coverage` | Tests + rapports de couverture (Xdebug activé pour cette exécution uniquement) |

Le script lance les commandes dans le conteneur avec l'UID/GID local (permissions des fichiers générés). Équivalent direct :

```bash
docker compose exec --user "$(id -u):$(id -g)" -e COMPOSER_HOME="/tmp/composer-$(id -u)" php composer test
docker compose exec --user "$(id -u):$(id -g)" -e COMPOSER_HOME="/tmp/composer-$(id -u)" php composer test:coverage
```

### Rapports de couverture

Texte (terminal), HTML (`backend/coverage/html/index.html`) et Clover XML (`backend/coverage/clover.xml`, exploitable par des outils de qualité). Ces fichiers et les caches PHPUnit sont exclus de Git et du contexte Docker.

## 12. Intégration continue (CI)

La CI (GitHub Actions, `.github/workflows/ci.yml`) s'exécute à chaque pull request et à chaque push sur `dev` ou `main`. Elle contrôle quatre points :

| Job | Rôle |
| --- | ---- |
| `secrets-scan` | Détecter les secrets dans le code et l'historique (gitleaks) |
| `front-end` | Construire l'image Docker frontend (Node 24), puis lint, tests et build |
| `backend` | Valider Composer, vérifier la syntaxe PHP, lancer les tests face à PostgreSQL 17 |
| `docker` | Vérifier que l'image Docker du backend se construit (sans publication) |

La PR ne doit être fusionnée que si ces jobs sont verts (protection de branche : voir la documentation détaillée).

**Documentation complète** (déclencheurs, détail de chaque job, versions, reproduction en local, protection de branche, points d'attention) : [docs/Ci_docs.md](docs/Ci_docs.md).
