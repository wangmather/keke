import { buildDb } from '../src/mock/db.js'
import { simulate, DEFAULT_PARAMS } from '../src/utils/replenishment.js'
const db = buildDb()
const rows = db.policies.map(p => ({ id: p.id, scene: p.scene, cur: p.currentQty, max: p.maxQty, rop: p.reorderPoint, v: 0, so: simulate(p, db.consumption.find(c=>c.policyId===p.id).series, DEFAULT_PARAMS).stockoutTimes }))
const byScene = {}
for (const r of rows) { byScene[r.scene] = byScene[r.scene] || { n: 0, so: 0, over: 0 }; byScene[r.scene].n++; byScene[r.scene].so += r.so; if (r.so > 0) byScene[r.scene].over++ }
const top = rows.slice().sort((a,b)=>b.so-a.so).slice(0,5)
console.log(JSON.stringify({ byScene, top }, null, 1))