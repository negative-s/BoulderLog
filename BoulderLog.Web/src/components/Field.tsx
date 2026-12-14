import type { ReactNode } from 'react'
import { AlertCircle } from 'lucide-react'
import styles from './Field.module.css'

/**
 * One form field, laid out the same way in every form:
 * label on top, then the control, then a hint or the inline error.
 */
export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children}
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  )
}

/** A group of radio buttons or checkboxes: a fieldset whose legend is the visible label. */
export function FieldGroup({
  id,
  legend,
  error,
  hint,
  children,
}: {
  id: string
  legend: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <fieldset className={`${styles.field} ${styles.group}`} aria-describedby={error ? `${id}-error` : undefined}>
      <legend className={styles.label}>{legend}</legend>
      {children}
      <FieldMessage id={id} error={error} hint={hint} />
    </fieldset>
  )
}

function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={`${id}-error`} className={styles.error}>
        <AlertCircle size={16} strokeWidth={1.5} aria-hidden />
        {error}
      </p>
    )
  }
  return hint ? (
    <p id={`${id}-hint`} className={styles.hint}>
      {hint}
    </p>
  ) : null
}

/** Props that connect a control to its label and inline error. */
export function controlProps(id: string, error?: string, hint?: string) {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
  }
}
