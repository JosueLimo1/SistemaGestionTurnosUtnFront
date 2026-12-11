import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, errorMessage, type Worker } from '../../../api';
import { useSession, useWorker } from '../../../auth/SessionContext';
import { Button } from '../../../components/ui/Button';
import { Input, Select } from '../../../components/ui/Form';
import { EmptyState, FilterPanel, FilterRow, Pagination, StatusChip } from '../../../components/ui/ListKit';
import { Modal, ModalActions, ModalNote, ModalSummary } from '../../../components/ui/Modal';
import { useToast } from '../../../components/ui/Toast';
import { useAsync } from '../../../hooks/useAsync';
import { useIsDesktop } from '../../../hooks/useMediaQuery';
import { formatDate } from '../../../utils/format';
import { roleLabel, workerCode } from './workerUtils';
import styles from './Workers.module.css';

interface Filters {
  search: string;
  role: '' | 'ADMIN' | 'WORKER';
}
const EMPTY: Filters = { search: '', role: '' };

type Dialog = { kind: 'grant' | 'revoke' | 'lastAdmin' | 'delete'; worker: Worker } | null;

/** W1 · Listado de workers (CU Gestión de Workers — sección de Charles). */
export default function Workers() {
  const me = useWorker();
  const { refresh } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const desktop = useIsDesktop();
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [saving, setSaving] = useState(false);
  const [adminCount, setAdminCount] = useState(0);

  const query = useMemo(
    () => ({ search: applied.search || undefined, role: applied.role || undefined, pageNumber: page, pageSize }),
    [applied, page, pageSize],
  );
  const list = useAsync(() => api.workers.list(query), [query]);
  const items = list.data?.items ?? [];
  const total = list.data?.total ?? 0;

  const apply = (f: Filters = draft) => {
    setApplied({ search: f.search.trim(), role: f.role });
    setPage(1);
  };
  const clear = () => {
    setDraft(EMPTY);
    apply(EMPTY);
  };

  async function askRevoke(w: Worker) {
    const admins = await api.workers.list({ role: 'ADMIN', pageSize: 1 });
    setAdminCount(admins.total);
    setDialog({ kind: admins.total <= 1 ? 'lastAdmin' : 'revoke', worker: w });
  }

  async function run(action: () => Promise<unknown>, okTitle: string, detail: string, tone?: 'red') {
    setSaving(true);
    try {
      await action();
      setDialog(null);
      toast(okTitle, { detail, tone });
      list.reload();
      await refresh(); // si me cambié el rol a mí mismo, la sesión tiene que enterarse
    } catch (e) {
      if (e instanceof ApiError && e.code === 'LAST_ADMIN' && dialog) {
        setAdminCount(1);
        setDialog({ kind: 'lastAdmin', worker: dialog.worker });
      } else {
        setDialog(null);
        toast('NO SE PUDO COMPLETAR LA ACCIÓN', { detail: errorMessage(e), tone: 'red' });
      }
    } finally {
      setSaving(false);
    }
  }

  const w = dialog?.worker;
  const who = w ? `${workerCode(w)} · ${w.name}` : '';

  return (
    <main className={styles.main}>
      <div className={styles.topActions}>
        <Button variant="primary" className={styles.newBtn} onClick={() => navigate('/worker/workers/nuevo')}>
          + REGISTRAR NUEVO WORKER
        </Button>
      </div>

      <FilterPanel
        title="Filtrar Workers"
        count={list.loading && !list.data ? 'Buscando…' : `${total} ${total === 1 ? 'worker encontrado' : 'workers encontrados'}`}
        onClear={clear}
        onApply={() => apply()}
      >
        <FilterRow className={desktop ? undefined : styles.stackFilters}>
          <Input
            label="Nombre, apellido o legajo"
            placeholder="Ej: Gomez o 10871"
            value={draft.search}
            onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && apply()}
          />
          <Select
            label="Rol"
            placeholder="Todos"
            value={draft.role}
            onChange={(e) => setDraft({ ...draft, role: e.target.value as Filters['role'] })}
            options={[
              { value: 'ADMIN', label: 'Administrador' },
              { value: 'WORKER', label: 'Worker' },
            ]}
          />
        </FilterRow>
      </FilterPanel>

      {list.error && <p className={styles.error}>{list.error}</p>}

      {!list.loading && items.length === 0 ? (
        <EmptyState
          title="NO SE ENCONTRARON WORKERS"
          text="No hay workers que coincidan con los filtros aplicados. Probá con otro nombre o limpiá los filtros."
          action={
            <Button variant="outline" block onClick={clear}>
              LIMPIAR FILTROS
            </Button>
          }
        />
      ) : (
        <div className={styles.results} aria-busy={list.loading}>
          {items.map((x) => {
            const self = x.id === me.id;
            return (
              <article key={x.id} className={styles.card}>
                <div className={styles.cardHead}>
                  <span>{x.name}</span>
                  <span className={styles.code}>{workerCode(x)}</span>
                </div>
                <p className={styles.dato}>
                  <strong>EMAIL:</strong> {x.email}
                </p>
                <p className={styles.dato}>
                  <strong>LEGAJO:</strong> {x.legajo}
                </p>
                <p className={styles.dato}>
                  <strong>ALTA:</strong> {formatDate(x.createdAt)}
                </p>
                <div className={styles.roleRow}>
                  <span className={styles.roleLabel}>Rol:</span>
                  <StatusChip>{roleLabel(x)}</StatusChip>
                  {self && <span className={styles.self}>Sesión actual</span>}
                </div>
                <div className={styles.buttons}>
                  {x.isAdmin ? (
                    <Button variant="outline" onClick={() => void askRevoke(x)}>
                      QUITAR ROL ADMIN
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={() => setDialog({ kind: 'grant', worker: x })}>
                      DAR ROL ADMIN
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    disabled={self}
                    title={self ? 'No podés eliminar tu propia cuenta' : undefined}
                    onClick={() => setDialog({ kind: 'delete', worker: x })}
                  >
                    ELIMINAR
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {total > 0 && (
        <Pagination
          className={styles.pagination}
          page={page}
          pageSize={pageSize}
          total={total}
          onPage={setPage}
          onPageSize={(s) => {
            setPageSize(s);
            setPage(1);
          }}
        />
      )}

      {/* W4 · Dar rol de administrador */}
      <Modal open={dialog?.kind === 'grant'} onClose={() => !saving && setDialog(null)} title="DAR ROL DE ADMINISTRADOR" tone="orange">
        <p className={styles.question}>¿Querés darle el rol de Administrador a este worker?</p>
        {w && (
          <ModalSummary
            rows={[
              ['Worker', who],
              ['Email', w.email],
              ['Rol actual', roleLabel(w)],
            ]}
          />
        )}
        <ModalNote>Va a poder registrar y eliminar workers, y dar o quitar el rol de Administrador.</ModalNote>
        <ModalActions>
          <Button variant="outline" size="modal" onClick={() => setDialog(null)} disabled={saving}>
            VOLVER
          </Button>
          <Button
            variant="primary"
            size="modal"
            disabled={saving}
            onClick={() => w && void run(() => api.workers.setAdmin(w.id, true), 'ROL DE ADMINISTRADOR OTORGADO', w.name)}
          >
            CONFIRMAR
          </Button>
        </ModalActions>
      </Modal>

      {/* W5 · Quitar rol de administrador */}
      <Modal open={dialog?.kind === 'revoke'} onClose={() => !saving && setDialog(null)} title="QUITAR ROL DE ADMINISTRADOR" tone="red">
        <p className={styles.question}>¿Querés quitarle el rol de Administrador a este worker?</p>
        {w && (
          <ModalSummary
            rows={[
              ['Worker', who],
              ['Email', w.email],
              ['Rol actual', roleLabel(w)],
            ]}
          />
        )}
        <ModalNote>
          {w?.id === me.id
            ? 'Vas a seguir siendo worker, pero ya no vas a poder gestionar workers ni roles.'
            : 'Va a seguir siendo worker, pero ya no va a poder gestionar workers ni roles.'}
        </ModalNote>
        <ModalActions>
          <Button variant="primary" size="modal" onClick={() => setDialog(null)} disabled={saving}>
            VOLVER
          </Button>
          <Button
            variant="danger"
            size="modal"
            disabled={saving}
            onClick={() => w && void run(() => api.workers.setAdmin(w.id, false), 'ROL DE ADMINISTRADOR QUITADO', w.name, 'red')}
          >
            QUITAR ROL
          </Button>
        </ModalActions>
      </Modal>

      {/* W5b · Último administrador */}
      <Modal open={dialog?.kind === 'lastAdmin'} onClose={() => setDialog(null)} title="NO SE PUEDE QUITAR EL ROL" tone="red">
        <p className={styles.question}>Este worker es el único Administrador del sistema.</p>
        {w && (
          <ModalSummary
            rows={[
              ['Worker', who],
              ['Administradores', String(adminCount)],
            ]}
          />
        )}
        <ModalNote>Siempre tiene que haber al menos un Administrador. Primero dale el rol a otro worker y después quitáselo a este.</ModalNote>
        <ModalActions>
          <Button variant="primary" size="modal" block onClick={() => setDialog(null)}>
            ENTENDIDO
          </Button>
        </ModalActions>
      </Modal>

      {/* W6 · Eliminar worker */}
      <Modal open={dialog?.kind === 'delete'} onClose={() => !saving && setDialog(null)} title="ELIMINAR WORKER" tone="red">
        <p className={styles.question}>¿Estás seguro de que querés eliminar este worker?</p>
        {w && (
          <ModalSummary
            rows={[
              ['Worker', who],
              ['Email', w.email],
              ['Rol', roleLabel(w)],
            ]}
          />
        )}
        <ModalNote>Esta acción no se puede deshacer. El worker ya no va a poder ingresar al sistema.</ModalNote>
        <ModalActions>
          <Button variant="primary" size="modal" onClick={() => setDialog(null)} disabled={saving}>
            VOLVER
          </Button>
          <Button
            variant="danger"
            size="modal"
            disabled={saving}
            onClick={() => w && void run(() => api.workers.remove(w.id, me.id), 'WORKER ELIMINADO', w.name, 'red')}
          >
            CONFIRMAR ELIMINACIÓN
          </Button>
        </ModalActions>
      </Modal>
    </main>
  );
}
