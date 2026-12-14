// Helpers d'authentification centralisés.

const CLE_TOKEN = "token";
const CLE_UTILISATEUR = "utilisateur";

// Récupère le token de l'utilisateur connecté.
export function getToken() {
  try {
    return localStorage.getItem(CLE_TOKEN);
  } catch {
    return null;
  }
}

// Récupère les informations de l'utilisateur connecté.
export function getUtilisateur() {
  try {
    const utilisateur = JSON.parse(
      localStorage.getItem(CLE_UTILISATEUR) || "null",
    );

    if (
      !utilisateur ||
      typeof utilisateur !== "object" ||
      Array.isArray(utilisateur)
    ) {
      return null;
    }

    return utilisateur;
  } catch {
    return null;
  }
}

// Récupère les informations de l'utilisateur connecté.
export function getUtilisateur() {
  try {
    const utilisateur = JSON.parse(
      localStorage.getItem(CLE_UTILISATEUR) || "null",
    );

    if (
      !utilisateur ||
      typeof utilisateur !== "object" ||
      Array.isArray(utilisateur)
    ) {
      return null;
    }

    return utilisateur;
  } catch {
    return null;
  }
}

// Récupère les informations de l'utilisateur connecté.
export function getUtilisateur() {
  try {
    const utilisateur = JSON.parse(
      localStorage.getItem(CLE_UTILISATEUR) || "null",
    );

    if (
      !utilisateur ||
      typeof utilisateur !== "object" ||
      Array.isArray(utilisateur)
    ) {
      return null;
    }

    return utilisateur;
  } catch {
    return null;
  }
}

// Enregistre les informations de connexion.
export function enregistrerSession(token, utilisateur) {
  try {
    localStorage.setItem(CLE_TOKEN, token);
    localStorage.setItem(CLE_UTILISATEUR, JSON.stringify(utilisateur));

    return true;
  } catch {
    supprimerSession();

    return false;
  }
}

// Supprime uniquement les données d'authentification.
export function supprimerSession() {
  let succes = true;

  try {
    localStorage.removeItem(CLE_TOKEN);
  } catch {
    succes = false;
  }

  try {
    localStorage.removeItem(CLE_UTILISATEUR);
  } catch {
    succes = false;
  }

  return succes;
}

// Vérifie le rôle pour l'affichage des fonctionnalités d'administration.
export function estAdministrateur() {
  return getUtilisateur()?.role === "Administrateur";
}

// Vérifie la validité du token auprès du serveur.
export async function verifToken() {
  try {
    const response = await fetch("/api/connexion", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
    });

    return response.ok;
  } catch {
    return null;
  }
}
