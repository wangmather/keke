import { describe, it, expect } from 'vitest'
import { velocity, reorderPoint, targetStock, suggest, simulate, backtestAccuracy, DEFAULT_PARAMS } from './replenishment'

const policy = {
  id: 'P-T-1', deptId: 'T', deptName: '测试科', materialId: 'M1', materialName: '测试耗材', code: 'C1',
  unit: '盒', price: 100, highValue: false, maxQty: 30, reorderPoint: 9, currentQty: 4, onWayQty: 0
}
const series = new Array(60).fill(6)
const slowSeries = new Array(60).fill(1)

describe('定数补货核心规则', () => {
  it('消耗速率按窗口日均计算', () => {
    expect(velocity(series, 30)).toBe(6)
    expect(velocity([], 30)).toBe(0)
  })

  it('补货点 = 消耗速率 × (配送周期 + 安全天数)', () => {
    expect(reorderPoint(6, { leadTime: 2, safetyDays: 3 })).toBe(30)
  })

  it('目标库存不小于定数', () => {
    expect(targetStock(policy, 0.1, DEFAULT_PARAMS)).toBeGreaterThanOrEqual(policy.maxQty)
  })

  it('低于计算补货点时给出建议补货量', () => {
    const low = suggest(policy, series, DEFAULT_PARAMS)
    expect(low.suggestQty).toBeGreaterThan(0)
    expect(low.rop).toBe(30)
  })

  it('可用库存高于补货点时不触发补货', () => {
    const high = suggest({ ...policy, currentQty: 30 }, slowSeries, DEFAULT_PARAMS)
    expect(high.rop).toBe(5)
    expect(high.suggestQty).toBe(0)
  })

  it('在途库存计入可用量，不重复补货', () => {
    const withTransit = suggest({ ...policy, currentQty: 2, onWayQty: 20 }, slowSeries, DEFAULT_PARAMS)
    expect(withTransit.suggestQty).toBe(0)
  })

  it('建议补货量不会超过目标库存', () => {
    const s = suggest(policy, series, DEFAULT_PARAMS)
    expect(s.suggestQty).toBeLessThanOrEqual(s.target - s.currentQty + 1)
  })

  it('模拟结果可复现且统计口径稳定', () => {
    const a = simulate(policy, series, DEFAULT_PARAMS)
    const b = simulate(policy, series, DEFAULT_PARAMS)
    expect(a.stockoutTimes).toBe(b.stockoutTimes)
    expect(a.excessValue).toBe(b.excessValue)
    expect(a.stockoutTimes).toBeGreaterThanOrEqual(0)
  })

  it('安全天数越大补货点越高、建议量越大', () => {
    const loose = suggest(policy, series, { ...DEFAULT_PARAMS, safetyDays: 6 })
    const tight = suggest(policy, series, { ...DEFAULT_PARAMS, safetyDays: 1 })
    expect(loose.rop).toBeGreaterThan(tight.rop)
    expect(loose.suggestQty).toBeGreaterThanOrEqual(tight.suggestQty)
  })

  it('补货建议回测准确率按最近 7 天需求判定', () => {
    const rows = [
      { policyId: 'P1', currentQty: 5, onWayQty: 0, suggestQty: 0 },
      { policyId: 'P2', currentQty: 1, onWayQty: 0, suggestQty: 10 },
      { policyId: 'P3', currentQty: 8, onWayQty: 0, suggestQty: 3 }
    ]
    const consumption = [
      { policyId: 'P1', series: new Array(7).fill(1) },
      { policyId: 'P2', series: new Array(7).fill(2) },
      { policyId: 'P3', series: new Array(7).fill(1) }
    ]
    const result = backtestAccuracy(rows, consumption, { ...DEFAULT_PARAMS, leadTime: 1, safetyDays: 0 }, 7)
    expect(result.hitCount).toBe(1)
    expect(result.correctIdle).toBe(1)
    expect(result.falsePositive).toBe(1)
    expect(result.rate).toBe(66.7)
  })
})
