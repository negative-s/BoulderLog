import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Footprints, Pencil, Plus, Trash2, User } from 'lucide-react'
import * as api from '../api/endpoints'
import type { Ascent, AscentStyle } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { ConfirmModal } from '../components/ConfirmModal'
import { GradeTape } from '../components/GradeTape'
import { HoldIcon, holdColourLabel } from '../components/HoldIcon'
import { Modal } from '../components/Modal'
import { Pagination } from '../components/Pagination'
import { EmptyState, ErrorState, Skeleton, Spinner } from '../components/States'
import { plural } from '../components/format'
import { AscentForm, STYLE_LABELS } from '../components/forms/AscentForm'
import { RouteForm } from '../components/forms/RouteForm'
import { toast } from '../components/toast'
import styles from './RouteDetailModal.module.css'

const ICON = { size: 18, strokeWidth: 1.5, 'aria-hidden': true } as const
const PAGE_SIZE = 8

type Sub =
  | { kind: 'editRoute' }
  | { kind: 'deleteRoute' }
  | { kind: 'newAscent' }
  | { kind: 'editAscent'; ascent: Ascent }
  | { kind: 'deleteAscent'; ascent: Ascent }

/**
 * The "modal with meaningful information": one route with its facts and the ascents
 * climbers logged on it, filterable by style. Edit/delete controls appear only where
 * the signed-in user may use them; the API enforces the same rules.
 */
export function RouteDetailModal({ gymId, routeId, onClose }: { gymId: number; routeId: number; onClose: () => void }) {
  const { user, canEditRoute, canEditAscent } = useAuth()
  const queryClient = useQueryClient()
  const location = useLocation()
  const [style, setStyle] = useState<AscentStyle | ''>('')
  const [ascentPage, setAscentPage] = useState(1)
  const [sub, setSub] = useState<Sub | null>(null)

  const route = useQuery({ queryKey: ['route', gymId, routeId], queryFn: () => api.getRoute(gymId, routeId) })
  const ascentQuery = { style: style || undefined, page: ascentPage, pageSize: PAGE_SIZE }
  const ascents = useQuery({
    queryKey: ['ascents', gymId, routeId, ascentQuery],
    queryFn: () => api.getAscents(gymId, routeId, ascentQuery),
    enabled: route.isSuccess,
  })

  const r = route.data

  return (
    <Modal title={r?.name ?? 'Trasa'} onClose={onClose} wide>
      {route.isPending ? (
        <div className={styles.loading} aria-busy="true">
          <Skeleton height={64} />
          <Skeleton height={120} />
        </div>
      ) : route.isError ? (
        <ErrorState error={route.error} />
      ) : (
        r && (
          <>
            <div className={styles.summary}>
              <HoldIcon colour={r.holdColour} size={72} />
              <div className={styles.headline}>
                <GradeTape grade={r.grade} size="lg" />
                <p className={styles.status}>
                  {r.isActive ? 'Kabo ant sienos' : `Nuimta${r.strippedDate ? ` ${r.strippedDate}` : ''}`}
                </p>
              </div>
              {canEditRoute(r) && (
                <div className={styles.routeActions}>
                  <button type="button" className="btn btn-secondary" onClick={() => setSub({ kind: 'editRoute' })}>
                    <Pencil {...ICON} />
                    Redaguoti
                  </button>
                  <button type="button" className="btn-icon danger" onClick={() => setSub({ kind: 'deleteRoute' })} aria-label="Ištrinti trasą">
                    <Trash2 {...ICON} />
                  </button>
                </div>
              )}
            </div>

            <dl className={styles.facts}>
              <div>
                <dt>Sektorius</dt>
                <dd>{r.sector}</dd>
              </div>
              <div>
                <dt>Gumbai</dt>
                <dd>{holdColourLabel(r.holdColour)}</dd>
              </div>
              <div>
                <dt>Pastatė</dt>
                <dd>{r.setterName}</dd>
              </div>
              <div>
                <dt>Pastatyta</dt>
                <dd className="mono">{r.setDate}</dd>
              </div>
            </dl>
            {r.description && <p className={styles.description}>{r.description}</p>}

            <section className={styles.ascents} aria-labelledby="ascents-title">
              <div className={styles.ascentsHead}>
                <h3 id="ascents-title" className={styles.ascentsTitle}>
                  Įveikimai <span className={styles.count}>{r.ascentCount}</span>
                </h3>
                {user ? (
                  <button type="button" className="btn btn-primary" onClick={() => setSub({ kind: 'newAscent' })}>
                    <Plus {...ICON} />
                    Užregistruoti įveikimą
                  </button>
                ) : (
                  <Link to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}>
                    Prisijunkite, kad užregistruotumėte įveikimą
                  </Link>
                )}
              </div>

              <fieldset className={styles.styleFilter}>
                <legend className="visually-hidden">Rodyti stilių</legend>
                {(['', 'flash', 'top', 'zone'] as const).map((s) => (
                  <label key={s || 'all'} className={styles.chip}>
                    <input
                      type="radio"
                      name="ascent-style-filter"
                      checked={style === s}
                      onChange={() => {
                        setStyle(s)
                        setAscentPage(1)
                      }}
                    />
                    {s ? STYLE_LABELS[s] : 'Visi'}
                  </label>
                ))}
              </fieldset>

              {ascents.isPending ? (
                <Spinner />
              ) : ascents.isError ? (
                <ErrorState error={ascents.error} onRetry={() => ascents.refetch()} />
              ) : ascents.data.items.length === 0 ? (
                <EmptyState
                  icon={Footprints}
                  title={style ? 'Tokio stiliaus įveikimų nėra' : 'Šios trasos dar niekas neužregistravo'}
                  text={style ? undefined : 'Būkite pirmas'}
                />
              ) : (
                <>
                  <ul className={styles.list}>
                    {ascents.data.items.map((a) => (
                      <li key={a.id} className={styles.ascent}>
                        <span className={`${styles.style}${a.style === 'flash' ? ` ${styles.flash}` : ''}`}>{STYLE_LABELS[a.style]}</span>
                        <div className={styles.ascentText}>
                          <p className={styles.ascentLine}>
                            <Link to={`/users/${a.userId}`} className={styles.climber}>
                              <User size={16} strokeWidth={1.5} aria-hidden />
                              {a.userName}
                            </Link>
                            <span className={styles.meta}>
                              <CalendarDays size={16} strokeWidth={1.5} aria-hidden />
                              <span className="mono">{a.date}</span>
                            </span>
                            <span className={styles.meta}>
                              <span className="mono">{a.attempts}</span> {plural(a.attempts, 'bandymas', 'bandymai', 'bandymų')}
                            </span>
                            {a.personalGrade != null && (
                              <span className={styles.meta}>
                                vertina <GradeTape grade={a.personalGrade} size="sm" />
                              </span>
                            )}
                          </p>
                          {a.comment && <p className={styles.comment}>{a.comment}</p>}
                        </div>
                        {canEditAscent(a) && (
                          <div className={styles.ascentActions}>
                            <button
                              type="button"
                              className="btn-icon"
                              onClick={() => setSub({ kind: 'editAscent', ascent: a })}
                              aria-label={`Redaguoti ${a.userName} įveikimą`}
                            >
                              <Pencil {...ICON} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon danger"
                              onClick={() => setSub({ kind: 'deleteAscent', ascent: a })}
                              aria-label={`Ištrinti ${a.userName} įveikimą`}
                            >
                              <Trash2 {...ICON} />
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                  <Pagination page={ascents.data.page} totalPages={ascents.data.totalPages} onChange={setAscentPage} />
                </>
              )}
            </section>

            {sub?.kind === 'editRoute' && (
              <Modal title="Redaguoti trasą" onClose={() => setSub(null)}>
                {(close) => <RouteForm gymId={gymId} route={r} onDone={close} onCancel={close} />}
              </Modal>
            )}

            {sub?.kind === 'deleteRoute' && (
              <ConfirmModal
                title="Ištrinti trasą"
                message={`Trasa „${r.name}“ bus ištrinta. Jei ją jau įveikė kiti laipiotojai, API trynimą atmes: tada pažymėkite trasą kaip nuimtą.`}
                onClose={() => setSub(null)}
                onConfirm={async () => {
                  await api.deleteRoute(gymId, routeId)
                  await Promise.all([
                    queryClient.invalidateQueries({ queryKey: ['routes', gymId] }),
                    queryClient.invalidateQueries({ queryKey: ['gym', gymId] }),
                    queryClient.invalidateQueries({ queryKey: ['gyms'] }),
                    queryClient.invalidateQueries({ queryKey: ['profile'] }), // its ascents are gone too
                  ])
                  toast.success('Trasa ištrinta')
                  onClose()
                }}
              />
            )}

            {sub?.kind === 'newAscent' && (
              <Modal title="Užregistruoti įveikimą" onClose={() => setSub(null)}>
                {(close) => (
                  <AscentForm gymId={gymId} routeId={routeId} routeGrade={r.grade} routeSetDate={r.setDate} routeStrippedDate={r.strippedDate} onDone={close} onCancel={close} />
                )}
              </Modal>
            )}

            {sub?.kind === 'editAscent' && (
              <EditAscentModal gymId={gymId} routeId={routeId} ascentId={sub.ascent.id} routeGrade={r.grade} routeSetDate={r.setDate} routeStrippedDate={r.strippedDate} onClose={() => setSub(null)} />
            )}

            {sub?.kind === 'deleteAscent' && (
              <ConfirmModal
                title="Ištrinti įveikimą"
                message={`${sub.ascent.userName} įveikimas (${sub.ascent.date}) bus ištrintas.`}
                onClose={() => setSub(null)}
                onConfirm={async () => {
                  await api.deleteAscent(gymId, routeId, sub.ascent.id)
                  setAscentPage(1) // the current page may now be empty
                  await Promise.all([
                    queryClient.invalidateQueries({ queryKey: ['ascents', gymId, routeId] }),
                    queryClient.invalidateQueries({ queryKey: ['route', gymId, routeId] }),
                    queryClient.invalidateQueries({ queryKey: ['routes', gymId] }),
                    queryClient.invalidateQueries({ queryKey: ['profile'] }),
                  ])
                  toast.success('Įveikimas ištrintas')
                }}
              />
            )}
          </>
        )
      )}
    </Modal>
  )
}

/** Loads the latest version of one ascent (GET .../ascents/{id}) before editing it. */
function EditAscentModal({
  gymId,
  routeId,
  ascentId,
  routeGrade,
  routeSetDate,
  routeStrippedDate,
  onClose,
}: {
  gymId: number
  routeId: number
  ascentId: number
  routeGrade: number
  routeSetDate: string
  routeStrippedDate: string | null
  onClose: () => void
}) {
  const ascent = useQuery({ queryKey: ['ascent', gymId, routeId, ascentId], queryFn: () => api.getAscent(gymId, routeId, ascentId) })
  return (
    <Modal title="Redaguoti įveikimą" onClose={onClose}>
      {(close) =>
        ascent.isPending ? (
          <Spinner />
        ) : ascent.isError ? (
          <ErrorState error={ascent.error} />
        ) : (
          <AscentForm
            gymId={gymId}
            routeId={routeId}
            routeGrade={routeGrade}
            routeSetDate={routeSetDate}
            routeStrippedDate={routeStrippedDate}
            ascent={ascent.data}
            onDone={close}
            onCancel={close}
          />
        )
      }
    </Modal>
  )
}
