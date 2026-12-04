<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\CommandeValidator;
use PHPUnit\Framework\TestCase;

final class CommandeValidatorTest extends TestCase
{
    private CommandeValidator $validator;

    protected function setUp(): void
    {
        $this->validator = new CommandeValidator();
    }

    public function test_commande_valide_renvoie_aucune_erreur(): void
    {
        $erreurs = $this->validator->valider('Mme Martin', [['piece_id' => 3, 'quantite' => 2]]);

        $this->assertSame([], $erreurs);
    }

    public function test_nom_client_vide_est_refuse(): void
    {
        $erreurs = $this->validator->valider('', [['piece_id' => 3, 'quantite' => 2]]);

        $this->assertContains('Le nom du client est obligatoire (100 caractères maximum)', $erreurs);
    }

    public function test_nom_client_de_101_caracteres_est_refuse(): void
    {
        $erreurs = $this->validator->valider(str_repeat('a', 101), [['piece_id' => 3, 'quantite' => 2]]);

        $this->assertNotSame([], $erreurs);
    }

    public function test_commande_sans_piece_est_refusee(): void
    {
        $erreurs = $this->validator->valider('Mme Martin', []);

        $this->assertContains('Une commande doit contenir au moins une pièce', $erreurs);
    }

    public function test_quantite_zero_est_refusee(): void
    {
        $erreurs = $this->validator->valider('Mme Martin', [['piece_id' => 3, 'quantite' => 0]]);

        $this->assertNotSame([], $erreurs);
    }

    // Limites : 50 est la valeur maximale autorisée, 51 doit être refusé
    public function test_quantite_max_acceptee_et_max_plus_un_refusee(): void
    {
        $max = CommandeValidator::QUANTITE_MAX;

        $this->assertSame([], $this->validator->valider('Mme Martin', [['piece_id' => 3, 'quantite' => $max]]));
        $this->assertNotSame([], $this->validator->valider('Mme Martin', [['piece_id' => 3, 'quantite' => $max + 1]]));
    }

    public function test_piece_sans_identifiant_est_refusee(): void
    {
        $erreurs = $this->validator->valider('Mme Martin', [['quantite' => 2]]);

        $this->assertNotSame([], $erreurs);
    }
}