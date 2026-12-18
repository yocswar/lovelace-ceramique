import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import TimerBloc from "./TimerBloc";

// Horloge simulée : on avance le temps à la main au lieu d'attendre de vraies secondes
const MAINTENANT = new Date("2026-12-12T10:00:00Z");
const dansSecondes = (s) => new Date(MAINTENANT.getTime() + s * 1000).toISOString();

describe("TimerBloc", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(MAINTENANT);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("affiche le temps restant au format mm:ss", () => {
    render(<TimerBloc timerFin={dansSecondes(90)} />);

    expect(screen.getByRole("timer")).toHaveTextContent("01:30");
  });

  it("décompte chaque seconde", () => {
    render(<TimerBloc timerFin={dansSecondes(90)} />);

    act(() => vi.advanceTimersByTime(1000));

    expect(screen.getByRole("timer")).toHaveTextContent("01:29");
  });

  it("affiche Terminé, clignote et prévient une seule fois à la fin", () => {
    const onFin = vi.fn();
    render(<TimerBloc timerFin={dansSecondes(2)} onFin={onFin} />);

    act(() => vi.advanceTimersByTime(3000));
    act(() => vi.advanceTimersByTime(5000)); // le temps continue : pas de second toast

    expect(screen.getByRole("timer")).toHaveTextContent("Terminé");
    expect(screen.getByRole("timer")).toHaveClass("timer-bloc--termine");
    expect(onFin).toHaveBeenCalledTimes(1);
  });

  it("signale tout de suite un timer déjà dépassé au chargement de la page", () => {
    const onFin = vi.fn();
    render(<TimerBloc timerFin={dansSecondes(-60)} onFin={onFin} />);

    expect(screen.getByRole("timer")).toHaveTextContent("Terminé");
    expect(onFin).toHaveBeenCalledTimes(1);
  });
});
