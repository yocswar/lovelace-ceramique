<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\OrganisationModel;
use App\Models\UtilisateurModel;
use App\Services\UtilisateurValidator;
use App\Services\Autorisation;
use App\Models\TicketModel;
use PDO;
use PDOException;
use Throwable;

// Gestion des comptes utilisateurs et des membres d'une organisation.
final class UtilisateurController
{
    public function creer(): void
    {
        header('Content-Type: application/json; charset=utf-8');

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->repondreErreur(405, 'Méthode non autorisée');
            return;
        }

        $payload = json_decode((string) file_get_contents('php://input'), true);

        if (!is_array($payload)) {
            $this->repondreErreur(400, 'Corps JSON invalide');
            return;
        }

        $organisationNom = trim((string) ($payload['organisation_nom'] ?? ''));
        $identifiant = trim((string) ($payload['identifiant'] ?? ''));
        $mdp = (string) ($payload['mdp'] ?? '');
        $email = trim((string) ($payload['email'] ?? ''));
        $nom = trim((string) ($payload['nom'] ?? ''));

        $validator = new UtilisateurValidator();
        $erreurs = $validator->valider($organisationNom, $identifiant, $mdp, $email, $nom);

        if ($erreurs !== []) {
            $this->repondreErreur(422, 'Données invalides', $erreurs);
            return;
        }

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';
            $organisationModel = new OrganisationModel($pdo);
            $utilisateurModel = new UtilisateurModel($pdo);

            if ($utilisateurModel->identifiantExiste($identifiant)) {
                $this->repondreErreur(409, 'Cet identifiant est déjà utilisé');
                return;
            }

            if ($utilisateurModel->emailExiste($email)) {
                $this->repondreErreur(409, 'Cet email est déjà utilisé');
                return;
            }

            $pdo->beginTransaction();

            $organisationId = $organisationModel->creer($organisationNom);
            $utilisateurId = $utilisateurModel->creer(
                $identifiant,
                password_hash($mdp, PASSWORD_DEFAULT),
                $email,
                $nom,
                $organisationId,
                'Administrateur',
            );

            $pdo->commit();

            http_response_code(201);
            echo json_encode([
                'status' => 'ok',
                'organisation' => [
                    'id' => $organisationId,
                    'nom' => $organisationNom,
                ],
                'utilisateur' => [
                    'id' => $utilisateurId,
                    'identifiant' => $identifiant,
                    'email' => $email,
                    'nom' => $nom,
                    'organisation_id' => $organisationId,
                    'role' => 'Administrateur',
                ],
            ]);
        } catch (Throwable $e) {
            if (isset($pdo) && $pdo->inTransaction()) {
                $pdo->rollBack();
            }

            error_log($e->getMessage());
            $this->repondreErreur(500, 'Impossible de créer l\'utilisateur');
        }
    }

    public function lister(): void
    {
        header('Content-Type: application/json; charset=utf-8');

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $model = new UtilisateurModel($pdo);
            $autorisation = new Autorisation($model);

            $connecte = $autorisation->utilisateurConnecte();

            if ($connecte === null) {
                $this->repondreErreur(401, 'Non connecté');
                return;
            }

            $utilisateurs = $model->listerPourUtilisateur(
                (int) $connecte['id']
            );

            echo json_encode(['utilisateurs' => $utilisateurs]);
        } catch (Throwable $e) {
            error_log($e->getMessage());
            $this->repondreErreur(500, 'Erreur serveur');
        }
    }

    // Liste les membres de l'organisation pour son administration.
    public function listerMembres(): void
    {
        header('Content-Type: application/json; charset=utf-8');

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateurModel = new UtilisateurModel($pdo);

            $administrateur = $this->administrateurConnecte(
                $utilisateurModel
            );

            if ($administrateur === null) {
                return;
            }

            // Utilise uniquement l'organisation du compte connecté.
            $organisationId = (int) $administrateur['organisation_id'];

            $membres = $utilisateurModel->listerMembres($organisationId);

            http_response_code(200);

            echo json_encode([
                'status' => 'ok',
                'membres' => $membres,
            ]);
        } catch (Throwable $e) {
            error_log($e->getMessage());

            $this->repondreErreur(
                500,
                'Impossible de récupérer les membres'
            );
        }
    }

    // Crée un membre dans l'organisation de l'administrateur connecté.
    public function creerMembre(): void
    {
        header('Content-Type: application/json; charset=utf-8');

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateurModel = new UtilisateurModel($pdo);

            $administrateur = $this->administrateurConnecte(
                $utilisateurModel
            );

            if ($administrateur === null) {
                return;
            }

            // Récupère les données envoyées par le formulaire.
            $payload = json_decode(
                (string) file_get_contents('php://input'),
                true
            );

            if (!is_array($payload)) {
                $this->repondreErreur(400, 'Corps JSON invalide');
                return;
            }

            // Vérifie le type des champs obligatoires.
            foreach (['identifiant', 'mdp', 'email', 'nom', 'role'] as $champ) {
                if (!isset($payload[$champ]) || !is_string($payload[$champ])) {
                    $this->repondreErreur(
                        422,
                        'Les champs du compte doivent être des textes'
                    );

                    return;
                }
            }

            $identifiant = trim($payload['identifiant']);
            $mdp = $payload['mdp'];
            $email = trim($payload['email']);
            $nom = trim($payload['nom']);
            $role = trim($payload['role']);

            // Valide les informations du nouveau membre.
            $validator = new UtilisateurValidator();

            $erreurs = $validator->validerUtilisateur(
                $identifiant,
                $mdp,
                $email,
                $nom
            );

            if (!$validator->validerRole($role)) {
                $erreurs[] = 'Le rôle sélectionné est invalide';
            }

            if ($erreurs !== []) {
                $this->repondreErreur(
                    422,
                    'Données invalides',
                    $erreurs
                );

                return;
            }

            // Calcule le hash avant de verrouiller l'organisation.
            $mdpHash = password_hash($mdp, PASSWORD_DEFAULT);

            // Verrouille l'organisation et vérifie les droits actuels.
            $administrateur = $this->verrouillerAdministration(
                $pdo,
                $utilisateurModel
            );

            if ($administrateur === null) {
                return;
            }

            // Vérifie la disponibilité de l'identifiant et de l'email.
            if ($utilisateurModel->identifiantExiste($identifiant)) {
                $pdo->rollBack();

                $this->repondreErreur(
                    409,
                    'Cet identifiant est déjà utilisé'
                );

                return;
            }

            if ($utilisateurModel->emailExiste($email)) {
                $pdo->rollBack();

                $this->repondreErreur(
                    409,
                    'Cet email est déjà utilisé'
                );

                return;
            }

            // L'organisation est déterminée par le serveur.
            $organisationId = (int) $administrateur['organisation_id'];

            $nouvelUtilisateurId = $utilisateurModel->creer(
                $identifiant,
                $mdpHash,
                $email,
                $nom,
                $organisationId,
                $role
            );

            $pdo->commit();

            // Confirme la création sans exposer le mot de passe.
            http_response_code(201);

            echo json_encode([
                'status' => 'ok',
                'message' => 'Le membre a été créé',
                'utilisateur' => [
                    'id' => $nouvelUtilisateurId,
                    'identifiant' => $identifiant,
                    'email' => $email,
                    'nom' => $nom,
                    'organisation_id' => $organisationId,
                    'role' => $role,
                ],
            ]);
        } catch (PDOException $e) {
            if (isset($pdo) && $pdo->inTransaction()) {
                $pdo->rollBack();
            }

            // Gère les doublons créés par des requêtes simultanées.
            if ($e->getCode() === '23505') {
                $this->repondreErreur(
                    409,
                    'Cet identifiant ou cet email est déjà utilisé'
                );

                return;
            }

            error_log($e->getMessage());

            $this->repondreErreur(500, 'Impossible de créer le membre');
        } catch (Throwable $e) {
            if (isset($pdo) && $pdo->inTransaction()) {
                $pdo->rollBack();
            }

            error_log($e->getMessage());

            $this->repondreErreur(500, 'Impossible de créer le membre');
        }
    }

    // Modifie le rôle d'un membre de l'organisation.
    public function modifierRole(): void
    {
        header('Content-Type: application/json; charset=utf-8');

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateurModel = new UtilisateurModel($pdo);

            $administrateur = $this->administrateurConnecte(
                $utilisateurModel
            );

            if ($administrateur === null) {
                return;
            }

            $payload = json_decode(
                (string) file_get_contents('php://input'),
                true
            );

            if (!is_array($payload)) {
                $this->repondreErreur(400, 'Corps JSON invalide');
                return;
            }

            $utilisateurId = $payload['id'] ?? null;
            $role = $payload['role'] ?? null;

            // Vérifie l'identifiant du membre.
            if (!is_int($utilisateurId) || $utilisateurId <= 0) {
                $this->repondreErreur(422, 'Identifiant utilisateur invalide');
                return;
            }

            // Vérifie le rôle demandé.
            $validator = new UtilisateurValidator();

            if (!is_string($role) || !$validator->validerRole($role)) {
                $this->repondreErreur(422, 'Le rôle sélectionné est invalide');
                return;
            }

            // Verrouille l'organisation avant toute modification.
            $administrateur = $this->verrouillerAdministration(
                $pdo,
                $utilisateurModel
            );

            if ($administrateur === null) {
                return;
            }

            // Empêche un administrateur de modifier son propre rôle.
            if ($utilisateurId === (int) $administrateur['id']) {
                $pdo->rollBack();

                $this->repondreErreur(
                    403,
                    'Vous ne pouvez pas modifier votre propre rôle'
                );

                return;
            }

            $organisationId = (int) $administrateur['organisation_id'];

            $membre = $utilisateurModel->trouverMembre(
                $utilisateurId,
                $organisationId
            );

            if ($membre === null) {
                $pdo->rollBack();

                $this->repondreErreur(404, 'Membre introuvable');

                return;
            }

            // Empêche la rétrogradation du dernier administrateur actif.
            if (
                $membre['role'] === 'Administrateur'
                && $role === 'Collaborateur'
                && $utilisateurModel->compterAdministrateursActifs(
                    $organisationId
                ) <= 1
            ) {
                $pdo->rollBack();

                $this->repondreErreur(
                    409,
                    'Impossible de modifier le rôle du dernier administrateur'
                );

                return;
            }

            // Applique le changement uniquement si nécessaire.
            if ($membre['role'] !== $role) {
                if (!$utilisateurModel->modifierRole(
                    $utilisateurId,
                    $organisationId,
                    $role
                )) {
                    throw new \RuntimeException(
                        'La modification du rôle a échoué'
                    );
                }
            }

            $pdo->commit();

            http_response_code(200);

            echo json_encode([
                'status' => 'ok',
                'message' => 'Le rôle du membre a été enregistré',
                'utilisateur' => [
                    'id' => $utilisateurId,
                    'role' => $role,
                ],
            ]);
        } catch (Throwable $e) {
            if (isset($pdo) && $pdo->inTransaction()) {
                $pdo->rollBack();
            }

            error_log($e->getMessage());

            $this->repondreErreur(
                500,
                'Impossible de modifier le rôle du membre'
            );
        }
    }

    // Supprime logiquement un membre de l'organisation.
    public function supprimerMembre(): void
    {
        header('Content-Type: application/json; charset=utf-8');

        try {
            /** @var PDO $pdo */
            $pdo = require __DIR__ . '/../config/db.php';

            $utilisateurModel = new UtilisateurModel($pdo);

            $administrateur = $this->administrateurConnecte(
                $utilisateurModel
            );

            if ($administrateur === null) {
                return;
            }

            // Récupère les données de la requête.
            $payload = json_decode(
                (string) file_get_contents('php://input'),
                true
            );

            if (!is_array($payload)) {
                $this->repondreErreur(400, 'Corps JSON invalide');
                return;
            }

            $utilisateurId = $payload['id'] ?? null;

            // Vérifie l'identifiant du membre.
            if (!is_int($utilisateurId) || $utilisateurId <= 0) {
                $this->repondreErreur(
                    422,
                    'Identifiant utilisateur invalide'
                );

                return;
            }

            // Verrouille l'organisation et vérifie les droits actuels.
            $administrateur = $this->verrouillerAdministration(
                $pdo,
                $utilisateurModel
            );

            if ($administrateur === null) {
                return;
            }

            // Empêche un administrateur de supprimer son propre compte.
            if ($utilisateurId === (int) $administrateur['id']) {
                $pdo->rollBack();

                $this->repondreErreur(
                    403,
                    'Vous ne pouvez pas supprimer votre propre compte'
                );

                return;
            }

            $organisationId = (int) $administrateur['organisation_id'];

            // Recherche le membre actif dans la même organisation.
            $membre = $utilisateurModel->trouverMembre(
                $utilisateurId,
                $organisationId
            );

            if ($membre === null) {
                $pdo->rollBack();

                $this->repondreErreur(404, 'Membre introuvable');

                return;
            }

            // Empêche la suppression du dernier administrateur actif.
            if (
                $membre['role'] === 'Administrateur'
                && $utilisateurModel->compterAdministrateursActifs(
                    $organisationId
                ) <= 1
            ) {
                $pdo->rollBack();

                $this->repondreErreur(
                    409,
                    'Impossible de supprimer le dernier administrateur'
                );

                return;
            }

            // Supprime le compte sans effacer son historique.
            if (!$utilisateurModel->supprimerMembre(
                $utilisateurId,
                $organisationId
            )) {
                throw new \RuntimeException(
                    'La suppression du membre a échoué'
                );
            }

            // Libère les tickets encore en cours de fabrication.
            $ticketModel = new TicketModel($pdo);

            $ticketModel->desassignerTicketsActifs(
                $utilisateurId,
                $organisationId
            );

            $pdo->commit();

            http_response_code(200);

            echo json_encode([
                'status' => 'ok',
                'message' => 'Le membre a été supprimé',
                'utilisateur' => [
                    'id' => $utilisateurId,
                ],
            ]);
        } catch (Throwable $e) {
            if (isset($pdo) && $pdo->inTransaction()) {
                $pdo->rollBack();
            }

            error_log($e->getMessage());

            $this->repondreErreur(
                500,
                'Impossible de supprimer le membre'
            );
        }
    }

    // Vérifie que l'utilisateur connecté est un administrateur.
    private function administrateurConnecte(
        UtilisateurModel $utilisateurModel
    ): ?array {
        $autorisation = new Autorisation($utilisateurModel);
        $utilisateur = $autorisation->utilisateurConnecte();

        if ($utilisateur === null) {
            $this->repondreErreur(401, 'Authentification requise');
            return null;
        }

        if (!$autorisation->estAdministrateur($utilisateur)) {
            $this->repondreErreur(403, 'Accès réservé aux administrateurs');
            return null;
        }

        return $utilisateur;
    }

    // Verrouille l'organisation et vérifie à nouveau les droits administratifs.
    private function verrouillerAdministration(
        PDO $pdo,
        UtilisateurModel $utilisateurModel
    ): ?array {
        // Vérifie les droits avant de démarrer la transaction.
        $administrateur = $this->administrateurConnecte($utilisateurModel);

        if ($administrateur === null) {
            return null;
        }

        $organisationId = (int) $administrateur['organisation_id'];

        $pdo->beginTransaction();

        $organisationModel = new OrganisationModel($pdo);

        // Sérialise les opérations administratives de l'organisation.
        if (!$organisationModel->verrouiller($organisationId)) {
            $pdo->rollBack();

            $this->repondreErreur(404, 'Organisation introuvable');

            return null;
        }

        // Vérifie les droits après l'obtention du verrou.
        $administrateur = $this->administrateurConnecte($utilisateurModel);

        if ($administrateur === null) {
            $pdo->rollBack();

            return null;
        }

        // Vérifie que l'organisation n'a pas changé entre les deux contrôles.
        if ((int) $administrateur['organisation_id'] !== $organisationId) {
            $pdo->rollBack();

            $this->repondreErreur(403, 'Accès non autorisé');

            return null;
        }

        return $administrateur;
    }

    /** @param list<string>|null $erreurs */
    private function repondreErreur(int $code, string $message, ?array $erreurs = null): void
    {
        http_response_code($code);

        $corps = [
            'status' => 'error',
            'message' => $message,
        ];

        if ($erreurs !== null) {
            $corps['erreurs'] = $erreurs;
        }

        echo json_encode($corps);
    }
}
