import type { Worker } from '../../../api';

/** Código visible del worker: #W001. */
export const workerCode = (w: Pick<Worker, 'number'>) => `#W${String(w.number).padStart(3, '0')}`;

export const roleLabel = (w: Pick<Worker, 'isAdmin'>) => (w.isAdmin ? 'ADMINISTRADOR' : 'TRABAJADOR');
