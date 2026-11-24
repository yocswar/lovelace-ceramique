import { useState } from "react";

function ModaleConfirmation({message, onConfirmer, onAnnuler}){

    return(
        <>
        <section className="modale-fond" >

            <article className="modale-contenu">
                <p>{message}</p>
            </article>

            <article className="modale-bouton">
                <button type="button" OnClick={onConfirmer}>
                    Valider
                </button>

                <button type="button" onClick={onAnnuler}>
                    Annuler
                </button>
            </article>
        
        </section>

        </>
    )
}

export default ModaleConfirmation;