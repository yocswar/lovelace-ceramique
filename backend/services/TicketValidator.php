<?php

declare(strict_types=1);

namespace App\Services;

// Règles d'ajout de pièces à une commande existante, testables sans base ni HTTP.
final class TicketValidator
{
    /** @return list<string> Messages d'erreur, liste vide si tout est valide */
    public function validerAjout(int $commandeId, int $pieceId, int $quantite): array
    {
        $erreurs = [];

        if ($commandeId <= 0 || $pieceId <= 0) {
            $erreurs[] = 'Commande ou pièce invalide';
        }

        // Même limite qu'à la création de commande : une seule source de vérité
        $max = CommandeValidator::QUANTITE_MAX;
        if ($quantite < 1 || $quantite > $max) {
            $erreurs[] = 'La quantité doit être comprise entre 1 et ' . $max;
        }

        return $erreurs;
    }
}
