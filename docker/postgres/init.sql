-- Données de référence nécessaires au fonctionnement de l'application.

BEGIN;

-- Étapes de fabrication.
-- Les identifiants historiques sont conservés pour rester
-- compatibles avec les données de démonstration.

INSERT INTO etape (nom, ordre) VALUES
    ('Façonnage', 2),
    ('Séchage', 3),
    ('Cuisson biscuit', 5),
    ('Émaillage', 6),
    ('Cuisson émail', 7),
    ('Terminé', 8),
    ('À faire', 1),
    ('Décor', 4),
    ('Perte', 9);

-- Catalogue initial des pièces.

INSERT INTO piece (nom) VALUES
    ('Tasse'),
    ('Bol'),
    ('Assiette'),
    ('Vase'),
    ('Saladier'),
    ('Mug'),
    ('Théière'),
    ('Plat');

COMMIT;

-- Création de l'utilisateur applicatif
CREATE USER lovelace_app
WITH PASSWORD 'app_db_password';

-- Autoriser la connexion à la base quelque soit les paramètres par défaut de postrgesql
GRANT CONNECT ON DATABASE lovelace
TO lovelace_app;

-- Autoriser la lecture, la modification et la suppression des tables existantes
GRANT SELECT, INSERT, UPDATE, DELETE
ON ALL TABLES IN SCHEMA public
TO lovelace_app;

-- Autoriser l'utilisateur à accéder aux objets du schéma public.
-- USAGE permet d'utiliser le schéma, mais pas d'y créer des tables.
GRANT USAGE ON SCHEMA public
TO lovelace_app;

-- Pour pouvoir générer automatiquement les identifiants (id) SERIAL
-- lors de l'insertion de nouvelles lignes dans les tables.
-- USAGE permet de générer les identifiants et SELECT de consulter leur valeur.
GRANT USAGE, SELECT
ON ALL SEQUENCES IN SCHEMA public
TO lovelace_app;