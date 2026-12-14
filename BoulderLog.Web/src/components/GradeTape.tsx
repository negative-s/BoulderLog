import styles from './GradeTape.module.css'

/** A V-grade shown the way setters label routes: a strip of masking tape with the grade in marker. */
export function GradeTape({ grade, size = 'md' }: { grade: number; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`${styles.tape} ${styles[size]}`} title={`Sudėtingumas V${grade}`}>
      V{grade}
    </span>
  )
}
