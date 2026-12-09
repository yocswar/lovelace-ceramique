<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\CommandeValidator;
use App\Services\TicketValidator;
use PHPUnit\Framework\TestCase;

final class TicketValidatorTest extends TestCase
{
    private TicketValidator $validator;

    protected function setUp(): void
    {
        $this->validator = new TicketValidator();
    }

    public function test_ajout_valide_renvoie_aucune_erreur(): void
    {
        $this->assertSame([], $this->validator->validerAjout(1, 3, 2));
    }

    public function test_commande_invalide_est_refusee(): void
    {
        $erreurs = $this->validator->validerAjout(0, 3, 2);

        $this->assertContains('Commande ou pièce invalide', $erreurs);
    }

    public function test_piece_invalide_est_refusee(): void
    {
        $erreurs = $this->validator->validerAjout(1, 0, 2);

        $this->assertContains('Commande ou pièce invalide', $erreurs);
    }

    public function test_quantite_zero_est_refusee(): void
    {
        $erreurs = $this->validator->validerAjout(1, 3, 0);

        $this->assertContains('La quantité doit être comprise entre 1 et 50', $erreurs);
    }

    // La limite vient de CommandeValidator : si elle change, l'ajout de pièce suit
    public function test_quantite_max_acceptee_et_max_plus_un_refusee(): void
    {
        $max = CommandeValidator::QUANTITE_MAX;

        $this->assertSame([], $this->validator->validerAjout(1, 3, $max));
        $this->assertNotSame([], $this->validator->validerAjout(1, 3, $max + 1));
    }
}