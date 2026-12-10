FROM dpage/pgadmin4:9

# OWASP A03 - Mise à jour des paquets système
USER root
RUN apk upgrade --no-cache

# Rétablissement de l'utilisateur non-root
USER 5050