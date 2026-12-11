import { useEffect, useId, useRef } from "react";
import "./ConfirmationMembre.css";

export default function ConfirmationMembre({
  titre,
  children,
  libelleConfirmation = "Confirmer",
  onConfirmer,
  onAnnuler,
  chargement = false,
  erreur = "",
  danger = false,
}) {
  const dialogueRef = useRef(null);
  const titreId = useId();

  // Ouvre la boîte de dialogue en mode modal.
  useEffect(() => {
    const dialogue = dialogueRef.current;

    dialogue.showModal();

    return () => {
      dialogue.close();
    };
  }, []);

  // Empêche la fermeture pendant une opération en cours.
  function annuler(event) {
    event.preventDefault();

    if (!chargement) {
      onAnnuler();
    }
  }

  return (
    <dialog
      ref={dialogueRef}
      className="confirmation-membre"
      aria-labelledby={titreId}
      aria-busy={chargement}
      onCancel={annuler}
    >
      <h2 id={titreId}>{titre}</h2>

      <div className="confirmation-membre__contenu">{children}</div>

      {erreur && (
        <p role="alert" className="confirmation-membre__erreur">
          {erreur}
        </p>
      )}

      <div className="confirmation-membre__actions">
        <button
          type="button"
          className="btn btn--plein"
          onClick={onAnnuler}
          disabled={chargement}
          autoFocus
        >
          Annuler
        </button>

        <button
          type="button"
          className={`btn btn--plein ${
            danger ? "confirmation-membre__danger" : ""
          }`}
          onClick={onConfirmer}
          disabled={chargement}
        >
          {chargement ? "Traitement..." : libelleConfirmation}
        </button>
      </div>
    </dialog>
  );
}
