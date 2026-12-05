<template>
  <div class="page" v-loading="spd.loading">
    <div class="page-head">
      <div>
        <h2 class="page-title">耗材档案与科室定数</h2>
        <p class="page-desc">
          维护 {{ spd.materials.length }} 个耗材品规与 {{ scopeRows.length }} 条科室定数记录。
          定数＝科室二级库安全库存上限，补货点＝触发补货的阈值，现存量低于补货点时自动进入补货建议清单。
        </p>
      </div>
      <div class="toolbar">
        <el-button type="primary" plain @click="refresh">刷新数据</el-button>
        <el-button @click="resetFilter">重置筛选</el-button>
      </div>
    </div>

    <el-alert
      v-if="isNurse"
      type="warning"
      show-icon
      :closable="false"
      class="mb"
      title="当前仅可查看本科室数据"
      :description="'当前登录角色为科室护士长（' + auth.roleName + '），页面仅展示 ' + auth.deptName + '（' + auth.deptId + '）的定数记录。'"
    />

    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background:#2f8df5"><el-icon><Files /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.materials.length }}</div>
          <div class="stat-label">在册耗材品规总数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><Money /></el-icon></div>
        <div>
          <div class="stat-value">{{ highValueKinds }}</div>
          <div class="stat-label">高值耗材品规数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><OfficeBuilding /></el-icon></div>
        <div>
          <div class="stat-value">{{ configuredDepts }}</div>
          <div class="stat-label">已配置定数的科室数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e25757"><el-icon><Warning /></el-icon></div>
        <div>
          <div class="stat-value">{{ lowStockCount }}</div>
          <div class="stat-label">低于补货点的定数条目数</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>定数查询</span>
        <span class="muted tiny">命中 {{ filteredRows.length }} 条记录 · 数据为构造脱敏演示数据</span>
      </div>

      <el-form :inline="true" class="filter-form">
        <el-form-item label="科室">
          <el-select v-model="query.deptId" placeholder="全部科室" clearable style="width:180px">
            <el-option v-for="d in deptOptions" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键字">
          <el-input v-model="query.keyword" placeholder="耗材名称 / 编码" clearable style="width:190px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="query.category" placeholder="全部分类" clearable style="width:150px">
            <el-option v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否高值">
          <el-select v-model="query.highValue" style="width:110px">
            <el-option label="全部" value="all" />
            <el-option label="是" value="yes" />
            <el-option label="否" value="no" />
          </el-select>
        </el-form-item>
        <el-form-item label="库存状态">
          <el-select v-model="query.stockStatus" style="width:150px">
            <el-option label="全部" value="all" />
            <el-option label="低于补货点" value="low" />
            <el-option label="正常" value="normal" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="pageRows" size="small" stripe border>
        <el-table-column prop="deptName" label="科室" width="140" show-overflow-tooltip />
        <el-table-column prop="materialName" label="耗材名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="编码" width="100">
          <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
        </el-table-column>
        <el-table-column label="规格" width="90">
          <template #default="{ row }">{{ specOf(row) }}</template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="110" show-overflow-tooltip />
        <el-table-column label="高值" width="70" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.highValue" type="warning" size="small" effect="plain">高值</el-tag>
            <span v-else class="muted tiny">普通</span>
          </template>
        </el-table-column>
        <el-table-column label="单位" width="60" align="center" prop="unit" />
        <el-table-column label="单价（元）" width="100" align="right">
          <template #default="{ row }">{{ money(row.price) }}</template>
        </el-table-column>
        <el-table-column label="定数" width="80" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.maxQty) }}</span></template>
        </el-table-column>
        <el-table-column label="补货点" width="80" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.reorderPoint) }}</span></template>
        </el-table-column>
        <el-table-column label="现存" width="80" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.currentQty) }}</span></template>
        </el-table-column>
        <el-table-column label="在途" width="80" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.onWayQty) }}</span></template>
        </el-table-column>
        <el-table-column label="可用量" width="90" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(availableOf(row)) }}</span></template>
        </el-table-column>
        <el-table-column label="库存状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="stockTag(row).type" size="small" effect="plain">{{ stockTag(row).text }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="近 90 天断货次数" width="120" align="right">
          <template #default="{ row }">
            <span :style="{ color: row.historyStockoutTimes > 0 ? '#e25757' : '#6b7280' }">{{ row.historyStockoutTimes || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="最后更新" width="110" align="center">
          <template #default="{ row }"><span class="mono">{{ row.lastUpdated }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="openAdjust(row)">调整定数</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="filteredRows.length"
          layout="total, sizes, prev, pager, next, jumper"
          background
        />
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>定数规则说明</span>
        <span class="muted tiny">课程设计规则口径</span>
      </div>
      <div class="formula-box">
        <div><b>定数（maxQty）</b>：科室二级库的安全库存上限，表示该耗材在本科室允许的最高储备量；</div>
        <div><b>补货点（reorderPoint）</b>：触发补货的阈值，规则满足 <span class="mono">1 ≤ 补货点 ≤ 定数</span>；</div>
        <div><b>可用量</b> = 现存（currentQty）+ 在途（onWayQty）；当 <span class="mono">可用量 ≤ 补货点</span> 时，系统自动生成补货建议并进入补货策略对比页；</div>
        <div><b>高值耗材</b>：单价 ≥ 2000 元，额外要求一物一码扫码出入库与使用登记，闭环率纳入运行看板考核；</div>
        <div><b>定数调整</b>：由中心库管理员或库管在本页调整并留痕（操作日志记录调整前后定数与补货点）。</div>
        <div class="muted">以上为《软件工程综合实训 I》T20 选题的教学演示口径，非医院实际管理制度。</div>
      </div>
    </div>

    <el-dialog v-model="adjustVisible" title="调整定数与补货点" width="540px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="科室"><span>{{ form.deptName }}</span></el-form-item>
        <el-form-item label="耗材">
          <span>{{ form.materialName }}</span>
          <span class="muted mono tiny">（{{ form.code }} · {{ form.unit }}）</span>
        </el-form-item>
        <el-form-item label="定数" prop="maxQty">
          <el-input-number v-model="form.maxQty" :min="1" :step="1" step-strictly controls-position="right" />
          <span class="muted tiny">科室二级库安全库存上限，取值 ≥ 1</span>
        </el-form-item>
        <el-form-item label="补货点" prop="reorderPoint">
          <el-input-number v-model="form.reorderPoint" :min="1" :max="form.maxQty" :step="1" step-strictly controls-position="right" />
          <span class="muted tiny">取值 ≥ 1 且 ≤ 定数（当前上限 {{ form.maxQty }}）</span>
        </el-form-item>
        <el-form-item label="原值">
          <span class="mono tiny">定数 {{ form.originMaxQty }} / 补货点 {{ form.originReorderPoint }}</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adjustVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAdjust">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Files, Money, OfficeBuilding, Warning } from '@element-plus/icons-vue'
import { useSpdStore } from '../stores/spd'
import { useAuthStore } from '../stores/auth'
import { money, qtyText } from '../utils/format'

const spd = useSpdStore()
const auth = useAuthStore()

// 查询条件
const query = reactive({
  deptId: '',
  keyword: '',
  category: '',
  highValue: 'all',
  stockStatus: 'all'
})
const page = ref(1)
const pageSize = ref(10)

// 调整定数弹窗
const adjustVisible = ref(false)
const formRef = ref(null)
const form = reactive({
  id: '',
  deptName: '',
  materialName: '',
  code: '',
  unit: '',
  maxQty: 1,
  reorderPoint: 1,
  originMaxQty: 1,
  originReorderPoint: 1
})

// 护士长角色仅能查看本科室数据
const isNurse = computed(() => auth.role === 'nurse')

const scopeRows = computed(() => {
  if (isNurse.value) return spd.policies.filter((p) => p.deptId === auth.deptId)
  return spd.policies
})

const deptOptions = computed(() => {
  if (isNurse.value) return spd.departments.filter((d) => d.id === auth.deptId)
  return spd.departments
})

const categoryOptions = computed(() => {
  const set = new Set(scopeRows.value.map((p) => p.category).filter(Boolean))
  return Array.from(set).sort()
})

const highValueKinds = computed(() => spd.materials.filter((m) => m.highValue).length)

const configuredDepts = computed(() => new Set(scopeRows.value.map((p) => p.deptId)).size)

// 低于补货点的条目直接取用 store 的 lowStockRows（口径与看板一致）
const lowStockCount = computed(() => {
  const rows = isNurse.value ? spd.lowStockRows.filter((r) => r.deptId === auth.deptId) : spd.lowStockRows
  return rows.length
})

// 关键字命中高亮用的匹配函数：耗材名称或编码
function matched(row) {
  const kw = query.keyword.trim().toLowerCase()
  if (!kw) return true
  return String(row.materialName || '').toLowerCase().includes(kw) || String(row.code || '').toLowerCase().includes(kw)
}

const filteredRows = computed(() => {
  return scopeRows.value.filter((row) => {
    if (query.deptId && row.deptId !== query.deptId) return false
    if (query.category && row.category !== query.category) return false
    if (query.highValue === 'yes' && !row.highValue) return false
    if (query.highValue === 'no' && row.highValue) return false
    if (query.stockStatus === 'low' && availableOf(row) > row.reorderPoint) return false
    if (query.stockStatus === 'normal' && availableOf(row) <= row.reorderPoint) return false
    return matched(row)
  })
})

const pageRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

watch(pageSize, () => { page.value = 1 })
watch(filteredRows, () => { if (page.value * pageSize.value > filteredRows.value.length) page.value = 1 })

// 可用量 = 现存 + 在途
function availableOf(row) {
  return Number(row.currentQty || 0) + Number(row.onWayQty || 0)
}

// 规格取自耗材档案主数据，定数记录中不冗余存储
function specOf(row) {
  const m = spd.materialMap[row.materialId]
  return m ? m.spec : '—'
}

// 库存状态标签
function stockTag(row) {
  if (Number(row.currentQty || 0) <= 0) return { type: 'danger', text: '无库存' }
  if (availableOf(row) <= row.reorderPoint) return { type: 'warning', text: '低于补货点' }
  return { type: 'success', text: '正常' }
}

function handleQuery() {
  page.value = 1
}

function resetFilter() {
  query.deptId = ''
  query.keyword = ''
  query.category = ''
  query.highValue = 'all'
  query.stockStatus = 'all'
  page.value = 1
}

async function refresh() {
  await spd.load()
  ElMessage.success('数据已刷新')
}

// 打开定数调整弹窗
function openAdjust(row) {
  form.id = row.id
  form.deptName = row.deptName
  form.materialName = row.materialName
  form.code = row.code
  form.unit = row.unit
  form.maxQty = Number(row.maxQty)
  form.reorderPoint = Number(row.reorderPoint)
  form.originMaxQty = Number(row.maxQty)
  form.originReorderPoint = Number(row.reorderPoint)
  adjustVisible.value = true
  if (formRef.value) formRef.value.clearValidate()
}

// 校验规则：定数 ≥ 1；补货点 ≥ 1 且 ≤ 定数
const rules = {
  maxQty: [
    { required: true, message: '请输入定数', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value == null || Number(value) < 1) callback(new Error('定数必须大于等于 1'))
        else callback()
      },
      trigger: 'blur'
    }
  ],
  reorderPoint: [
    {
      validator: (rule, value, callback) => {
        const max = Number(form.maxQty)
        if (value == null || Number(value) < 1) callback(new Error('补货点必须大于等于 1'))
        else if (Number(value) > max) callback(new Error('补货点不能超过定数（当前定数 ' + max + '）'))
        else callback()
      },
      trigger: 'blur'
    }
  ]
}

async function submitAdjust() {
  const valid = await formRef.value.validate().then(() => true).catch(() => false)
  if (!valid) {
    ElMessage.error('定数或补货点填写不合法，请按提示修正')
    return
  }
  try {
    spd.updatePolicy({ id: form.id, maxQty: Number(form.maxQty), reorderPoint: Number(form.reorderPoint) })
    ElMessage.success('定数已更新：' + form.deptName + ' · ' + form.materialName + '（定数 ' + form.maxQty + ' / 补货点 ' + form.reorderPoint + '）')
    adjustVisible.value = false
  } catch (e) {
    ElMessage.error(e && e.message ? e.message : '定数保存失败')
  }
}

onMounted(async () => {
  if (!spd.ready) await spd.load()
})
</script>

<style scoped>
.mb { margin-bottom: 14px; }
.filter-form { margin-bottom: 4px; }
.pager { margin-top: 12px; display: flex; justify-content: flex-end; }
</style>
