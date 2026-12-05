<template>
  <div class="page" v-loading="spd.loading">
    <div class="page-head">
      <div>
        <h2 class="page-title">高值耗材一物一码追溯</h2>
        <p class="page-desc">
          覆盖"中心库入库 → 配送到科室二级库 → 科室扫码领用 → 手术使用登记"四个环节的完整链路，
          任一环节缺失即标记「未闭环」并红色告警；支持按批号反查同批耗材的使用记录。数据为构造脱敏演示数据。
        </p>
      </div>
      <div class="toolbar">
        <el-button type="primary" :icon="Postcard" @click="openRegister()">使用登记</el-button>
        <el-button :icon="Refresh" @click="refresh">刷新数据</el-button>
      </div>
    </div>

    <!-- KPI -->
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background:#2f8df5"><el-icon><Tickets /></el-icon></div>
        <div>
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">高值耗材码总数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><CircleCheck /></el-icon></div>
        <div>
          <div class="stat-value">{{ stats.registered }}</div>
          <div class="stat-label">已使用并完成登记数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><Connection /></el-icon></div>
        <div>
          <div class="stat-value">{{ stats.closureRate }}%</div>
          <div class="stat-label">扫码闭环率</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><Goods /></el-icon></div>
        <div>
          <div class="stat-value">{{ stats.inStock }}</div>
          <div class="stat-label">在库未使用数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e25757"><el-icon><Warning /></el-icon></div>
        <div>
          <div class="stat-value">{{ stats.pending }}</div>
          <div class="stat-label">待追溯数（未闭环）</div>
        </div>
      </div>
    </div>

    <!-- 查询区 -->
    <div class="card">
      <div class="card-title">
        <span>一物一码查询</span>
        <span class="muted tiny">命中 {{ filteredCodes.length }} / {{ spd.codes.length }} 枚码</span>
      </div>
      <div class="toolbar" style="margin-bottom:10px">
        <el-select v-model="filterDept" placeholder="全部科室" clearable style="width:190px">
          <el-option v-for="d in deptOptions" :key="d.id" :label="d.name" :value="d.id" />
        </el-select>
        <el-select v-model="filterStatus" placeholder="全部状态" clearable style="width:150px">
          <el-option v-for="s in statusOptions" :key="s" :label="s" :value="s" />
        </el-select>
        <el-input v-model="keyword" placeholder="耗材名称 / 码号关键字" clearable style="width:240px" :prefix-icon="Search" />
        <el-switch v-model="onlyExpired" active-text="只看过期码" />
      </div>
      <el-table :data="pagedCodes" size="small" stripe>
        <el-table-column prop="code" label="码号" width="180" show-overflow-tooltip>
          <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
        </el-table-column>
        <el-table-column prop="materialName" label="耗材" min-width="170" show-overflow-tooltip />
        <el-table-column prop="batchNo" label="批号" width="140" show-overflow-tooltip>
          <template #default="{ row }"><span class="mono">{{ row.batchNo }}</span></template>
        </el-table-column>
        <el-table-column prop="expiry" label="有效期" width="110">
          <template #default="{ row }">
            <span :style="{ color: expired(row.expiry) ? '#e25757' : '' }">{{ row.expiry }}</span>
            <el-tag v-if="expired(row.expiry)" type="danger" size="small" effect="plain" style="margin-left:4px">过期</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="单价" width="100" align="right">
          <template #default="{ row }">{{ money(row.price) }}</template>
        </el-table-column>
        <el-table-column prop="deptName" label="所属科室" width="130" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="94" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small" effect="plain">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="使用日期" width="110">
          <template #default="{ row }">{{ row.usedAt || '-' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="182" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openChain(row)">查看追溯链路</el-button>
            <el-button link type="primary" size="small" @click="openRegister(row)">登记</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="toolbar" style="margin-top:10px;justify-content:flex-end">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="filteredCodes.length"
          layout="total, sizes, prev, pager, next"
          background
        />
      </div>
    </div>

    <!-- 合规异常提示 -->
    <div class="card">
      <div class="card-title">
        <span>合规异常提示（三类分支）</span>
        <span class="muted tiny">硬性要求：高值耗材全链路必须闭环，缺失环节需补录</span>
      </div>
      <el-alert type="error" :closable="false" show-icon style="margin-bottom:10px">
        <template #title>
          当前共有 <b>{{ stats.broken }}</b> 枚码状态为"已使用"但缺少使用登记记录，{{ stats.pending }} 枚码尚未闭环，请优先补录。
        </template>
      </el-alert>
      <el-row :gutter="14">
        <el-col :span="8">
          <div class="formula-box">
            <strong>① 码不存在</strong><br />
            登记时校验码号，store 抛出「该一物一码不存在」，表单不落库并提示核对。
          </div>
        </el-col>
        <el-col :span="8">
          <div class="formula-box">
            <strong>② 重复登记</strong><br />
            码状态已为"已使用"时再次提交，抛出「该耗材已登记使用，不可重复登记」，阻断重复上报。
          </div>
        </el-col>
        <el-col :span="8">
          <div class="formula-box">
            <strong>③ 链路断点缺失</strong><br />
            缺少入库 / 配送 / 领用 / 使用登记任一环节时，追溯链路标记「未闭环」并红色告警。
          </div>
        </el-col>
      </el-row>
      <div class="toolbar" style="margin-top:10px">
        <el-button size="small" @click="demoUnknownCode">演示：登记不存在的码号</el-button>
        <el-button size="small" @click="demoUsedCode">演示：重复登记已使用码号</el-button>
      </div>
    </div>

    <!-- 批次维度追溯 -->
    <div class="card">
      <div class="card-title">
        <span>批次维度追溯（按批号反查同批码使用记录）</span>
        <span class="muted tiny">命中 {{ batchRows.length }} 条使用记录 · 涉及 {{ batchSummary.deptCount }} 个科室</span>
      </div>
      <div class="toolbar" style="margin-bottom:10px">
        <el-select v-model="batchNo" filterable allow-create default-first-option placeholder="选择或输入批号" style="width:260px">
          <el-option v-for="b in batchOptions" :key="b" :label="b" :value="b" />
        </el-select>
        <el-tag type="info" effect="plain">批次数 {{ batchSummary.batchCount }}</el-tag>
        <el-tag type="success" effect="plain">使用合计 {{ batchSummary.usedCount }}</el-tag>
      </div>
      <el-table :data="batchRows" size="small" stripe max-height="320">
        <el-table-column prop="batchNo" label="批号" width="150">
          <template #default="{ row }"><span class="mono">{{ row.batchNo }}</span></template>
        </el-table-column>
        <el-table-column prop="materialName" label="耗材" min-width="180" show-overflow-tooltip />
        <el-table-column prop="usedCount" label="使用数" width="88" align="right" />
        <el-table-column prop="deptName" label="涉及科室" width="130" show-overflow-tooltip />
        <el-table-column prop="patientName" label="患者（脱敏）" width="120">
          <template #default="{ row }"><span class="mono">{{ row.patientName }}</span></template>
        </el-table-column>
        <el-table-column prop="patientNo" label="住院号" width="110">
          <template #default="{ row }"><span class="mono">{{ row.patientNo }}</span></template>
        </el-table-column>
        <el-table-column prop="surgery" label="术式" min-width="180" show-overflow-tooltip />
        <el-table-column prop="usedAt" label="使用日期" width="110" />
        <el-table-column prop="operator" label="术者" width="140" show-overflow-tooltip />
      </el-table>
    </div>

    <!-- 追溯链路弹窗 -->
    <el-dialog v-model="chainVisible" title="一物一码追溯链路" width="760px">
      <div v-if="currentCode">
        <div class="muted tiny" style="margin-bottom:10px">
          码号 <span class="mono">{{ currentCode.code }}</span> ·
          {{ currentCode.materialName }} ·
          批号 <span class="mono">{{ currentCode.batchNo }}</span> ·
          {{ currentCode.deptName }}
        </div>
        <el-alert
          v-if="chain.closedCount < chain.total"
          type="error"
          :closable="false"
          show-icon
          style="margin-bottom:12px"
        >
          <template #title>
            追溯链路未闭环：{{ chain.total - chain.closedCount }} / {{ chain.total }} 个环节缺失，红色环节已标注「未闭环」，请按合规要求补录对应台账。
          </template>
        </el-alert>
        <el-alert v-else type="success" :closable="false" show-icon style="margin-bottom:12px">
          <template #title>追溯链路完整闭环，四个环节记录齐全。</template>
        </el-alert>
        <el-timeline>
          <el-timeline-item
            v-for="step in chain.steps"
            :key="step.key"
            :timestamp="step.time || '时间未记录'"
            :type="step.closed ? 'primary' : 'danger'"
            :hollow="!step.closed"
          >
            <div style="font-weight:700">
              {{ step.title }}
              <el-tag v-if="step.closed" type="success" size="small" effect="plain" style="margin-left:6px">已闭环</el-tag>
              <el-tag v-else type="danger" size="small" effect="dark" style="margin-left:6px">未闭环</el-tag>
            </div>
            <div class="muted tiny" style="margin-top:4px;line-height:1.9">
              操作人：{{ step.operator || '未记录' }} · 批号：<span class="mono">{{ step.batchNo || '未记录' }}</span>
            </div>
            <div v-if="!step.closed" style="color:#e25757;font-size:12px;margin-top:4px">
              {{ step.missing }}
            </div>
            <div v-else class="muted tiny" style="margin-top:2px">{{ step.desc }}</div>
          </el-timeline-item>
        </el-timeline>
      </div>
      <template #footer>
        <el-button @click="chainVisible = false">关闭</el-button>
        <el-button type="primary" @click="openRegister(currentCode)">对该码登记使用</el-button>
      </template>
    </el-dialog>

    <!-- 使用登记弹窗 -->
    <el-dialog v-model="registerVisible" title="高值耗材使用登记" width="560px">
      <el-alert type="warning" :closable="false" show-icon style="margin-bottom:14px">
        <template #title>演示数据，请勿录入真实患者信息；患者姓名请按脱敏格式填写（如：张**）。</template>
      </el-alert>
      <el-form :model="form" label-width="96px">
        <el-form-item label="扫码码号" required>
          <el-input v-model="form.code" placeholder="请输入或扫描一物一码" class="mono" />
        </el-form-item>
        <el-form-item label="患者姓名" required>
          <el-input v-model="form.patientName" placeholder="脱敏格式，如：张**" />
        </el-form-item>
        <el-form-item label="住院号">
          <el-input v-model="form.patientNo" placeholder="如：P123456" class="mono" />
        </el-form-item>
        <el-form-item label="术式" required>
          <el-select v-model="form.surgery" placeholder="请选择术式" style="width:100%">
            <el-option v-for="s in surgeryOptions" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="批号">
          <el-input v-model="form.batchNo" placeholder="不填则取码自带批号" class="mono" />
        </el-form-item>
        <el-form-item label="术者">
          <el-input v-model="form.operator" placeholder="请填写术者姓名" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="registerVisible = false">取消</el-button>
        <el-button type="primary" @click="submitUsage">提交登记</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  CircleCheck, Connection, Goods, Postcard, Refresh, Search, Tickets, Warning
} from '@element-plus/icons-vue'
import { useSpdStore } from '../stores/spd'
import { useAuthStore } from '../stores/auth'
import { money, today } from '../utils/format'

const spd = useSpdStore()
const auth = useAuthStore()

// 查询条件
const keyword = ref('')
const filterDept = ref('')
const filterStatus = ref('')
const onlyExpired = ref(false)
const page = ref(1)
const pageSize = ref(10)

const statusOptions = ['在库', '已出库', '已使用']
const surgeryOptions = [
  '冠状动脉旁路移植术', '全髋关节置换术', '腹腔镜胆囊切除术', '剖宫产术', '经皮肾镜取石术',
  '甲状腺全切术', '开颅血肿清除术', '白内障超声乳化术', '胸腔镜肺叶切除术', '膝关节镜下半月板成形术'
]

// 使用登记表单
const registerVisible = ref(false)
const form = reactive({ code: '', patientName: '张**', patientNo: '', surgery: '', batchNo: '', operator: '' })

// 追溯链路
const chainVisible = ref(false)
const currentCode = ref(null)

// 批次维度追溯
const batchNo = ref('')

// 使用登记索引：码号 → 使用记录
const usageMap = computed(() => {
  const map = new Map()
  for (const u of spd.usages) map.set(u.code, u)
  return map
})

const deptOptions = computed(() => spd.departments.map((d) => ({ id: d.id, name: d.name })))

// KPI 统计
const stats = computed(() => {
  const codes = spd.codes
  const broken = codes.filter((c) => c.status === '已使用' && !usageMap.value.has(c.code)).length
  const pending = codes.filter((c) => c.status === '已出库' || (c.status === '已使用' && !usageMap.value.has(c.code))).length
  return {
    total: spd.traceStats.total,
    registered: spd.traceStats.registered,
    closureRate: spd.traceStats.closureRate,
    inStock: codes.filter((c) => c.status === '在库').length,
    pending,
    broken
  }
})

function expired(dateStr) {
  return !!dateStr && dateStr < today()
}

function statusType(status) {
  if (status === '已使用') return 'primary'
  if (status === '已出库') return 'warning'
  return 'info'
}

// 码列表筛选
const filteredCodes = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return spd.codes.filter((c) => {
    if (filterDept.value && c.deptId !== filterDept.value) return false
    if (filterStatus.value && c.status !== filterStatus.value) return false
    if (onlyExpired.value && !expired(c.expiry)) return false
    if (kw) {
      const hit = c.materialName.toLowerCase().indexOf(kw) >= 0 || c.code.toLowerCase().indexOf(kw) >= 0
      if (!hit) return false
    }
    return true
  })
})

const pagedCodes = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredCodes.value.slice(start, start + pageSize.value)
})

// 批次反查
const batchOptions = computed(() => {
  const set = new Set()
  for (const c of spd.codes) if (c.batchNo) set.add(c.batchNo)
  return Array.from(set).slice(0, 200)
})

const batchRows = computed(() => {
  const kw = (batchNo.value || '').trim().toUpperCase()
  if (!kw) return []
  const rows = []
  for (const c of spd.codes) {
    if (!c.batchNo || c.batchNo.toUpperCase().indexOf(kw) < 0) continue
    const u = usageMap.value.get(c.code)
    if (!u) continue
    rows.push({
      code: c.code,
      batchNo: u.batchNo,
      materialName: u.materialName,
      usedCount: 1,
      deptName: u.deptName,
      patientName: u.patientName,
      patientNo: u.patientNo,
      surgery: u.surgery,
      usedAt: u.usedAt,
      operator: u.operator
    })
  }
  return rows
})

const batchSummary = computed(() => {
  const batches = new Set()
  const depts = new Set()
  for (const r of batchRows.value) {
    batches.add(r.batchNo)
    depts.add(r.deptName)
  }
  return { batchCount: batches.size, usedCount: batchRows.value.length, deptCount: depts.size }
})

// 追溯链路拼装：中心库入库 → 配送到二级库 → 科室扫码领用 → 手术使用登记
function buildChain(code) {
  const usage = usageMap.value.get(code.code)
  const ins = spd.ledger.filter((l) => l.type === 'in' && l.materialId === code.materialId)
  const outs = spd.ledger.filter((l) => l.type === 'out' && l.deptId === code.deptId && l.materialId === code.materialId)
  const rq = spd.requisitions.find((r) => r.deptId === code.deptId && r.items.some((it) => it.materialId === code.materialId))
  // 台账按时间倒序排列：最后一条为最早记录
  const inEvent = ins.length ? ins[ins.length - 1] : null
  const outEvent =
    outs.find((o) => o.batchNo === code.batchNo) ||
    outs.find((o) => String(o.ts).slice(0, 10) <= (code.usedAt || today())) ||
    (outs.length ? outs[0] : null)

  const steps = [
    {
      key: 'in',
      title: '① 中心库入库',
      closed: !!inEvent,
      time: inEvent ? String(inEvent.ts).slice(0, 16).replace('T', ' ') : '',
      operator: inEvent ? inEvent.operator : '',
      batchNo: inEvent ? (inEvent.batchNo || code.batchNo) : code.batchNo,
      desc: inEvent ? '中心库出库扫码入库，数量 ' + inEvent.qty + ' ' + (inEvent.unit || '') : '',
      missing: '未查到中心库入库台账，环节一未闭环。'
    },
    {
      key: 'delivery',
      title: '② 配送到科室二级库',
      closed: !!rq,
      time: rq ? rq.createdAt : '',
      operator: rq ? (rq.warehouseKeeper || rq.applicant) : '',
      batchNo: code.batchNo,
      desc: rq ? '配送单 ' + rq.id + '（' + rq.deliveryType + '）状态：' + rq.status : '',
      missing: '未查到对应配送单，环节二未闭环。'
    },
    {
      key: 'pick',
      title: '③ 科室扫码领用',
      closed: !!outEvent,
      time: outEvent ? String(outEvent.ts).slice(0, 16).replace('T', ' ') : '',
      operator: outEvent ? outEvent.operator : '',
      batchNo: outEvent ? (outEvent.batchNo || code.batchNo) : code.batchNo,
      desc: outEvent ? '科室二级库扫码领用 ' + outEvent.qty + ' ' + (outEvent.unit || '') : '',
      missing: '未查到科室扫码领用台账，环节三未闭环。'
    },
    {
      key: 'usage',
      title: '④ 手术使用登记',
      closed: !!usage,
      time: usage ? usage.usedAt : (code.usedAt || ''),
      operator: usage ? usage.operator : '',
      batchNo: usage ? (usage.batchNo || code.batchNo) : code.batchNo,
      desc: usage
        ? '患者 ' + usage.patientName + '（住院号 ' + usage.patientNo + '）术式：' + usage.surgery
        : '',
      missing: '缺少手术使用登记记录（码状态与登记数据不一致），环节四未闭环。'
    }
  ]
  return { steps, closedCount: steps.filter((s) => s.closed).length, total: steps.length }
}

const chain = ref({ steps: [], closedCount: 0, total: 4 })

function openChain(row) {
  currentCode.value = row
  chain.value = buildChain(row)
  chainVisible.value = true
}

// 使用登记
function openRegister(row) {
  if (row) {
    form.code = row.code
    form.batchNo = row.batchNo || ''
  }
  if (!form.operator) form.operator = (auth.user && auth.user.name) || ''
  registerVisible.value = true
}

function submitUsage() {
  if (!form.code || !form.code.trim()) {
    ElMessage.error('请输入一物一码后再提交登记')
    return
  }
  if (!form.patientName || form.patientName.indexOf('*') < 0) {
    ElMessage.error('患者姓名请按脱敏格式填写（如：张**），请勿录入真实患者信息')
    return
  }
  if (!form.surgery) {
    ElMessage.error('请选择术式')
    return
  }
  try {
    spd.registerUsage({
      code: form.code.trim(),
      patientName: form.patientName,
      patientNo: form.patientNo,
      surgery: form.surgery,
      batchNo: form.batchNo,
      operator: form.operator || '术者登记'
    })
    ElMessage.success('使用登记成功：' + form.code)
    registerVisible.value = false
    form.code = ''
    form.patientNo = ''
    form.surgery = ''
    form.batchNo = ''
  } catch (e) {
    // 捕获异常：码不存在 / 重复登记
    ElMessage.error((e && e.message) || '登记失败')
  }
}

// 异常分支演示
function demoUnknownCode() {
  form.code = 'SPD99999999999999'
  form.patientName = '张**'
  form.surgery = surgeryOptions[0]
  submitUsage()
}

function demoUsedCode() {
  const used = spd.codes.find((c) => c.status === '已使用')
  if (!used) {
    ElMessage.warning('当前没有已使用的码可供演示')
    return
  }
  form.code = used.code
  form.patientName = '张**'
  form.surgery = surgeryOptions[0]
  submitUsage()
}

async function refresh() {
  await spd.load()
  ElMessage.success('数据已刷新')
}

onMounted(async () => {
  if (!spd.ready) await spd.load()
})
</script>
