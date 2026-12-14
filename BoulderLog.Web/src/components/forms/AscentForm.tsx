import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from '../../api/endpoints'
import type { Ascent, AscentInput, AscentStyle } from '../../api/types'
import { Field, FieldGroup, controlProps } from '../Field'
import { toast } from '../toast'
import { FormActions } from './FormActions'
import { isBlank, readApiError, today, type FieldErrors } from './formUtils'
import styles from './Form.module.css'

export const STYLE_LABELS: Record<AscentStyle, string> = {
  flash: 'Flash',
  top: 'Top',
  zone: 'Zona',
}

const STYLE_HINTS: Record<AscentStyle, string> = {
  flash: 'Įveikta iš pirmo bandymo',
  top: 'Įveikta, bet kiek bandymų',
  zone: 'Pasiektas zonos gumbas',
}

interface Values {
  style: AscentStyle
  attempts: string
  date: string
  rateGrade: boolean
  personalGrade: number
  comment: string
}

/**
 * Log or edit an ascent. Any signed-in user can log one; only its author or an admin can edit it.
 * No userId is sent: the API records whoever is signed in.
 */
export function AscentForm({
  gymId,
  routeId,
  routeGrade,
  routeSetDate,
  routeStrippedDate,
  ascent,
  onDone,
  onCancel,
}: {
  gymId: number
  routeId: number
  routeGrade: number
  routeSetDate: string
  routeStrippedDate: string | null
  ascent?: Ascent
  onDone: () => void
  onCancel?: () => void
}) {
  const queryClient = useQueryClient()
  // Latest allowed date: today, or the day the route came down if it is already stripped.
  const lastDay = routeStrippedDate && routeStrippedDate < today() ? routeStrippedDate : today()
  const [values, setValues] = useState<Values>({
    style: ascent?.style ?? 'top',
    attempts: String(ascent?.attempts ?? 1),
    date: ascent?.date ?? lastDay,
    rateGrade: ascent?.personalGrade != null,
    personalGrade: ascent?.personalGrade ?? routeGrade,
    comment: ascent?.comment ?? '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()

  const save = useMutation({
    mutationFn: (input: AscentInput) =>
      ascent ? api.updateAscent(gymId, routeId, ascent.id, input) : api.createAscent(gymId, routeId, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ascents', gymId, routeId] }),
        queryClient.invalidateQueries({ queryKey: ['ascent', gymId, routeId] }), // the edit form's copy
        queryClient.invalidateQueries({ queryKey: ['route', gymId, routeId] }),
        queryClient.invalidateQueries({ queryKey: ['routes', gymId] }),
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
      ])
      toast.success(ascent ? 'Įveikimas atnaujintas' : 'Įveikimas užregistruotas')
      onDone()
    },
    onError: (error) => {
      const { fields, message } = readApiError(error)
      setErrors(fields)
      setFormError(message)
      if (message) toast.error(message)
    },
  })

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((v) => ({ ...v, [key]: value }))

  const validate = (): FieldErrors => {
    const e: FieldErrors = {}
    const attempts = Number(values.attempts)
    if (!Number.isInteger(attempts) || attempts < 1 || attempts > 500) e.attempts = 'Nuo 1 iki 500'
    else if (values.style === 'flash' && attempts !== 1) e.attempts = 'Flash reiškia vieną bandymą'
    if (!values.date) e.date = 'Nurodykite datą'
    else if (values.date < routeSetDate) e.date = `Trasa pastatyta tik ${routeSetDate}`
    else if (values.date > lastDay) e.date = lastDay === today() ? 'Data negali būti ateityje' : `Trasa nuimta ${lastDay}`
    return e
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    setFormError(undefined)
    if (Object.keys(found).length > 0) return
    save.mutate({
      style: values.style,
      attempts: Number(values.attempts),
      date: values.date,
      personalGrade: values.rateGrade ? values.personalGrade : null,
      comment: isBlank(values.comment) ? null : values.comment.trim(),
    })
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <FieldGroup id="ascent-style" legend="Stilius" error={errors.style} hint={STYLE_HINTS[values.style]}>
        <div className={styles.choices}>
          {(Object.keys(STYLE_LABELS) as AscentStyle[]).map((style) => (
            <label key={style} className={styles.choice}>
              <input
                type="radio"
                name="ascent-style"
                value={style}
                checked={values.style === style}
                onChange={() => setValues((v) => ({ ...v, style, attempts: style === 'flash' ? '1' : v.attempts }))}
              />
              {STYLE_LABELS[style]}
            </label>
          ))}
        </div>
      </FieldGroup>

      <div className="form-row">
        <Field id="ascent-attempts" label="Bandymai" error={errors.attempts}>
          <input
            {...controlProps('ascent-attempts', errors.attempts)}
            type="number"
            min={1}
            max={500}
            step={1}
            value={values.attempts}
            disabled={values.style === 'flash'}
            onChange={(e) => set('attempts', e.target.value)}
          />
        </Field>
        <Field id="ascent-date" label="Data" error={errors.date}>
          <input
            {...controlProps('ascent-date', errors.date)}
            type="date"
            value={values.date}
            min={routeSetDate}
            max={lastDay}
            onChange={(e) => set('date', e.target.value)}
          />
        </Field>
      </div>

      <Field id="ascent-grade" label="Mano sudėtingumo vertinimas" error={errors.personalGrade}>
        <label className={styles.check} htmlFor="ascent-rate">
          <input id="ascent-rate" type="checkbox" checked={values.rateGrade} onChange={(e) => set('rateGrade', e.target.checked)} />
          Įvertinti pačiam
        </label>
        <div className={styles.range}>
          <input
            {...controlProps('ascent-grade', errors.personalGrade)}
            type="range"
            min={0}
            max={12}
            step={1}
            value={values.personalGrade}
            disabled={!values.rateGrade}
            aria-valuetext={`V${values.personalGrade}`}
            onChange={(e) => set('personalGrade', Number(e.target.value))}
          />
          <output htmlFor="ascent-grade" className="mono">
            {values.rateGrade ? `V${values.personalGrade}` : '—'}
          </output>
        </div>
      </Field>

      <Field id="ascent-comment" label="Pastabos (beta)" error={errors.comment} hint="Neprivaloma. Pvz. kaip įveikėte sunkiausią judesį">
        <textarea
          {...controlProps('ascent-comment', errors.comment, 'hint')}
          value={values.comment}
          onChange={(e) => set('comment', e.target.value)}
          maxLength={1000}
        />
      </Field>

      <FormActions onCancel={onCancel} pending={save.isPending} error={formError} submitLabel={ascent ? 'Išsaugoti' : 'Užregistruoti'} />
    </form>
  )
}
