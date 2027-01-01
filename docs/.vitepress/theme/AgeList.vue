<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { age, toCsv, type AgeRow } from './age-list'
import { checkAll, MOST, readNames, save } from './expiry-list'

const text = ref('')
const rows = ref<AgeRow[]>([])
const busy = ref(false)
const message = ref('')
let run = 0

const done = computed(() => rows.value.filter((row) => row.state === 'done').length)
const found = computed(() => rows.value.filter((row) => row.registered).length)
const fmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })

async function check() {
  const { names, over, bad } = readNames(text.value)
  message.value = !names.length ? 'Write at least one domain, such as example.com.' : [over ? `Only the first ${MOST} are checked. ${over} left out.` : '', bad.length ? `Not a domain: ${bad.slice(0, 5).join(', ')}.` : ''].join(' ').trim()
  if (!names.length) return
  const mine = ++run
  busy.value = true
  rows.value = names.map((name) => ({ name, registered: null, note: '', state: 'waiting' }))
  try {
    await checkAll(names, ({ name, expires, note, state }) => {
      rows.value = rows.value.map((old) => (old.name === name ? { name, registered: expires, note, state } : old))
    }, () => run !== mine, 800, 'registration')
  } catch {
    if (run === mine) { message.value = "Could not load IANA's list of registry servers. Check your connection and try again."; rows.value = [] }
  }
  if (run === mine) busy.value = false
}
function stop() {
  run++
  busy.value = false
  rows.value = rows.value.filter((row) => row.state === 'done')
}
onBeforeUnmount(() => run++)
</script>

<template>
  <div class="al">
    <form @submit.prevent="check">
      <label for="al-in">Domains, one per line (up to {{ MOST }})</label>
      <textarea id="al-in" v-model="text" rows="4" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="example.com&#10;wikipedia.org"></textarea>
      <div class="al-row">
        <button type="submit" class="al-main" :disabled="busy">{{ busy ? `Checking, ${done} of ${rows.length}` : 'Check age' }}</button>
        <button v-if="busy" type="button" @click="stop">Stop</button>
      </div>
    </form>
    <div role="status">
      <p v-if="message" class="al-msg">{{ message }}</p>
      <p v-if="!busy && rows.length" class="al-msg">{{ found }} of {{ rows.length }} with a registration date.</p>
    </div>
    <ul v-if="rows.length">
      <li v-for="row in rows" :key="row.name" :data-tone="row.registered ? 'ok' : 'unknown'">
        <b>{{ row.name }}</b>
        <span v-if="row.registered">{{ age(row.registered) }}, since {{ fmt.format(row.registered) }}</span>
        <span v-else>{{ row.state === 'waiting' ? 'Waiting…' : row.note }}</span>
      </li>
    </ul>
    <div v-if="!busy && found" class="al-row">
      <button type="button" @click="save('domain-age.csv', 'text/csv', toCsv(rows))">Save as CSV</button>
    </div>
  </div>
</template>

<style scoped>
.al { margin: 20px 0 8px; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.al label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 600; color: var(--sd-mute); }
.al textarea { display: block; width: 100%; padding: 10px 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; color: var(--sd-ink); font: inherit; font-size: 16px; line-height: 1.5; resize: vertical; }
.al textarea:focus { border-color: var(--sd-blue); outline: none; box-shadow: 0 0 0 3px rgb(20 71 230 / 0.15); }
.al-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.al button { min-height: 44px; padding: 0 16px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-weight: 600; }
.al button.al-main { border-color: var(--sd-blue); background: var(--sd-blue); color: #fff; }
.al button:disabled { opacity: 0.7; cursor: progress; }
.al button:focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.al .al-msg { margin: 12px 0 0; font-size: 14px; }
.al ul { margin: 14px 0 0; padding: 0; list-style: none; }
.al li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 16px; margin: 0 0 6px; padding: 10px 14px; border: 1px solid var(--sd-line); border-left: 4px solid var(--sd-blue); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-size: 15px; }
.al li[data-tone='unknown'] { border-left-color: var(--sd-mute); }
.al li b { overflow-wrap: anywhere; }
@media (max-width: 480px) { .al { padding: 14px; } }
</style>
