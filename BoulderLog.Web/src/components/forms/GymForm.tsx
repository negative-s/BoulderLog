import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from '../../api/endpoints'
import type { Gym, GymInput } from '../../api/types'
import { Field, controlProps } from '../Field'
import { toast } from '../toast'
import { FormActions } from './FormActions'
import { isBlank, readApiError, type FieldErrors } from './formUtils'
import styles from './Form.module.css'

function validate(v: GymInput): FieldErrors {
  const e: FieldErrors = {}
  if (v.name.trim().length < 2) e.name = 'Pavadinimas turi būti bent 2 simbolių'
  if (v.city.trim().length < 2) e.city = 'Įrašykite miestą'
  if (v.address.trim().length < 5) e.address = 'Adresas turi būti bent 5 simbolių'
  if (v.imageUrl && !/^https?:\/\/\S+$/.test(v.imageUrl)) e.imageUrl = 'Įrašykite pilną adresą, pvz. https://…'
  return e
}

/** Create (no `gym`) or edit (with `gym`) a gym. Admin only; the API answers 403 otherwise. */
export function GymForm({ gym, onDone, onCancel }: { gym?: Gym; onDone: (saved: Gym) => void; onCancel?: () => void }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<GymInput>({
    name: gym?.name ?? '',
    city: gym?.city ?? '',
    address: gym?.address ?? '',
    description: gym?.description ?? '',
    openingHours: gym?.openingHours ?? '',
    imageUrl: gym?.imageUrl ?? '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()

  const save = useMutation({
    mutationFn: (input: GymInput) => (gym ? api.updateGym(gym.id, input) : api.createGym(input)),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['gyms'] })
      queryClient.setQueryData(['gym', saved.id], saved)
      toast.success(gym ? 'Salės informacija atnaujinta' : 'Salė pridėta')
      onDone(saved)
    },
    onError: (error) => {
      const { fields, message } = readApiError(error)
      setErrors(fields)
      setFormError(message)
      if (message) toast.error(message)
    },
  })

  const set = (key: keyof GymInput) => (event: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: event.target.value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    setFormError(undefined)
    if (Object.keys(found).length > 0) return
    const optional = (s: string | null) => (s && !isBlank(s) ? s.trim() : null)
    save.mutate({
      ...values,
      description: optional(values.description),
      openingHours: optional(values.openingHours),
      imageUrl: optional(values.imageUrl),
    })
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Field id="gym-name" label="Pavadinimas" error={errors.name}>
        <input {...controlProps('gym-name', errors.name)} type="text" value={values.name} onChange={set('name')} maxLength={100} />
      </Field>
      <div className="form-row">
        <Field id="gym-city" label="Miestas" error={errors.city}>
          <input {...controlProps('gym-city', errors.city)} type="text" value={values.city} onChange={set('city')} maxLength={60} />
        </Field>
        <Field id="gym-hours" label="Darbo laikas" error={errors.openingHours} hint="Pvz. I–V 7:00–23:00">
          <input
            {...controlProps('gym-hours', errors.openingHours, 'hint')}
            type="text"
            value={values.openingHours ?? ''}
            onChange={set('openingHours')}
            maxLength={200}
          />
        </Field>
      </div>
      <Field id="gym-address" label="Adresas" error={errors.address}>
        <input {...controlProps('gym-address', errors.address)} type="text" value={values.address} onChange={set('address')} maxLength={200} />
      </Field>
      <Field id="gym-image" label="Nuotraukos adresas" error={errors.imageUrl} hint="Neprivaloma. Be nuotraukos rodoma sienos iliustracija">
        <input
          {...controlProps('gym-image', errors.imageUrl, 'hint')}
          type="url"
          value={values.imageUrl ?? ''}
          onChange={set('imageUrl')}
          maxLength={500}
        />
      </Field>
      <Field id="gym-description" label="Aprašymas" error={errors.description}>
        <textarea
          {...controlProps('gym-description', errors.description)}
          value={values.description ?? ''}
          onChange={set('description')}
          maxLength={1000}
        />
      </Field>
      <FormActions onCancel={onCancel} pending={save.isPending} error={formError} submitLabel={gym ? 'Išsaugoti' : 'Pridėti salę'} />
    </form>
  )
}
