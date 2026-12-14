import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { dismissToast, useToasts } from './toast'
import styles from './ToastHost.module.css'

/** Renders the toast messages (success and error feedback). Screen readers hear them too. */
export function ToastHost() {
  const toasts = useToasts()
  return (
    <div className={styles.host} role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${styles.toast} ${styles[t.kind]}`}>
          {t.kind === 'success' ? (
            <CheckCircle2 size={18} strokeWidth={1.5} aria-hidden className={styles.icon} />
          ) : (
            <AlertCircle size={18} strokeWidth={1.5} aria-hidden className={styles.icon} />
          )}
          <p className={styles.message}>{t.message}</p>
          <button type="button" className="btn-icon" onClick={() => dismissToast(t.id)} aria-label="Uždaryti pranešimą">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
      ))}
    </div>
  )
}
