import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Commandes from "../Commandes/Commandes";
import "./Accueil.css";
import IconePlus from "../IconePlus/IconePlus";

// Appel GET qui vérifie la réponse et la base de données ; renvoie le JSON ou lève une erreur.
// Fonction hors composant : elle ne touche à aucun état React.
async function appelerApi(url, messageErreur) {
  const response = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!response.ok) {
    throw new Error(messageErreur);
  }

  const data = await response.json();

  if (data.status !== "ok" || data.database !== "connected") {
    throw new Error("La base de données est indisponible");
  }

  return data;
}

function Accueil() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true); // chargement dès le premier rendu
  const [status, setStatus] = useState("");
  const [utilisateur, setUtilisateur] = useState([]);

  // Au montage : on vérifie la connexion et on récupère les utilisateurs.
  // Les setState sont appelés dans des callbacks (.then), pas directement dans l'effet.
  useEffect(() => {
    let annule = false; // évite de mettre à jour un composant démonté

    Promise.all([
      appelerApi("/api/healthcheck", "Erreur de connexion au serveur"),
      appelerApi("/api/utilisateur", "Erreur lors de la récupération des utilisateurs"),
    ])
      .then(([, donneesUtilisateurs]) => {
        if (annule) return;
        setMessage(donneesUtilisateurs.message);
        setStatus("success");
        setUtilisateur(donneesUtilisateurs.result);
      })
      .catch((error) => {
        if (annule) return;
        setMessage(error.message);
        setStatus("error");
      })
      .finally(() => {
        if (!annule) setLoading(false);
      });

    return () => {
      annule = true;
    };
  }, []);

  return (
    <main className="app">
      <section className="accueil-section">
        <button
          type="button"
          className="btn btn--plein"
          onClick={() => navigate("/creation-commande")}
        >
          <IconePlus />
          Nouvelle commande
        </button>
      </section>

      {/* ✅ 2) On AFFICHE les états (message, loading, status, utilisateur) */}
      {loading && (
        <p className="accueil-loading" role="status">
          Chargement…
        </p>
      )}

      {status && (
        <p
          className={`accueil-message accueil-message--${status}`}
          role="alert"
        >
          {message}
        </p>
      )}

      {Array.isArray(utilisateur) && utilisateur.length > 0 && (
        <section className="accueil-utilisateurs">
          <h2>Utilisateurs</h2>
          <ul>
            {utilisateur.map((u, i) => (
              <li key={u.id ?? i}>{u.nom ?? u.email ?? JSON.stringify(u)}</li>
            ))}
          </ul>
        </section>
      )}

      <Commandes />
    </main>
  );
}

export default Accueil;