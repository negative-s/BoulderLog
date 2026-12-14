import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Clock, MapPin, Pencil, Plus, Route as RouteIcon, Trash2 } from 'lucide-react'
import * as api from '../api/endpoints'
import type { RouteQuery } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { ConfirmModal } from '../components/ConfirmModal'
import { GradeTape } from '../components/GradeTape'
import { GymImage } from '../components/GymImage'
import { HOLD_COLOURS, HoldIcon, holdColourLabel } from '../components/HoldIcon'
import { Modal } from '../components/Modal'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorState, Skeleton, SkeletonCards } from '../components/States'
import { placeLine, plural } from '../components/format'
import { GymForm } from '../components/forms/GymForm'
import { GRADES, RouteForm } from '../components/forms/RouteForm'
import { toast } from '../components/toast'
import { RouteDetailModal } from './RouteDetailModal'
import page from './Page.module.css'
import styles from './GymDetailPage.module.css'

const PAGE_SIZE = 10
const ICON = { size: 18, strokeWidth: 1.5, 'aria-hidden': true } as const

/** One gym and its routes. Filters and the open route (?route=) live in the URL. */
export function GymDetailPage() {
  const gymId = Number(useParams().gymId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { canManageGyms, canCreateRoute } = useAuth()
  const [params, setParams] = useSearchParams()
  const [modal, setModal] = useState<'edit' | 'delete' | 'newRoute' | null>(null)

  const filters: RouteQuery = {
    minGrade: params.has('minGrade') ? Number(params.get('minGrade')) : undefined,
    maxGrade: params.has('maxGrade') ? Number(params.get('maxGrade')) : undefined,
    sector: params.get('sector') ?? undefined,
    holdColour: params.get('holdColour') ?? undefined,
    isActive: params.get('active') === 'true' ? true : undefined,
  }
  const pageNumber = Number(params.get('page') ?? 1)
  const openRouteId = params.has('route') ? Number(params.get('route')) : null

  const gym = useQuery({ queryKey: ['gym', gymId], queryFn: () => api.getGym(gymId) })
  const routeQuery = { ...filters, page: pageNumber, pageSize: PAGE_SIZE }
  const routes = useQuery({ queryKey: ['routes', gymId, routeQuery], queryFn: () => api.getRoutes(gymId, routeQuery), enabled: gym.isSuccess })
  // All of the gym's routes (up to 100) give the sector and colour filter options.
  const allRoutes = useQuery({ queryKey: ['routes', gymId, { pageSize: 100 }], queryFn: () => api.getRoutes(gymId, { pageSize: 100 }), enabled: gym.isSuccess })
  const sectors = [...new Set((allRoutes.data?.items ?? []).map((r) => r.sector))].sort()
  const colours = [...new Set([...Object.keys(HOLD_COLOURS), ...(allRoutes.data?.items ?? []).map((r) => r.holdColour)])]

  const setParam = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page' && key !== 'route') next.delete('page')
    setParams(next, { replace: key !== 'route' && key !== 'page' })
  }

  // After deleting the last route on a later page, that page is empty: go back to the last real page.
  const lastPage = Math.max(routes.data?.totalPages ?? 1, 1)
  useEffect(() => {
    if (routes.data && pageNumber > lastPage) {
      setParams((current) => {
        const next = new URLSearchParams(current)
        next.set('page', String(lastPage))
        return next
      }, { replace: true })
    }
  }, [routes.data, pageNumber, lastPage, setParams])

  if (gym.isPending) {
    return (
      <div className={`container ${page.page}`} aria-busy="true">
        <div className="split">
          <Skeleton height={280} radius="var(--radius-lg)" />
          <div className={styles.info}>
            <Skeleton height={40} width="60%" />
            <Skeleton height={20} width="80%" />
            <Skeleton height={64} />
          </div>
        </div>
      </div>
    )
  }

  if (gym.isError) {
    return (
      <div className={`container ${page.page}`}>
        <ErrorState error={gym.error} />
        <p className={styles.back}>
          <Link to="/">Grįžti į salių sąrašą</Link>
        </p>
      </div>
    )
  }

  const g = gym.data

  return (
    <div className={`container page-enter ${page.page}`}>
      <nav className={page.crumbs} aria-label="Kelias">
        <Link to="/">Salės</Link>
        <ChevronRight size={16} strokeWidth={1.5} aria-hidden />
        <span aria-current="page">{g.name}</span>
      </nav>

      <section className="split" aria-labelledby="gym-title">
        <GymImage gym={g} className={styles.image} />
        <div className={styles.info}>
          <h1 id="gym-title" className={page.title}>
            {g.name}
          </h1>
          <ul className={styles.facts}>
            <li>
              <MapPin {...ICON} />
              {placeLine(g)}
            </li>
            {g.openingHours && (
              <li>
                <Clock {...ICON} />
                {g.openingHours}
              </li>
            )}
            <li>
              <RouteIcon {...ICON} />
              <span>
                <span className="mono">{g.routeCount}</span> {plural(g.routeCount, 'trasa', 'trasos', 'trasų')}
              </span>
            </li>
          </ul>
          {g.description && <p className={styles.description}>{g.description}</p>}
          {canManageGyms && (
            <div className={page.actions}>
              <button type="button" className="btn btn-secondary" onClick={() => setModal('edit')}>
                <Pencil {...ICON} />
                Redaguoti salę
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setModal('delete')}>
                <Trash2 {...ICON} />
                Ištrinti
              </button>
            </div>
          )}
        </div>
      </section>

      <section className={page.section} aria-labelledby="routes-title">
        <div className={page.sectionHead}>
          <h2 id="routes-title" className={page.sectionTitle}>
            Trasos
          </h2>
          {canCreateRoute && (
            <button type="button" className="btn btn-primary" onClick={() => setModal('newRoute')}>
              <Plus {...ICON} />
              Nauja trasa
            </button>
          )}
        </div>

        <form className={`filter-bar ${page.filters}`} role="search" aria-label="Trasų filtrai" onSubmit={(e) => e.preventDefault()}>
          <div className={`${page.filter} ${styles.field}`}>
            <label htmlFor="f-min">Nuo</label>
            <select id="f-min" value={filters.minGrade ?? ''} onChange={(e) => setParam('minGrade', e.target.value)}>
              <option value="">V0</option>
              {GRADES.map((n) => (
                <option key={n} value={n}>
                  V{n}
                </option>
              ))}
            </select>
          </div>
          <div className={`${page.filter} ${styles.field}`}>
            <label htmlFor="f-max">Iki</label>
            <select id="f-max" value={filters.maxGrade ?? ''} onChange={(e) => setParam('maxGrade', e.target.value)}>
              <option value="">V12</option>
              {GRADES.map((n) => (
                <option key={n} value={n}>
                  V{n}
                </option>
              ))}
            </select>
          </div>
          <div className={`${page.filter} ${styles.field}`}>
            <label htmlFor="f-sector">Sektorius</label>
            <select id="f-sector" value={filters.sector ?? ''} onChange={(e) => setParam('sector', e.target.value)}>
              <option value="">Visi</option>
              {sectors.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className={`${page.filter} ${styles.field}`}>
            <label htmlFor="f-colour">Gumbų spalva</label>
            <select id="f-colour" value={filters.holdColour ?? ''} onChange={(e) => setParam('holdColour', e.target.value)}>
              <option value="">Visos</option>
              {colours.map((c) => (
                <option key={c} value={c}>
                  {holdColourLabel(c)}
                </option>
              ))}
            </select>
          </div>
          <label className={styles.check} htmlFor="f-active">
            <input
              id="f-active"
              type="checkbox"
              checked={filters.isActive === true}
              onChange={(e) => setParam('active', e.target.checked ? 'true' : undefined)}
            />
            Tik kabančios
          </label>
        </form>

        {routes.isPending ? (
          <SkeletonCards count={4} height={88} />
        ) : routes.isError ? (
          <ErrorState error={routes.error} onRetry={() => routes.refetch()} />
        ) : routes.data.items.length === 0 ? (
          <EmptyState
            icon={RouteIcon}
            title="Trasų nerasta"
            text={g.routeCount > 0 ? 'Pakeiskite filtrus, kad pamatytumėte daugiau trasų' : 'Šioje salėje dar nėra trasų'}
          />
        ) : (
          <>
            <ul className="route-grid">
              {routes.data.items.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className={`card-link ${styles.route}`}
                    onClick={() => setParam('route', String(r.id))}
                    aria-label={`${r.name}, V${r.grade}, ${r.sector}`}
                  >
                    <HoldIcon colour={r.holdColour} size={48} />
                    <span className={styles.routeText}>
                      <span className={styles.routeName}>{r.name}</span>
                      <span className={styles.routeMeta}>
                        {r.sector} · {r.setterName}
                        {!r.isActive && <span className={styles.stripped}>nuimta</span>}
                      </span>
                    </span>
                    <span className={styles.routeSide}>
                      <GradeTape grade={r.grade} />
                      <span className={styles.ascents}>
                        <span className="mono">{r.ascentCount}</span> {plural(r.ascentCount, 'įveikimas', 'įveikimai', 'įveikimų')}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={routes.data.page} totalPages={routes.data.totalPages} onChange={(n) => setParam('page', String(n))} />
          </>
        )}
      </section>

      {openRouteId !== null && (
        <RouteDetailModal gymId={gymId} routeId={openRouteId} onClose={() => setParam('route', undefined)} />
      )}

      {modal === 'edit' && (
        <Modal title="Redaguoti salę" onClose={() => setModal(null)}>
          {(close) => <GymForm gym={g} onDone={close} onCancel={close} />}
        </Modal>
      )}

      {modal === 'newRoute' && (
        <Modal title="Nauja trasa" onClose={() => setModal(null)}>
          {(close) => <RouteForm gymId={gymId} onDone={close} onCancel={close} />}
        </Modal>
      )}

      {modal === 'delete' && (
        <ConfirmModal
          title="Ištrinti salę"
          message={`Salė „${g.name}“ bus ištrinta kartu su visomis jos trasomis ir įveikimais. To atšaukti nebus galima.`}
          onClose={() => setModal(null)}
          onConfirm={async () => {
            await api.deleteGym(gymId)
            queryClient.removeQueries({ queryKey: ['gym', gymId] })
            await queryClient.invalidateQueries({ queryKey: ['gyms'] })
            toast.success('Salė ištrinta')
            navigate('/')
          }}
        />
      )}
    </div>
  )
}
