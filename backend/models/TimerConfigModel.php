<?php
// Modèle des timers configurés (table timer_config) : une durée par étape et par pièce, propre à chaque atelier.

declare(strict_types=1);

namespace App\Models;

use PDO;

final class TimerConfigModel
{
    public function __construct(private PDO $pdo) {}

    //#109 : le front en a besoin pour savoir quelle carte, dans quelle colonne, propose un timer
    public function findByOrganisation(int $organisationId): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT etape_id, piece_id, duree_minutes
            FROM timer_config
            WHERE organisation_id = :organisation_id'
        );
        $stmt->execute(['organisation_id' => $organisationId]);

        return $stmt->fetchAll();
    }
}
