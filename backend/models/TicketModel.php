<?php
// Modèle des tickets (table commande_ticket) : un ticket = une pièce à fabriquer dans une commande.
// Toutes les requêtes SQL sur les tickets sont ici, jamais dans le contrôleur.

declare(strict_types=1);

namespace App\Models;

use PDO;

final class TicketModel
{

    public function __construct(private PDO $pdo) {}

    // Les pièces des commandes encore actives (à faire ou en cours) : les cartes du Kanban (US.14).
    // LEFT JOIN sur utilisateur : une pièce peut ne pas encore être assignée (utilisateur_id NULL),
    // avec un JOIN simple elle disparaîtrait du tableau.
    public function findActifsFromCommand(int $commandeId): array
    {
        $stmt = $this->pdo->prepare(
            "SELECT ct.id, ct.commande_id, c.nom_client, c.statut,
                p.nom AS piece, ct.piece_id, ct.etape_id,
                    to_char(ct.timer_fin AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') AS timer_fin, u.nom AS artisan            FROM commande_ticket ct
            JOIN commande c ON c.id = ct.commande_id
            JOIN piece p ON p.id = ct.piece_id
            JOIN etape e ON e.id = ct.etape_id
            LEFT JOIN utilisateur u ON u.id = ct.utilisateur_id
            WHERE c.statut IN ('a_faire', 'en_cours', 'a_finaliser') AND c.id = :commande_id AND ct.deleted_at IS NULL
            ORDER BY e.ordre, c.id, ct.id"
        );
        $stmt->execute(['commande_id' => $commandeId]);
        return $stmt->fetchAll();
    }

    // Un ticket avec l'ordre de son étape actuelle (sert à trouver l'étape suivante).
    // Renvoie null si le ticket n'existe pas.
    public function findById(int $id): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT ct.id, ct.etape_id, ct.commande_id, e.ordre
             FROM commande_ticket ct
             JOIN etape e ON e.id = ct.etape_id
             WHERE ct.id = :id AND ct.deleted_at IS NULL'
        );
        $stmt->execute(['id' => $id]);
        $ticket = $stmt->fetch();

        return $ticket === false ? null : $ticket;
    }

    // Passe le ticket à une autre étape (US.12)
    public function updateEtape(int $ticketId, int $etapeId): void
    {
                // Le timer appartient à l'étape quittée : on l'efface à chaque changement de colonne
        $stmt = $this->pdo->prepare('UPDATE commande_ticket SET etape_id = :etape_id, timer_fin = NULL WHERE id = :id');
        $stmt->execute(['etape_id' => $etapeId, 'id' => $ticketId]);
    }

    public function verifTicketsFinalises(int $commandeId): bool
    {
        $stmt = $this->pdo->prepare(
            "SELECT COUNT(*) AS total,
                    COUNT(*) FILTER (
                        WHERE e.nom NOT IN ('Terminé', 'Perte')
                    ) AS restants
            FROM commande_ticket ct
            JOIN etape e ON e.id = ct.etape_id
            WHERE ct.commande_id = :commande_id
            AND ct.deleted_at IS NULL"
        );

        $stmt->execute(['commande_id' => $commandeId]);

        $resultat = $stmt->fetch(PDO::FETCH_ASSOC);

        return (int) $resultat['total'] > 0
            && (int) $resultat['restants'] === 0;
    }

    public function assignerUtilisateur(int $ticketId, ?int $utilisateurId): void
    {
        $stmt = $this->pdo->prepare(
            "UPDATE commande_ticket
            SET utilisateur_id = :utilisateur_id
            WHERE id = :id"
        );

        $stmt->execute([
            'utilisateur_id' => $utilisateurId,
            'id' => $ticketId
        ]);
    }

    // Libère les tickets en cours d'un membre supprimé.
    public function desassignerTicketsActifs(
        int $utilisateurId,
        int $organisationId
    ): void {
        $stmt = $this->pdo->prepare(
            "UPDATE commande_ticket ct
        SET utilisateur_id = NULL
        FROM commande c
        JOIN utilisateur createur
            ON createur.id = c.utilisateur_id,
        etape e
        WHERE ct.commande_id = c.id
        AND ct.etape_id = e.id
        AND ct.utilisateur_id = :utilisateur_id
        AND createur.organisation_id = :organisation_id
        AND ct.deleted_at IS NULL
        AND c.statut IN ('a_faire', 'en_cours', 'a_finaliser')
        AND e.nom NOT IN ('Terminé', 'Perte')"
        );

        $stmt->execute([
            'utilisateur_id' => $utilisateurId,
            'organisation_id' => $organisationId,
        ]);
    }

    // Vérifie que le ticket et les utilisateurs actifs appartiennent
    // à la même organisation.
    public function verifierAssignation(
        int $ticketId,
        int $utilisateurId,
        int $connecteId
    ): bool {
        $sql = "SELECT 1
            FROM commande_ticket t
            JOIN commande c ON c.id = t.commande_id
            JOIN utilisateur createur ON createur.id = c.utilisateur_id
            JOIN utilisateur cible ON cible.id = :utilisateur_id
            JOIN utilisateur connecte ON connecte.id = :connecte_id
            WHERE t.id = :ticket_id
            AND t.deleted_at IS NULL
            AND connecte.deleted_at IS NULL
            AND cible.deleted_at IS NULL
            AND createur.organisation_id = connecte.organisation_id
            AND cible.organisation_id = connecte.organisation_id";

        $stmt = $this->pdo->prepare($sql);

        $stmt->execute([
            'ticket_id' => $ticketId,
            'utilisateur_id' => $utilisateurId,
            'connecte_id' => $connecteId,
        ]);

        return $stmt->fetchColumn() !== false;
    }

    // US.13 : recrée la pièce perdue (même pièce, même commande) dans la première étape.
    // L'artisan n'est pas copié : la nouvelle pièce repart sans personne assignée.
    public function recreer(int $ticketPerduId): ?int
    {
        $stmt = $this->pdo->prepare(
            'INSERT INTO commande_ticket (piece_id, commande_id, etape_id)
            SELECT piece_id, commande_id,
                    (SELECT id FROM etape ORDER BY ordre LIMIT 1)
            FROM commande_ticket
            WHERE id = :id
            RETURNING id'
        );
        $stmt->execute(['id' => $ticketPerduId]);
        $nouvelId = $stmt->fetchColumn();

        return $nouvelId === false ? null : (int) $nouvelId;
    }

    // US.16 : le ticket appartient-il à l'organisation de l'utilisateur connecté ?
    // Même logique que verifierAssignation : on passe par le créateur de la commande.
    public function appartientALOrganisation(int $ticketId, int $connecteId): bool
    {
        $stmt = $this->pdo->prepare(
            'SELECT 1
            FROM commande_ticket ct
            JOIN commande c ON c.id = ct.commande_id
            JOIN utilisateur createur ON createur.id = c.utilisateur_id
            JOIN utilisateur connecte ON connecte.id = :connecte_id
            WHERE ct.id = :ticket_id
                AND createur.organisation_id = connecte.organisation_id'
        );
        $stmt->execute(['ticket_id' => $ticketId, 'connecte_id' => $connecteId]);

        return $stmt->fetchColumn() !== false;
    }

    // US.16 : combien de tickets non supprimés reste-t-il dans la commande de ce ticket ?
    public function compterActifsDeLaCommande(int $ticketId): int
    {
        $stmt = $this->pdo->prepare(
            'SELECT COUNT(*)
            FROM commande_ticket
            WHERE deleted_at IS NULL
                AND commande_id = (SELECT commande_id FROM commande_ticket WHERE id = :id)'
        );
        $stmt->execute(['id' => $ticketId]);

        return (int) $stmt->fetchColumn();
    }

    // US.16 : suppression logique, la ligne reste en base (historique à venir)
    public function supprimer(int $ticketId): void
    {
        $stmt = $this->pdo->prepare(
            'UPDATE commande_ticket SET deleted_at = NOW()
            WHERE id = :id AND deleted_at IS NULL'
        );
        $stmt->execute(['id' => $ticketId]);
    }

    // Ajout d'une pièce : la commande appartient-elle à l'organisation de l'utilisateur connecté ?
    // Même logique que appartientALOrganisation : on passe par le créateur de la commande.
    public function commandeAppartientALOrganisation(int $commandeId, int $connecteId): bool
    {
        $stmt = $this->pdo->prepare(
            'SELECT 1
            FROM commande c
            JOIN utilisateur createur ON createur.id = c.utilisateur_id
            JOIN utilisateur connecte ON connecte.id = :connecte_id
            WHERE c.id = :commande_id
                AND createur.organisation_id = connecte.organisation_id'
        );
        $stmt->execute(['commande_id' => $commandeId, 'connecte_id' => $connecteId]);

        return $stmt->fetchColumn() !== false;
    }

    // Ajout d'une pièce : crée $quantite tickets (1 ticket = 1 pièce) dans la première étape (« À faire »),
    // sans artisan assigné. Un seul INSERT ... SELECT : tout est créé ou rien (pas de demi-commande).
    // Renvoie les ids des tickets créés.
    public function creerPlusieurs(int $commandeId, int $pieceId, int $quantite): array
    {
        $stmt = $this->pdo->prepare(
            'INSERT INTO commande_ticket (piece_id, commande_id, etape_id)
            SELECT :piece_id, :commande_id, (SELECT id FROM etape ORDER BY ordre LIMIT 1)
            FROM generate_series(1, CAST(:quantite AS INTEGER))
            RETURNING id'
        );
        $stmt->bindValue('piece_id', $pieceId, PDO::PARAM_INT);
        $stmt->bindValue('commande_id', $commandeId, PDO::PARAM_INT);
        $stmt->bindValue('quantite', $quantite, PDO::PARAM_INT);
        $stmt->execute();

        return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

        //#109 : la fin est calculée par la base (NOW() + durée configurée), jamais envoyée par le navigateur.
    // Renvoie null si aucun timer n'est configuré pour la pièce et l'étape actuelles du ticket.
    public function lancerTimer(int $ticketId, int $organisationId): ?string
    {
        $stmt = $this->pdo->prepare(
            'UPDATE commande_ticket ct
            SET timer_fin = NOW() + make_interval(mins => tc.duree_minutes)
            FROM timer_config tc
            WHERE ct.id = :id
                AND ct.deleted_at IS NULL
                AND tc.organisation_id = :organisation_id
                AND tc.piece_id = ct.piece_id
                AND tc.etape_id = ct.etape_id
            RETURNING to_char(ct.timer_fin AT TIME ZONE \'UTC\', \'YYYY-MM-DD"T"HH24:MI:SS"Z"\')'
        );
        $stmt->execute(['id' => $ticketId, 'organisation_id' => $organisationId]);
        $fin = $stmt->fetchColumn();

        return $fin === false ? null : (string) $fin;
    }
}
