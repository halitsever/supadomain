<script setup lang="ts">
import { computed, ref } from 'vue'
import { code, domains, LANGS, pick, type Lang, type Row } from './rdap-code'
import { findServer, loadBootstrap } from './rdap'

const LIMIT = 5
const text = ref('wikipedia.org\nexample.com')
const lang = ref<Lang>('curl')
const copied = ref(false)
const busy = ref(false)
const answers = ref<{ domain: string; row?: Row; error?: string }[]>([])

const list = computed(() => domains(text.value))
const file = computed(() => LANGS.find(([id]) => id === lang.value)![2])
const out = computed(() => (list.value.good.length ? code(lang.value, list.value.good) : ''))

async function copy() {
  await navigator.clipboard.writeText(out.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}

async function look(domain: string) {
  try {
    const server = findServer(await loadBootstrap(), domain)
    if (!server) return { domain, error: `.${domain.split('.').pop()} has no RDAP server in IANA's list. This code gets a 404 for it.` }
    const res = await fetch(`${server}domain/${domain}`, { headers: { Accept: 'application/rdap+json' } })
    if (res.status === 404) return { domain, error: 'The registry does not know this name. It may be free, or it is a subdomain.' }
    if (!res.ok) return { domain, error: `The registry answered HTTP ${res.status}.` }
    return { domain, row: pick(await res.json(), domain) }
  } catch {
    return { domain, error: 'No answer your browser may read. The code can still work, because it does not run in a browser.' }
  }
}

async function run() {
  busy.value = true
  answers.value = []
  for (const domain of list.value.good.slice(0, LIMIT)) answers.value.push(await look(domain))
  busy.value = false
}
</script>

<template>
  <section class="rc" aria-label="Write a WHOIS lookup script">
    <label class="rc-field">Domains <textarea v-model="text" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" /></label>
    <label class="rc-field"
      >Language
      <select v-model="lang">
        <option v-for="[id, name] in LANGS" :key="id" :value="id">{{ name }}</option>
      </select>
    </label>
    <p v-if="list.bad.length" class="rc-error" role="alert">Left out, not a domain name: {{ list.bad.slice(0, 5).join(', ') }}</p>
    <p v-if="!out" class="rc-small">Add at least one domain, such as example.com.</p>
    <template v-else>
      <div class="rc-out">
        <div class="rc-head">
          <strong>{{ file }}</strong>
          <button type="button" :aria-label="`Copy ${file}`" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
        </div>
        <pre tabindex="0" :aria-label="file"><code>{{ out }}</code></pre>
      </div>
      <button class="rc-run" type="button" :disabled="busy" @click="run">{{ busy ? 'Asking the registry…' : 'See the answer now' }}</button>
      <p class="rc-small">Your browser asks the registry of each name{{ list.good.length > LIMIT ? `, for the first ${LIMIT} names` : '' }}. We do not see the list.</p>
      <div role="status">
        <div v-for="a in answers" :key="a.domain" class="rc-out">
          <pre v-if="a.row" tabindex="0" :aria-label="`Answer for ${a.domain}`"><code>{{ JSON.stringify(a.row, null, 2) }}</code></pre>
          <p v-else class="rc-none"><strong>{{ a.domain }}</strong> {{ a.error }}</p>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.rc { margin: 24px 0; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.rc-field { display: block; margin-bottom: 14px; font-size: 14px; font-weight: 600; color: var(--sd-ink); }
.rc :is(textarea, select) { display: block; width: 100%; margin-top: 6px; padding: 10px 12px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background-color: #fff; font: inherit; font-size: 16px; font-weight: 400; color: var(--sd-ink); }
.rc select { height: 44px; padding-block: 0; appearance: auto; }
.rc textarea { resize: vertical; }
.rc :is(textarea, select, button, pre):focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.rc .rc-error { margin: 0 0 14px; padding: 12px 14px; border: 1px solid oklch(0.769 0.185 78.17 / 0.45); border-radius: calc(var(--sd-radius) - 2px); background: oklch(0.769 0.185 78.17 / 0.1); font-size: 15px; }
.rc-out { margin-bottom: 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; }
.rc-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 8px 8px 14px; border-bottom: 1px solid var(--sd-line); font-size: 14px; }
.rc-out pre { max-height: 320px; margin: 0; padding: 14px; overflow: auto; font-family: var(--vp-font-family-mono); font-size: 13.5px; line-height: 1.55; }
.rc-out code { padding: 0; background: none; font-size: inherit; color: var(--sd-ink); }
.rc .rc-none { margin: 0; padding: 12px 14px; font-size: 15px; line-height: 1.5; overflow-wrap: anywhere; }
.rc button { height: 44px; padding: 0 16px; border-radius: calc(var(--sd-radius) - 2px); background: var(--sd-blue); color: #fff; font-size: 15px; font-weight: 600; }
.rc button:disabled { opacity: 0.6; }
.rc .rc-head button { height: 34px; padding: 0 14px; font-size: 14px; }
.rc .rc-small { margin: 10px 0 14px; font-size: 14px; line-height: 1.5; color: var(--sd-mute); }
@media (max-width: 480px) { .rc { padding: 14px; } }
</style>
