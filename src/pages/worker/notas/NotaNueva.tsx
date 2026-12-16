import { useState } from 'react';
import { api, errorMessage } from '../../../api';
import { useWorker } from '../../../auth/SessionContext';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Form';
import { useToast } from '../../../components/ui/Toast';
import styles from './NotaNueva.module.css';

/** "Agregar notas" (CU Gestión de Notas — flujo básico): una sola card con el campo y el botón. */
export default function NotaNueva() {
  const worker = useWorker();
  const toast = useToast();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setError(null);
    setSaving(true);
    try {
      const n = await api.notes.create({ name }, worker.id);
      toast('NOTA AGREGADA', { detail: `ID ${String(n.number).padStart(3, '0')} · ${n.name}` });
      setName('');
    } catch (e) {
      // Con el campo vacío la API responde "El nombre de la nota es obligatorio."
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.main}>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <h1 className={styles.formTitle}>AGREGAR NOTA</h1>
        <div className={styles.fields}>
          <Input label="Nombre Nota" placeholder="Ej: Ampliación de cupo" value={name} onChange={(e) => setName(e.target.value)} error={error} autoFocus />
          <Button type="submit" variant="primary" block disabled={saving}>
            {saving ? 'AGREGANDO…' : 'AGREGAR'}
          </Button>
        </div>
      </form>
    </main>
  );
}
