import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../ToastProvider/ToastProvider";
import { StrictMode } from "react";
import RedirectionAvecToast from "./RedirectionAvecToast";

function renderRedirection(props = {}) {
  return render(
    <MemoryRouter initialEntries={["/protege"]}>
      <ToastProvider>
        <Routes>
          <Route
            path="/protege"
            element={
              <RedirectionAvecToast
                to="/connexion"
                message="Veuillez vous connecter"
                {...props}
              />
            }
          />
          <Route path="/connexion" element={<p>Page de connexion</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe("RedirectionAvecToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("redirige vers la route indiquée", () => {
    renderRedirection();

    expect(screen.getByText("Page de connexion")).toBeInTheDocument();
  });

  it("affiche le toast après la redirection", () => {
    renderRedirection();

    expect(screen.getByText("Veuillez vous connecter")).toBeInTheDocument();
  });

  it("utilise le type « error » par défaut", () => {
    renderRedirection();

    const toast = screen.getByText("Veuillez vous connecter").closest(".toast");
    expect(toast).toHaveClass("toast--error");
  });

  it("utilise le type fourni en prop", () => {
    renderRedirection({ type: "success", message: "Déconnexion réussie" });

    const toast = screen.getByText("Déconnexion réussie").closest(".toast");
    expect(toast).toHaveClass("toast--success");
  });

  it("garde le toast visible sur la page cible puis le fait disparaître", () => {
    renderRedirection();

    expect(screen.getByText("Page de connexion")).toBeInTheDocument();
    expect(screen.getByText("Veuillez vous connecter")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(3000));

    expect(screen.queryByText("Veuillez vous connecter")).not.toBeInTheDocument();
    expect(screen.getByText("Page de connexion")).toBeInTheDocument();
  });

  it("n'affiche qu'un seul toast (même avec le double effet de StrictMode)", () => {
    render(
      <StrictMode>
        <MemoryRouter initialEntries={["/protege"]}>
          <ToastProvider>
            <Routes>
              <Route
                path="/protege"
                element={<RedirectionAvecToast to="/connexion" message="Veuillez vous connecter" />}
              />
              <Route path="/connexion" element={<p>Page de connexion</p>} />
            </Routes>
          </ToastProvider>
        </MemoryRouter>
      </StrictMode>
    );

    expect(screen.getAllByText("Veuillez vous connecter")).toHaveLength(1);
  });
});