<?php

// Contrôleur des tickets : reçoit la requête, vérifie les autorisations,
// demande aux modèles et répond via la vue.

declare(strict_types=1);

namespace App\Controllers;

use App\Models\CommandeModel;
use App\Models\EtapeModel;
use App\Models\PieceModel;
use App\Models\TicketModel;
use App\Models\UtilisateurModel;
use App\Services\Autorisation;
use App\Services\TicketValidator;
use App\Views\TicketView;
use PDO;
use Throwable;

final class TicketController
{
    private TicketView $view;

    public function __construct()
    {
        $this->view = new TicketView();
    }

    // Récupère l'utilisateur authentifié et répond 401 si la session est invalide.
    private function utilisateurConnecte(PDO $pdo): ?array
    {
        $autorisation = new Autorisation(new UtilisateurModel($pdo));
        $utilisateur = $autorisation->utilisateurConnecte();

        if ($utilisateur === null) {
            $this->view->error(401, 'Authentification requise');
        }

        return $utilisateur;
    }

    // US.14 : les étapes et les tickets d'une commande de l'organisation.
    public function index(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateur = $this->utilisateurConnecte($pdo);

            if ($utilisateur === null) {
                return;
            }

            $id = (int) ($_GET['id'] ?? 0);

            if ($id <= 0) {
                $this->view->error(400, 'Identifiant de commande invalide');
                return;
            }

            $ticketModel = new TicketModel($pdo);

            // Vérifie que la commande appartient à l'organisation.
            if (!$ticketModel->commandeAppartientALOrganisation(
                $id,
                (int) $utilisateur['id']
            )) {
                $this->view->error(404, 'Commande introuvable');
                return;
            }

            $etapes = (new EtapeModel($pdo))->findAll();
            $tickets = $ticketModel->findActifsFromCommand($id);

            $this->view->kanban($etapes, $tickets);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Impossible de charger les commandes');
        }
    }

    // US.12 : déplace un ticket vers une autre étape.
    public function changerEtape(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateur = $this->utilisateurConnecte($pdo);

            if ($utilisateur === null) {
                return;
            }

            $data = json_decode(file_get_contents('php://input'), true);
            $id = (int) ($data['id'] ?? 0);
            $etapeId = (int) ($data['etape_id'] ?? 0);

            if ($id <= 0 || $etapeId <= 0) {
                $this->view->error(400, 'Identifiant invalide');
                return;
            }

            $ticketModel = new TicketModel($pdo);
            $etapeModel = new EtapeModel($pdo);

            $ticket = $ticketModel->findById($id);

            // Vérifie l'existence du ticket et son appartenance à l'organisation.
            if (
                $ticket === null ||
                !$ticketModel->appartientALOrganisation(
                    $id,
                    (int) $utilisateur['id']
                )
            ) {
                $this->view->error(404, 'Ticket introuvable');
                return;
            }

            $commandeId = (int) $ticket['commande_id'];

            $etape = $etapeModel->findById($etapeId);

            if ($etape === null) {
                $this->view->error(404, 'Étape introuvable');
                return;
            }

            $ticketModel->updateEtape($id, $etapeId);

            $commandeModel = new CommandeModel($pdo);

            // Met à jour le statut de la commande.
            if ($ticketModel->verifTicketsFinalises($commandeId)) {
                $statutCommande = 'a_finaliser';
            } else {
                $statutCommande = 'en_cours';
            }

            $commandeModel->updateStatut($commandeId, $statutCommande);

            $this->view->etapeChangee($id, $etape, $statutCommande);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Impossible de changer l\'étape');
        }
    }

    // US.13 : recrée une pièce dans la même commande.
    public function recreer(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateur = $this->utilisateurConnecte($pdo);

            if ($utilisateur === null) {
                return;
            }

            $data = json_decode(file_get_contents('php://input'), true);
            $ticketPerduId = (int) ($data['ticket_id'] ?? 0);

            if ($ticketPerduId <= 0) {
                $this->view->error(400, 'Identifiant invalide');
                return;
            }

            $ticketModel = new TicketModel($pdo);
            $ticket = $ticketModel->findById($ticketPerduId);

            // Vérifie que le ticket appartient à l'organisation.
            if (
                $ticket === null ||
                !$ticketModel->appartientALOrganisation(
                    $ticketPerduId,
                    (int) $utilisateur['id']
                )
            ) {
                $this->view->error(404, 'Ticket introuvable');
                return;
            }

            $nouvelId = $ticketModel->recreer($ticketPerduId);

            if ($nouvelId === null) {
                $this->view->error(404, 'Ticket introuvable');
                return;
            }

            $commandeId = (int) $ticket['commande_id'];

            $commandeModel = new CommandeModel($pdo);
            $commandeModel->updateStatut($commandeId, 'en_cours');

            $this->view->ticketRecree($nouvelId);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Impossible de recréer la pièce');
        }
    }

    public function assignerUtilisateur(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateur = $this->utilisateurConnecte($pdo);

            if ($utilisateur === null) {
                return;
            }

            // Récupérer les données envoyées par React.
            $data = json_decode(file_get_contents('php://input'), true);

            if (!is_array($data)) {
                $this->view->error(400, 'Corps JSON invalide');
                return;
            }

            $ticketId = (int) ($data['id'] ?? 0);

            $utilisateurId = isset($data['utilisateur_id'])
                ? (int) $data['utilisateur_id']
                : null;

            if ($ticketId <= 0 || ($utilisateurId !== null && $utilisateurId <= 0)) {
                $this->view->error(400, 'Identifiant invalide');
                return;
            }

            $ticketModel = new TicketModel($pdo);

            if ($ticketModel->findById($ticketId) === null) {
                $this->view->error(404, 'Ticket introuvable');
                return;
            }

            // Vérifier que l'assignation est autorisée.
            if (!$ticketModel->verifierAssignation(
                $ticketId,
                $utilisateurId ?? (int) $utilisateur['id'],
                (int) $utilisateur['id']
            )) {
                $this->view->error(403, 'Assignation non autorisée');
                return;
            }

            // Enregistrer l'assignation.
            $ticketModel->assignerUtilisateur($ticketId, $utilisateurId);

            header('Content-Type: application/json');
            echo json_encode(['message' => 'Assignation enregistrée']);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Erreur lors de l’assignation');
        }
    }
    // US.16 : suppression logique d'un ticket.
    public function supprimer(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateur = $this->utilisateurConnecte($pdo);

            if ($utilisateur === null) {
                return;
            }

            $data = json_decode(file_get_contents('php://input'), true);
            $id = (int) ($data['id'] ?? 0);

            if ($id <= 0) {
                $this->view->error(400, 'Identifiant invalide');
                return;
            }

            $ticketModel = new TicketModel($pdo);
            $ticket = $ticketModel->findById($id);

            if ($ticket === null) {
                $this->view->error(404, 'Ticket introuvable');
                return;
            }

            // Vérifier l'appartenance du ticket à l'organisation.
            if (!$ticketModel->appartientALOrganisation(
                $id,
                (int) $utilisateur['id']
            )) {
                $this->view->error(403, 'Suppression non autorisée');
                return;
            }

            // Une commande doit garder au moins un ticket.
            if ($ticketModel->compterActifsDeLaCommande($id) <= 1) {
                $this->view->error(
                    409,
                    'Impossible de supprimer le dernier ticket de la commande'
                );
                return;
            }

            $ticketModel->supprimer($id);

            $commandeId = (int) $ticket['commande_id'];

            if ($ticketModel->verifTicketsFinalises($commandeId)) {
                $statutCommande = 'a_finaliser';
            } else {
                $statutCommande = 'en_cours';
            }

            $commandeModel = new CommandeModel($pdo);
            $commandeModel->updateStatut($commandeId, $statutCommande);

            $this->view->ticketSupprime($id, $statutCommande);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Impossible de supprimer le ticket');
        }
    }

    // Ajout de pièces à une commande existante.
    public function creer(): void
    {
        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateur = $this->utilisateurConnecte($pdo);

            if ($utilisateur === null) {
                return;
            }

            $data = json_decode(file_get_contents('php://input'), true);

            $commandeId = (int) ($data['commande_id'] ?? 0);
            $pieceId = (int) ($data['piece_id'] ?? 0);
            $quantite = (int) ($data['quantite'] ?? 0);

            $erreurs = (new TicketValidator())->validerAjout(
                $commandeId,
                $pieceId,
                $quantite
            );

            if ($erreurs !== []) {
                $this->view->error(400, $erreurs[0]);
                return;
            }

            $ticketModel = new TicketModel($pdo);

            // Vérifier l'appartenance de la commande à l'organisation.
            if (!$ticketModel->commandeAppartientALOrganisation(
                $commandeId,
                (int) $utilisateur['id']
            )) {
                $this->view->error(403, 'Ajout non autorisé');
                return;
            }

            // Vérifier que la pièce existe.
            if (!(new PieceModel($pdo))->tousExistent([$pieceId])) {
                $this->view->error(404, 'Pièce introuvable');
                return;
            }

            $ids = $ticketModel->creerPlusieurs(
                $commandeId,
                $pieceId,
                $quantite
            );

            $commandeModel = new CommandeModel($pdo);
            $commandeModel->updateStatut($commandeId, 'en_cours');

            $this->view->ticketsCrees($ids);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->view->error(500, 'Impossible d\'ajouter la pièce');
        }
    }
}
