<template>
  <div
    ref="rail"
    class="spring-slider"
    :class="{ 'is-dragging': dragging, 'is-disabled': disabled, 'is-focused': focused }"
    :style="{ '--progress': position + '%' }"
    role="slider"
    :tabindex="disabled ? -1 : 0"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="modelValue"
    :aria-valuetext="valueText"
    :aria-disabled="disabled"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown="onKeyDown"
    @focus="focused = true"
    @blur="focused = false"
  >
    <div class="rail-line">
      <div class="rail-fill"></div>
      <div class="rail-ticks">
        <span
          v-for="tick in tickList"
          :key="tick.value"
          class="tick"
          :class="{ reached: tick.percent <= position + 0.2 }"
          :style="{ left: tick.percent + '%' }"
        ></span>
      </div>
    </div>

    <div class="thumb" :style="{ left: position + '%' }">
      <span class="thumb-halo"></span>
      <span class="thumb-core"></span>
    </div>

    <div class="value-bubble" :class="{ show: dragging || focused }">
      {{ valueText }}
    </div>

    <div v-if="marks.length" class="mark-labels">
      <span
        v-for="mark in marks"
        :key="mark.value"
        :style="{ left: percentOf(mark.value) + '%' }"
      >{{ mark.label }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  unit: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  marks: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:modelValue', 'change'])

const rail = ref(null)
const position = ref(0)
const dragging = ref(false)
const focused = ref(false)
const activeValue = ref(props.modelValue)

let velocity = 0
let target = 0
let raf = 0
let lastMoveEmit = 0

const valueText = computed(() => {
  const n = Number(activeValue.value.toFixed(2))
  return `${Number.isInteger(n) ? n : n.toFixed(1)}${props.unit ? ' ' + props.unit : ''}`
})

const tickList = computed(() => {
  if (!props.marks.length && props.step > 0) {
    const span = props.max - props.min
    if (span / props.step > 30) return []
    const ticks = []
    for (let v = props.min; v <= props.max + props.step / 2; v += props.step) {
      ticks.push({ value: v, percent: percentOf(v) })
    }
    return ticks
  }
  return props.marks.map((m) => ({ value: m.value, percent: percentOf(m.value) }))
})

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function percentOf(value) {
  const span = props.max - props.min || 1
  return clamp(((value - props.min) / span) * 100, 0, 100)
}

function snap(value) {
  const stepped = Math.round((value - props.min) / props.step) * props.step + props.min
  const precision = (String(props.step).split('.')[1] || '').length
  return Number(clamp(stepped, props.min, props.max).toFixed(precision))
}

function valueFromPercent(percent) {
  return snap(props.min + (clamp(percent, 0, 100) / 100) * (props.max - props.min))
}

function emitValue(value, force = false) {
  if (value === activeValue.value && !force) return
  activeValue.value = value
  emit('update:modelValue', value)
}

function stopAnimation() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  velocity = 0
}

function springTo(percent, done) {
  stopAnimation()
  target = clamp(percent, 0, 100)
  const stiffness = 0.16
  const damping = 0.76
  let guard = 0

  const frame = () => {
    const force = (target - position.value) * stiffness
    velocity = (velocity + force) * damping
    position.value = clamp(position.value + velocity, -3, 103)
    guard += 1
    if ((Math.abs(target - position.value) < 0.08 && Math.abs(velocity) < 0.08) || guard > 240) {
      position.value = target
      velocity = 0
      raf = 0
      if (done) done()
      return
    }
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
}

function pointerPercent(event) {
  const rect = rail.value.getBoundingClientRect()
  return clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100)
}

function onPointerDown(event) {
  if (props.disabled || event.button > 0) return
  event.preventDefault()
  rail.value.focus({ preventScroll: true })
  dragging.value = true
  stopAnimation()
  const percent = pointerPercent(event)
  position.value = percent
  emitValue(valueFromPercent(percent))
  if (rail.value.setPointerCapture) {
    try { rail.value.setPointerCapture(event.pointerId) } catch (e) { /* noop */ }
  }
}

function onPointerMove(event) {
  if (!dragging.value) return
  const percent = pointerPercent(event)
  const now = performance.now()
  // 拖动时拇指贴合指针，数值按步长吸附；释放后再由弹簧回正。
  position.value = percent
  if (now - lastMoveEmit > 16) {
    emitValue(valueFromPercent(percent))
    lastMoveEmit = now
  }
}

function onPointerUp(event) {
  if (!dragging.value) return
  dragging.value = false
  emitValue(valueFromPercent(pointerPercent(event)), true)
  springTo(percentOf(activeValue.value), () => emit('change', activeValue.value))
  if (rail.value.releasePointerCapture && event.pointerId !== undefined) {
    try { rail.value.releasePointerCapture(event.pointerId) } catch (e) { /* noop */ }
  }
}

function nudge(delta) {
  const next = snap(clamp(activeValue.value + delta * props.step, props.min, props.max))
  emitValue(next, true)
  springTo(percentOf(next), () => emit('change', next))
}

function onKeyDown(event) {
  if (props.disabled) return
  const keys = {
    ArrowLeft: -1,
    ArrowDown: -1,
    ArrowRight: 1,
    ArrowUp: 1
  }
  if (event.key in keys) {
    event.preventDefault()
    nudge(keys[event.key])
  } else if (event.key === 'PageDown') {
    event.preventDefault()
    nudge(-10)
  } else if (event.key === 'PageUp') {
    event.preventDefault()
    nudge(10)
  } else if (event.key === 'Home') {
    event.preventDefault()
    emitValue(props.min, true)
    springTo(0, () => emit('change', props.min))
  } else if (event.key === 'End') {
    event.preventDefault()
    emitValue(props.max, true)
    springTo(100, () => emit('change', props.max))
  }
}

onMounted(() => {
  activeValue.value = props.modelValue
  position.value = percentOf(props.modelValue)
})

watch(
  () => props.modelValue,
  (value) => {
    if (dragging.value) return
    activeValue.value = value
    springTo(percentOf(value))
  }
)

onBeforeUnmount(stopAnimation)
</script>

<style scoped>
.spring-slider {
  position: relative;
  height: 44px;
  padding: 15px 2px 0;
  cursor: pointer;
  touch-action: none;
  user-select: none;
  outline: none;
}

.spring-slider.is-disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.rail-line {
  position: relative;
  height: 8px;
  border-radius: 999px;
  background: rgba(65, 116, 155, 0.14);
  box-shadow:
    inset 0 1px 2px rgba(34, 78, 118, 0.12),
    0 1px 0 rgba(255, 255, 255, 0.7);
}

.rail-line::before {
  content: '';
  position: absolute;
  inset: -4px 0;
  border-radius: inherit;
  background: linear-gradient(90deg, rgba(79, 190, 255, 0.12), rgba(141, 132, 255, 0.12));
  opacity: 0;
  transition: opacity 0.25s ease;
}

.spring-slider:hover .rail-line::before,
.spring-slider.is-focused .rail-line::before,
.spring-slider.is-dragging .rail-line::before {
  opacity: 1;
}

.rail-fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--progress);
  border-radius: inherit;
  background: linear-gradient(90deg, #4cc9f0 0%, #3185ff 48%, #8a7dff 100%);
  box-shadow:
    0 0 14px rgba(53, 143, 255, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.55);
  transition: width 0.04s linear;
}

.spring-slider.is-dragging .rail-fill {
  box-shadow:
    0 0 22px rgba(53, 143, 255, 0.62),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

.rail-ticks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.tick {
  position: absolute;
  top: 50%;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: rgba(65, 116, 155, 0.28);
  transform: translate(-50%, -50%);
  transition: background 0.2s ease, box-shadow 0.2s ease;
}

.tick.reached {
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.7);
}

.thumb {
  position: absolute;
  top: 15px;
  width: 26px;
  height: 26px;
  margin-top: 4px;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  pointer-events: none;
  will-change: left, transform;
}

.thumb-core {
  position: relative;
  z-index: 2;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: linear-gradient(145deg, #ffffff 10%, #d8efff 58%, #b9e5ff 100%);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow:
    0 3px 10px rgba(24, 91, 150, 0.28),
    0 0 0 4px rgba(255, 255, 255, 0.3),
    0 0 16px rgba(71, 174, 255, 0.55);
  transition: transform 0.35s cubic-bezier(0.25, 1.55, 0.4, 1), box-shadow 0.25s ease;
}

.thumb-halo {
  position: absolute;
  inset: -7px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(84, 184, 255, 0.38), transparent 68%);
  opacity: 0;
  transform: scale(0.7);
  transition: opacity 0.25s ease, transform 0.35s cubic-bezier(0.25, 1.55, 0.4, 1);
}

.spring-slider:hover .thumb-halo,
.spring-slider.is-focused .thumb-halo {
  opacity: 0.8;
  transform: scale(1);
}

.spring-slider.is-dragging .thumb-core {
  transform: scale(1.16);
  box-shadow:
    0 5px 18px rgba(24, 91, 150, 0.32),
    0 0 0 7px rgba(255, 255, 255, 0.36),
    0 0 26px rgba(71, 174, 255, 0.75);
}

.spring-slider.is-dragging .thumb-halo {
  opacity: 1;
  transform: scale(1.2);
}

.value-bubble {
  position: absolute;
  left: var(--progress);
  top: -23px;
  transform: translate(-50%, 6px) scale(0.86);
  opacity: 0;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: #0d4b7a;
  white-space: nowrap;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 8px 20px rgba(38, 98, 146, 0.16);
  backdrop-filter: blur(14px);
  pointer-events: none;
  transition:
    opacity 0.2s ease,
    transform 0.42s cubic-bezier(0.25, 1.6, 0.4, 1);
}

.value-bubble.show {
  opacity: 1;
  transform: translate(-50%, 0) scale(1);
}

.mark-labels {
  position: relative;
  height: 0;
}

.mark-labels span {
  position: absolute;
  top: 7px;
  transform: translateX(-50%);
  font-size: 10px;
  color: #7c95ac;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
  .thumb-core,
  .thumb-halo,
  .value-bubble {
    transition: none !important;
  }
}
</style>
