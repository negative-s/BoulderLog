import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { ApiError } from '../api/client'
import { Modal } from './Modal'
import { FormActions } from './forms/FormActions'

/** Confirmation before deleting something, in our own modal instead of the browser dialog. */
export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Ištrinti',
  onConfirm,
  onClose,
}: {
  title: string
  message: string
  confirmLabel?: string
  /** Runs the delete; throw to keep the modal open and show the error. */
  onConfirm: () => Promise<void>
  onClose: () => void
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()

  return (
    <Modal title={title} onClose={onClose}>
      {(close) => (
        <form
          onSubmit={async (event) => {
            event.preventDefault()
            setPending(true)
            setError(undefined)
            try {
              await onConfirm()
              close()
            } catch (err) {
              setError(err instanceof ApiError ? err.message : 'Nepavyko ištrinti')
              setPending(false)
            }
          }}
        >
          <p>{message}</p>
          <FormActions
            onCancel={close}
            pending={pending}
            error={error}
            submitLabel={confirmLabel}
            submitIcon={<Trash2 size={18} strokeWidth={1.5} />}
            danger
          />
        </form>
      )}
    </Modal>
  )
}
