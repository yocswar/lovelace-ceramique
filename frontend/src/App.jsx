// App.jsx
import { useEffect, useState, useCallback } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import FormulaireConnexion from "./components/FormulaireConnexion/FormulaireConnexion";
import { getToken, getUtilisateur, verifToken, estAdministrateur } from "./utils/auth.js";
import FormulaireOrganisation from "./components/FormulaireOrganisation/FormulaireOrganisation";
import Accueil from "./components/Accueil/Accueil";
import Header from "./components/Header/Header";
import FormulaireCommande from "./components/FormulaireCommande/FormulaireCommande";
import Membres from "./components/Membres/Membres";
import TableauDeBord from "./components/TableauDeBord/TableauDeBord";
import RedirectionAvecToast from "./components/RedirectionAvecToast/RedirectionAvecToast";
import "./App.css";

// Bloque l'accès aux pages privées si l'utilisateur n'a pas de token
function RouteProtegee({ children, adminOnly = false }) {
  const [toast, setToast] = useState(null);
  
  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000); // disparaît après 3 s
  }, []);

  // null = vérification en cours, true = connecté, false = non connecté
  const [estConnecte, setEstConnecte] = useState(null);

  useEffect(() => {
    let annule = false;

    verifToken().then((resultat) => {
      if (!annule) setEstConnecte(Boolean(resultat));
    });

    // Évite de mettre à jour l'état si le composant est démonté entre-temps
    return () => {
      annule = true;
    };
  }, []);

  if (!getToken() || !getUtilisateur()) {
    return <RedirectionAvecToast to="/connexion" message="Session expirée. Veuillez vous reconnecter" />;
  }

  if (estConnecte === null) {
    return <p>Chargement…</p>; // ou un spinner
  }

  if (!estConnecte) {
    return <RedirectionAvecToast to="/connexion" message="Session expirée. Veuillez vous reconnecter" />;
  }

  if (adminOnly && !estAdministrateur()) {
    return <RedirectionAvecToast to="/" message="Accès réservé aux administrateurs" />;
  }

  // Ajout d'un return pour afficher unniquement le header quand l'utilisateur est connectée
  return (
    <>
      <Header />
      {children}
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/creation-organisation"
        element={<FormulaireOrganisation />}
      />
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
            <TableauDeBord />
          </RouteProtegee>
        }
      />
      <Route
        path="/membres"
        element={
          <RouteProtegee adminOnly>
            <Membres />
          </RouteProtegee>
        }
      />
      <Route path="*" element={<p>Page introuvable</p>} />
    </Routes>
  );
}
