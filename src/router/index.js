import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  { path: '/login', name: 'login', component: () => import('../views/Login.vue'), meta: { public: true, title: '登录' } },
  {
    path: '/',
    component: () => import('../layout/AppLayout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('../views/Dashboard.vue'), meta: { access: 'dashboard', title: '运行看板' } },
      { path: 'material', name: 'material', component: () => import('../views/MaterialArchive.vue'), meta: { access: 'material', title: '耗材档案与定数' } },
      { path: 'requisition', name: 'requisition', component: () => import('../views/Requisition.vue'), meta: { access: 'requisition', title: '申领与配送' } },
      { path: 'replenishment', name: 'replenishment', component: () => import('../views/Replenishment.vue'), meta: { access: 'replenishment', title: '定数补货建议' } },
      { path: 'trace', name: 'trace', component: () => import('../views/Trace.vue'), meta: { access: 'trace', title: '一物一码追溯' } },
      { path: 'expiry', name: 'expiry', component: () => import('../views/Expiry.vue'), meta: { access: 'expiry', title: '效期预警' } },
      { path: 'cost', name: 'cost', component: () => import('../views/CostReport.vue'), meta: { access: 'cost', title: '消耗结算与成本报表' } },
      { path: 'system', name: 'system', component: () => import('../views/SystemConsole.vue'), meta: { access: 'system', title: '权限与操作日志' } }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!auth.user) auth.restore()
  if (to.meta.public) return true
  if (!auth.isLoggedIn) return { path: '/login', query: { redirect: to.fullPath } }
  if (to.meta.access && !auth.can(to.meta.access)) {
    return { path: '/dashboard' }
  }
  return true
})

router.afterEach((to) => {
  document.title = (to.meta.title ? to.meta.title + ' - ' : '') + '医院科室耗材 SPD 二级库管理系统'
})

export default router
