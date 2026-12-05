<template>
  <div class="page" v-loading="spd.loading">
    <div class="page-head">
      <div>
        <h2 class="page-title">权限与操作日志</h2>
        <p class="page-desc">
          权限矩阵来源：src/stores/auth.js 的 PERMISSIONS 常量（页面级 + 操作级，最小权限原则）。
          操作日志留存 {{ spd.logs.length }} 条，用于关键业务动作的合规追溯与事后审计。
        </p>
      </div>
      <div class="toolbar">
        <el-button type="danger" plain @click="resetDemo">重置演示数据</el-button>
        <el-button @click="refresh">刷新数据</el-button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background:#2f8df5"><el-icon><User /></el-icon></div>
        <div>
          <div class="stat-value nowrap" style="font-size:18px">{{ currentUser.name || '未登录' }}</div>
          <div class="stat-label">当前登录用户</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><Avatar /></el-icon></div>
        <div>
          <div class="stat-value nowrap" style="font-size:18px">{{ currentUser.roleName || '—' }}</div>
          <div class="stat-label">当前角色</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#7a6cf0"><el-icon><OfficeBuilding /></el-icon></div>
        <div>
          <div class="stat-value nowrap" style="font-size:18px">{{ currentUser.deptName || '—' }}</div>
          <div class="stat-label">所属科室</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><Lock /></el-icon></div>
        <div>
          <div class="stat-value">{{ visibleModules.length }} / {{ modules.length }}</div>
          <div class="stat-label">当前角色可见模块数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#118a9c"><el-icon><List /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.logs.length }}</div>
          <div class="stat-label">操作日志条数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e25757"><el-icon><CircleCheck /></el-icon></div>
        <div>
          <div class="stat-value">{{ roles.length }}</div>
          <div class="stat-label">受控角色数</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>当前登录用户信息</span>
        <span class="muted tiny">用于课程设计答辩中的角色演示与越权用例复现</span>
      </div>
      <el-descriptions :column="4" border size="small">
        <el-descriptions-item label="用户名">{{ currentUser.username || '—' }}</el-descriptions-item>
        <el-descriptions-item label="姓名">{{ currentUser.name || '—' }}</el-descriptions-item>
        <el-descriptions-item label="角色标识">{{ currentUser.role || '—' }}</el-descriptions-item>
        <el-descriptions-item label="角色名称">{{ currentUser.roleName || '—' }}</el-descriptions-item>
        <el-descriptions-item label="所属科室 ID">{{ currentUser.deptId || '—' }}</el-descriptions-item>
        <el-descriptions-item label="所属科室">{{ currentUser.deptName || '—' }}</el-descriptions-item>
        <el-descriptions-item label="可见模块">{{ visibleModules.map((m) => m.label).join('、') || '—' }}</el-descriptions-item>
        <el-descriptions-item label="数据范围">{{ dataScopeText }}</el-descriptions-item>
      </el-descriptions>
      <div class="formula-box" style="margin-top:12px">
        <div><b>权限设计原则：</b>采用最小权限原则，按“角色 × 模块 × 操作”三级控制；页面可见性由前端路由守卫统一校验（router.beforeEach → auth.can(access)），操作级权限由按钮显隐与数据过滤共同实现。</div>
        <div><b>角色约束：</b>科室护士长仅可见本科室数据（数据按 auth.user.deptId 过滤）；手术使用登记医生仅拥有“一物一码追溯”登记与查询能力，不参与成本与补货决策；合规审计为只读角色，可查看看板、效期、消耗成本与操作日志，但无任何写操作权限。</div>
        <div><b>说明：</b>本原型为纯前端演示，权限拦截在前端层面模拟实现；真实系统必须由后端接口再次校验角色与数据归属，前端拦截不可作为唯一安全边界。</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>角色权限矩阵（模块可见性）</span>
        <span class="muted tiny">✔ 表示该角色可见该模块，— 表示不可见</span>
      </div>
      <el-table :data="matrixRows" size="small" stripe>
        <el-table-column label="角色" width="150" fixed>
          <template #default="{ row }">
            <span>{{ row.roleName }}</span>
            <span class="muted tiny mono">（{{ row.role }}）</span>
          </template>
        </el-table-column>
        <el-table-column v-for="m in modules" :key="m.key" :label="m.label" min-width="110" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.cells[m.key]" type="success" size="small" effect="plain">✔</el-tag>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="card">
      <div class="card-title">
        <span>角色操作权限（写操作清单）</span>
        <span class="muted tiny">写操作一律记录操作日志，便于合规追溯</span>
      </div>
      <el-table :data="actionRows" size="small" stripe>
        <el-table-column prop="roleName" label="角色" width="150" />
        <el-table-column prop="writeOps" label="允许的写操作" min-width="280" />
        <el-table-column prop="denyOps" label="禁止的操作" min-width="280" />
        <el-table-column prop="scope" label="数据范围" min-width="200" />
      </el-table>
    </div>

    <div class="card">
      <div class="card-title">
        <span>越权拦截用例（静态说明）</span>
        <span class="muted tiny">拦截点均为前端路由守卫 auth.can(access) 与按科室 / 角色的数据过滤</span>
      </div>
      <el-table :data="denyCases" size="small" stripe>
        <el-table-column prop="id" label="用例编号" width="90" class-name="mono" />
        <el-table-column prop="role" label="角色" width="130" />
        <el-table-column prop="scene" label="越权操作" min-width="220" />
        <el-table-column prop="point" label="拦截点" min-width="260" />
        <el-table-column prop="result" label="预期拦截结果" min-width="220" />
      </el-table>
    </div>

    <div class="card">
      <div class="card-title">
        <span>操作日志</span>
        <span class="muted tiny">日志留存用于合规追溯：谁、在何时、对哪条业务数据做了什么操作</span>
      </div>
      <div class="toolbar" style="margin-bottom:10px">
        <el-input v-model="logKeyword" placeholder="按操作类型 / 详情 / 操作人搜索" style="width:280px" clearable />
        <el-button @click="logKeyword = ''">清空搜索</el-button>
        <span class="muted tiny">共 {{ filteredLogs.length }} 条 / 全部 {{ spd.logs.length }} 条</span>
      </div>
      <el-table :data="pagedLogs" size="small" stripe>
        <el-table-column label="时间" width="180">
          <template #default="{ row }">
            <span class="mono nowrap">{{ String(row.ts).replace('T', ' ').slice(0, 19) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="action" label="操作类型" width="150">
          <template #default="{ row }">
            <el-tag type="primary" size="small" effect="plain">{{ row.action }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="detail" label="详情" min-width="320" show-overflow-tooltip />
        <el-table-column prop="operator" label="操作人" width="120" />
      </el-table>
      <el-pagination
        v-model:current-page="logPage"
        v-model:page-size="logPageSize"
        :total="filteredLogs.length"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        background
        style="margin-top:12px;justify-content:flex-end"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Avatar, CircleCheck, List, Lock, OfficeBuilding, User
} from '@element-plus/icons-vue'
import { useSpdStore } from '../stores/spd'
import { useAuthStore, PERMISSIONS, ROLE_LABELS } from '../stores/auth'

const spd = useSpdStore()
const auth = useAuthStore()

const logKeyword = ref('')
const logPage = ref(1)
const logPageSize = ref(20)

onMounted(async () => {
  if (!spd.ready) await spd.load()
})

// 模块清单（与路由 meta.access、PERMISSIONS 键一一对应）
const modules = [
  { key: 'dashboard', label: '看板' },
  { key: 'material', label: '耗材档案与定数' },
  { key: 'requisition', label: '申领与配送' },
  { key: 'replenishment', label: '定数补货建议' },
  { key: 'trace', label: '一物一码追溯' },
  { key: 'expiry', label: '效期预警' },
  { key: 'cost', label: '消耗结算与成本' },
  { key: 'system', label: '权限与操作日志' }
]

const roles = ['admin', 'keeper', 'nurse', 'doctor', 'auditor']

const currentUser = computed(() => (auth.user ? auth.user : {}))

const visibleModules = computed(() => modules.filter((m) => auth.can(m.key)))

const dataScopeText = computed(() => {
  const role = currentUser.value.role
  if (role === 'nurse') return '仅本科室（' + (currentUser.value.deptName || '所属科室') + '）数据'
  if (role === 'doctor') return '仅本科室追溯与使用登记数据'
  if (role === 'auditor') return '全院只读（不含任何写操作）'
  if (role === 'admin' || role === 'keeper') return '全院数据'
  return '未登录'
})

// 权限矩阵行
const matrixRows = computed(() =>
  roles.map((role) => {
    const cells = {}
    for (const m of modules) cells[m.key] = (PERMISSIONS[role] || []).indexOf(m.key) >= 0
    return { role: role, roleName: ROLE_LABELS[role] || role, cells: cells }
  })
)

// 操作权限清单
const actionRows = [
  {
    role: 'admin',
    roleName: '中心库管理员',
    writeOps: '定数维护、申领审核与配送、扫码出入库、效期处置、补货策略调参、演示数据重置',
    denyOps: '无（受系统级操作留痕约束）',
    scope: '全院'
  },
  {
    role: 'keeper',
    roleName: '中心库库管',
    writeOps: '定数维护、申领审核与配送、扫码出入库、效期处置建议',
    denyOps: '重置演示数据、查看权限矩阵与操作日志',
    scope: '全院'
  },
  {
    role: 'nurse',
    roleName: '科室护士长',
    writeOps: '本科室发起申领、扫码领用、本科室效期处置建议',
    denyOps: '修改其他科室定数、查看补货策略与成本决策数据、操作日志与权限矩阵',
    scope: '仅本科室'
  },
  {
    role: 'doctor',
    roleName: '手术使用登记',
    writeOps: '高值耗材一物一码使用登记（患者脱敏信息）',
    denyOps: '查看成本报表、补货建议、定数维护、申领审核',
    scope: '仅本科室追溯数据'
  },
  {
    role: 'auditor',
    roleName: '合规审计',
    writeOps: '无（只读角色）',
    denyOps: '任何写操作，包括定数维护、申领审核、效期处置与使用登记',
    scope: '全院只读'
  }
]

// 越权拦截用例
const denyCases = [
  {
    id: 'TC-01',
    role: '科室护士长 nurse',
    scene: '直接输入路由 /replenishment 访问「定数补货建议」页',
    point: '路由守卫 auth.can("replenishment")：nurse 权限集不含 replenishment',
    result: '拦截并重定向至 /dashboard，提示无该模块权限'
  },
  {
    id: 'TC-02',
    role: '手术使用登记 doctor',
    scene: '访问「消耗结算与成本」页查看科室成本数据',
    point: '路由守卫 auth.can("cost")：doctor 权限集仅含 trace',
    result: '拦截并重定向至 /dashboard，不得查看任何成本金额'
  },
  {
    id: 'TC-03',
    role: '科室护士长 nurse',
    scene: '跨科室查看 / 修改其他科室的耗材定数',
    point: '页面数据过滤按 auth.user.deptId 限定；定数写操作前校验记录所属科室',
    result: '列表仅返回本科室定数，跨科室更新请求被拒绝并写入操作日志'
  },
  {
    id: 'TC-04',
    role: '合规审计 auditor',
    scene: '进入「耗材档案与定数」页并尝试修改定数',
    point: 'auditor 权限集不含 material，路由守卫拦截；页面上写操作按钮只读',
    result: '页面不可进入；若以接口方式尝试更新定数，后端应校验只读角色并拒绝'
  },
  {
    id: 'TC-05',
    role: '手术使用登记 doctor',
    scene: '访问运行看板查看全院消耗与断货指标',
    point: '路由守卫 auth.can("dashboard")：doctor 权限集仅含 trace',
    result: '拦截并重定向至 /dashboard，避免越权获取经营指标'
  },
  {
    id: 'TC-06',
    role: '中心库库管 keeper',
    scene: '访问「权限与操作日志」页查看角色矩阵与他人操作日志',
    point: '路由守卫 auth.can("system")：keeper 权限集不含 system',
    result: '拦截并重定向至 /dashboard，仅 admin 与 auditor 可见本页'
  }
]

// 操作日志检索与分页
const filteredLogs = computed(() => {
  const kw = logKeyword.value.trim().toLowerCase()
  if (!kw) return spd.logs
  return spd.logs.filter((l) =>
    (l.action + ' ' + l.detail + ' ' + l.operator).toLowerCase().indexOf(kw) >= 0
  )
})

const pagedLogs = computed(() => {
  const start = (logPage.value - 1) * logPageSize.value
  return filteredLogs.value.slice(start, start + logPageSize.value)
})

function refresh() {
  spd.load().then(() => ElMessage.success('数据已刷新'))
}

function resetDemo() {
  ElMessageBox.confirm(
    '重置将清空本地快照中的定数、台账、批次与操作日志，并重新生成演示数据，是否继续？',
    '重置演示数据确认',
    { type: 'warning', confirmButtonText: '确认重置', cancelButtonText: '取消' }
  )
    .then(async () => {
      // resetDemo 会清除本地快照并触发重新加载，此处再等待一次加载完成，保证提示时数据已是初始状态
      spd.resetDemo()
      await spd.load()
      ElMessage.success('演示数据已重置为初始状态')
    })
    .catch(() => {
      // 用户取消重置，无需处理
    })
}
</script>
