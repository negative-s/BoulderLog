import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '../../api/endpoints'
import type { Route, RouteInput } from '../../api/types'
import { Field, controlProps } from '../Field'
import { HOLD_COLOURS } from '../HoldIcon'
import { toast } from '../toast'
import { FormActions } from './FormActions'
import { isBlank, readApiError, today, type FieldErrors } from './formUtils'
import styles from './Form.module.css'

export const GRADES = Array.from({ length: 13 }, (_, grade) => grade)
const OTHER = '__other'

interface Values {
  name: string
  grade: string
  sector: string
  newSector: string
  holdColour: string
  newColour: string
  description: string
  setDate: string
  strippedDate: string
  isActive: boolean
}

function validate(v: Values): FieldErrors {
  const e: FieldErrors = {}
  if (v.name.trim().length < 2) e.name = 'Pavadinimas turi būti bent 2 simbolių'
  if (v.grade === '') e.grade = 'Pasirinkite sudėtingumą'
  const sector = v.sector === OTHER ? v.newSector : v.sector
  if (sector.trim().length < 2) e.sector = 'Pasirinkite arba įrašykite sektorių'
  const colour = v.holdColour === OTHER ? v.newColour : v.holdColour
  if (colour.trim().length < 2) e.holdColour = 'Pasirinkite arba įrašykite spalvą'
  if (!v.setDate) e.setDate = 'Nurodykite, kada trasa pastatyta'
  if (v.strippedDate && v.setDate && v.strippedDate < v.setDate) e.strippedDate = 'Negali būti ankstesnė už pastatymo datą'
  return e
}

/**
 * Create or edit a route. Setter/Admin only. No setterId is sent: the API records
 * whoever is signed in as the setter.
 */
export function RouteForm({
  gymId,
  route,
  onDone,
  onCancel,
}: {
  gymId: number
  route?: Route
  onDone: (saved: Route) => void
  onCancel?: () => void
}) {
  const queryClient = useQueryClient()

  // Sectors already used in this gym fill the sector select.
  const sectorsQuery = useQuery({
    queryKey: ['routes', gymId, { pageSize: 100 }],
    queryFn: () => api.getRoutes(gymId, { pageSize: 100 }),
  })
  const sectors = [...new Set((sectorsQuery.data?.items ?? []).map((r) => r.sector))].sort()
  if (route && !sectors.includes(route.sector)) sectors.push(route.sector)

  const knownColour = !route || route.holdColour in HOLD_COLOURS
  const [values, setValues] = useState<Values>({
    name: route?.name ?? '',
    grade: route ? String(route.grade) : '',
    sector: route?.sector ?? '',
    newSector: '',
    holdColour: knownColour ? (route?.holdColour ?? '') : OTHER,
    newColour: knownColour ? '' : (route?.holdColour ?? ''),
    description: route?.description ?? '',
    setDate: route?.setDate ?? today(),
    strippedDate: route?.strippedDate ?? '',
    isActive: route?.isActive ?? true,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()

  const save = useMutation({
    mutationFn: (input: RouteInput) => (route ? api.updateRoute(gymId, route.id, input) : api.createRoute(gymId, input)),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['routes', gymId] })
      await queryClient.invalidateQueries({ queryKey: ['gym', gymId] })
      await queryClient.invalidateQueries({ queryKey: ['gyms'] }) // route counts on the gym cards
      queryClient.setQueryData(['route', gymId, saved.id], saved)
      toast.success(route ? 'Trasa atnaujinta' : 'Trasa pridėta')
      onDone(saved)
    },
    onError: (error) => {
      const { fields, message } = readApiError(error)
      setErrors(fields)
      setFormError(message)
      if (message) toast.error(message)
    },
  })

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((v) => ({ ...v, [key]: value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    setFormError(undefined)
    if (Object.keys(found).length > 0) return
    save.mutate({
      name: values.name.trim(),
      grade: Number(values.grade),
      sector: (values.sector === OTHER ? values.newSector : values.sector).trim(),
      holdColour: (values.holdColour === OTHER ? values.newColour : values.holdColour).trim().toLowerCase(),
      description: isBlank(values.description) ? null : values.description.trim(),
      setDate: values.setDate,
      strippedDate: values.strippedDate || null,
      isActive: values.isActive,
    })
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field id="route-name" label="Pavadinimas" error={errors.name}>
        <input
          {...controlProps('route-name', errors.name)}
          type="text"
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
          maxLength={100}
        />
      </Field>

      <div className="form-row">
        <Field id="route-grade" label="Sudėtingumas" error={errors.grade}>
          <select {...controlProps('route-grade', errors.grade)} value={values.grade} onChange={(e) => set('grade', e.target.value)}>
            <option value="">Pasirinkite</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                V{g}
              </option>
            ))}
          </select>
        </Field>
        <Field id="route-sector" label="Sektorius" error={errors.sector}>
          <select {...controlProps('route-sector', errors.sector)} value={values.sector} onChange={(e) => set('sector', e.target.value)}>
            <option value="">Pasirinkite</option>
            {sectors.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value={OTHER}>Naujas sektorius…</option>
          </select>
        </Field>
      </div>
      {values.sector === OTHER && (
        <Field id="route-new-sector" label="Naujo sektoriaus pavadinimas" error={errors.sector}>
          <input
            {...controlProps('route-new-sector', errors.sector)}
            type="text"
            value={values.newSector}
            onChange={(e) => set('newSector', e.target.value)}
            maxLength={60}
          />
        </Field>
      )}

      <Field id="route-colour" label="Gumbų spalva" error={errors.holdColour}>
        <select
          {...controlProps('route-colour', errors.holdColour)}
          value={values.holdColour}
          onChange={(e) => set('holdColour', e.target.value)}
        >
          <option value="">Pasirinkite</option>
          {Object.entries(HOLD_COLOURS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
          <option value={OTHER}>Kita…</option>
        </select>
      </Field>
      {values.holdColour === OTHER && (
        <Field id="route-new-colour" label="Spalva (angliškai, pvz. teal)" error={errors.holdColour}>
          <input
            {...controlProps('route-new-colour', errors.holdColour)}
            type="text"
            value={values.newColour}
            onChange={(e) => set('newColour', e.target.value)}
            maxLength={30}
          />
        </Field>
      )}

      <div className="form-row">
        <Field id="route-set" label="Pastatyta" error={errors.setDate}>
          <input
            {...controlProps('route-set', errors.setDate)}
            type="date"
            value={values.setDate}
            onChange={(e) => set('setDate', e.target.value)}
          />
        </Field>
        <Field id="route-stripped" label="Nuimta" error={errors.strippedDate} hint="Neprivaloma">
          <input
            {...controlProps('route-stripped', errors.strippedDate, 'hint')}
            type="date"
            value={values.strippedDate}
            min={values.setDate || undefined}
            onChange={(e) => set('strippedDate', e.target.value)}
          />
        </Field>
      </div>

      <Field id="route-description" label="Aprašymas" error={errors.description}>
        <textarea
          {...controlProps('route-description', errors.description)}
          value={values.description}
          onChange={(e) => set('description', e.target.value)}
          maxLength={1000}
        />
      </Field>

      <label className={styles.check} htmlFor="route-active">
        <input id="route-active" type="checkbox" checked={values.isActive} onChange={(e) => set('isActive', e.target.checked)} />
        Trasa kabo ant sienos (aktyvi)
      </label>

      <FormActions onCancel={onCancel} pending={save.isPending} error={formError} submitLabel={route ? 'Išsaugoti' : 'Pridėti trasą'} />
    </form>
  )
}
