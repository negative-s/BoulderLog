import type { ReactNode } from 'react'
import { AlertCircle, Check, Loader2 } from 'lucide-react'
import styles from './Form.module.css'

/** The bottom of every form: a general error (if any), then Cancel and the submit button. */
export function FormActions({
  onCancel,
  pending,
  error,
  submitLabel,
  submitIcon = <Check size={18} strokeWidth={1.5} />,
  danger = false,
}: {
  onCancel?: () => void
  pending: boolean
  error?: string
  submitLabel: string
  submitIcon?: ReactNode
  danger?: boolean
}) {
  return (
    <div className={styles.footer}>
      {error && (
        <p className={styles.formError} role="alert">
          <AlertCircle size={18} strokeWidth={1.5} aria-hidden />
          {error}
        </p>
      )}
      <div className={styles.buttons}>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Atšaukti
          </button>
        )}
        <button type="submit" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={pending}>
          {pending ? <Loader2 size={18} strokeWidth={1.5} className="spinner" aria-hidden /> : submitIcon}
          {submitLabel}
        </button>
      </div>
    </div>
  )
}
