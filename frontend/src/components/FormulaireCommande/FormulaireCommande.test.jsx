import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FormulaireCommande from "./FormulaireCommande";

vi.mock("react-router-dom", () => ({
  useNavigate: () => vi.fn(),
}));

// Faux back : le catalogue répond toujours, la création renvoie la réponse choisie par le test
function simulerApi(reponseCreation) {
  const fetchMock = vi.fn((url) => {
    if (url === "/api/pieces") {
      return Promise.resolve({ json: async () => ({ status: "ok", pieces: [{ id: 1, nom: "Bol" }, { id: 2, nom: "Tasse" }] }) });
    }
    return Promise.resolve({ json: async () => reponseCreation });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function remplirLeFormulaire() {
  fireEvent.change(screen.getByLabelText("Nom du client"), { target: { value: "Mme Martin" } });
  await screen.findByRole("option", { name: "Bol" });
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "1" } });
  fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2" } });
}

describe("FormulaireCommande", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("affiche les pièces du catalogue dans la liste", async () => {
    simulerApi({});
    render(<FormulaireCommande />);

    expect(await screen.findByRole("option", { name: "Bol" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Tasse" })).toBeInTheDocument();
  });

  it("ajoute une ligne de pièce au clic sur Ajouter une pièce", async () => {
    simulerApi({});
    render(<FormulaireCommande />);

    fireEvent.click(screen.getByRole("button", { name: /Ajouter une pièce/ }));

    expect(screen.getAllByRole("combobox")).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Retirer" })).toHaveLength(2);
  });

  it("envoie la commande et affiche l'écran de succès", async () => {
    const fetchMock = simulerApi({ status: "ok", commande_id: 31 });
    render(<FormulaireCommande />);

    await remplirLeFormulaire();
    fireEvent.click(screen.getByRole("button", { name: "Créer la commande" }));

    expect(await screen.findByText("Commande créée")).toBeInTheDocument();
    const [url, options] = fetchMock.mock.calls.find(([u]) => u === "/api/commandes");
    expect(url).toBe("/api/commandes");
    expect(JSON.parse(options.body)).toEqual({ nom_client: "Mme Martin", pieces: [{ piece_id: 1, quantite: 2 }] });
  });

  it("affiche le message du serveur si la commande est refusée", async () => {
    simulerApi({ status: "error", message: "Une commande doit contenir au moins une pièce" });
    render(<FormulaireCommande />);

    await remplirLeFormulaire();
    fireEvent.click(screen.getByRole("button", { name: "Créer la commande" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Une commande doit contenir au moins une pièce");
  });
});
