import { test, expect } from "vitest";
import { render } from "@testing-library/react";
import LogoPotterPilot from "./LogoPotterPilot";

test("affiche le logo SVG", () => {
    const { container } = render(<LogoPotterPilot />);

    const logo = container.querySelector("svg");

    expect(logo).toBeInTheDocument();
});

test("applique la classe CSS reçue en prop", () => {
    const { container } = render(
        <LogoPotterPilot className="fc-logo" />
    );

    const logo = container.querySelector("svg");

    expect(logo).toHaveClass("fc-logo");
});

test("transmet les propriétés supplémentaires au SVG", () => {
    const { container } = render(
        <LogoPotterPilot width={100} height={100} />
    );

    const logo = container.querySelector("svg");

    expect(logo).toHaveAttribute("width", "100");
    expect(logo).toHaveAttribute("height", "100");
});

test("utilise la couleur héritée du CSS", () => {
    const { container } = render(<LogoPotterPilot />);

    const logo = container.querySelector("svg");

    expect(logo).toHaveAttribute("fill", "currentColor");
});