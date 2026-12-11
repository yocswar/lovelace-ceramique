# Procédure d’incident
 
**Quand l’appliquer :** erreur 5xx, page blanche, tests rouges en CI, service instable ou suspicion de faille de sécurité.
 
**Règles à garder en tête**
 
- Ne **jamais** utiliser `docker compose down -v` : les données de la base seraient perdues.
- Collecter les logs **avant** de redémarrer ou de reconstruire.
- Masquer les secrets, jetons, mots de passe et données personnelles avant tout partage.
 
## 1. Détecter
 
Un utilisateur ou la CI signale un problème. Noter l’heure, le symptôme, la page ou la route concernée et la dernière modification connue.
 
## 2. Qualifier
 
```bash
docker compose ps
```
 
Statut attendu : **healthy**. Repérer les services non healthy ou qui redémarrent en boucle.
 
## 3. Collecter les logs
 
```bash
docker compose logs <service> --tail 200
```
 
Partager la sortie utile, après masquage, dans le canal d’équipe (Slack, Teams ou chat de groupe).
 
## 4. Contenir
 
Si un service est instable :
 
```bash
docker compose restart <service>
```
 
En dernier recours :
 
```bash
docker compose down && docker compose up -d --build
```
 
## 5. Diagnostiquer
 
```bash
docker compose exec postgres pg_isready   # état de la base
docker compose exec php env               # variables d'environnement
```
 
La seconde commande affiche les secrets en clair : **ne pas copier sa sortie** dans le canal.
 
| Symptôme | Où regarder | Commande ou accès |
|---|---|---|
| Frontend inaccessible | Logs Vite | `docker compose logs frontend` |
| API 500, erreur PHP | Logs PHP-FPM | `docker compose logs php` |
| Nginx refuse la connexion | Logs Nginx | `docker compose logs nginx` |
| Base inatteignable | Logs PostgreSQL | `docker compose logs postgres` |
| État global des services | Docker | `docker compose ps` |
| Classe PHP introuvable | Autoloader Composer | `docker compose exec php composer dump-autoload` |
| Erreur JWT ou authentification | Variable d’environnement | Vérifier `JWT_SECRET` dans `.env` (43 caractères minimum) |
| Test en échec (frontend) | Sortie Vitest | `docker compose exec frontend npm test -- --run` |
| Test en échec (backend) | Sortie PHPUnit | `./scripts/backend.sh test` |
| Image frontend périmée | Reconstruction | `docker compose up -d --build frontend` |
| Secrets ou dépendances en échec | CI GitHub | Actions → dernier run → étapes `npm audit` / `composer audit` |
 
Isoler la cause : configuration, dépendance, migration de base, secret manquant ou code.
 
## 6. Corriger
 
1. Appliquer le correctif (code, configuration ou `.env`).
2. Relancer avec `docker compose up -d` (un simple `restart` ne recharge pas le `.env`).
3. Valider :
 
```bash
curl -i http://localhost:8080/api/healthcheck
docker compose ps
```
 
4. Relancer les tests frontend et backend.
 
## 7. Communiquer
 
Informer l’équipe dans le canal dédié : **cause, action prise, statut**. Si la cause est un bug de code, créer une issue GitHub rétroactive.
 
Modèle de message :
 
> **Incident :** …
> **Début / fin :** …
> **Impact :** …
> **Cause :** …
> **Action prise :** …
> **Statut :** résolu / contourné / en cours
> **Issue :** …
 
## Cas particulier : incident de sécurité
 
- Prévenir l’équipe immédiatement et conserver une copie complète des logs, en accès restreint.
- Couper l’accès au service touché (`docker compose stop <service>`).
- Changer les secrets potentiellement exposés (`JWT_SECRET`, mot de passe de la base), puis redéployer.
- Si des données personnelles sont concernées, avertir le responsable du traitement : le RGPD prévoit en principe une notification à la CNIL sous 72 h.
 
## Annexe : état des vulnérabilités
 
| Vulnérabilité | Statut |
|---|---|
| XSS | Déclaré non vulnérable, **justification à revoir** : `JSON.stringify` ne protège pas à lui seul contre le XSS. Vérifier l’échappement à l’affichage et l’absence de `dangerouslySetInnerHTML` ou `innerHTML` avec des données utilisateur |
| Injection SQL | Non vulnérable (requêtes préparées via PDO) |
| CSRF | **Vulnérable** : tâche créée, en cours d’assignation |
| IDOR | **Partiellement vulnérable** : tâche créée, en cours d’assignation |
| Brute force | **Vulnérable** : tâche créée, en cours d’assignation |
 