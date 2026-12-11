import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../api';
import { useWorker } from '../../auth/SessionContext';
import { Button } from '../ui/Button';
import { FormError, Input } from '../ui/Form';
import { Modal, ModalActions, ModalNote } from '../ui/Modal';
import { useToast } from '../ui/Toast';
import styles from './Header.module.css';

const EMPTY = { current: '', next: '', repeat: '' };

/** "Cambiar contraseña" del menú de perfil del worker. */
export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose(): void }) {
  const worker = useWorker();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setError(null);
    }
  }, [open]);

  async function save() {
    setError(null);
    if (form.next !== form.repeat) return setError('Las contraseñas nuevas no coinciden.');
    setSaving(true);
    try {
      await api.workers.changePassword(worker.id, form.current, form.next);
      onClose();
      toast('CONTRASEÑA ACTUALIZADA', { detail: 'Usala la próxima vez que ingreses.' });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Modal open={open} onClose={() => !saving && onClose()} title="CAMBIAR CONTRASEÑA" tone="orange" width={520}>
      <div className={styles.passwordFields}>
        <Input label="Contraseña actual" type="password" autoComplete="current-password" value={form.current} onChange={set('current')} autoFocus />
        <Input label="Contraseña nueva" type="password" autoComplete="new-password" value={form.next} onChange={set('next')} />
        <Input label="Repetir contraseña nueva" type="password" autoComplete="new-password" value={form.repeat} onChange={set('repeat')} />
      </div>
      {error ? <FormError>{error}</FormError> : <ModalNote>Mínimo 8 caracteres, con letras y números.</ModalNote>}
      <ModalActions>
        <Button variant="outline" size="modal" onClick={onClose} disabled={saving}>
          VOLVER
        </Button>
        <Button variant="primary" size="modal" onClick={save} disabled={saving || !form.current || !form.next || !form.repeat}>
          {saving ? 'GUARDANDO…' : 'CONFIRMAR'}
        </Button>
      </ModalActions>
    </Modal>
  );
}
