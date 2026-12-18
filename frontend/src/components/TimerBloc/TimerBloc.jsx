import { useEffect, useRef, useState } from "react";
import "./TimerBloc.css";

//#109 : petit bloc de compte à rebours sur la carte ; il clignote quand le temps est écoulé.
// Props : timerFin (date ISO renvoyée par l'API), onFin() appelé une seule fois à la fin.
function TimerBloc({ timerFin, onFin }) {
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const finSignalee = useRef(false);

  const restantMs = new Date(timerFin).getTime() - maintenant;
  const termine = restantMs <= 0;

  useEffect(() => {
    if (termine) return; // plus besoin de compter une fois à zéro
    const intervalle = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(intervalle);
  }, [termine]);

  useEffect(() => {
    if (termine && !finSignalee.current) {
      finSignalee.current = true; // évite un toast à chaque nouvel affichage
      onFin?.();
    }
  }, [termine, onFin]);

  const totalSecondes = Math.max(0, Math.ceil(restantMs / 1000));
  const minutes = String(Math.floor(totalSecondes / 60)).padStart(2, "0");
  const secondes = String(totalSecondes % 60).padStart(2, "0");

  return (
    <div>
      <p className={`timer-bloc ${termine ? "timer-bloc--termine" : ""}`} role="timer">
        <span aria-hidden="true">⏱️</span> {termine ? "Terminé" : `${minutes}:${secondes}`}
      </p>
    </div>
  );
}

export default TimerBloc;
