<script setup lang="ts">
import { computed, ref } from 'vue'
import { names, schedule, script, type Alert } from './monitor'

const text = ref('example.com\nexample.org')
const days = ref(30)
const alert = ref<Alert>('slack')
const copied = ref('')

const list = computed(() => names(text.value))
const warn = computed(() => Math.min(365, Math.max(1, Math.round(Number(days.value)) || 30)))
const parts = computed(() => {
  if (!list.value.good.length) return []
  return [
    { id: 'script', name: 'check-domains.sh', code: script(list.value.good, warn.value, alert.value) },
    { id: 'plan', name: alert.value === 'github' ? '.github/workflows/domains.yml' : 'Line for crontab -e', code: schedule(alert.value) },
  ]
})

async function copy(id: string, code: string) {
  await navigator.clipboard.writeText(code)
  copied.value = id
  setTimeout(() => (copied.value = ''), 1600)
}
</script>

<template>
  <section class="ms" aria-label="Build a domain expiration monitor">
    <label class="ms-field">Domains <textarea v-model="text" rows="4" spellcheck="false" autocapitalize="off" autocomplete="off" /></label>
    <div class="ms-pair">
      <label class="ms-field">Warn this many days before <input v-model="days" type="number" min="1" max="365" /></label>
      <label class="ms-field"
        >Send the warning to
        <select v-model="alert">
          <option value="slack">Slack</option>
          <option value="discord">Discord</option>
          <option value="ntfy">ntfy (phone)</option>
          <option value="github">Email from GitHub Actions</option>
        </select>
      </label>
    </div>
    <p v-if="list.bad.length" class="ms-error" role="alert">Left out, not a domain name: {{ list.bad.slice(0, 5).join(', ') }}</p>
    <p v-if="!parts.length" class="ms-small">Add at least one domain, such as example.com.</p>
    <div v-for="part in parts" :key="part.id" class="ms-out">
      <div class="ms-head">
        <strong>{{ part.name }}</strong>
        <button type="button" :aria-label="`Copy ${part.name}`" @click="copy(part.id, part.code)">{{ copied === part.id ? 'Copied' : 'Copy' }}</button>
      </div>
      <pre tabindex="0" :aria-label="part.name"><code>{{ part.code }}</code></pre>
    </div>
    <p class="ms-small">Your list stays in this page.</p>
  </section>
</template>

<style scoped>
.ms { margin: 24px 0; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.ms-field { display: block; margin-bottom: 14px; font-size: 14px; font-weight: 600; color: var(--sd-ink); }
.ms-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; }
.ms :is(input, textarea, select) { display: block; width: 100%; margin-top: 6px; padding: 10px 12px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background-color: #fff; font: inherit; font-size: 16px; font-weight: 400; color: var(--sd-ink); }
.ms :is(input, select) { height: 44px; padding-block: 0; }
.ms select { appearance: auto; }
.ms textarea { resize: vertical; }
.ms :is(input, textarea, select, button, pre):focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.ms .ms-error { margin: 0 0 14px; padding: 12px 14px; border: 1px solid oklch(0.769 0.185 78.17 / 0.45); border-radius: calc(var(--sd-radius) - 2px); background: oklch(0.769 0.185 78.17 / 0.1); font-size: 15px; }
.ms-out { margin-bottom: 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; }
.ms-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 8px 8px 14px; border-bottom: 1px solid var(--sd-line); font-size: 14px; overflow-wrap: anywhere; }
.ms-out pre { max-height: 340px; margin: 0; padding: 14px; overflow: auto; font-family: var(--vp-font-family-mono); font-size: 13.5px; line-height: 1.55; }
.ms-out code { padding: 0; background: none; font-size: inherit; color: var(--sd-ink); }
.ms-out button { flex: none; height: 34px; padding: 0 14px; border-radius: calc(var(--sd-radius) - 2px); background: var(--sd-blue); color: #fff; font-size: 14px; font-weight: 600; }
.ms .ms-small { margin: 12px 0 0; font-size: 14px; line-height: 1.5; color: var(--sd-mute); }
@media (max-width: 480px) { .ms { padding: 14px; } .ms-pair { grid-template-columns: 1fr; } }
</style>
