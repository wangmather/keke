<template>
  <div class="page" v-loading="spd.loading">
    <div class="page-head">
      <div>
        <h2 class="page-title">效期管理与近效期预警</h2>
        <p class="page-desc">
          数据范围：{{ spd.departments.length }} 个科室二级库 · 批次台账 {{ spd.lots.length }} 条 ·
          触发近效期/过期预警 {{ spd.expiryRows.length }} 批（当前筛选 {{ filteredRows.length }} 批）。
          规则：90 天提前预警、30 天重点预警、过期即隔离报损。
        </p>
      </div>
      <div class="toolbar">
        <el-button type="primary" plain :disabled="!selectedRows.length" @click="openAdvice">一键生成处置建议</el-button>
        <el-button :disabled="!filteredRows.length" @click="exportCsv">导出 CSV</el-button>
        <el-button @click="refresh">刷新数据</el-button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background:#e25757"><el-icon><CircleClose /></el-icon></div>
        <div>
          <div class="stat-value">{{ kpi.expired }}</div>
          <div class="stat-label">已过期批次数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><AlarmClock /></el-icon></div>
        <div>
          <div class="stat-value">{{ kpi.warn30 }}</div>
          <div class="stat-label">30 天内重点预警批次数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#2f8df5"><el-icon><Timer /></el-icon></div>
        <div>
          <div class="stat-value">{{ kpi.warn90 }}</div>
          <div class="stat-label">90 天内提前预警批次数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><Money /></el-icon></div>
        <div>
          <div class="stat-value">{{ wan(kpi.amount) }}</div>
          <div class="stat-label">涉及金额合计（元）</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#7a6cf0"><el-icon><OfficeBuilding /></el-icon></div>
        <div>
          <div class="stat-value">{{ kpi.deptCount }}</div>
          <div class="stat-label">涉及科室数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#118a9c"><el-icon><Postcard /></el-icon></div>
        <div>
          <div class="stat-value">{{ wan(kpi.highAmount) }}</div>
          <div class="stat-label">涉及高值耗材金额（元）</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>预警筛选</span>
        <span class="muted tiny">筛选条件同时作用于明细表、图表与统计口径</span>
      </div>
      <div class="toolbar">
        <el-select v-model="filterLevel" style="width:170px">
          <el-option label="全部预警级别" value="全部" />
          <el-option label="90天预警" value="90天预警" />
          <el-option label="30天预警" value="30天预警" />
          <el-option label="已过期" value="已过期" />
        </el-select>
        <el-select v-model="filterDept" style="width:220px" filterable>
          <el-option label="全部科室" value="全部" />
          <el-option v-for="d in spd.departments" :key="d.id" :label="d.name" :value="d.id" />
        </el-select>
        <el-input v-model="keyword" placeholder="耗材 / 批号关键字" style="width:230px" clearable />
        <el-checkbox v-model="highOnly">仅高值耗材</el-checkbox>
        <el-button @click="resetFilters">重置筛选</el-button>
        <span class="muted tiny">已选 {{ selectedRows.length }} 批</span>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>近效期 / 过期批次明细</span>
        <span class="muted tiny">勾选批次后可一键生成处置建议并写入操作日志</span>
      </div>
      <el-table
        :data="pagedRows"
        size="small"
        stripe
        row-key="id"
        @selection-change="onSelectionChange"
      >
        <el-table-column type="selection" width="42" reserve-selection />
        <el-table-column prop="deptName" label="科室" width="130" show-overflow-tooltip />
        <el-table-column prop="materialName" label="耗材" min-width="190" show-overflow-tooltip />
        <el-table-column label="类别" width="110">
          <template #default="{ row }">{{ categoryOf(row.materialId) }}</template>
        </el-table-column>
        <el-table-column prop="batchNo" label="批号" width="125" class-name="mono" />
        <el-table-column prop="qty" label="库存数量" width="90" align="right" />
        <el-table-column prop="unit" label="单位" width="60" align="center" />
        <el-table-column label="单价" width="90" align="right">
          <template #default="{ row }">{{ money(row.price) }}</template>
        </el-table-column>
        <el-table-column label="金额" width="110" align="right">
          <template #default="{ row }">{{ money(row.qty * row.price) }}</template>
        </el-table-column>
        <el-table-column prop="producedAt" label="生产日期" width="105" class-name="mono nowrap" />
        <el-table-column prop="expiry" label="有效期" width="105" class-name="mono nowrap" />
        <el-table-column label="剩余天数" width="90" align="center">
          <template #default="{ row }">
            <span class="mono" :style="{ color: colorOf(row) }">{{ row.daysLeft }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态标签" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="tagType(row)" size="small" effect="plain">{{ row.level }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="高值" width="70" align="center">
          <template #default="{ row }">
            <el-tag v-if="isHigh(row)" type="danger" size="small" effect="plain">高值</el-tag>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="filteredRows.length"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        background
        style="margin-top:12px;justify-content:flex-end"
      />
    </div>

    <div class="card">
      <div class="card-title">
        <span>预警分布分析</span>
        <span class="muted tiny">柱状图按科室统计预警批次（按级别堆叠），饼图按耗材类别统计涉及金额</span>
      </div>
      <el-row :gutter="14">
        <el-col :span="13">
          <div class="muted tiny" style="margin-bottom:6px">按科室近效期批次数（TOP12）</div>
          <EChart :option="deptBarOption" height="300px" />
        </el-col>
        <el-col :span="11">
          <div class="muted tiny" style="margin-bottom:6px">按耗材类别涉及金额分布（元）</div>
          <EChart :option="categoryPieOption" height="300px" />
        </el-col>
      </el-row>
    </div>

    <div class="card">
      <div class="card-title"><span>效期预警规则说明</span></div>
      <div class="formula-box">
        <div><b>预警判定公式：</b>剩余天数 = 有效期 − 今天（自然日）；剩余天数 &lt; 0 → 已过期；0 ≤ 剩余天数 ≤ 30 → 30 天重点预警；30 &lt; 剩余天数 ≤ 90 → 90 天提前预警；剩余天数 &gt; 90 → 正常（不进入预警清单）。</div>
        <div><b>处置规则：</b>90 天提前预警 → 优先出库，并调拨至周转较快的科室消耗；30 天重点预警 → 限期使用，出库顺序前移，到期前 3 天仍未用完则办理退库或报废；已过期 → 立即下架隔离、禁止出库使用并按报损流程处置。</div>
        <div><b>无漏报说明：</b>预警清单由批次台账（spd.lots）全量批次逐条按上述公式判定生成，样本覆盖 {{ spd.lots.length }} 个批次、{{ spd.departments.length }} 个科室二级库，无抽样、无人工排除项，因此近效期预警无漏报；全量口径预警 {{ spd.expiryRows.length }} 批，当前筛选口径 {{ filteredRows.length }} 批。</div>
        <div><b>金额口径：</b>批次金额 = 库存数量 × 批次单价；高值耗材以耗材档案 highValue 标记为准（演示数据 price ≥ 2000 即标记为高值）。</div>
        <div><b>数据性质：</b>本课程设计原型使用构造脱敏演示数据，批次效期、库存与单价均为模拟值，不代表任何真实医院经营数据。</div>
      </div>
    </div>

    <el-dialog v-model="adviceVisible" title="近效期处置建议（已写入操作日志）" width="820px">
      <el-input v-model="adviceText" type="textarea" :rows="12" readonly class="mono" />
      <template #footer>
        <span class="muted tiny" style="float:left;line-height:32px">
          共 {{ selectedRows.length }} 批，涉及金额 {{ money(selectedAmount) }} 元
        </span>
        <el-button @click="copyAdvice">复制文本</el-button>
        <el-button type="primary" @click="adviceVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  AlarmClock, CircleClose, Money, OfficeBuilding, Postcard, Timer
} from '@element-plus/icons-vue'
import { useSpdStore } from '../stores/spd'
import { useAuthStore } from '../stores/auth'
import EChart from '../components/EChart.vue'
import { money, wan } from '../utils/format'

const spd = useSpdStore()
const auth = useAuthStore()

const filterLevel = ref('全部')
const filterDept = ref('全部')
const keyword = ref('')
const highOnly = ref(false)
const page = ref(1)
const pageSize = ref(20)
const selectedRows = ref([])
const adviceVisible = ref(false)
const adviceText = ref('')

onMounted(async () => {
  if (!spd.ready) await spd.load()
})

// 类别与高值标记：优先取耗材档案，缺失时按单价阈值兜底
function categoryOf(materialId) {
  const m = spd.materialMap[materialId]
  return m ? m.category : '未分类'
}

function isHigh(row) {
  const m = spd.materialMap[row.materialId]
  return m ? !!m.highValue : Number(row.price) >= 2000
}

function colorOf(row) {
  if (row.daysLeft < 0) return '#e25757'
  if (row.daysLeft <= 30) return '#e49a23'
  return '#2f8df5'
}

function tagType(row) {
  if (row.daysLeft < 0) return 'danger'
  if (row.daysLeft <= 30) return 'warning'
  return 'primary'
}

// 筛选后的预警明细
const filteredRows = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return spd.expiryRows.filter((r) => {
    if (filterLevel.value !== '全部' && r.level !== filterLevel.value) return false
    if (filterDept.value !== '全部' && r.deptId !== filterDept.value) return false
    if (highOnly.value && !isHigh(r)) return false
    if (kw) {
      const hay = (r.materialName + ' ' + r.batchNo + ' ' + r.deptName).toLowerCase()
      if (hay.indexOf(kw) < 0) return false
    }
    return true
  })
})

// 分页数据
const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

// 统计口径：当前筛选范围内的批次聚合
const kpi = computed(() => {
  const rows = filteredRows.value
  let expired = 0
  let warn30 = 0
  let warn90 = 0
  let amount = 0
  let highAmount = 0
  const depts = new Set()
  for (const r of rows) {
    if (r.level === '已过期') expired += 1
    else if (r.level === '30天预警') warn30 += 1
    else if (r.level === '90天预警') warn90 += 1
    const amt = Number(r.qty || 0) * Number(r.price || 0)
    amount += amt
    if (isHigh(r)) highAmount += amt
    depts.add(r.deptId)
  }
  return {
    expired: expired,
    warn30: warn30,
    warn90: warn90,
    amount: Number(amount.toFixed(2)),
    highAmount: Number(highAmount.toFixed(2)),
    deptCount: depts.size
  }
})

const selectedAmount = computed(() =>
  Number(
    selectedRows.value
      .reduce((sum, r) => sum + Number(r.qty || 0) * Number(r.price || 0), 0)
      .toFixed(2)
  )
)

function onSelectionChange(rows) {
  selectedRows.value = rows
}

function resetFilters() {
  filterLevel.value = '全部'
  filterDept.value = '全部'
  keyword.value = ''
  highOnly.value = false
  page.value = 1
}

function refresh() {
  spd.load().then(() => {
    ElMessage.success('数据已刷新')
  })
}

// 处置建议文本
function adviceOf(row) {
  const amt = money(row.qty * row.price)
  const head =
    row.deptName + ' / ' + row.materialName + ' / 批号 ' + row.batchNo +
    '（剩余 ' + row.daysLeft + ' 天，金额 ' + amt + ' 元）'
  if (row.level === '已过期') {
    return head + '：已过期批次，建议立即下架隔离、单独存放并按报损流程处置，禁止出库使用。'
  }
  if (row.level === '30天预警') {
    return head + '：30 天内到期，建议限期使用、出库顺序前移，到期前 3 天仍未用完则办理退库或报废。'
  }
  return head + '：近效期批次，建议优先出库使用，并调拨至周转较快的科室消耗，避免过期。'
}

function openAdvice() {
  const rows = selectedRows.value
  if (!rows.length) {
    ElMessage.warning('请先勾选需要生成处置建议的批次')
    return
  }
  const text = rows.map((r, i) => (i + 1) + '. ' + adviceOf(r)).join('\n')
  adviceText.value = '近效期处置建议（生成时间：' + new Date().toLocaleString() + '）\n' + text
  const operator = (auth.user && auth.user.name) || '系统'
  spd.addLog(
    '效期处置建议',
    '生成 ' + rows.length + ' 条近效期处置建议，涉及金额 ' + money(selectedAmount.value) + ' 元',
    operator
  )
  adviceVisible.value = true
}

function copyAdvice() {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(adviceText.value).then(
      () => ElMessage.success('建议文本已复制'),
      () => ElMessage.warning('当前浏览器不支持自动复制，请手动选择文本')
    )
  } else {
    ElMessage.warning('当前浏览器不支持自动复制，请手动选择文本')
  }
}

// CSV 导出（加 BOM 便于 Excel 直接打开中文）
function exportCsv() {
  const header = ['科室', '耗材', '类别', '批号', '库存数量', '单位', '单价', '金额', '生产日期', '有效期', '剩余天数', '预警级别', '是否高值']
  const rows = filteredRows.value.map((r) => [
    r.deptName,
    r.materialName,
    categoryOf(r.materialId),
    r.batchNo,
    r.qty,
    r.unit,
    r.price,
    Number((Number(r.qty || 0) * Number(r.price || 0)).toFixed(2)),
    r.producedAt,
    r.expiry,
    r.daysLeft,
    r.level,
    isHigh(r) ? '高值' : '普通'
  ])
  downloadCsv('效期预警明细_' + new Date().toISOString().slice(0, 10) + '.csv', header, rows)
  ElMessage.success('已导出 ' + rows.length + ' 条预警记录')
}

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

// 图1：按科室预警批次数（按级别堆叠）
const deptBarOption = computed(() => {
  const map = new Map()
  for (const r of filteredRows.value) {
    const cur = map.get(r.deptName) || { '90天预警': 0, '30天预警': 0, '已过期': 0 }
    cur[r.level] = (cur[r.level] || 0) + 1
    map.set(r.deptName, cur)
  }
  const names = Array.from(map.keys())
    .sort((a, b) => {
      const ta = map.get(a)['90天预警'] + map.get(a)['30天预警'] + map.get(a)['已过期']
      const tb = map.get(b)['90天预警'] + map.get(b)['30天预警'] + map.get(b)['已过期']
      return tb - ta
    })
    .slice(0, 12)
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['90天预警', '30天预警', '已过期'], top: 0 },
    grid: { left: 60, right: 20, top: 36, bottom: 60 },
    xAxis: { type: 'category', data: names, axisLabel: { rotate: 34, fontSize: 10 } },
    yAxis: { type: 'value', name: '批次', splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '90天预警', type: 'bar', stack: 'w', data: names.map((n) => map.get(n)['90天预警']), itemStyle: { color: '#2f8df5' }, barWidth: 18 },
      { name: '30天预警', type: 'bar', stack: 'w', data: names.map((n) => map.get(n)['30天预警']), itemStyle: { color: '#e49a23' } },
      { name: '已过期', type: 'bar', stack: 'w', data: names.map((n) => map.get(n)['已过期']), itemStyle: { color: '#e25757', borderRadius: [4, 4, 0, 0] } }
    ]
  }
})

// 图2：按耗材类别金额分布
const categoryPieOption = computed(() => {
  const map = new Map()
  for (const r of filteredRows.value) {
    const cat = categoryOf(r.materialId)
    const amt = Number(r.qty || 0) * Number(r.price || 0)
    map.set(cat, (map.get(cat) || 0) + amt)
  }
  const data = Array.from(map.entries())
    .map(([name, value]) => ({ name: name, value: Number(value.toFixed(2)) }))
    .sort((a, b) => b.value - a.value)
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} 元 ({d}%)' },
    legend: { type: 'scroll', orient: 'vertical', right: 0, top: 'center', textStyle: { fontSize: 10 } },
    series: [{
      type: 'pie',
      radius: ['42%', '68%'],
      center: ['38%', '52%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { formatter: '{b}\n{d}%', fontSize: 10 },
      data: data
    }]
  }
})
</script>
