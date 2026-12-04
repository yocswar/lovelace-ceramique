<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\JwtAuth;
use Firebase\JWT\JWT;
use PHPUnit\Framework\TestCase;

final class JwtAuthTest extends TestCase
{
    private string $secret;
    private array $claire = ['id' => 1, 'identifiant' => 'claire', 'role' => 'Administrateur'];

    protected function setUp(): void
    {
        // ✅ FIX 1 : 32 caractères minimum pour HS256 (était 31)
        $this->secret = 'secret-test-unitaire-12345678901';
        putenv("JWT_SECRET={$this->secret}");
    }

    protected function tearDown(): void
    {
        // Nettoyer les globals après chaque test (isolation)
        unset($_SERVER['HTTP_AUTHORIZATION']);
        unset($_SERVER['REDIRECT_HTTP_AUTHORIZATION']);
        putenv('JWT_SECRET');
    }

    /** Génère un vrai token HS256 signé avec le secret de test. */
    private function genererToken(array $claims, ?\DateTimeInterface $exp = null): string
    {
        $payload = $claims;
        $payload['exp'] = $exp?->getTimestamp() ?? (time() + 3600);
        return JWT::encode($payload, $this->secret, 'HS256');
    }

    // ──────────────────────────────────────────────
    //  Nominal
    // ──────────────────────────────────────────────

    public function test_token_valide_renvoie_les_claims(): void
    {
        $token = $this->genererToken(['sub' => 1, 'identifiant' => 'claire', 'role' => 'admin']);
        $_SERVER['HTTP_AUTHORIZATION'] = "Bearer {$token}";

        $result = JwtAuth::utilisateurConnecte();

        $this->assertIsArray($result);
        $this->assertSame(1, $result['sub']);
        $this->assertSame('claire', $result['identifiant']);
        $this->assertSame('admin', $result['role']);
    }

    // ──────────────────────────────────────────────
    //  Absence de header
    // ──────────────────────────────────────────────

    // ✅ FIX 2 : typo "uthorisation" → "authorization"
    public function test_sans_header_authorisation_renvoie_null(): void
    {
        $result = JwtAuth::utilisateurConnecte();
        $this->assertNull($result);
    }

    // ──────────────────────────────────────────────
    //  Header malformé
    // ──────────────────────────────────────────────

    public function test_header_sans_bearer_renvoie_null(): void
    {
        $_SERVER['HTTP_AUTHORIZATION'] = 'Token abc123';

        $result = JwtAuth::utilisateurConnecte();
        $this->assertNull($result);
    }

    public function test_header_vide_renvoie_null(): void
    {
        $_SERVER['HTTP_AUTHORIZATION'] = '';

        $result = JwtAuth::utilisateurConnecte();
        $this->assertNull($result);
    }

    // ──────────────────────────────────────────────
    //  Secret non configuré
    // ──────────────────────────────────────────────

    public function test_sans_secret_jwt_renvoie_null(): void
    {
        putenv('JWT_SECRET'); // retire la variable
        $token = $this->genererToken(['sub' => 1]);
        $_SERVER['HTTP_AUTHORIZATION'] = "Bearer {$token}";

        $result = JwtAuth::utilisateurConnecte();
        $this->assertNull($result);
    }

    public function test_secret_jwt_vide_renvoie_null(): void
    {
        // ✅ FIX 3 : secret VRAIMENT vide (était un secret de 44 caractères)
        putenv('JWT_SECRET=');
        $token = $this->genererToken(['sub' => 1]);
        $_SERVER['HTTP_AUTHORIZATION'] = "Bearer {$token}";

        $result = JwtAuth::utilisateurConnecte();
        $this->assertNull($result);
    }

    // ──────────────────────────────────────────────
    //  Secret différent
    // ──────────────────────────────────────────────

    public function test_token_signe_avec_autre_secret_renvoie_null(): void
    {
        // On signe le token avec le secret normal...
        $token = $this->genererToken(['sub' => 1]);

        // ...mais on change le secret que JwtAuth lira pour valider
        putenv('JWT_SECRET=un-autre-secret-bien-plus-long-que-32c');
        $_SERVER['HTTP_AUTHORIZATION'] = "Bearer {$token}";

        $result = JwtAuth::utilisateurConnecte();
        $this->assertNull($result);
    }

    // ──────────────────────────────────────────────
    //  Token expiré
    // ──────────────────────────────────────────────

    public function test_token_expiré_renvoie_null(): void
    {
        $expire = new \DateTimeImmutable('-1 hour');
        $token = $this->genererToken(['sub' => 1], $expire);
        $_SERVER['HTTP_AUTHORIZATION'] = "Bearer {$token}";

        $result = JwtAuth::utilisateurConnecte();
        $this->assertNull($result);
    }

    // ──────────────────────────────────────────────
    //  REDIRECT_ header (Apache mod_rewrite)
    // ──────────────────────────────────────────────

    public function test_utilise_redirect_header_si_http_absent(): void
    {
        $token = $this->genererToken(['sub' => 42, 'identifiant' => 'claire']);
        $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] = "Bearer {$token}";

        $result = JwtAuth::utilisateurConnecte();

        $this->assertIsArray($result);
        $this->assertSame(42, $result['sub']);
    }

    // ──────────────────────────────────────────────
    //  Bearer minuscule
    // ──────────────────────────────────────────────

    public function test_bearer_minuscule_est_accepte(): void
    {
        $token = $this->genererToken(['sub' => 7, 'identifiant' => 'claire']);
        $_SERVER['HTTP_AUTHORIZATION'] = "bearer {$token}";

        $result = JwtAuth::utilisateurConnecte();

        $this->assertIsArray($result);
        $this->assertSame(7, $result['sub']);
    }

    // ──────────────────────────────────────────────
    //  Création du token
    // ──────────────────────────────────────────────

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
