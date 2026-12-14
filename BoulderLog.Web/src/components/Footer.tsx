import { Link } from 'react-router-dom'
import { ArrowUp, BookOpen } from 'lucide-react'
import { API_BASE_URL } from '../api/client'
import styles from './Footer.module.css'

const YEAR = new Date().getFullYear()

/** Site footer: plywood background, underlined dark links, a text-style "back to top" button. */
export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container footer-grid ${styles.inner}`}>
        <div className={styles.about}>
          <p className={styles.name}>BoulderLog</p>
          <p className={styles.text}>
            Laipiojimo salių trasos ir asmeninis įveikimų dienoraštis. Trasos keičiasi kas kelias savaites, todėl čia matote, kas
            kabo dabar.
          </p>
        </div>

        <nav aria-label="Poraštės nuorodos">
          <p className={styles.heading}>Nuorodos</p>
          <ul className={styles.links}>
            <li>
              <Link to="/" className={styles.link}>
                Visos salės
              </Link>
            </li>
            <li>
              <Link to="/profile" className={styles.link}>
                Mano profilis
              </Link>
            </li>
            <li>
              <a href={`${API_BASE_URL}/swagger`} className={styles.link} target="_blank" rel="noreferrer">
                <BookOpen size={16} strokeWidth={1.5} aria-hidden />
                API dokumentacija
              </a>
            </li>
          </ul>
        </nav>

        <div className={styles.meta}>
          <p className={styles.heading}>Puslapis</p>
          <button type="button" className={styles.button} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <ArrowUp size={16} strokeWidth={1.5} aria-hidden />
            Į viršų
          </button>
          <p className={`mono ${styles.small}`}>© {YEAR} BoulderLog</p>
        </div>
      </div>
    </footer>
  )
}
