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

| Profil             | Responsabilités prévues                                                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Administrateur** | Créer, supprimer et configurer les étapes, définir les échéances, déplacer les objets, ajouter des membres et attribuer des rôles ; dispose aussi des droits de contribution. |
| **Contributeur**   | Créer, attribuer et valider des tâches, faire progresser les objets dans le workflow, selon les droits retenus.                                                               |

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

| Couche          | Technologies                                                        |
| --------------- | ------------------------------------------------------------------- |
| Frontend        | React, Vite, JavaScript (JSX), CSS, ESLint — Node 24 (image Docker) |
| Tests frontend  | Vitest, React Testing Library, jsdom, jest-dom, user-event          |
| Backend         | PHP 8.5, PHP-FPM, PDO PostgreSQL, API HTTP/JSON                     |
| Tests backend   | PHPUnit, Xdebug (couverture), Shell POSIX, Composer                 |
| Base de données | PostgreSQL 17, pgAdmin 4                                            |
| Infrastructure  | Docker Compose, Nginx                                               |
| CI              | GitHub Actions, gitleaks, Docker Buildx                             |
| Développement   | Git, GitHub, Visual Studio Code                                     |

### Architecture de développement

```text
Navigateur → React + Vite (:5173) → proxy Vite (/api → nginx:80)
           → Nginx (:8080) → PHP-FPM 8.5 → PostgreSQL 17
```

Docker exécute Node, Nginx, PHP, PostgreSQL et pgAdmin. Le proxy de `frontend/vite.config.js` redirige `/api` vers Nginx : les composants appellent donc `fetch('/api/healthcheck')` sans URL absolue.

### Dockerfile du backend (multi-stage)

| Stage         | Contenu                                                           |
| ------------- | ----------------------------------------------------------------- |
| `base`        | Configuration PHP commune, extensions PostgreSQL, Composer        |
| `development` | Base + Xdebug (désactivé par défaut) ; utilisé par Docker Compose |
| `production`  | Dépendances de production uniquement (ni Xdebug, ni PHPUnit)      |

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

**Données de démonstration (facultatif)**

Le fichier `.env` permet de choisir si la base doit contenir
des données de démonstration lors de sa première initialisation :

```dotenv
POSTGRES_SEED_DEMO=true
```

| Valeur      | Comportement                             |
| ----------- | ---------------------------------------- |
| `true`      | Charge les données de démonstration.     |
| `false`     | Initialise une base sans données métier. |
| Non définie | Comportement identique à `false`.        |

Dans tous les cas, les tables, les étapes de fabrication et
les modèles de pièce sont automatiquement créés.

Cette variable n'est prise en compte que lors de l'initialisation
d'un nouveau volume PostgreSQL. Sa modification n'affecte pas
les données d'une base existante.

**Données de démonstration (facultatif)**

Le fichier `.env` permet de choisir si la base doit contenir
des données de démonstration lors de sa première initialisation :

```dotenv
POSTGRES_SEED_DEMO=true
```

| Valeur      | Comportement                             |
| ----------- | ---------------------------------------- |
| `true`      | Charge les données de démonstration.     |
| `false`     | Initialise une base sans données métier. |
| Non définie | Comportement identique à `false`.        |

Dans tous les cas, les tables, les étapes de fabrication et
les modèles de pièce sont automatiquement créés.

Cette variable n'est prise en compte que lors de l'initialisation
d'un nouveau volume PostgreSQL. Sa modification n'affecte pas
les données d'une base existante.

### Étape 3 — Démarrer les services Docker

```bash
docker compose up -d --build
docker compose ps
```

| Service         | Accès par défaut      | Remarque                     |
| --------------- | --------------------- | ---------------------------- |
| Frontend React  | http://localhost:5173 | Serveur Vite (développement) |
| Nginx / API PHP | http://localhost:8080 | Port publié par Docker       |
| PHP-FPM         | `php:9000`            | Réseau Docker interne        |
| PostgreSQL      | `postgres:5432`       | Hôte interne Docker          |
| pgAdmin         | http://localhost:5050 | Administration BDD           |

Les ports dépendent des variables du fichier `.env`. Vérifier que
PostgreSQL est **healthy** dans `docker compose ps`.

Lors du premier démarrage avec un volume PostgreSQL neuf,
le schéma et les données de référence sont automatiquement
initialisés. Les données de démonstration sont également chargées
si `POSTGRES_SEED_DEMO=true`.

Le healthcheck PostgreSQL utilise une connexion TCP afin
d'attendre le démarrage du serveur définitif avant le lancement
des services dépendants.

Le service `frontend` construit l'image `lovelace-frontend:dev` à partir de `frontend/Dockerfile` (`node:24-alpine`). Toutes les dépendances npm, y compris les outils de test, sont installées lors du build avec `npm ci --include=dev`, à partir du `package-lock.json`. Le serveur Vite démarre automatiquement avec le conteneur. Aucune commande `npm install` ou `npm run dev` n'est nécessaire sur la machine hôte.

Pour exécuter les tests React, voir [Tests automatisés du frontend](#10-tests-automatisés-du-frontend). Pour les tests PHP, voir [Tests et couverture du backend](#11-tests-et-couverture-du-backend).

### Étape 4 — Générer l'autoloader PHP et vérifier le backend

Composer est déjà dans le conteneur PHP.

```bash
docker compose exec php composer install
```

**4.3 — Générer l'autoloader (obligatoire avant le healthcheck)**

```bash
docker compose exec php composer dump-autoload
```

À refaire à chaque ajout ou modification de classe dans les namespaces.

**4.4 — Vérifier le healthcheck**

Ouvrir http://localhost:8080/api/healthcheck ou lancer :

```bash
docker compose exec php composer dump-autoload   # obligatoire avant le healthcheck, à refaire à chaque nouvelle classe
curl -i http://localhost:8080/api/healthcheck
```

Un `HTTP 200` avec `"status":"ok"` confirme que PHP exécute `SELECT 1` dans PostgreSQL.

### Étape 5 — Accéder à pgAdmin

Ouvrir http://localhost:5050. À la première ouverture, définir un **mot de passe maître** personnel (non fourni par le projet). Puis **Register → Server** :

| Champ                           | Valeur de développement                                         |
| ------------------------------- | --------------------------------------------------------------- |
| Name                            | Lovelace                                                        |
| Host name/address               | `postgres` (et non `localhost`, car pgAdmin tourne sous Docker) |
| Port                            | `5432`                                                          |
| Maintenance database / Username | `lovelace`                                                      |
| Password                        | `lovelace_dev`                                                  |

Ces valeurs doivent correspondre à celles du `.env`.

### Étape 6 — Initialisation et mise à jour de la base de données

**6.1 — Initialisation automatique d'une nouvelle base**

Lors du premier démarrage avec un volume PostgreSQL neuf,
Docker exécute automatiquement les scripts suivants :

| Ordre | Fichier                    | Responsabilité                                                   |
| ----- | -------------------------- | ---------------------------------------------------------------- |
| 1     | `docs/MPD.sql`             | Création du schéma, des tables, des types et des contraintes.    |
| 2     | `docker/postgres/init.sql` | Insertion des 9 étapes de fabrication et des 8 modèles de pièce. |
| 3     | `docker/postgres/seed.sh`  | Chargement conditionnel des données de démonstration.            |

Le script `seed.sh` exécute `docs/seed.sql` uniquement si
`POSTGRES_SEED_DEMO=true` dans `.env`.

Aucune commande SQL manuelle n'est nécessaire pour une nouvelle
installation.

Les scripts d'initialisation ne sont exécutés qu'une seule fois,
lors de la création de la base PostgreSQL. Les redémarrages
suivants conservent les données existantes.

**6.2 — Données de démonstration**

Lorsque `POSTGRES_SEED_DEMO=true`, la base contient :

- 1 organisation.
- 5 comptes utilisateurs.
- 30 commandes.
- 76 tickets.

Les comptes suivants sont disponibles pour tester l'application :

| Identifiant | Rôle           |
| ----------- | -------------- |
| `claire`    | Administrateur |
| `hugo`      | Collaborateur  |
| `ines`      | Collaborateur  |
| `lea`       | Collaborateur  |
| `malik`     | Collaborateur  |

Mot de passe de démonstration commun : `ceramique`.

Ces comptes sont exclusivement destinés au développement
et ne doivent jamais être chargés en production.

**6.3 — Mise à jour d'une base existante**

Les évolutions du schéma PostgreSQL sont appliquées automatiquement à chaque `docker compose up`, grâce au service `migrate`.

#### Fonctionnement

1. Le service `migrate` démarre une fois que PostgreSQL est prêt (`healthcheck`).
2. Il crée si besoin la table `system`, qui contient une seule ligne : le numéro et le nom du dernier script appliqué (`last_migration`, `last_script`, `updated_at`).
3. Il parcourt le dossier `migrations/` dans l'ordre numérique et joue uniquement les scripts dont le numéro est supérieur à `last_migration`.
4. Chaque script est exécuté dans une transaction avec la mise à jour de `system` : si le script échoue, tout est annulé et il sera rejoué au prochain démarrage.
5. En cas d'erreur, le conteneur s'arrête en échec et les services dépendants (`php`, `nginx`, `frontend`) ne démarrent pas.

#### Ajouter une migration

Créer un fichier dans `migrations/` au format `NNN_description.sql`, avec un numéro unique et supérieur au précédent :

```
migrations/
├── 001_etapes.sql
├── 002_statut-commande.sql
├── 003_utilisateurs.sql
└── 004_historique-commandes.sql
```

| Migration | Contenu |
| --------- | ------- |
| `001_etapes.sql` | Mise à jour des étapes de fabrication. |
| `002_statut-commande.sql` | Statut `a_finaliser` et suppression logique des tickets. |
| `003_utilisateurs.sql` | Suppression logique des utilisateurs. |
| `004_historique-commandes.sql` | Colonne `commande.date_finalisation` (historique des commandes). Les commandes déjà terminées ou livrées gardent une valeur vide. |

Ne pas ajouter de `BEGIN` / `COMMIT` dans un nouveau script : `migrate.sh` ouvre déjà la transaction, et un `COMMIT` interne la fermerait avant la mise à jour de `system`.

Puis relancer :

```bash
docker compose up --build -d
```

#### Consulter les logs

```bash
docker compose logs migrate
```

Les logs indiquent chaque script appliqué (avec sa durée) et, en cas d'échec, le message d'erreur de PostgreSQL avec le fichier et la ligne concernés.

#### Notes

- **Ne pas modifier** un script déjà appliqué : créer une nouvelle migration à la place.
- **Ne pas exécuter** `docs/seed.sql` sur une base contenant déjà des données métier. Ce script n'est pas idempotent et suppose une base neuve avec les séquences d'identifiants initiales.

**6.4 — Vérifier l'état de la base**

Vérifier les tables :

```bash
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt"'
```

Vérifier les étapes de fabrication :

```bash
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT id, nom, ordre FROM etape ORDER BY ordre;"'
```

La base doit contenir les 6 tables du projet, les 9 étapes
de fabrication et les 8 modèles de pièce.

Il est également possible de consulter ces données dans pgAdmin :
**Databases → lovelace → Schemas → public → Tables**,
si le nom de la base correspond à la configuration par défaut.

### Étape 7 — Tester l'inscription et la connexion

1. Vérifier le frontend : `docker compose ps frontend` (sinon `docker compose up -d frontend`).
2. Ouvrir http://localhost:5173, **créer un compte**, se **déconnecter**, puis se **reconnecter**.
3. Vérifier dans pgAdmin que l'utilisateur apparaît dans la table correspondante.

### Arrêter et redémarrer

- **Services Docker :** depuis la racine du dépôt, `docker compose down`.
- **Redémarrage :** `docker compose up --build -d`.

> **Attention :** ne pas utiliser `docker compose down -v`
> pour un arrêt normal. L'option `-v` supprime les volumes Docker
> du projet et peut entraîner une perte définitive des données
> PostgreSQL.
>
> Lors du démarrage suivant, une nouvelle base sera automatiquement
> initialisée selon la configuration de `.env`, mais les anciennes
> données ne seront pas restaurées.

### Dépannage rapide

| Problème                                        | Vérification                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Docker introuvable dans WSL                     | Docker Desktop démarré et intégration WSL activée                                                       |
| `docker compose` / `buildx` inconnu             | Installer le plugin manquant (voir [Prérequis](#prérequis))                                             |
| Frontend indisponible ou dépendances manquantes | `docker compose logs frontend`, puis `docker compose up -d --build frontend`                            |
| PostgreSQL indisponible                         | `docker compose ps` et `docker compose logs postgres`                                                   |
| Erreur PHP / Nginx                              | `docker compose logs php` et `docker compose logs nginx`                                                |
| Classe PHP introuvable                          | `docker compose exec php composer dump-autoload`                                                        |
| Erreur d'authentification / JWT                 | `JWT_SECRET` renseigné dans `.env` (43 caractères minimum), puis `docker compose up -d`                 |
| Tables PostgreSQL absentes                      | Vérifier les logs avec `docker compose logs postgres` et déterminer si le volume était déjà initialisé. |
| Données de démonstration absentes               | Vérifier `POSTGRES_SEED_DEMO` dans `.env` et l'état du volume PostgreSQL.                               |
| Erreur de schéma sur une base existante         | Vérifier si les migrations de la section 6.3 sont nécessaires.                                          |
| Échec de l'initialisation PostgreSQL            | Consulter `docker compose logs postgres` avant toute intervention sur les volumes.                      |

```bash
curl -i http://localhost:8080/api/healthcheck
curl -i http://localhost:5173/api/healthcheck
```

Si la première URL fonctionne mais pas la seconde, vérifier le serveur Vite et son proxy.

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

| Préfixe     | Usage                              | Exemple                         |
| ----------- | ---------------------------------- | ------------------------------- |
| `feature/`  | Nouvelle fonctionnalité            | `feature/catalogue-pieces`      |
| `fix/`      | Correction de bug                  | `fix/validation-email`          |
| `docs/`     | Documentation                      | `docs/readme-installation`      |
| `refactor/` | Restructuration du code            | `refactor/separation-services`  |
| `chore/`    | Configuration, dépendances, outils | `chore/mise-a-jour-dependances` |

## 8. Outils et organisation du travail

**Outils :** Git, Docker Desktop, Visual Studio Code, outils d'IA (ChatGPT, Claude, GitHub Copilot, Qwen), Excalidraw (wireframes), Figma (prototypage).

**Rythme envisagé :** sprints de 1 à 2 semaines. Daily vers 16 h 15–16 h 30 après les cours ; sprint planning le jeudi et sprint review + rétrospective le mercredi, une semaine sur deux, après la spécialisation DevOps.

**Équipe :** Goundoba D (Scrum master), Esteban (Reviewer), Maxence Fournier, Victor et Emmanuel (Développeurs), Tom (Chef de projet).

## 9. ADR — Décisions d'architecture

Voir [docs/ADR.md](docs/ADR.md).

## 10. Tests automatisés du frontend

Les tests utilisent **Vitest** et **React Testing Library**, installés dans l'image `lovelace-frontend:dev` à sa construction.

| Outil                                                                                                           | Rôle                                                 |
| --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| [Vitest](https://vitest.dev/)                                                                                   | Définir et exécuter les tests, simuler des fonctions |
| [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) + `@testing-library/dom` | Monter les composants et interroger le DOM           |
| `@testing-library/user-event`                                                                                   | Simuler clics, saisies, clavier                      |
| `@testing-library/jest-dom`                                                                                     | Assertions DOM (`toBeInTheDocument`…)                |
| `jsdom`                                                                                                         | DOM simulé, sans navigateur                          |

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

| Commande                        | Description                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------ |
| `./scripts/backend.sh help`     | Afficher les commandes disponibles                                             |
| `./scripts/backend.sh test`     | Exécuter les tests PHP                                                         |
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

| Job            | Rôle                                                                             |
| -------------- | -------------------------------------------------------------------------------- |
| `secrets-scan` | Détecter les secrets dans le code et l'historique (gitleaks)                     |
| `front-end`    | Construire l'image Docker frontend (Node 24), puis lint, tests et build          |
| `backend`      | Valider Composer, vérifier la syntaxe PHP, lancer les tests face à PostgreSQL 17 |
| `docker`       | Vérifier que l'image Docker du backend se construit (sans publication)           |

La PR ne doit être fusionnée que si ces jobs sont verts (protection de branche : voir la documentation détaillée).

**Documentation complète** (déclencheurs, détail de chaque job, versions, reproduction en local, protection de branche, points d'attention) : [docs/Ci_docs.md](docs/Ci_docs.md).
