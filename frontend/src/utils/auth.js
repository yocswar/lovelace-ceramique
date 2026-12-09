// auth.js : helpers d'authentification (hors composant, pour Fast Refresh)
export function getToken() {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
}

export async function verifToken() {
  try {
    const response = await fetch("/api/connexion", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    return response.ok;
  } catch {
    return null;
  }
}
