const BOOTSTRAP = 'https://data.iana.org/rdap/dns.json'

let bootstrap: Map<string, string> | null = null

/** Strips scheme, path, port and a leading www, and turns IDNs into punycode. */
export function normalize(raw: string): string | null {
  let s = raw.trim().toLowerCase()
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').split(/[/?#]/)[0].replace(/:\d+$/, '').replace(/\.$/, '')
  if (s.startsWith('www.')) s = s.slice(4)
  try {
    s = new URL(`http://${s}`).hostname
  } catch {
    return null
  }
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) ? s : null
}

export async function loadBootstrap(): Promise<Map<string, string>> {
  if (bootstrap) return bootstrap
  const res = await fetch(BOOTSTRAP)
  if (!res.ok) throw new Error(`bootstrap ${res.status}`)
  const data = (await res.json()) as { services: [string[], string[]][] }
  const map = new Map<string, string>()
  for (const [tlds, urls] of data.services) {
    const url = urls.find((u) => u.startsWith('https://')) ?? urls[0]
    for (const t of tlds) map.set(t.toLowerCase(), url.endsWith('/') ? url : `${url}/`)
  }
  bootstrap = map
  return map
}

/** RFC 9224: the longest matching label suffix wins. */
export function findServer(map: Map<string, string>, name: string): string | null {
  const labels = name.split('.')
  for (let i = 0; i < labels.length; i++) {
    const hit = map.get(labels.slice(i).join('.'))
    if (hit) return hit
  }
  return null
}
