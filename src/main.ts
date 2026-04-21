import '@mdi/font/css/materialdesignicons.css'
import "./assets/main.css"

import { createApp } from "vue"
import { createPinia } from "pinia"
import App from "./App.vue"
import { initVuetify, initVueMathjax } from '@/plugins'

const pinia = createPinia()
const app = createApp(App)
app.use(pinia)
app.use(initVuetify())
app.use(initVueMathjax())

if (import.meta.env.DEV || import.meta.env.VITE_E2E === 'true') {
  window.__pinia = pinia
}

app.mount("#app")
