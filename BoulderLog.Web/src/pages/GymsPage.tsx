import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MapPin, MountainSnow, Plus } from 'lucide-react'
import * as api from '../api/endpoints'
import { useAuth } from '../auth/AuthContext'
import { GymImage } from '../components/GymImage'
import { Modal } from '../components/Modal'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorState, SkeletonCards } from '../components/States'
import { GymForm } from '../components/forms/GymForm'
import { placeLine, plural } from '../components/format'
import page from './Page.module.css'
import styles from './GymsPage.module.css'

const PAGE_SIZE = 9

/** Gym list with city/name filters and pagination. Filters live in the URL, so they survive a reload. */
export function GymsPage() {
  const { canManageGyms } = useAuth()
  const [params, setParams] = useSearchParams()
  const city = params.get('city') ?? ''
  const name = params.get('name') ?? ''
  const pageNumber = Number(params.get('page') ?? 1)
  const [creating, setCreating] = useState(false)

  // Typed filter text reaches the URL (and the API) 300ms after the last key press.
  const [cityInput, setCityInput] = useState(city)
  const [nameInput, setNameInput] = useState(name)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (cityInput === city && nameInput === name) return
      const next = new URLSearchParams()
      if (cityInput.trim()) next.set('city', cityInput.trim())
      if (nameInput.trim()) next.set('name', nameInput.trim())
      setParams(next, { replace: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [cityInput, nameInput, city, name, setParams])

  const query = { city, name, page: pageNumber, pageSize: PAGE_SIZE }
  const gyms = useQuery({ queryKey: ['gyms', query], queryFn: () => api.getGyms(query) })

  const goToPage = (n: number) => {
    const next = new URLSearchParams(params)
    next.set('page', String(n))
    setParams(next)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className={`container page-enter ${page.page}`}>
      <div className={page.head}>
        <div className={page.titles}>
          <h1 className={page.title}>Laipiojimo salės</h1>
          <p className={page.subtitle}>Pasirinkite salę ir pažiūrėkite, kokios trasos joje kabo dabar</p>
        </div>
        {canManageGyms && (
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus size={18} strokeWidth={1.5} aria-hidden />
            Nauja salė
          </button>
        )}
      </div>

      <form className={`filter-bar ${page.filters}`} role="search" onSubmit={(e) => e.preventDefault()}>
        <div className={`${page.filter} ${styles.field}`}>
          <label htmlFor="filter-city">Miestas</label>
          <input id="filter-city" type="search" value={cityInput} onChange={(e) => setCityInput(e.target.value)} placeholder="Vilnius" />
        </div>
        <div className={`${page.filter} ${styles.field}`}>
          <label htmlFor="filter-name">Pavadinimas</label>
          <input id="filter-name" type="search" value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="Salės pavadinimas" />
        </div>
      </form>

      {gyms.isPending ? (
        <SkeletonCards count={6} height={320} />
      ) : gyms.isError ? (
        <ErrorState error={gyms.error} onRetry={() => gyms.refetch()} />
      ) : gyms.data.items.length === 0 ? (
        <EmptyState
          icon={MountainSnow}
          title="Salių nerasta"
          text={city || name ? 'Pabandykite kitą miestą arba pavadinimą' : 'Kol kas nėra nė vienos salės'}
        />
      ) : (
        <>
          <p className={styles.total}>
            Rasta salių: <span className="mono">{gyms.data.totalItems}</span>
          </p>
          <ul className="card-grid">
            {gyms.data.items.map((gym) => (
              <li key={gym.id}>
                <Link to={`/gyms/${gym.id}`} className={`card-link ${styles.card}`}>
                  <GymImage gym={gym} className={styles.image} />
                  <div className={styles.body}>
                    <h2 className={styles.name}>{gym.name}</h2>
                    <p className={styles.place}>
                      <MapPin size={16} strokeWidth={1.5} aria-hidden />
                      {placeLine(gym)}
                    </p>
                    <p className={styles.routes}>
                      <span className="mono">{gym.routeCount}</span> {plural(gym.routeCount, 'trasa', 'trasos', 'trasų')}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={gyms.data.page} totalPages={gyms.data.totalPages} onChange={goToPage} />
        </>
      )}

      {creating && (
        <Modal title="Nauja salė" onClose={() => setCreating(false)}>
          {(close) => <GymForm onDone={close} onCancel={close} />}
        </Modal>
      )}
    </div>
  )
}
