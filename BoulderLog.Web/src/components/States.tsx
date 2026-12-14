// Loading, empty and error states shared by every page.
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { ApiError } from '../api/client'
import styles from './States.module.css'

/** Grey placeholder blocks in the shape of the content that is loading (animated in animations.css). */
export function Skeleton({ height, width = '100%', radius = 'var(--radius-md)' }: { height: number; width?: string; radius?: string }) {
  return <div className="skeleton" style={{ height, width, borderRadius: radius }} aria-hidden />
}

export function SkeletonCards({ count, height }: { count: number; height: number }) {
  return (
    <div aria-busy="true" aria-label="Kraunama">
      <div className="card-grid">
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} height={height} radius="var(--radius-lg)" />
        ))}
      </div>
    </div>
  )
}

export function Spinner({ label = 'Kraunama' }: { label?: string }) {
  return (
    <p className={styles.spinner} role="status">
      <Loader2 size={18} strokeWidth={1.5} className="spinner" aria-hidden />
      {label}
    </p>
  )
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <Icon size={32} strokeWidth={1.5} aria-hidden className={styles.emptyIcon} />
      <p className={styles.emptyTitle}>{title}</p>
      {text && <p className={styles.emptyText}>{text}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof ApiError ? error.message : 'Nepavyko įkelti duomenų'
  return (
    <div className={styles.error} role="alert">
      <AlertTriangle size={18} strokeWidth={1.5} aria-hidden />
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Bandyti dar kartą
        </button>
      )}
    </div>
  )
}
