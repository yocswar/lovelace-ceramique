<?php
// Vue des tickets : seul endroit qui fabrique les réponses JSON envoyées à React.

declare(strict_types=1);

namespace App\Views;

final class TicketView
{
    // US.14 : les colonnes (étapes) et les cartes (tickets) en une seule réponse
    public function kanban(array $etapes, array $tickets): void
    {
        $this->send(200, ['status' => 'ok', 'etapes' => $etapes, 'tickets' => $tickets]);
    }

    // US.12 : confirme le changement et renvoie la nouvelle étape, pour que React déplace la carte
    public function etapeChangee(int $ticketId, array $etape, string $statutCommande): void
    {
        $this->send(200, [
            'status' => 'ok',
            'message' => 'Pièce passée à l\'étape : ' . $etape['nom'],
            'ticket_id' => $ticketId,
            'etape' => $etape,
            'statut_commande' => $statutCommande,
        ]);
    }

        // US.13 : 201 = une ressource a été créée ; React utilise l'id pour recharger le Kanban
    public function ticketRecree(int $nouvelId): void
    {
        $this->send(201, [
            'status' => 'ok',
            'message' => 'Nouvelle pièce créée dans À faire',
            'ticket_id' => $nouvelId,
        ]);
    }
        // US.16 : confirme la suppression ; React retire la carte du Kanban
    public function ticketSupprime(int $ticketId, string $statutCommande): void
    {
        $this->send(200, [
            'status' => 'ok',
            'message' => 'Ticket supprimé',
            'ticket_id' => $ticketId,
            'statut_commande' => $statutCommande,
        ]);
    }

    // Ajout d'une pièce : 201 = créé ; React recharge le Kanban de la commande
    public function ticketsCrees(array $ids): void
    {
        $nb = count($ids);
        $this->send(201, [
            'status' => 'ok',
            'message' => $nb . ' pièce(s) ajoutée(s) dans À faire',
            'ticket_ids' => $ids,
        ]);
    }

        //#109 : les timers configurés de l'atelier, pour savoir quelles cartes proposent un timer
    public function timers(array $timers): void
    {
        $this->send(200, ['status' => 'ok', 'timers' => $timers]);
    }

    //#109 : l'heure de fin calculée par la base, que le front transforme en compte à rebours
    public function timerLance(int $ticketId, string $timerFin): void
    {
        $this->send(200, ['status' => 'ok', 'ticket_id' => $ticketId, 'timer_fin' => $timerFin]);
    }

    // Toutes les erreurs passent par ici, avec un message lisible (jamais le détail technique)
    public function error(int $code, string $message): void
    {
        $this->send($code, ['status' => 'error', 'message' => $message]);
    }

    // JSON_UNESCAPED_UNICODE : les accents restent lisibles ("Séchage" et non "S\u00e9chage")
    private function send(int $code, array $body): void
    {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($body, JSON_UNESCAPED_UNICODE);
    }
}
