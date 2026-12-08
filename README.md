# Lovelace Céramique

Application web SaaS destinée aux artisans potiers et céramistes — projet collectif Ada Tech School (CDA).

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

L'application vise à faciliter le suivi de la production dans les petits ateliers de céramique : **façonnage → séchage → engobage/peinture → émaillage → cuisson → contrôle qualité**. Elle doit aider les artisans à connaître l'étape de chaque objet, les échéances (par exemple, 24 h de séchage, 1 mois de fabrication), les tâches attribuées et les pertes (casse, fissure, craquelage), afin de respecter les délais.

### Cible prioritaire

Les céramistes qui fabriquent quotidiennement plusieurs objets et suivent plusieurs processus de production simultanément.

### Problème central

Chaque matin, Claire, céramiste et fondatrice d'un atelier, perd du temps à retrouver l'avancement des différentes pièces. Ce manque de visibilité peut provoquer des retards de fabrication et de livraison, et réduire la satisfaction des clients.

### Contraintes non négociables

- **Coût maîtrisé :** les petits ateliers disposent d'un budget limité.
- **Simplicité :** l'application doit être rapide et pratique à utiliser au quotidien.

## 2. Profils et droits envisagés

| Profil | Responsabilités prévues |
| ------ | ----------------------- |
| **Administrateur** | Créer, supprimer et configurer les étapes, définir les échéances, déplacer les objets entre étapes, ajouter des membres et attribuer des rôles ; dispose également des droits de contribution. |
| **Contributeur** | Créer et attribuer des tâches, les valider et faire progresser les objets dans le workflow, selon les droits retenus. |

> La répartition exacte des permissions devra être précisée avant l'implémentation de l'authentification et de l'autorisation.

## 3. Fonctionnalités prévues pour la V1

- Authentification au niveau de l'organisation : création et modification des utilisateurs et de leurs identifiants, gestion des mots de passe.
- Page de connexion.
- Création et gestion des étapes de production (droits Admin).
- Interface pour créer, lister et attribuer des tâches à un artisan.
- Suivi des délais de fabrication, de séchage et de cuisson, pour une pièce ou un volume.
- Suivi des pertes par étape (casse, fissure, craquelage, etc.).
- Gestion des rôles et des droits.
- Authentification individuelle des utilisateurs.

> La priorisation détaillée (analyse MoSCoW, fonctionnalités hors V1 ou à reconsidérer) est documentée dans [docs/MOSCOW.md](docs/MOSCOW.md).

## 4. Environnement technique

| Couche | Technologies |
| ------ | ------------ |
| Frontend | React, Vite, JavaScript (JSX), CSS, ESLint |
| Tests frontend | Vitest, React Testing Library, jsdom, jest-dom, user-event |
| Backend | PHP 8.5, PHP-FPM, PDO PostgreSQL, API HTTP/JSON |
| Tests backend | PHPUnit |
| Couverture PHP | Xdebug |
| Automatisation des tests backend | Shell (POSIX), Composer |
| Base de données | PostgreSQL 17 |
| Administration BDD | pgAdmin 4 |
| Infrastructure | Docker Compose, Nginx |
| Intégration continue | GitHub Actions, gitleaks, Docker Buildx |
| Développement | Git, GitHub, Visual Studio Code, Node.js, npm |

### Architecture de développement

```text
Navigateur
   |
   v
React + Vite (localhost:5173)
   |
   | GET /api/healthcheck
   v
Proxy Vite (/api -> nginx:80)
   |
   v
Nginx (localhost:8080)
   |
   v
PHP-FPM 8.5
   |
   | PDO / SQL
   v
PostgreSQL 17
```

Docker exécute Node, React, Nginx, PHP, PostgreSQL et pgAdmin. Le proxy de `frontend/vite.config.js` redirige les requêtes `/api` vers le conteneur Nginx ; les composants peuvent donc appeler `fetch('/api/healthcheck')` sans URL absolue.

### Environnements Docker (backend PHP)

Le `Dockerfile` à la racine utilise une architecture multi-stage afin de séparer les environnements de développement et de production.

| Stage | Responsabilité |
| ----- | -------------- |
| `base` | Configuration PHP commune, extensions PostgreSQL et Composer |
| `development` | Environnement de développement avec Xdebug |
| `production` | Image applicative avec les dépendances de production uniquement |

Docker Compose utilise explicitement le stage `development`.

Xdebug est installé dans cet environnement, mais ses fonctionnalités sont désactivées par défaut afin de limiter leur impact sur les performances.

Le stage `production` ne contient ni Xdebug ni les dépendances Composer de développement, notamment PHPUnit.

Pour construire localement l'image de production :

```bash
docker build --target production -t potterpilot-php:production .
```

> Le frontend possède son propre `frontend/Dockerfile` (image `lovelace-frontend:dev`, basée sur `node:24-alpine`), décrit à l'[étape 3](#étape-3--démarrer-les-services-docker).

## 5. Installation et démarrage

### Prérequis

Avant de commencer, vérifier que les outils suivants sont installés :

- **Git**.
- **Docker** (Docker Desktop ou Docker Engine) **avec les plugins Docker Compose et Docker Buildx** : Compose pour lancer les services, Buildx pour pouvoir exécuter le build des images.
- **Node.js et npm** : fournis par l'image Docker du frontend ; leur installation locale n'est pas nécessaire pour développer et tester avec Docker.
- **OpenSSL** (pour générer le `JWT_SECRET`).
- Un éditeur de code, par exemple Visual Studio Code.

Vérification rapide :

```bash
git --version
docker --version
docker compose version
docker buildx version
openssl version
```

> Même si Docker est déjà installé, `docker compose version` et `docker buildx version` doivent chacun renvoyer un numéro de version. Si l'une de ces commandes échoue, installer le plugin manquant (inclus dans Docker Desktop ; à installer séparément avec Docker Engine sous Linux) avant de passer à l'étape 3.

**Windows + WSL 2 :** démarrer Docker Desktop et activer l'intégration de la distribution dans **Settings → Resources → WSL Integration**. Exécuter les commandes depuis le même environnement de travail.

### Étape 1 — Cloner le dépôt

```bash
git clone https://github.com/yocswar/lovelace-ceramique.git lovelace-ceramique
cd lovelace-ceramique
```

### Étape 2 — Configurer l'environnement

```bash
cp .env.example .env
```

Adapter les valeurs si nécessaire. **Ne jamais commiter `.env`** : les identifiants fournis sont réservés au développement local.

#### Renseigner `JWT_SECRET`

Dans `.env`, remplacer la valeur `a-remplir` de `JWT_SECRET` par une valeur aléatoire **d'au moins 32 octets, soit 43 caractères minimum une fois encodée en base64**.

Générer la valeur avec :

```bash
openssl rand -base64 32
```

Cette commande produit une chaîne de 44 caractères (43 caractères + le `=` de fin). La copier telle quelle dans `.env` :

```dotenv
JWT_SECRET=<valeur-générée-par-la-commande>
```

> Chaque développeur génère **sa propre** valeur. Ne pas réutiliser une valeur d'exemple trouvée dans de la documentation et ne jamais partager ni commiter un secret réel.

**Données de démonstration (facultatif)**

Le fichier `.env` permet de choisir si la base doit contenir
des données de démonstration lors de sa première initialisation :

```dotenv
POSTGRES_SEED_DEMO=true
```

| Valeur | Comportement |
| ------ | ------------ |
| `true` | Charge les données de démonstration. |
| `false` | Initialise une base sans données métier. |
| Non définie | Comportement identique à `false`. |

Dans tous les cas, les tables, les étapes de fabrication et
les modèles de pièce sont automatiquement créés.

Cette variable n'est prise en compte que lors de l'initialisation
d'un nouveau volume PostgreSQL. Sa modification n'affecte pas
les données d'une base existante.

### Étape 3 — Démarrer les services Docker

Vérifier que `docker compose` et `docker buildx` sont bien installés (voir [Prérequis](#prérequis)), puis, depuis la racine du dépôt :

```bash
docker compose up -d --build
docker compose ps
```

| Service | Accès par défaut | Remarque |
| ------- | ---------------- | -------- |
| Frontend React | http://localhost:5173 | Serveur Vite en mode développement |
| Nginx / API PHP | http://localhost:8080 | Port publié par Docker |
| PHP-FPM | `php:9000` | Réseau Docker interne, pas une page web |
| PostgreSQL | `postgres:5432` | Nom d'hôte interne Docker ; port hôte configurable |
| pgAdmin | http://localhost:5050 | Interface d'administration |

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

Composer est déjà disponible **dans le conteneur PHP** : il n'est pas nécessaire de l'installer sur sa machine.

**4.1 — Vérifier que Composer répond**

```bash
docker compose exec php composer --version
```

Un numéro de version doit s'afficher (par exemple `Composer version 2.x...`).

> Si la commande échoue, vérifier que les conteneurs tournent (`docker compose ps`).

**4.2 — Installer les dépendances (si ce n'est pas déjà fait)**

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
curl -i http://localhost:8080/api/healthcheck
```

Une réponse `HTTP 200 OK` avec `"status":"ok"` confirme que PHP a pu exécuter `SELECT 1` dans PostgreSQL. **La racine `http://localhost:8080/` n'est plus la page HTML de test initiale.**

### Étape 5 — Accéder à pgAdmin

Ouvrir http://localhost:5050.

**À la première ouverture, pgAdmin demande de définir un mot de passe maître (master password).** Choisir un mot de passe personnel : il protège les mots de passe enregistrés dans pgAdmin et doit être saisi avant de pouvoir connecter la base de données. Il n'est pas fourni par le projet.

Puis, dans **Register → Server**, renseigner :

| Champ | Valeur de développement |
| ----- | ----------------------- |
| Name | Lovelace |
| Host name/address | `postgres` |
| Port | `5432` |
| Maintenance database | `lovelace` |
| Username | `lovelace` |
| Password | `lovelace_dev` |

**Important :** dans pgAdmin exécuté sous Docker, l'hôte est **`postgres`**, et non `localhost`. Les identifiants de PostgreSQL doivent correspondre aux valeurs effectives de `.env` et de la base initialisée.

### Étape 6 — Initialisation et mise à jour de la base de données

**6.1 — Initialisation automatique d'une nouvelle base**

Lors du premier démarrage avec un volume PostgreSQL neuf,
Docker exécute automatiquement les scripts suivants :

| Ordre | Fichier | Responsabilité |
| ----- | ------- | -------------- |
| 1 | `docs/MPD.sql` | Création du schéma, des tables, des types et des contraintes. |
| 2 | `docker/postgres/init.sql` | Insertion des 9 étapes de fabrication et des 8 modèles de pièce. |
| 3 | `docker/postgres/seed.sh` | Chargement conditionnel des données de démonstration. |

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

| Identifiant | Rôle |
| ----------- | ---- |
| `claire` | Administrateur |
| `hugo` | Collaborateur |
| `ines` | Collaborateur |
| `lea` | Collaborateur |
| `malik` | Collaborateur |

Mot de passe de démonstration commun : `ceramique`.

Ces comptes sont exclusivement destinés au développement
et ne doivent jamais être chargés en production.

**6.3 — Mise à jour d'une base existante**

Les scripts d'initialisation automatique ne modifient pas
une base PostgreSQL déjà initialisée.

Pour une base existante utilisant l'ancien schéma du projet,
les migrations suivantes permettent de mettre à jour sa structure
et ses étapes de fabrication sans supprimer les données métier.

Avant toute migration, arrêter les opérations d'écriture
dans l'application et effectuer une sauvegarde de la base.

Depuis la racine du dépôt :

```bash
(
  umask 077
  docker compose exec -T postgres sh -c \
    'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
    > backup-before-migration.sql
)
```

Vérifier que la sauvegarde a été créée correctement avant
de poursuivre. Conserver ce fichier dans un emplacement sécurisé
et ne jamais le commiter.

Appliquer ensuite la migration du schéma :

```bash
docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < docs/migration-statut-commande.sql
```

Puis la migration des étapes de fabrication :

```bash
docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < docs/migration-etapes.sql
```

Ces migrations sont conçues pour le schéma historique du projet
et conservent les identifiants des étapes existantes ainsi que
les données métier.

Elles ne sont pas nécessaires pour une nouvelle installation.

Ne pas exécuter `docs/seed.sql` sur une base contenant déjà
des données métier. Ce script n'est pas idempotent et suppose
une base neuve avec les séquences d'identifiants initiales.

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

Pour valider que l'ensemble de la chaîne fonctionne (frontend, API, base de données), faire un test complet :

1. Vérifier que le service `frontend` est démarré depuis l'étape 3 :

   ```bash
   docker compose ps frontend
   ```

   Si nécessaire, depuis la racine du dépôt, le démarrer avec `docker compose up -d frontend`.

2. Ouvrir http://localhost:5173.
3. **Créer un compte** utilisateur via la page d'inscription.
4. Se **déconnecter**, puis se **connecter** avec ce compte.
5. Vérifier dans pgAdmin que l'utilisateur apparaît bien dans la table correspondante.

Si l'inscription ou la connexion échoue, consulter le [dépannage](#dépannage-rapide).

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

| Problème | Vérification |
| -------- | ------------ |
| Docker introuvable dans WSL | Docker Desktop démarré et intégration WSL activée |
| `docker compose` ou `buildx` inconnu | Installer le plugin manquant (voir [Prérequis](#prérequis)) |
| Frontend indisponible | `docker compose ps frontend`, puis `docker compose logs frontend` |
| Dépendances frontend manquantes | `docker compose up -d --build frontend` depuis la racine du dépôt |
| Erreur de connexion dans React | Tester successivement les deux URL de healthcheck ci-dessous |
| PostgreSQL indisponible | `docker compose ps` et `docker compose logs postgres` |
| Erreur PHP / Nginx | `docker compose logs php` et `docker compose logs nginx` |
| Classe PHP introuvable | `docker compose exec php composer dump-autoload` |
| Erreur d'authentification / JWT | `JWT_SECRET` renseigné dans `.env` (43 caractères minimum), puis `docker compose up -d` |
| Tables PostgreSQL absentes | Vérifier les logs avec `docker compose logs postgres` et déterminer si le volume était déjà initialisé. |
| Données de démonstration absentes | Vérifier `POSTGRES_SEED_DEMO` dans `.env` et l'état du volume PostgreSQL. |
| Erreur de schéma sur une base existante | Vérifier si les migrations de la section 6.3 sont nécessaires. |
| Échec de l'initialisation PostgreSQL | Consulter `docker compose logs postgres` avant toute intervention sur les volumes. |

```bash
curl -i http://localhost:8080/api/healthcheck
curl -i http://localhost:5173/api/healthcheck
```

Si la première URL fonctionne mais pas la seconde, vérifier le serveur Vite et son proxy.

## 6. API — Healthcheck

**Route :** `GET /api/healthcheck`

**Accès direct :** http://localhost:8080/api/healthcheck
**Accès via Vite :** http://localhost:5173/api/healthcheck

Cette route exécute `SELECT 1` via PDO pour vérifier la connexion à PostgreSQL.

**Réponse attendue — HTTP 200 :**

```json
{
  "status": "ok",
  "database": "connected",
  "result": 1,
  "message": "Connexion PostgreSQL OK"
}
```

En cas d'échec du service, l'API renvoie une erreur HTTP `503`. Une route inconnue renvoie `404`.

## 7. Contribution et conventions Git

- Partir d'un `main` à jour : `git switch main && git pull`.
- Créer une branche dédiée : `git switch -c feature/ma-feature`.
- Une branche par fonctionnalité ou correction.
- Ouvrir une **pull request** avant toute fusion vers `main` ; **au moins une approbation** est requise.
- La **CI doit être verte** avant la fusion (voir [section 12](#12-intégration-continue-ci)).
- Utiliser [Conventional Commits](https://www.conventionalcommits.org/) : `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`.

### Nommage des branches

| Préfixe | Usage | Exemple |
| ------- | ----- | ------- |
| `feature/` | Nouvelle fonctionnalité | `feature/catalogue-pieces` |
| `fix/` | Correction de bug | `fix/validation-email` |
| `docs/` | Documentation | `docs/readme-installation` |
| `refactor/` | Restructuration du code | `refactor/separation-services` |
| `chore/` | Configuration, dépendances, outils | `chore/mise-a-jour-dependances` |

Exemples : « Afficher le catalogue des pièces » → `feature/catalogue-pieces` ; « Corriger la connexion API » → `fix/connexion-postgres` ; « Documenter le choix PostgreSQL » → `docs/adr-choix-bdd`.

## 8. Outils et organisation du travail

**Outils :** Git, Docker Desktop, Visual Studio Code, outils d'IA (ChatGPT, Claude, GitHub Copilot, Qwen), Excalidraw (wireframes), Figma (prototypage).

**Rythme envisagé :**

- Sprints de **1 à 2 semaines**.
- **Sprint planning :** jeudi, une semaine sur deux, après la spécialisation DevOps (vers 16 h 15–16 h 30).
- **Daily :** vers 16 h 15–16 h 30 après les cours, idéalement tous les jours ou un jour sur deux.
- **Sprint review :** mercredi, une semaine sur deux, après la spécialisation DevOps (vers 16 h 15–16 h 30).
- **Rétrospective :** mercredi après la sprint review.

### Équipe

- Goundoba D — Scrum master.
- Esteban — Reviewer.
- Maxence Fournier — Développeur.
- Victor — Développeur.
- Emmanuel — Développeur.
- Tom — Chef de projet.

## 9. ADR — Décisions d'architecture

Les décisions d'architecture du projet sont documentées dans le fichier [ADR.md](docs/ADR.md).

## 10. Tests automatisés du frontend

Les tests du frontend sont exécutés avec **Vitest** et **React Testing Library**. Les outils de test sont installés dans l'image Docker `lovelace-frontend:dev` lors de sa construction. Il n'est donc pas nécessaire de les installer individuellement sur sa machine.

### Outils utilisés

| Outil | Rôle |
| ----- | ---- |
| [Vitest](https://vitest.dev/) | Définir et exécuter les tests, vérifier les résultats et simuler des fonctions. |
| [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) | Monter les composants React et tester leur affichage et leur comportement. |
| `@testing-library/dom` | Rechercher des éléments dans le DOM (texte, rôle accessible, etc.). |
| `@testing-library/user-event` | Simuler les interactions utilisateur : clics, saisies et navigation au clavier. |
| `@testing-library/jest-dom` | Ajouter des assertions spécifiques au DOM (`toBeInTheDocument`, `toHaveFocus`, etc.). |
| `jsdom` | Fournir un DOM simulé pour tester les composants sans ouvrir un navigateur. |

### Configuration et organisation

- `frontend/Dockerfile` : installe les dépendances de développement avec `npm ci --include=dev`.
- `frontend/package.json` : contient les dépendances de test et le script `"test": "vitest"`.
- `frontend/package-lock.json` : fixe les versions des dépendances installées par `npm ci`.
- `frontend/vite.config.js` : configure Vitest avec `environment: "jsdom"` et le fichier de configuration des tests.
- `frontend/src/tests/setup.js` : charge les assertions de jest-dom et nettoie le DOM après chaque test avec `cleanup()`.

Les fichiers de test sont placés à côté du code testé, avec l'extension `.test.js` pour les fonctions JavaScript et `.test.jsx` pour les composants React.

```text
frontend/
├── Dockerfile
├── .dockerignore
├── package.json
├── package-lock.json
├── vite.config.js
└── src/
    ├── components/
    │   └── TicketMenu/
    │       ├── TicketMenu.jsx
    │       └── TicketMenu.test.jsx
    ├── utils/
    │   ├── affichageStatut.js
    │   └── affichageStatut.test.js
    └── tests/
        └── setup.js
```

### Exécuter les tests avec Docker

Toutes les commandes suivantes se lancent **depuis la racine du dépôt**.

Si les services ne sont pas encore démarrés, construire les images et démarrer les conteneurs (voir l'étape 3 de l'installation) :

```bash
docker compose up -d --build
```

**Lancer tous les tests une seule fois :**

```bash
docker compose exec frontend npm test -- --run
```

**Lancer les tests en mode surveillance (watch) :**

```bash
docker compose exec frontend npm test
```

Vitest relance les tests concernés lors des modifications des fichiers. Appuyer sur `q` ou `Ctrl+C` pour quitter le mode surveillance sans arrêter le serveur Vite.

**Lancer un fichier de test précis :**

```bash
docker compose exec frontend npm test -- --run TicketMenu.test.jsx
```

**Lancer les tests sans démarrer les services de l'application :**

```bash
docker compose build frontend
docker run --rm lovelace-frontend:dev npm test -- --run
```

Cette dernière commande crée un conteneur temporaire et exécute les tests avec les fichiers intégrés à l'image au moment du build. Elle convient aux tests qui ne nécessitent pas de services externes (API, base de données, etc.).

### Quand reconstruire l'image ?

Le dossier `frontend/src` est partagé entre la machine hôte et le conteneur par le volume `./frontend/src:/app/src` dans `docker-compose.yml`. Les modifications du code et des tests dans ce dossier sont donc accessibles immédiatement dans le conteneur du service `frontend`.

| Modification | Reconstruction nécessaire ? |
| ------------ | --------------------------- |
| Composant React, fonction JavaScript, CSS ou fichier de test dans `src/` | Non |
| `src/tests/setup.js` | Non |
| Ajout, suppression ou mise à jour d'une dépendance npm | Oui |
| `vite.config.js`, `package.json`, `package-lock.json` ou `Dockerfile` | Oui |
| Autres fichiers copiés dans l'image hors du dossier partagé `src/` | Oui |

Pour reconstruire l'image et recréer le conteneur frontend :

```bash
docker compose up -d --build frontend
```

> Lors d'une exécution avec `docker run --rm` sans volume, reconstruire l'image après toute modification du code ou des tests afin de tester la dernière version.

### Bonnes pratiques

- Tester les fonctions métier avec Vitest et les comportements des composants avec React Testing Library.
- Privilégier les scénarios utiles à l'utilisateur : affichage, clics, formulaires, navigation et gestion des erreurs.
- Simuler les dépendances externes lorsque le test doit fonctionner indépendamment du backend.
- Vérifier les tests avant d'ouvrir une pull request.
- Versionner les fichiers de test, la configuration et les fichiers `package.json` et `package-lock.json`, mais pas `node_modules/`.

## 11. Tests et couverture du backend

PHPUnit est utilisé pour exécuter les tests automatisés du backend. Xdebug permet de mesurer la couverture du code PHP.

### Prérequis

- Services Docker démarrés.
- Dépendances Composer installées dans le conteneur PHP.
- Environnement compatible avec un shell POSIX (Linux, macOS ou WSL).

### Commandes disponibles

| Commande | Description |
| -------- | ----------- |
| `./scripts/backend.sh help` | Afficher les commandes disponibles |
| `docker compose ps` | Afficher l'état des services Docker |
| `./scripts/backend.sh test` | Exécuter les tests PHP |
| `./scripts/backend.sh coverage` | Exécuter les tests et générer les rapports de couverture |

Les commandes PHP sont exécutées dans le conteneur avec les identifiants de l'utilisateur local afin de limiter les problèmes de permissions sur les fichiers générés.

### Exécution des tests

```bash
./scripts/backend.sh test
```

### Couverture du code

```bash
./scripts/backend.sh coverage
```

Xdebug est activé en mode `coverage` uniquement pour cette exécution.

Trois formats de rapport sont disponibles :

| Format | Emplacement |
| ------ | ----------- |
| Texte | Terminal |
| HTML | `backend/coverage/html/index.html` |
| Clover XML | `backend/coverage/clover.xml` |

Le rapport HTML permet de consulter visuellement les classes, méthodes et lignes de code couvertes par les tests.

Le rapport Clover XML peut être exploité par des outils d'intégration continue et d'analyse de qualité.

### Exécution directe avec Docker Compose

Les commandes peuvent également être exécutées directement avec Docker Compose, sans utiliser le script shell.

Pour conserver les permissions de l'utilisateur local :

```bash
docker compose exec \
  --user "$(id -u):$(id -g)" \
  -e COMPOSER_HOME="/tmp/composer-$(id -u)" \
  php composer test
```

```bash
docker compose exec \
  --user "$(id -u):$(id -g)" \
  -e COMPOSER_HOME="/tmp/composer-$(id -u)" \
  php composer test:coverage
```

Le script `scripts/backend.sh` automatise cette configuration afin de simplifier l'exécution des tests et la génération des rapports de couverture.

### Fichiers générés

Les rapports de couverture et les caches PHPUnit sont des fichiers générés localement. Ils sont exclus du versionnement Git et du contexte de construction Docker.

## 12. Intégration continue (CI)

La CI est assurée par **GitHub Actions**. Le workflow `ci` est défini dans `.github/workflows/ci.yml`. À chaque pull request et à chaque push sur `dev` ou `main`, il vérifie automatiquement que le code est sain : absence de secrets dans le dépôt, frontend qui compile et passe ses tests, backend PHP qui passe ses tests face à une vraie base PostgreSQL, et image Docker qui se construit.

### Vue d'ensemble

```text
        pull_request / push (dev, main)
                      |
     +----------------+-----------------+
     |                |                 |
     v                v                 v
secrets-scan      frontend           backend
 (gitleaks)    (lint, tests,     (PHP + PostgreSQL)
                  build)
                      \                 /
                       +-------+-------+
                               |
                               v
                            docker
                     (build sans push)
```

Les trois premiers jobs s'exécutent **en parallèle**. Le job `docker` ne démarre que si `frontend` **et** `backend` ont réussi.

| Job | Nom affiché dans GitHub | Rôle | Durée max |
| --- | ----------------------- | ---- | --------- |
| `secrets-scan` | Secrets (gitleaks) | Détecter les secrets (clés, mots de passe, tokens) dans le code et l'historique Git | 5 min |
| `frontend` | Frontend (lint + build) | Installer, linter, tester et construire le frontend React | 10 min |
| `backend` | Backend (PHP) | Valider Composer, vérifier la syntaxe PHP et lancer les tests avec PostgreSQL | 10 min |
| `docker` | Docker (build sans push) | Vérifier que l'image Docker se construit, sans la publier | 15 min |

### Déclencheurs

```yaml
on:
  pull_request:
    branches: [dev, main]
  push:
    branches: [dev, main]
```

- **`pull_request`** : le workflow se lance à l'ouverture d'une PR **vers** `dev` ou `main`, puis à chaque nouveau commit poussé sur la branche de la PR. C'est ce qui permet de bloquer une fusion si la CI est rouge.
- **`push`** : le workflow se lance aussi après une fusion (ou un push direct) sur `dev` ou `main`, pour vérifier que la branche cible reste saine.

### Réglages globaux

```yaml
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read
```

| Réglage | Effet |
| ------- | ----- |
| `concurrency.group` | Regroupe les exécutions par référence Git (`github.ref`) : une PR ou une branche = un groupe. |
| `cancel-in-progress: true` | Quand on repousse des commits sur la même PR, le run précédent, devenu obsolète, est annulé. Cela économise des minutes de CI. |
| `permissions: contents: read` | Principe du moindre privilège : le `GITHUB_TOKEN` du workflow n'a qu'un accès en lecture au dépôt. Aucun job ne peut modifier le code, les releases ou les issues. |

### Job `secrets-scan` — détection de secrets (gitleaks)

```yaml
steps:
  - uses: actions/checkout@v4
    with:
      fetch-depth: 0
  - uses: gitleaks/gitleaks-action@v2
    env:
      GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

| Étape | Explication |
| ----- | ----------- |
| `actions/checkout@v4` avec `fetch-depth: 0` | Récupère **tout l'historique** Git (par défaut, seul le dernier commit est cloné). C'est indispensable pour que gitleaks analyse aussi les anciens commits. |
| `gitleaks/gitleaks-action@v2` | Analyse le dépôt à la recherche de motifs ressemblant à des secrets (clés d'API, tokens, mots de passe, clés privées). Le job échoue si un secret est détecté. |
| `GITHUB_TOKEN` | Jeton fourni automatiquement par GitHub. L'action l'utilise pour interroger l'API (liste des commits d'une PR). Ce n'est pas un secret à créer. |

> Un secret commité puis supprimé reste visible dans l'historique et sera détecté. S'il s'agit d'un vrai secret, il faut le **révoquer et le régénérer**, pas seulement le retirer du code. C'est aussi pour cela que `.env` ne doit jamais être commité (voir [étape 2](#étape-2--configurer-lenvironnement)).

### Job `frontend` — lint, tests et build

```yaml
defaults:
  run:
    working-directory: frontend
steps:
  - uses: actions/checkout@v4
  - uses: actions/setup-node@v4
    with:
      node-version: 22
      cache: npm
      cache-dependency-path: frontend/package-lock.json
  - run: npm ci
  - run: npm run lint --if-present
  - run: npm test --if-present
  - run: npm run build
```

| Étape | Explication |
| ----- | ----------- |
| `defaults.run.working-directory: frontend` | Toutes les commandes `run` s'exécutent dans le dossier `frontend/`. |
| `actions/setup-node@v4` | Installe Node.js 22 sur le runner. |
| `cache: npm` + `cache-dependency-path` | Met en cache le dossier de téléchargement npm. La clé du cache dépend de `frontend/package-lock.json` : le cache est invalidé uniquement quand les dépendances changent. |
| `npm ci` | Installation **reproductible** à partir du `package-lock.json` (échoue si le lock et le `package.json` divergent). À préférer à `npm install` en CI. |
| `npm run lint --if-present` | Lance ESLint. `--if-present` ignore l'étape (sans erreur) si le script `lint` n'existe pas. |
| `npm test --if-present` | Lance Vitest (script `"test": "vitest"`). Sur GitHub Actions, la variable `CI=true` est définie : Vitest s'exécute **une seule fois**, sans mode surveillance. |
| `npm run build` | Construit le frontend avec Vite. Détecte les erreurs d'import ou de compilation. |

### Job `backend` — PHP et PostgreSQL

Ce job démarre un **conteneur de service** PostgreSQL à côté du job, puis exécute les contrôles PHP.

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
      --health-cmd "pg_isready -U test"
      --health-interval 5s
      --health-timeout 5s
      --health-retries 10
env:
  DB_HOST: localhost
  DB_PORT: 5432
  DB_NAME: test
  DB_USER: test
  DB_PASSWORD: test
```

| Élément | Explication |
| ------- | ----------- |
| `services.postgres` | Lance PostgreSQL 17 (même version qu'en développement) avec une base `test` jetable. Elle est détruite à la fin du job. |
| `ports: ["5432:5432"]` | Publie le port sur le runner. Le job s'exécute directement sur le runner (pas dans un conteneur) : l'hôte est donc `localhost`, et non `postgres` comme dans Docker Compose. |
| `options: --health-*` | Le job attend que PostgreSQL soit **healthy** (vérification toutes les 5 s, 10 tentatives max) avant de lancer les étapes. |
| `env: DB_*` | Variables d'environnement lues par l'application PHP pour se connecter à la base de test. |

```yaml
steps:
  - uses: actions/checkout@v4
  - uses: shivammathur/setup-php@v2
    with:
      php-version: "8.5"
      extensions: pdo, pdo_pgsql
      tools: composer
      coverage: none
  - name: Cache Composer
    uses: actions/cache@v4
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
| `shivammathur/setup-php@v2` | Installe PHP 8.5 avec les extensions `pdo` et `pdo_pgsql` (connexion PostgreSQL) et Composer. |
| `coverage: none` | N'active ni Xdebug ni PCOV : la CI est plus rapide. La couverture se mesure en local (voir [section 11](#11-tests-et-couverture-du-backend)). |
| `actions/cache@v4` | Met en cache les paquets Composer. La clé dépend du hash de `composer.lock` ; `restore-keys` permet de repartir d'un cache plus ancien si le lock a changé. |
| `composer validate --strict` | Vérifie que `composer.json` est valide et cohérent (avertissements traités comme des erreurs). |
| `composer install --no-interaction --prefer-dist --no-progress` | Installe les dépendances sans question, depuis les archives (plus rapide) et sans barre de progression (logs lisibles). |
| `Syntaxe PHP` | Exécute `php -l` sur chaque fichier `.php` hors `vendor/`. `-print0` / `-0` gèrent les noms de fichiers avec espaces ; la sortie normale est masquée, seules les erreurs s'affichent. |
| `composer test --if-present` | Lance les tests PHPUnit via le script Composer `test`, s'il existe. |

### Job `docker` — build sans publication

```yaml
needs: [frontend, backend]
steps:
  - uses: actions/checkout@v4
  - uses: docker/setup-buildx-action@v3
  - uses: docker/build-push-action@v7
    with:
      push: false
      tags: lovelace-ceramique:ci
      cache-from: type=gha
      cache-to: type=gha,mode=max
```

| Élément | Explication |
| ------- | ----------- |
| `needs: [frontend, backend]` | Le job attend la réussite de `frontend` et `backend`. Inutile de construire une image si le code est déjà cassé. |
| `docker/setup-buildx-action@v3` | Active Docker Buildx, nécessaire au cache avancé. |
| `push: false` | L'image est **construite mais jamais publiée** : le job vérifie seulement que le `Dockerfile` fonctionne. |
| `tags: lovelace-ceramique:ci` | Nom local temporaire de l'image dans le runner. |
| `cache-from` / `cache-to: type=gha` | Réutilise les couches Docker déjà construites en les stockant dans le cache de GitHub Actions. `mode=max` met en cache toutes les couches, y compris celles des stages intermédiaires. |

Sans paramètre `context` ni `file`, l'action construit le `Dockerfile` **à la racine du dépôt**, avec le contexte racine. Sans `target`, c'est le **dernier stage** du Dockerfile qui est produit : tant que `production` est le dernier stage, la CI construit donc l'image de production du backend PHP. L'image du frontend (`frontend/Dockerfile`) n'est pas construite par ce job.

### Reproduire la CI en local

| Job | Équivalent en local |
| --- | ------------------- |
| `secrets-scan` | `gitleaks detect --source . -v` (si gitleaks est installé) |
| `frontend` | `docker compose exec frontend npm run lint`, puis `docker compose exec frontend npm test -- --run`, puis `docker compose exec frontend npm run build` |
| `backend` | `./scripts/backend.sh test` et `docker compose exec php composer validate --strict` |
| `docker` | `docker build -t lovelace-ceramique:ci .` |

### Exiger la CI avant la fusion

Pour qu'une PR ne puisse pas être fusionnée si la CI échoue, activer une **règle de protection de branche** sur `main` (et `dev`) dans **Settings → Branches** (ou **Rules → Rulesets**), puis cocher **Require status checks to pass before merging** et sélectionner les quatre jobs : `Secrets (gitleaks)`, `Frontend (lint + build)`, `Backend (PHP)` et `Docker (build sans push)`. Cette règle complète l'approbation obligatoire décrite en [section 7](#7-contribution-et-conventions-git).

### Points d'attention et pistes d'amélioration

Quelques incohérences relevées dans le workflow actuel, à corriger ou à confirmer :

- **Identifiants PostgreSQL du job `backend`** : le service crée l'utilisateur `usertest` (mot de passe `pwdtest`), alors que l'application reçoit `DB_USER: test` et `DB_PASSWORD: test`, et que le healthcheck utilise `-U test`. Le healthcheck passe malgré tout (`pg_isready` ne vérifie pas le rôle), mais toute connexion réelle de l'application échouera. Aligner les valeurs, par exemple `DB_USER: usertest`, `DB_PASSWORD: pwdtest` et `--health-cmd "pg_isready -U usertest -d test"`. Ces identifiants sont fictifs et propres à la CI.
- **Version de Node** : la CI utilise Node 22, alors que l'image Docker du frontend utilise `node:24-alpine`. Harmoniser pour tester dans les mêmes conditions que le développement.
- **Tables de la base de test** : le job ne charge pas `docs/MPD.sql`. Si des tests PHP lisent ou écrivent en base, ajouter une étape qui applique ce schéma avant `composer test`.
- **`JWT_SECRET`** : il n'est pas défini dans le job `backend`. Si des tests utilisent l'authentification, ajouter une valeur factice d'au moins 43 caractères dans `env` (jamais le secret réel).
- **Cache Composer** : sur les runners Ubuntu, Composer peut utiliser `~/.cache/composer` plutôt que `~/.composer/cache`. Si le cache ne semble jamais restauré, récupérer le chemin réel avec `composer config cache-files-dir`.
- **Branches surveillées** : le workflow cible `dev` et `main`, alors que la section 7 ne décrit que `main`. Confirmer l'usage d'une branche `dev` dans l'équipe et aligner la documentation.
- **Versions des actions** : elles sont fixées sur un tag majeur (`@v4`, `@v3`…). Pour un niveau de sécurité supérieur, on peut les épingler sur un hash de commit.

### Ajouter ou modifier une étape

1. Créer une branche `chore/ci-...` (voir [conventions de nommage](#nommage-des-branches)).
2. Modifier `.github/workflows/ci.yml`.
3. Ouvrir une pull request : le workflow modifié s'exécute sur la PR, ce qui permet de le tester avant fusion.
4. Si le nom d'un job change (`name:`), mettre à jour les vérifications requises dans la protection de branche.