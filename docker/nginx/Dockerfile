FROM nginx:1-alpine-slim

# OWASP A03 - Mise à jour des paquets système
RUN apk upgrade --no-cache

COPY nginx.conf /etc/nginx/nginx.conf
COPY default.conf /etc/nginx/conf.d/default.conf