import { useEffect, useState } from "react";
import { listerMembres, modifierRole } from "../../services/membresApi.js";
import AjoutUtilisateurForm from "../AjoutUtilisateurForm/AjoutUtilisateurForm";
import ConfirmationMembre from "../ConfirmationMembre/ConfirmationMembre";
import Toast from "../Toast/Toast";
import "./Membres.css";

export default function Membres() {
  const [membres, setMembres] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [actualisation, setActualisation] = useState(0);
  const [afficherFormulaire, setAfficherFormulaire] = useState(false);
  const [notification, setNotification] = useState("");
  const [membreSelectionne, setMembreSelectionne] = useState(null);
  const [operationEnCours, setOperationEnCours] = useState(false);
  const [erreurOperation, setErreurOperation] = useState("");

  // Compte les administrateurs actifs de l'organisation.
  const nombreAdministrateurs = membres.filter(
    (membre) => membre.role === "Administrateur",
  ).length;

  // Détermine le nouveau rôle du membre sélectionné.
  const nouveauRole =
    membreSelectionne?.role === "Administrateur"
      ? "Collaborateur"
      : "Administrateur";

  // Charge les membres actifs de l'organisation.
  useEffect(() => {
    let actif = true;

    async function chargerMembres() {
      setChargement(true);
      setErreur("");

      try {
        const resultat = await listerMembres();

        if (actif) {
          setMembres(resultat);
        }
      } catch (error) {
        if (actif) {
          setMembres([]);
          setErreur(error.message || "Impossible de charger les membres");
        }
      } finally {
        if (actif) {
          setChargement(false);
        }
      }
    }

    chargerMembres();

    // Ignore les réponses reçues après le démontage du composant.
    return () => {
      actif = false;
    };
  }, [actualisation]);

  // Déclenche une nouvelle récupération des membres.
  function actualiserMembres() {
    setChargement(true);
    setActualisation((precedent) => precedent + 1);
  }

  // Ferme le formulaire après la création et actualise la liste.
  function membreCree(resultat) {
    setAfficherFormulaire(false);

    setNotification(resultat.message || "Membre créé avec succès");

    actualiserMembres();
  }

  // Masque les données si l'utilisateur perd ses droits d'accès.
  function gererErreurAcces(error) {
    setAfficherFormulaire(false);
    setMembres([]);
    setNotification("");

    setErreur(error.message || "Accès non autorisé");

    actualiserMembres();
  }

  // Vérifie si le rôle du membre peut être modifié.
  function peutModifierRole(membre) {
    return !(membre.role === "Administrateur" && nombreAdministrateurs <= 1);
  }

  // Prépare la confirmation du changement de rôle.
  function ouvrirModificationRole(membre) {
    setNotification("");
    setErreurOperation("");
    setMembreSelectionne(membre);
  }

  // Ferme la confirmation si aucune opération n'est en cours.
  function fermerConfirmation() {
    if (operationEnCours) {
      return;
    }

    setMembreSelectionne(null);
    setErreurOperation("");
  }

  // Enregistre le nouveau rôle auprès du serveur.
  async function confirmerModificationRole() {
    if (!membreSelectionne || operationEnCours) {
      return;
    }

    setOperationEnCours(true);
    setErreurOperation("");

    try {
      const resultat = await modifierRole(membreSelectionne.id, nouveauRole);

      setMembreSelectionne(null);

      setNotification(resultat.message || "Rôle modifié avec succès");

      actualiserMembres();
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        setMembreSelectionne(null);
        gererErreurAcces(error);
        return;
      }

      if (error.status === 404) {
        setMembreSelectionne(null);
        actualiserMembres();
        return;
      }

      setErreurOperation(error.message || "Impossible de modifier le rôle");
    } finally {
      setOperationEnCours(false);
    }
  }

  return (
    <main className="membres">
      <div className="membres__entete">
        <h1>Gestion des membres</h1>

        <div className="membres__actions">
          <button
            type="button"
            className="btn btn--plein"
            onClick={actualiserMembres}
            disabled={
              chargement ||
              afficherFormulaire ||
              Boolean(membreSelectionne) ||
              operationEnCours
            }
          >
            Actualiser
          </button>

          {!chargement && !erreur && (
            <button
              type="button"
              className="btn btn--plein"
              onClick={() => {
                setNotification("");
                setAfficherFormulaire(true);
              }}
              disabled={
                afficherFormulaire ||
                Boolean(membreSelectionne) ||
                operationEnCours
              }
            >
              Ajouter un membre
            </button>
          )}
        </div>
      </div>

      {notification && !erreur && (
        <Toast type="success" message={notification} />
      )}

      {afficherFormulaire && !erreur && (
        <AjoutUtilisateurForm
          onCreated={membreCree}
          onClose={() => setAfficherFormulaire(false)}
          onErreurAcces={gererErreurAcces}
        />
      )}

      <section
        className="membres__section"
        aria-labelledby="titre-liste-membres"
        aria-busy={chargement}
      >
        <h2 id="titre-liste-membres">Membres de l&apos;organisation</h2>

        {chargement && <p role="status">Chargement des membres...</p>}

        {!chargement && erreur && (
          <p role="alert" className="membres__erreur">
            {erreur}
          </p>
        )}

        {!chargement && !erreur && membres.length === 0 && (
          <p>Aucun membre trouvé.</p>
        )}

        {!chargement && !erreur && membres.length > 0 && (
          <>
            <p className="membres__total">
              Nombre de membres : {membres.length}
            </p>

            <div className="membres__tableau-conteneur">
              <table className="membres__tableau">
                <thead>
                  <tr>
                    <th scope="col">Nom</th>
                    <th scope="col">Identifiant</th>
                    <th scope="col">E-mail</th>
                    <th scope="col">Rôle</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {membres.map((membre) => (
                    <tr key={membre.id}>
                      <td>{membre.nom}</td>
                      <td>{membre.identifiant}</td>
                      <td>{membre.email}</td>
                      <td>
                        <span
                          className={`membres__role ${
                            membre.role === "Administrateur"
                              ? "membres__role--administrateur"
                              : "membres__role--collaborateur"
                          }`}
                        >
                          {membre.role}
                        </span>
                      </td>
                      <td>
                        <div className="membres__actions-ligne">
                          <button
                            type="button"
                            className="btn btn--plein"
                            onClick={() => ouvrirModificationRole(membre)}
                            disabled={
                              !peutModifierRole(membre) ||
                              operationEnCours ||
                              afficherFormulaire ||
                              Boolean(membreSelectionne)
                            }
                          >
                            Modifier le rôle
                          </button>

                          {!peutModifierRole(membre) && (
                            <small>Dernier administrateur</small>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      {membreSelectionne && (
        <ConfirmationMembre
          titre="Modifier le rôle"
          libelleConfirmation="Modifier le rôle"
          onConfirmer={confirmerModificationRole}
          onAnnuler={fermerConfirmation}
          chargement={operationEnCours}
          erreur={erreurOperation}
        >
          <p>
            Membre : <strong>{membreSelectionne.nom}</strong>
          </p>

          <p>Rôle actuel : {membreSelectionne.role}</p>

          <p>
            Nouveau rôle : <strong>{nouveauRole}</strong>
          </p>

          {nouveauRole === "Administrateur" ? (
            <p>
              Ce membre pourra gérer les comptes et les rôles de
              l&apos;organisation.
            </p>
          ) : (
            <p>Ce membre perdra ses droits d&apos;administration.</p>
          )}
        </ConfirmationMembre>
      )}
    </main>
  );
}
