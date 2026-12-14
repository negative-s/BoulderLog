import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import type { RegisterInput } from '../api/types'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Field, controlProps } from '../components/Field'
import { FormActions } from '../components/forms/FormActions'
import { readApiError, type FieldErrors } from '../components/forms/formUtils'
import { toast } from '../components/toast'
import form from '../components/forms/Form.module.css'
import styles from './AuthPage.module.css'

/** Create an account (always a climber), then sign in straight away. */
export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const next = useSearchParams()[0].get('next') ?? '/'
  const [values, setValues] = useState<RegisterInput & { confirm: string }>({
    username: '',
    email: '',
    fullName: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const [pending, setPending] = useState(false)

  if (user && !pending) return <Navigate to={next} replace />

  const set = (key: keyof typeof values) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value }))

  const validate = (): FieldErrors => {
    const e: FieldErrors = {}
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(values.username.trim())) e.username = '3–50 simbolių: raidės, skaičiai, taškas, _ ir -'
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) e.email = 'Įrašykite el. pašto adresą'
    if (values.fullName.trim().length < 2) e.fullName = 'Įrašykite vardą ir pavardę'
    const bytes = new TextEncoder().encode(values.password).length
    if (values.password.length < 8) e.password = 'Bent 8 simboliai'
    else if (bytes > 72) e.password = 'Per ilgas: daugiausia 72 baitai (ą, č ir kt. užima 2)'
    if (values.confirm !== values.password) e.confirm = 'Slaptažodžiai nesutampa'
    return e
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    setFormError(undefined)
    if (Object.keys(found).length > 0) return

    setPending(true)
    try {
      await register({
        username: values.username.trim(),
        email: values.email.trim(),
        fullName: values.fullName.trim(),
        password: values.password,
      })
      toast.success('Paskyra sukurta')
      navigate(next, { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ username: 'Šis vartotojo vardas jau užimtas' })
      } else {
        const { fields, message } = readApiError(error)
        setErrors(fields)
        setFormError(message)
      }
      setPending(false)
    }
  }

  return (
    <div className={`container page-enter ${styles.page}`}>
      <div className={styles.card}>
        <h1 className={styles.title}>Registruotis</h1>
        <p className={styles.lead}>Nauja paskyra sukuriama laipiotojo teisėmis</p>
        <form className={form.form} onSubmit={submit} noValidate>
          <Field id="reg-username" label="Vartotojo vardas" error={errors.username} hint="Pvz. jonas.k">
            <input
              {...controlProps('reg-username', errors.username, 'hint')}
              type="text"
              autoComplete="username"
              value={values.username}
              onChange={set('username')}
              maxLength={50}
            />
          </Field>
          <Field id="reg-name" label="Vardas ir pavardė" error={errors.fullName}>
            <input {...controlProps('reg-name', errors.fullName)} type="text" autoComplete="name" value={values.fullName} onChange={set('fullName')} maxLength={100} />
          </Field>
          <Field id="reg-email" label="El. paštas" error={errors.email}>
            <input {...controlProps('reg-email', errors.email)} type="email" autoComplete="email" value={values.email} onChange={set('email')} maxLength={200} />
          </Field>
          <div className="form-row">
            <Field id="reg-password" label="Slaptažodis" error={errors.password}>
              <input
                {...controlProps('reg-password', errors.password)}
                type="password"
                autoComplete="new-password"
                value={values.password}
                onChange={set('password')}
              />
            </Field>
            <Field id="reg-confirm" label="Pakartokite slaptažodį" error={errors.confirm}>
              <input
                {...controlProps('reg-confirm', errors.confirm)}
                type="password"
                autoComplete="new-password"
                value={values.confirm}
                onChange={set('confirm')}
              />
            </Field>
          </div>
          <FormActions pending={pending} error={formError} submitLabel="Sukurti paskyrą" submitIcon={<UserPlus size={18} strokeWidth={1.5} />} />
        </form>
        <p className={styles.switch}>
          Jau turite paskyrą? <Link to="/login">Prisijungti</Link>
        </p>
      </div>
    </div>
  )
}
