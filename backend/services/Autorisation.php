<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\UtilisateurModel;

final class Autorisation
{
    public function __construct(
        private UtilisateurModel $utilisateurModel,
    ) {}

    // Récupère l'utilisateur actuel à partir du JWT.
    public function utilisateurConnecte(): ?array
    {
        $claims = JwtAuth::utilisateurConnecte();

        if ($claims === null) {
            return null;
        }

        $id = $claims['sub'] ?? null;

        if (!is_int($id) || $id <= 0) {
            return null;
        }

        return $this->utilisateurModel->trouverParId($id);
    }

    // Vérifie le rôle actuel de l'utilisateur.
    public function estAdministrateur(array $utilisateur): bool
    {
        return ($utilisateur['role'] ?? null) === 'Administrateur';
    }
}
