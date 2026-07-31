// Punto de entrada que monta la app Vue con el router.

import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'

createApp(App).use(router).mount('#app')