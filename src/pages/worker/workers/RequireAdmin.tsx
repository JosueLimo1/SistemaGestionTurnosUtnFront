import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useWorker } from '../../../auth/SessionContext';

/** "Gestión de workers" es solo para administradores. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const worker = useWorker();
  if (!worker.isAdmin) return <Navigate to="/worker/turnos/atencion" replace />;
  return <>{children}</>;
}
