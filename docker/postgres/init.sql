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

