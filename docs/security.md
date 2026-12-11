Gestion des secrets et des permissions

 --- Authentification ---

# Générer une valeur aléatoire pour le JWT_SECRET.
A ne pas commiter ni partager un secret réel : 
openssl rand -base64 32

# JWT_SECRET : à changer tous les 90 jours en production
# Conséquence : Invalide les tokens existants
# Si l'app est sous Docker, la mise à jour de l'app sera prise en compte suite au redémarrage du conteneur.

--- Permissions ---

# Création de l'utilisateur applicatif
CREATE USER lovelace_app
WITH PASSWORD :'app_db_password';

# Autoriser la connexion à la base quelque soit les paramètres par défaut de postrgesql
GRANT CONNECT ON DATABASE lovelace
TO lovelace_app;

# Autoriser la lecture, la modification et la suppression des tables existantes
GRANT SELECT, INSERT, UPDATE, DELETE
ON ALL TABLES IN SCHEMA public
TO lovelace_app;

# Autoriser l'utilisateur à accéder aux objets du schéma public.
# USAGE permet d'utiliser le schéma, mais pas d'y créer des tables.
GRANT USAGE ON SCHEMA public
TO lovelace_app;

# Pour pouvoir générer automatiquement les identifiants (id) SERIAL lors de l'insertion de nouvelles lignes dans les tables.
# USAGE permet de générer les identifiants et SELECT de consulter leur valeur.
GRANT USAGE, SELECT
ON ALL SEQUENCES IN SCHEMA public
TO lovelace_app;
