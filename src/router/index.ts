// Router básico con una sola ruta para la vista de la carta.

import { createRouter, createWebHistory } from 'vue-router'
import PlatosView from '../views/PlatosView.vue'

const routes = [
  {
    path: '/',
    name: 'Platos',
    component: PlatosView
  }
]

export const router = createRouter({
  history: createWebHistory(),
  routes
})