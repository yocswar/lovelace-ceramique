Gestion des secrets et des permissions

 --- Authentification ---

# Générer une valeur aléatoire pour le JWT_SECRET.
A ne pas commiter ni partager un secret réel : 
openssl rand -base64 32

# JWT_SECRET : à changer tous les 90 jours en production
# Conséquence : Invalide les tokens existants
# Si l'app est sous Docker, la mise à jour de l'app sera prise en compte suite au redémarrage du conteneur.

--- Permissions ---

