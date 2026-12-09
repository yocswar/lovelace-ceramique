import { test, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Toast from "./Toast";

test("affiche le message de notification", () => {
    render(<Toast type="success" message="Commande créée" />);

    expect(screen.getByText("Commande créée")).toBeInTheDocument();
});