export type AgeRow = { name: string; registered: Date | null; note: string; state: 'waiting' | 'done' }

/** Whole years and months between two days, in UTC like the registry's date. */
export function span(from: Date, now = new Date()) {
  let months = (now.getUTCFullYear() - from.getUTCFullYear()) * 12 + now.getUTCMonth() - from.getUTCMonth()
  // On the last day of a shorter month the month counts as full.
  const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate()
  if (now.getUTCDate() < Math.min(from.getUTCDate(), last)) months--
  return { years: Math.floor(Math.max(0, months) / 12), months: Math.max(0, months) % 12 }
}

export const days = (from: Date, now = new Date()) => Math.max(0, Math.floor((now.getTime() - from.getTime()) / 86_400_000))

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function age(from: Date, now = new Date()): string {
  const { years, months } = span(from, now)
  if (!years && !months) return count(days(from, now), 'day')
  return [years && count(years, 'year'), months && count(months, 'month')].filter(Boolean).join(', ')
}

export const toCsv = (rows: AgeRow[], now = new Date()) =>
  ['domain,registered,age_years,age_days,note', ...rows.map(({ name, registered, note }) => `${name},${registered ? registered.toISOString().slice(0, 10) : ''},${registered ? span(registered, now).years : ''},${registered ? days(registered, now) : ''},"${note}"`)].join('\r\n') + '\r\n'
