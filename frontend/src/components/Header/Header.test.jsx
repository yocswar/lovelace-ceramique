import { test, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Header from "./Header";

beforeEach(() => {
    localStorage.clear();
});

// Test 1 : Affichage du nom de l'application
test("affiche le nom PotterPilot", () => {
    render(
        <MemoryRouter>
            <Header />
        </MemoryRouter>
    );

    expect(screen.getByText("PotterPilot")).toBeInTheDocument();
});

// Test 2 : Affichage du nom de l'utilisateur connecté
test("affiche le nom de l'utilisateur connecté", () => {
    localStorage.setItem(
        "utilisateur",
        JSON.stringify({ nom: "Maxime" })
    );

    render(
        <MemoryRouter>
            <Header />
        </MemoryRouter>
    );

    expect(screen.getByText("Maxime")).toBeInTheDocument();
});

// Test 3 : Affichage du nom par défaut
test("affiche Utilisateur si aucun utilisateur n'est enregistré", () => {
    render(
        <MemoryRouter>
            <Header />
        </MemoryRouter>
    );

    expect(screen.getByText("Utilisateur")).toBeInTheDocument();
});

// Test 4 : Vérification du lien vers le tableau de bord
test("possède un lien vers le tableau de bord", () => {
    render(
        <MemoryRouter>
            <Header />
        </MemoryRouter>
    );

    expect(
        screen.getByRole("link", { name: "Tableau de bord" })
    ).toHaveAttribute("href", "/tableau-de-bord");
});

// Test 5 : Suppression des informations de connexion
test("supprime le token et l'utilisateur lors de la déconnexion", async () => {
    const user = userEvent.setup();

    localStorage.setItem("token", "token-de-test");
    localStorage.setItem(
        "utilisateur",
        JSON.stringify({ nom: "Maxime" })
    );

    render(
        <MemoryRouter>
            <Header />
        </MemoryRouter>
    );

    await user.click(
        screen.getByRole("button", { name: "Se déconnecter" })
    );

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("utilisateur")).toBeNull();
});

// Test 6 : Redirection vers la page de connexion
test("redirige vers la page de connexion après la déconnexion", async () => {
    const user = userEvent.setup();

    render(
        <MemoryRouter initialEntries={["/"]}>
            <Routes>
                <Route path="/" element={<Header />} />
                <Route
                    path="/connexion"
                    element={<h1>Page de connexion</h1>}
                />
            </Routes>
        </MemoryRouter>
    );

    await user.click(
        screen.getByRole("button", { name: "Se déconnecter" })
    );

    expect(
        screen.getByText("Page de connexion")
    ).toBeInTheDocument();
});