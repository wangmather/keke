import { mulberry32 } from '../mock/seed.js'

// 定数补货核心算法：全部为纯函数，便于单元测试与规则调整
export const DEFAULT_PARAMS = {
  windowDays: 30,   // 消耗速率统计窗口（天）
  leadTime: 2,      // 配送周期（天）
  safetyDays: 3,    // 安全库存覆盖天数
  horizonDays: 30,  // 策略模拟前瞻天数
  costFactor: 1.0   // 积压金额折算系数（保管成本）
}

export function hashCode(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

export function seriesOf(consumption, policyId) {
  const hit = consumption.find((c) => c.policyId === policyId)
  return hit ? hit.series : []
}

// 消耗速率：窗口内日均消耗量（剔除最后一天未完整统计的影响）
export function velocity(series, windowDays = DEFAULT_PARAMS.windowDays) {
  if (!series || !series.length) return 0
  const days = Number.isFinite(windowDays) && windowDays > 0 ? windowDays : DEFAULT_PARAMS.windowDays
  const w = Math.min(days, series.length)
  const slice = series.slice(series.length - w)
  const sum = slice.reduce((s, v) => s + v, 0)
  return Number((sum / w).toFixed(3))
}

// 补货点 = 日均消耗 × (配送周期 + 安全天数)
export function reorderPoint(v, params) {
  return Number((v * (params.leadTime + params.safetyDays)).toFixed(2))
}

// 目标库存（定数上限）不得低于配送周期内消耗
export function targetStock(policy, v, params) {
  const need = Math.ceil(v * (params.leadTime + params.safetyDays + 2))
  return Math.max(policy.maxQty, need)
}

// 单条定数补货建议
export function suggest(policy, series, params = DEFAULT_PARAMS) {
  params = { ...DEFAULT_PARAMS, ...params }
  const v = velocity(series, params.windowDays)
  const rop = reorderPoint(v, params)
  const onHand = policy.currentQty
  const inTransit = policy.onWayQty || 0
  const available = onHand + inTransit
  const targetRaw = targetStock(policy, v, params)
  const target = policy.maxQty // 定数补货：一次补足至科室定数上限
  const ropRaw = Number(rop.toFixed(2))
  const need = available <= rop ? Math.max(0, target - available) : 0
  const shortage = targetRaw > policy.maxQty
  let reason = '库存高于补货点，暂不补货'
  if (need > 0) {
    if (available < policy.reorderPoint) reason = '低于系统补货点 ' + policy.reorderPoint + '，触发补货'
    else reason = '低于计算补货点 ' + ropRaw + '，触发补货'
  }
  if (shortage) reason += '；计算目标库存 ' + targetRaw + ' 已超定数上限 ' + policy.maxQty + '，建议复核定数'
  return {
    policyId: policy.id,
    deptId: policy.deptId,
    deptName: policy.deptName,
    materialId: policy.materialId,
    materialName: policy.materialName,
    code: policy.code,
    unit: policy.unit,
    price: policy.price,
    highValue: policy.highValue,
    currentQty: onHand,
    onWayQty: inTransit,
    maxQty: policy.maxQty,
    oldReorderPoint: policy.reorderPoint,
    velocity: v,
    rop: ropRaw,
    target: target,
    targetRaw: targetRaw,
    shortage: shortage,
    suggestQty: need,
    suggestValue: Number((need * policy.price).toFixed(2)),
    reason
  }
}

// 策略模拟：以确定性随机数复现未来消耗，比较断货与积压
export function simulate(policy, series, params = DEFAULT_PARAMS) {
  params = { ...DEFAULT_PARAMS, ...params }
  const rnd = mulberry32(hashCode(policy.id + '|' + params.leadTime + '|' + params.safetyDays + '|' + params.windowDays))
  const v = velocity(series, params.windowDays)
  const ropRaw = reorderPoint(v, params)
  const rop = Math.min(ropRaw, policy.maxQty)
  const targetRaw = targetStock(policy, v, params)
  const target = policy.maxQty // 定数补货：一次补足至科室定数上限
  let stock = policy.currentQty
  const pipeline = [{ day: params.leadTime, qty: policy.onWayQty || 0 }]
  let stockoutTimes = 0
  let stockoutDays = 0
  let unmetQty = 0
  let excessValueSum = 0
  let stockValueSum = 0
  for (let day = 0; day < params.horizonDays; day++) {
    const arrivals = pipeline.filter((p) => p.day === day).reduce((s, p) => s + p.qty, 0)
    for (let i = pipeline.length - 1; i >= 0; i--) {
      if (pipeline[i].day <= day) pipeline.splice(i, 1)
    }
    const available = stock + arrivals
    const weekday = (day + 3) % 7
    const factor = weekday === 0 || weekday === 6 ? 0.72 : 1.05
    const demand = Math.max(0, Math.round(v * factor * (0.7 + rnd() * 0.7)))
    const served = Math.min(demand, available)
    if (served < demand) {
      stockoutTimes += 1
      stockoutDays += 1
      unmetQty += demand - served
    }
    stock = available - served
    if (stock <= rop) {
      const need = Math.max(0, target - stock - pipeline.reduce((s, p) => s + p.qty, 0))
      if (need > 0) pipeline.push({ day: day + params.leadTime, qty: need })
    }
    excessValueSum += Math.max(0, stock - policy.maxQty) * policy.price * params.costFactor
    stockValueSum += stock * policy.price
  }
  return {
    stockoutTimes,
    stockoutDays,
    unmetQty,
    excessValue: Number((excessValueSum / params.horizonDays).toFixed(2)),
    avgStockValue: Number((stockValueSum / params.horizonDays).toFixed(2)),
    rop: Number(rop.toFixed(2)),
    ropRaw: Number(ropRaw.toFixed(2)),
    target: target,
    targetRaw: targetRaw,
    shortage: targetRaw > policy.maxQty,
    velocity: v
  }
}

// 多策略对比：同一批定数在不同参数下的断货次数与积压金额
export function compareStrategies(policies, consumption, paramSets) {
  const rows = paramSets.map((raw) => {
    const params = { ...DEFAULT_PARAMS, ...raw }
    let stockout = 0
    let excess = 0
    let unmet = 0
    let avgStock = 0
    let count = 0
    for (const p of policies) {
      const series = seriesOf(consumption, p.id)
      if (!series.length) continue
      const sim = simulate(p, series, params)
      stockout += sim.stockoutTimes
      excess += sim.excessValue
      unmet += sim.unmetQty
      avgStock += sim.avgStockValue
      count += 1
    }
    let shortageCount = 0
    for (const p of policies) {
      const series = seriesOf(consumption, p.id)
      if (!series.length) continue
      const sim = simulate(p, series, params)
      if (sim.shortage) shortageCount += 1
    }
    return {
      name: params.name || ('配送' + params.leadTime + '天/安全' + params.safetyDays + '天'),
      leadTime: params.leadTime,
      safetyDays: params.safetyDays,
      windowDays: params.windowDays,
      stockoutTimes: stockout,
      unmetQty: unmet,
      excessValue: Number(excess.toFixed(2)),
      avgStockValue: Number((count ? avgStock / count : 0).toFixed(2)),
      shortageCount,
      sampleCount: count
    }
  })
  return rows
}

// 补货建议回测：用最近 N 天实际日均消耗外推 leadTime + safetyDays 的需求，
// 将“应补 / 不应补”与算法建议逐条比对。纯函数，供页面与单元测试共用。
export function backtestAccuracy(rows, consumption, params = DEFAULT_PARAMS, validationDays = 7) {
  params = { ...DEFAULT_PARAMS, ...params }
  let hit = 0
  let correctIdle = 0
  let falsePositive = 0
  let miss = 0

  for (const r of rows) {
    const series = seriesOf(consumption, r.policyId)
    const w = Math.min(validationDays, series.length)
    const avg = w ? series.slice(-w).reduce((a, b) => a + b, 0) / w : 0
    const demand = avg * (params.leadTime + params.safetyDays)
    const available = r.currentQty + (r.onWayQty || 0)
    const shouldReplenish = available < demand
    const recommended = r.suggestQty > 0

    if (shouldReplenish && recommended) hit += 1
    else if (!shouldReplenish && !recommended) correctIdle += 1
    else if (!shouldReplenish && recommended) falsePositive += 1
    else miss += 1
  }

  const validated = rows.length
  return {
    rate: validated ? Number((((hit + correctIdle) / validated) * 100).toFixed(1)) : 0,
    validated,
    hitCount: hit,
    correctIdle,
    falsePositive,
    missCount: miss,
    validationDays
  }
}

// 补货计划：按科室聚合 + 明细
export function buildPlan(policies, consumption, params = DEFAULT_PARAMS) {
  const rows = []
  for (const p of policies) {
    const series = seriesOf(consumption, p.id)
    if (!series.length) continue
    rows.push(suggest(p, series, params))
  }
  rows.sort((a, b) => b.suggestQty - a.suggestQty || b.suggestValue - a.suggestValue)
  return rows
}
