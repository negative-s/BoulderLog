import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import styles from './Modal.module.css'

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

/**
 * A modal built on the native <dialog> element:
 * - showModal() puts it on top and makes the page behind it inert,
 * - Escape, the close button and a click on the backdrop all close it,
 * - Tab and Shift+Tab stay inside it (focus trap),
 * - focus returns to the button that opened it,
 * - open/close animations are in styles/animations.css (data-closing marks the close).
 *
 * Children can be a function that receives `close`, so a form can close the modal after saving.
 */
export function Modal({
  title,
  onClose,
  wide = false,
  children,
}: {
  title: string
  onClose: () => void
  wide?: boolean
  children: ReactNode | ((close: () => void) => ReactNode)
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current!
    const opener = document.activeElement as HTMLElement | null
    dialog.showModal()
    return () => {
      dialog.close()
      // The opener may be gone (e.g. the delete button of a deleted row): then focus the modal underneath.
      if (opener?.isConnected) opener.focus()
      else document.querySelector<HTMLElement>('dialog[open]')?.focus()
    }
  }, [])

  const close = () => {
    // With reduced motion there is no close animation to wait for.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClose()
    else setClosing(true)
  }

  const trapFocus = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return
    const items = dialogRef.current!.querySelectorAll<HTMLElement>(FOCUSABLE)
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} modal-panel${wide ? ' is-wide' : ''}`}
      aria-labelledby={titleId}
      tabIndex={-1}
      data-closing={closing || undefined}
      onCancel={(event) => {
        event.preventDefault() // Escape: run our animated close instead of the instant one
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close() // click on the backdrop
      }}
      onKeyDown={trapFocus}
      onAnimationEnd={(event) => {
        if (closing && event.target === event.currentTarget) onClose()
      }}
    >
      <div className={styles.inner}>
        <header className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className="btn-icon" onClick={close} aria-label="Uždaryti">
            <X size={18} strokeWidth={1.5} />
          </button>
        </header>
        <div className={styles.body}>{typeof children === 'function' ? children(close) : children}</div>
      </div>
    </dialog>
  )
}
