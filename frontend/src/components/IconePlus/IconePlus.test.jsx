import { test, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import IconePlus from "./IconePlus";

// Test 1 : Vérifier l'accessibilité du bouton contenant l'icône
test("l'icône décorative ne perturbe pas l'accessibilité du bouton", () => {
    render(
        <button>
            <IconePlus />
            Ajouter une pièce
        </button>
    );

    const bouton = screen.getByRole("button", {
        name: "Ajouter une pièce"
    });

    const icone = bouton.querySelector("svg");

    expect(bouton).toHaveAccessibleName("Ajouter une pièce");
    expect(icone).toHaveAttribute("aria-hidden", "true");
});

// Test 2 : Vérifier la navigation au clavier
test("l'icône ne perturbe pas la navigation au clavier", async () => {
    const user = userEvent.setup();

    render(
        <>
            <button>
                <IconePlus />
                Ajouter une pièce
            </button>
            <button>Annuler</button>
        </>
    );

    const boutonAjouter = screen.getByRole("button", {
        name: "Ajouter une pièce"
    });

    const boutonAnnuler = screen.getByRole("button", {
        name: "Annuler"
    });

    const icone = boutonAjouter.querySelector("svg");

    expect(icone).toHaveAttribute("focusable", "false");

    await user.tab();

    expect(boutonAjouter).toHaveFocus();

    await user.tab();

    expect(boutonAnnuler).toHaveFocus();
});

// Test 3 : Vérifier la personnalisation de l'icône
test("permet de personnaliser la classe et les dimensions de l'icône", () => {
    const { container } = render(
        <IconePlus
            className="icone-ajout"
            width={32}
            height={32}
        />
    );

    const icone = container.querySelector("svg");

    expect(icone).toHaveClass("icone-ajout");
    expect(icone).toHaveAttribute("width", "32");
    expect(icone).toHaveAttribute("height", "32");
});