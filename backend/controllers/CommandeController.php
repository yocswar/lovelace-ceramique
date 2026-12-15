<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\CommandeModel;
use App\Models\PieceModel;
use App\Models\UtilisateurModel;
use App\Services\Autorisation;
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
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $autorisation = new Autorisation(
                new UtilisateurModel($pdo)
            );

            $utilisateur = $autorisation->utilisateurConnecte();

            if ($utilisateur === null) {
                $this->view->error(401, 'Authentification requise');
                return;
            }

            $commandeModel = new CommandeModel($pdo);

            $commandes = $commandeModel->recupererCommandesEnCours(
                (int) $utilisateur['organisation_id']
            );

            $this->view->retourCommandes($commandes);
        } catch (Throwable $e) {
            error_log($e->getMessage());

            $this->view->error(
                500,
                'Erreur lors de la récupération des commandes'
            );
        }
    }

    // GET /api/commandes/historique?date_debut=YYYY-MM-DD&date_fin=YYYY-MM-DD
    public function historique(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $autorisation = new Autorisation(
                new UtilisateurModel($pdo)
            );

            $utilisateur = $autorisation->utilisateurConnecte();

            if ($utilisateur === null) {
                $this->view->error(401, 'Authentification requise');
                return;
            }

            $dateDebut = trim((string) ($_GET['date_debut'] ?? ''));
            $dateFin = trim((string) ($_GET['date_fin'] ?? ''));

            foreach ([$dateDebut, $dateFin] as $date) {
                if ($date !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                    $this->view->error(422, 'Format de date invalide (AAAA-MM-JJ attendu)');
                    return;
                }
            }

            // L'organisation vient du token, jamais du paramètre "id" envoyé par le client
            $commandes = (new CommandeModel($pdo))->recupererHistorique(
                (int) $utilisateur['organisation_id'],
                $dateDebut !== '' ? $dateDebut : null,
                $dateFin !== '' ? $dateFin : null
            );

            $this->view->retourCommandes($commandes);
        } catch (Throwable $e) {
            error_log($e->getMessage());

            $this->view->error(
                500,
                'Erreur lors de la récupération de l\'historique'
            );
        }
    }

    // POST /api/commandes
    public function creer(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->view->error(405, 'Méthode non autorisée');
            return;
        }

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $autorisation = new Autorisation(
                new UtilisateurModel($pdo)
            );

            $utilisateur = $autorisation->utilisateurConnecte();

            if ($utilisateur === null) {
                $this->view->error(401, 'Authentification requise');
                return;
            }

            $payload = json_decode(
                (string) file_get_contents('php://input'),
                true
            );

            if (!is_array($payload)) {
                $this->view->error(400, 'Corps JSON invalide');
                return;
            }

            $nomClient = trim((string) ($payload['nom_client'] ?? ''));
            $pieces = (array) ($payload['pieces'] ?? []);

            $erreurs = (new CommandeValidator())->valider(
                $nomClient,
                $pieces
            );

            if ($erreurs !== []) {
                $this->view->error(422, $erreurs[0]);
                return;
            }

            $lignes = array_map(
                fn($ligne) => [
                    'piece_id' => (int) $ligne['piece_id'],
                    'quantite' => (int) $ligne['quantite'],
                ],
                $pieces,
            );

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

            $resultat = $commandeModel->creerAvecTickets(
                $nomClient,
                (int) $utilisateur['id'],
                $lignes,
                $etapeId
            );

            $this->view->creee(
                $resultat['commande_id'],
                $resultat['nb_tickets']
            );
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Impossible de créer la commande');
        }
    }

    // PATCH /api/commandes
    public function finaliser(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $autorisation = new Autorisation(
                new UtilisateurModel($pdo)
            );

            $utilisateur = $autorisation->utilisateurConnecte();

            if ($utilisateur === null) {
                $this->view->error(401, 'Authentification requise');
                return;
            }

            $data = json_decode(
                (string) file_get_contents('php://input'),
                true
            );

            $commandeId = (int) ($data['id'] ?? 0);

            $commandeModel = new CommandeModel($pdo);

            if (!$commandeModel->finaliserCommande(
                $commandeId,
                (int) $utilisateur['id']
            )) {
                $this->view->error(
                    400,
                    'Impossible de finaliser la commande'
                );
                return;
            }

            $this->view->finalisee($commandeId);
        } catch (Throwable $e) {
            error_log($e->getMessage());

            $this->view->error(
                500,
                'Erreur lors de la finalisation'
            );
        }
    }
}