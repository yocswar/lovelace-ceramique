import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Kanban from "./Kanban";

describe("Kanban", () => {

    
    it("affiche un message de chargement", () => {

        vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));

        render(
            <Kanban
                commandeId={1}
                titre="Commande n°1"
                statut="en_cours"
                plie={false}
                togglePlie={() => {}}
                actualiserStatut={() => {}}
                ouvrirAjoutPiece={() => {}}
            />
        );

        expect(
            screen.getByText("Chargement de l'atelier…")
        ).toBeInTheDocument();

    });

    
    it("affiche le bouton finaliser si le statut est a_finaliser", async () => {

        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                etapes: [],
                tickets: []
            })
        }));

        render(
            <Kanban
                commandeId={1}
                titre="Commande n°1"
                statut="a_finaliser"
                plie={false}
                togglePlie={() => {}}
                actualiserStatut={() => {}}
                ouvrirAjoutPiece={() => {}}
            />
        );

        expect(
            await screen.findByRole("button", {
                name: "Finaliser la commande"
            })
        ).toBeInTheDocument();

    });

});