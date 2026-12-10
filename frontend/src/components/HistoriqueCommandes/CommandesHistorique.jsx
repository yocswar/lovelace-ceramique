import { useState, useEffect, useCallback } from 'react';
import './CommandesHistorique.css';

function CommandesHistorique() {
  const [commandes, setCommandes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [orgId] = useState(() => {
    const session = JSON.parse(localStorage.getItem('session') || '{}');
    return session.organisation_id || 1;
  });

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const params = new URLSearchParams({ id: orgId });
      if (dateDebut) params.append('date_debut', dateDebut);
      if (dateFin) params.append('date_fin', dateFin);

      const res = await fetch(`/api/commandes/historique?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `Erreur HTTP ${res.status}`);
      }
      setCommandes(await res.json());
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, [orgId, dateDebut, dateFin]);

  useEffect(() => { charger(); }, [charger]);

  const STATUTS = {
    terminee: { label: 'Terminée', classe: 'badge-terminee' },
    livree:   { label: 'Livrée',   classe: 'badge-livree' },
  };

  if (chargement) return <p className="chargement">Chargement de l'historique…</p>;
  if (erreur)     return <p className="erreur" role="alert">{erreur}</p>;

  return (
    <section className="historique-commandes" aria-label="Historique des commandes">
      <h2>Historique des commandes</h2>

      <div className="filtres">
        <label>
          Du&nbsp;
          <input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} />
        </label>
        <label>
          Au&nbsp;
          <input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)} />
        </label>
        <button type="button" onClick={charger}>Filtrer</button>
      </div>

      {commandes.length === 0 ? (
        <p className="vide">Aucune commande finalisée pour le moment.</p>
      ) : (
        <table className="table-commandes">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Client</th>
              <th scope="col">Date</th>
              <th scope="col">Statut</th>
              <th scope="col">Pièces</th>
            </tr>
          </thead>
          <tbody>
            {commandes.map((cmd) => (
              <tr key={cmd.id}>
                <td>#{cmd.id}</td>
                <td>{cmd.nom_client}</td>
                <td>{new Date(cmd.date_creation).toLocaleDateString('fr-FR')}</td>
                <td>
                  <span className={`badge ${STATUTS[cmd.statut]?.classe || ''}`}>
                    {STATUTS[cmd.statut]?.label || cmd.statut}
                  </span>
                </td>
                <td>{cmd.pieces?.length ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default CommandesHistorique;