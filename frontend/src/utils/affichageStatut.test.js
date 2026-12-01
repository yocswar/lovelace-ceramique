import { test, expect } from "vitest";
import { affichageStatut } from "./affichageStatut";

test("convertit le statut a_faire en À faire", () => {
    expect(affichageStatut("a_faire")).toBe("À faire");
});