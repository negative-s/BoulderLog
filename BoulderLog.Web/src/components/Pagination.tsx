import { ChevronLeft, ChevronRight } from 'lucide-react'
import styles from './Pagination.module.css'

/** Previous / next page, driven by the API's `page` and `totalPages`. */
export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <nav className={styles.pager} aria-label="Puslapiai">
      <button type="button" className="btn btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={18} strokeWidth={1.5} aria-hidden />
        Ankstesnis
      </button>
      <p className={`mono ${styles.count}`} aria-current="page">
        {page} / {totalPages}
      </p>
      <button type="button" className="btn btn-secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Kitas
        <ChevronRight size={18} strokeWidth={1.5} aria-hidden />
      </button>
    </nav>
  )
}
