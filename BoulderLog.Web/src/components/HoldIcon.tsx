import { useId } from 'react'

/** Lithuanian names for the hold colours the forms offer. Other values are free text. */
export const HOLD_COLOURS: Record<string, string> = {
  black: 'Juoda',
  white: 'Balta',
  blue: 'Mėlyna',
  green: 'Žalia',
  orange: 'Oranžinė',
  pink: 'Rožinė',
  purple: 'Violetinė',
  red: 'Raudona',
  yellow: 'Geltona',
}

const SHAPE = 'M9 29C5 19 12 8 24 7c11-1 18 7 17 18-1 9-8 15-17 15-8 0-13-4-15-11Z'

export const holdColourLabel = (colour: string) => HOLD_COLOURS[colour] ?? colour

/**
 * A resin climbing hold drawn in SVG, painted in the route's real hold colour
 * (from --hold-* in tokens.css) with a light and a shade so it reads as an object.
 */
export function HoldIcon({ colour, size = 40 }: { colour: string; size?: number }) {
  const id = useId()
  const safe = colour.toLowerCase().replace(/[^a-z]/g, '')
  const fill = `var(--hold-${safe}, var(--hold-unknown))`
  const ink = 'var(--color-text)'

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={`${holdColourLabel(colour)} spalvos gumbai`}>
      <defs>
        <radialGradient id={`${id}-light`} cx="0.32" cy="0.28" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="0.72" cy="0.8" r="0.65">
          <stop offset="0" stopColor="#000" stopOpacity="0.32" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* contact shadow on the wall */}
      <ellipse cx="26" cy="41" rx="15" ry="3.5" style={{ fill: ink }} opacity="0.14" />
      <path d={SHAPE} style={{ fill, stroke: ink }} strokeOpacity="0.18" />
      <path d={SHAPE} fill={`url(#${id}-light)`} />
      <path d={SHAPE} fill={`url(#${id}-shade)`} />
      {/* bolt hole */}
      <circle cx="24" cy="23" r="3.6" style={{ fill: ink }} opacity="0.5" />
      <circle cx="24" cy="23" r="1.6" style={{ fill: ink }} opacity="0.8" />
    </svg>
  )
}
