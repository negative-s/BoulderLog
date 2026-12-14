import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Field, controlProps } from '../components/Field'
import { FormActions } from '../components/forms/FormActions'
import { readApiError, type FieldErrors } from '../components/forms/formUtils'
import { toast } from '../components/toast'
import form from '../components/forms/Form.module.css'
import styles from './AuthPage.module.css'

/** Sign in. On success the user returns to the page they came from (?next=). */
export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const next = useSearchParams()[0].get('next') ?? '/'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const [pending, setPending] = useState(false)

  if (user && !pending) return <Navigate to={next} replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found: FieldErrors = {}
    if (!username.trim()) found.username = 'Įrašykite vartotojo vardą'
    if (!password) found.password = 'Įrašykite slaptažodį'
    setErrors(found)
    setFormError(undefined)
    if (Object.keys(found).length > 0) return

    setPending(true)
    try {
      await login(username.trim(), password)
      toast.success('Prisijungėte')
      navigate(next, { replace: true })
    } catch (error) {
      const { fields, message } = readApiError(error)
      setErrors(fields)
      setFormError(message === 'Invalid username or password.' ? 'Neteisingas vartotojo vardas arba slaptažodis' : message)
      setPending(false)
    }
  }

  return (
    <div className={`container page-enter ${styles.page}`}>
      <div className={styles.card}>
        <h1 className={styles.title}>Prisijungti</h1>
        <p className={styles.lead}>Prisijunkite, kad galėtumėte registruoti savo įveikimus</p>
        <form className={form.form} onSubmit={submit} noValidate>
          <Field id="login-username" label="Vartotojo vardas" error={errors.username}>
            <input
              {...controlProps('login-username', errors.username)}
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <Field id="login-password" label="Slaptažodis" error={errors.password}>
            <input
              {...controlProps('login-password', errors.password)}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <FormActions pending={pending} error={formError} submitLabel="Prisijungti" submitIcon={<LogIn size={18} strokeWidth={1.5} />} />
        </form>
        <p className={styles.switch}>
          Neturite paskyros? <Link to={`/register${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}>Registruotis</Link>
        </p>
      </div>
    </div>
  )
}
