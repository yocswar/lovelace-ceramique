import { useNavigate } from "react-router-dom";
import Commandes from "../Commandes/Commandes";
import IconePlus from "../IconePlus/IconePlus";
import "./Accueil.css";

function Accueil() {
  const navigate = useNavigate();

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

      <Commandes />
    </main>
  );
}

export default Accueil;
