<?php

declare(strict_types=1);

namespace App\Services;

final class CommandeValidator
{
    /**
     * Vérifie les données de création d'une commande.
     * Renvoie une liste d'erreurs. Liste vide = données OK.
     *
     * @return list<string>
     */
    public function valider(
        string $nomClient,
        int $pieceId,
        int $quantite,
        array $lignes,
    ): array {
        $erreurs = [];

        if ($nomClient === '' || mb_strlen($nomClient) > 100) {
            $erreurs[] = 'Le nom du client est obligatoire (100 caractères maximum)';
        }

        if ($pieceId <= 0) {
            $erreurs[] = 'Chaque pièce doit avoir un identifiant valide et une quantité entre 1 et ' . self::QUANTITE_MAX); //QUANTITE_MAX = 50 
        }

        if ($quantite === '' || mb_strlen($quantite) < 1) {
            $erreurs[] = 'La quantite doit être s';
        }

        if ($lignes === []|| mb_strlen($quantite) < 1) {
            $erreurs[] = 'La quantite doit être s';
        }

        return $erreurs;
    }
}
