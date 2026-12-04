<?php

declare(strict_types=1);

namespace App\Services;

// Règles de création d'une commande, sorties du controller pour être testables sans base ni HTTP.
final class CommandeValidator
{
    public const QUANTITE_MAX = 50; // garde-fou contre une faute de frappe (500 au lieu de 5)

    /** @return list<string> Messages d'erreur, liste vide si tout est valide */
    public function valider(string $nomClient, array $pieces): array
    {
        $erreurs = [];

        if ($nomClient === '' || mb_strlen($nomClient) > 100) {
            $erreurs[] = 'Le nom du client est obligatoire (100 caractères maximum)';
        }

        if ($pieces === []) {
            $erreurs[] = 'Une commande doit contenir au moins une pièce';
        }

        foreach ($pieces as $ligne) {
            $pieceId = (int) ($ligne['piece_id'] ?? 0);
            $quantite = (int) ($ligne['quantite'] ?? 0);

            if ($pieceId <= 0 || $quantite < 1 || $quantite > self::QUANTITE_MAX) {
                $erreurs[] = 'Chaque pièce doit avoir un identifiant valide et une quantité entre 1 et ' . self::QUANTITE_MAX;
                break;
            }
        }

        return $erreurs;
    }
}
