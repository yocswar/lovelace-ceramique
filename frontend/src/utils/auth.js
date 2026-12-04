// auth.js : helpers d'authentification (hors composant, pour Fast Refresh)
export function getToken() {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
}