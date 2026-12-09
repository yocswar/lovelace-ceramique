import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import FormulaireConnexion from "./components/FormulaireConnexion/FormulaireConnexion";
import FormulaireOrganisation from "./components/FormulaireOrganisation/FormulaireOrganisation";
import Accueil from "./components/Accueil/Accueil";
import Header from "./components/Header/Header";
import FormulaireCommande from "./components/FormulaireCommande/FormulaireCommande";
import TableauDeBord from "./components/TableauDeBord/TableauDeBord";
import AjoutUtilisateurForm from "./components/AjoutUtilisateurForm/AjoutUtilisateurForm";
import {
  getToken,
  getUtilisateur,
  estAdministrateur,
  verifToken,
} from "./utils/auth.js";
import "./App.css";

// Vérifie la session auprès du serveur avant d'afficher les pages privées.
function RouteProtegee({ children }) {
  // null = vérification en cours, true = connecté, false = non connecté
  const [estConnecte, setEstConnecte] = useState(null);

  useEffect(() => {
    let annule = false;

    verifToken().then((resultat) => {
      if (!annule) {
        setEstConnecte(Boolean(resultat));
      }
    });

    // Évite de mettre à jour l'état si le composant est démonté.
    return () => {
      annule = true;
    };
  }, []);

  if (!getToken() || !getUtilisateur()) {
    return <Navigate to="/connexion" replace />;
  }

  if (estConnecte === null) {
    return <p>Chargement…</p>;
  }

  if (!estConnecte) {
    return <Navigate to="/connexion" replace />;
  }

  return (
    <>
      <Header />
      {children}
    </>
  );
}

// Réserve les pages d'administration aux comptes administrateurs.
function RouteAdministrateur({ children }) {
  if (!estAdministrateur()) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/creation-organisation"
        element={<FormulaireOrganisation />}
      />

      <Route path="/connexion" element={<FormulaireConnexion />} />

      <Route
        path="/"
        element={
          <RouteProtegee>
            <Accueil />
          </RouteProtegee>
        }
      />

      <Route
        path="/creation-commande"
        element={
          <RouteProtegee>
            <FormulaireCommande />
          </RouteProtegee>
        }
      />

      <Route
        path="/tableau-de-bord"
        element={
          <RouteProtegee>
            <RouteAdministrateur>
              <TableauDeBord />
            </RouteAdministrateur>
          </RouteProtegee>
        }
      />

      <Route
        path="/ajout-utilisateur"
        element={
          <RouteProtegee>
            <RouteAdministrateur>
              <main className="app">
                <AjoutUtilisateurForm />
              </main>
            </RouteAdministrateur>
          </RouteProtegee>
        }
      />

      <Route path="*" element={<p>Page introuvable</p>} />
    </Routes>
  );
}
