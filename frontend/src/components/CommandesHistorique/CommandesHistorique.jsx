import { Fragment, useState, useEffect, useMemo } from 'react';
import { getToken } from '../../utils/auth.js';
import './CommandesHistorique.css';

const STATUTS = {
  terminee: { label: 'Terminée', classe: 'badge-terminee' },
  livree:   { label: 'Livrée',   classe: 'badge-livree' },
};

/* ---------- Helpers ---------- */

function extraireCommandes(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.commandes)) return data.commandes;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function formaterDate(valeur) {
  if (!valeur) return '—';
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fr-FR');
}

function formaterDateHeure(valeur) {
  if (!valeur) return '—';
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}

// Ticket en étape « Perte » (comparaison insensible à la casse)
function estPerdue(piece) {
  return (piece.etape_nom ?? '').toLowerCase() === 'perte';
}

// Pièces réellement fabriquées (exclut les tickets en perte)
function piecesFabriquees(commande) {
  return (commande.pieces ?? []).filter((p) => !estPerdue(p));
}

function nomPiece(piece) {
  return piece.piece_nom || `Pièce n°${piece.piece_id}`;
}

// Regroupe les tickets par type de pièce : [{ cle, nom, quantite }]
function grouperParPiece(tickets) {
  const groupes = new Map();
  tickets.forEach((t) => {
    const nom = nomPiece(t);
    const existant = groupes.get(nom);
    if (existant) existant.quantite += 1;
    else groupes.set(nom, { cle: `${t.piece_id}-${nom}`, nom, quantite: 1 });
  });
  return [...groupes.values()];
}

/* ---------- Détail d'une commande ---------- */

function DetailCommande({ commande }) {
  const fabriquees = useMemo(() => piecesFabriquees(commande), [commande]);
  const groupes = useMemo(() => grouperParPiece(fabriquees), [fabriquees]);
  const nbPertes = (commande.pieces ?? []).length - fabriquees.length;

  return (
    <div className="detail-commande">
      <h3>Commande #{commande.id} — {commande.nom_client}</h3>

      <dl className="detail-commande__dates">
        <div>
          <dt>Créée le</dt>
          <dd>{formaterDateHeure(commande.date_creation)}</dd>
        </div>
        <div>
          <dt>Finalisée le</dt>
          <dd>{formaterDateHeure(commande.date_finalisation)}</dd>
        </div>
      </dl>

      {groupes.length === 0 ? (
        <p className="vide">Aucune pièce fabriquée sur cette commande.</p>
      ) : (
        <table className="table-detail">
          <thead>
            <tr>
              <th scope="col">Pièce</th>
              <th scope="col">Quantité</th>
            </tr>
          </thead>
          <tbody>
            {groupes.map((g) => (
              <tr key={g.cle}>
                <td>{g.nom}</td>
                <td>{g.quantite}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {nbPertes > 0 && (
        <p className="detail-commande__pertes">
          {nbPertes} pièce{nbPertes > 1 ? 's' : ''} perdue{nbPertes > 1 ? 's' : ''} en cours de fabrication.
        </p>
      )}
    </div>
  );
}

/* ---------- Composant principal ---------- */

function CommandesHistorique() {
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [commandeOuverte, setCommandeOuverte] = useState(null);

  // Dernière réponse reçue, avec les filtres pour lesquels elle a été obtenue
  const [reponse, setReponse] = useState({ cle: null, commandes: [], erreur: null });

  const cle = `${dateDebut}|${dateFin}`;
  // Tant que la réponse mémorisée ne correspond pas aux filtres actuels, on charge
  const chargement = reponse.cle !== cle;
  const { commandes, erreur } = reponse;

  useEffect(() => {
    const controller = new AbortController();

    const params = new URLSearchParams();
    if (dateDebut) params.append('date_debut', dateDebut);
    if (dateFin) params.append('date_fin', dateFin);

    // L'organisation est déduite du token côté serveur
    fetch(`/api/commandes/historique?${params}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(body?.message || `Erreur HTTP ${res.status}`);
        }
        return extraireCommandes(body);
      })
      .then((liste) => {
        setReponse({ cle, commandes: liste, erreur: null });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        console.error('Historique commandes :', err);
        setReponse({ cle, commandes: [], erreur: err.message });
      });

    // Annule la requête précédente si les filtres changent ou si le composant disparaît
    return () => controller.abort();
  }, [cle, dateDebut, dateFin]);

  const basculer = (id) =>
    setCommandeOuverte((courante) => (courante === id ? null : id));

  return (
    <section className="historique-commandes" aria-label="Historique des commandes">
      <div className="filtres">
        <label>
          Du&nbsp;
          <input
            type="date"
            value={dateDebut}
            onChange={(e) => setDateDebut(e.target.value)}
          />
        </label>
        <label>
          Au&nbsp;
          <input
            type="date"
            value={dateFin}
            onChange={(e) => setDateFin(e.target.value)}
          />
        </label>
      </div>

      {chargement && <p className="chargement">Chargement de l'historique…</p>}

      {!chargement && erreur && (
        <p className="erreur" role="alert">{erreur}</p>
      )}

      {!chargement && !erreur && commandes.length === 0 && (
        <p className="vide">Aucune commande finalisée pour le moment.</p>
      )}

      {!chargement && !erreur && commandes.length > 0 && (
        <table className="table-commandes">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Client</th>
              <th scope="col">Créée le</th>
              <th scope="col">Finalisée le</th>
              <th scope="col">Statut</th>
              <th scope="col">Pièces</th>
            </tr>
          </thead>
          <tbody>
            {commandes.map((cmd) => {
              const ouverte = commandeOuverte === cmd.id;
              return (
                <Fragment key={cmd.id}>
                  <tr className={ouverte ? 'ligne-ouverte' : ''}>
                    <td>
                      <button
                        type="button"
                        className="lien-commande"
                        aria-expanded={ouverte}
                        aria-controls={`detail-commande-${cmd.id}`}
                        onClick={() => basculer(cmd.id)}
                      >
                        #{cmd.id}
                      </button>
                    </td>
                    <td>{cmd.nom_client}</td>
                    <td>{formaterDate(cmd.date_creation)}</td>
                    <td>{formaterDate(cmd.date_finalisation)}</td>
                    <td>
                      <span className={`badge ${STATUTS[cmd.statut]?.classe || ''}`}>
                        {STATUTS[cmd.statut]?.label || cmd.statut}
                      </span>
                    </td>
                    <td>{piecesFabriquees(cmd).length}</td>
                  </tr>
                  {ouverte && (
                    <tr className="ligne-detail" id={`detail-commande-${cmd.id}`}>
                      <td colSpan={6}>
                        <DetailCommande commande={cmd} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default CommandesHistorique;