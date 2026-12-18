import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AjouterPieceModal from "./AjouterPieceModal";

const commande = { id: 12, nom_client: "Mme Martin" };

// Faux back : le catalogue répond toujours, l'ajout renvoie la réponse choisie par le test
function simulerApi(reponseAjout) {
  const fetchMock = vi.fn((url) => {
    if (url === "/api/pieces") {
      return Promise.resolve({ ok: true, json: async () => ({ pieces: [{ id: 1, nom: "Bol" }] }) });
    }
    return Promise.resolve(reponseAjout);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function afficher() {
  const onClose = vi.fn();
  const onCreated = vi.fn();
  render(<AjouterPieceModal commande={commande} onClose={onClose} onCreated={onCreated} />);
  return { onClose, onCreated };
}

async function choisirBolEtValider() {
  await screen.findByRole("option", { name: "Bol" });
  fireEvent.change(screen.getByLabelText("Type de pièce"), { target: { value: "1" } });
  fireEvent.change(screen.getByLabelText("Quantité"), { target: { value: "3" } });
  fireEvent.click(screen.getByRole("button", { name: "Valider" }));
}

describe("AjouterPieceModal", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("affiche la commande, le client et le catalogue", async () => {
    simulerApi({});
    afficher();

    expect(screen.getByText("Ajouter une pièce à la commande n°12")).toBeInTheDocument();
    expect(screen.getByLabelText("Nom du client")).toHaveValue("Mme Martin");
    expect(await screen.findByRole("option", { name: "Bol" })).toBeInTheDocument();
  });

  it("envoie l'ajout puis prévient le parent et se ferme", async () => {
    const fetchMock = simulerApi({ ok: true, json: async () => ({ status: "ok" }) });
    const { onClose, onCreated } = afficher();

    await choisirBolEtValider();

    await vi.waitFor(() => expect(onCreated).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
    const [, options] = fetchMock.mock.calls.find(([u]) => u === "/api/tickets/ajout");
    expect(JSON.parse(options.body)).toEqual({ commande_id: 12, piece_id: 1, quantite: 3 });
  });

  it("affiche l'erreur du serveur et reste ouverte", async () => {
    simulerApi({ ok: false, json: async () => ({ message: "Ajout non autorisé" }) });
    const { onClose, onCreated } = afficher();

    await choisirBolEtValider();

    expect(await screen.findByText("Ajout non autorisé")).toBeInTheDocument();
    expect(onCreated).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("se ferme avec Échap ou le bouton Annuler", () => {
    simulerApi({});
    const { onClose } = afficher();

    fireEvent(screen.getByRole("dialog"),
    // Simule l'événement "cancel" déclenché par la touche Échap sur la balise HTML dialog.
    new Event("cancel", { cancelable: true }));

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
