import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, errorMessage, type Worker } from '../../../api';
import { Button } from '../../../components/ui/Button';
import { Checkbox, FormError, Input } from '../../../components/ui/Form';
import { Modal, ModalActions, ModalNote, ModalSummary } from '../../../components/ui/Modal';
import { useIsDesktop } from '../../../hooks/useMediaQuery';
import { roleLabel, workerCode } from './workerUtils';
import styles from './Workers.module.css';

const EMPTY = { firstName: '', lastName: '', legajo: '', email: '', password: '', isAdmin: false };
type Field = 'firstName' | 'lastName' | 'legajo' | 'email' | 'password';

/** W2 · Registrar nuevo worker (+ W2b datos inválidos, W3 worker registrado). */
export default function WorkerNuevo() {
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<Worker | null>(null);

  const set = (k: Field) => (e: { target: { value: string } }) => {
    const value = k === 'legajo' ? e.target.value.replace(/\D/g, '') : e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  async function onSubmit(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setErrors({});
    setSaving(true);
    try {
      const w = await api.workers.create({
        firstName: form.firstName,
        lastName: form.lastName,
        legajo: Number(form.legajo),
        email: form.email,
        password: form.password,
        isAdmin: form.isAdmin,
      });
      setCreated(w);
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setErrors(err.fields as Partial<Record<Field, string>>);
        setError(err.message);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  const banner = error && (
    <div className={styles.banner} role="alert">
      <strong>{error}</strong>
      {Object.keys(errors).length > 0 && <span>Revisá los campos marcados en rojo y volvé a intentarlo.</span>}
    </div>
  );

  const dataCard = (
    <section className={`${styles.formCard} ${styles.formLeft}`}>
      <h1 className={styles.formTitle}>REGISTRAR NUEVO TRABAJADOR</h1>
      <p className={styles.subtitle}>Completá los datos del nuevo trabajador. Se va a crear su usuario para ingresar al sistema.</p>
      {banner}
      <div className={styles.pair}>
        <Input label="Nombre *" placeholder="Ej: Tomás" value={form.firstName} onChange={set('firstName')} error={errors.firstName} autoFocus />
        <Input label="Apellido *" placeholder="Ej: Sosa" value={form.lastName} onChange={set('lastName')} error={errors.lastName} />
      </div>
      <Input label="Legajo *" placeholder="Ej: 10871" inputMode="numeric" value={form.legajo} onChange={set('legajo')} error={errors.legajo} />
      <Input
        label="Email institucional *"
        type="email"
        placeholder="Ej: tsosa@frt.utn.edu.ar"
        value={form.email}
        onChange={set('email')}
        error={errors.email}
      />
    </section>
  );

  const accessCard = (
    <section className={`${styles.formCard} ${styles.formRight}`}>
      <h2 className={styles.formTitle}>ACCESO Y ROL</h2>
      <Input
        label="Contraseña temporal *"
        type="password"
        autoComplete="new-password"
        value={form.password}
        onChange={set('password')}
        error={errors.password}
        help={errors.password ? undefined : 'Mínimo 8 caracteres, con letras y números. El trabajador la puede cambiar después.'}
      />
      <Checkbox label="Otorgar rol de Administrador" checked={form.isAdmin} onChange={(e) => setForm((f) => ({ ...f, isAdmin: e.target.checked }))} />
      <p className={styles.hint}>Le vamos a enviar un mail al nuevo trabajador para que verifique su cuenta antes de ingresar.</p>
      {error && !banner && <FormError>{error}</FormError>}
      <div className={styles.formButtons}>
        <Button variant="outline" size="tall" onClick={() => navigate('/worker/workers')} disabled={saving}>
          CANCELAR
        </Button>
        <Button variant="primary" size="tall" type="submit" disabled={saving}>
          {saving ? 'REGISTRANDO…' : 'REGISTRAR TRABAJADOR'}
        </Button>
      </div>
    </section>
  );

  return (
    <main className={styles.main}>
      <form className={desktop ? styles.columns : styles.stack} onSubmit={onSubmit} noValidate>
        {dataCard}
        {accessCard}
      </form>

      {/* W3 · Worker registrado */}
      <Modal open={!!created} title="TRABAJADOR REGISTRADO" tone="orange">
        <p className={styles.question}>El trabajador se registró correctamente.</p>
        {created && (
          <ModalSummary
            rows={[
              ['ID', workerCode(created)],
              ['Nombre', created.name],
              ['Email', created.email],
              ['Rol', roleLabel(created)],
            ]}
          />
        )}
        <ModalNote>Le enviamos un mail a {created?.email} para que verifique su cuenta.</ModalNote>
        <ModalActions>
          <Button
            variant="outline"
            size="modal"
            onClick={() => {
              setCreated(null);
              setForm(EMPTY);
            }}
          >
            REGISTRAR OTRO
          </Button>
          <Button variant="primary" size="modal" onClick={() => navigate('/worker/workers')}>
            IR AL LISTADO
          </Button>
        </ModalActions>
      </Modal>
    </main>
  );
}
