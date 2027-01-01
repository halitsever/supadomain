<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { compose, problem, random, test, uri, type Options } from './mongo-compose'

const options = reactive<Options>({ version: '8.0', user: 'admin', password: 'change-me', database: 'app', inside: false })
const copied = ref('')
// The page is built once for everybody, so the password is made in the visitor's browser.
onMounted(() => (options.password = random()))

const wrong = computed(() => problem(options))
const parts = computed(() => [
  { title: 'compose.yaml', text: compose(options) },
  { title: 'Connection string for your app', text: uri(options) },
  { title: 'Test the login', text: test(options) },
])
async function copy(title: string, text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = title
  window.setTimeout(() => (copied.value = ''), 1600)
}
</script>

<template>
  <div class="mc">
    <div class="mc-grid">
      <label>MongoDB version
        <select v-model="options.version">
          <option value="9.0">9.0, the newest</option>
          <option value="8.0">8.0</option>
          <option value="7.0">7.0, until August 2027</option>
        </select>
      </label>
      <label>Your app runs
        <select v-model="options.inside">
          <option :value="false">on this machine</option>
          <option :value="true">in the same compose file</option>
        </select>
      </label>
      <label>User name <input v-model="options.user" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label>Database <input v-model="options.database" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    </div>
    <label for="mc-pw">Password</label>
    <div class="mc-pw">
      <input id="mc-pw" v-model="options.password" type="text" autocomplete="off" autocapitalize="off" spellcheck="false">
      <button type="button" @click="options.password = random()">New password</button>
    </div>
    <p v-if="wrong" role="alert">{{ wrong }}</p>
    <template v-else>
      <div v-for="part in parts" :key="part.title">
        <div class="mc-head"><strong>{{ part.title }}</strong><button type="button" :aria-label="`Copy: ${part.title}`" @click="copy(part.title, part.text)">{{ copied === part.title ? 'Copied' : 'Copy' }}</button></div>
        <pre tabindex="0" :aria-label="part.title"><code>{{ part.text }}</code></pre>
      </div>
    </template>
    <p class="mc-small">The password is made in your browser and is not sent anywhere.</p>
  </div>
</template>

<style scoped>
.mc { margin: 20px 0 8px; padding: 20px; border: 1px solid var(--sd-line); border-radius: var(--sd-radius); background: var(--sd-sidebar); }
.mc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
.mc label { display: block; font-size: 13px; font-weight: 600; color: var(--sd-mute); }
.mc :is(input, select) { display: block; width: 100%; height: 44px; margin-top: 6px; padding: 0 12px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; color: var(--sd-ink); font: inherit; font-size: 16px; font-weight: 400; }
.mc select { appearance: auto; }
.mc :is(input, select):focus { border-color: var(--sd-blue); outline: none; box-shadow: 0 0 0 3px rgb(20 71 230 / 0.15); }
.mc-pw { display: flex; gap: 8px; align-items: end; }
.mc-pw input { flex: 1; min-width: 0; font-family: var(--vp-font-family-mono); }
.mc button { flex: none; min-height: 44px; padding: 0 14px; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; font-size: 14px; font-weight: 600; }
.mc button:focus-visible, .mc pre:focus-visible { outline: 2px solid var(--sd-blue); outline-offset: 2px; }
.mc-head { display: flex; align-items: center; justify-content: space-between; margin: 16px 0 8px; font-size: 14px; }
.mc pre { margin: 0; padding: 14px; overflow: auto; border: 1px solid var(--sd-line); border-radius: calc(var(--sd-radius) - 2px); background: #fff; }
.mc pre code { padding: 0; background: none; color: var(--sd-ink); font-size: 13px; line-height: 1.6; }
.mc p { margin: 12px 0 0; font-size: 14px; }
.mc .mc-small { color: var(--sd-mute); }
@media (max-width: 560px) { .mc { padding: 14px; } .mc-grid { grid-template-columns: 1fr; } .mc-pw { flex-wrap: wrap; } .mc-pw input { flex-basis: 100%; } }
</style>
