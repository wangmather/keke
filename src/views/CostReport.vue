<template>
  <div class="page" v-loading="spd.loading">
    <div class="page-head">
      <div>
        <h2 class="page-title">消耗结算与科室成本报表</h2>
        <p class="page-desc">
          统计期间：近 {{ periodDays }} 天（{{ periodLabel }}） ·
          覆盖 {{ spd.departments.length }} 个科室二级库 · {{ spd.materials.length }} 个耗材品规 ·
          结算口径：消耗 = 出库流水数量 × 出库时单价，按科室归集。
        </p>
      </div>
      <div class="toolbar">
        <el-button type="primary" plain @click="exportDeptCsv">导出科室维度 CSV</el-button>
        <el-button :disabled="!categoryRows.length" @click="exportCategoryCsv">导出分类维度 CSV</el-button>
        <el-button @click="refresh">刷新数据</el-button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background:#2f8df5"><el-icon><Money /></el-icon></div>
        <div>
          <div class="stat-value">{{ wan(kpi.totalAmount) }}</div>
          <div class="stat-label">统计期消耗总额（元）</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e25757"><el-icon><Postcard /></el-icon></div>
        <div>
          <div class="stat-value">{{ kpi.highRatio }}%</div>
          <div class="stat-label">高值耗材金额占比</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><OfficeBuilding /></el-icon></div>
        <div>
          <div class="stat-value">{{ wan(kpi.avgPerDept) }}</div>
          <div class="stat-label">单科室均次消耗（元）</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#7a6cf0"><el-icon><Files /></el-icon></div>
        <div>
          <div class="stat-value">{{ kpi.kinds }}</div>
          <div class="stat-label">消耗品种数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><Trophy /></el-icon></div>
        <div>
          <div class="stat-value nowrap" style="font-size:18px">{{ kpi.topDept }}</div>
          <div class="stat-label">消耗金额最高科室</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#118a9c"><el-icon><Warning /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.lowStockRows.length }}</div>
          <div class="stat-label">低于补货点品种数</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>统计口径筛选</span>
        <span class="muted tiny">科室 / 分类 / 高值筛选同时作用于主表、分类表与图表</span>
      </div>
      <div class="toolbar">
        <el-radio-group v-model="periodDays">
          <el-radio-button :value="30">近 30 天</el-radio-button>
          <el-radio-button :value="60">近 60 天</el-radio-button>
          <el-radio-button :value="90">近 90 天</el-radio-button>
        </el-radio-group>
        <el-select v-model="deptFilter" style="width:220px" filterable>
          <el-option label="全部科室" value="全部" />
          <el-option v-for="d in spd.departments" :key="d.id" :label="d.name" :value="d.id" />
        </el-select>
        <el-select v-model="categoryFilter" style="width:200px" filterable>
          <el-option label="全部分类" value="全部" />
          <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
        </el-select>
        <el-checkbox v-model="highOnly">仅高值耗材</el-checkbox>
        <el-button @click="resetFilters">重置筛选</el-button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>科室成本主表（按消耗金额排序）</span>
        <span class="muted tiny">金额占比以统计期消耗总额为分母</span>
      </div>
      <el-table :data="deptRows" size="small" stripe>
        <el-table-column prop="deptName" label="科室" width="140" show-overflow-tooltip />
        <el-table-column label="消耗金额（元）" width="130" align="right">
          <template #default="{ row }">{{ money(row.amount) }}</template>
        </el-table-column>
        <el-table-column label="消耗数量" width="110" align="right">
          <template #default="{ row }">{{ qtyText(row.qty) }}</template>
        </el-table-column>
        <el-table-column prop="kinds" label="品种数" width="80" align="right" />
        <el-table-column label="高值金额（元）" width="130" align="right">
          <template #default="{ row }">{{ money(row.highValueAmount) }}</template>
        </el-table-column>
        <el-table-column label="高值占比" width="90" align="right">
          <template #default="{ row }">{{ row.highRatio }}%</template>
        </el-table-column>
        <el-table-column label="金额占比" min-width="160">
          <template #default="{ row }">
            <el-progress :percentage="row.amountRatio" :stroke-width="10" :show-text="false" color="#2f8df5" />
            <span class="muted tiny mono">{{ row.amountRatio }}%</span>
          </template>
        </el-table-column>
        <el-table-column prop="stockoutTimes" label="断货次数" width="90" align="right" />
        <el-table-column label="平均积压金额（元）" width="150" align="right">
          <template #default="{ row }">{{ money(row.avgExcess) }}</template>
        </el-table-column>
      </el-table>
    </div>

    <div class="card">
      <div class="card-title">
        <span>分类维度汇总（按耗材类别）</span>
        <span class="muted tiny">与科室维度合计一致，可用于核对结算口径</span>
      </div>
      <el-table :data="categoryRows" size="small" stripe>
        <el-table-column prop="category" label="耗材类别" min-width="160" />
        <el-table-column label="消耗金额（元）" width="140" align="right">
          <template #default="{ row }">{{ money(row.amount) }}</template>
        </el-table-column>
        <el-table-column label="消耗数量" width="120" align="right">
          <template #default="{ row }">{{ qtyText(row.qty) }}</template>
        </el-table-column>
        <el-table-column prop="kinds" label="品种数" width="90" align="right" />
        <el-table-column label="金额占比" min-width="160">
          <template #default="{ row }">
            <el-progress :percentage="row.ratio" :stroke-width="10" :show-text="false" color="#12a77a" />
            <span class="muted tiny mono">{{ row.ratio }}%</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="card">
      <div class="card-title">
        <span>成本结构分析</span>
        <span class="muted tiny">TOP10 科室消耗金额与高值 / 普通耗材金额结构</span>
      </div>
      <el-row :gutter="14">
        <el-col :span="14">
          <div class="muted tiny" style="margin-bottom:6px">TOP10 科室消耗金额（元）</div>
          <EChart :option="topDeptOption" height="320px" />
        </el-col>
        <el-col :span="10">
          <div class="muted tiny" style="margin-bottom:6px">高值耗材 vs 普通耗材金额占比</div>
          <EChart :option="highValuePieOption" height="320px" />
        </el-col>
      </el-row>
    </div>

    <div class="card">
      <div class="card-title"><span>结算口径说明</span></div>
      <div class="formula-box">
        <div><b>消耗金额公式：</b>单条消耗金额 = 出库流水数量 × 出库时单价；演示数据取定数记录单价（p.price）作为出库时单价。</div>
        <div><b>科室归集：</b>科室消耗金额 = Σ 该科室在统计期内全部出库记录金额；分类金额 = Σ 该类别全部出库记录金额；两者合计应相等。</div>
        <div><b>统计期：</b>统计期 = 近 N 天（N ∈ 30 / 60 / 90，默认 90）；消耗序列取自 spd.consumption 每条 90 天历史并截取最近 N 天。</div>
        <div><b>其他指标：</b>高值占比 = 高值耗材金额 ÷ 统计期消耗总额；金额占比 = 科室消耗金额 ÷ 统计期消耗总额；断货次数 = Σ 该科室定数记录 historyStockoutTimes；平均积压金额 = simulate(定数, 消耗序列, 系统参数).excessValue 在该科室各定数上的算术平均。</div>
        <div><b>与流水一致性：</b>扫码出入库台账（spd.ledger）覆盖近 20 天，其中出库记录 {{ ledgerOutCount }} 条、出库数量 {{ qtyText(ledgerOutQty) }}；近 20 天消耗序列出库量为 {{ qtyText(recentSeriesQty) }}，二者对应同一业务过程的两种记录粒度（流水为逐笔事件，消耗序列为按日汇总）。</div>
        <div><b>数据性质：</b>本课程设计原型使用构造脱敏演示数据，消耗金额、单价与断货历史均为模拟值，不作为真实成本核算依据。</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Files, Money, OfficeBuilding, Postcard, Trophy, Warning
} from '@element-plus/icons-vue'
import { useSpdStore } from '../stores/spd'
import EChart from '../components/EChart.vue'
import { money, wan, qtyText, today, shiftDate } from '../utils/format'
import { seriesOf, simulate } from '../utils/replenishment'

const spd = useSpdStore()

const periodDays = ref(90)
const deptFilter = ref('全部')
const categoryFilter = ref('全部')
const highOnly = ref(false)

onMounted(async () => {
  if (!spd.ready) await spd.load()
})

const periodLabel = computed(() => {
  const end = today()
  return shiftDate(end, -(periodDays.value - 1)) + ' ~ ' + end
})

const categories = computed(() => {
  const set = new Set()
  for (const m of spd.materials) set.add(m.category)
  return Array.from(set).sort()
})

// 定数级消耗记录：截取统计期内的消耗序列
const records = computed(() => {
  const out = []
  for (const p of spd.policies) {
    const full = seriesOf(spd.consumption, p.id)
    if (!full.length) continue
    const win = full.slice(Math.max(0, full.length - periodDays.value))
    const qty = win.reduce((a, b) => a + b, 0)
    out.push({
      policy: p,
      deptId: p.deptId,
      deptName: p.deptName,
      materialId: p.materialId,
      category: p.category,
      highValue: !!p.highValue,
      qty: qty,
      amount: Number((qty * p.price).toFixed(2)),
      series: win
    })
  }
  return out
})

// 应用筛选后的记录
const filteredRecords = computed(() =>
  records.value.filter((r) => {
    if (deptFilter.value !== '全部' && r.deptId !== deptFilter.value) return false
    if (categoryFilter.value !== '全部' && r.category !== categoryFilter.value) return false
    if (highOnly.value && !r.highValue) return false
    return true
  })
)

const totalAmount = computed(() =>
  Number(filteredRecords.value.reduce((s, r) => s + r.amount, 0).toFixed(2))
)

// 科室维度主表
const deptRows = computed(() => {
  const map = new Map()
  for (const r of filteredRecords.value) {
    const cur = map.get(r.deptId) || {
      deptId: r.deptId,
      deptName: r.deptName,
      amount: 0,
      qty: 0,
      highValueAmount: 0,
      kinds: new Set(),
      stockoutTimes: 0,
      excessSum: 0,
      simCount: 0
    }
    cur.amount += r.amount
    cur.qty += r.qty
    if (r.highValue) cur.highValueAmount += r.amount
    cur.kinds.add(r.materialId)
    cur.stockoutTimes += r.policy.historyStockoutTimes || 0
    const sim = simulate(r.policy, r.series, spd.params)
    cur.excessSum += sim.excessValue
    cur.simCount += 1
    map.set(r.deptId, cur)
  }
  const total = totalAmount.value || 1
  return Array.from(map.values())
    .map((r) => ({
      deptId: r.deptId,
      deptName: r.deptName,
      amount: Number(r.amount.toFixed(2)),
      qty: Number(r.qty.toFixed(2)),
      kinds: r.kinds.size,
      highValueAmount: Number(r.highValueAmount.toFixed(2)),
      highRatio: r.amount ? Number(((r.highValueAmount / r.amount) * 100).toFixed(1)) : 0,
      amountRatio: Number(((r.amount / total) * 100).toFixed(1)),
      stockoutTimes: r.stockoutTimes,
      avgExcess: r.simCount ? Number((r.excessSum / r.simCount).toFixed(2)) : 0
    }))
    .sort((a, b) => b.amount - a.amount)
})

// 分类维度汇总
const categoryRows = computed(() => {
  const map = new Map()
  for (const r of filteredRecords.value) {
    const cur = map.get(r.category) || { category: r.category, amount: 0, qty: 0, kinds: new Set() }
    cur.amount += r.amount
    cur.qty += r.qty
    cur.kinds.add(r.materialId)
    map.set(r.category, cur)
  }
  const total = totalAmount.value || 1
  return Array.from(map.values())
    .map((r) => ({
      category: r.category,
      amount: Number(r.amount.toFixed(2)),
      qty: Number(r.qty.toFixed(2)),
      kinds: r.kinds.size,
      ratio: Number(((r.amount / total) * 100).toFixed(1))
    }))
    .sort((a, b) => b.amount - a.amount)
})

// 顶部指标
const kpi = computed(() => {
  const rows = deptRows.value
  const total = totalAmount.value
  const highAmount = rows.reduce((s, r) => s + r.highValueAmount, 0)
  const kindsSet = new Set()
  for (const r of filteredRecords.value) kindsSet.add(r.materialId)
  return {
    totalAmount: total,
    highRatio: total ? Number(((highAmount / total) * 100).toFixed(1)) : 0,
    avgPerDept: rows.length ? Number((total / rows.length).toFixed(2)) : 0,
    kinds: kindsSet.size,
    topDept: rows.length ? rows[0].deptName : '—'
  }
})

// 流水台账一致性核对（近 20 天）
const ledgerOut = computed(() => {
  const since = shiftDate(today(), -19)
  const rows = spd.ledger.filter((l) => l.type === 'out' && String(l.ts).slice(0, 10) >= since)
  return {
    count: rows.length,
    qty: Number(rows.reduce((s, l) => s + Number(l.qty || 0), 0).toFixed(2))
  }
})
const ledgerOutCount = computed(() => ledgerOut.value.count)
const ledgerOutQty = computed(() => ledgerOut.value.qty)

const recentSeriesQty = computed(() => {
  let qty = 0
  for (const p of spd.policies) {
    const full = seriesOf(spd.consumption, p.id)
    if (!full.length) continue
    const win = full.slice(Math.max(0, full.length - 20))
    qty += win.reduce((a, b) => a + b, 0)
  }
  return Number(qty.toFixed(2))
})

function resetFilters() {
  periodDays.value = 90
  deptFilter.value = '全部'
  categoryFilter.value = '全部'
  highOnly.value = false
}

function refresh() {
  spd.load().then(() => ElMessage.success('数据已刷新'))
}

// 图1：TOP10 科室消耗金额
const topDeptOption = computed(() => {
  const rows = deptRows.value.slice(0, 10)
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 120, right: 28, top: 24, bottom: 32 },
    xAxis: { type: 'value', name: '元' },
    yAxis: { type: 'category', data: rows.map((r) => r.deptName).reverse(), axisLabel: { fontSize: 11 } },
    series: [
      {
        name: '消耗金额',
        type: 'bar',
        data: rows.map((r) => r.amount).reverse(),
        barWidth: 14,
        itemStyle: { color: '#2f8df5', borderRadius: [0, 4, 4, 0] }
      },
      {
        name: '高值金额',
        type: 'bar',
        data: rows.map((r) => r.highValueAmount).reverse(),
        barWidth: 14,
        itemStyle: { color: '#e25757', borderRadius: [0, 4, 4, 0] }
      }
    ]
  }
})

// 图2：高值 vs 普通耗材金额占比
const highValuePieOption = computed(() => {
  const high = filteredRecords.value
    .filter((r) => r.highValue)
    .reduce((s, r) => s + r.amount, 0)
  const normal = totalAmount.value - high
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} 元 ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie',
      radius: ['45%', '70%'],
      center: ['50%', '45%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { formatter: '{b}\n{d}%' },
      data: [
        { name: '高值耗材', value: Number(high.toFixed(2)), itemStyle: { color: '#e25757' } },
        { name: '普通耗材', value: Number(normal.toFixed(2)), itemStyle: { color: '#2f8df5' } }
      ]
    }]
  }
})

// CSV 导出（加 BOM 便于 Excel 直接打开中文）
function downloadCsv(filename, header, rows) {
  const quote = (v) => '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'
  const content = [header]
    .concat(rows)
    .map((r) => r.map(quote).join(','))
    .join('\r\n')
  const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function exportDeptCsv() {
  const header = ['科室', '消耗金额(元)', '消耗数量', '品种数', '高值金额(元)', '高值占比(%)', '金额占比(%)', '断货次数', '平均积压金额(元)']
  const rows = deptRows.value.map((r) => [
    r.deptName,
    r.amount,
    r.qty,
    r.kinds,
    r.highValueAmount,
    r.highRatio,
    r.amountRatio,
    r.stockoutTimes,
    r.avgExcess
  ])
  downloadCsv('科室成本报表_近' + periodDays.value + '天_' + today() + '.csv', header, rows)
  ElMessage.success('已导出科室维度 ' + rows.length + ' 条记录')
}

function exportCategoryCsv() {
  const header = ['耗材类别', '消耗金额(元)', '消耗数量', '品种数', '金额占比(%)']
  const rows = categoryRows.value.map((r) => [r.category, r.amount, r.qty, r.kinds, r.ratio])
  downloadCsv('耗材分类成本报表_近' + periodDays.value + '天_' + today() + '.csv', header, rows)
  ElMessage.success('已导出分类维度 ' + rows.length + ' 条记录')
}
</script>
