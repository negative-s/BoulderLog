import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Footprints } from 'lucide-react'
import * as api from '../api/endpoints'
import type { Role, UserProfile } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { GradeTape } from '../components/GradeTape'
import { EmptyState, ErrorState, Skeleton, Spinner } from '../components/States'
import { dateOnly } from '../components/format'
import { STYLE_LABELS } from '../components/forms/AscentForm'
import page from './Page.module.css'
import styles from './ProfilePage.module.css'

const ROLE_LABELS: Record<Role, string> = { climber: 'Laipiotojas', setter: 'Trasų statytojas', admin: 'Administratorius' }

/**
 * A climber's profile: GET /api/users/{id}/profile combines the user, their ascents,
 * the routes and the gyms into one resource. /profile shows your own, /users/:id anyone's.
 * The API requires sign-in for it.
 */
export function ProfilePage() {
  const { user, ready } = useAuth()
  const location = useLocation()
  const params = useParams()
  const userId = params.userId ? Number(params.userId) : user?.id

  const profile = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => api.getProfile(userId!),
    enabled: ready && !!user && userId !== undefined,
  })

  if (!ready) return <div className={`container ${page.page}`}><Spinner label="Atkuriama sesija" /></div>
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />

  if (profile.isPending) {
    return (
      <div className={`container ${page.page}`} aria-busy="true">
        <Skeleton height={48} width="40%" />
        <div className={`stat-grid ${styles.statsLoading}`}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height={88} radius="var(--radius-lg)" />
          ))}
        </div>
      </div>
    )
  }
  if (profile.isError) return <div className={`container ${page.page}`}><ErrorState error={profile.error} /></div>

  const p = profile.data
  const own = p.userId === user.id

  return (
    <div className={`container page-enter ${page.page}`}>
      <div className={page.head}>
        <div className={page.titles}>
          <h1 className={page.title}>{own ? 'Mano profilis' : p.fullName}</h1>
          <p className={page.subtitle}>
            {own && `${p.fullName} · `}
            <span className="mono">@{p.username}</span> · {ROLE_LABELS[p.role]} · narys nuo{' '}
            <span className="mono">{dateOnly(p.memberSince)}</span>
          </p>
        </div>
      </div>

      <dl className="stat-grid">
        <Stat label="Iš viso įveikimų" value={p.stats.totalAscents} />
        <Stat label="Flash" value={p.stats.flashes} />
        <Stat label="Top" value={p.stats.tops} />
        <Stat label="Zonos" value={p.stats.zones} />
        <div className={styles.stat}>
          <dt>Sunkiausia įveikta</dt>
          <dd className={styles.statValue}>{p.stats.hardestGrade != null ? <GradeTape grade={p.stats.hardestGrade} size="lg" /> : '—'}</dd>
        </div>
        {p.role === 'climber' ? (
          <Stat label="Aplankytos salės" value={p.stats.gymsVisited} />
        ) : (
          <Stat label="Pastatytos trasos" value={p.stats.routesSet} />
        )}
      </dl>

      <div className={`profile-layout ${page.section}`}>
        <section aria-labelledby="dist-title">
          <h2 id="dist-title" className={`${page.sectionTitle} ${styles.sectionTitle}`}>
            Įveiktos trasos pagal sudėtingumą
          </h2>
          <GradeChart profile={p} />
        </section>

        <section aria-labelledby="recent-title">
          <h2 id="recent-title" className={`${page.sectionTitle} ${styles.sectionTitle}`}>
            Paskutiniai įveikimai
          </h2>
          {p.recentAscents.length === 0 ? (
            <EmptyState icon={Footprints} title="Įveikimų dar nėra" text={own ? 'Atsidarykite trasą salėje ir užregistruokite pirmą įveikimą' : undefined} />
          ) : (
            <ul className={styles.recent}>
              {p.recentAscents.map((a) => (
                <li key={a.ascentId} className={styles.recentItem}>
                  <GradeTape grade={a.grade} size="sm" />
                  <div className={styles.recentText}>
                    <Link to={`/gyms/${a.gymId}?route=${a.routeId}`}>{a.routeName}</Link>
                    <span className={styles.recentMeta}>
                      {a.gymName} · {STYLE_LABELS[a.style]}
                    </span>
                  </div>
                  <span className={`mono ${styles.recentDate}`}>{a.date}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.stat}>
      <dt>{label}</dt>
      <dd className={`mono ${styles.statValue}`}>{value}</dd>
    </div>
  )
}

/**
 * Horizontal bars from the hardest grade down to V0. Every bar is neutral except the
 * hardest grade, which gets the accent colour.
 */
function GradeChart({ profile }: { profile: UserProfile }) {
  const distribution = profile.stats.gradeDistribution
  const hardest = profile.stats.hardestGrade
  if (hardest == null) {
    return <EmptyState icon={Footprints} title="Įveiktų trasų dar nėra" text="Zonos į šią statistiką neįeina" />
  }
  const grades = Array.from({ length: hardest + 1 }, (_, i) => hardest - i)
  const max = Math.max(...Object.values(distribution))

  return (
    <figure className={styles.chart}>
      <ul className={styles.bars}>
        {grades.map((grade) => {
          const count = distribution[String(grade)] ?? 0
          return (
            <li key={grade} className={styles.barRow}>
              <span className={`mono ${styles.barLabel}`}>V{grade}</span>
              <span className={styles.barTrack}>
                <span
                  className={`${styles.bar}${grade === hardest ? ` ${styles.barHardest}` : ''}`}
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </span>
              <span className={`mono ${styles.barCount}`}>{count}</span>
            </li>
          )
        })}
      </ul>
      <figcaption className={styles.caption}>Flash ir top įveikimai. Zonos neskaičiuojamos</figcaption>
    </figure>
  )
}
