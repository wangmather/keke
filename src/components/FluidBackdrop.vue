<template>
  <div ref="root" class="fluid-backdrop" aria-hidden="true">
    <div class="backdrop-stage">
      <div class="wash wash-top"></div>
      <div class="wash wash-bottom"></div>

      <div class="orb orb-cyan"></div>
      <div class="orb orb-violet"></div>
      <div class="orb orb-mint"></div>
      <div class="orb orb-peach"></div>

      <div class="cloud cloud-one"></div>
      <div class="cloud cloud-two"></div>
      <div class="cloud cloud-three"></div>

      <div class="aurora-band band-one"></div>
      <div class="aurora-band band-two"></div>

      <div class="space-grid">
        <div class="grid-plane"></div>
        <div class="horizon-glow"></div>
      </div>

      <div class="shard shard-one"></div>
      <div class="shard shard-two"></div>
      <div class="shard shard-three"></div>
      <div class="shard shard-four"></div>

      <div class="tech-grid"></div>
      <div class="spotlight"></div>
      <div class="grain"></div>
      <div class="vignette"></div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const root = ref(null)
let frame = 0
let targetX = 0
let targetY = 0
let currentX = 0
let currentY = 0
let reduced = false

function onPointerMove(event) {
  targetX = event.clientX / window.innerWidth - 0.5
  targetY = event.clientY / window.innerHeight - 0.5
  if (!frame) frame = requestAnimationFrame(tick)
}

function tick() {
  frame = 0
  currentX += (targetX - currentX) * 0.08
  currentY += (targetY - currentY) * 0.08
  if (!root.value) return
  root.value.style.setProperty('--mx', currentX.toFixed(4))
  root.value.style.setProperty('--my', currentY.toFixed(4))
  root.value.style.setProperty('--pointer-x', `${(targetX + 0.5) * 100}%`)
  root.value.style.setProperty('--pointer-y', `${(targetY + 0.5) * 100}%`)
  if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
    frame = requestAnimationFrame(tick)
  }
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduced) window.addEventListener('pointermove', onPointerMove, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove)
  if (frame) cancelAnimationFrame(frame)
})
</script>

<style scoped>
.fluid-backdrop {
  --mx: 0;
  --my: 0;
  --pointer-x: 50%;
  --pointer-y: 40%;
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(120% 100% at 8% 0%, #dff4f6 0%, transparent 46%),
    radial-gradient(120% 110% at 96% 2%, #e9e4ff 0%, transparent 50%),
    linear-gradient(145deg, #eaf5fb 0%, #e6f0fa 38%, #e9eefb 68%, #eff7f4 100%);
}

.backdrop-stage {
  position: absolute;
  inset: -8%;
  filter: saturate(1.04);
}

.wash {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.88;
}

.wash-top {
  width: 70vw;
  height: 48vw;
  left: 15%;
  top: -28%;
  background: radial-gradient(circle at 45% 55%, rgba(255, 255, 255, 0.98), rgba(213, 241, 255, 0.55) 38%, transparent 72%);
  animation: breathe 18s ease-in-out infinite alternate;
}

.wash-bottom {
  width: 78vw;
  height: 46vw;
  right: -18%;
  bottom: -28%;
  background: radial-gradient(circle, rgba(219, 238, 255, 0.82), rgba(244, 255, 250, 0.36) 45%, transparent 72%);
  animation: breathe 24s ease-in-out infinite alternate-reverse;
}

.orb {
  position: absolute;
  border-radius: 46% 54% 62% 38% / 40% 46% 54% 60%;
  filter: blur(34px);
  mix-blend-mode: normal;
  will-change: transform;
}

.orb-cyan {
  width: 34vw;
  height: 34vw;
  min-width: 390px;
  min-height: 390px;
  top: -7%;
  left: 17%;
  background: radial-gradient(circle at 35% 32%, rgba(92, 213, 255, 0.72), rgba(56, 160, 255, 0.27) 48%, transparent 72%);
  transform: translate(calc(var(--mx) * -36px), calc(var(--my) * -24px));
  animation: drift-a 26s ease-in-out infinite alternate, morph-a 18s ease-in-out infinite alternate;
}

.orb-violet {
  width: 31vw;
  height: 31vw;
  min-width: 360px;
  min-height: 360px;
  top: -12%;
  right: 0%;
  background: radial-gradient(circle at 58% 42%, rgba(160, 145, 255, 0.56), rgba(113, 148, 255, 0.2) 52%, transparent 74%);
  transform: translate(calc(var(--mx) * 42px), calc(var(--my) * 28px));
  animation: drift-b 30s ease-in-out infinite alternate, morph-b 21s ease-in-out infinite alternate;
}

.orb-mint {
  width: 30vw;
  height: 30vw;
  min-width: 330px;
  min-height: 330px;
  left: 4%;
  bottom: -12%;
  background: radial-gradient(circle at 46% 48%, rgba(95, 230, 195, 0.48), rgba(126, 230, 209, 0.16) 55%, transparent 74%);
  transform: translate(calc(var(--mx) * 30px), calc(var(--my) * 30px));
  animation: drift-c 32s ease-in-out infinite alternate, morph-a 24s ease-in-out infinite alternate-reverse;
}

.orb-peach {
  width: 22vw;
  height: 22vw;
  min-width: 260px;
  min-height: 260px;
  right: 9%;
  bottom: 2%;
  background: radial-gradient(circle at 50% 50%, rgba(255, 206, 177, 0.44), rgba(255, 183, 205, 0.14) 56%, transparent 74%);
  transform: translate(calc(var(--mx) * -46px), calc(var(--my) * -20px));
  animation: drift-d 27s ease-in-out infinite alternate, morph-b 19s ease-in-out infinite alternate;
}

.cloud {
  position: absolute;
  border-radius: 50%;
  filter: blur(22px);
  opacity: 0.66;
  background:
    radial-gradient(ellipse at 34% 40%, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.48) 33%, transparent 66%),
    radial-gradient(ellipse at 66% 55%, rgba(239, 252, 255, 0.8) 0%, transparent 58%);
}

.cloud::before,
.cloud::after {
  content: '';
  position: absolute;
  border-radius: inherit;
  background: inherit;
  filter: blur(12px);
}

.cloud::before {
  width: 62%;
  height: 58%;
  left: -26%;
  top: 20%;
}

.cloud::after {
  width: 64%;
  height: 62%;
  right: -28%;
  top: 5%;
}

.cloud-one {
  width: 36vw;
  height: 13vw;
  left: 2%;
  top: 24%;
  transform: rotate(-7deg) translate(calc(var(--mx) * 22px), calc(var(--my) * 12px));
  animation: cloud-float 22s ease-in-out infinite alternate;
}

.cloud-two {
  width: 42vw;
  height: 14vw;
  right: -4%;
  top: 43%;
  opacity: 0.56;
  transform: rotate(6deg) translate(calc(var(--mx) * -28px), calc(var(--my) * -10px));
  animation: cloud-float 28s ease-in-out infinite alternate-reverse;
}

.cloud-three {
  width: 30vw;
  height: 10vw;
  left: 31%;
  bottom: 5%;
  opacity: 0.5;
  transform: rotate(3deg) translate(calc(var(--mx) * 16px), calc(var(--my) * -12px));
  animation: cloud-float 33s ease-in-out infinite alternate;
}

.aurora-band {
  position: absolute;
  width: 130%;
  height: 22vh;
  left: -15%;
  filter: blur(58px);
  opacity: 0.26;
  border-radius: 50%;
  background: linear-gradient(90deg, transparent, rgba(106, 218, 255, 0.85), rgba(145, 134, 255, 0.75), rgba(113, 234, 198, 0.55), transparent);
}

.band-one {
  top: 17%;
  transform: rotate(-7deg);
  animation: band-flow 25s ease-in-out infinite alternate;
}

.band-two {
  bottom: 11%;
  transform: rotate(5deg);
  opacity: 0.16;
  animation: band-flow 31s ease-in-out infinite alternate-reverse;
}

.tech-grid {
  position: absolute;
  inset: 0;
  opacity: 0.32;
  background-image:
    linear-gradient(rgba(49, 111, 158, 0.075) 1px, transparent 1px),
    linear-gradient(90deg, rgba(49, 111, 158, 0.075) 1px, transparent 1px);
  background-size: 72px 72px;
  mask-image: radial-gradient(ellipse 82% 70% at 55% 42%, #000 8%, transparent 76%);
  -webkit-mask-image: radial-gradient(ellipse 82% 70% at 55% 42%, #000 8%, transparent 76%);
}

/* 3D perspective floor + floating glass shards */
.space-grid {
  position: absolute;
  left: -16%;
  right: -16%;
  bottom: -9%;
  height: 56%;
  overflow: hidden;
  perspective: 860px;
  opacity: 0.8;
  pointer-events: none;
}

.grid-plane {
  position: absolute;
  left: -14%;
  right: -14%;
  bottom: -40%;
  height: 130%;
  transform: rotateX(64deg) translateZ(-40px);
  transform-origin: 50% 100%;
  background-image:
    linear-gradient(rgba(54, 123, 168, 0.13) 1px, transparent 1px),
    linear-gradient(90deg, rgba(54, 123, 168, 0.13) 1px, transparent 1px);
  background-size: 76px 76px;
  mask-image: linear-gradient(180deg, transparent 4%, rgba(0, 0, 0, 0.28) 24%, #000 58%, transparent 96%);
  -webkit-mask-image: linear-gradient(180deg, transparent 4%, rgba(0, 0, 0, 0.28) 24%, #000 58%, transparent 96%);
  animation: grid-flow 22s linear infinite;
}

.horizon-glow {
  position: absolute;
  left: 10%;
  right: 10%;
  bottom: 35%;
  height: 160px;
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(108, 203, 241, 0.2), rgba(147, 128, 255, 0.07) 46%, transparent 72%);
  filter: blur(30px);
}

.shard {
  position: absolute;
  border-radius: 18px;
  opacity: 0.44;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.16) 52%, rgba(185, 231, 255, 0.26));
  border: 1px solid rgba(255, 255, 255, 0.64);
  box-shadow:
    0 24px 42px -26px rgba(40, 101, 143, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(2px);
  pointer-events: none;
  will-change: transform;
}

.shard::after {
  content: '';
  position: absolute;
  inset: 5px;
  border-radius: 11px;
  border: 1px solid rgba(255, 255, 255, 0.34);
}

.shard-one {
  width: 124px;
  height: 82px;
  left: 4%;
  top: 21%;
  transform: rotateX(56deg) rotateZ(-34deg) translate(calc(var(--mx) * -18px), calc(var(--my) * -14px));
  animation: shard-float 12s ease-in-out infinite alternate;
}

.shard-two {
  width: 82px;
  height: 58px;
  right: 6%;
  top: 29%;
  opacity: 0.34;
  transform: rotateX(58deg) rotateZ(29deg) translate(calc(var(--mx) * 22px), calc(var(--my) * 12px));
  animation: shard-float 15s ease-in-out infinite alternate-reverse;
}

.shard-three {
  width: 64px;
  height: 48px;
  left: 17%;
  bottom: 12%;
  opacity: 0.26;
  transform: rotateX(64deg) rotateZ(18deg) translate(calc(var(--mx) * 12px), calc(var(--my) * 10px));
  animation: shard-float 18s ease-in-out infinite alternate;
}

.shard-four {
  width: 106px;
  height: 66px;
  right: 14%;
  bottom: 9%;
  opacity: 0.24;
  transform: rotateX(60deg) rotateZ(-22deg) translate(calc(var(--mx) * -20px), calc(var(--my) * -8px));
  animation: shard-float 14s ease-in-out infinite alternate-reverse;
}

@keyframes grid-flow {
  from { background-position: 0 0, 0 0; }
  to { background-position: 0 76px, 76px 0; }
}

@keyframes shard-float {
  from { margin-top: -5px; }
  to { margin-top: 9px; }
}

.spotlight {
  position: absolute;
  width: 58vw;
  height: 58vw;
  left: var(--pointer-x);
  top: var(--pointer-y);
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(255, 255, 255, 0.3) 0%, rgba(174, 233, 255, 0.11) 34%, transparent 62%);
  filter: blur(4px);
  transition: left 0.35s ease-out, top 0.35s ease-out;
}

.grain {
  position: absolute;
  inset: 0;
  opacity: 0.2;
  mix-blend-mode: soft-light;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.6'/%3E%3C/svg%3E");
}

.vignette {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 82% 78% at 50% 42%, transparent 40%, rgba(99, 142, 177, 0.12) 100%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.12), transparent 18%, transparent 82%, rgba(255, 255, 255, 0.18));
}

@keyframes drift-a {
  from { margin: -1% 0 0 -2%; }
  to { margin: 4% 0 0 3%; }
}

@keyframes drift-b {
  from { margin: 0 -3% 0 0; }
  to { margin: 5% 2% 0 0; }
}

@keyframes drift-c {
  from { margin: 0 0 -2% 2%; }
  to { margin: -4% 0 3% -2%; }
}

@keyframes drift-d {
  from { margin: 0 0 0 0; }
  to { margin: -3% 2% 2% 0; }
}

@keyframes morph-a {
  0% { border-radius: 46% 54% 62% 38% / 40% 46% 54% 60%; }
  50% { border-radius: 58% 42% 38% 62% / 55% 38% 62% 45%; }
  100% { border-radius: 42% 58% 54% 46% / 62% 55% 45% 38%; }
}

@keyframes morph-b {
  0% { border-radius: 58% 42% 48% 52% / 46% 58% 42% 54%; }
  50% { border-radius: 40% 60% 63% 37% / 57% 41% 59% 43%; }
  100% { border-radius: 52% 48% 36% 64% / 43% 60% 40% 57%; }
}

@keyframes cloud-float {
  from { translate: 0 0; }
  to { translate: 2.5% -3%; }
}

@keyframes band-flow {
  from { translate: -2% 0; rotate: -7deg; }
  to { translate: 3% 2%; rotate: -4deg; }
}

@keyframes breathe {
  from { opacity: 0.66; transform: scale(0.94); }
  to { opacity: 0.94; transform: scale(1.05); }
}

@media (prefers-reduced-motion: reduce) {
  .orb,
  .cloud,
  .aurora-band,
  .wash,
  .shard,
  .grid-plane {
    animation: none !important;
  }
  .spotlight { transition: none; }
}

@media (max-width: 900px) {
  .orb-cyan { left: -20%; }
  .orb-violet { right: -28%; }
  .orb-mint { left: -30%; }
  .orb-peach { right: -24%; }
  .cloud-one { width: 75vw; left: -24%; }
  .cloud-two { width: 80vw; }
  .cloud-three { width: 60vw; left: 10%; }
  .tech-grid { background-size: 48px 48px; }
  .space-grid { height: 44%; bottom: -12%; }
  .grid-plane { background-size: 52px 52px; }
  .shard-one,
  .shard-two,
  .shard-four { display: none; }
  .shard-three { left: 8%; bottom: 6%; opacity: 0.18; }
}
</style>
