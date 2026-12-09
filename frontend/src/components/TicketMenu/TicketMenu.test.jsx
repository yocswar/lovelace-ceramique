import { test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TicketMenu from "./TicketMenu";

// Test 1 : Vérifier que le menu est fermé par défaut
test("le menu est fermé par défaut", () => {
    render(<TicketMenu actions={[]} />);

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

// Test 2 : Vérifier l'ouverture du menu
test("ouvre le menu au clic sur le bouton", async () => {
    const user = userEvent.setup();

    render(<TicketMenu actions={[]} />);

    await user.click(
        screen.getByRole("button", { name: "Actions du ticket" })
    );

    expect(screen.getByRole("menu")).toBeInTheDocument();
});

// Test 3 : Vérifier la fermeture au deuxième clic
test("ferme le menu au deuxième clic", async () => {
    const user = userEvent.setup();

    render(<TicketMenu actions={[]} />);

    const bouton = screen.getByRole("button", {
        name: "Actions du ticket"
    });

    await user.click(bouton);
    await user.click(bouton);

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

// Test 4 : Vérifier le déclenchement d'une action
test("exécute une action et ferme le menu", async () => {
    const user = userEvent.setup();
    const supprimer = vi.fn();

    render(
        <TicketMenu
            actions={[
                { label: "Supprimer", onClick: supprimer }
            ]}
        />
    );

    await user.click(
        screen.getByRole("button", { name: "Actions du ticket" })
    );

    await user.click(
        screen.getByRole("menuitem", { name: "Supprimer" })
    );

    expect(supprimer).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

// Test 5 : Vérifier la fermeture avec la touche Échap
test("ferme le menu avec la touche Échap", async () => {
    const user = userEvent.setup();

    render(<TicketMenu actions={[]} />);

    await user.click(
        screen.getByRole("button", { name: "Actions du ticket" })
    );

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

// Test 6 : Vérifier la fermeture au clic extérieur
test("ferme le menu au clic extérieur", async () => {
    const user = userEvent.setup();

    render(
        <div>
            <TicketMenu actions={[]} />
            <button>Extérieur</button>
        </div>
    );

    await user.click(
        screen.getByRole("button", { name: "Actions du ticket" })
    );

    await user.click(
        screen.getByRole("button", { name: "Extérieur" })
    );

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});