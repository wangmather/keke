import { buildDb } from '../src/mock/db.js'
import { buildPlan, compareStrategies, DEFAULT_PARAMS } from '../src/utils/replenishment.js'
const db = buildDb()
const low = db.policies.filter(p => p.currentQty + (p.onWayQty||0) <= p.reorderPoint)
const stockout = db.policies.reduce((s,p) => s + (p.historyStockoutTimes||0), 0)
const plan = buildPlan(db.policies, db.consumption, DEFAULT_PARAMS)
const cmp = compareStrategies(db.policies, db.consumption, [{name:'当前',leadTime:2,safetyDays:3},{name:'激进',leadTime:1,safetyDays:1},{name:'保守',leadTime:3,safetyDays:6}])
const scenes = {}
for (const p of db.policies) scenes[p.scene] = (scenes[p.scene]||0)+1
console.log(JSON.stringify({ policies: db.policies.length, materials: db.materials.length, lowCount: low.length, stockout, planRows: plan.length, planQty: plan.reduce((s,r)=>s+r.suggestQty,0), planValue: Math.round(plan.reduce((s,r)=>s+r.suggestValue,0)), scenes, compare: cmp }, null, 1))