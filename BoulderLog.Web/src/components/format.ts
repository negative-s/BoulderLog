/**
 * Lithuanian plural forms: 1 trasa, 2 trasos, 10 trasų (21 trasa, 22 trasos, 11–19 trasų).
 */
export function plural(n: number, one: string, few: string, many: string): string {
  const lastTwo = n % 100
  const last = n % 10
  if (last === 1 && lastTwo !== 11) return one
  if (last >= 2 && last <= 9 && (lastTwo < 11 || lastTwo > 19)) return few
  return many
}

/** "Jonavos g. 254, Kaunas" stays as is; "Taikos pr. 61" becomes "Taikos pr. 61, Klaipėda" (same order as the seed data). */
export const placeLine = (gym: { city: string; address: string }) =>
  gym.address.includes(gym.city) ? gym.address : `${gym.address}, ${gym.city}`

/** "2026-03-14T08:00:00Z" -> "2026-03-14" */
export const dateOnly = (iso: string) => iso.slice(0, 10)
