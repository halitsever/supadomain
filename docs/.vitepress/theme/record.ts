import { STATUSES, type Status } from './status'

export interface DomainRecord {
  name: string
  registrar: string | null
  registrarId: string | null
  abuse: string[]
  registered: string | null
  expires: string | null
  changed: string | null
  statuses: { code: string; info: Status | null }[]
  nameservers: string[]
  signed: boolean | null
  registrarUrl: string | null
}

/** RDAP writes "client transfer prohibited" where ICANN's table has clientTransferProhibited. */
const camel = (s: string) => (s === 'active' ? 'ok' : s.toLowerCase().replace(/ ([a-z])/g, (_, c: string) => c.toUpperCase()))

const card = (entity: any, field: string): string[] =>
  (entity?.vcardArray?.[1] ?? []).filter((p: any[]) => p[0] === field && typeof p[3] === 'string' && p[3].trim()).map((p: any[]) => p[3].replace(/^tel:/, ''))

function entities(list: any[] | undefined): any[] {
  return (list ?? []).flatMap((e) => [e, ...entities(e.entities)])
}

const byRole = (data: any, role: string) => entities(data.entities).find((e) => e.roles?.includes(role))

export function readRecord(data: any, name: string): DomainRecord {
  const date = (action: string) => data.events?.find((e: any) => e.eventAction === action)?.eventDate ?? null
  const registrar = byRole(data, 'registrar')
  const abuse = byRole(data, 'abuse')
  const related = data.links?.find((l: any) => l.rel === 'related' && /rdap/.test(l.type ?? '') && /^https:/.test(l.href ?? ''))
  return {
    name: String(data.ldhName || name).toLowerCase(),
    registrar: card(registrar, 'fn')[0] ?? null,
    registrarId: registrar?.publicIds?.find((p: any) => /IANA/i.test(p.type))?.identifier ?? null,
    abuse: [...card(abuse, 'email'), ...card(abuse, 'tel')],
    registered: date('registration'),
    expires: date('expiration'),
    changed: date('last changed'),
    statuses: (data.status ?? []).map((s: string) => {
      const info = STATUSES.find((x) => x.code === camel(s)) ?? null
      return { code: info?.code ?? s, info }
    }),
    nameservers: (data.nameservers ?? []).map((n: any) => String(n.ldhName).toLowerCase()),
    signed: data.secureDNS?.delegationSigned ?? null,
    registrarUrl: related?.href ?? null,
  }
}

export interface Owner {
  names: string[]
  country: string
}

/** What the record shows about the holder. Many registrars withhold the name and leave the country. */
export function readOwner(data: any): Owner {
  const holder = byRole(data, 'registrant')
  const address = (holder?.vcardArray?.[1] ?? []).find((p: any[]) => p[0] === 'adr')
  const shown = (v: unknown): v is string => typeof v === 'string' && Boolean(v.trim()) && !/redact|not disclosed|withheld/i.test(v)
  const country = [address?.[1]?.cc, Array.isArray(address?.[3]) ? address[3][6] : ''].find(shown) ?? ''
  return { names: [...new Set([...card(holder, 'fn'), ...card(holder, 'org')].filter(shown))], country }
}
