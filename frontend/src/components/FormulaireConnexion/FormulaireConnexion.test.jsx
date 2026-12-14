import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FormulaireConnexion from "./FormulaireConnexion";

// vi.hoisted : la fonction espion doit exister avant vi.mock, qui est remonté en haut du fichier
const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("react-router-dom", () => ({
  useNavigate: () => navigateMock,
}));

function remplirEtEnvoyer() {
  fireEvent.change(screen.getByLabelText("Identifiant"), { target: { value: "claire" } });
  fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "ceramique" } });
  fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
}

describe("FormulaireConnexion", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    navigateMock.mockClear();
  });

  it("affiche les champs et le bouton de connexion", () => {
    render(<FormulaireConnexion />);

    expect(screen.getByLabelText("Identifiant")).toBeInTheDocument();
    expect(screen.getByLabelText("Mot de passe")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Se connecter" })).toBeInTheDocument();
  });

  it("enregistre le token et redirige vers l'accueil si la connexion réussit", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: "ok", token: "jeton-test", utilisateur: { id: 1, identifiant: "claire" } }),
    }));

    render(<FormulaireConnexion />);
    remplirEtEnvoyer();

    await vi.waitFor(() => expect(navigateMock).toHaveBeenCalled());
    expect(localStorage.getItem("token")).toBe("jeton-test");
    expect(navigateMock).toHaveBeenCalledWith("/", { state: { utilisateur: { id: 1, identifiant: "claire" } } });
  });

  it("affiche le message du serveur si les identifiants sont faux", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ status: "error", message: "Identifiants incorrects" }),
    }));

    render(<FormulaireConnexion />);
    remplirEtEnvoyer();

    expect(await screen.findByRole("alert")).toHaveTextContent("Identifiants incorrects");
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it("prévient l'utilisateur si le serveur est injoignable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("réseau coupé")));

    render(<FormulaireConnexion />);
    remplirEtEnvoyer();

    expect(await screen.findByRole("alert")).toHaveTextContent("Impossible de joindre le serveur");
  });
});
