import { findServer, loadBootstrap } from './rdap'

export interface Hidden {
  field: string
  how: string
}
export interface Report {
  hidden: Hidden[]
  /** Servers that answered, registry first. */
  servers: string[]
  /** Link or relay address the registrar publishes for reaching the owner. */
  contact: string
  abuse: string
  expires: string
  /** True when hidden values are marked with placeholder text instead of the RFC 9537 list. */
  placeholder: boolean
}

const HOW: Record<string, string> = {
  removal: 'left out',
  emptyValue: 'sent empty',
  partialValue: 'partly hidden',
  replacementValue: 'replaced, usually by a contact form or relay address',
}
const PLACEHOLDER = /redacted|withheld|data protected|not disclosed/i
const PROPS: Record<string, string> = { fn: 'Name', org: 'Organization', adr: 'Address', tel: 'Phone', email: 'Email' }

type Json = Record<string, any>

const vcard = (entity: Json): any[] => (Array.isArray(entity?.vcardArray?.[1]) ? entity.vcardArray[1] : [])
const role = (json: Json, name: string): Json | undefined => (json.entities ?? []).find((e: Json) => e.roles?.includes(name))
const value = (entity: Json | undefined, prop: string): string => {
  const hit = entity && vcard(entity).find((p) => p[0] === prop)
  return typeof hit?.[3] === 'string' ? hit[3].replace(/^(tel|mailto):/i, '') : ''
}

/** Reads one RDAP answer: the RFC 9537 list first, then placeholder text in the registrant's contact card. */
export function readAnswer(json: Json): Omit<Report, 'servers'> {
  const hidden: Hidden[] = (json.redacted ?? []).map((r: Json) => ({
    field: String(r?.name?.type ?? r?.name?.description ?? 'Unnamed field'),
    how: HOW[r?.method ?? 'removal'] ?? String(r.method),
  }))
  const owner = role(json, 'registrant')
  let placeholder = false
  if (!hidden.length && owner) {
    for (const p of vcard(owner)) {
      if (PROPS[p[0]] && PLACEHOLDER.test(JSON.stringify(p[3] ?? ''))) {
        placeholder = true
        hidden.push({ field: `Registrant ${PROPS[p[0]]}`, how: 'placeholder text instead of the value' })
      }
    }
  }
  const link = value(owner, 'contact-uri')
  const relay = value(owner, 'email')
  const contact = /^https?:\/\//i.test(link) ? link : hidden.some((h) => /registrant email/i.test(h.field)) && relay.includes('@') && !PLACEHOLDER.test(relay) ? relay : ''
  const registrar = role(json, 'registrar')
  const abuse = value(registrar && role(registrar, 'abuse'), 'email') || value(role(json, 'abuse'), 'email')
  const expires = (json.events ?? []).find((e: Json) => e.eventAction === 'expiration')?.eventDate ?? ''
  return { hidden, contact, abuse, expires: String(expires).slice(0, 10), placeholder }
}

async function ask(url: string): Promise<Response> {
  return fetch(url, { headers: { Accept: 'application/rdap+json' } })
}

export async function report(name: string): Promise<Report> {
  const tld = name.split('.').pop()!
  let map: Map<string, string>
  try {
    map = await loadBootstrap()
  } catch {
    throw new Error("Could not load IANA's list of RDAP servers. Check your connection and try again.")
  }
  const server = findServer(map, name)
  if (!server) throw new Error(`The .${tld} registry has no RDAP server in IANA's list, so there is no RDAP answer to read.`)
  let res: Response
  try {
    res = await ask(`${server}domain/${name}`)
  } catch {
    throw new Error(`The .${tld} registry does not answer requests from a web page.`)
  }
  if (res.status === 404) throw new Error(`The .${tld} registry has no registration for ${name}. If you entered a subdomain, enter the domain itself.`)
  if (!res.ok) throw new Error(`The .${tld} registry answered HTTP ${res.status}. Try again in a minute.`)
  const registry = await res.json()
  const result: Report = { ...readAnswer(registry), servers: [new URL(server).host] }

  const next = (registry.links ?? []).find((l: Json) => l.rel === 'related' && /^https:\/\/.*\/domain\//i.test(l.href ?? ''))?.href
  if (!next) return result
  try {
    const second = await ask(next)
    if (!second.ok) return result
    const registrar = readAnswer(await second.json())
    const seen = new Set(result.hidden.map((h) => h.field))
    result.hidden.push(...registrar.hidden.filter((h) => !seen.has(h.field)))
    result.placeholder ||= registrar.placeholder
    result.contact = registrar.contact || result.contact
    result.abuse = registrar.abuse || result.abuse
    result.servers.push(new URL(next).host)
  } catch {
    // The registrar may be down or closed to browsers. The registry's part still helps.
  }
  return result
}
