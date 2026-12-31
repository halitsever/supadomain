<script setup lang="ts">
import { ref } from 'vue'
import { findServer, loadBootstrap, normalize } from './rdap'

interface Answer {
  name: string
  tld: string
  server: string | null
  registry: string
  site: string
}

const input = ref('')
const busy = ref(false)
const error = ref('')
const answer = ref<Answer | null>(null)

/** Accepts "example.io", "io" and ".io". */
function toDomain(raw: string): string | null {
  const text = raw.trim().replace(/^\.+/, '')
  return normalize(text.includes('.') ? text : `example.${text}`)
}

async function run(value?: string) {
  if (value) input.value = value
  error.value = ''
  answer.value = null
  const name = toDomain(input.value)
  if (!name || !input.value.trim()) {
    error.value = 'Enter a domain such as example.io, or only the ending.'
    return
  }
  const tld = name.split('.').pop()!
  busy.value = true
  try {
    let map: Map<string, string>
    try {
      map = await loadBootstrap()
    } catch {
      throw new Error("Could not load IANA's list. Check your connection and try again.")
    }
    const found: Answer = { name, tld, server: findServer(map, name), registry: '', site: '' }
    if (!found.server) {
      let res: Response | null = null
      try {
        res = await fetch(`https://rdap.iana.org/domain/${tld}`)
      } catch {
        // The registry's name is an extra. The answer above it does not need this request.
      }
      if (res?.status === 404) throw new Error(`There is no top-level domain .${tld}. Check the spelling.`)
      if (res?.ok) {
        const json = await res.json()
        const owner = json.entities?.find((e: any) => e.roles?.includes('registrant'))
        const org = owner?.vcardArray?.[1]?.find((p: any) => p[0] === 'org' || p[0] === 'fn')?.[3]
        found.registry = typeof org === 'string' ? org.split('\n')[0].trim() : ''
        const site = json.links?.find((l: any) => l.rel === 'related')?.href ?? ''
        found.site = /^https?:\/\//i.test(site) ? site : ''
      }
    }
    answer.value = found
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'IANA sent an answer this page could not read.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="fs" aria-label="RDAP server finder">
    <form @submit.prevent="run()">
      <label for="fs-in">Domain or ending</label>
      <input id="fs-in" v-model="input" type="text" inputmode="url" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="example.io" />
      <div class="fs-row">
        <button class="fs-main" type="submit" :disabled="busy">{{ busy ? 'Checking…' : 'Find the server' }}</button>
        <button type="button" :disabled="busy" @click="run('example.io')">.io</button>
        <button type="button" :disabled="busy" @click="run('example.de')">.de</button>
        <button type="button" :disabled="busy" @click="run('example.com')">.com</button>
      </div>
    </form>
    <div aria-live="polite">
      <p v-if="error" class="fs-error">{{ error }}</p>
      <template v-if="answer && answer.server">
        <p class="fs-head">.{{ answer.tld }} has an RDAP server</p>
        <p><code>{{ answer.server }}</code></p>
        <p><a :href="`${answer.server}domain/${answer.name}`" target="_blank" rel="noopener noreferrer nofollow">Open the raw answer for {{ answer.name }}</a></p>
        <p>If a tool still finds no server, it uses an old list, or you gave it a subdomain.</p>
      </template>
      <template v-else-if="answer">
        <p class="fs-head">.{{ answer.tld }} has no RDAP server in IANA's list</p>
        <p>The message is about the ending, not about your domain. Ask the registry instead:</p>
        <ul>
          <li v-if="answer.site"><a :href="answer.site" target="_blank" rel="noopener noreferrer nofollow">{{ answer.registry || `The .${answer.tld} registry` }}</a>, the registry's website</li>
          <li><a :href="`https://www.iana.org/domains/root/db/${answer.tld}.html`" target="_blank" rel="noopener noreferrer">IANA's page for .{{ answer.tld }}</a>, which names its WHOIS server if it has one</li>
          <li>In a terminal: <code>whois {{ answer.name }}</code></li>
        </ul>
      </template>
    </div>
    <p class="fs-note">The list comes from IANA, straight to your browser.</p>
  </section>
</template>

<style scoped>
.fs { margin: 24px 0; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.fs p { margin: 12px 0 0; line-height: 1.55; overflow-wrap: anywhere; }
.fs label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 600; }
.fs input { display: block; width: 100%; height: 46px; padding: 0 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font: 16px var(--vp-font-family-mono); color: var(--sd-ink); }
.fs :is(input, button):focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.fs-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.fs button { min-height: 42px; padding: 0 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-size: 14px; }
.fs button:hover { border-color: var(--sd-blue); }
.fs .fs-main { border-color: var(--sd-blue); background: var(--sd-blue); color: #fff; font-weight: 600; }
.fs button:disabled { opacity: 0.6; }
.fs .fs-error { padding: 12px 14px; border: 1px solid oklch(0.769 0.185 78.17 / 0.5); border-radius: calc(var(--sd-radius) - 2px); background: oklch(0.769 0.185 78.17 / 0.1); }
.fs .fs-head { margin-top: 18px; font-size: 17px; font-weight: 600; }
.fs ul { margin: 10px 0 0; padding-left: 20px; }
.fs li { overflow-wrap: anywhere; }
.fs .fs-note { font-size: 13.5px; color: var(--sd-mute); }
</style>
