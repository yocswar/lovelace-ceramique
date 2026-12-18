import { useCallback, useEffect, useState } from "react";
import Toast from "../Toast/Toast";
import "./Kanban.css";
import TicketMenu from "../TicketMenu/TicketMenu";
import TimerBloc from "../TimerBloc/TimerBloc";
import { getToken } from "../../utils/auth.js";
import Chevron from "../Chevron/Chevron";
import Modale from "../Modale/Modale";

// Kanban d'une commande (US.14). On glisse une carte dans n'importe quelle colonne pour changer son étape (US.12).
function Kanban({
  commandeId,
  titre,
  actualiserStatut,
  statut,
  plie,
  togglePlie,
  ouvrirAjoutPiece,
}) {
  const [etapes, setEtapes] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rechargement, setRechargement] = useState(0); // incrémenté pour relancer le chargement
  const [enCours, setEnCours] = useState(null); // carte en cours d'envoi au back
  const [ticketGlisse, setTicketGlisse] = useState(null); // carte en train d'être glissée
  const [colonneSurvolee, setColonneSurvolee] = useState(null); // colonne sous la souris pendant le glisser
  const [ticketPerdu, setTicketPerdu] = useState(null); // carte qui vient d'arriver en Perte : ouvre la modal
  const [timers, setTimers] = useState([]); //#109 : les configs de l'atelier (étape + pièce + durée)
  const [ticketTimer, setTicketTimer] = useState(null); // carte qui vient d'arriver dans une colonne à timer
  const [ticketSelectionne, setTicketSelectionne] = useState(null);
  const [ticketASupprimer, setTicketASupprimer] = useState(null); // US.16 : ticket en attente de confirmation de suppression
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [utilisateurSelectionne, setUtilisateurSelectionne] = useState("");
  const [toast, setToast] = useState(null);
  const [modalFinalisation, setModalFinalisation] = useState(false);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000); // disparaît après 3 s
  }, []);

  const chargerUtilisateurs = () => {
    fetch("/api/utilisateurs", {
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    })
      .then((response) => response.json())
      .then((data) => setUtilisateurs(data.utilisateurs));
  };

  // On recharge si la commande change ou si "rechargement" est incrémenté.
  // Les setState sont appelés dans des callbacks (.then), pas directement dans l'effet.
  useEffect(() => {
    let annule = false; // évite de mettre à jour un composant démonté

    fetch("/api/tickets?id=" + commandeId)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Chargement impossible");
        }
        return data;
      })
      .then((data) => {
        if (annule) return;
        setEtapes(data.etapes);
        setTickets(data.tickets);
      })
      .catch((error) => {
        if (!annule) showToast("error", error.message);
      })
      .finally(() => {
        if (!annule) setLoading(false);
      });

    return () => {
      annule = true;
    };
  }, [commandeId, rechargement, showToast]);

  //#109 : chargées une fois, elles disent quelle pièce, dans quelle colonne, propose un timer
  useEffect(() => {
    let annule = false;
    async function chargerTimers() {
      try {
        const response = await fetch("/api/timers", { headers: { Authorization: `Bearer ${getToken()}` } });
        const data = await response.json();
        if (!annule && data.status === "ok") setTimers(data.timers);
      } catch {
        // sans configs (réseau, 401…), le Kanban fonctionne normalement : pas de timer proposé
      }
    }
    chargerTimers();
    return () => {
      annule = true;
    };
  }, []);

  async function changerEtape(ticketId, etapeId) {
    setEnCours(ticketId);

    try {
      const response = await fetch(`/api/tickets`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: ticketId, etape_id: etapeId }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Changement d'étape impossible");
      }

      // Mise à jour locale : la carte change de colonne sans recharger la page
      setTickets((prev) =>
        prev.map((ticket) =>
          ticket.id === ticketId ? { ...ticket, etape_id: data.etape.id, timer_fin: null } : ticket,
        ),
      );

      actualiserStatut(commandeId, data.statut_commande);

      showToast("success", data.message);

        //#109 : seule la pièce configurée pour cette colonne propose un timer (demande de Tom)
      const ticket = tickets.find((t) => t.id === ticketId);
      const config = timers.find((t) => t.etape_id === data.etape.id && t.piece_id === ticket?.piece_id);
      if (config) {
        setTicketTimer({ ...ticket, duree: config.duree_minutes });
      }
      // US.13 : on se fie à la réponse du back, qui connaît le vrai nom de l'étape
      if (data.etape.nom === "Perte") {
        setTicketPerdu(tickets.find((ticket) => ticket.id === ticketId));
      }
    } catch (error) {
      showToast("error", error.message);
    } finally {
      setEnCours(null);
    }
  }

  async function finaliserCommande() {
    try {
      const response = await fetch("/api/commandes", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ id: commandeId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      actualiserStatut(commandeId, "terminee");
      setModalFinalisation(false);

    } catch (error) {
      showToast("error", error.message);
    }
  }

  async function recreerPiece() {
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_id: ticketPerdu.id }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Recréation impossible");
      }

      // Copie locale de la carte perdue : pas besoin de recharger tout le Kanban.
      // etapes[0] = "À faire", car le back renvoie les étapes triées par ordre.
      const nouvelleCarte = {
        ...ticketPerdu,
        id: data.ticket_id,
        etape_id: etapes[0].id,
        artisan: null,
      };
      setTickets((prev) => [...prev, nouvelleCarte]);

      actualiserStatut(commandeId, "en_cours");

      showToast("success", data.message);
    } catch (error) {
      showToast("error", error.message);
    } finally {
      setTicketPerdu(null);
    }
  }

    async function lancerTimer() {
    try {
      const response = await fetch("/api/tickets/timer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ ticket_id: ticketTimer.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Impossible de lancer le timer");

      setTickets((prev) => prev.map((t) => (t.id === data.ticket_id ? { ...t, timer_fin: data.timer_fin } : t)));
      showToast("success", `Timer lancé pour ${ticketTimer.piece}`);
    } catch (error) {
      showToast("error", error.message);
    } finally {
      setTicketTimer(null);
    }
  }

  // US.16 : suppression d'un ticket après confirmation dans la modal
  async function supprimerTicket() {
    try {
      const response = await fetch("/api/tickets", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ id: ticketASupprimer.id }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Suppression impossible");
      }

      // La carte disparaît de la colonne sans recharger le Kanban
      setTickets((prev) =>
        prev.filter((ticket) => ticket.id !== ticketASupprimer.id),
      );
      actualiserStatut(commandeId, data.statut_commande);
      showToast("success", data.message || "Ticket supprimé");
    } catch (error) {
      showToast("error", error.message);
    } finally {
      setTicketASupprimer(null);
    }
  }

  function finGlisser() {
    setTicketGlisse(null);
    setColonneSurvolee(null);
  }

  async function assignerUtilisateur() {
    const response = await fetch("/api/tickets/assignation", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({
        id: ticketSelectionne.id,
        utilisateur_id:
          utilisateurSelectionne === "aucun"
            ? null
            : Number(utilisateurSelectionne),
      }),
    });

    if (response.ok) {
      showToast(
        "success",
        utilisateurSelectionne === "aucun"
          ? "Utilisateur désassigné !"
          : "Utilisateur assigné !",
      );
      setRechargement((n) => n + 1); // Recharge les tickets
      setTicketSelectionne(null); // Sort de la modal
    } else {
      showToast("error", "Erreur lors de l'assignation");
    }
  }

  function calculerProgressionTicket(ticket) {
    const etapesFabrication = etapes.filter((etape) => etape.nom !== "Perte");

    const indexEtape = etapesFabrication.findIndex(
      (etape) => etape.id === ticket.etape_id,
    );

    if (indexEtape === -1 || etapesFabrication.length <= 1) {
      return 0;
    }

    return (indexEtape / (etapesFabrication.length - 1)) * 100;
  }

  function calculerProgressionCommande() {
    if (tickets.length === 0) {
      return 0;
    }

    let progressionTotale = 0;

    tickets.forEach((ticket) => {
      progressionTotale += calculerProgressionTicket(ticket);
    });

    return progressionTotale / tickets.length;
  }

  const progressionCommande = calculerProgressionCommande();

  const etapePerte = etapes.find((etape) => etape.nom === "Perte");

  const nombreTicketsPerdus = tickets.filter(
    (ticket) => ticket.etape_id === etapePerte?.id,
  ).length;

  if (loading) {
    return <p>Chargement de l&apos;atelier…</p>;
  }

  return (
    <section className="kanban-section">
      <header className="commande-header">
        <button
          type="button"
          className="chevron-bouton"
          onClick={togglePlie}
          aria-expanded={!plie}
          aria-label={plie ? "Déplier la commande" : "Replier la commande"}
        >
          <Chevron plie={plie} />
        </button>
        <h2>{titre}</h2>

        <div className="progression-commande">
          <progress value={progressionCommande} max={100} />
          <span>{Math.round(progressionCommande)}%</span>
        </div>

        {statut === "a_finaliser" && (
          <button
            className="bouton-finaliser"
            type="button"
            onClick={() => setModalFinalisation(true)}
          >
            Finaliser la commande
          </button>
        )}
        <button
          type="button"
          className="ajout-piece-bouton"
          onClick={ouvrirAjoutPiece}
          aria-label={"Ajouter une pièce à la commande n°" + commandeId}
          title="Ajouter une pièce"
        >
          +
        </button>
      </header>
      
        <Modale
          ouvert={modalFinalisation}
          titre="Finaliser la commande"
          onFermer={() => setModalFinalisation(false)}
        >
          <p>Voulez-vous vraiment finaliser cette commande ?</p>

          {nombreTicketsPerdus > 0 && (
            <p className="modale-avertissement">
              Attention : cette commande contient {nombreTicketsPerdus}
              {" "}pièce(s) perdue(s).
            </p>
          )}

          <p>
            Une fois finalisée, cette commande ne sera
            plus visible dans la liste des commandes actives.
          </p>

          <div className="modale-conteneur-boutons">
            <button type="button" onClick={finaliserCommande}>
              Confirmer
            </button>

            <button type="button" onClick={() => setModalFinalisation(false)}>
              Annuler
            </button>
          </div>
        </Modale>

      {ticketPerdu && (
        <Modale
          ouvert={Boolean(ticketPerdu)}
          titre="Perte de tickets"
          onFermer={() => setTicketPerdu(null)}
        >
          <p>
            "{ticketPerdu.piece}" est perdue. Recréer la pièce dans "À faire" ?
          </p>
          <div className="modale-conteneur-boutons">
            <button type="button" onClick={recreerPiece}>
              Oui, recréer
            </button>

            <button type="button" onClick={() => setTicketPerdu(null)}>
              Non
            </button>
          </div>
        </Modale>
      )}

        {ticketTimer && (
        <Modale
        ouvert={Boolean(ticketTimer)}
        titre="Lancer le timer"
        onFermer={() => setTicketTimer(null)}
        >
          <p>
            Lancer le timer de {ticketTimer.duree} min pour "{ticketTimer.piece}" ?
          </p>
          <div className="modale-conteneur-boutons">
            <button onClick={lancerTimer}>Oui, lancer</button>
            <button onClick={() => setTicketTimer(null)}>Non</button>
          </div>
        </Modale>
      )}

      {ticketASupprimer && (
        <Modale
        ouvert={Boolean(ticketASupprimer)}
        onFermer={() => setTicketASupprimer(null)}
        >
          <p>
            Voulez-vous vraiment supprimer le ticket "{ticketASupprimer.piece}" ?
          </p>
          <div className="modale-conteneur-boutons">
            <button type="button" onClick={supprimerTicket}>
              Valider
            </button>

            <button type="button" onClick={() => setTicketASupprimer(null)}>
              Annuler
            </button>
          </div>
        </Modale>
      )}

      <div className="kanban" style={{ display: plie ? "none" : "flex" }}>
        {etapes.map((etape) => {
          const cartes = tickets.filter(
            (ticket) => ticket.etape_id === etape.id,
          );
          // Toutes les colonnes acceptent la carte, sauf celle où elle est déjà
          const estCible =
            ticketGlisse !== null && ticketGlisse.etape_id !== etape.id;

          return (
            <div
              key={etape.id}
              className={`kanban-colonne ${estCible && colonneSurvolee === etape.id ? "kanban-colonne--cible" : ""}`}
              onDragOver={(event) => {
                if (!estCible) return;
                event.preventDefault(); // preventDefault = « j'accepte la carte ici »
                setColonneSurvolee(etape.id);
              }}
              onDrop={(event) => {
                event.preventDefault();
                // dataTransfer stocke du texte : Number() le remet en nombre, comme ticket.id
                const ticketId = Number(
                  event.dataTransfer.getData("text/plain"),
                );
                finGlisser();
                changerEtape(ticketId, etape.id);
              }}
            >
              <h3>
                {etape.nom}
                <span className="kanban-compteur">{cartes.length}</span>
              </h3>

              {cartes.map((ticket) => (
                <article
                  key={ticket.id}
                  className={`kanban-carte ${enCours === ticket.id ? "kanban-carte--en-cours" : ""}`}
                  draggable={enCours !== ticket.id} // pas de nouveau glisser pendant l'envoi
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", String(ticket.id));
                    // dataTransfer n'est pas lisible pendant le survol : on garde la carte dans un état
                    setTicketGlisse(ticket);
                  }}
                  onDragEnd={finGlisser}
                >
                  <div className="kanban-carte-entete">
                    <p className="kanban-piece">{ticket.piece}</p>
                    <TicketMenu
                      actions={[
                        {
                          label: "Supprimer",
                          icon: "🗑️",
                          danger: true,
                          onClick: () => setTicketASupprimer(ticket),
                        },
                        // Plus tard : { label: "Historique", icon: "🕓", onClick: () => ... },
                      ]}
                    />
                  </div>
                  <p>
                    Commande n°{ticket.commande_id} · {ticket.nom_client}    
                  </p>

                  {ticket.timer_fin && (
                    <TimerBloc
                      timerFin={ticket.timer_fin}
                      onFin={() => showToast("success", `${ticket.piece} (commande n°${ticket.commande_id}) : le timer est terminé`)}
                    />
                  )}

                  <button
                    className="kanban-artisan"
                    onClick={() => {
                      setTicketSelectionne(ticket);
                      setUtilisateurSelectionne("");
                      chargerUtilisateurs();
                    }}
                  >
                    {ticket.artisan ?? "Non assignée"}
                  </button>
                </article>
              ))}
            </div>
          );
        })}
      </div>

      {ticketSelectionne && (
        <Modale
          ouvert={Boolean(ticketSelectionne)}
          titre="Assigner un utilisateur"
          onFermer={() => setTicketSelectionne(null)}
        >
          <p>Ticket : {ticketSelectionne.piece}</p>

          <select
            className="select-assignation"
            value={utilisateurSelectionne}
            onChange={(e) => setUtilisateurSelectionne(e.target.value)}
          >
              <option value="">Choisir un utilisateur</option>
              <option value="aucun">Aucun utilisateur (désassigner)</option>

              {utilisateurs.map((utilisateur) => (
                <option key={utilisateur.id} value={utilisateur.id}>
                  {utilisateur.nom}
                </option>
              ))}
          </select>

            <div className="modale-conteneur-boutons">    
              <button
                type="button"
                disabled={!utilisateurSelectionne}
                onClick={assignerUtilisateur}
              >
                Assigner
              </button>

              <button 
              type="button"
              onClick={() => setTicketSelectionne(null)}
              >
                Fermer
              </button>
          </div>
        </Modale>
      )}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </section>
  );
}

export default Kanban;
