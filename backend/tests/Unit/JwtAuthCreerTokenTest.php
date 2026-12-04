<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\JwtAuth;
use PHPUnit\Framework\TestCase;

final class JwtAuthCreerTokenTest extends TestCase
{
    private array $claire = ['id' => 1, 'identifiant' => 'claire', 'role' => 'Administrateur'];

    protected function setUp(): void
    {
        putenv('JWT_SECRET=secret-test-unitaire-12345678901');
    }

    protected function tearDown(): void
    {
        unset($_SERVER['HTTP_AUTHORIZATION']);
        putenv('JWT_SECRET');
    }

    // Aller-retour : ce que creerToken écrit, utilisateurConnecte doit le relire à l'identique
    public function test_le_jeton_cree_est_relu_avec_les_bonnes_infos(): void
    {
        $_SERVER['HTTP_AUTHORIZATION'] = 'Bearer ' . JwtAuth::creerToken($this->claire);

        $claims = JwtAuth::utilisateurConnecte();

        $this->assertSame(1, $claims['sub']);
        $this->assertSame('claire', $claims['identifiant']);
        $this->assertSame('Administrateur', $claims['role']);
    }

    public function test_le_jeton_expire_apres_8_heures(): void
    {
        $_SERVER['HTTP_AUTHORIZATION'] = 'Bearer ' . JwtAuth::creerToken($this->claire);

        $claims = JwtAuth::utilisateurConnecte();

        $this->assertSame(8 * 60 * 60, $claims['exp'] - $claims['iat']);
    }

    public function test_sans_secret_renvoie_null(): void
    {
        putenv('JWT_SECRET');

        $this->assertNull(JwtAuth::creerToken($this->claire));
    }
}