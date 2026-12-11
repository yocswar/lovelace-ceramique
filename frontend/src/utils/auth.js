// Helpers d'authentification centralisés.

const CLE_UTILISATEUR = "utilisateur";

export function getToken() {
  try {
    return localStorage.getItem("token");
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

export async function verifToken() {
  try {
    const response = await fetch("/api/connexion", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    return response.ok;
  } catch {
    return null;
  }
}
