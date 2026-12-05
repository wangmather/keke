<template>
  <div class="dash-page" v-loading="spd.loading">
    <section class="spatial-hero">
      <div class="hero-copy">
        <div class="hero-topline">
          <span class="hero-live"><i></i>LIVE NETWORK</span>
          <span class="hero-divider"></span>
          <span>{{ dateLabel }}</span>
          <span class="hero-divider"></span>
          <span>临床供应链空间态</span>
        </div>

        <h1>
          <span>{{ greeting }}，{{ auth.user ? auth.user.name : '' }}</span>
          <br />
          <em>让库存刚好，让临床无忧。</em>
        </h1>

        <p class="hero-desc">
          以科室二级库为节点，实时感知消耗、在途与效期。用定数补货引擎平衡断货与积压，
          用一物一码贯穿中心库、配送、术间与患者。
        </p>

        <div class="hero-actions">
          <button class="hero-action primary" type="button" @click="go('/replenishment')">
            <span>进入补货指挥</span>
            <i class="action-arrow">↗</i>
          </button>
          <button class="hero-action ghost" type="button" @click="go('/trace')">
            <span class="action-dot"></span>
            <span>打开追溯网络</span>
          </button>
          <button class="hero-refresh" type="button" @click="refresh">
            <span class="refresh-glyph">↻</span>刷新快照
          </button>
        </div>

        <div class="hero-meta">
          <span><i class="meta-node"></i>{{ spd.departments.length }} 个科室节点在线</span>
          <span><i class="meta-node mint"></i>补货回测 {{ accuracy.rate }}%</span>
          <span><i class="meta-node amber"></i>{{ spd.expiryRows.length }} 个批次需处置</span>
        </div>
      </div>

      <div class="hero-scene">
        <SupplyScene
          :departments="spd.departments.length"
          :materials="spd.materials.length"
          :accuracy="accuracy.rate"
        />
      </div>

      <div class="hero-frame" aria-hidden="true">
        <span class="frame-index">SYS / 01</span>
        <span class="frame-line"></span>
        <span class="frame-note">CONTINUOUS INVENTORY INTELLIGENCE</span>
      </div>
    </section>

    <section class="telemetry">
      <div class="telemetry-head">
        <span class="telemetry-kicker"><i></i>LIVE TELEMETRY</span>
        <span class="telemetry-meta">SYNC {{ clockText }} · AUTO REFRESH</span>
      </div>
      <div class="telemetry-grid">
        <div v-for="item in telemetryItems" :key="item.label" class="telemetry-item" :class="item.tone">
          <span class="telemetry-label">{{ item.label }}</span>
          <strong class="telemetry-value display">{{ item.value }}</strong>
          <span class="telemetry-note">{{ item.note }}</span>
        </div>
      </div>
    </section>

    <div class="bento-grid">
      <article class="card bento-card bento-consumption">
        <div class="panel-head">
          <div>
            <span class="panel-kicker">CONSUMPTION PULSE / 01</span>
            <h3>近 30 天科室扫码领用金额</h3>
          </div>
          <span class="panel-badge">按日出库</span>
        </div>
        <EChart :option="trendOption" height="318px" />
      </article>

      <article class="card bento-card bento-dept">
        <div class="panel-head">
          <div>
            <span class="panel-kicker">DEPARTMENT RANKING / 02</span>
            <h3>科室消耗金额 TOP10</h3>
          </div>
          <span class="panel-badge mint">元</span>
        </div>
        <EChart :option="deptOption" height="318px" />
      </article>

      <article class="card bento-card bento-risk">
        <div class="panel-head">
          <div>
            <span class="panel-kicker">DUAL METRICS / 03</span>
            <h3>断货次数与积压金额</h3>
          </div>
          <span class="panel-badge warn">TOP10 科室</span>
        </div>
        <EChart :option="riskOption" height="288px" />
      </article>

      <article class="card bento-card bento-expiry">
        <div class="panel-head">
          <div>
            <span class="panel-kicker">EXPIRY RADAR / 04</span>
            <h3>近效期与过期批次</h3>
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
      </article>
    </div>

    <article class="card signal-table">
      <div class="panel-head table-head">
        <div>
          <span class="panel-kicker">REPLENISHMENT SIGNALS / 05</span>
          <h3>定数补货信号 TOP10</h3>
        </div>
        <div class="table-head-actions">
          <span class="table-summary">
            共 <b>{{ needRows.length }}</b> 个品种触发 · 建议金额 <b>{{ money(needAmount) }}</b>
          </span>
          <el-button type="primary" plain size="small" @click="go('/replenishment')">进入补货指挥</el-button>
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
    </article>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useSpdStore } from '../stores/spd'
import { useAuthStore } from '../stores/auth'
import EChart from '../components/EChart.vue'
import SupplyScene from '../components/SupplyScene.vue'
import { money, wan, qtyText } from '../utils/format'
import { backtestAccuracy } from '../utils/replenishment'

const spd = useSpdStore()
const auth = useAuthStore()
const router = useRouter()
const planRows = ref([])

const baseline = computed(() => spd.baselineMetrics)
const needRows = computed(() => planRows.value.filter((r) => r.suggestQty > 0))
const needAmount = computed(() => needRows.value.reduce((s, r) => s + r.suggestValue, 0))
const accuracy = computed(() => backtestAccuracy(planRows.value, spd.consumption, spd.params, 7))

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

const clockText = computed(() => {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
})

const telemetryItems = computed(() => [
  { label: '科室节点', value: spd.departments.length, note: '二级库在线', tone: 'cyan' },
  { label: '耗材品规', value: spd.materials.length, note: '主数据同步', tone: 'cyan' },
  { label: '待补品种', value: spd.lowStockRows.length, note: '低于补货点', tone: 'amber' },
  { label: '近 90 日断货', value: baseline.value.stockoutTimes, note: '累计次数', tone: 'red' },
  { label: '平均积压', value: wan(baseline.value.excessValue), note: '资金占用', tone: 'violet' },
  { label: '效期预警', value: spd.expiryRows.length, note: '批次待处置', tone: 'amber' },
  { label: '扫码闭环', value: spd.traceStats.closureRate + '%', note: '高值耗材', tone: 'mint' },
  { label: '建议补货', value: wan(needAmount.value), note: '本轮金额', tone: 'mint' }
])

onMounted(async () => {
  if (!spd.ready) await spd.load()
  planRows.value = spd.plan()
})

function refresh() {
  spd.load().then(() => {
    planRows.value = spd.plan()
    ElMessage.success('运行快照已同步')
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
  padding-top: 2px;
}

/* --------------------------------------------------------------------------
   Spatial hero
   -------------------------------------------------------------------------- */

.spatial-hero {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(460px, 1.1fr);
  align-items: center;
  min-height: 476px;
  margin-bottom: 18px;
  padding: 38px 30px 34px 44px;
  border-radius: 34px;
  overflow: hidden;
  color: #eaf9ff;
  background:
    radial-gradient(100% 130% at 91% 9%, rgba(55, 191, 245, 0.24), transparent 50%),
    radial-gradient(80% 130% at 15% 95%, rgba(116, 95, 255, 0.14), transparent 58%),
    linear-gradient(130deg, #041521 0%, #08283a 42%, #0a2033 72%, #071a2b 100%);
  border: 1px solid rgba(132, 218, 255, 0.2);
  box-shadow:
    0 50px 100px -44px rgba(1, 25, 43, 0.8),
    0 12px 34px -22px rgba(2, 31, 51, 0.55),
    inset 0 1px 0 rgba(205, 247, 255, 0.18);
}

.spatial-hero::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0;
  background-image:
    linear-gradient(rgba(118, 213, 255, 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(118, 213, 255, 0.04) 1px, transparent 1px);
  background-size: 54px 54px;
  mask-image: radial-gradient(ellipse 86% 76% at 60% 40%, #000 8%, transparent 78%);
  -webkit-mask-image: radial-gradient(ellipse 86% 76% at 60% 40%, #000 8%, transparent 78%);
  pointer-events: none;
}

.spatial-hero::after {
  content: '';
  position: absolute;
  z-index: -1;
  width: 620px;
  height: 620px;
  right: -210px;
  top: -310px;
  border-radius: 50%;
  border: 1px solid rgba(115, 223, 255, 0.1);
  box-shadow:
    0 0 0 72px rgba(115, 223, 255, 0.025),
    0 0 0 148px rgba(115, 223, 255, 0.015);
  pointer-events: none;
}

.hero-copy {
  position: relative;
  z-index: 4;
  max-width: 640px;
}

.hero-topline {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 8px;
  font-weight: 650;
  letter-spacing: 0.12em;
  color: rgba(151, 211, 237, 0.58);
  flex-wrap: wrap;
}

.hero-live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 7.5px;
  letter-spacing: 0.15em;
  color: #79f4cc;
  background: rgba(57, 219, 178, 0.08);
  border: 1px solid rgba(103, 239, 203, 0.17);
}

.hero-live i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #69f0c4;
  box-shadow: 0 0 9px rgba(105, 240, 196, 0.9);
  animation: live-pulse 2.4s ease-in-out infinite;
}

.hero-divider {
  width: 1px;
  height: 8px;
  background: rgba(138, 201, 228, 0.2);
}

.hero-copy h1 {
  margin: 22px 0 0;
  font-size: clamp(34px, 3.1vw, 50px);
  font-weight: 780;
  line-height: 1.15;
  letter-spacing: -0.05em;
  color: #f2fcff;
}

.hero-copy h1 > span {
  display: inline-block;
  font-size: 0.55em;
  font-weight: 500;
  letter-spacing: 0.03em;
  color: rgba(171, 225, 247, 0.62);
  margin-bottom: 5px;
}

.hero-copy h1 em {
  font-style: normal;
  background: linear-gradient(100deg, #8defff 0%, #53bcff 38%, #77a4ff 72%, #8d89ff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 0 22px rgba(72, 183, 255, 0.18));
}

.hero-desc {
  max-width: 480px;
  margin: 18px 0 0;
  font-size: 12px;
  line-height: 1.9;
  color: rgba(167, 212, 234, 0.67);
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 26px;
  flex-wrap: wrap;
}

.hero-action {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 18px;
  border-radius: 13px;
  border: 1px solid transparent;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 650;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition:
    transform 0.5s var(--spd-ease-spring),
    box-shadow 0.35s ease,
    background 0.3s ease;
}

.hero-action:hover {
  transform: translateY(-2px);
}

.hero-action.primary {
  color: #062331;
  background: linear-gradient(135deg, #8cecf8, #5cc8ff 48%, #80a9ff);
  border-color: rgba(213, 252, 255, 0.54);
  box-shadow:
    0 16px 34px -16px rgba(68, 192, 255, 0.68),
    inset 0 1px 0 rgba(255, 255, 255, 0.72);
}

.hero-action.primary:hover {
  box-shadow:
    0 20px 42px -15px rgba(68, 192, 255, 0.8),
    inset 0 1px 0 rgba(255, 255, 255, 0.82);
}

.action-arrow {
  font-style: normal;
  font-size: 15px;
  line-height: 1;
}

.hero-action.ghost {
  color: rgba(223, 246, 255, 0.82);
  background: rgba(255, 255, 255, 0.045);
  border-color: rgba(147, 222, 255, 0.16);
  box-shadow: inset 0 1px 0 rgba(205, 249, 255, 0.09);
  backdrop-filter: blur(10px);
}

.hero-action.ghost:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(147, 222, 255, 0.28);
}

.action-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #55e3bc;
  box-shadow: 0 0 8px rgba(85, 227, 188, 0.8);
}

.hero-refresh {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 9px;
  border: none;
  background: transparent;
  color: rgba(154, 206, 230, 0.46);
  font-family: inherit;
  font-size: 9.5px;
  cursor: pointer;
  transition: color 0.3s ease;
}

.hero-refresh:hover {
  color: rgba(205, 242, 255, 0.85);
}

.refresh-glyph {
  font-size: 13px;
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 24px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 8px;
  letter-spacing: 0.03em;
  color: rgba(143, 199, 223, 0.52);
}

.hero-meta span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.meta-node {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #54c9ff;
  box-shadow: 0 0 7px rgba(84, 201, 255, 0.8);
}

.meta-node.mint { background: #53e6bd; box-shadow: 0 0 7px rgba(83, 230, 189, 0.8); }
.meta-node.amber { background: #f1bd63; box-shadow: 0 0 7px rgba(241, 189, 99, 0.8); }

.hero-scene {
  position: relative;
  z-index: 3;
  height: 440px;
  min-width: 0;
}

.hero-frame {
  position: absolute;
  z-index: 5;
  left: 44px;
  right: 30px;
  bottom: 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 6.5px;
  letter-spacing: 0.16em;
  color: rgba(124, 193, 220, 0.28);
  pointer-events: none;
}

.frame-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, rgba(112, 206, 240, 0.2), transparent);
}

/* --------------------------------------------------------------------------
   Telemetry strip
   -------------------------------------------------------------------------- */

.telemetry {
  position: relative;
  margin-bottom: 18px;
  border-radius: 24px;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.64), rgba(255, 255, 255, 0.34));
  border: 1px solid rgba(255, 255, 255, 0.76);
  box-shadow:
    0 24px 54px -34px rgba(19, 73, 114, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(26px) saturate(155%);
  -webkit-backdrop-filter: blur(26px) saturate(155%);
  padding: 14px 6px 4px;
  overflow: hidden;
}

.telemetry::before {
  content: '';
  position: absolute;
  left: 20px;
  right: 20px;
  top: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.95), transparent);
}

.telemetry-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 18px 11px;
  border-bottom: 1px solid rgba(68, 114, 151, 0.09);
}

.telemetry-kicker {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 7.5px;
  font-weight: 650;
  letter-spacing: 0.16em;
  color: #6f8ca2;
}

.telemetry-kicker i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #2bd3a0;
  box-shadow: 0 0 8px rgba(43, 211, 160, 0.8);
  animation: live-pulse 2.4s ease-in-out infinite;
}

.telemetry-meta {
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 6.5px;
  letter-spacing: 0.13em;
  color: #9cafbe;
}

.telemetry-grid {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
}

.telemetry-item {
  position: relative;
  min-width: 0;
  padding: 13px 16px 14px;
  border-left: 1px solid rgba(64, 112, 149, 0.08);
  transition: background 0.35s ease;
}

.telemetry-item:first-child {
  border-left: none;
}

.telemetry-item:hover {
  background: rgba(255, 255, 255, 0.36);
}

.telemetry-label {
  display: block;
  font-size: 9px;
  font-weight: 560;
  letter-spacing: 0.04em;
  color: #7b93a6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.telemetry-value {
  display: block;
  margin-top: 6px;
  font-size: clamp(20px, 1.65vw, 27px);
  font-weight: 730;
  line-height: 1.05;
  letter-spacing: -0.04em;
  color: #123550;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.telemetry-item.cyan .telemetry-value { color: #155c8f; }
.telemetry-item.mint .telemetry-value { color: #0d725d; }
.telemetry-item.amber .telemetry-value { color: #9b6711; }
.telemetry-item.red .telemetry-value { color: #a93f3f; }
.telemetry-item.violet .telemetry-value { color: #5f53b7; }

.telemetry-note {
  display: block;
  margin-top: 4px;
  font-size: 7.5px;
  letter-spacing: 0.04em;
  color: #93a6b6;
  white-space: nowrap;
}

/* --------------------------------------------------------------------------
   Bento
   -------------------------------------------------------------------------- */

.bento-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 18px;
}

.bento-card {
  position: relative;
  min-width: 0;
  margin: 0;
  transform-style: preserve-3d;
  overflow: hidden;
}

.bento-card::after {
  content: '';
  position: absolute;
  width: 240px;
  height: 160px;
  right: -80px;
  top: -80px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(76, 189, 255, 0.12), transparent 70%);
  pointer-events: none;
}

.bento-consumption { grid-column: span 7; }
.bento-dept { grid-column: span 5; }
.bento-risk { grid-column: span 5; }
.bento-expiry { grid-column: span 7; }

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 10px;
}

.panel-head h3 {
  margin: 4px 0 0;
  font-size: 14.5px;
  font-weight: 710;
  letter-spacing: -0.015em;
  color: #173753;
}

.panel-kicker {
  display: block;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 7px;
  font-weight: 650;
  letter-spacing: 0.14em;
  color: #8ba1b2;
}

.panel-badge {
  flex: none;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 8px;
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

/* Expiry */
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
  min-height: 49px;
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
  width: 4px;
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
.signal-table {
  position: relative;
  min-width: 0;
}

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

@keyframes live-pulse {
  0%, 100% { opacity: 0.45; transform: scale(0.9); }
  50% { opacity: 1; transform: scale(1.15); }
}

@media (max-width: 1500px) {
  .telemetry-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .telemetry-item:nth-child(4n + 1) {
    border-left: none;
  }
  .telemetry-item:nth-child(n + 5) {
    border-top: 1px solid rgba(64, 112, 149, 0.08);
  }
}

@media (max-width: 1260px) {
  .spatial-hero {
    grid-template-columns: minmax(0, 0.92fr) minmax(370px, 1.08fr);
    min-height: 446px;
    padding: 32px 24px 30px 32px;
  }
  .hero-copy h1 {
    font-size: 38px;
  }
  .hero-scene {
    height: 400px;
  }
}

@media (max-width: 1120px) {
  .spatial-hero {
    grid-template-columns: 1fr;
    gap: 0;
    min-height: 0;
    padding: 30px 28px 16px;
  }
  .hero-copy {
    max-width: 100%;
  }
  .hero-scene {
    height: 410px;
    margin-top: -8px;
  }
  .hero-frame {
    display: none;
  }
  .bento-consumption,
  .bento-dept,
  .bento-risk,
  .bento-expiry {
    grid-column: span 12;
  }
}

@media (max-width: 760px) {
  .spatial-hero {
    padding: 24px 18px 8px;
    border-radius: 26px;
  }
  .hero-copy h1 {
    font-size: 31px;
  }
  .hero-desc {
    font-size: 11px;
  }
  .hero-meta {
    gap: 10px;
    margin-top: 18px;
    font-size: 7px;
  }
  .hero-scene {
    height: 340px;
  }
  .telemetry-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .telemetry-item:nth-child(odd) {
    border-left: none;
  }
  .telemetry-item:nth-child(n + 3) {
    border-top: 1px solid rgba(64, 112, 149, 0.08);
  }
  .telemetry-item {
    padding: 11px 12px;
  }
  .telemetry-value {
    font-size: 21px;
  }
  .telemetry-head {
    padding-left: 12px;
    padding-right: 12px;
  }
  .telemetry-meta {
    display: none;
  }
  .bento-grid {
    gap: 14px;
  }
  .table-head {
    align-items: flex-start;
    flex-direction: column;
  }
  .table-head-actions {
    width: 100%;
    justify-content: space-between;
  }
  .table-summary {
    display: none;
  }
}

@media (max-width: 480px) {
  .hero-copy h1 {
    font-size: 27px;
  }
  .hero-action {
    min-height: 41px;
    padding: 0 14px;
  }
  .hero-refresh {
    display: none;
  }
  .expiry-tag {
    display: none;
  }
  .hero-scene {
    height: 300px;
  }
}
</style>
