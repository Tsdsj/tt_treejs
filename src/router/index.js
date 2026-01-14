import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'home', component: () => import('../pages/Home.vue') },
  { path: '/ar', name: 'ar', component: () => import('../pages/Particles.vue') },
  { path: '/wave', name: 'wave', component: () => import('../pages/WaveSimulation.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
