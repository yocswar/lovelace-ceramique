import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Commandes from "../Commandes/Commandes";
import "./Accueil.css";
import IconePlus from "../IconePlus/IconePlus";

function Accueil() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [utilisateur, setUtilisateur] = useState([]);

  async function verifierConnexion() {
    setLoading(true);
    setMessage("");
    setStatus("");

    try {
      const response = await fetch("/api/healthcheck", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Erreur de connexion au serveur");
      }

      const data = await response.json();

      if (data.status === "ok" && data.database === "connected") {
        setMessage(data.message);
        setStatus("success");
      } else {
        throw new Error("La base de données est indisponible");
      }
    } catch (error) {
      setMessage(error.message);
      setStatus("error");
    } finally {
      setLoading(false);
    }
  }

  async function getUtilisateur() {
    setLoading(true);
    setMessage("");
    setStatus("");

    try {
      const response = await fetch("/api/utilisateur", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Erreur lors de la récupération des utilisateurs");
      }

      const data = await response.json();

      if (data.status === "ok" && data.database === "connected") {
        setMessage(data.message);
        setStatus("success");
        setUtilisateur(data.result);
      } else {
        throw new Error("La base de données est indisponible");
      }
    } catch (error) {
      setMessage(error.message);
      setStatus("error");
    } finally {
      setLoading(false);
    }
  }

  // ✅ 1) On APPELLE les deux fonctions une seule fois, au montage du composant
  useEffect(() => {
    verifierConnexion();
    getUtilisateur();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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