import { defineStore } from 'pinia'
import api from '../api'

const SESSION_KEY = 'spd-session-v1'

export const ROLE_LABELS = {
  admin: '中心库管理员',
  keeper: '中心库库管',
  nurse: '科室护士长',
  doctor: '手术使用登记',
  auditor: '合规审计'
}

// 权限矩阵：最小权限原则，页面级 + 操作级
export const PERMISSIONS = {
  admin: ['dashboard', 'material', 'requisition', 'replenishment', 'trace', 'expiry', 'cost', 'system'],
  keeper: ['dashboard', 'material', 'requisition', 'replenishment', 'expiry', 'cost'],
  nurse: ['dashboard', 'material', 'requisition', 'trace', 'expiry', 'cost'],
  doctor: ['trace'],
  auditor: ['dashboard', 'trace', 'expiry', 'cost', 'system']
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: '',
    loading: false,
    error: ''
  }),
  getters: {
    isLoggedIn: (s) => !!s.token,
    role: (s) => (s.user ? s.user.role : ''),
    roleName: (s) => (s.user ? s.user.roleName : ''),
    deptId: (s) => (s.user ? s.user.deptId : ''),
    deptName: (s) => (s.user ? s.user.deptName : ''),
    menus: (s) => (s.user ? PERMISSIONS[s.user.role] || [] : [])
  },
  actions: {
    restore() {
      try {
        const raw = localStorage.getItem(SESSION_KEY)
        if (raw) {
          const saved = JSON.parse(raw)
          this.user = saved.user
          this.token = saved.token
        }
      } catch (e) {
        localStorage.removeItem(SESSION_KEY)
      }
    },
    async login(username, password) {
      this.loading = true
      this.error = ''
      try {
        const res = await api.login(username, password)
        this.user = res.user
        this.token = res.token
        localStorage.setItem(SESSION_KEY, JSON.stringify({ user: res.user, token: res.token }))
        return res.user
      } catch (e) {
        this.error = e.message || '登录失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    logout() {
      this.user = null
      this.token = ''
      localStorage.removeItem(SESSION_KEY)
    },
    can(access) {
      return this.menus.includes(access)
    }
  }
})
