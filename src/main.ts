import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { MfeManager } from './mfe/mfe-manager'

const app = createApp(App)
const mfeManager = new MfeManager({ app, router })

mfeManager.registerMfe({
  name: 'my-fake-mfe',
  // Simulating a slower loading MFE
  loader: () =>
    new Promise((resolve) => {
      setTimeout(() => {
        import('./fake-mfe').then((mfe) => resolve(mfe.default))
      }, 2000)
    }),
})

app.use(createPinia())
app.use(router)

app.mount('#app')
