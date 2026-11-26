import { useEffect, useRef } from "react";
import "./ModaleConfirmation.css" ;

/* */
function ModaleConfirmation({message, onConfirmer, onAnnuler}){
    const modaleRef = useRef(null);

    useEffect(() => {
        modaleRef.current?.showModal();
    }, []);

    function confirmer() {
        modaleRef.current?.close();
        onConfirmer();
    }

    function annuler(){
        modaleRef.current?.close();
        onAnnuler();
        
    }

    return(
        <>
        <dialog ref={modaleRef} className="modal" >

                <p>{message}</p>
        

            <article className="modal-bouton">
                <button type="button" onClick={confirmer}>
                    Valider
                </button>

                <button type="button" onClick={annuler}>
                    Annuler
                </button>
            </article>
        
        </dialog>

        </>
    )
}

export default ModaleConfirmation;