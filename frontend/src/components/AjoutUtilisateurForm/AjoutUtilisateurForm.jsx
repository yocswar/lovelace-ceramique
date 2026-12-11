import { useState } from "react";
import { creerMembre } from "../../services/membresApi.js";
import "./AjoutUtilisateurForm.css";

const champsInitiaux = {
  nom: "",
  identifiant: "",
  email: "",
  mdp: "",
  role: "Collaborateur",
};

export default function AjoutUtilisateurForm({
  onCreated,
  onClose,
  onErreurAcces,
}) {
  const [champs, setChamps] = useState(champsInitiaux);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  // Met à jour le champ modifié.
  function modifierChamp(event) {
    const { name, value } = event.target;

    setChamps((precedent) => ({
      ...precedent,
      [name]: value,
    }));
  }

  // Crée un membre dans l'organisation de l'administrateur.
  async function soumettre(event) {
    event.preventDefault();

    if (chargement) {
      return;
    }

    setChargement(true);
    setErreur("");

    const donnees = {
      nom: champs.nom.trim(),
      identifiant: champs.identifiant.trim(),
      email: champs.email.trim(),
      mdp: champs.mdp,
      role: champs.role,
    };

    let resultat;

    try {
      resultat = await creerMembre(donnees);
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        onErreurAcces(error);
        return;
      }

      const details = error.details?.join(" ");

      setErreur(details || error.message || "Impossible de créer le membre");

      return;
    } finally {
      setChargement(false);
    }

    // Informe la page de gestion après la création.
    setChamps(champsInitiaux);
    onCreated(resultat);
  }

  return (
    <form
      className="ajout-utilisateur"
      onSubmit={soumettre}
      aria-busy={chargement}
    >
      <h2>Ajouter un membre</h2>

      <label>
        Nom
        <input
          type="text"
          name="nom"
          value={champs.nom}
          onChange={modifierChamp}
          maxLength={50}
          autoComplete="off"
          disabled={chargement}
          required
        />
      </label>

      <label>
        Identifiant
        <input
          type="text"
          name="identifiant"
          value={champs.identifiant}
          onChange={modifierChamp}
          maxLength={25}
          autoComplete="off"
          disabled={chargement}
          required
        />
      </label>

      <label>
        E-mail
        <input
          type="email"
          name="email"
          value={champs.email}
          onChange={modifierChamp}
          maxLength={120}
          autoComplete="off"
          disabled={chargement}
          required
        />
      </label>

      <label>
        Mot de passe
        <input
          type="password"
          name="mdp"
          value={champs.mdp}
          onChange={modifierChamp}
          autoComplete="new-password"
          minLength={8}
          disabled={chargement}
          required
        />
      </label>

      <label>
        Rôle
        <select
          name="role"
          value={champs.role}
          onChange={modifierChamp}
          disabled={chargement}
        >
          <option value="Collaborateur">Collaborateur</option>

          <option value="Administrateur">Administrateur</option>
        </select>
      </label>

      {champs.role === "Administrateur" && (
        <p className="ajout-utilisateur__avertissement">
          Ce membre pourra gérer les comptes et les rôles de
          l&apos;organisation.
        </p>
      )}

      {erreur && (
        <p role="alert" className="ajout-utilisateur__erreur">
          {erreur}
        </p>
      )}

      <div className="ajout-utilisateur__actions">
        <button
          type="button"
          className="btn btn--plein"
          onClick={onClose}
          disabled={chargement}
        >
          Annuler
        </button>

        <button type="submit" className="btn btn--plein" disabled={chargement}>
          {chargement ? "Création..." : "Créer le compte"}
        </button>
      </div>
    </form>
  );
}
