import { test, expect } from "vitest";
import { render } from "@testing-library/react";
import IconePlus from "./IconePlus";

test("affiche une icône SVG", () => {
    const { container } = render(<IconePlus />);

    const icone = container.querySelector("svg");

    expect(icone).toBeInTheDocument();
});

test("applique la classe CSS reçue en prop", () => {
    const { container } = render(
        <IconePlus className="icone-ajout" />
    );

    const icone = container.querySelector("svg");

    expect(icone).toHaveClass("icone-ajout");
});

test("masque l'icône décorative aux lecteurs d'écran", () => {
    const { container } = render(<IconePlus />);

    const icone = container.querySelector("svg");

    expect(icone).toHaveAttribute("aria-hidden", "true");
});