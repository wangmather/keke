<template>
  <div class="page dash-page" v-loading="spd.loading">
    <section class="hero">
      <div class="hero-content">
        <div class="hero-eyebrow">
          <span class="hero-live"><span class="status-dot"></span> LIVE</span>
          <span class="hero-sep"></span>
          <span>{{ dateLabel }}</span>
          <span class="hero-sep"></span>
          <span>院内供应链实时态势</span>
        </div>

        <h1 class="hero-title">
          <span>{{ greeting }}，{{ auth.user ? auth.user.name : '' }}</span>
          <br />
          <em>让库存刚好，让临床无忧。</em>
        </h1>

        <p class="hero-desc">
          覆盖 {{ spd.departments.length }} 个科室二级库、{{ spd.materials.length }} 个耗材品规。
          用「断货次数 × 积压金额」双指标校准定数补货，用一物一码贯通高值耗材全链路。
        </p>

        <div class="hero-actions">
          <el-button type="primary" @click="go('/replenishment')">
            <span>查看补货建议</span>
            <el-icon><Right /></el-icon>
          </el-button>
          <el-button @click="go('/trace')">
            <el-icon><Postcard /></el-icon>
            一物一码追溯
          </el-button>
          <button class="hero-refresh" type="button" @click="refresh">
            <el-icon><RefreshRight /></el-icon>
            刷新快照
          </button>
        </div>

        <div class="hero-meta">
          <span><i class="meta-dot cyan"></i>定数补货策略在线</span>
          <span><i class="meta-dot mint"></i>扫码链路闭环 {{ spd.traceStats.closureRate }}%</span>
          <span><i class="meta-dot amber"></i>{{ spd.expiryRows.length }} 个批次需关注效期</span>
        </div>
      </div>

      <div class="hero-side">
        <div class="hero-orb">
          <span class="hero-ring ring-a"></span>
          <span class="hero-ring ring-b"></span>
          <span class="hero-ring ring-c"></span>
          <span class="hero-glow"></span>

          <div class="gauge">
            <svg viewBox="0 0 160 160" class="gauge-svg" aria-hidden="true">
              <defs>
                <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#64e0ff" />
                  <stop offset="52%" stop-color="#2f8df5" />
                  <stop offset="100%" stop-color="#8a78ff" />
                </linearGradient>
              </defs>
              <circle class="gauge-track" cx="80" cy="80" r="62" />
              <circle
                class="gauge-progress"
                cx="80"
                cy="80"
                r="62"
                :stroke-dasharray="`${gaugeDash} 389.6`"
                transform="rotate(-90 80 80)"
              />
            </svg>
            <div class="gauge-center">
              <strong class="display">{{ spd.traceStats.closureRate }}<small>%</small></strong>
              <span>扫码闭环率</span>
            </div>
          </div>

          <span class="orb-particle particle-a"></span>
          <span class="orb-particle particle-b"></span>
          <span class="orb-particle particle-c"></span>
        </div>

        <div class="hero-orb-caption">
          <span><span class="status-dot"></span>链路运行正常</span>
          <strong>{{ spd.traceStats.used }}<i>/{{ spd.traceStats.total }}</i> 枚码已闭环</strong>
        </div>
      </div>
    </section>

    <div class="stat-grid dashboard-stats">
      <div class="stat-card">
        <div class="stat-icon" style="background:#2f8df5"><el-icon><OfficeBuilding /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.departments.length }}</div>
          <div class="stat-label">科室二级库</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><Files /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.materials.length }}</div>
          <div class="stat-label">在册耗材品规</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><Refresh /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.lowStockRows.length }}</div>
          <div class="stat-label">低于补货点品种</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e25757"><el-icon><Warning /></el-icon></div>
        <div>
          <div class="stat-value">{{ baseline.stockoutTimes }}</div>
          <div class="stat-label">近 90 天断货次数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#7a6cf0"><el-icon><Money /></el-icon></div>
        <div>
          <div class="stat-value">{{ wan(baseline.excessValue) }}</div>
          <div class="stat-label">平均积压金额（元）</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#118a9c"><el-icon><AlarmClock /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.expiryRows.length }}</div>
          <div class="stat-label">近效期 / 过期批次</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><Postcard /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.traceStats.closureRate }}<small>%</small></div>
          <div class="stat-label">高值耗材扫码闭环率</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><Box /></el-icon></div>
        <div>
          <div class="stat-value">{{ wan(needAmount) }}</div>
          <div class="stat-label">本轮建议补货金额</div>
        </div>
      </div>
    </div>

    <div class="dash-grid dash-grid-main">
      <div class="card chart-card">
        <div class="panel-head">
          <div>
            <span class="panel-kicker">CONSUMPTION PULSE</span>
            <h3>近 30 天科室扫码领用金额</h3>
          </div>
          <span class="panel-badge">按日出库</span>
        </div>
        <EChart :option="trendOption" height="292px" />
      </div>

      <div class="card chart-card">
        <div class="panel-head">
          <div>
            <span class="panel-kicker">DEPARTMENT RANKING</span>
            <h3>科室消耗金额 TOP10</h3>
          </div>
          <span class="panel-badge mint">元</span>
        </div>
        <EChart :option="deptOption" height="292px" />
      </div>
    </div>

    <div class="dash-grid dash-grid-secondary">
      <div class="card chart-card">
        <div class="panel-head">
          <div>
            <span class="panel-kicker">DUAL METRICS</span>
            <h3>断货次数与积压金额对比</h3>
          </div>
          <span class="panel-badge warn">TOP10 科室</span>
        </div>
        <EChart :option="riskOption" height="284px" />
      </div>

      <div class="card expiry-card">
        <div class="panel-head">
          <div>
            <span class="panel-kicker">EXPIRY RADAR</span>
            <h3>近效期与过期批次预警</h3>
          </div>
          <el-button link type="primary" @click="go('/expiry')">全部预警</el-button>
        </div>

        <div class="expiry-list">
          <div
            v-for="row in spd.expiryRows.slice(0, 6)"
            :key="row.id"
            class="expiry-item"
            :class="{ expired: row.daysLeft < 0, urgent: row.daysLeft >= 0 && row.daysLeft <= 30 }"
          >
            <span class="expiry-beacon"></span>
            <div class="expiry-body">
              <strong>{{ row.materialName }}</strong>
              <span>{{ row.deptName }} · 批号 <b class="mono">{{ row.batchNo }}</b></span>
            </div>
            <div class="expiry-days">
              <strong class="display">{{ row.daysLeft < 0 ? Math.abs(row.daysLeft) : row.daysLeft }}</strong>
              <span>{{ row.daysLeft < 0 ? '天前过期' : '天后到期' }}</span>
            </div>
            <span class="expiry-tag" :class="row.daysLeft < 0 ? 'danger' : row.daysLeft <= 30 ? 'warn' : 'normal'">
              {{ row.level }}
            </span>
          </div>
          <div v-if="!spd.expiryRows.length" class="expiry-empty">暂无近效期预警，库存状态良好。</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="panel-head table-head">
        <div>
          <span class="panel-kicker">REPLENISHMENT SIGNALS</span>
          <h3>定数补货建议 TOP10</h3>
        </div>
        <div class="table-head-actions">
          <span class="table-summary">
            共 <b>{{ needRows.length }}</b> 个品种触发 · 建议金额 <b>{{ money(needAmount) }}</b>
          </span>
          <el-button type="primary" plain size="small" @click="go('/replenishment')">策略对比</el-button>
        </div>
      </div>

      <el-table :data="planRows.slice(0, 10)" size="small" stripe>
        <el-table-column prop="deptName" label="科室" width="118" />
        <el-table-column prop="materialName" label="耗材" min-width="190" show-overflow-tooltip />
        <el-table-column prop="currentQty" label="现存" width="72" align="right" />
        <el-table-column prop="onWayQty" label="在途" width="72" align="right" />
        <el-table-column prop="rop" label="补货点" width="86" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.rop) }}</span></template>
        </el-table-column>
        <el-table-column prop="velocity" label="日均消耗" width="92" align="right" />
        <el-table-column label="建议补货" width="92" align="right">
          <template #default="{ row }">
            <span class="suggest-qty" :class="{ active: row.suggestQty > 0 }">{{ qtyText(row.suggestQty) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="建议金额" width="108" align="right">
          <template #default="{ row }">{{ money(row.suggestValue) }}</template>
        </el-table-column>
        <el-table-column prop="reason" label="触发原因" min-width="220" show-overflow-tooltip />
      </el-table>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  OfficeBuilding, Files, Refresh, Warning, Money, AlarmClock, Postcard, Box, Right, RefreshRight
} from '@element-plus/icons-vue'
import { useSpdStore } from '../stores/spd'
import { useAuthStore } from '../stores/auth'
import EChart from '../components/EChart.vue'
import { money, wan, qtyText } from '../utils/format'

const spd = useSpdStore()
const auth = useAuthStore()
const router = useRouter()
const planRows = ref([])

const baseline = computed(() => spd.baselineMetrics)
const needRows = computed(() => planRows.value.filter((r) => r.suggestQty > 0))
const needAmount = computed(() => needRows.value.reduce((s, r) => s + r.suggestValue, 0))

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 6) return '凌晨好'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

const dateLabel = computed(() => {
  const now = new Date()
  const week = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()]
  return `${now.getMonth() + 1} 月 ${now.getDate()} 日 · 周${week}`
})

const gaugeDash = computed(() => ((spd.traceStats.closureRate / 100) * 389.6).toFixed(1))

onMounted(async () => {
  if (!spd.ready) await spd.load()
  planRows.value = spd.plan()
})

function refresh() {
  spd.load().then(() => {
    planRows.value = spd.plan()
    ElMessage.success('数据快照已刷新')
  })
}

function go(path) {
  if (!auth.can(path.slice(1))) {
    ElMessage.warning('当前角色无该模块权限')
    return
  }
  router.push(path)
}

const AXIS_LABEL = { color: '#7891a7', fontSize: 10 }
const AXIS_LINE = { lineStyle: { color: 'rgba(68, 112, 149, 0.16)' } }
const SPLIT_LINE = { lineStyle: { color: 'rgba(68, 112, 149, 0.1)', type: 'dashed' } }

const trendOption = computed(() => {
  const days = []
  const map = new Map()
  const base = new Date()
  for (let i = 29; i >= 0; i--) {
    const d = new Date(base.getTime() - i * 86400000)
    const key = d.toISOString().slice(0, 10)
    days.push(key)
    map.set(key, 0)
  }
  for (const l of spd.ledger) {
    if (l.type !== 'out') continue
    const key = String(l.ts).slice(0, 10)
    if (map.has(key)) map.set(key, map.get(key) + l.qty * (l.price || 0))
  }
  return {
    tooltip: {
      trigger: 'axis',
      valueFormatter: (v) => '¥ ' + Number(v).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
    },
    grid: { left: 54, right: 18, top: 22, bottom: 36 },
    xAxis: {
      type: 'category',
      data: days.map((d) => d.slice(5)),
      boundaryGap: false,
      axisLabel: { ...AXIS_LABEL, interval: 4 },
      axisLine: AXIS_LINE,
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      name: '元',
      nameTextStyle: { color: '#8ba1b3', fontSize: 10, padding: [0, 0, 4, -20] },
      axisLabel: AXIS_LABEL,
      splitLine: SPLIT_LINE
    },
    series: [{
      name: '领用金额',
      type: 'line',
      smooth: 0.45,
      showSymbol: false,
      symbolSize: 7,
      data: days.map((d) => Number(map.get(d).toFixed(2))),
      lineStyle: {
        width: 2.6,
        color: {
          type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
          colorStops: [
            { offset: 0, color: '#2ca8ef' },
            { offset: 0.55, color: '#287cf6' },
            { offset: 1, color: '#8a78ff' }
          ]
        },
        shadowColor: 'rgba(43, 137, 239, 0.28)',
        shadowBlur: 14
      },
      itemStyle: { color: '#287cf6', borderColor: '#fff', borderWidth: 2 },
      areaStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(48, 141, 240, 0.3)' },
            { offset: 0.58, color: 'rgba(70, 164, 236, 0.1)' },
            { offset: 1, color: 'rgba(112, 174, 238, 0)' }
          ]
        }
      }
    }]
  }
})

const deptOption = computed(() => {
  const rows = spd.deptCost.slice(0, 10)
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(92, 153, 206, 0.06)' } },
      valueFormatter: (v) => '¥ ' + Number(v).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
    },
    grid: { left: 98, right: 46, top: 16, bottom: 28 },
    xAxis: {
      type: 'value',
      name: '元',
      nameTextStyle: { color: '#8ba1b3', fontSize: 10 },
      axisLabel: { ...AXIS_LABEL, formatter: (v) => (v >= 10000 ? (v / 10000).toFixed(1) + 'w' : v) },
      splitLine: SPLIT_LINE
    },
    yAxis: {
      type: 'category',
      data: rows.map((r) => r.deptName).reverse(),
      axisLabel: { color: '#5f7a8f', fontSize: 10.5 },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [{
      type: 'bar',
      data: rows.map((r) => Number(r.amount.toFixed(2))).reverse(),
      barWidth: 11,
      showBackground: true,
      backgroundStyle: { color: 'rgba(102, 154, 197, 0.08)', borderRadius: 20 },
      itemStyle: {
        borderRadius: [0, 20, 20, 0],
        color: {
          type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
          colorStops: [
            { offset: 0, color: '#38c7d8' },
            { offset: 1, color: '#2a7ef0' }
          ]
        },
        shadowColor: 'rgba(42, 126, 240, 0.24)',
        shadowBlur: 10
      }
    }]
  }
})

const riskOption = computed(() => {
  const rows = spd.deptCost.slice(0, 10)
  const riskMap = Object.fromEntries(spd.deptRiskMetrics.map((r) => [r.deptId, r]))
  const names = rows.map((r) => r.deptName)
  const stockout = rows.map((r) => (riskMap[r.deptId] ? riskMap[r.deptId].stockoutTimes : 0))
  const excess = rows.map((r) => (riskMap[r.deptId] ? riskMap[r.deptId].excessValue : 0))
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(92, 153, 206, 0.06)' } }
    },
    legend: {
      data: ['断货次数', '积压金额(元)'],
      top: 0,
      right: 4,
      icon: 'roundRect',
      itemWidth: 9,
      itemHeight: 9,
      textStyle: { color: '#6a859a', fontSize: 10 }
    },
    grid: { left: 46, right: 46, top: 36, bottom: 58 },
    xAxis: {
      type: 'category',
      data: names,
      axisLabel: { ...AXIS_LABEL, rotate: 32, fontSize: 9.5 },
      axisLine: AXIS_LINE,
      axisTick: { show: false }
    },
    yAxis: [
      { type: 'value', name: '次数', nameTextStyle: { color: '#8ba1b3', fontSize: 9 }, axisLabel: AXIS_LABEL, splitLine: SPLIT_LINE },
      { type: 'value', name: '金额', nameTextStyle: { color: '#8ba1b3', fontSize: 9 }, axisLabel: { ...AXIS_LABEL, formatter: (v) => (v >= 10000 ? (v / 10000).toFixed(0) + 'w' : v) }, splitLine: { show: false } }
    ],
    series: [
      {
        name: '断货次数',
        type: 'bar',
        data: stockout,
        barWidth: 14,
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#f08585' },
              { offset: 1, color: 'rgba(226, 87, 87, 0.46)' }
            ]
          }
        }
      },
      {
        name: '积压金额(元)',
        type: 'line',
        yAxisIndex: 1,
        data: excess,
        smooth: 0.4,
        showSymbol: false,
        lineStyle: { color: '#e49a23', width: 2.2, shadowColor: 'rgba(228, 154, 35, 0.25)', shadowBlur: 10 },
        itemStyle: { color: '#e49a23' },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(228, 154, 35, 0.18)' },
              { offset: 1, color: 'rgba(228, 154, 35, 0)' }
            ]
          }
        }
      }
    ]
  }
})
</script>

<style scoped>
.dash-page {
  padding-top: 10px;
}

/* --------------------------------------------------------------------------
   Hero
   -------------------------------------------------------------------------- */

.hero {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(280px, 0.7fr);
  gap: 20px;
  align-items: center;
  min-height: 310px;
  margin-bottom: 20px;
  padding: 32px 38px;
  border-radius: 34px;
  overflow: hidden;
  background:
    radial-gradient(90% 140% at 92% 6%, rgba(82, 194, 255, 0.22), transparent 56%),
    radial-gradient(70% 130% at 18% 100%, rgba(129, 111, 255, 0.11), transparent 62%),
    linear-gradient(135deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.4) 52%, rgba(244, 253, 255, 0.6) 100%);
  border: 1px solid rgba(255, 255, 255, 0.82);
  box-shadow:
    0 40px 90px -38px rgba(17, 71, 114, 0.35),
    0 8px 26px -18px rgba(18, 73, 114, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(30px) saturate(155%);
  -webkit-backdrop-filter: blur(30px) saturate(155%);
}

.hero::before {
  content: '';
  position: absolute;
  z-index: -1;
  width: 560px;
  height: 560px;
  right: -190px;
  top: -260px;
  border-radius: 50%;
  border: 1px solid rgba(75, 172, 232, 0.12);
  box-shadow:
    0 0 0 60px rgba(83, 177, 234, 0.035),
    0 0 0 120px rgba(83, 177, 234, 0.022);
  pointer-events: none;
}

.hero::after {
  content: 'SPD';
  position: absolute;
  z-index: -1;
  right: 22px;
  bottom: -56px;
  font-family: "Bahnschrift", "DIN Alternate", sans-serif;
  font-size: 210px;
  font-weight: 800;
  letter-spacing: -0.08em;
  color: rgba(22, 103, 171, 0.035);
  pointer-events: none;
}

.hero-content {
  position: relative;
  z-index: 2;
  min-width: 0;
}

.hero-eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 9.5px;
  font-weight: 620;
  letter-spacing: 0.08em;
  color: #6d899f;
  flex-wrap: wrap;
}

.hero-live {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 8.5px;
  font-weight: 750;
  letter-spacing: 0.14em;
  color: #0b7a60;
  background: rgba(214, 249, 237, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.72);
}

.hero-live .status-dot {
  width: 5px;
  height: 5px;
}

.hero-sep {
  width: 1px;
  height: 9px;
  background: rgba(84, 123, 155, 0.24);
}

.hero-title {
  margin: 18px 0 0;
  color: #102d47;
  font-size: clamp(30px, 3.1vw, 43px);
  font-weight: 790;
  line-height: 1.2;
  letter-spacing: -0.045em;
}

.hero-title em {
  font-style: normal;
  background: linear-gradient(100deg, #0c5fc9 0%, #158ed8 48%, #16b3a9 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-desc {
  max-width: 700px;
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.85;
  color: #56758e;
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 21px;
  flex-wrap: wrap;
}

.hero-actions :deep(.el-button) {
  min-height: 40px;
  border-radius: 13px;
}

.hero-actions :deep(.el-button .el-icon) {
  margin-left: 6px;
}

.hero-refresh {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  padding: 7px 8px;
  border-radius: 9px;
  color: #6a869b;
  font-size: 10.5px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.hero-refresh:hover {
  color: #0f5fb4;
  background: rgba(255, 255, 255, 0.45);
}

.hero-meta {
  display: flex;
  gap: 18px;
  margin-top: 24px;
  flex-wrap: wrap;
  font-size: 10px;
  color: #728da2;
}

.hero-meta span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.meta-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.meta-dot.cyan { background: #2d9bea; box-shadow: 0 0 7px rgba(45, 155, 234, 0.7); }
.meta-dot.mint { background: #27c79b; box-shadow: 0 0 7px rgba(39, 199, 155, 0.7); }
.meta-dot.amber { background: #e8a438; box-shadow: 0 0 7px rgba(232, 164, 56, 0.7); }

.hero-side {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.hero-orb {
  position: relative;
  width: 214px;
  height: 214px;
  display: grid;
  place-items: center;
}

.hero-ring {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(74, 166, 225, 0.16);
}

.ring-a {
  inset: 0;
  border-style: dashed;
  animation: ring-turn 40s linear infinite;
}

.ring-b {
  inset: 16px;
  border-color: rgba(90, 183, 235, 0.2);
  animation: ring-turn 28s linear infinite reverse;
}

.ring-c {
  inset: 31px;
  border-color: rgba(67, 178, 218, 0.1);
}

.hero-glow {
  position: absolute;
  inset: 38px;
  border-radius: 50%;
  background: radial-gradient(circle at 36% 30%, rgba(255, 255, 255, 0.88), rgba(196, 239, 255, 0.34) 40%, rgba(102, 177, 255, 0.12) 66%, transparent 74%);
  box-shadow:
    0 20px 55px -24px rgba(28, 122, 201, 0.46),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  animation: orb-float 7s ease-in-out infinite;
}

.gauge {
  position: relative;
  width: 172px;
  height: 172px;
  display: grid;
  place-items: center;
}

.gauge-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.gauge-track {
  fill: none;
  stroke: rgba(54, 112, 156, 0.1);
  stroke-width: 7;
}

.gauge-progress {
  fill: none;
  stroke: url(#gaugeGrad);
  stroke-width: 7;
  stroke-linecap: round;
  filter: drop-shadow(0 0 7px rgba(55, 166, 246, 0.66));
  transition: stroke-dasharray 1.4s var(--spd-ease-spring);
}

.gauge-center {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.gauge-center strong {
  font-size: 42px;
  font-weight: 760;
  line-height: 1;
  letter-spacing: -0.045em;
  color: #113a5d;
  text-shadow: 0 2px 0 rgba(255, 255, 255, 0.6);
}

.gauge-center strong small {
  margin-left: 1px;
  font-size: 17px;
  font-weight: 650;
  color: #3f7195;
}

.gauge-center span {
  margin-top: 7px;
  font-size: 9px;
  font-weight: 650;
  letter-spacing: 0.08em;
  color: #7590a5;
}

.orb-particle {
  position: absolute;
  border-radius: 50%;
}

.particle-a {
  width: 8px;
  height: 8px;
  top: 15px;
  left: 44px;
  background: #6edcff;
  box-shadow: 0 0 14px rgba(110, 220, 255, 0.9);
  animation: particle-glow 4s ease-in-out infinite;
}

.particle-b {
  width: 6px;
  height: 6px;
  right: 25px;
  top: 96px;
  background: #a598ff;
  box-shadow: 0 0 12px rgba(165, 152, 255, 0.9);
  animation: particle-glow 5s ease-in-out infinite 0.7s;
}

.particle-c {
  width: 5px;
  height: 5px;
  left: 76px;
  bottom: 8px;
  background: #4fe5bd;
  box-shadow: 0 0 11px rgba(79, 229, 189, 0.9);
  animation: particle-glow 4.6s ease-in-out infinite 1.2s;
}

.hero-orb-caption {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  text-align: center;
}

.hero-orb-caption > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 9px;
  color: #6f8a9f;
}

.hero-orb-caption .status-dot {
  width: 5px;
  height: 5px;
}

.hero-orb-caption strong {
  font-size: 10.5px;
  font-weight: 600;
  color: #315a78;
}

.hero-orb-caption strong i {
  font-style: normal;
  color: #91a6b6;
}

/* --------------------------------------------------------------------------
   Metrics & grids
   -------------------------------------------------------------------------- */

.dashboard-stats {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 13px;
}

.dashboard-stats .stat-card {
  min-height: 94px;
}

.dashboard-stats .stat-value small {
  margin-left: 1px;
  font-size: 16px;
  font-weight: 650;
  color: #55768f;
}

.dash-grid {
  display: grid;
  gap: 20px;
  margin-bottom: 20px;
}

.dash-grid-main {
  grid-template-columns: minmax(0, 1.42fr) minmax(0, 1fr);
}

.dash-grid-secondary {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.16fr);
}

.chart-card,
.expiry-card {
  margin-bottom: 0;
  min-width: 0;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 10px;
}

.panel-head h3 {
  margin: 3px 0 0;
  font-size: 14.5px;
  font-weight: 710;
  letter-spacing: -0.015em;
  color: #173753;
}

.panel-kicker {
  display: block;
  font-size: 7.5px;
  font-weight: 730;
  letter-spacing: 0.17em;
  color: #88a0b3;
}

.panel-badge {
  flex: none;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 8.5px;
  font-weight: 650;
  letter-spacing: 0.05em;
  color: #3c7197;
  background: rgba(202, 236, 255, 0.32);
  border: 1px solid rgba(255, 255, 255, 0.65);
}

.panel-badge.mint {
  color: #0c7d64;
  background: rgba(208, 247, 235, 0.38);
}

.panel-badge.warn {
  color: #9b6510;
  background: rgba(255, 240, 205, 0.42);
}

/* Expiry list */
.expiry-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.expiry-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 7px 9px 7px 12px;
  border-radius: 12px;
  border: 1px solid transparent;
  transition:
    background 0.3s ease,
    border-color 0.3s ease,
    transform 0.45s var(--spd-ease-spring);
}

.expiry-item:hover {
  background: rgba(255, 255, 255, 0.44);
  border-color: rgba(255, 255, 255, 0.62);
  transform: translateX(2px);
}

.expiry-beacon {
  width: 5px;
  height: 22px;
  flex: none;
  border-radius: 99px;
  background: linear-gradient(180deg, #42a5ea, #2a7ef0);
  opacity: 0.48;
}

.expiry-item.urgent .expiry-beacon {
  background: linear-gradient(180deg, #f3bd57, #e49a23);
  opacity: 0.9;
}

.expiry-item.expired .expiry-beacon {
  background: linear-gradient(180deg, #f37b7b, #d94444);
  opacity: 0.92;
}

.expiry-body {
  min-width: 0;
  flex: 1;
}

.expiry-body strong {
  display: block;
  font-size: 11px;
  font-weight: 650;
  color: #254966;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.expiry-body span {
  display: block;
  margin-top: 2px;
  font-size: 9px;
  color: #8199ac;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.expiry-body b {
  font-weight: 500;
  color: #6d899e;
}

.expiry-days {
  flex: none;
  width: 56px;
  text-align: right;
  line-height: 1.1;
}

.expiry-days strong {
  display: block;
  font-size: 18px;
  font-weight: 720;
  color: #2c5a7b;
}

.expiry-item.urgent .expiry-days strong { color: #ba7a0c; }
.expiry-item.expired .expiry-days strong { color: #c23e3e; }

.expiry-days span {
  display: block;
  margin-top: 2px;
  font-size: 7.5px;
  color: #8ea3b4;
}

.expiry-tag {
  flex: none;
  min-width: 56px;
  padding: 3px 7px;
  border-radius: 999px;
  font-size: 8px;
  font-weight: 650;
  text-align: center;
  color: #3c759d;
  background: rgba(211, 239, 255, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.6);
}

.expiry-tag.warn {
  color: #9b620a;
  background: rgba(255, 239, 205, 0.5);
}

.expiry-tag.danger {
  color: #aa3030;
  background: rgba(255, 222, 222, 0.5);
}

.expiry-empty {
  padding: 28px 10px;
  text-align: center;
  color: #829aad;
  font-size: 11px;
}

/* Table */
.table-head {
  align-items: center;
  margin-bottom: 13px;
}

.table-head-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.table-summary {
  font-size: 10px;
  color: #7992a6;
}

.table-summary b {
  color: #1b5d8c;
  font-weight: 700;
}

.suggest-qty {
  color: #8ba0b1;
  font-weight: 560;
}

.suggest-qty.active {
  color: #0d63cf;
  font-weight: 720;
}

@keyframes ring-turn {
  to { transform: rotate(360deg); }
}

@keyframes orb-float {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-5px) scale(1.015); }
}

@keyframes particle-glow {
  0%, 100% { opacity: 0.45; transform: scale(0.88); }
  50% { opacity: 1; transform: scale(1.18); }
}

@media (max-width: 1320px) {
  .hero {
    grid-template-columns: minmax(0, 1.45fr) minmax(250px, 0.66fr);
    padding: 28px 30px;
  }
  .dashboard-stats {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 1160px) {
  .dash-grid-main,
  .dash-grid-secondary {
    grid-template-columns: 1fr;
  }
  .expiry-item {
    min-height: 52px;
  }
}

@media (max-width: 980px) {
  .hero {
    grid-template-columns: 1fr;
    min-height: 0;
    padding: 24px;
    border-radius: 27px;
  }
  .hero-side {
    display: none;
  }
  .hero-title {
    font-size: 28px;
  }
  .hero-meta {
    gap: 11px;
    margin-top: 18px;
  }
  .dashboard-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .dashboard-stats .stat-card {
    min-height: 86px;
  }
  .table-head {
    align-items: flex-start;
    flex-direction: column;
  }
  .table-head-actions {
    width: 100%;
    justify-content: space-between;
  }
}

@media (max-width: 560px) {
  .hero {
    padding: 21px 18px;
  }
  .hero-title {
    font-size: 24px;
  }
  .hero-eyebrow {
    font-size: 8px;
  }
  .hero-desc {
    font-size: 11px;
  }
  .dashboard-stats {
    grid-template-columns: 1fr;
  }
  .dashboard-stats .stat-card {
    min-height: 80px;
  }
  .expiry-item {
    gap: 8px;
    padding-left: 9px;
  }
  .expiry-tag {
    display: none;
  }
  .table-summary {
    display: none;
  }
}
</style>
