import { getToken } from "../utils/auth.js";

const URL_MEMBRES = "/api/membres";

// Centralise les requêtes vers l'API de gestion des membres.
async function requeteMembres(method = "GET", donnees = null) {
  const token = getToken();

  if (!token) {
    const erreur = new Error("Authentification requise");
    erreur.status = 401;

    throw erreur;
  }

  const options = {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  };

  // Ajoute un corps JSON uniquement lorsque la requête le nécessite.
  if (donnees !== null) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(donnees);
  }

  const reponse = await fetch(URL_MEMBRES, options);

  // Vérifie que le serveur renvoie une réponse JSON exploitable.
  let resultat;

  try {
    resultat = await reponse.json();
  } catch {
    const erreur = new Error("Réponse invalide du serveur");
    erreur.status = reponse.status;

    throw erreur;
  }

  // Transmet les erreurs HTTP et les détails de validation.
  if (!reponse.ok) {
    const erreur = new Error(resultat?.message || "Une erreur est survenue");

    erreur.status = reponse.status;
    erreur.details = Array.isArray(resultat?.erreurs) ? resultat.erreurs : [];

    throw erreur;
  }

  return resultat;
}

// Récupère les membres actifs de l'organisation.
export async function listerMembres() {
  const resultat = await requeteMembres();

  if (!Array.isArray(resultat?.membres)) {
    throw new Error("Liste des membres invalide");
  }

  return resultat.membres;
}

// Crée un nouveau membre dans l'organisation.
export function creerMembre(donnees) {
  return requeteMembres("POST", donnees);
}

// Modifie le rôle d'un membre.
export function modifierRole(id, role) {
  return requeteMembres("PATCH", { id, role });
}

// Supprime logiquement un membre.
export function supprimerMembre(id) {
  return requeteMembres("DELETE", { id });
}
