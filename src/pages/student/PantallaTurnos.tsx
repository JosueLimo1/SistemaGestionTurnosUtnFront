import { useCallback, useEffect, useState } from 'react';
import { api, type TurnView } from '../../api';
import { formatDate, formatTime } from '../../utils/format';
import styles from './PantallaTurnos.module.css';

const REFRESH_MS = 20_000;
const NEXT_ROWS = 9;

/**
 * "Pantalla de turnos" (sección PANTALLA DE TURNOS - Ivan): el turno que se está atendiendo
 * y los próximos del día, por legajo. Se actualiza sola para poder dejarla proyectada.
 */
export default function PantallaTurnos() {
  const [queue, setQueue] = useState<TurnView[] | null>(null);

  const load = useCallback(async () => {
    const r = await api.turns.list({ date: new Date().toISOString(), status: 'PENDING', pageSize: 500, sort: 'date_asc' });
    setQueue(r.items);
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), REFRESH_MS);
    return () => window.clearInterval(id);
  }, [load]);

  const [current, ...next] = queue ?? [];

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-busy={!queue} aria-live="polite">
        <h1 className={styles.heading}>TURNO ACTUAL</h1>
        {current ? (
          <div className={styles.current}>
            <span className={styles.currentLegajo}>{current.student.legajo}</span>
            <span className={styles.currentWhen}>
              <span className={styles.currentDate}>{formatDate(current.date)}</span>
              <span className={styles.currentHour}>{formatTime(current.date)}</span>
            </span>
          </div>
        ) : (
          <p className={styles.empty}>{queue ? 'No hay turnos pendientes por hoy.' : 'Cargando turnos…'}</p>
        )}
        <hr className={styles.rule} />
        <h2 className={styles.heading}>PROXIMOS TURNOS</h2>
        <div className={styles.table} role="table" aria-label="Próximos turnos">
          <div className={styles.head} role="row">
            <span role="columnheader">LEGAJO</span>
            <span role="columnheader">FECHA</span>
            <span role="columnheader">HORA</span>
          </div>
          {next.slice(0, NEXT_ROWS).map((t) => (
            <div key={t.id} className={styles.row} role="row">
              <span role="cell" className={styles.legajo}>
                {t.student.legajo}
              </span>
              <span role="cell">{formatDate(t.date)}</span>
              <span role="cell">{formatTime(t.date)}</span>
            </div>
          ))}
          {queue && next.length === 0 && <p className={styles.empty}>No hay más turnos por hoy.</p>}
        </div>
      </section>
    </main>
  );
}
