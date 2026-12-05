import { buildDb } from '../mock/db'

// 统一接口层：当前为本地 mock 实现，后续可整体替换为 axios/HTTP 调用
const delay = (ms = 120) => new Promise((resolve) => setTimeout(() => resolve(), ms))

let cache = null
function db() {
  if (!cache) cache = buildDb()
  return cache
}

export const api = {
  async login(username, password) {
    await delay(260)
    const user = db().users.find((u) => u.username === username && u.password === 'demo$spd2026')
    if (!user) throw new Error('用户名或口令不正确')
    const { password: pwd, ...safe } = user
    return { user: safe, token: 'mock-token-' + Date.now() }
  },
  async fetchBootstrap() {
    await delay(220)
    const d = db()
    return {
      generatedAt: d.generatedAt,
      departments: d.departments,
      materials: d.materials,
      policies: d.policies,
      consumption: d.consumption,
      lots: d.lots,
      codes: d.codes,
      usages: d.usages,
      requisitions: d.requisitions,
      ledger: d.ledger
    }
  },
  async fetchReplenishmentPlan(params) {
    await delay(180)
    const d = db()
    const { buildPlan } = await import('../utils/replenishment')
    return buildPlan(d.policies, d.consumption, params)
  }
}

export default api
