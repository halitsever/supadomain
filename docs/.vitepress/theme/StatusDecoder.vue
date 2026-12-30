<script setup lang="ts">
import { computed, ref } from 'vue'
import { findServer, loadBootstrap, normalize } from './rdap'
import { answers, find, looksLikeDomain, rdapName, type Status } from './status'

const input = ref('')
const busy = ref(false)
const error = ref('')
const found = ref<Status[]>([])
const other = ref<string[]>([])
const from = ref('')
const verdict = computed(() => answers(found.value))

async function lookup(name: string) {
  const tld = name.split('.').pop()!
  let map: Map<string, string>
  try {
    map = await loadBootstrap()
  } catch {
    throw new Error("Could not load IANA's list of RDAP servers. Check your connection and try again.")
  }
  const server = findServer(map, name)
  if (!server) throw new Error(`IANA lists no RDAP server for .${tld}. Look the domain up at its registry and paste the status lines here.`)
  let res: Response
  try {
    res = await fetch(`${server}domain/${name}`, { headers: { Accept: 'application/rdap+json' } })
  } catch {
    throw new Error(`The .${tld} registry does not answer requests from a web page. Paste the status lines from a WHOIS lookup instead.`)
  }
  if (res.status === 404) throw new Error(`The .${tld} registry has no registration for ${name}. If you entered a subdomain, enter the domain itself.`)
  if (!res.ok) throw new Error(`The .${tld} registry answered HTTP ${res.status}. Try again in a minute.`)
  const list = ((await res.json()).status ?? []).map(String) as string[]
  found.value = find(list.join('\n'))
  other.value = list.filter((x) => !find(x).length)
  from.value = `${name}, from ${new URL(server).host}`
}

async function decode(value?: string) {
  if (value) input.value = value
  error.value = ''
  found.value = []
  other.value = []
  from.value = ''
  if (!input.value.trim()) return
  const name = looksLikeDomain(input.value) ? normalize(input.value) : null
  if (!name) {
    found.value = find(input.value)
    if (!found.value.length) error.value = 'No status code found. Enter a domain, a code such as clientHold, or the status lines of a WHOIS answer.'
    return
  }
  busy.value = true
  try {
    await lookup(name)
    if (!found.value.length && !other.value.length) error.value = `The registry lists no status for ${name}.`
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'The registry sent an answer this page could not read.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="sd" aria-label="Domain status decoder">
    <form @submit.prevent="decode()">
      <label for="sd-in">A domain, a status code or a WHOIS answer</label>
      <textarea id="sd-in" v-model="input" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="example.com" @keydown.enter.exact="looksLikeDomain(input) && ($event.preventDefault(), decode())"></textarea>
      <div class="sd-row">
        <button class="sd-main" type="submit" :disabled="busy">{{ busy ? 'Checking…' : 'Explain the status' }}</button>
        <button type="button" :disabled="busy" @click="decode('wikipedia.org')">wikipedia.org</button>
        <button type="button" :disabled="busy" @click="decode('clientHold')">clientHold</button>
        <button type="button" :disabled="busy" @click="decode('Domain Status: clientTransferProhibited\nDomain Status: redemptionPeriod')">redemptionPeriod</button>
      </div>
    </form>
    <div aria-live="polite">
      <p v-if="error" class="sd-error">{{ error }}</p>
      <template v-if="found.length || other.length">
        <p v-if="from" class="sd-from">{{ from }}</p>
        <dl v-if="found.length" class="sd-verdict">
          <div v-for="v in verdict" :key="v.question" :data-level="v.level">
            <dt>{{ v.question }}</dt>
            <dd>{{ v.answer }}</dd>
          </div>
        </dl>
        <ul class="sd-list">
          <li v-for="f in found" :key="f.code" :data-level="f.level">
            <p class="sd-code">
              <strong>{{ f.code }}</strong> <span><template v-if="rdapName(f.code) !== f.code">{{ rdapName(f.code) }}, </template>set by the {{ f.setBy }}</span>
            </p>
            <p>{{ f.means }}</p>
            <p><b>What to do:</b> {{ f.action }}</p>
          </li>
        </ul>
        <p v-if="other.length" class="sd-from">This registry also uses its own terms: {{ other.join(', ') }}.</p>
      </template>
    </div>
    <p class="sd-from">A domain is looked up at its registry straight from your browser. Pasted text stays on this page.</p>
  </section>
</template>

<style scoped>
.sd { margin: 24px 0; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.sd p { margin: 0; line-height: 1.55; }
.sd label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 600; }
.sd textarea { display: block; width: 100%; padding: 10px 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font: 16px/1.5 var(--vp-font-family-mono); color: var(--sd-ink); resize: vertical; }
.sd :is(textarea, button):focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.sd-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.sd button { min-height: 42px; padding: 0 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-size: 14px; }
.sd button:hover { border-color: var(--sd-blue); }
.sd .sd-main { border-color: var(--sd-blue); background: var(--sd-blue); color: #fff; font-weight: 600; }
.sd button:disabled { opacity: 0.6; }
.sd .sd-error { margin-top: 14px; padding: 12px 14px; border: 1px solid oklch(0.769 0.185 78.17 / 0.5); border-radius: calc(var(--sd-radius) - 2px); background: oklch(0.769 0.185 78.17 / 0.1); }
.sd .sd-from { margin-top: 14px; font-size: 13.5px; color: var(--sd-mute); }
.sd-verdict { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; margin: 14px 0 0; }
.sd-verdict div { padding: 12px 14px; border: 1px solid var(--sd-line); border-top: 3px solid var(--tone); border-radius: calc(var(--sd-radius) - 2px); background: #fff; }
.sd-verdict dt { font-size: 13px; color: var(--sd-mute); }
.sd-verdict dd { margin: 2px 0 0; font-weight: 600; line-height: 1.4; }
.sd .sd-list { margin: 14px 0 0; padding: 0; list-style: none; }
.sd-list li { margin: 0 0 10px; padding: 12px 14px; border: 1px solid var(--sd-line); border-left: 4px solid var(--tone); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-size: 15px; }
.sd-code { overflow-wrap: anywhere; }
.sd-code span { margin-left: 6px; font-size: 13.5px; color: var(--sd-mute); }
[data-level='fine'] { --tone: oklch(0.6 0.13 155); }
[data-level='watch'] { --tone: oklch(0.769 0.185 78.17); }
[data-level='act'] { --tone: oklch(0.577 0.245 27.325); }
</style>
