import { useEffect, useState } from "react";
import { listerMembres } from "../../services/membresApi.js";
import "./Membres.css";

export default function Membres() {
  const [membres, setMembres] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [actualisation, setActualisation] = useState(0);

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
    setActualisation((precedent) => precedent + 1);
  }

  return (
    <main className="membres">
      <div className="membres__entete">
        <h1>Gestion des membres</h1>

        <button
          type="button"
          className="btn btn--plein"
          onClick={actualiserMembres}
          disabled={chargement}
        >
          Actualiser
        </button>
      </div>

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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
