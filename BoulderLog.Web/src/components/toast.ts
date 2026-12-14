// Toast messages: a tiny module store, not a React context.
// Call toast.success('…') or toast.error('…') from anywhere; <ToastHost/> renders them.
import { useSyncExternalStore } from 'react'

export interface ToastMessage {
  id: number
  kind: 'success' | 'error'
  message: string
}

const VISIBLE_MS = 5000

let toasts: ToastMessage[] = []
let nextId = 1
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

function push(kind: ToastMessage['kind'], message: string) {
  // The same message twice at once (e.g. several failed requests) is shown once.
  if (toasts.some((t) => t.kind === kind && t.message === message)) return
  const id = nextId++
  toasts = [...toasts, { id, kind, message }]
  emit()
  setTimeout(() => dismissToast(id), VISIBLE_MS)
}

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

export const toast = {
  success: (message: string) => push('success', message),
  error: (message: string) => push('error', message),
}

export function useToasts() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => toasts,
  )
}
