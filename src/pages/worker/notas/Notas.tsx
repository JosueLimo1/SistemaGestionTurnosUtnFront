import { useMemo, useState } from 'react';
import { api, errorMessage, type Note } from '../../../api';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Form';
import { EmptyState, FilterPanel, Pagination } from '../../../components/ui/ListKit';
import { Modal, ModalActions, ModalBox, ModalNote } from '../../../components/ui/Modal';
import { useToast } from '../../../components/ui/Toast';
import { useAsync } from '../../../hooks/useAsync';
import styles from './Notas.module.css';

/** "Filtrar notas" + editar/eliminar (CU Gestión de Notas — sección de Victor). */
export default function Notas() {
  const toast = useToast();
  const [draft, setDraft] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [editing, setEditing] = useState<Note | null>(null);
  const [editName, setEditName] = useState('');
  const [deleting, setDeleting] = useState<Note | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const query = useMemo(() => ({ search: applied || undefined, pageNumber: page, pageSize }), [applied, page, pageSize]);
  const list = useAsync(() => api.notes.list(query), [query]);

  const items = list.data?.items ?? [];
  const total = list.data?.total ?? 0;

  const apply = (value = draft) => {
    setApplied(value.trim());
    setPage(1);
  };
  const clear = () => {
    setDraft('');
    apply('');
  };

  function openEdit(n: Note) {
    setModalError(null);
    setEditName('');
    setEditing(n);
  }
  function openDelete(n: Note) {
    setModalError(null);
    setDeleting(n);
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true);
    setModalError(null);
    try {
      const n = await api.notes.update(editing.id, { name: editName });
      setEditing(null);
      toast('NOTA ACTUALIZADA', { detail: n.name });
      list.reload();
    } catch (e) {
      setModalError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setSaving(true);
    setModalError(null);
    try {
      await api.notes.remove(deleting.id);
      toast('NOTA ELIMINADA', { detail: deleting.name, tone: 'red' });
      setDeleting(null);
      list.reload();
    } catch (e) {
      setModalError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.main}>
      <FilterPanel
        title="Filtrar Notas"
        count={list.loading && !list.data ? 'Buscando…' : `${total} ${total === 1 ? 'nota encontrada' : 'notas encontradas'}`}
        onClear={clear}
        onApply={() => apply()}
      >
        <Input
          label="Nombre Nota"
          placeholder="Ej: Ampliación de cupo"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && apply()}
        />
      </FilterPanel>

      {!list.loading && items.length === 0 ? (
        <EmptyState
          title="NO SE ENCONTRARON NOTAS"
          text="No hay notas que coincidan con el nombre buscado. Probá con otro nombre o limpiá el filtro."
          action={
            <Button variant="outline" onClick={clear}>
              LIMPIAR FILTROS
            </Button>
          }
        />
      ) : (
        <div className={styles.grid} aria-busy={list.loading}>
          {items.map((n) => (
            <article key={n.id} className={styles.card}>
              <p className={styles.name} title={n.name}>
                {n.name}
              </p>
              <div className={styles.cardButtons}>
                <Button variant="outline" onClick={() => openEdit(n)}>
                  EDITAR
                </Button>
                <Button variant="danger" onClick={() => openDelete(n)}>
                  ELIMINAR
                </Button>
              </div>
            </article>
          ))}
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

      <Modal open={!!editing} onClose={() => !saving && setEditing(null)} title="EDITAR NOTA" tone="orange">
        {editing && <ModalBox>{editing.name}</ModalBox>}
        <div className={styles.modalField}>
          <Input
            aria-label="Nuevo nombre de la nota"
            placeholder="Ej: Ampliación de cupo"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && editName.trim() && !saving && void saveEdit()}
            autoFocus
            error={modalError}
          />
        </div>
        <ModalActions>
          <Button variant="primary" size="modal" onClick={() => setEditing(null)} disabled={saving}>
            VOLVER
          </Button>
          <Button variant="danger" size="modal" onClick={saveEdit} disabled={saving || !editName.trim()}>
            CONFIRMAR CAMBIO
          </Button>
        </ModalActions>
      </Modal>

      <Modal open={!!deleting} onClose={() => !saving && setDeleting(null)} title="CONFIRMAR ELIMINACION" tone="red">
        {deleting && <ModalBox>{deleting.name}</ModalBox>}
        {modalError ? (
          <p className={styles.modalError} role="alert">
            {modalError}
          </p>
        ) : (
          <ModalNote>La nota se eliminará y dejará de estar disponible para nuevos turnos e intervalos.</ModalNote>
        )}
        <ModalActions>
          <Button variant="primary" size="modal" onClick={() => setDeleting(null)} disabled={saving}>
            VOLVER
          </Button>
          <Button variant="danger" size="modal" onClick={confirmDelete} disabled={saving || !!modalError}>
            CONFIRMAR ELIMINACION
          </Button>
        </ModalActions>
      </Modal>
    </main>
  );
}
