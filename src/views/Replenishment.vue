<template>
  <div class="page" v-loading="spd.loading">
    <div class="page-head">
      <div>
        <h2 class="page-title">定数补货建议与策略对比</h2>
        <p class="page-desc">
          依据历史出库量测算日均消耗 v，按"配送周期 + 安全库存"重算补货点 ROP 与目标库存，
          输出可解释的定数补货建议；并通过多策略模拟对比"断货次数 — 积压金额"双指标，给出参数取舍结论。
          数据为构造脱敏演示数据。
        </p>
      </div>
      <div class="toolbar">
        <el-button type="primary" plain :icon="Download" @click="exportCsv">导出 CSV</el-button>
        <el-button :icon="Refresh" @click="resetParams">恢复默认参数</el-button>
        <el-button @icon="Refresh" @click="refresh">刷新数据</el-button>
      </div>
    </div>

    <!-- 参数面板：改动后实时重算 -->
    <div class="card param-panel">
      <div class="card-title">
        <span>算法参数（调整后实时重算）</span>
        <span class="param-live"><span class="status-dot"></span>弹簧滑块 · 拖动实时计算</span>
      </div>
      <div class="param-grid">
        <div class="param-card">
          <div class="param-head">
            <span>消耗统计窗口</span>
            <b class="display">{{ params.windowDays }}<i>天</i></b>
          </div>
          <el-select v-model="params.windowDays" style="width:100%">
            <el-option v-for="d in windowOptions" :key="d" :label="d + ' 天'" :value="d" />
          </el-select>
          <p class="param-hint">windowDays · 参与日均消耗计算的历史窗口</p>
        </div>

        <div class="param-card">
          <div class="param-head">
            <span>配送周期</span>
            <b class="display">{{ params.leadTime }}<i>天</i></b>
          </div>
          <SpringSlider
            v-model="params.leadTime"
            :min="1"
            :max="5"
            :step="1"
            unit="天"
            :marks="[{ value: 1, label: '1' }, { value: 3, label: '3' }, { value: 5, label: '5' }]"
          />
          <p class="param-hint">leadTime · 中心库到科室二级库的到货延迟</p>
        </div>

        <div class="param-card">
          <div class="param-head">
            <span>安全库存覆盖</span>
            <b class="display">{{ params.safetyDays }}<i>天</i></b>
          </div>
          <SpringSlider
            v-model="params.safetyDays"
            :min="0"
            :max="10"
            :step="1"
            unit="天"
            :marks="[{ value: 0, label: '0' }, { value: 5, label: '5' }, { value: 10, label: '10' }]"
          />
          <p class="param-hint">safetyDays · 为消耗波动预留的缓冲天数</p>
        </div>

        <div class="param-card">
          <div class="param-head">
            <span>模拟前瞻期</span>
            <b class="display">{{ params.horizonDays }}<i>天</i></b>
          </div>
          <el-select v-model="params.horizonDays" style="width:100%">
            <el-option v-for="d in horizonOptions" :key="d" :label="d + ' 天'" :value="d" />
          </el-select>
          <p class="param-hint">horizonDays · 向前模拟库存变化的观察长度</p>
        </div>

        <div class="param-card">
          <div class="param-head">
            <span>积压折算系数</span>
            <b class="display">{{ Number(params.costFactor).toFixed(1) }}<i>×</i></b>
          </div>
          <SpringSlider
            v-model="params.costFactor"
            :min="0.1"
            :max="3"
            :step="0.1"
            :marks="[{ value: 0.1, label: '0.1' }, { value: 1, label: '1.0' }, { value: 3, label: '3.0' }]"
          />
          <p class="param-hint">costFactor · 积压金额的保管成本折算倍率</p>
        </div>
      </div>
    </div>

    <!-- 顶部 KPI -->
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background:#2f8df5"><el-icon><Box /></el-icon></div>
        <div>
          <div class="stat-value">{{ needKinds }}</div>
          <div class="stat-label">需补货品种数（共 {{ planRows.length }} 个定数）</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><Money /></el-icon></div>
        <div>
          <div class="stat-value">{{ wan(needAmount) }}</div>
          <div class="stat-label">建议补货总金额（元）</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e25757"><el-icon><Warning /></el-icon></div>
        <div>
          <div class="stat-value">{{ baseline.stockoutTimes }}</div>
          <div class="stat-label">当前策略基线断货次数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#7a6cf0"><el-icon><TrendCharts /></el-icon></div>
        <div>
          <div class="stat-value">{{ wan(baseline.excessValue) }}</div>
          <div class="stat-label">平均积压金额（元）</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#118a9c"><el-icon><DataLine /></el-icon></div>
        <div>
          <div class="stat-value">{{ spotTriggerCount }}</div>
          <div class="stat-label">现货低于计算补货点品种数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><Aim /></el-icon></div>
        <div>
          <div class="stat-value">{{ accuracy.rate }}%</div>
          <div class="stat-label">
            建议回测准确率
            <el-tooltip placement="top" effect="light">
              <template #content>
                <div style="max-width:340px;line-height:1.8">
                  准确率口径：用最近 7 天实际日均消耗外推「配送周期 + 安全天数」的需求，再与算法建议逐条对照。<br />
                  命中 = 应补且建议补；正确不补 = 不应补且建议不补；<br />
                  误报 = 不应补但建议补；漏报 = 应补但建议未提示。<br />
                  准确率 =（命中 + 正确不补）÷ 全部定数。<br />
                  当前回测：{{ accuracy.validated }} 条定数中，命中 {{ accuracy.hitCount }} 条，
                  正确不补 {{ accuracy.correctIdle }} 条，误报 {{ accuracy.falsePositive }} 条，漏报 {{ accuracy.missCount }} 条。
                </div>
              </template>
              <span class="link-btn tiny">口径说明</span>
            </el-tooltip>
          </div>
        </div>
      </div>
    </div>

    <!-- 公式说明 -->
    <div class="card">
      <div class="card-title">
        <span>算法公式与模拟方法</span>
        <span class="muted tiny">实现位置：src/utils/replenishment.js（纯函数，便于单元测试）</span>
      </div>
      <div class="formula-box">
        日均消耗 v = 窗口内出库量 ÷ 窗口天数（窗口可调 7 / 15 / 30 / 60 天，剔除最后一天未完整统计的影响）；<br />
        补货点 ROP = v × (配送周期 + 安全天数)；<br />
        计算目标库存 = max(定数, v × (配送周期 + 安全天数 + 2))，定数补货为"一次补足至科室定数上限"，故目标库存取定数；<br />
        建议补货量 = 触发时（可用库存 ≤ ROP）目标库存 − (现存 + 在途)，否则为 0；<br />
        当计算目标库存已超过定数上限时，明细中标记"建议复核定数"，由管理员复核后调整定数；<br />
        建议金额 = 建议补货量 × 单价，积压金额按 costFactor 折算保管成本；<br />
        建议回测准确率 =（应补且建议补 + 不应补且未建议）÷ 全部定数，需求以最近 7 天实际日均消耗 ×（配送周期 + 安全天数）外推。
      </div>
      <div class="formula-box" style="margin-top:10px">
        模拟方法：以历史消耗速率 + 确定性随机数（同一策略结果可复现）向前模拟 horizonDays 天，
        周末消耗按 0.72 倍、工作日按 1.05 倍波动；到货按配送周期延迟到达，
        库存低于 ROP 时触发补货并进入在途管道；
        统计断货次数、缺货数量与平均积压金额，用于不同策略之间的对比。
      </div>
    </div>

    <!-- 补货建议明细 -->
    <div class="card">
      <div class="card-title">
        <span>定数补货建议明细</span>
        <span class="muted tiny">共 {{ filteredRows.length }} 条（筛选前 {{ planRows.length }} 条）</span>
      </div>
      <el-alert :type="needKinds > 0 ? 'success' : 'info'" :closable="false" show-icon style="margin-bottom:10px">
        <template #title>
          <span v-if="needKinds > 0">
            本轮共触发 {{ needKinds }} 个品种补货，建议补货总金额 {{ money(needAmount) }} 元。
          </span>
          <span v-else>
            当前参数下 {{ planRows.length }} 个定数均未触发补货（可用库存现存 + 在途高于计算补货点 ROP）；
            若按"现货（不含在途）"诊断，有 {{ spotTriggerCount }} 个品种现货已低于 ROP，需在途到货后复核。
          </span>
        </template>
      </el-alert>
      <div class="toolbar" style="margin-bottom:10px">
        <el-select v-model="filterDept" placeholder="全部科室" clearable style="width:190px">
          <el-option v-for="d in deptOptions" :key="d.id" :label="d.name" :value="d.id" />
        </el-select>
        <el-switch v-model="filterHighOnly" active-text="仅看高值耗材" />
        <el-switch v-model="filterNeedOnly" active-text="仅看需补货" />
        <el-button size="small" :icon="Download" @click="exportCsv">导出 CSV</el-button>
      </div>
      <el-table :data="pagedRows" size="small" stripe max-height="440">
        <el-table-column prop="deptName" label="科室" width="118" show-overflow-tooltip />
        <el-table-column label="耗材" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.materialName }}</span>
            <el-tag v-if="row.highValue" type="danger" size="small" effect="plain" style="margin-left:6px">高值</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="code" label="编码" width="130" show-overflow-tooltip>
          <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
        </el-table-column>
        <el-table-column prop="currentQty" label="现存" width="76" align="right" />
        <el-table-column prop="onWayQty" label="在途" width="76" align="right" />
        <el-table-column prop="velocity" label="日均消耗 v" width="106" align="right" />
        <el-table-column prop="rop" label="计算 ROP" width="96" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.rop) }}</span></template>
        </el-table-column>
        <el-table-column prop="oldReorderPoint" label="系统补货点" width="100" align="right">
          <template #default="{ row }"><span class="mono">{{ row.oldReorderPoint }}</span></template>
        </el-table-column>
        <el-table-column prop="maxQty" label="定数" width="76" align="right" />
        <el-table-column label="目标库存" width="118" align="right">
          <template #default="{ row }">
            <span class="mono">{{ row.targetRaw || row.target }}</span>
            <el-tag v-if="row.shortage" type="danger" size="small" effect="plain" style="margin-left:4px">超定数</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="建议补货量" width="104" align="right">
          <template #default="{ row }">
            <span :style="{ color: row.suggestQty > 0 ? '#2f8df5' : '#9ca3af', fontWeight: row.suggestQty > 0 ? 700 : 400 }">
              {{ qtyText(row.suggestQty) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="建议金额" width="112" align="right">
          <template #default="{ row }">{{ money(row.suggestValue) }}</template>
        </el-table-column>
        <el-table-column label="现货判定" width="110" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.currentQty <= row.rop" type="warning" size="small" effect="plain">现货≤ROP</el-tag>
            <span v-else class="muted tiny">库存充足</span>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="触发原因" min-width="230" show-overflow-tooltip />
      </el-table>
      <div class="toolbar" style="margin-top:10px;justify-content:flex-end">
        <span class="muted tiny">列表分页（每页 {{ pageSize }} 条，共 {{ filteredRows.length }} 条）</span>
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="filteredRows.length"
          layout="prev, pager, next, jumper"
          background
          small
        />
      </div>
    </div>

    <!-- 策略对比（创新性） -->
    <div class="card">
      <div class="card-title">
        <span>策略对比：断货次数 — 积压金额 双指标权衡</span>
        <span class="muted tiny">同一批定数、同一历史消耗数据，不同参数的模拟结果</span>
      </div>
      <div class="toolbar" style="margin-bottom:10px">
        <el-tag v-for="p in presets" :key="p.name" type="info" effect="plain" size="small">{{ p.name }}</el-tag>
      </div>
      <el-row :gutter="14">
        <el-col :span="13">
          <el-table :data="compareRows" size="small" stripe>
            <el-table-column prop="name" label="策略名" min-width="200" show-overflow-tooltip />
            <el-table-column prop="leadTime" label="配送周期" width="88" align="center">
              <template #default="{ row }">{{ row.leadTime }} 天</template>
            </el-table-column>
            <el-table-column prop="safetyDays" label="安全天数" width="86" align="center">
              <template #default="{ row }">{{ row.safetyDays }} 天</template>
            </el-table-column>
            <el-table-column prop="stockoutTimes" label="断货次数" width="92" align="right">
              <template #default="{ row }">
                <span :style="{ color: row.stockoutTimes > 0 ? '#e25757' : '#12a77a' }">{{ row.stockoutTimes }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="unmetQty" label="缺货数量" width="92" align="right" />
            <el-table-column label="平均积压金额" width="122" align="right">
              <template #default="{ row }">{{ money(row.excessValue) }}</template>
            </el-table-column>
            <el-table-column label="平均库存金额" width="122" align="right">
              <template #default="{ row }">{{ money(row.avgStockValue) }}</template>
            </el-table-column>
            <el-table-column prop="shortageCount" label="定数不足品种" width="112" align="right" />
            <el-table-column prop="sampleCount" label="样本数" width="80" align="right" />
          </el-table>
        </el-col>
        <el-col :span="11">
          <div class="muted tiny" style="margin-bottom:6px">断货次数（柱）与平均积压金额（散点）对比</div>
          <EChart :option="compareOption" height="300px" />
        </el-col>
      </el-row>
      <div class="formula-box" style="margin-top:12px">
        <strong>对比结论：</strong>{{ conclusion }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Aim, Box, DataLine, Download, Money, Refresh, TrendCharts, Warning } from '@element-plus/icons-vue'
import { useSpdStore } from '../stores/spd'
import EChart from '../components/EChart.vue'
import SpringSlider from '../components/SpringSlider.vue'
import { money, wan, qtyText, today } from '../utils/format'
import { DEFAULT_PARAMS, seriesOf } from '../utils/replenishment'

const spd = useSpdStore()

// 本地参数副本：调整后同步到 store.params，基线指标随参数一起重算
const params = reactive({ ...DEFAULT_PARAMS })
const planRows = ref([])
const compareRows = ref([])

const windowOptions = [7, 15, 30, 60]
const horizonOptions = [14, 30, 60]

// 明细筛选条件
const filterDept = ref('')
const filterHighOnly = ref(false)
const filterNeedOnly = ref(false)
// 明细分页：定数记录共 944 条，采用前端分页保证列表响应与渲染开销可控
const currentPage = ref(1)
const pageSize = 20

const deptOptions = computed(() => {
  const map = new Map()
  for (const r of planRows.value) map.set(r.deptId, r.deptName)
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
})

const filteredRows = computed(() =>
  planRows.value.filter((r) => {
    if (filterDept.value && r.deptId !== filterDept.value) return false
    if (filterHighOnly.value && !r.highValue) return false
    if (filterNeedOnly.value && r.suggestQty <= 0) return false
    return true
  })
)

const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredRows.value.slice(start, start + pageSize)
})

watch([filterDept, filterHighOnly, filterNeedOnly], () => {
  currentPage.value = 1
})

// KPI 计算
const needRows = computed(() => planRows.value.filter((r) => r.suggestQty > 0))
const needKinds = computed(() => needRows.value.length)
const needAmount = computed(() => needRows.value.reduce((s, r) => s + r.suggestValue, 0))
const baseline = computed(() => spd.baselineMetrics)

// 现货口径诊断：不含在途时已低于计算 ROP 的品种数（用于解释触发口径差异）
const spotTriggerCount = computed(() => planRows.value.filter((r) => r.currentQty <= r.rop).length)

// 建议回测准确率：用最近 7 天实际日均消耗外推 leadTime + safetyDays 的需求，
// 将“应补 / 不应补”与算法建议逐条比对。避免只用系统旧补货点作为分母带来的口径偏差。
const accuracy = computed(() => {
  const rows = planRows.value
  const validationDays = 7
  let hit = 0
  let correctIdle = 0
  let falsePositive = 0
  let miss = 0

  for (const r of rows) {
    const series = seriesOf(spd.consumption, r.policyId)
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
})

// 三组预设策略：当前参数 / 激进 / 保守
const presets = computed(() => [
  {
    name: '当前参数：配送' + params.leadTime + '天/安全' + params.safetyDays + '天',
    leadTime: params.leadTime,
    safetyDays: params.safetyDays
  },
  { name: '激进策略：配送1天/安全1天', leadTime: 1, safetyDays: 1 },
  { name: '保守策略：配送3天/安全6天', leadTime: 3, safetyDays: 6 }
])

// 重算：补货建议明细 + 策略对比
function recompute() {
  planRows.value = spd.plan({ ...params })
  compareRows.value = spd.compare(presets.value.map((p) => ({ ...params, ...p })))
}

watch(
  params,
  (v) => {
    Object.assign(spd.params, v)
    recompute()
  },
  { deep: true }
)

// 初始渲染即给出一次计算结果（数据未加载时为空表，加载后自动重算）
recompute()

onMounted(async () => {
  if (!spd.ready) await spd.load()
  Object.assign(params, spd.params)
  recompute()
})

function resetParams() {
  Object.assign(params, DEFAULT_PARAMS)
  ElMessage.info('已恢复默认参数')
}

async function refresh() {
  await spd.load()
  Object.assign(params, spd.params)
  recompute()
  ElMessage.success('数据已刷新')
}

// 导出 CSV（UTF-8 BOM，便于 Excel 打开中文不乱码）
function exportCsv() {
  const rows = filteredRows.value
  if (!rows.length) {
    ElMessage.warning('当前筛选条件下没有可导出的补货建议')
    return
  }
  const header = [
    '科室', '耗材', '编码', '单位', '单价', '现存', '在途', '日均消耗v',
    '计算补货点ROP', '系统补货点', '定数', '目标库存', '建议补货量', '建议金额', '触发原因'
  ]
  const body = rows.map((r) => [
    r.deptName, r.materialName, r.code, r.unit, r.price, r.currentQty, r.onWayQty, r.velocity,
    r.rop, r.oldReorderPoint, r.maxQty, r.target, r.suggestQty, r.suggestValue, r.reason
  ])
  const escape = (v) => '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'
  const csv = '\uFEFF' + [header, ...body].map((line) => line.map(escape).join(',')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = '补货建议_' + today() + '.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  ElMessage.success('已导出 ' + rows.length + ' 条补货建议')
}

// 策略对比图：断货次数（柱）+ 平均积压金额（散点）
const compareOption = computed(() => {
  const rows = compareRows.value
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: ['断货次数', '平均积压金额(元)'], top: 0 },
    grid: { left: 46, right: 58, top: 40, bottom: 46 },
    xAxis: {
      type: 'category',
      data: rows.map((r) => r.name),
      axisLabel: { fontSize: 10, interval: 0, rotate: 14, width: 90, overflow: 'break' }
    },
    yAxis: [
      { type: 'value', name: '断货次数', minInterval: 1 },
      { type: 'value', name: '积压金额', splitLine: { show: false } }
    ],
    series: [
      {
        name: '断货次数',
        type: 'bar',
        data: rows.map((r) => r.stockoutTimes),
        barWidth: 26,
        itemStyle: { color: '#e25757', borderRadius: [4, 4, 0, 0] }
      },
      {
        name: '平均积压金额(元)',
        type: 'scatter',
        yAxisIndex: 1,
        symbolSize: 18,
        data: rows.map((r) => r.excessValue),
        itemStyle: { color: '#2f8df5' }
      }
    ]
  }
})

// 动态结论文本：由对比结果实时生成，不使用硬编码数据
const conclusion = computed(() => {
  const rows = compareRows.value
  if (!rows.length) return '暂无可对比的策略结果。'
  const cur = rows[0]
  const minStock = rows.reduce((a, b) => (b.stockoutTimes < a.stockoutTimes ? b : a))
  const minExcess = rows.reduce((a, b) => (b.excessValue < a.excessValue ? b : a))
  const parts = []
  parts.push(
    '在当前参数（配送 ' + cur.leadTime + ' 天 / 安全 ' + cur.safetyDays + ' 天）下，模拟 ' +
    cur.windowDays + ' 天消耗窗口、' + params.horizonDays + ' 天前瞻期：断货 ' + cur.stockoutTimes + ' 次，' +
    '缺货 ' + cur.unmetQty + ' 件，平均积压 ' + money(cur.excessValue) + ' 元，平均库存金额 ' +
    money(cur.avgStockValue) + ' 元。'
  )
  parts.push(
    '历史基线（近 90 天实际出库）累计断货 ' + baseline.value.stockoutTimes + ' 次，可与模拟前瞻期结果对照评估参数调整效果。'
  )
  const stockTie = rows.filter((r) => r.stockoutTimes === minStock.stockoutTimes).length
  if (stockTie > 1) {
    parts.push(
      '三组策略模拟断货次数均为 ' + minStock.stockoutTimes + ' 次（并列），说明现有库存与在途可覆盖 ' +
      params.horizonDays + ' 天模拟期，未出现供给缺口，断货不再是当前阶段的约束条件。'
    )
  } else if (minStock.name !== cur.name) {
    parts.push(
      '断货最少的是「' + minStock.name + '」，断货 ' + minStock.stockoutTimes + ' 次，比当前策略少 ' +
      (cur.stockoutTimes - minStock.stockoutTimes) + ' 次。'
    )
  } else {
    parts.push('当前策略的断货次数已经是三组策略中的最低水平（' + minStock.stockoutTimes + ' 次），不存在缺供风险敞口。')
  }
  const excessTie = rows.filter((r) => r.excessValue === minExcess.excessValue).length
  if (excessTie > 1) {
    parts.push(
      '三组策略平均积压金额较为接近（最低为「' + minExcess.name + '」' + money(minExcess.excessValue) +
      ' 元），资金占用差异不显著。'
    )
  } else if (minExcess.name !== cur.name) {
    parts.push(
      '积压最低的是「' + minExcess.name + '」，平均积压 ' + money(minExcess.excessValue) + ' 元，比当前策略少 ' +
      money(cur.excessValue - minExcess.excessValue) + ' 元。'
    )
  } else {
    parts.push('当前策略的平均积压金额已是最低水平（' + money(cur.excessValue) + ' 元），资金占用表现最好。')
  }
  const midSafety = Math.round((minStock.safetyDays + minExcess.safetyDays) / 2)
  const shortageRow = rows.find((r) => r.shortageCount > 0)
  if (shortageRow) {
    parts.push(
      '其中「' + shortageRow.name + '」策略下有 ' + shortageRow.shortageCount +
      ' 个品种的计算目标库存已超过科室定数上限，需同步复核定数后再执行补货。'
    )
  }
  parts.push(
    '取舍建议：若把"临床不断供"作为硬约束，应采纳「' + minStock.name + '」；若以资金占用优先，应采纳「' +
    minExcess.name + '」。折中方案可保持配送周期 ' + minStock.leadTime + ' 天，安全库存天数取 ' +
    minStock.safetyDays + ' 与 ' + minExcess.safetyDays + ' 的中值 ' + midSafety +
    ' 天，在断货次数与积压金额之间取得平衡；回测中另有 ' + accuracy.value.falsePositive +
    ' 条属于算法提前触发（可能偏保守）的品种，可结合临床实际用量复核。'
  )
  return parts.join('')
})
</script>

<style scoped>
.param-live {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: #24705f;
  background: rgba(217, 249, 238, 0.42);
  border: 1px solid rgba(255, 255, 255, 0.66);
}

.param-live .status-dot {
  width: 5px;
  height: 5px;
}

.param-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 11px;
}

.param-card {
  position: relative;
  min-width: 0;
  padding: 13px 14px 12px;
  border-radius: 18px;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.48), rgba(255, 255, 255, 0.22));
  border: 1px solid rgba(255, 255, 255, 0.62);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.74),
    0 10px 24px -22px rgba(22, 76, 117, 0.28);
  backdrop-filter: blur(12px);
  transition:
    transform 0.55s var(--spd-ease-spring),
    border-color 0.3s ease,
    background 0.3s ease;
}

.param-card:hover {
  transform: translateY(-2px);
  border-color: rgba(255, 255, 255, 0.9);
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0.3));
}

.param-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 11.5px;
  font-weight: 620;
  color: #526f88;
}

.param-head b {
  font-size: 18px;
  font-weight: 730;
  color: #123e60;
  letter-spacing: -0.03em;
  white-space: nowrap;
}

.param-head b i {
  margin-left: 2px;
  font-family: inherit;
  font-style: normal;
  font-size: 9px;
  font-weight: 600;
  color: #7792a6;
}

.param-hint {
  margin: 9px 0 0;
  font-size: 9.5px;
  line-height: 1.55;
  color: #7b94a7;
}

@media (max-width: 1280px) {
  .param-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .param-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .param-grid {
    grid-template-columns: 1fr;
  }
}
</style>
