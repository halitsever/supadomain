<script setup lang="ts">
import { ref } from 'vue'
import { normalize } from './rdap'
import { report, type Report } from './redacted'

const input = ref('')
const name = ref('')
const busy = ref(false)
const error = ref('')
const result = ref<Report | null>(null)

async function run(value?: string) {
  if (value) input.value = value
  error.value = ''
  result.value = null
  const domain = normalize(input.value)
  if (!domain) {
    error.value = 'Enter a domain name such as example.com.'
    return
  }
  busy.value = true
  try {
    result.value = await report(domain)
    name.value = domain
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'The server sent an answer this page could not read.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="rf" aria-label="Redacted RDAP fields">
    <form @submit.prevent="run()">
      <label for="rf-in">Domain</label>
      <input id="rf-in" v-model="input" type="text" inputmode="url" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="example.com" />
      <div class="rf-row">
        <button class="rf-main" type="submit" :disabled="busy">{{ busy ? 'Asking…' : 'Show hidden fields' }}</button>
        <button type="button" :disabled="busy" @click="run('stackoverflow.com')">stackoverflow.com</button>
        <button type="button" :disabled="busy" @click="run('wikipedia.org')">wikipedia.org</button>
      </div>
    </form>
    <div aria-live="polite">
      <p v-if="error" class="rf-error">{{ error }}</p>
      <template v-if="result">
        <p class="rf-head">{{ result.hidden.length ? `${result.hidden.length} hidden ${result.hidden.length === 1 ? 'field' : 'fields'} for ${name}` : `No hidden fields marked for ${name}` }}</p>
        <ul v-if="result.hidden.length">
          <li v-for="h in result.hidden" :key="h.field"><b>{{ h.field }}</b> <span>{{ h.how }}</span></li>
        </ul>
        <p v-else>The answer lists none. The registrar may simply leave contact details out without saying so.</p>
        <p v-if="result.placeholder">This registrar writes a placeholder into the field and sends no list of what it hid.</p>
        <p v-if="result.contact"><b>Reach the owner:</b> <a v-if="/^https?:/i.test(result.contact)" :href="result.contact" target="_blank" rel="noopener noreferrer nofollow">contact form of the registrar</a><template v-else>{{ result.contact }}, a relay address</template></p>
        <p v-if="result.abuse"><b>Report abuse:</b> {{ result.abuse }}</p>
        <p v-if="result.expires"><b>Expires:</b> {{ result.expires }}, not hidden</p>
        <p class="rf-note">Answered by {{ result.servers.join(' and ') }}.</p>
      </template>
    </div>
    <p class="rf-note">Your browser asks the registry and the registrar directly. Nothing goes through this site.</p>
  </section>
</template>

<style scoped>
.rf { margin: 24px 0; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.rf p { margin: 12px 0 0; line-height: 1.55; overflow-wrap: anywhere; }
.rf label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 600; }
.rf input { display: block; width: 100%; height: 46px; padding: 0 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font: 16px var(--vp-font-family-mono); color: var(--sd-ink); }
.rf :is(input, button):focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.rf-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.rf button { min-height: 42px; padding: 0 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-size: 14px; }
.rf button:hover { border-color: var(--sd-blue); }
.rf .rf-main { border-color: var(--sd-blue); background: var(--sd-blue); color: #fff; font-weight: 600; }
.rf button:disabled { opacity: 0.6; }
.rf .rf-error { padding: 12px 14px; border: 1px solid oklch(0.769 0.185 78.17 / 0.5); border-radius: calc(var(--sd-radius) - 2px); background: oklch(0.769 0.185 78.17 / 0.1); }
.rf .rf-head { margin-top: 18px; font-size: 17px; font-weight: 600; }
.rf ul { margin: 10px 0 0; padding: 0; list-style: none; }
.rf li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 16px; margin: 0; padding: 8px 0; border-top: 1px solid var(--sd-line); font-size: 15px; line-height: 1.45; }
.rf li b { font-weight: 600; }
.rf li span { color: var(--sd-mute); }
.rf .rf-note { font-size: 13.5px; color: var(--sd-mute); }
</style>
