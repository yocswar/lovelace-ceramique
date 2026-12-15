# Base commune

FROM php:8.5-fpm-bookworm AS base

# Installation des dépendances système et PostgreSQL
RUN apt-get update \
    && apt-get upgrade -y \
    && apt-get install -y --no-install-recommends \
        libpq-dev \
        git \
        unzip \
        curl \
    && docker-php-ext-install -j$(nproc) pdo pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*

# Installation de Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Répertoire de travail du backend
WORKDIR /var/www/html

# Démarrage de PHP-FPM
CMD ["php-fpm"]


# Environnement de développement

FROM base AS development

# Version de Xdebug
ARG XDEBUG_VERSION=3.5.3

# Installation et activation de Xdebug
RUN pecl install xdebug-${XDEBUG_VERSION} \
    && docker-php-ext-enable xdebug

# Désactivation par défaut des fonctionnalités Xdebug
RUN echo "xdebug.mode=off" \
    > /usr/local/etc/php/conf.d/xdebug-mode.ini


# Environnement de production

FROM base AS production

# Copie des fichiers de dépendances
COPY backend/composer.json backend/composer.lock ./

# Installation des dépendances de production
RUN composer install \
    --no-dev \
    --no-interaction \
    --prefer-dist \
    --no-autoloader

# Copie du code source
COPY backend/ ./

# Génération de l'autoload optimisé
RUN composer dump-autoload \
    --no-dev \
    --optimize