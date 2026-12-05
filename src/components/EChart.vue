<template>
  <div ref="el" class="chart" :style="{ height: height }"></div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, watch, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  option: { type: Object, required: true },
  height: { type: String, default: '300px' }
})

const el = ref(null)
let chart = null
let observer = null
let resizeTimer = 0

const FONT = '"MiSans", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", "Segoe UI", sans-serif'

const theme = {
  color: ['#2f8df5', '#22b8cf', '#12a77a', '#7a6cf0', '#e49a23', '#e25757', '#46a4dc', '#8a78ff'],
  backgroundColor: 'transparent',
  textStyle: {
    fontFamily: FONT,
    color: '#56758e'
  },
  title: {
    textStyle: { color: '#18344f', fontWeight: 700 }
  },
  legend: {
    textStyle: { color: '#6a859a', fontSize: 10 },
    itemWidth: 9,
    itemHeight: 9
  },
  tooltip: {
    backgroundColor: 'rgba(249, 253, 255, 0.88)',
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 1,
    padding: [9, 12],
    textStyle: {
      color: '#234965',
      fontSize: 11,
      fontFamily: FONT
    },
    extraCssText: 'backdrop-filter: blur(22px) saturate(150%); -webkit-backdrop-filter: blur(22px); border-radius: 13px; box-shadow: 0 18px 38px -16px rgba(17, 67, 105, 0.34), inset 0 1px 0 rgba(255,255,255,.9);'
  },
  categoryAxis: {
    axisLine: { lineStyle: { color: 'rgba(68, 112, 149, 0.18)' } },
    axisTick: { show: false },
    axisLabel: { color: '#7891a7', fontSize: 10 },
    splitLine: { show: false }
  },
  valueAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: '#7891a7', fontSize: 10 },
    splitLine: { lineStyle: { color: 'rgba(68, 112, 149, 0.1)', type: 'dashed' } }
  },
  line: {
    symbol: 'circle',
    symbolSize: 6,
    smooth: true
  },
  bar: {
    itemStyle: { borderRadius: [5, 5, 0, 0] }
  },
  pie: {
    itemStyle: {
      borderColor: 'rgba(255, 255, 255, 0.55)',
      borderWidth: 2
    }
  }
}

echarts.registerTheme('spd-cloud', theme)

function render() {
  if (!el.value) return
  if (!chart) chart = echarts.init(el.value, 'spd-cloud', { renderer: 'canvas' })
  chart.setOption(props.option, true)
}

function scheduleResize() {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => chart && chart.resize(), 80)
}

onMounted(async () => {
  await nextTick()
  render()
  window.addEventListener('resize', scheduleResize)
  if (typeof ResizeObserver !== 'undefined' && el.value) {
    observer = new ResizeObserver(scheduleResize)
    observer.observe(el.value)
  }
})

watch(() => props.option, render, { deep: true })

onBeforeUnmount(() => {
  clearTimeout(resizeTimer)
  window.removeEventListener('resize', scheduleResize)
  if (observer) observer.disconnect()
  if (chart) chart.dispose()
})
</script>

<style scoped>
.chart {
  width: 100%;
  min-width: 0;
}
</style>
