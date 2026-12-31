<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { code, problem, type Draft, type Format } from './slack'

const FORMATS: { id: Format; label: string }[] = [
  { id: 'curl', label: 'curl' },
  { id: 'python', label: 'Python' },
  { id: 'node', label: 'Node.js' },
  { id: 'json', label: 'JSON only' },
]

const draft = reactive<Draft>({ text: 'Backup finished & uploaded.', link: '', image: '', mention: 'none' })
const format = ref<Format>('curl')
const copied = ref(false)
const error = computed(() => problem(draft))
const output = computed(() => (error.value ? '' : code(draft, format.value)))

async function copy() {
  await navigator.clipboard.writeText(output.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}
</script>

<template>
  <section class="sm" aria-label="Build a Slack webhook message">
    <label class="sm-field">Message <textarea v-model="draft.text" rows="2" /></label>
    <div class="sm-pair">
      <label class="sm-field">Link <span>optional</span><input v-model="draft.link" type="url" placeholder="https://example.com/status" /></label>
      <label class="sm-field">Image <span>optional</span><input v-model="draft.image" type="url" placeholder="https://example.com/chart.png" /></label>
    </div>
    <div class="sm-pair">
      <label class="sm-field"
        >Notify
        <select v-model="draft.mention">
          <option value="none">Nobody in particular</option>
          <option value="here">@here</option>
          <option value="channel">@channel</option>
        </select>
      </label>
      <label class="sm-field"
        >Send it with
        <select v-model="format">
          <option v-for="f in FORMATS" :key="f.id" :value="f.id">{{ f.label }}</option>
        </select>
      </label>
    </div>
    <p v-if="error" class="sm-error" role="alert">{{ error }}</p>
    <div v-else class="sm-out">
      <button type="button" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
      <pre tabindex="0" aria-label="Result"><code>{{ output }}</code></pre>
    </div>
    <p class="sm-small">Nothing is sent from this page, and it never asks for your webhook URL. The code reads it from <code>SLACK_WEBHOOK_URL</code>.</p>
  </section>
</template>

<style scoped>
.sm { margin: 24px 0; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.sm-field { display: block; margin-bottom: 14px; font-size: 14px; font-weight: 600; color: var(--sd-ink); }
.sm-field span { font-weight: 400; color: var(--sd-mute); }
.sm-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; }
.sm :is(input, textarea, select) { display: block; width: 100%; margin-top: 6px; padding: 10px 12px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background-color: #fff; font: inherit; font-size: 16px; font-weight: 400; color: var(--sd-ink); }
.sm :is(input, select) { height: 44px; padding-block: 0; }
.sm select { appearance: auto; }
.sm textarea { resize: vertical; }
.sm :is(input, textarea, select, button, pre):focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.sm .sm-error { margin: 0; padding: 12px 14px; border: 1px solid oklch(0.769 0.185 78.17 / 0.45); border-radius: calc(var(--sd-radius) - 2px); background: oklch(0.769 0.185 78.17 / 0.1); font-size: 15px; }
.sm-out { position: relative; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; }
.sm-out pre { margin: 0; padding: 48px 14px 14px; overflow-x: auto; font-family: var(--vp-font-family-mono); font-size: 13.5px; line-height: 1.55; }
.sm-out code { padding: 0; background: none; font-size: inherit; color: var(--sd-ink); }
.sm-out button { position: absolute; top: 8px; right: 8px; height: 34px; padding: 0 14px; border-radius: calc(var(--sd-radius) - 2px); background: var(--sd-blue); color: #fff; font-size: 14px; font-weight: 600; }
.sm .sm-small { margin: 12px 0 0; font-size: 14px; line-height: 1.5; color: var(--sd-mute); }
@media (max-width: 480px) { .sm { padding: 14px; } .sm-pair { grid-template-columns: 1fr; } }
</style>
