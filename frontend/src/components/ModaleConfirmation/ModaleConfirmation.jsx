import { useEffect, useRef} from "react";

function ModaleConfirmation({message, onConfirmer, onAnnuler}){
    const modalRef = useRef(null);

    useEffect(() => {
        if(modalRef.current?.open && !showoModal.show){
            modalRef.current.close()
        }
        else if(!modalRef.current?.open && showModal.show){
            modalRef.current.showModal()
        }
    }, []);

    function confirmer() {
        onConfirmer();
    }

    function annuler(){
        onAnnuler();
    }

    return(
        <>
        <dialog ref={modalRef} className="modale-contenu" >

                <p>{message}</p>
        

            <article className="modale-bouton">
                <button type="button" OnClick={confirmer}>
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