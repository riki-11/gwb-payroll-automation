import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

// Vuetify (still used by the email editors and dialogs)
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/dist/vuetify.min.css'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

import './style.css'
import { applyTokens, vuetifyTheme } from './theme/tokens'

applyTokens()

const app = createApp(App)

app.use(createVuetify({ components, directives, theme: vuetifyTheme }))
app.use(createPinia())
app.use(router)
app.mount('#app')
