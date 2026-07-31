import { createRouter, createWebHashHistory } from 'vue-router'
import PlatosView from '../views/PlatosView.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'platos',
      component: PlatosView
    }
  ]
})