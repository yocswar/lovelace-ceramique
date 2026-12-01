import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Commandes from "./Commandes";


describe("Commandes", () => {

    // Avant chaque test, on simule une connexion utilisateur
    beforeEach(() => {
        localStorage.setItem(
            "utilisateur",
            JSON.stringify({
                organisation_id: 1
            })
        );
    });

    // TEST 1 : Affichage du message de chargement
    it("affiche un message de chargement", () => {
        vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));

        render(<Commandes />);

        expect(
            screen.getByText("Chargement des commandes…")
        ).toBeInTheDocument();
    });

    // TEST 2 : Affichage des commandes récupérées
    it("affiche les commandes récupérées", async () => {
        vi.stubGlobal("fetch", vi.fn((url) => {

            if (url.startsWith("/api/commandes")) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        commandes: [
                            {
                                id: 12,
                                nom_client: "Dupont",
                                statut: "en_cours"
                            }
                        ]
                    })
                });
            }

            if (url.startsWith("/api/tickets")) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        etapes: [],
                        tickets: []
                    })
                });
            }
        }));

        render(<Commandes />);

        expect(
            await screen.findByText(/Commande n°12 - Dupont/)
        ).toBeInTheDocument();
    });

});