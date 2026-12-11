import { useEffect, useId, useRef } from "react";
import "./Modale.css";

function Modale({ ouvert, titre, onFermer, children }) {
    const modaleRef = useRef(null);
    const titreId = useId();

    useEffect(() => {
        const modale = modaleRef.current;

        if (!modale) return;

        if (ouvert && !modale.open) {
            modale.showModal();
        } else if (!ouvert && modale.open) {
            modale.close();
        }
    }, [ouvert]);

    function gererAnnulation(event) {
        // On laisse React gérer la fermeture de la modale.
        event.preventDefault();
        onFermer?.();
    }

    return (
        // On donne à toutes les modales la même forme
        <dialog
            ref={modaleRef}
            className="modale"
            aria-labelledby={titre ? titreId : undefined}
            onCancel={gererAnnulation}
        >
            {titre && (
                <h2 id={titreId} className="modale-titre">
                    {titre}
                </h2>
            )}

            <div className="modale-contenu">
            {/*Structure à personnalisée en fonction du besoin de la modale (formulaire,boutons, messages... )*/} 
                {children}
            </div>
        </dialog>
    );
}

export default Modale;
