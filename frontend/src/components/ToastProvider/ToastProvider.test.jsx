import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ToastProvider from "./ToastProvider";
import { useToast } from "./useToast";

// Petit composant qui déclenche des toasts via le hook
function Declencheur() {
  const { showToast } = useToast();
  return (
    <>
      <button onClick={() => showToast("success", "Commande créée")}>succès</button>
      <button onClick={() => showToast("error", "Une erreur est survenue")}>erreur</button>
    </>
  );
}

function renderAvecProvider() {
  return render(
    <ToastProvider>
      <Declencheur />
    </ToastProvider>
  );
}

const avancer = (ms) => act(() => vi.advanceTimersByTime(ms));

describe("ToastProvider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("affiche ses enfants sans toast au départ", () => {
    renderAvecProvider();

    expect(screen.getByText("succès")).toBeInTheDocument();
    expect(screen.queryByText("Commande créée")).not.toBeInTheDocument();
  });

  it("affiche le toast avec le bon message et le bon type", () => {
    renderAvecProvider();

    fireEvent.click(screen.getByText("succès"));

    const toast = screen.getByText("Commande créée").closest(".toast");
    expect(toast).toBeInTheDocument();
    expect(toast).toHaveClass("toast--success");
  });

  it("affiche un toast d'erreur", () => {
    renderAvecProvider();

    fireEvent.click(screen.getByText("erreur"));

    const toast = screen.getByText("Une erreur est survenue").closest(".toast");
    expect(toast).toHaveClass("toast--error");
  });

  it("fait disparaître le toast après 3 secondes", () => {
    renderAvecProvider();

    fireEvent.click(screen.getByText("succès"));

    avancer(2999);
    expect(screen.getByText("Commande créée")).toBeInTheDocument();

    avancer(1);
    expect(screen.queryByText("Commande créée")).not.toBeInTheDocument();
  });

  it("remplace le toast précédent par le nouveau", () => {
    renderAvecProvider();

    fireEvent.click(screen.getByText("succès"));
    fireEvent.click(screen.getByText("erreur"));

    expect(screen.queryByText("Commande créée")).not.toBeInTheDocument();
    expect(screen.getByText("Une erreur est survenue")).toBeInTheDocument();
  });

  it("réinitialise le timer quand un nouveau toast arrive", () => {
    renderAvecProvider();

    fireEvent.click(screen.getByText("succès"));
    avancer(2000);

    // Nouveau toast à t = 2 s : il doit durer jusqu'à t = 5 s
    fireEvent.click(screen.getByText("erreur"));
    avancer(2000); // t = 4 s : l'ancien timer aurait déjà fermé le toast
    expect(screen.getByText("Une erreur est survenue")).toBeInTheDocument();

    avancer(1000); // t = 5 s
    expect(screen.queryByText("Une erreur est survenue")).not.toBeInTheDocument();
  });

  it("nettoie le timer quand le provider est démonté", () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");
    const { unmount } = renderAvecProvider();

    fireEvent.click(screen.getByText("succès"));
    clearTimeoutSpy.mockClear();

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });
});