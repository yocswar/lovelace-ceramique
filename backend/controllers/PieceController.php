<?php

// Contrôleur des pièces : vérifie l'utilisateur et retourne le catalogue.

declare(strict_types=1);

namespace App\Controllers;

use App\Models\PieceModel;
use App\Models\UtilisateurModel;
use App\Services\Autorisation;
use App\Views\PieceView;
use PDO;
use Throwable;

final class PieceController
{
    private PieceView $view;

    public function __construct()
    {
        $this->view = new PieceView();
    }

    public function index(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $autorisation = new Autorisation(
                new UtilisateurModel($pdo)
            );

            if ($autorisation->utilisateurConnecte() === null) {
                $this->view->error(401, 'Authentification requise');
                return;
            }

            $this->view->liste(
                (new PieceModel($pdo))->findAll()
            );
        } catch (Throwable $e) {
            error_log($e->getMessage());

            $this->view->error(
                500,
                'Impossible de charger les pièces'
            );
        }
    }
}
