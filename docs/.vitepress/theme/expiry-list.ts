import { findServer, loadBootstrap, normalize } from './rdap'

export type Row = { name: string; expires: Date | null; note: string; state: 'waiting' | 'done' }
export const MOST = 50

/** One name per line, or separated by commas, semicolons or spaces. Doubles and headers without a dot are dropped. */
export function readNames(text: string) {
  const good: string[] = []
  const bad: string[] = []
  for (const part of text.split(/[\s,;"']+/).filter(Boolean)) {
    const name = normalize(part)
    if (!name) bad.push(part)
    else if (!good.includes(name)) good.push(name)
  }
  return { names: good.slice(0, MOST), over: Math.max(0, good.length - MOST), bad }
}

export const daysLeft = (date: Date, now = Date.now()) => Math.floor((date.getTime() - now) / 86_400_000)

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function ask(server: string, name: string, action: string): Promise<{ expires: Date | null; note: string; busy?: boolean }> {
  const tld = name.split('.').pop()
  let res: Response
  try {
    res = await fetch(`${server}domain/${name}`, { headers: { Accept: 'application/rdap+json' } })
  } catch {
    return { expires: null, note: `The .${tld} registry did not answer`, busy: true }
  }
  if (res.status === 404) return { expires: null, note: 'Not registered, or a subdomain' }
  if (res.status === 429 || res.status === 403) return { expires: null, note: `The .${tld} registry limits lookups. Try this one later`, busy: true }
  if (!res.ok) return { expires: null, note: `The .${tld} registry answered with error ${res.status}` }
  try {
    const event = (await res.json()).events?.find((one: any) => one.eventAction === action)
    const date = event?.eventDate ? new Date(event.eventDate) : null
    return date && !Number.isNaN(date.getTime()) ? { expires: date, note: '' } : { expires: null, note: `The .${tld} registry does not publish the date` }
  } catch {
    return { expires: null, note: `The .${tld} registry sent an answer that could not be read` }
  }
}

/** Each registry gets one question at a time with a pause, and different registries are asked side by side. `action` is the RDAP event to read. */
export async function checkAll(names: string[], report: (row: Row) => void, stopped: () => boolean, pause = 800, action = 'expiration') {
  const map = await loadBootstrap()
  const groups = new Map<string, string[]>()
  for (const name of names) {
    const server = findServer(map, name)
    if (!server) report({ name, expires: null, note: `.${name.split('.').pop()} has no public RDAP server`, state: 'done' })
    else groups.set(server, [...(groups.get(server) ?? []), name])
  }
  await Promise.all([...groups].map(async ([server, list]) => {
    for (const [i, name] of list.entries()) {
      if (i) await wait(pause)
      if (stopped()) return
      let answer = await ask(server, name, action)
      if (answer.busy) {
        await wait(pause * 5)
        if (stopped()) return
        answer = await ask(server, name, action)
      }
      if (stopped()) return
      report({ name, expires: answer.expires, note: answer.note, state: 'done' })
    }
  }))
}

/** Dates first and soonest on top, then the names without one. */
export const sorted = (rows: Row[]) => [...rows].sort((a, b) => (a.expires?.getTime() ?? Infinity) - (b.expires?.getTime() ?? Infinity) || a.name.localeCompare(b.name))

const day = (date: Date) => date.toISOString().slice(0, 10)

export const toCsv = (rows: Row[]) => ['domain,expires,days_left,note', ...sorted(rows).map((row) => `${row.name},${row.expires ? day(row.expires) : ''},${row.expires ? daysLeft(row.expires) : ''},"${row.note}"`)].join('\r\n') + '\r\n'

/** Two all-day entries per domain. An alarm inside one entry would be lost in calendars that drop alarms on import. */
export function toCalendar(rows: { name: string; expires: Date | null }[], now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '')
  const entry = (name: string, date: Date, kind: string, title: string) => {
    const end = new Date(date.getTime() + 86_400_000)
    return ['BEGIN:VEVENT', `UID:${kind}-${day(date)}-${name}@supadomain`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(date).replace(/-/g, '')}`, `DTEND;VALUE=DATE:${day(end).replace(/-/g, '')}`, `SUMMARY:${title}`, 'TRANSP:TRANSPARENT', 'END:VEVENT']
  }
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Supadomain//Domain expiry//EN']
  for (const { name, expires } of rows) {
    if (!expires || expires < now) continue
    const early = new Date(expires.getTime() - 30 * 86_400_000)
    if (early > now) lines.push(...entry(name, early, 'renew', `Renew ${name} (30 days left)`))
    lines.push(...entry(name, expires, 'expires', `${name} expires today`))
  }
  lines.push('END:VCALENDAR')
  // Lines over 75 bytes have to be folded.
  return lines.flatMap((line) => line.match(/^.{1,74}|.{1,73}/g)!.map((part, i) => (i ? ` ${part}` : part))).join('\r\n') + '\r\n'
}

export function save(name: string, type: string, text: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
