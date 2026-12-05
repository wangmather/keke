import { defineStore } from 'pinia'
import api from '../api'
import { buildPlan, compareStrategies, simulate, suggest, seriesOf, velocity } from '../utils/replenishment'
import { daysBetween, today } from '../utils/format'

const SNAPSHOT_KEY = 'spd-demo-snapshot-v1'

export const useSpdStore = defineStore('spd', {
  state: () => ({
    loading: false,
    ready: false,
    generatedAt: '',
    departments: [],
    materials: [],
    policies: [],
    consumption: [],
    lots: [],
    codes: [],
    usages: [],
    requisitions: [],
    ledger: [],
    logs: [],
    params: { windowDays: 30, leadTime: 2, safetyDays: 3, horizonDays: 30, costFactor: 1 }
  }),
  getters: {
    deptMap: (s) => Object.fromEntries(s.departments.map((d) => [d.id, d])),
    materialMap: (s) => Object.fromEntries(s.materials.map((m) => [m.id, m])),

    // 定数补货候选：可用库存低于补货点
    lowStockRows: (s) =>
      s.policies
        .filter((p) => p.currentQty + (p.onWayQty || 0) <= p.reorderPoint)
        .map((p) => ({ ...p, available: p.currentQty + (p.onWayQty || 0), gap: p.reorderPoint - p.currentQty - (p.onWayQty || 0) })),

    // 近效期预警：90 天 / 30 天 / 已过期
    expiryRows: (s) => {
      const base = today()
      return s.lots
        .map((l) => {
          const left = daysBetween(base, l.expiry)
          let level = '正常'
          if (left < 0) level = '已过期'
          else if (left <= 30) level = '30天预警'
          else if (left <= 90) level = '90天预警'
          return { ...l, daysLeft: left, level }
        })
        .filter((l) => l.level !== '正常')
        .sort((a, b) => a.daysLeft - b.daysLeft)
    },

    // 高值耗材扫码闭环率
    traceStats: (s) => {
      const total = s.codes.length
      const used = s.codes.filter((c) => c.status === '已使用').length
      const registered = s.usages.length
      return {
        total,
        used,
        registered,
        closureRate: total ? Number(((used / total) * 100).toFixed(1)) : 0,
        pending: total - used,
        unclosed: s.codes.filter((c) => c.status === '在库' || c.status === '已出库').length
      }
    },

    // 断货与积压基线指标
    baselineMetrics: (s) => {
      let stockout = 0
      let excess = 0
      for (const p of s.policies) {
        const series = seriesOf(s.consumption, p.id)
        if (!series.length) continue
        stockout += p.historyStockoutTimes || 0
        const sim = simulate(p, series, s.params)
        excess += sim.excessValue
      }
      return { stockoutTimes: stockout, excessValue: Number(excess.toFixed(2)) }
    },

    // 科室风险指标：断货次数与平均积压金额（双指标评价补货策略）
    deptRiskMetrics: (s) => {
      const map = new Map()
      for (const p of s.policies) {
        const cur = map.get(p.deptId) || { deptId: p.deptId, deptName: p.deptName, stockoutTimes: 0, excessValue: 0, avgStockValue: 0, count: 0 }
        const series = seriesOf(s.consumption, p.id)
        if (series.length) {
          const sim = simulate(p, series, s.params)
          cur.excessValue += sim.excessValue
          cur.avgStockValue += sim.avgStockValue
          cur.count += 1
        }
        cur.stockoutTimes += p.historyStockoutTimes || 0
        map.set(p.deptId, cur)
      }
      return Array.from(map.values()).map((r) => ({
        ...r,
        excessValue: Number(r.excessValue.toFixed(2)),
        avgStockValue: Number((r.count ? r.avgStockValue / r.count : 0).toFixed(2))
      }))
    },

    // 科室成本（按消耗金额汇总）
    deptCost: (s) => {
      const map = new Map()
      for (const c of s.consumption) {
        const p = s.policies.find((x) => x.id === c.policyId)
        if (!p) continue
        const amount = c.series.reduce((a, b) => a + b, 0) * p.price
        const cur = map.get(c.deptId) || { deptId: c.deptId, deptName: p.deptName, amount: 0, qty: 0, highValueAmount: 0, kinds: new Set() }
        cur.amount += amount
        cur.qty += c.series.reduce((a, b) => a + b, 0)
        if (p.highValue) cur.highValueAmount += amount
        cur.kinds.add(p.materialId)
        map.set(c.deptId, cur)
      }
      return Array.from(map.values())
        .map((r) => ({ ...r, kinds: r.kinds.size }))
        .sort((a, b) => b.amount - a.amount)
    }
  },
  actions: {
    async load() {
      this.loading = true
      try {
        const data = await api.fetchBootstrap()
        Object.assign(this, data)
        this.ready = true
        this.restoreSnapshot()
      } finally {
        this.loading = false
      }
    },
    restoreSnapshot() {
      try {
        const raw = localStorage.getItem(SNAPSHOT_KEY)
        if (!raw) return
        const snap = JSON.parse(raw)
        if (snap.policies) this.policies = snap.policies
        if (snap.ledger) this.ledger = snap.ledger
        if (snap.requisitions) this.requisitions = snap.requisitions
        if (snap.codes) this.codes = snap.codes
        if (snap.usages) this.usages = snap.usages
        if (snap.lots) this.lots = snap.lots
        if (snap.logs) this.logs = snap.logs
      } catch (e) {
        localStorage.removeItem(SNAPSHOT_KEY)
      }
    },
    persist() {
      const snap = {
        policies: this.policies,
        ledger: this.ledger.slice(0, 800),
        requisitions: this.requisitions,
        codes: this.codes,
        usages: this.usages,
        lots: this.lots,
        logs: this.logs.slice(0, 200)
      }
      try {
        localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snap))
      } catch (e) {
        // 超出配额时忽略，演示环境不阻断业务
      }
    },
    addLog(action, detail, operator) {
      this.logs.unshift({ ts: new Date().toISOString(), action, detail, operator: operator || '系统' })
      this.logs = this.logs.slice(0, 200)
    },
    resetDemo() {
      localStorage.removeItem(SNAPSHOT_KEY)
      this.load()
    },

    // 耗材档案与定数维护
    updatePolicy(payload) {
      const p = this.policies.find((x) => x.id === payload.id)
      if (!p) throw new Error('定数记录不存在')
      if (payload.maxQty != null) p.maxQty = Number(payload.maxQty)
      if (payload.reorderPoint != null) p.reorderPoint = Number(payload.reorderPoint)
      p.lastUpdated = today()
      this.addLog('定数调整', p.deptName + ' ' + p.materialName + ' 定数=' + p.maxQty + ' 补货点=' + p.reorderPoint)
      this.persist()
    },

    // 补货建议
    plan(params) {
      return buildPlan(this.policies, this.consumption, { ...this.params, ...(params || {}) })
    },
    suggestFor(policy, params) {
      return suggest(policy, seriesOf(this.consumption, policy.id), { ...this.params, ...(params || {}) })
    },
    compare(paramSets) {
      return compareStrategies(this.policies, this.consumption, paramSets.map((p) => ({ ...this.params, ...p })))
    },

    // 申领与配送
    createRequisition(deptId, items, operator) {
      const dept = this.deptMap[deptId]
      const seq = this.requisitions.length + 1
      const rq = {
        id: 'RQ' + String(20260000 + seq),
        deptId,
        deptName: dept ? dept.name : '',
        status: '待审核',
        createdAt: today(),
        applicant: operator,
        deliveryType: '中心库配送',
        warehouseKeeper: '',
        remark: '',
        items: items.map((it) => ({ ...it, receivedQty: 0 }))
      }
      this.requisitions.unshift(rq)
      this.addLog('发起申领', rq.id + ' ' + rq.deptName, operator)
      this.persist()
      return rq
    },
    auditRequisition(id, pass, operator) {
      const rq = this.requisitions.find((x) => x.id === id)
      if (!rq) throw new Error('申领单不存在')
      if (rq.status !== '待审核') throw new Error('当前状态不可审核：' + rq.status)
      rq.status = pass ? '已审核' : '已驳回'
      if (!pass) rq.remark = '定数不足或超定数驳回'
      this.addLog(pass ? '审核通过' : '审核驳回', rq.id + ' ' + rq.deptName, operator)
      this.persist()
    },
    dispatchRequisition(id, operator) {
      const rq = this.requisitions.find((x) => x.id === id)
      if (!rq) throw new Error('申领单不存在')
      if (rq.status !== '已审核') throw new Error('需先审核通过')
      rq.status = '配送中'
      rq.warehouseKeeper = operator
      this.addLog('出库配送', rq.id + ' ' + rq.deptName, operator)
      this.persist()
    },
    // 扫码入库（中心库 -> 科室二级库）
    scanIn(reqId, materialId, qty, batchNo, operator) {
      const rq = this.requisitions.find((x) => x.id === reqId)
      if (!rq) throw new Error('申领单不存在')
      if (rq.status !== '配送中') throw new Error('该申领单不处于配送中状态')
      const item = rq.items.find((it) => it.materialId === materialId)
      if (!item) throw new Error('申领单中无该耗材')
      const remain = item.qty - item.receivedQty
      const real = Math.min(Number(qty), remain)
      if (real <= 0) throw new Error('入库数量超出申领数量')
      item.receivedQty += real
      const policy = this.policies.find((p) => p.deptId === rq.deptId && p.materialId === materialId)
      if (policy) policy.currentQty += real
      this.ledger.unshift({
        id: 'LG' + Date.now(),
        ts: new Date().toISOString(),
        type: 'in',
        deptId: rq.deptId,
        deptName: rq.deptName,
        materialId,
        materialName: item.materialName,
        code: item.code,
        unit: item.unit,
        price: item.price,
        qty: real,
        way: '扫码',
        operator,
        batchNo: batchNo || '',
        remark: '扫码入库 ' + rq.id
      })
      if (rq.items.every((it) => it.receivedQty >= it.qty)) rq.status = '已签收'
      this.addLog('扫码入库', rq.id + ' ' + item.materialName + ' x' + real, operator)
      this.persist()
      return real
    },
    // 扫码出库（科室领用 / 高值耗材出库）
    scanOut(materialId, qty, batchNo, operator, deptId) {
      const policy = this.policies.find((p) => p.materialId === materialId && (!deptId || p.deptId === deptId))
      if (!policy) throw new Error('未找到该科室的耗材定数记录')
      const real = Number(qty)
      if (real <= 0) throw new Error('出库数量必须大于 0')
      if (policy.currentQty < real) throw new Error('库存不足，当前 ' + policy.currentQty + ' ' + policy.unit)
      policy.currentQty -= real
      this.ledger.unshift({
        id: 'LG' + Date.now(),
        ts: new Date().toISOString(),
        type: 'out',
        deptId: policy.deptId,
        deptName: policy.deptName,
        materialId,
        materialName: policy.materialName,
        code: policy.code,
        unit: policy.unit,
        price: policy.price,
        qty: real,
        way: '扫码',
        operator,
        batchNo: batchNo || '',
        remark: '扫码领用'
      })
      this.addLog('扫码出库', policy.deptName + ' ' + policy.materialName + ' x' + real, operator)
      this.persist()
      return real
    },
    // 高值耗材使用登记（患者-术式-批号）
    registerUsage(payload) {
      const code = this.codes.find((c) => c.code === payload.code)
      if (!code) throw new Error('该一物一码不存在')
      if (code.status === '已使用') throw new Error('该耗材已登记使用，不可重复登记')
      code.status = '已使用'
      code.usedAt = today()
      const usage = {
        id: 'U' + Date.now(),
        code: code.code,
        materialId: code.materialId,
        materialName: code.materialName,
        batchNo: payload.batchNo || code.batchNo,
        deptId: code.deptId,
        deptName: code.deptName,
        patientName: payload.patientName,
        patientNo: payload.patientNo,
        surgery: payload.surgery,
        usedAt: today(),
        operator: payload.operator
      }
      this.usages.unshift(usage)
      this.addLog('使用登记', code.code + ' ' + usage.materialName + ' ' + usage.deptName, payload.operator)
      this.persist()
      return usage
    }
  }
})
