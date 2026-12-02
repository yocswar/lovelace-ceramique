// App.jsx
// test de push sur branch dev avec blocage PR voulu
echo "const unused = 42; // erreur ESLint"

import { Routes, Route, Navigate } from "react-router-dom";
import FormulaireConnexion, { getToken } from "./components/FormulaireConnexion/FormulaireConnexion";
import FormulaireOrganisation from "./components/FormulaireOrganisation/FormulaireOrganisation";
import Accueil from "./components/Accueil/Accueil";
import Header from "./components/Header/Header";
import FormulaireCommande from "./components/FormulaireCommande/FormulaireCommande";
import "./App.css";

// Bloque l'accès aux pages privées si l'utilisateur n'a pas de token
function RouteProtegee({ children }) {
  if (!getToken()) {
    return <Navigate to="/connexion" replace />;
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
      <Route path="/creation-organisation" element={<FormulaireOrganisation />} />
      <Route path="/connexion" element={<FormulaireConnexion />} />
      <Route path="/" element={<RouteProtegee><Accueil /></RouteProtegee>} />
      <Route
        path="/creation-commande"
        element={<RouteProtegee><FormulaireCommande /></RouteProtegee>}
      />
      <Route path="*" element={<p>Page introuvable</p>} />
    </Routes>
  );
}