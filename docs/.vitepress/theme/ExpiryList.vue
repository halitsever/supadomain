<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { checkAll, daysLeft, MOST, readNames, save, sorted, toCalendar, toCsv, type Row } from './expiry-list'

const text = ref('')
const rows = ref<Row[]>([])
const busy = ref(false)
const message = ref('')
let run = 0

const done = computed(() => rows.value.filter((row) => row.state === 'done').length)
const list = computed(() => sorted(rows.value))
const dated = computed(() => rows.value.filter((row) => row.expires && daysLeft(row.expires) >= 0))
const fmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })

async function check() {
  const { names, over, bad } = readNames(text.value)
  message.value = !names.length ? 'Write at least one domain, such as example.com.' : [over ? `Only the first ${MOST} are checked. ${over} left out.` : '', bad.length ? `Not a domain: ${bad.slice(0, 5).join(', ')}.` : ''].join(' ').trim()
  if (!names.length) return
  const mine = ++run
  busy.value = true
  rows.value = names.map((name) => ({ name, expires: null, note: '', state: 'waiting' }))
  try {
    await checkAll(names, (row) => { rows.value = rows.value.map((old) => (old.name === row.name ? row : old)) }, () => run !== mine)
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

const left = (row: Row) => { const n = daysLeft(row.expires!); return n < 0 ? `expired ${-n} days ago` : n === 1 ? '1 day left' : `${n} days left` }
const tone = (row: Row) => { if (!row.expires) return 'unknown'; const n = daysLeft(row.expires); return n < 0 ? 'expired' : n <= 30 ? 'soon' : 'ok' }
</script>

<template>
  <div class="xl">
    <form @submit.prevent="check">
      <label for="xl-in">Domains, one per line (up to {{ MOST }})</label>
      <textarea id="xl-in" v-model="text" rows="4" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="example.com&#10;wikipedia.org"></textarea>
      <div class="xl-row">
        <button type="submit" class="xl-main" :disabled="busy">{{ busy ? `Checking, ${done} of ${rows.length}` : 'Check all' }}</button>
        <button v-if="busy" type="button" @click="stop">Stop</button>
      </div>
    </form>
    <div role="status">
      <p v-if="message" class="xl-msg">{{ message }}</p>
      <p v-if="!busy && rows.length" class="xl-msg">{{ rows.filter((row) => row.expires).length }} of {{ rows.length }} with a date, soonest first.</p>
    </div>
    <ul v-if="rows.length">
      <li v-for="row in list" :key="row.name" :data-tone="tone(row)">
        <b>{{ row.name }}</b>
        <span v-if="row.expires">{{ fmt.format(row.expires) }}, {{ left(row) }}</span>
        <span v-else>{{ row.state === 'waiting' ? 'Waiting…' : row.note }}</span>
      </li>
    </ul>
    <div v-if="!busy && rows.length" class="xl-row">
      <button v-if="dated.length" type="button" @click="save('domain-expiry.ics', 'text/calendar', toCalendar(rows))">Save calendar reminders</button>
      <button type="button" @click="save('domain-expiry.csv', 'text/csv', toCsv(rows))">Save as CSV</button>
    </div>
  </div>
</template>

<style scoped>
.xl { margin: 20px 0 8px; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.xl label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 600; color: var(--sd-mute); }
.xl textarea { display: block; width: 100%; padding: 10px 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; color: var(--sd-ink); font: inherit; font-size: 16px; line-height: 1.5; resize: vertical; }
.xl textarea:focus { border-color: var(--sd-blue); outline: none; box-shadow: 0 0 0 3px rgb(20 71 230 / 0.15); }
.xl-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.xl button { min-height: 44px; padding: 0 16px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-weight: 600; }
.xl button.xl-main { border-color: var(--sd-blue); background: var(--sd-blue); color: #fff; }
.xl button:disabled { opacity: 0.7; cursor: progress; }
.xl button:focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.xl .xl-msg { margin: 12px 0 0; font-size: 14px; }
.xl ul { margin: 14px 0 0; padding: 0; list-style: none; }
.xl li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 16px; margin: 0 0 6px; padding: 10px 14px; border: 1px solid var(--sd-line); border-left: 4px solid var(--sd-blue); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-size: 15px; }
.xl li[data-tone='soon'] { border-left-color: oklch(0.769 0.185 78.17); }
.xl li[data-tone='expired'] { border-left-color: oklch(0.577 0.245 27.325); }
.xl li[data-tone='unknown'] { border-left-color: var(--sd-mute); }
.xl li b { overflow-wrap: anywhere; }
@media (max-width: 480px) { .xl { padding: 14px; } }
</style>
