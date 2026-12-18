import { useEffect, useState } from "react";
import {
  listerMembres,
  modifierRole,
  supprimerMembre,
} from "../../services/membresApi.js";
import AjoutUtilisateurForm from "../AjoutUtilisateurForm/AjoutUtilisateurForm";
import { getUtilisateur } from "../../utils/auth.js";
import Toast from "../Toast/Toast";
import "./Membres.css";
import Modale from "../Modale/Modale";

export default function Membres() {
  const [membres, setMembres] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [actualisation, setActualisation] = useState(0);
  const [afficherFormulaire, setAfficherFormulaire] = useState(false);
  const [notification, setNotification] = useState(null);
  const [operationEnCours, setOperationEnCours] = useState(false);
  const [modifierMembre, setModifierMembre] = useState(null);
  const [membreASupprimer, setMembreASupprimer] = useState(null);

  const utilisateurConnecte = getUtilisateur();

  const nombreAdministrateurs = membres.filter(
    (membre) => membre.role === "Administrateur",
  ).length;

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

    return () => {
      actif = false;
    };
  }, [actualisation]);

  // Actualise la liste après une modification.
  function actualiserMembres() {
    setChargement(true);
    setActualisation((precedent) => precedent + 1);
  }

  // Ferme le formulaire après la création d'un membre.
  function membreCree(resultat) {
    setAfficherFormulaire(false);

    setNotification({
      type: "success",
      message: resultat.message || "Membre créé avec succès",
    });

    actualiserMembres();
  }

  // Masque les données en cas de perte des droits d'accès.
  function gererErreurAcces(error) {
    setAfficherFormulaire(false);
    setMembres([]);
    setNotification(null);
    setErreur(error.message || "Accès non autorisé");

    actualiserMembres();
  }

  // Protège le dernier administrateur de l'organisation.
  function estDernierAdministrateur(membre) {
    return membre.role === "Administrateur" && nombreAdministrateurs <= 1;
  }

  // Identifie le compte de l'utilisateur connecté.
  function estComptePersonnel(membre) {
    return membre.id === utilisateurConnecte?.id;
  }

  // Protège les membres qui ne peuvent pas être modifiés.
  function membreProtege(membre) {
    return (
      !utilisateurConnecte?.id ||
      estComptePersonnel(membre) ||
      estDernierAdministrateur(membre)
    );
  }
  // Traite les erreurs des opérations administratives.
  function gererErreurOperation(error) {
    if (error.status === 401 || error.status === 403) {
      gererErreurAcces(error);
      return;
    }

    setNotification({
      type: "error",
      message: error.message || "Une erreur est survenue",
    });

    if (error.status === 404 || error.status === 409) {
      actualiserMembres();
    }
  }


  // Modifie le rôle après confirmation.
  async function changerRole(membre) {
    if (actionsBloquees || membreProtege(membre)) {
      return;
    }

    const nouveauRole =
      membre.role === "Administrateur" ? "Collaborateur" : "Administrateur";

    setOperationEnCours(true);
    setNotification(null);

    try {
      const resultat = await modifierRole(membre.id, nouveauRole);

      setNotification({
        type: "success",
        message: resultat.message || "Rôle modifié avec succès",
      });

      actualiserMembres();
    } catch (error) {
      gererErreurOperation(error);
    } finally {
      setOperationEnCours(false);
    }
  }

  // Supprime un membre après confirmation.
  async function supprimer(membre) {
    if (actionsBloquees || membreProtege(membre)) {
      return;
    }

    // const confirmation = window.confirm(
    //   `Supprimer le compte de ${membre.nom} ?\n\n` +
    //     "Les pièces restant à fabriquer seront désassignées.\n" +
    //     "L'historique de production sera conservé.",
    // );

    // if (!confirmation) {
    //   return;
    // }

    setOperationEnCours(true);
    setNotification(null);

    try {
      const resultat = await supprimerMembre(membre.id);

      setNotification({
        type: "success",
        message: resultat.message || "Membre supprimé avec succès",
      });

      actualiserMembres();
    } catch (error) {
      gererErreurOperation(error);
    } finally {
      setOperationEnCours(false);
    }
  }

  const actionsBloquees = chargement || operationEnCours || afficherFormulaire;

  return (
    <main className="membres">
      <div className="membres__entete">
        <h1>Gestion des membres</h1>

        <div className="membres__actions">
          <button
            type="button"
            className="btn btn--plein"
            onClick={actualiserMembres}
            disabled={actionsBloquees}
          >
            Actualiser
          </button>

          {!chargement && !erreur && (
            <button
              type="button"
              className="btn btn--plein"
              onClick={() => {
                setNotification(null);
                setAfficherFormulaire(true);
              }}
              disabled={actionsBloquees}
            >
              Ajouter un membre
            </button>
          )}
        </div>
      </div>

      {notification && !erreur && (
        <Toast type={notification.type} message={notification.message} />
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
        aria-busy={chargement || operationEnCours}
      >
        <h2 id="titre-liste-membres">Membres de l&apos;organisation</h2>

        {chargement && <p role="status">Chargement des membres...</p>}

        {operationEnCours && <p role="status">Traitement en cours...</p>}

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
                      <td>
                        {membre.nom}
                        {estComptePersonnel(membre) && <strong> (Vous)</strong>}
                      </td>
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
                            onClick={() => setModifierMembre(membre)}
                            disabled={actionsBloquees || membreProtege(membre)}
                          >
                            Modifier le rôle
                          </button>

                          <button
                            type="button"
                            className="btn btn--plein membres__supprimer"
                            onClick={() => setMembreASupprimer(membre)}
                            disabled={actionsBloquees || membreProtege(membre)}
                          >
                            Supprimer
                          </button>

                          {estComptePersonnel(membre) ? (
                            <small>Votre compte</small>
                          ) : (
                            estDernierAdministrateur(membre) && (
                              <small>Dernier administrateur</small>
                            )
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
      
        {modifierMembre && (
          <Modale
            ouvert={true}
            titre="Modifier le rôle"
            onFermer={() => setModifierMembre(null)}
          >
            <p>Modifier le rôle de {modifierMembre.nom} ?</p>

            <p className="membres__transition-role">
              <span
                className={`membres__role ${
                  modifierMembre.role === "Administrateur"
                    ? "membres__role--administrateur"
                    : "membres__role--collaborateur"
                }`}
              >
                {modifierMembre.role}
              </span>

              {" → "}

              <span
                className={`membres__role ${
                  modifierMembre.role === "Administrateur"
                    ? "membres__role--collaborateur"
                    : "membres__role--administrateur"
                }`}
              >
                {modifierMembre.role === "Administrateur"
                  ? "Collaborateur"
                  : "Administrateur"}
              </span>
            </p>

            <div className="modale-conteneur-boutons">
              <button
                type="button"
                onClick={() => {
                  changerRole(modifierMembre);
                  setModifierMembre(null);
                }}
              >
                Valider
              </button>

              <button
                type="button"
                onClick={() => setModifierMembre(null)}
              >
                Annuler
              </button>
            </div>
          </Modale>
        )}
        
        {membreASupprimer && (
          <Modale
            ouvert={true}
            titre="Supprimer un membre"
            onFermer={() => setMembreASupprimer(null)}
          >
            <p>Supprimer le compte de {membreASupprimer.nom} ?</p>

            <p className="modale-avertissement">
              Les pièces restant à fabriquer seront désassignées.
              L'historique de production sera conservé.
            </p>

            <div className="modale-conteneur-boutons">
              <button
                type="button"
                onClick={() => {
                  supprimer(membreASupprimer);
                  setMembreASupprimer(null);
                }}
              >
                Valider
              </button>

              <button
                type="button"
                onClick={() => setMembreASupprimer(null)}
              >
                Annuler
              </button>
            </div>
          </Modale>
        )}
    </main>
  );
}
