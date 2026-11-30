export function affichageStatut(statut) {
    switch (statut) {
        case "a_faire":
            return "À faire";
        case "en_cours":
            return "En cours";
        case "a_finaliser":
            return "À finaliser";
        default:
            return statut ?? "";
    }
}