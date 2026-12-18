import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ToastProvider from "./ToastProvider";
import { useToast } from "./useToast";

function Consommateur() {
  const contexte = useToast();
  return <p>{contexte ? "avec provider" : "sans provider"}</p>;
}

describe("useToast", () => {
  it("renvoie le contexte à l'intérieur d'un ToastProvider", () => {
    render(
      <ToastProvider>
        <Consommateur />
      </ToastProvider>
    );

    expect(screen.getByText("avec provider")).toBeInTheDocument();
  });

  it("renvoie null en dehors d'un ToastProvider", () => {
    render(<Consommateur />);

    expect(screen.getByText("sans provider")).toBeInTheDocument();
  });
});