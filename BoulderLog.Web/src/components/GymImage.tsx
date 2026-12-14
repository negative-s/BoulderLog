import { useState } from 'react'
import type { Gym } from '../api/types'

/**
 * The gym's photo, or one of three wall illustrations from /public/fallback when the gym has
 * no image or the URL fails to load (the seed URLs point to a CDN that does not exist).
 */
export function GymImage({ gym, className }: { gym: Pick<Gym, 'id' | 'name' | 'imageUrl'>; className?: string }) {
  const fallback = `/fallback/wall-${(gym.id % 3) + 1}.svg`
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const src = gym.imageUrl && gym.imageUrl !== failedUrl ? gym.imageUrl : fallback

  return (
    <img
      className={className}
      src={src}
      alt={`${gym.name}: laipiojimo siena`}
      width={800}
      height={500}
      loading="lazy"
      onError={() => {
        if (src !== fallback) setFailedUrl(src)
      }}
    />
  )
}
