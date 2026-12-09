import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FormulaireOrganisation from "./FormulaireOrganisation";

vi.mock("react-router-dom", () => ({
    useNavigate: () => vi.fn(),
}));

describe("FormulaireOrganisation", () => {

    it("affiche les champs du formulaire", () => {
        render(<FormulaireOrganisation />);

        expect(screen.getByText("Créer une organisation")).toBeInTheDocument();
        expect(screen.getByLabelText("Nom de l'organisation")).toBeInTheDocument();
        expect(screen.getByLabelText("Nom de l'administrateur")).toBeInTheDocument();
        expect(screen.getByLabelText("Identifiant")).toBeInTheDocument();
        expect(screen.getByLabelText("Email")).toBeInTheDocument();
        expect(screen.getByLabelText("Mot de passe")).toBeInTheDocument();
    });

it("affiche un message de succès lorsque l'organisation est créée", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
            utilisateur: {
                identifiant: "dupont",
            },
            organisation: {
                nom: "Mon organisation",
            },
        }),
    }));

    render(<FormulaireOrganisation />);

    fireEvent.change(screen.getByLabelText("Nom de l'organisation"), {
        target: { value: "Mon organisation" },
    });
    fireEvent.change(screen.getByLabelText("Nom de l'administrateur"), {
        target: { value: "Dupont" },
    });
    fireEvent.change(screen.getByLabelText("Identifiant"), {
        target: { value: "dupont" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
        target: { value: "test@test.fr" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
        target: { value: "motdepasse123" },
    });

    fireEvent.click(screen.getByRole("button", {
        name: "Créer le compte admin",
    }));

    expect(await screen.findByText("Organisation créée")).toBeInTheDocument();

});
});