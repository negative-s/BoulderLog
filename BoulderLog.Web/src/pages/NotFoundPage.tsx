import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '../components/States'
import page from './Page.module.css'

export function NotFoundPage() {
  return (
    <div className={`container ${page.page}`}>
      <EmptyState
        icon={Compass}
        title="Puslapis nerastas"
        text="Gal trasa jau nuimta, o gal nuoroda neteisinga"
        action={
          <Link to="/" className="btn btn-secondary">
            Į salių sąrašą
          </Link>
        }
      />
    </div>
  )
}
