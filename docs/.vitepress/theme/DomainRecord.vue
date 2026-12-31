<script setup lang="ts">
import { ref } from 'vue'
import { withBase } from 'vitepress'
import { findServer, loadBootstrap, normalize } from './rdap'
import { readOwner, readRecord, type DomainRecord, type Owner } from './record'

const input = ref('')
const busy = ref(false)
const error = ref('')
const source = ref({ host: '', url: '' })
const record = ref<DomainRecord | null>(null)
const owner = ref('')
let run = 0

const get = (url: string) => fetch(url, { headers: { Accept: 'application/rdap+json' } })

async function look(value?: string) {
  if (value) input.value = value
  const mine = ++run
  error.value = ''
  record.value = null
  owner.value = ''
  const name = normalize(input.value)
  if (!name) {
    error.value = 'Enter a domain name such as example.com.'
    return
  }
  const tld = name.split('.').pop()!
  busy.value = true
  const fail = (text: string) => {
    if (mine === run) error.value = text
  }
  try {
    const map = await loadBootstrap().catch(() => null)
    if (!map) return fail("Could not load IANA's list of RDAP servers. Check your connection and try again.")
    const server = findServer(map, name)
    if (!server) return fail(`.${tld} has no RDAP server in IANA's list, so neither this form nor ICANN's own tool can look it up over RDAP. Use the website of the .${tld} registry.`)
    const url = `${server}domain/${name}`
    const host = new URL(server).host
    const res = await get(url).catch(() => null)
    if (!res) return fail(`The .${tld} registry (${host}) does not answer lookups from a web page, or it is down. Use lookup.icann.org for this one.`)
    if (res.status === 404) return fail(`${host} has no record of ${name}. The name may be free. If you typed a subdomain, enter the registered name instead.`)
    if (!res.ok) return fail(`The .${tld} registry answered with HTTP ${res.status}. Wait a minute and try again.`)
    const data = await res.json()
    if (mine !== run) return
    record.value = readRecord(data, name)
    source.value = { host, url }
    const found = readOwner(data)
    if (!found.names.length && record.value.registrarUrl) askRegistrar(record.value.registrarUrl, found, mine)
    else owner.value = describe(found)
  } catch {
    fail('The registry sent an answer this form could not read.')
  } finally {
    if (mine === run) busy.value = false
  }
}

function describe({ names, country }: Owner): string {
  let place = country
  try {
    if (/^[a-z]{2}$/i.test(country)) place = new Intl.DisplayNames('en', { type: 'region' }).of(country.toUpperCase()) ?? country
  } catch {}
  if (names.length) return [...names, place].filter(Boolean).join(', ')
  return place ? `name not shown, country: ${place}` : 'not shown to the public'
}

async function askRegistrar(url: string, known: Owner, mine: number) {
  owner.value = 'asking the registrar…'
  const res = await get(url).catch(() => null)
  const data = res?.ok ? await res.json().catch(() => null) : null
  if (mine !== run) return
  // Empty: the registrar's server refuses web pages, and the template links to its record.
  owner.value = data ? describe(readOwner(data)) : known.country ? describe(known) : ''
}

const fmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })
const show = (d: string | null) => (d && !Number.isNaN(Date.parse(d)) ? fmt.format(new Date(d)) : 'not published')
</script>

<template>
  <div class="dr">
    <form @submit.prevent="look()">
      <label for="dr-domain">Domain name</label>
      <div class="dr-row">
        <input id="dr-domain" v-model="input" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="example.com" />
        <button class="dr-btn" type="submit" :disabled="busy">{{ busy ? 'Looking up…' : 'Look up' }}</button>
      </div>
      <p class="dr-small">
        Try <button type="button" class="dr-link" :disabled="busy" @click="look('github.com')">github.com</button> or
        <button type="button" class="dr-link" :disabled="busy" @click="look('wikipedia.org')">wikipedia.org</button>. Not run by ICANN. Your browser asks the registry directly.
      </p>
    </form>
    <div aria-live="polite">
      <p v-if="error" class="dr-error" role="alert">{{ error }}</p>
      <div v-if="record" class="dr-card">
        <p class="dr-name">{{ record.name }}</p>
        <dl>
          <div><dt>Registrar</dt><dd>{{ record.registrar ?? 'not published' }}<template v-if="record.registrarId"> (IANA ID {{ record.registrarId }})</template></dd></div>
          <div><dt>Owner</dt><dd>
            <template v-if="owner">{{ owner }}</template>
            <template v-else>the registrar does not answer web pages, <a :href="record.registrarUrl!" target="_blank" rel="noopener">open its record</a></template>
          </dd></div>
          <div><dt>Registered</dt><dd>{{ show(record.registered) }}</dd></div>
          <div><dt>Expires</dt><dd>{{ show(record.expires) }}</dd></div>
          <div><dt>Last changed</dt><dd>{{ show(record.changed) }}</dd></div>
          <div><dt>DNSSEC</dt><dd>{{ record.signed === null ? 'not published' : record.signed ? 'signed' : 'not signed' }}</dd></div>
          <div class="dr-wide"><dt>Report abuse to</dt><dd>{{ record.abuse.join(', ') || 'not published' }}</dd></div>
          <div class="dr-wide"><dt>Nameservers</dt><dd>{{ record.nameservers.join(', ') || 'none' }}</dd></div>
          <div class="dr-wide"><dt>Status</dt><dd>
            <ul v-if="record.statuses.length">
              <li v-for="s in record.statuses" :key="s.code"><b>{{ s.code }}</b><template v-if="s.info">: {{ s.info.means.replace('Your registrar', 'The registrar') }}</template></li>
            </ul>
            <template v-else>none listed</template>
          </dd></div>
        </dl>
        <p class="dr-small">Answered by {{ source.host }} · <a :href="source.url" target="_blank" rel="noopener">raw RDAP answer</a> · <a :href="withBase('/domain-expiry-checker/')">days until expiry</a></p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dr { margin: 24px 0; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.dr label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 600; color: var(--sd-mute); }
.dr-row { display: flex; gap: 8px; }
.dr input { flex: 1; min-width: 0; height: 44px; padding: 0 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font: inherit; font-size: 16px; color: var(--sd-ink); }
.dr :is(input, button):focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.dr-btn { height: 44px; padding: 0 18px; border-radius: calc(var(--sd-radius) - 2px); background: var(--sd-blue); color: #fff; font-weight: 600; white-space: nowrap; }
.dr button:disabled { opacity: 0.6; cursor: progress; }
.dr-link { color: var(--sd-blue); font-weight: 500; text-decoration: underline; }
.dr .dr-small { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: var(--sd-mute); }
.dr .dr-error { margin: 16px 0 0; padding: 12px 14px; border: 1px solid oklch(0.769 0.185 78.17 / 0.45); border-radius: calc(var(--sd-radius) - 2px); background: oklch(0.769 0.185 78.17 / 0.1); overflow-wrap: anywhere; }
.dr-card { margin-top: 16px; padding: 16px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; }
.dr .dr-name { margin: 0; font-size: 18px; font-weight: 650; overflow-wrap: anywhere; }
.dr dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px 20px; margin: 14px 0 0; }
.dr dt { font-size: 12.5px; font-weight: 600; color: var(--sd-mute); }
.dr dd { margin: 2px 0 0; overflow-wrap: anywhere; }
.dr-wide { grid-column: 1 / -1; }
.dr ul { margin: 0; padding: 0; list-style: none; }
.dr li { margin: 4px 0 0; font-size: 15px; }
@media (max-width: 480px) { .dr { padding: 14px; } .dr-row { flex-direction: column; } .dr input { flex: none; } }
</style>
