<template>
  <div
    ref="root"
    class="supply-scene"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
  >
    <div class="scene-aura"></div>
    <div class="scene-frame" aria-hidden="true">
      <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
    </div>
    <div class="scene-kicker">
      <span class="scene-live"><i></i> SPATIAL SUPPLY MAP</span>
      <span class="scene-code">ZONE A-03 / LIVE</span>
    </div>

    <div class="world" :style="{ '--rx': tilt.x + 'deg', '--rz': tilt.y + 'deg' }">
      <div class="floor">
        <div class="floor-grid"></div>
        <div class="floor-ring ring-one"></div>
        <div class="floor-ring ring-two"></div>
        <div class="floor-ring ring-three"></div>
        <span class="floor-origin"></span>

        <div class="flow flow-a"><i></i></div>
        <div class="flow flow-b"><i></i></div>
        <div class="flow flow-c"><i></i></div>
        <div class="flow flow-d"><i></i></div>
      </div>

      <div class="tower">
        <div class="slab slab-one"></div>
        <div class="slab slab-two"></div>
        <div class="slab slab-three"></div>
        <div class="slab slab-four"></div>
        <div class="tower-column"></div>
        <div class="tower-cross"><i></i><i></i></div>
        <span class="tower-pulse"></span>
      </div>

      <div class="node node-a">
        <span class="node-ring"></span>
        <div class="cube"><i class="face top"></i><i class="face front"></i><i class="face right"></i></div>
      </div>
      <div class="node node-b">
        <span class="node-ring"></span>
        <div class="cube cube-cyan"><i class="face top"></i><i class="face front"></i><i class="face right"></i></div>
      </div>
      <div class="node node-c">
        <span class="node-ring"></span>
        <div class="cube cube-mint"><i class="face top"></i><i class="face front"></i><i class="face right"></i></div>
      </div>
      <div class="node node-d">
        <span class="node-ring"></span>
        <div class="cube cube-violet"><i class="face top"></i><i class="face front"></i><i class="face right"></i></div>
      </div>
    </div>

    <div class="hud hud-hub">
      <span class="hud-kicker"><i></i>CENTRAL HUB</span>
      <strong class="hud-title">中心库</strong>
      <span class="hud-sub">库存可视 · 实时同步</span>
      <span class="hud-line"></span>
    </div>

    <div class="hud hud-nodes">
      <span class="hud-kicker">DEPARTMENT NODES</span>
      <strong class="hud-number">{{ departments }}<small>科室</small></strong>
      <span class="hud-sub">{{ materials }} 品规在线</span>
    </div>

    <div class="hud hud-ai">
      <span class="hud-kicker">REPLENISHMENT ENGINE</span>
      <strong class="hud-number">{{ accuracy }}<small>%</small></strong>
      <span class="hud-sub">建议回测准确率</span>
    </div>

    <div class="scene-foot">
      <span>REAL-TIME TELEMETRY</span>
      <span class="scene-foot-line"></span>
      <span>ISO 13485 · AUDIT READY</span>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'

defineProps({
  departments: { type: Number, default: 32 },
  materials: { type: Number, default: 300 },
  accuracy: { type: Number, default: 98.2 }
})

const root = ref(null)
const tilt = ref({ x: 58, y: -38 })
let raf = 0
let target = { x: 58, y: -38 }
let current = { x: 58, y: -38 }

function animate() {
  raf = 0
  current.x += (target.x - current.x) * 0.12
  current.y += (target.y - current.y) * 0.12
  tilt.value = { x: current.x, y: current.y }
  if (Math.abs(target.x - current.x) > 0.02 || Math.abs(target.y - current.y) > 0.02) {
    raf = requestAnimationFrame(animate)
  }
}

function onPointerMove(event) {
  if (!root.value) return
  const rect = root.value.getBoundingClientRect()
  const dx = (event.clientX - rect.left) / rect.width - 0.5
  const dy = (event.clientY - rect.top) / rect.height - 0.5
  target = { x: 58 - dy * 5, y: -38 + dx * 7 }
  if (!raf) raf = requestAnimationFrame(animate)
}

function onPointerLeave() {
  target = { x: 58, y: -38 }
  if (!raf) raf = requestAnimationFrame(animate)
}

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
})
</script>

<style scoped>
.supply-scene {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 420px;
  isolation: isolate;
  overflow: visible;
  perspective: 1400px;
}

.scene-aura {
  position: absolute;
  inset: 7% 4% 2%;
  border-radius: 50%;
  background:
    radial-gradient(ellipse at 50% 55%, rgba(81, 218, 255, 0.18), rgba(45, 130, 255, 0.08) 38%, transparent 68%),
    radial-gradient(ellipse at 24% 20%, rgba(106, 241, 206, 0.1), transparent 54%);
  filter: blur(22px);
  pointer-events: none;
}

.scene-aura::before {
  content: '';
  position: absolute;
  inset: 26% 20%;
  border-radius: 50%;
  border: 1px solid rgba(120, 222, 255, 0.12);
  box-shadow:
    0 0 0 36px rgba(91, 191, 255, 0.025),
    0 0 0 88px rgba(91, 191, 255, 0.018);
}

.scene-frame {
  position: absolute;
  inset: 11% 3% 4%;
  pointer-events: none;
  opacity: 0.55;
}

.corner {
  position: absolute;
  width: 18px;
  height: 18px;
  border-color: rgba(113, 221, 255, 0.46);
  border-style: solid;
}

.corner.tl { left: 0; top: 0; border-width: 1px 0 0 1px; }
.corner.tr { right: 0; top: 0; border-width: 1px 1px 0 0; }
.corner.bl { left: 0; bottom: 0; border-width: 0 0 1px 1px; }
.corner.br { right: 0; bottom: 0; border-width: 0 1px 1px 0; }

.scene-kicker {
  position: absolute;
  z-index: 5;
  top: 5%;
  left: 6%;
  right: 6%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 7.5px;
  font-weight: 650;
  letter-spacing: 0.16em;
  color: rgba(148, 215, 241, 0.54);
  pointer-events: none;
}

.scene-live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.scene-live i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #60f0c3;
  box-shadow: 0 0 9px rgba(96, 240, 195, 0.9);
  animation: signal 2.2s ease-in-out infinite;
}

.scene-code {
  color: rgba(142, 201, 228, 0.36);
}

.world {
  position: absolute;
  left: 50%;
  top: 51%;
  width: 420px;
  height: 420px;
  margin-left: -210px;
  margin-top: -210px;
  transform-style: preserve-3d;
  transform: rotateX(var(--rx, 58deg)) rotateZ(var(--rz, -38deg));
  transition: transform 0.12s linear;
  will-change: transform;
}

.floor {
  position: absolute;
  inset: 0;
  border-radius: 42px;
  transform-style: preserve-3d;
  background:
    radial-gradient(circle at 50% 50%, rgba(41, 158, 201, 0.12), transparent 52%),
    linear-gradient(145deg, rgba(119, 232, 255, 0.08), rgba(19, 73, 105, 0.12) 55%, rgba(65, 199, 225, 0.05));
  border: 1px solid rgba(114, 224, 255, 0.22);
  box-shadow:
    0 0 45px rgba(30, 145, 196, 0.16),
    inset 0 0 60px rgba(58, 187, 227, 0.08);
}

.floor::before,
.floor::after {
  content: '';
  position: absolute;
  inset: 13px;
  border-radius: 34px;
  border: 1px solid rgba(108, 222, 255, 0.11);
  pointer-events: none;
}

.floor::after {
  inset: 33px;
  border-style: dashed;
  border-color: rgba(106, 207, 255, 0.13);
}

.floor-grid {
  position: absolute;
  inset: 30px;
  border-radius: 26px;
  opacity: 0.7;
  background-image:
    linear-gradient(rgba(112, 220, 255, 0.11) 1px, transparent 1px),
    linear-gradient(90deg, rgba(112, 220, 255, 0.11) 1px, transparent 1px);
  background-size: 38px 38px;
  mask-image: radial-gradient(circle at center, #000 10%, transparent 74%);
  -webkit-mask-image: radial-gradient(circle at center, #000 10%, transparent 74%);
}

.floor-ring {
  position: absolute;
  left: 50%;
  top: 50%;
  border-radius: 50%;
  border: 1px solid rgba(85, 211, 250, 0.16);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.ring-one {
  width: 230px;
  height: 230px;
  border-style: dashed;
  animation: ring-rotate 28s linear infinite;
}

.ring-two {
  width: 330px;
  height: 330px;
  border-color: rgba(85, 211, 250, 0.1);
  animation: ring-rotate 44s linear infinite reverse;
}

.ring-three {
  width: 120px;
  height: 120px;
  border-color: rgba(85, 211, 250, 0.22);
  box-shadow: 0 0 28px rgba(63, 193, 235, 0.12);
}

.floor-origin {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 7px;
  height: 7px;
  margin: -3.5px;
  border-radius: 50%;
  background: #9ceeff;
  box-shadow: 0 0 18px rgba(103, 226, 255, 0.9);
}

.flow {
  position: absolute;
  left: 50%;
  top: 50%;
  height: 2px;
  transform-origin: 0 50%;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(111, 230, 255, 0.3), rgba(94, 194, 255, 0.06));
  overflow: visible;
}

.flow::before {
  content: '';
  position: absolute;
  inset: -1px 0;
  background: linear-gradient(90deg, transparent, rgba(87, 220, 255, 0.28), transparent);
  filter: blur(3px);
}

.flow i {
  position: absolute;
  top: 50%;
  left: 0;
  width: 5px;
  height: 5px;
  margin-top: -2.5px;
  border-radius: 50%;
  background: #79efff;
  box-shadow: 0 0 12px rgba(112, 231, 255, 0.9);
  animation: flow-dot 3.8s ease-in-out infinite;
}

.flow-a { width: 168px; transform: rotate(-151deg); }
.flow-a i { animation-delay: 0s; }
.flow-b { width: 170px; transform: rotate(-35deg); }
.flow-b i { animation-delay: 0.9s; }
.flow-c { width: 168px; transform: rotate(151deg); }
.flow-c i { animation-delay: 1.8s; }
.flow-d { width: 168px; transform: rotate(36deg); }
.flow-d i { animation-delay: 2.6s; }

/* Tower ------------------------------------------------------------------ */
.tower {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 172px;
  height: 172px;
  margin: -86px;
  transform-style: preserve-3d;
}

.slab {
  position: absolute;
  inset: 0;
  border-radius: 30px;
  transform-style: preserve-3d;
  background:
    linear-gradient(145deg, rgba(177, 244, 255, 0.32), rgba(54, 159, 205, 0.14) 48%, rgba(21, 77, 110, 0.36));
  border: 1px solid rgba(154, 238, 255, 0.52);
  box-shadow:
    0 0 24px rgba(56, 185, 230, 0.18),
    inset 0 0 18px rgba(146, 240, 255, 0.15);
  backdrop-filter: blur(3px);
}

.slab::before {
  content: '';
  position: absolute;
  inset: 7px;
  border-radius: 23px;
  border: 1px solid rgba(164, 238, 255, 0.23);
}

.slab::after {
  content: '';
  position: absolute;
  inset: 1px;
  border-radius: inherit;
  transform: translateZ(-10px);
  background: rgba(6, 39, 59, 0.42);
  border: 1px solid rgba(78, 192, 231, 0.22);
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.24);
}

.slab-one { transform: translateZ(0); opacity: 0.5; }
.slab-two { transform: translateZ(30px); opacity: 0.68; }
.slab-three { transform: translateZ(60px); opacity: 0.84; }
.slab-four {
  transform: translateZ(90px);
  background:
    linear-gradient(145deg, rgba(208, 253, 255, 0.5), rgba(74, 195, 225, 0.2) 52%, rgba(26, 111, 147, 0.34));
  border-color: rgba(178, 249, 255, 0.7);
}

.tower-column {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 5px;
  height: 5px;
  margin: -2.5px;
  border-radius: 50%;
  transform: translateZ(124px);
  background: #c8fbff;
  box-shadow:
    0 0 12px #63e9ff,
    0 0 40px rgba(64, 214, 255, 0.8);
}

.tower-cross {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 68px;
  height: 68px;
  margin: -34px;
  transform: translateZ(120px);
  filter: drop-shadow(0 0 12px rgba(82, 224, 255, 0.9));
}

.tower-cross i {
  position: absolute;
  border-radius: 4px;
  background: linear-gradient(135deg, rgba(214, 255, 255, 0.96), rgba(87, 219, 255, 0.82));
  box-shadow: 0 0 18px rgba(83, 226, 255, 0.8);
}

.tower-cross i:first-child {
  width: 68px;
  height: 17px;
  top: 25px;
}

.tower-cross i:last-child {
  width: 17px;
  height: 68px;
  left: 25px;
}

.tower-pulse {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 172px;
  height: 172px;
  margin: -86px;
  border-radius: 50%;
  border: 1px solid rgba(122, 235, 255, 0.4);
  transform: translateZ(91px) scale(0.8);
  animation: tower-pulse 3.6s ease-out infinite;
}

/* Nodes ------------------------------------------------------------------ */
.node {
  position: absolute;
  width: 36px;
  height: 36px;
  transform: translateZ(18px);
  transform-style: preserve-3d;
}

.node-a { left: 19%; top: 27%; }
.node-b { left: 73%; top: 24%; }
.node-c { left: 22%; top: 66%; }
.node-d { left: 71%; top: 67%; }

.node-ring {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 76px;
  height: 76px;
  margin: -38px;
  border-radius: 50%;
  border: 1px solid rgba(115, 227, 255, 0.24);
  transform: translateZ(-18px) scale(1);
  animation: node-pulse 4s ease-in-out infinite;
}

.cube {
  position: relative;
  width: 36px;
  height: 36px;
  transform-style: preserve-3d;
}

.face {
  position: absolute;
  inset: 0;
  border: 1px solid rgba(145, 237, 255, 0.55);
  background: linear-gradient(145deg, rgba(76, 210, 245, 0.52), rgba(26, 105, 144, 0.32));
  box-shadow: inset 0 0 12px rgba(150, 239, 255, 0.18);
}

.face.top {
  transform: rotateX(90deg) translateZ(18px);
  background: linear-gradient(145deg, rgba(175, 249, 255, 0.72), rgba(65, 201, 235, 0.36));
}

.face.front { transform: translateZ(18px); }
.face.right { transform: rotateY(90deg) translateZ(18px); background: rgba(20, 94, 129, 0.42); }

.cube-cyan .face {
  border-color: rgba(134, 239, 255, 0.55);
}

.cube-mint .face {
  border-color: rgba(133, 255, 219, 0.5);
  background: linear-gradient(145deg, rgba(74, 229, 196, 0.44), rgba(24, 110, 100, 0.3));
}

.cube-mint .face.top {
  background: linear-gradient(145deg, rgba(178, 255, 232, 0.7), rgba(69, 225, 191, 0.32));
}

.cube-violet .face {
  border-color: rgba(191, 178, 255, 0.5);
  background: linear-gradient(145deg, rgba(137, 119, 255, 0.42), rgba(58, 55, 128, 0.3));
}

.cube-violet .face.top {
  background: linear-gradient(145deg, rgba(220, 211, 255, 0.7), rgba(140, 125, 255, 0.32));
}

/* HUD -------------------------------------------------------------------- */
.hud {
  position: absolute;
  z-index: 6;
  padding: 11px 14px 10px;
  border-radius: 15px;
  background: linear-gradient(140deg, rgba(8, 30, 46, 0.74), rgba(13, 51, 70, 0.42));
  border: 1px solid rgba(129, 221, 255, 0.18);
  box-shadow:
    0 20px 40px -24px rgba(0, 18, 33, 0.7),
    inset 0 1px 0 rgba(192, 245, 255, 0.16);
  backdrop-filter: blur(18px) saturate(140%);
  pointer-events: none;
  animation: hud-in 0.9s var(--spd-ease-spring) both;
}

.hud::before {
  content: '';
  position: absolute;
  left: 14px;
  right: 14px;
  top: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(184, 245, 255, 0.45), transparent);
}

.hud-hub {
  left: 2%;
  top: 26%;
  width: 150px;
  animation-delay: 0.15s;
}

.hud-nodes {
  right: 0%;
  top: 13%;
  width: 128px;
  animation-delay: 0.28s;
}

.hud-ai {
  right: 2%;
  bottom: 13%;
  width: 124px;
  animation-delay: 0.46s;
}

.hud-kicker {
  display: flex;
  align-items: center;
  gap: 5px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 6.5px;
  font-weight: 650;
  letter-spacing: 0.13em;
  color: rgba(126, 215, 246, 0.58);
  white-space: nowrap;
}

.hud-kicker i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #64f2c5;
  box-shadow: 0 0 8px #64f2c5;
}

.hud-title {
  display: block;
  margin-top: 6px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: #eefdff;
}

.hud-number {
  display: block;
  margin-top: 5px;
  font-family: "Bahnschrift", "DIN Alternate", "Segoe UI", sans-serif;
  font-size: 27px;
  font-weight: 720;
  line-height: 1;
  letter-spacing: -0.04em;
  color: #ecfdff;
  font-variant-numeric: tabular-nums;
}

.hud-number small {
  margin-left: 3px;
  font-family: "MiSans", "PingFang SC", sans-serif;
  font-size: 8.5px;
  font-weight: 550;
  color: rgba(158, 226, 248, 0.58);
}

.hud-sub {
  display: block;
  margin-top: 4px;
  font-size: 7.5px;
  letter-spacing: 0.04em;
  color: rgba(159, 215, 237, 0.52);
  white-space: nowrap;
}

.hud-line {
  display: block;
  width: 38px;
  height: 1px;
  margin-top: 8px;
  background: linear-gradient(90deg, rgba(109, 236, 255, 0.7), transparent);
}

.scene-foot {
  position: absolute;
  z-index: 5;
  left: 6%;
  right: 6%;
  bottom: 2%;
  display: flex;
  align-items: center;
  gap: 9px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 6.5px;
  letter-spacing: 0.15em;
  color: rgba(128, 195, 220, 0.35);
  pointer-events: none;
}

.scene-foot-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, rgba(105, 195, 226, 0.2), transparent);
}

@keyframes signal {
  0%, 100% { opacity: 0.45; transform: scale(0.9); }
  50% { opacity: 1; transform: scale(1.15); }
}

@keyframes ring-rotate {
  to { transform: translate(-50%, -50%) rotate(360deg); }
}

@keyframes flow-dot {
  0% { left: 2%; opacity: 0; }
  12% { opacity: 1; }
  82% { opacity: 1; }
  100% { left: 97%; opacity: 0; }
}

@keyframes tower-pulse {
  0% { transform: translateZ(91px) scale(0.55); opacity: 0; }
  20% { opacity: 0.6; }
  100% { transform: translateZ(91px) scale(1.5); opacity: 0; }
}

@keyframes node-pulse {
  0%, 100% { opacity: 0.35; transform: translateZ(-18px) scale(0.92); }
  50% { opacity: 0.8; transform: translateZ(-18px) scale(1.12); }
}

@keyframes hud-in {
  from { opacity: 0; transform: translateY(8px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (max-width: 1180px) {
  .supply-scene {
    min-height: 380px;
  }
  .world {
    width: 360px;
    height: 360px;
    margin-left: -180px;
    margin-top: -180px;
  }
  .hud-hub { top: 22%; }
  .hud-nodes { top: 8%; }
}

@media (max-width: 760px) {
  .supply-scene {
    min-height: 330px;
  }
  .world {
    width: 300px;
    height: 300px;
    margin-left: -150px;
    margin-top: -150px;
  }
  .hud-hub { left: 0; top: 18%; width: 132px; }
  .hud-nodes { right: 0; top: 6%; width: 116px; }
  .hud-ai { right: 0; bottom: 15%; width: 116px; }
  .hud-title { font-size: 16px; }
  .hud-number { font-size: 23px; }
  .scene-kicker { left: 2%; right: 2%; }
  .scene-foot { left: 2%; right: 2%; }
}

@media (prefers-reduced-motion: reduce) {
  .world,
  .scene-live i,
  .ring-one,
  .ring-two,
  .flow i,
  .tower-pulse,
  .node-ring,
  .hud {
    animation: none !important;
    transition: none !important;
  }
}
</style>
