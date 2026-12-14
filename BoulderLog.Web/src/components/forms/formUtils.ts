import { ApiError } from '../../api/client'

export type FieldErrors = Record<string, string>

/**
 * Splits an API error into messages per field and one general message.
 * A 400 from the API carries `errors` keyed by property ("Name", or "$.grade" for bad JSON);
 * they are mapped to the form's camelCase field names.
 */
export function readApiError(error: unknown): { fields: FieldErrors; message?: string } {
  if (!(error instanceof ApiError)) return { fields: {}, message: 'Įvyko nenumatyta klaida' }

  const fields: FieldErrors = {}
  for (const [key, messages] of Object.entries(error.errors)) {
    const name = key.replace(/^\$\.?/, '')
    if (name) fields[name.charAt(0).toLowerCase() + name.slice(1)] = messages[0]
  }

  if (error.status === 400 && Object.keys(fields).length > 0) return { fields }
  if (error.status === 403) return { fields, message: error.detail ?? 'Jūs neturite teisės atlikti šio veiksmo' }
  return { fields, message: error.message }
}

/** Today as YYYY-MM-DD in the browser's time zone (the Swedish locale formats dates that way). */
export const today = () => new Date().toLocaleDateString('sv-SE')

export const isBlank = (value: string) => value.trim().length === 0
