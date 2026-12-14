import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { LogIn, LogOut, Menu, Mountain, User, UserPlus, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { toast } from './toast'
import styles from './Header.module.css'

const ICON = { size: 18, strokeWidth: 1.5, 'aria-hidden': true } as const

/**
 * Site header with the main menu. Desktop: horizontal links. Mobile (breakpoints.css):
 * a hamburger button that opens the same list as a panel under the header.
 */
export function Header() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  // Escape closes the menu and puts focus back on the toggle
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const linkClass = ({ isActive }: { isActive: boolean }) => `${styles.link}${isActive ? ` ${styles.active}` : ''}`

  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <NavLink to="/" className={styles.brand}>
          <svg className={styles.mark} viewBox="0 0 24 24" width="24" height="24" aria-hidden>
            <path d="M4 15C2 10 6 4 12 3.5c5.5-.5 9 3.5 8.5 9-.5 4.5-4 7.5-8.5 7.5-4 0-6.5-2-8-5Z" />
          </svg>
          BoulderLog
        </NavLink>

        <button
          ref={toggleRef}
          type="button"
          className={`menu-toggle ${styles.toggle}`}
          aria-expanded={open}
          aria-controls="main-menu"
          aria-label={open ? 'Uždaryti meniu' : 'Atidaryti meniu'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X {...ICON} /> : <Menu {...ICON} />}
        </button>

        <nav aria-label="Pagrindinis meniu">
          {/* A click on any link or button in the menu closes the mobile panel */}
          <ul id="main-menu" className={`site-nav ${styles.menu}`} data-open={open} onClick={() => setOpen(false)}>
            <li>
              <NavLink to="/" end className={linkClass}>
                <Mountain {...ICON} />
                Salės
              </NavLink>
            </li>
            {user ? (
              <>
                <li>
                  <NavLink to="/profile" className={linkClass}>
                    <User {...ICON} />
                    Mano profilis
                  </NavLink>
                </li>
                <li className={styles.session}>
                  <span className={styles.who}>{user.username}</span>
                  <button
                    type="button"
                    className={styles.button}
                    onClick={async () => {
                      await logout()
                      toast.success('Atsijungėte')
                    }}
                  >
                    <LogOut {...ICON} />
                    Atsijungti
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink to="/login" className={linkClass}>
                    <LogIn {...ICON} />
                    Prisijungti
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/register" className={styles.button}>
                    <UserPlus {...ICON} />
                    Registruotis
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  )
}
