<?php

declare(strict_types=1);

namespace App\Models;

use PDO;

// Accès à la table utilisateur (requêtes SQL uniquement).
final class UtilisateurModel
{
    public function __construct(
        private PDO $pdo,
    ) {}

    // Crée un utilisateur et renvoie son id.
    public function creer(
        string $identifiant,
        string $mdpHash,
        string $email,
        string $nom,
        int $organisationId,
        string $role,
    ): int {
        $stmt = $this->pdo->prepare(
            'INSERT INTO utilisateur (identifiant, mdp, email, nom, organisation_id, role)
            VALUES (:identifiant, :mdp, :email, :nom, :organisation_id, :role)
            RETURNING id'
        );
        $stmt->execute([
            'identifiant' => $identifiant,
            'mdp' => $mdpHash,
            'email' => $email,
            'nom' => $nom,
            'organisation_id' => $organisationId,
            'role' => $role,
        ]);

        return (int) $stmt->fetchColumn();
    }

    public function identifiantExiste(string $identifiant): bool
    {
        $stmt = $this->pdo->prepare(
            'SELECT 1 FROM utilisateur WHERE identifiant = :identifiant LIMIT 1'
        );
        $stmt->execute(['identifiant' => $identifiant]);

        return $stmt->fetchColumn() !== false;
    }

    public function emailExiste(string $email): bool
    {
        $stmt = $this->pdo->prepare(
            'SELECT 1 FROM utilisateur WHERE email = :email LIMIT 1'
        );
        $stmt->execute(['email' => $email]);

        return $stmt->fetchColumn() !== false;
    }

    // Récupère un utilisateur actif pour son authentification.
    public function trouverParIdentifiant(string $identifiant): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, identifiant, mdp, email, nom, role, organisation_id
            FROM utilisateur
            WHERE identifiant = :identifiant
            AND deleted_at IS NULL
            LIMIT 1'
        );

        $stmt->execute(['identifiant' => $identifiant]);

        $ligne = $stmt->fetch();

        return $ligne === false ? null : $ligne;
    }

    // Récupère les informations actuelles d'un utilisateur actif.
    public function trouverParId(int $id): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, identifiant, email, nom, role, organisation_id
            FROM utilisateur
            WHERE id = :id
            AND deleted_at IS NULL'
        );

        $stmt->execute(['id' => $id]);

        $utilisateur = $stmt->fetch();

        return $utilisateur === false ? null : $utilisateur;
    }

    // Liste les utilisateurs actifs de l'organisation du compte connecté.
    public function listerPourUtilisateur(int $idConnecte): array
    {
        $sql = "SELECT u.id, u.nom
            FROM utilisateur u
            JOIN utilisateur connecte
                ON u.organisation_id = connecte.organisation_id
            WHERE connecte.id = :id
            AND connecte.deleted_at IS NULL
            AND u.deleted_at IS NULL
            ORDER BY u.nom";

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute(['id' => $idConnecte]);

        return $stmt->fetchAll();
    }

    // Liste les membres actifs d'une organisation pour son administration.
    public function listerMembres(int $organisationId): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, identifiant, nom, email, role
            FROM utilisateur
            WHERE organisation_id = :organisation_id
            AND deleted_at IS NULL
            ORDER BY nom, id'
        );

        $stmt->execute([
            'organisation_id' => $organisationId,
        ]);

        return $stmt->fetchAll();
    }

    // Récupère un membre actif appartenant à l'organisation.
    public function trouverMembre(
        int $utilisateurId,
        int $organisationId
    ): ?array {
        $stmt = $this->pdo->prepare(
            'SELECT id, identifiant, nom, email, role, organisation_id
            FROM utilisateur
            WHERE id = :id
            AND organisation_id = :organisation_id
            AND deleted_at IS NULL'
        );

        $stmt->execute([
            'id' => $utilisateurId,
            'organisation_id' => $organisationId,
        ]);

        $membre = $stmt->fetch();

        return $membre === false ? null : $membre;
    }

    // Compte les administrateurs actifs de l'organisation.
    public function compterAdministrateursActifs(
        int $organisationId
    ): int {
        $stmt = $this->pdo->prepare(
            "SELECT COUNT(*)
            FROM utilisateur
            WHERE organisation_id = :organisation_id
            AND role = 'Administrateur'
            AND deleted_at IS NULL"
        );

        $stmt->execute([
            'organisation_id' => $organisationId,
        ]);

        return (int) $stmt->fetchColumn();
    }

    // Modifie le rôle d'un membre actif de l'organisation.
    public function modifierRole(
        int $utilisateurId,
        int $organisationId,
        string $role
    ): bool {
        $stmt = $this->pdo->prepare(
            'UPDATE utilisateur
            SET role = :role
            WHERE id = :id
            AND organisation_id = :organisation_id
            AND deleted_at IS NULL'
        );

        $stmt->execute([
            'role' => $role,
            'id' => $utilisateurId,
            'organisation_id' => $organisationId,
        ]);

        return $stmt->rowCount() === 1;
    }

    // Supprime logiquement un membre actif de l'organisation.
    public function supprimerMembre(
        int $utilisateurId,
        int $organisationId
    ): bool {
        $stmt = $this->pdo->prepare(
            'UPDATE utilisateur
            SET deleted_at = NOW()
            WHERE id = :id
            AND organisation_id = :organisation_id
            AND deleted_at IS NULL'
        );

        $stmt->execute([
            'id' => $utilisateurId,
            'organisation_id' => $organisationId,
        ]);

        return $stmt->rowCount() === 1;
    }
}
