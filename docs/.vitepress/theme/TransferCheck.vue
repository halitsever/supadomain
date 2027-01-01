<script setup lang="ts">
import { ref } from 'vue'
import { findServer, loadBootstrap, normalize } from './rdap'
import { readRecord, type DomainRecord } from './record'
import { isCountry, judge, type Verdict } from './transfer'

const input = ref('')
const busy = ref(false)
const error = ref('')
const record = ref<DomainRecord | null>(null)
const verdict = ref<Verdict | null>(null)
const source = ref({ host: '', url: '' })
const showsTransfer = ref(false)
let run = 0

async function check(value?: string) {
  if (value) input.value = value
  const mine = ++run
  error.value = ''
  record.value = null
  verdict.value = null
  const name = normalize(input.value)
  if (!name) {
    busy.value = false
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
    if (!server) return fail(`.${tld} has no RDAP server in IANA's list. Ask the .${tld} registry or the current registrar.`)
    const host = new URL(server).host
    const url = `${server}domain/${name}`
    const res = await fetch(url, { headers: { Accept: 'application/rdap+json' } }).catch(() => null)
    if (!res) return fail(`The .${tld} registry (${host}) does not answer lookups from a web page, or it is down. Look at the status in lookup.icann.org and compare it with the table below.`)
    if (res.status === 404) return fail(`${host} has no record of ${name}. The name may be free, so there is nothing to transfer. If you typed a subdomain, enter the registered name.`)
    if (!res.ok) return fail(`The .${tld} registry answered with HTTP ${res.status}. Wait a minute and try again.`)
    const data = await res.json()
    if (mine !== run) return
    const moved = data.events?.find((e: any) => e.eventAction === 'transfer')?.eventDate ?? null
    record.value = readRecord(data, name)
    verdict.value = judge(record.value, moved)
    showsTransfer.value = moved !== null
    source.value = { host, url }
  } catch {
    fail('The registry sent an answer this form could not read.')
  } finally {
    if (mine === run) busy.value = false
  }
}
</script>

<template>
  <div class="tc">
    <form @submit.prevent="check()">
      <label for="tc-domain">Can this domain be transferred now?</label>
      <div class="tc-row">
        <input id="tc-domain" v-model="input" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="example.com" />
        <button class="tc-btn" type="submit" :disabled="busy">{{ busy ? 'Checking…' : 'Check' }}</button>
      </div>
      <p class="tc-small">
        Try <button type="button" class="tc-link" :disabled="busy" @click="check('wikipedia.org')">wikipedia.org</button>. Your browser asks the registry directly.
      </p>
    </form>
    <div aria-live="polite">
      <p v-if="error" class="tc-error" role="alert">{{ error }}</p>
      <div v-if="verdict && record" class="tc-card" :data-answer="verdict.answer">
        <p class="tc-name">{{ record.name }}</p>
        <p class="tc-title">{{ verdict.title }}</p>
        <ul>
          <li v-for="n in verdict.notes" :key="n">{{ n }}</li>
          <li v-if="isCountry(record.name)">Country domains follow their own registry's rules, not ICANN's. Check those before you pay for a transfer.</li>
        </ul>
        <p class="tc-small">
          Not public, so not checked: an owner change in the last 60 days<template v-if="!showsTransfer">, an earlier transfer (this registry publishes no date for one)</template>, unpaid earlier fees and disputes.
        </p>
        <p class="tc-small">Registrar: {{ record.registrar ?? 'not published' }} · <a :href="source.url" target="_blank" rel="noopener">raw answer from {{ source.host }}</a></p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tc { margin: 24px 0; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.tc label { display: block; margin-bottom: 8px; font-size: 15px; font-weight: 600; color: var(--sd-ink); }
.tc-row { display: flex; gap: 8px; }
.tc input { flex: 1; min-width: 0; height: 44px; padding: 0 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font: inherit; font-size: 16px; color: var(--sd-ink); }
.tc :is(input, button):focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.tc-btn { height: 44px; padding: 0 18px; border-radius: calc(var(--sd-radius) - 2px); background: var(--sd-blue); color: #fff; font-weight: 600; white-space: nowrap; }
.tc button:disabled { opacity: 0.6; cursor: progress; }
.tc-link { color: var(--sd-blue); font-weight: 500; text-decoration: underline; }
.tc .tc-small { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: var(--sd-mute); overflow-wrap: anywhere; }
.tc .tc-error { margin: 16px 0 0; padding: 12px 14px; border: 1px solid oklch(0.769 0.185 78.17 / 0.45); border-radius: calc(var(--sd-radius) - 2px); background: oklch(0.769 0.185 78.17 / 0.1); overflow-wrap: anywhere; }
.tc-card { margin-top: 16px; padding: 16px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; }
.tc .tc-name { margin: 0; font-size: 14px; color: var(--sd-mute); overflow-wrap: anywhere; }
.tc .tc-title { margin: 2px 0 0; font-size: 20px; line-height: 1.35; font-weight: 650; color: var(--sd-ink); }
.tc ul { margin: 12px 0 0; padding-left: 18px; }
.tc li { margin: 6px 0 0; font-size: 15px; line-height: 1.55; }
@media (max-width: 480px) { .tc { padding: 14px; } .tc-row { flex-direction: column; } .tc input { flex: none; } }
</style>
