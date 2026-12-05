<template>
  <div class="shell">
    <button
      v-if="mobileOpen"
      class="mobile-veil"
      aria-label="关闭导航"
      @click="mobileOpen = false"
    ></button>

    <aside class="aside" :class="{ 'is-open': mobileOpen }">
      <div class="aside-aurora" aria-hidden="true"></div>
      <div class="aside-grid" aria-hidden="true"></div>

      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <span class="brand-ring"></span>
          <span class="brand-cross"><i></i><i></i></span>
          <span class="brand-pulse"></span>
        </div>
        <div class="brand-copy">
          <div class="brand-title">SPD <span>云枢</span></div>
          <div class="brand-sub">科室耗材二级库 · 院内物流</div>
        </div>
      </div>

      <div class="nav-label">
        <span>OPERATIONS</span>
        <span class="nav-label-line"></span>
      </div>

      <nav class="menu" aria-label="主导航">
        <router-link
          v-for="(item, index) in menus"
          :key="item.path"
          :to="item.path"
          class="menu-item"
          :style="{ '--delay': index * 32 + 'ms' }"
          @click="mobileOpen = false"
        >
          <span class="menu-icon">
            <el-icon><component :is="item.icon" /></el-icon>
          </span>
          <span class="menu-label">{{ item.title }}</span>
          <span class="menu-spark" aria-hidden="true"></span>
        </router-link>
      </nav>

      <div class="aside-insight">
        <div class="insight-orb"><el-icon><DataLine /></el-icon></div>
        <div>
          <strong>双指标补货策略</strong>
          <span>断货次数 × 积压金额</span>
        </div>
      </div>

      <div class="aside-footer">
        <div class="foot-status">
          <span class="status-dot"></span>
          <span>本地演示 · 脱敏数据</span>
        </div>
        <div class="foot-meta">
          <span>T20</span>
          <span class="foot-divider"></span>
          <span>v0.2 CLOUD</span>
        </div>
      </div>
    </aside>

    <section class="workspace">
      <header class="topbar">
        <div class="topbar-left">
          <button class="menu-toggle" aria-label="打开导航" @click="mobileOpen = true">
            <el-icon><Menu /></el-icon>
          </button>
          <div class="crumb">
            <div class="crumb-eyebrow">
              <span>CLINICAL LOGISTICS</span>
              <span class="crumb-slash">/</span>
              <span>院内供应链控制台</span>
            </div>
            <div class="crumb-title">{{ $route.meta.title }}</div>
          </div>
        </div>

        <div class="topbar-right">
          <div class="date-chip">
            <el-icon><Calendar /></el-icon>
            <span>{{ todayText }}</span>
          </div>
          <div class="live-chip">
            <span class="status-dot"></span>
            <span>实时数据</span>
          </div>

          <el-dropdown trigger="click" @command="onCommand">
            <button class="user-pill" type="button">
              <span class="avatar">{{ initials }}</span>
              <span class="user-copy">
                <strong>{{ auth.user ? auth.user.name : '' }}</strong>
                <em>{{ auth.roleName }}</em>
              </span>
              <el-icon class="user-caret"><CaretBottom /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>{{ auth.user ? auth.user.name : '' }} · {{ auth.roleName }}</el-dropdown-item>
                <el-dropdown-item v-if="auth.deptName" disabled>所属科室：{{ auth.deptName }}</el-dropdown-item>
                <el-dropdown-item divided command="reset">
                  <el-icon><RefreshLeft /></el-icon>重置演示数据
                </el-dropdown-item>
                <el-dropdown-item command="logout">
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="main">
        <router-view v-slot="{ Component }">
          <transition name="page-spring" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '../stores/auth'
import { useSpdStore } from '../stores/spd'

const auth = useAuthStore()
const spd = useSpdStore()
const route = useRoute()
const router = useRouter()
const mobileOpen = ref(false)

const ALL_MENUS = [
  { path: '/dashboard', title: '运行看板', access: 'dashboard', icon: 'Odometer' },
  { path: '/material', title: '耗材档案与定数', access: 'material', icon: 'Files' },
  { path: '/requisition', title: '申领与配送', access: 'requisition', icon: 'Van' },
  { path: '/replenishment', title: '定数补货建议', access: 'replenishment', icon: 'Refresh' },
  { path: '/trace', title: '一物一码追溯', access: 'trace', icon: 'Postcard' },
  { path: '/expiry', title: '效期预警', access: 'expiry', icon: 'AlarmClock' },
  { path: '/cost', title: '消耗结算与成本', access: 'cost', icon: 'Money' },
  { path: '/system', title: '权限与操作日志', access: 'system', icon: 'Setting' }
]

const menus = computed(() => ALL_MENUS.filter((m) => auth.menus.includes(m.access)))

const initials = computed(() => {
  const name = auth.user ? auth.user.name : ''
  return name ? name.slice(-2) : 'SP'
})

const todayText = computed(() => {
  const now = new Date()
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()]
  return `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} 周${weekday}`
})

function onCommand(cmd) {
  if (cmd === 'logout') {
    auth.logout()
    router.push('/login')
  }
  if (cmd === 'reset') {
    ElMessageBox.confirm('将清空本地演示数据的操作记录并恢复初始数据，是否继续？', '重置演示数据', {
      type: 'warning',
      confirmButtonText: '恢复初始数据',
      cancelButtonText: '取消'
    })
      .then(() => {
        spd.resetDemo()
        ElMessage.success('演示数据已重置')
      })
      .catch(() => {})
  }
}

function onKeydown(event) {
  if (event.key === 'Escape') mobileOpen.value = false
}

onMounted(async () => {
  if (!spd.ready) await spd.load()
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.shell {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 18px;
  height: 100vh;
  height: 100dvh;
  padding: 18px;
}

/* --------------------------------------------------------------------------
   Sidebar
   -------------------------------------------------------------------------- */

.aside {
  position: relative;
  isolation: isolate;
  width: 256px;
  flex: none;
  display: flex;
  flex-direction: column;
  padding: 20px 15px 16px;
  border-radius: 30px;
  overflow: hidden;
  color: #dcefff;
  background:
    linear-gradient(166deg, rgba(8, 30, 51, 0.95) 0%, rgba(10, 47, 72, 0.9) 54%, rgba(10, 56, 77, 0.88) 100%);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow:
    0 36px 80px -36px rgba(5, 37, 63, 0.72),
    0 10px 28px -18px rgba(5, 37, 63, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(32px) saturate(140%);
  -webkit-backdrop-filter: blur(32px) saturate(140%);
}

.aside-aurora {
  position: absolute;
  z-index: -1;
  width: 280px;
  height: 280px;
  top: -110px;
  right: -110px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(69, 193, 255, 0.32), rgba(99, 121, 255, 0.12) 46%, transparent 70%);
  filter: blur(8px);
  animation: aside-breathe 12s ease-in-out infinite alternate;
}

.aside-aurora::after {
  content: '';
  position: absolute;
  width: 220px;
  height: 220px;
  left: -260px;
  top: 440px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(54, 227, 181, 0.18), transparent 68%);
  filter: blur(16px);
}

.aside-grid {
  position: absolute;
  z-index: -1;
  inset: 0;
  opacity: 0.22;
  background-image:
    linear-gradient(rgba(157, 222, 255, 0.1) 1px, transparent 1px),
    linear-gradient(90deg, rgba(157, 222, 255, 0.1) 1px, transparent 1px);
  background-size: 38px 38px;
  mask-image: linear-gradient(180deg, #000, transparent 66%);
  -webkit-mask-image: linear-gradient(180deg, #000, transparent 66%);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 6px 22px;
  border-bottom: 1px solid rgba(199, 232, 255, 0.11);
}

.brand-mark {
  position: relative;
  width: 48px;
  height: 48px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 16px;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.04));
  border: 1px solid rgba(255, 255, 255, 0.28);
  box-shadow:
    0 10px 24px -10px rgba(7, 30, 51, 0.8),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
  backdrop-filter: blur(14px);
}

.brand-ring {
  position: absolute;
  inset: 5px;
  border-radius: 12px;
  border: 1px solid rgba(133, 224, 255, 0.22);
}

.brand-cross {
  position: relative;
  width: 20px;
  height: 20px;
  filter: drop-shadow(0 0 8px rgba(93, 213, 255, 0.8));
}

.brand-cross i {
  position: absolute;
  border-radius: 3px;
  background: linear-gradient(135deg, #a7ecff, #47b4ff);
}

.brand-cross i:first-child {
  width: 20px;
  height: 6px;
  left: 0;
  top: 7px;
}

.brand-cross i:last-child {
  width: 6px;
  height: 20px;
  left: 7px;
  top: 0;
}

.brand-pulse {
  position: absolute;
  right: 7px;
  top: 7px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4ff2c1;
  box-shadow: 0 0 8px #4ff2c1;
}

.brand-title {
  font-size: 17px;
  font-weight: 750;
  letter-spacing: 0.02em;
  color: #f2fbff;
  line-height: 1.2;
}

.brand-title span {
  color: #82d9ff;
  font-weight: 560;
}

.brand-sub {
  margin-top: 4px;
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: rgba(185, 217, 238, 0.63);
  white-space: nowrap;
}

.nav-label {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 21px 10px 9px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: rgba(159, 203, 231, 0.5);
}

.nav-label-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, rgba(154, 211, 247, 0.16), transparent);
}

.menu {
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
  padding: 2px 2px 12px;
  scrollbar-width: none;
}

.menu::-webkit-scrollbar {
  display: none;
}

.menu-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 45px;
  padding: 0 12px;
  border-radius: 14px;
  color: rgba(204, 228, 245, 0.72);
  text-decoration: none;
  font-size: 12.5px;
  font-weight: 560;
  letter-spacing: 0.01em;
  border: 1px solid transparent;
  transition:
    color 0.3s ease,
    background 0.35s ease,
    border-color 0.35s ease,
    transform 0.5s var(--spd-ease-spring);
  animation: menu-in 0.55s var(--spd-ease-spring) both;
  animation-delay: var(--delay);
}

.menu-item:hover {
  color: #f2fbff;
  background: rgba(255, 255, 255, 0.07);
  border-color: rgba(255, 255, 255, 0.08);
  transform: translateX(3px);
}

.menu-icon {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  font-size: 16px;
  color: rgba(151, 210, 245, 0.74);
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.35s var(--spd-ease-spring);
}

.menu-label {
  flex: 1;
  white-space: nowrap;
}

.menu-spark {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: transparent;
  transition: all 0.35s ease;
}

.menu-item.router-link-active {
  color: #f4fbff;
  background:
    linear-gradient(100deg, rgba(74, 174, 255, 0.23), rgba(78, 140, 255, 0.1) 58%, rgba(72, 227, 193, 0.08));
  border-color: rgba(147, 217, 255, 0.2);
  box-shadow:
    0 10px 26px -16px rgba(0, 0, 0, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.13);
}

.menu-item.router-link-active::before {
  content: '';
  position: absolute;
  left: -3px;
  top: 12px;
  bottom: 12px;
  width: 3px;
  border-radius: 99px;
  background: linear-gradient(180deg, #7be7ff, #35a9ff);
  box-shadow: 0 0 12px rgba(84, 193, 255, 0.9);
}

.menu-item.router-link-active .menu-icon {
  color: #dff7ff;
  background: linear-gradient(145deg, rgba(78, 181, 255, 0.32), rgba(54, 114, 220, 0.18));
  border-color: rgba(165, 225, 255, 0.34);
  box-shadow: 0 0 16px -2px rgba(89, 188, 255, 0.46);
}

.menu-item.router-link-active .menu-spark {
  background: #66e8ff;
  box-shadow: 0 0 10px rgba(102, 232, 255, 0.9);
}

.aside-insight {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: auto 2px 13px;
  padding: 11px 12px;
  border-radius: 15px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.025));
  border: 1px solid rgba(172, 224, 255, 0.1);
  backdrop-filter: blur(10px);
}

.insight-orb {
  width: 32px;
  height: 32px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #9de8ff;
  background: radial-gradient(circle at 35% 30%, rgba(89, 211, 255, 0.38), rgba(93, 118, 255, 0.12));
  border: 1px solid rgba(152, 225, 255, 0.22);
  box-shadow: 0 0 20px -4px rgba(87, 193, 255, 0.5);
}

.aside-insight strong {
  display: block;
  font-size: 10.5px;
  font-weight: 650;
  color: rgba(223, 244, 255, 0.9);
}

.aside-insight span {
  display: block;
  margin-top: 2px;
  font-size: 9px;
  color: rgba(165, 205, 230, 0.52);
}

.aside-footer {
  padding: 12px 8px 2px;
  border-top: 1px solid rgba(198, 232, 255, 0.1);
}

.foot-status {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 9.5px;
  color: rgba(185, 221, 243, 0.58);
}

.foot-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  font-size: 8.5px;
  letter-spacing: 0.12em;
  color: rgba(150, 195, 222, 0.36);
}

.foot-divider {
  width: 1px;
  height: 8px;
  background: rgba(168, 211, 239, 0.2);
}

/* --------------------------------------------------------------------------
   Workspace
   -------------------------------------------------------------------------- */

.workspace {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.topbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  height: 72px;
  padding: 0 20px 0 24px;
  border-radius: 23px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.36));
  border: 1px solid rgba(255, 255, 255, 0.72);
  box-shadow:
    0 18px 44px -28px rgba(20, 74, 116, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(26px) saturate(150%);
  -webkit-backdrop-filter: blur(26px) saturate(150%);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.menu-toggle {
  display: none;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.45);
  color: #29506f;
  cursor: pointer;
  place-items: center;
}

.crumb {
  min-width: 0;
}

.crumb-eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #7d97ab;
  white-space: nowrap;
}

.crumb-slash {
  color: #b6c7d5;
}

.crumb-title {
  margin-top: 3px;
  font-size: 19px;
  font-weight: 760;
  letter-spacing: -0.025em;
  line-height: 1.15;
  color: var(--spd-ink);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.date-chip,
.live-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 11px;
  border-radius: 11px;
  font-size: 10.5px;
  font-weight: 560;
  color: #5f7c93;
  background: rgba(255, 255, 255, 0.32);
  border: 1px solid rgba(255, 255, 255, 0.55);
  white-space: nowrap;
}

.date-chip .el-icon {
  font-size: 13px;
  color: #7290a7;
}

.live-chip {
  color: #0e8061;
  background: rgba(221, 249, 239, 0.42);
  border-color: rgba(255, 255, 255, 0.64);
}

.live-chip .status-dot {
  width: 5px;
  height: 5px;
}

.user-pill {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 46px;
  padding: 4px 10px 4px 5px;
  border-radius: 15px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.38);
  cursor: pointer;
  color: var(--spd-text);
  transition:
    background 0.35s ease,
    transform 0.5s var(--spd-ease-spring),
    box-shadow 0.35s ease;
}

.user-pill:hover {
  background: rgba(255, 255, 255, 0.64);
  transform: translateY(-1px);
  box-shadow: 0 9px 20px -14px rgba(24, 74, 111, 0.32);
}

.avatar {
  width: 35px;
  height: 35px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 11px;
  color: #effbff;
  font-size: 11px;
  font-weight: 720;
  letter-spacing: 0.02em;
  background:
    linear-gradient(145deg, #287ff0, #14b8cb);
  border: 1px solid rgba(255, 255, 255, 0.45);
  box-shadow:
    0 7px 16px -7px rgba(24, 116, 229, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.4);
}

.user-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.2;
}

.user-copy strong {
  font-size: 11.5px;
  font-weight: 700;
  color: #183955;
}

.user-copy em {
  margin-top: 3px;
  font-style: normal;
  font-size: 9.5px;
  color: #7d97ab;
}

.user-caret {
  font-size: 11px;
  color: #7e99ae;
}

.main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px 5px 32px 2px;
  scroll-behavior: smooth;
  overscroll-behavior: contain;
}

/* --------------------------------------------------------------------------
   Page transitions
   -------------------------------------------------------------------------- */

.page-spring-enter-active {
  transition:
    opacity 0.45s ease,
    transform 0.7s var(--spd-ease-spring),
    filter 0.5s ease;
}

.page-spring-leave-active {
  transition: opacity 0.18s ease, transform 0.22s ease, filter 0.18s ease;
}

.page-spring-enter-from {
  opacity: 0;
  transform: translateY(22px) scale(0.988);
  filter: blur(6px);
}

.page-spring-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.997);
  filter: blur(3px);
}

@keyframes menu-in {
  from {
    opacity: 0;
    transform: translateX(-9px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes aside-breathe {
  from { transform: translate(0, 0) scale(1); opacity: 0.78; }
  to { transform: translate(-8px, 8px) scale(1.08); opacity: 1; }
}

/* --------------------------------------------------------------------------
   Responsive
   -------------------------------------------------------------------------- */

@media (max-width: 1200px) {
  .aside {
    width: 236px;
  }
  .shell {
    gap: 14px;
    padding: 14px;
  }
  .date-chip {
    display: none;
  }
}

@media (max-width: 980px) {
  .shell {
    padding: 10px;
  }
  .aside {
    position: fixed;
    z-index: 80;
    left: 10px;
    top: 10px;
    bottom: 10px;
    width: min(282px, 84vw);
    transform: translateX(calc(-100% - 24px));
    transition: transform 0.55s var(--spd-ease-spring);
  }
  .aside.is-open {
    transform: translateX(0);
  }
  .mobile-veil {
    position: fixed;
    z-index: 70;
    inset: 0;
    border: none;
    padding: 0;
    background: rgba(13, 39, 60, 0.28);
    backdrop-filter: blur(8px);
    cursor: default;
    animation: veil-in 0.35s ease both;
  }
  .menu-toggle {
    display: grid;
  }
  .topbar {
    height: 66px;
    padding: 0 14px;
    border-radius: 20px;
  }
  .crumb-eyebrow {
    font-size: 7.5px;
    letter-spacing: 0.11em;
  }
  .crumb-title {
    font-size: 17px;
  }
  .topbar-right {
    gap: 7px;
  }
  .live-chip {
    display: none;
  }
  .user-copy {
    display: none;
  }
  .user-pill {
    padding: 4px;
    height: 44px;
    border-radius: 13px;
  }
  .user-caret {
    display: none;
  }
  .main {
    padding-top: 5px;
  }
}

@media (max-width: 560px) {
  .crumb-eyebrow {
    display: none;
  }
  .topbar {
    height: 60px;
  }
  .topbar-right .avatar {
    width: 33px;
    height: 33px;
  }
}

@keyframes veil-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
