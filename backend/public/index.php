<?php

declare(strict_types=1);

// Chargement des contrôleurs
require_once __DIR__ . '/../vendor/autoload.php';

use App\Controllers\HomeController;
use App\Controllers\TestController;
use App\Controllers\ExampleController;
use App\Controllers\UtilisateurController;
use App\Controllers\HealthcheckController;
use App\Controllers\AuthController;
use App\Controllers\TicketController;
use App\Controllers\CommandeController;
use App\Controllers\PieceController;
use App\Views\TicketView;

// Récupérer la route demandée
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Routes des contrôleurs
switch ($path) {
    case '/':
        $controller = new HomeController();
        $controller->index();
        break;

    case '/test':
        $controller = new TestController();
        $controller->index();
        break;

    case '/example':
        $controller = new ExampleController();
        $controller->index();
        break;

    case '/api/connexion':
        $controller = new AuthController();
        switch ($method) {
            case 'GET':
                $controller->verifConnexion();
                break;
            case 'POST':
                $controller->connexion();
                break;
        }
        break;

    case '/api/healthcheck':
        $controller = new HealthcheckController();
        $controller->index();
        break;

        //#109 : timers configurés de l'atelier
    case '/api/timers':
        $controller = new TicketController();
        $method === 'GET' ? $controller->timers() : (new TicketView())->error(405, 'Méthode non autorisée');
        break;

    //#109 : lancer le timer d'un ticket
    case '/api/tickets/timer':
        $controller = new TicketController();
        $method === 'POST' ? $controller->lancerTimer() : (new TicketView())->error(405, 'Méthode non autorisée');
        break;

    // US.14 : étapes + pièces des commandes actives, pour le Kanban de la page d'accueil
    case '/api/tickets':
        $controller = new TicketController();
        switch ($method) {
            case 'GET':
                $controller->index();
                break;
            case 'PATCH':
                $controller->changerEtape();
                break;
            case 'POST':
                $controller->recreer();
                break;
            case 'DELETE':
                $controller->supprimer();
                break;
            default:
                http_response_code(405);
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Méthode non autorisée'
                ]);
                break;
        }
        break;

    case '/api/tickets/assignation':
        $controller = new TicketController();

        if ($method === 'PATCH') {
            $controller->assignerUtilisateur();
        } else {
            http_response_code(405);
            echo json_encode(['message' => 'Méthode non autorisée']);
        }

        break;

    case '/api/tickets/ajout':
        $controller = new TicketController();

        if ($method === 'POST') {
            $controller->creer();
        } else {
            http_response_code(405);
            echo json_encode([
                'status' => 'error',
                'message' => 'Méthode non autorisée'
            ]);
        }

        break;

    // Création de commande : le catalogue de pièces alimente la liste déroulante du formulaire
    case '/api/pieces':
        $controller = new PieceController();
        switch ($method) {
            case 'GET':
                $controller->index();
                break;
            default:
                http_response_code(405);
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Méthode non autorisée'
                ]);
                break;
        }
        break;

    // Création de commande : la commande + un ticket par pièce à fabriquer
    case '/api/commandes':
        $controller = new CommandeController();
        switch ($method) {
            case 'GET':
                $controller->index();
                break;
            case 'POST':
                $controller->creer();
                break;
            case 'PATCH':
                $controller->finaliser();
                break;
            default:
                http_response_code(405);
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Méthode non autorisée'
                ]);
                break;
        }
        break;

    case '/api/utilisateurs':
        $controller = new UtilisateurController();
        switch ($method) {
            case 'GET':
                $controller->lister();
                break;
            case 'POST':
                $controller->creer();
                break;
            default:
                http_response_code(405);
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Méthode non autorisée'
                ]);
                break;
        }
        break;

    // Administration des membres d'une organisation.
    case '/api/membres':
        $controller = new UtilisateurController();

        switch ($method) {
            case 'GET':
                $controller->listerMembres();
                break;

            case 'POST':
                $controller->creerMembre();
                break;

            case 'PATCH':
                $controller->modifierRole();
                break;

            case 'DELETE':
                $controller->supprimerMembre();
                break;

            default:
                header('Allow: GET, POST, PATCH, DELETE');
                header('Content-Type: application/json; charset=utf-8');

                http_response_code(405);

                echo json_encode([
                    'status' => 'error',
                    'message' => 'Méthode non autorisée',
                ]);
                break;
        }

        break;

    default:
        http_response_code(404);

        echo json_encode([
            'status' => 'error',
            'message' => 'Route introuvable'
        ]);
        break;
}

exit;
