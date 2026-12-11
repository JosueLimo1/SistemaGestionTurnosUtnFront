import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import logo from '../../assets/logo-utn-tuc.png';
import iconCalendar from '../../assets/icon-calendar.png';
import iconNotification from '../../assets/icon-notification.png';
import iconQuestion from '../../assets/icon-question.png';
import iconProfile from '../../assets/icon-profile.png';
import iconChevron from '../../assets/icon-chevron-down.png';
import { useSession, useWorker } from '../../auth/SessionContext';
import { ChangePasswordModal } from './ChangePasswordModal';
import { SideMenu } from './SideMenu';
import styles from './Header.module.css';

export function Logo() {
  return <img src={logo} alt="UTN ✱ TUC" width={263} height={44} className={styles.logo} />;
}

/** Header de Login / Registro: solo el logo. */
export function AuthHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.logoRow}>
        <Logo />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Alumno                                                              */
/* ------------------------------------------------------------------ */

/** TURNOS agrupa las tres pantallas del alumno en un desplegable (Figma "Selector Turnos"). */
const STUDENT_TURNS_OPTIONS = [
  { label: 'SACAR TURNO', to: '/alumno/sacar-turno' },
  { label: 'MIS TURNOS', to: '/alumno/mis-turnos' },
  { label: 'PANTALLA DE TURNOS', to: '/alumno/pantalla-turnos' },
];

/** Cierra un desplegable al hacer clic afuera o con Escape. */
function useDismiss(open: boolean, ref: RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, ref, close]);
}

export function StudentHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [turnsOpen, setTurnsOpen] = useState(false);
  const [panel, setPanel] = useState<'notifications' | 'faq' | 'profile' | null>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const turnsRef = useRef<HTMLDivElement>(null);
  const closeTurns = useCallback(() => setTurnsOpen(false), []);
  useDismiss(turnsOpen, turnsRef, closeTurns);
  useEffect(() => setTurnsOpen(false), [pathname]);
  const turnsActive = STUDENT_TURNS_OPTIONS.some((o) => pathname.startsWith(o.to));

  return (
    <header className={styles.header}>
      <div className={styles.logoRow}>
        <Logo />
      </div>
      <nav className={`${styles.nav} ${styles.studentNav}`} aria-label="Navegación del alumno">
        <div className={styles.sSlot}>
          <NavLink to="/alumno" end className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}>
            <span className={styles.itemText}>HOME</span>
          </NavLink>
        </div>
        <div className={styles.sSlot} ref={turnsRef}>
          <button
            type="button"
            className={`${styles.item} ${turnsActive ? styles.active : ''}`}
            aria-haspopup="menu"
            aria-expanded={turnsOpen}
            onClick={() => setTurnsOpen((o) => !o)}
          >
            <span className={styles.itemText}>TURNOS</span>
            <img src={iconChevron} alt="" className={`${styles.chevron} ${turnsActive || turnsOpen ? styles.chevronUp : ''}`} />
          </button>
          {turnsOpen && (
            <div className={`${styles.dropdown} ${styles.dropdownBordered}`} role="menu">
              {STUDENT_TURNS_OPTIONS.map((o) => (
                <button
                  key={o.to}
                  type="button"
                  role="menuitem"
                  className={`${styles.segment} ${pathname.startsWith(o.to) ? styles.segmentActive : ''}`}
                  onClick={() => navigate(o.to)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={styles.sSlot}>
          <NavLink to="/alumno/noticias" className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}>
            <span className={styles.itemText}>NOTICIAS</span>
          </NavLink>
        </div>
        <div className={styles.sIcons}>
          <button type="button" className={`${styles.iconBtn} ${styles.desktopOnly}`} onClick={() => navigate('/alumno/mis-turnos?calendario=1')} aria-label="Calendario de turnos">
            <img src={iconCalendar} alt="" className={styles.iconCalendar} />
          </button>
          <button type="button" className={`${styles.iconBtn} ${styles.desktopOnly}`} onClick={() => setPanel('notifications')} aria-label="Notificaciones">
            <img src={iconNotification} alt="" className={styles.iconNotification} />
          </button>
          <button type="button" className={`${styles.iconBtn} ${styles.desktopOnly}`} onClick={() => setPanel('faq')} aria-label="Preguntas frecuentes">
            <img src={iconQuestion} alt="" className={styles.iconQuestion} />
          </button>
          <button type="button" className={styles.iconBtn} onClick={() => setMenuOpen(true)} aria-label="Menú de perfil">
            <img src={iconProfile} alt="" className={styles.iconProfile} />
          </button>
        </div>
      </nav>
      <SideMenu role="STUDENT" open={menuOpen} onClose={() => setMenuOpen(false)} panel={panel} onPanel={setPanel} />
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Worker                                                              */
/* ------------------------------------------------------------------ */

interface WorkerSection {
  label: string;
  base: string;
  to?: string;
  options?: { label: string; to: string; end?: boolean }[];
}

const WORKER_SECTIONS: WorkerSection[] = [
  { label: 'ESTADÍSTICAS', base: '/worker/estadisticas', to: '/worker/estadisticas' },
  {
    label: 'TURNOS',
    base: '/worker/turnos',
    options: [
      { label: 'ATENCIÓN', to: '/worker/turnos/atencion' },
      { label: 'LISTADO', to: '/worker/turnos/listado' },
    ],
  },
  {
    label: 'NOTICIAS',
    base: '/worker/noticias',
    options: [
      { label: 'LISTADO', to: '/worker/noticias', end: true },
      { label: 'NUEVA NOTICIA', to: '/worker/noticias/nueva' },
    ],
  },
  {
    label: 'NOTAS',
    base: '/worker/notas',
    options: [
      { label: 'LISTAR NOTAS', to: '/worker/notas', end: true },
      { label: 'AGREGAR NOTAS', to: '/worker/notas/nueva' },
    ],
  },
  {
    label: 'INTERVALOS',
    base: '/worker/intervalos',
    options: [
      { label: 'LISTADO', to: '/worker/intervalos', end: true },
      { label: 'NUEVO INTERVALO', to: '/worker/intervalos/nuevo' },
    ],
  },
];

function optionActive(pathname: string, o: { to: string; end?: boolean }, section: WorkerSection) {
  if (o.end) {
    // "LISTADO" queda activo en el listado y en las sub-rutas que no sean las otras opciones.
    const others = section.options!.filter((x) => x.to !== o.to).map((x) => x.to);
    return pathname === o.to || (pathname.startsWith(o.to + '/') && !others.some((x) => pathname.startsWith(x)));
  }
  return pathname.startsWith(o.to);
}

export function WorkerHeader() {
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [panel, setPanel] = useState<'notifications' | 'faq' | 'profile' | null>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const navRef = useRef<HTMLElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const worker = useWorker();
  const { logout } = useSession();
  const closeProfile = useCallback(() => setMenuOpen(false), []);
  useDismiss(menuOpen, profileRef, closeProfile);

  useEffect(() => {
    setOpenSection(null);
    setMenuOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!openSection) return;
    const onDoc = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenSection(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenSection(null);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [openSection]);

  return (
    <header className={styles.header}>
      <div className={styles.logoRow}>
        <Logo />
      </div>
      <nav ref={navRef} className={`${styles.nav} ${styles.workerNav}`} aria-label="Navegación del trabajador">
        {WORKER_SECTIONS.map((s) => {
          const active = pathname.startsWith(s.base);
          const open = openSection === s.label;
          if (!s.options) {
            return (
              <div key={s.label} className={styles.wSlot}>
                <NavLink to={s.to!} className={`${styles.wItem} ${active ? styles.active : ''}`}>
                  <span className={styles.itemText}>{s.label}</span>
                </NavLink>
              </div>
            );
          }
          return (
            <div key={s.label} className={styles.wSlot}>
              <button
                type="button"
                className={`${styles.wItem} ${active ? styles.active : ''}`}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpenSection(open ? null : s.label)}
              >
                <span className={styles.itemText}>{s.label}</span>
                <img src={iconChevron} alt="" className={`${styles.chevron} ${active || open ? styles.chevronUp : ''}`} />
              </button>
              {open && (
                <div className={styles.dropdown} role="menu">
                  {s.options.map((o) => (
                    <button
                      key={o.to}
                      type="button"
                      role="menuitem"
                      className={`${styles.segment} ${optionActive(pathname, o, s) ? styles.segmentActive : ''}`}
                      onClick={() => navigate(o.to)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div className={styles.profileSlot} ref={profileRef}>
          <button
            type="button"
            className={`${styles.iconBtn} ${menuOpen || pathname.startsWith('/worker/workers') ? styles.profileActive : ''}`}
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menú de perfil"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <img src={iconProfile} alt="" className={styles.iconProfile} />
          </button>
          {menuOpen && (
            <div className={`${styles.dropdown} ${styles.profileMenu}`} role="menu">
              <button type="button" role="menuitem" className={styles.segment} onClick={() => { setMenuOpen(false); setPanel('profile'); }}>
                MI PERFIL
              </button>
              {worker.isAdmin && (
                <button
                  type="button"
                  role="menuitem"
                  className={`${styles.segment} ${pathname.startsWith('/worker/workers') ? styles.segmentActive : ''}`}
                  onClick={() => navigate('/worker/workers')}
                >
                  GESTIÓN DE TRABAJADORES
                </button>
              )}
              <button type="button" role="menuitem" className={styles.segment} onClick={() => { setMenuOpen(false); setPasswordOpen(true); }}>
                CAMBIAR CONTRASEÑA
              </button>
              <button
                type="button"
                role="menuitem"
                className={styles.segment}
                onClick={() => {
                  logout();
                  navigate('/login', { replace: true });
                }}
              >
                CERRAR SESIÓN
              </button>
            </div>
          )}
        </div>
      </nav>
      <SideMenu role="WORKER" open={false} onClose={() => undefined} panel={panel} onPanel={setPanel} />
      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </header>
  );
}
