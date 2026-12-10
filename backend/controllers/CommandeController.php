<?php
// Contrôleur des commandes : reçoit la requête, vérifie le token et les données, demande au modèle, répond via la vue.
// POST /api/commandes  → crée une commande et ses tickets
//
// Corps attendu du POST :
// { "nom_client": "Mme Martin", "pieces": [ { "piece_id": 3, "quantite": 2 }, ... ] }

declare(strict_types=1);

namespace App\Controllers;

use App\Models\CommandeModel;
use App\Models\PieceModel;
use App\Services\JwtAuth;
use App\Services\CommandeValidator;
use App\Views\CommandeView;
use PDO;
use Throwable;

final class CommandeController
{

    private CommandeView $view;

    public function __construct()
    {
        $this->view = new CommandeView();
    }

    // GET /api/commandes
    public function index(): void
    {
        $utilisateur = JwtAuth::utilisateurConnecte();
        if ($utilisateur === null) {
            $this->view->error(401, 'Authentification requise');
            return;
        }

        $id = (int) ($_GET['id'] ?? 0);

        if ($id == 0) {
            $this->view->error(400, "ID d'organisation nul ou invalide");
            return;
        }

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $commandeModel = new CommandeModel($pdo);

            $this->view->retourCommandes($commandeModel->recupererCommandesEnCours($id));
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error((int) $e->getCode(), 'Erreur lors de la récupération des commandes');
        }
    }
// GET /api/commandes/historique
public function historique(): void
{
     $id = (int) ($_GET['id'] ?? 0);
     if ($id == 0) {
     $this->view->error(400, "ID d'organisation nul ou invalide");
     return;
     }

    $dateDebut = isset($_GET['date_debut']) && $_GET['date_debut'] !== ''
        ? (string) $_GET['date_debut'] : null;
    $dateFin   = isset($_GET['date_fin']) && $_GET['date_fin'] !== ''
        ? (string) $_GET['date_fin'] : null;

    try {
        /** @var PDO $pdo */
        $pdo = require __DIR__ . '/../config/db.php';
        $commandeModel = new CommandeModel($pdo);
        $resultat = $commandeModel->recupererCommandesFinalisees($id, $dateDebut, $dateFin);
        $this->view->retourCommandes($resultat);
    } catch (Throwable $e) {
        error_log($e->getMessage());
        $this->view->error((int) $e->getCode(), 'Erreur lors de la récupération de l\'historique');
    }
}

    // POST /api/commandes
    public function creer(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->view->error(405, 'Méthode non autorisée');
            return;
        }

        $utilisateur = JwtAuth::utilisateurConnecte();
        if ($utilisateur === null) {
            $this->view->error(401, 'Authentification requise');
            return;
        }

        $payload = json_decode((string) file_get_contents('php://input'), true);
        if (!is_array($payload)) {
            $this->view->error(400, 'Corps JSON invalide');
            return;
        }

        $nomClient = trim((string) ($payload['nom_client'] ?? ''));
        $pieces = (array) ($payload['pieces'] ?? []);

        $erreurs = (new CommandeValidator())->valider($nomClient, $pieces);
        if ($erreurs !== []) {
            $this->view->error(422, $erreurs[0]);
            return;
        }

        $lignes = array_map(
            fn ($ligne) => ['piece_id' => (int) $ligne['piece_id'], 'quantite' => (int) $ligne['quantite']],
            $pieces,
        );

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            if (!(new PieceModel($pdo))->tousExistent(array_column($lignes, 'piece_id'))) {
                $this->view->error(422, 'Une des pièces demandées n\'existe pas');
                return;
            }

            $commandeModel = new CommandeModel($pdo);

            $etapeId = $commandeModel->premiereEtapeId();
            if ($etapeId === null) {
                error_log('Création de commande impossible : la table etape est vide');
                $this->view->error(500, 'Configuration des étapes manquante');
                return;
            }

            $resultat = $commandeModel->creerAvecTickets($nomClient, (int) $utilisateur['sub'], $lignes, $etapeId);

            $this->view->creee($resultat['commande_id'], $resultat['nb_tickets']);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Impossible de créer la commande');
        }
    }

    public function finaliser(): void
    {
        $utilisateur = JwtAuth::utilisateurConnecte();

        if ($utilisateur === null) {
            $this->view->error(401, 'Authentification requise');
            return;
        }

        $data = json_decode(file_get_contents('php://input'), true);
        $commandeId = (int) ($data['id'] ?? 0);

        try {
            $pdo = require __DIR__ . '/../config/db.php';
            $commandeModel = new CommandeModel($pdo);

            if (!$commandeModel->finaliserCommande($commandeId, (int) $utilisateur['sub'])) {
                $this->view->error(400, 'Impossible de finaliser la commande');
                return;
            }

            $this->view->finalisee($commandeId);

        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Erreur lors de la finalisation');
        }
    }
}
