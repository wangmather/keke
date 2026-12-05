<template>
  <div class="shell">
    <button
      v-if="mobileOpen"
      class="mobile-veil"
      aria-label="关闭导航"
      @click="mobileOpen = false"
    ></button>

    <aside class="dock" :class="{ 'is-open': mobileOpen }">
      <div class="dock-rail">
        <div class="dock-aurora" aria-hidden="true"></div>
        <div class="dock-grid" aria-hidden="true"></div>

        <router-link to="/dashboard" class="dock-brand" @click="mobileOpen = false">
          <span class="brand-mark">
            <span class="brand-orbit"></span>
            <span class="brand-cross"><i></i><i></i></span>
            <span class="brand-pulse"></span>
          </span>
          <span class="brand-copy">
            <strong>SPD <em>云枢</em></strong>
            <small>CLINICAL SUPPLY</small>
          </span>
        </router-link>

        <div class="dock-divider"><i></i></div>

        <nav class="dock-nav" aria-label="主导航">
          <router-link
            v-for="(item, index) in menus"
            :key="item.path"
            :to="item.path"
            class="dock-item"
            :style="{ '--delay': index * 32 + 'ms' }"
            :title="item.title"
            @click="mobileOpen = false"
          >
            <span class="dock-icon">
              <el-icon><component :is="item.icon" /></el-icon>
            </span>
            <span class="dock-text">{{ item.title }}</span>
            <span class="dock-spark"></span>
          </router-link>
        </nav>

        <div class="dock-bottom">
          <div class="dock-readout">
            <span class="status-dot"></span>
            <div>
              <strong>链路在线</strong>
              <small>ALL NODES SYNCED</small>
            </div>
          </div>

          <el-dropdown trigger="click" placement="right-end" @command="onCommand">
            <button class="dock-profile" type="button" aria-label="账户菜单">
              <span class="avatar">{{ initials }}</span>
              <span class="profile-copy">
                <strong>{{ auth.user ? auth.user.name : '' }}</strong>
                <small>{{ auth.roleName }}</small>
              </span>
              <el-icon class="profile-caret"><MoreFilled /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>{{ auth.user ? auth.user.name : '' }} · {{ auth.roleName }}</el-dropdown-item>
                <el-dropdown-item v-if="auth.deptName" disabled>所属科室：{{ auth.deptName }}</el-dropdown-item>
                <el-dropdown-item divided command="reset">
                  <el-icon><RefreshLeft /></el-icon>恢复运行基线
                </el-dropdown-item>
                <el-dropdown-item command="logout">
                  <el-icon><SwitchButton /></el-icon>退出安全会话
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </aside>

    <section class="workspace">
      <header class="commandbar">
        <div class="command-left">
          <button class="menu-toggle" aria-label="打开导航" @click="mobileOpen = true">
            <el-icon><Menu /></el-icon>
          </button>
          <div class="command-index display">{{ pageNumber }}</div>
          <div class="command-copy">
            <div class="command-eyebrow">
              <span class="secure-dot"></span>
              <span>SECURE CLINICAL NETWORK</span>
              <i></i>
              <span>临床供应链控制台</span>
            </div>
            <h1>{{ $route.meta.title }}</h1>
          </div>
        </div>

        <div class="command-right">
          <div class="signal-cluster">
            <span class="signal-label">NODE</span>
            <strong>A-03</strong>
            <span class="signal-bars"><i></i><i></i><i></i></span>
          </div>
          <div class="date-cluster">
            <span class="date-day">{{ dateParts.day }}</span>
            <span class="date-meta">{{ dateParts.month }}<br />{{ dateParts.week }}</span>
          </div>
          <div class="live-chip">
            <span class="status-dot"></span>
            <span>实时同步</span>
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
                  <el-icon><RefreshLeft /></el-icon>恢复运行基线
                </el-dropdown-item>
                <el-dropdown-item command="logout">
                  <el-icon><SwitchButton /></el-icon>退出安全会话
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="main" :style="{ '--page-code': pageNumber }">
        <router-view v-slot="{ Component }">
          <transition name="spatial-shift" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '../stores/auth'
import { useSpdStore } from '../stores/spd'

const auth = useAuthStore()
const spd = useSpdStore()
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
const currentIndex = computed(() => {
  const idx = ALL_MENUS.findIndex((m) => m.path === router.currentRoute.value.path)
  return idx >= 0 ? idx + 1 : 1
})
const pageNumber = computed(() => String(currentIndex.value).padStart(2, '0'))
const initials = computed(() => {
  const name = auth.user ? auth.user.name : ''
  return name ? name.slice(-2) : 'SP'
})

const dateParts = computed(() => {
  const now = new Date()
  const week = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()]
  return {
    day: String(now.getDate()).padStart(2, '0'),
    month: `${now.getMonth() + 1}月`,
    week: `周${week}`
  }
})

function onCommand(cmd) {
  if (cmd === 'logout') {
    auth.logout()
    router.push('/login')
  }
  if (cmd === 'reset') {
    ElMessageBox.confirm('将清空当前操作记录并恢复到初始运行基线，是否继续？', '恢复运行基线', {
      type: 'warning',
      confirmButtonText: '确认恢复',
      cancelButtonText: '取消'
    })
      .then(() => {
        spd.resetDemo()
        ElMessage.success('运行基线已恢复')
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
  gap: 0;
  height: 100vh;
  height: 100dvh;
  padding: 16px 18px 16px 16px;
}

/* --------------------------------------------------------------------------
   Spatial dock
   -------------------------------------------------------------------------- */

.dock {
  position: relative;
  z-index: 60;
  width: 86px;
  flex: none;
}

.dock-rail {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 86px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: 14px 10px 12px;
  border-radius: 28px;
  overflow: hidden;
  color: #dff6ff;
  background:
    linear-gradient(172deg, rgba(5, 23, 39, 0.96) 0%, rgba(8, 43, 62, 0.92) 48%, rgba(8, 36, 54, 0.95) 100%);
  border: 1px solid rgba(159, 227, 255, 0.18);
  box-shadow:
    0 38px 80px -38px rgba(2, 25, 42, 0.8),
    0 8px 26px -14px rgba(3, 28, 45, 0.55),
    inset 0 1px 0 rgba(203, 246, 255, 0.14);
  backdrop-filter: blur(34px) saturate(145%);
  -webkit-backdrop-filter: blur(34px) saturate(145%);
  transition: width 0.55s var(--spd-ease-spring), box-shadow 0.45s ease;
  isolation: isolate;
}

.dock-rail:hover,
.dock-rail:focus-within {
  width: 224px;
  box-shadow:
    0 48px 100px -34px rgba(2, 25, 42, 0.84),
    0 10px 30px -12px rgba(3, 28, 45, 0.6),
    inset 0 1px 0 rgba(207, 248, 255, 0.18);
}

.dock-aurora {
  position: absolute;
  z-index: -1;
  width: 260px;
  height: 260px;
  top: -120px;
  left: -100px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(61, 196, 255, 0.28), rgba(100, 111, 255, 0.12) 46%, transparent 70%);
  filter: blur(10px);
  animation: dock-breathe 13s ease-in-out infinite alternate;
}

.dock-aurora::after {
  content: '';
  position: absolute;
  width: 210px;
  height: 210px;
  left: -20px;
  top: 480px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(56, 232, 191, 0.18), transparent 68%);
  filter: blur(18px);
}

.dock-grid {
  position: absolute;
  z-index: -1;
  inset: 0;
  opacity: 0.2;
  background-image:
    linear-gradient(rgba(148, 225, 255, 0.1) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 225, 255, 0.1) 1px, transparent 1px);
  background-size: 31px 31px;
  mask-image: linear-gradient(180deg, #000, transparent 72%);
  -webkit-mask-image: linear-gradient(180deg, #000, transparent 72%);
}

.dock-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 50px;
  padding: 0 4px;
  text-decoration: none;
  color: inherit;
  overflow: hidden;
}

.brand-mark {
  position: relative;
  width: 48px;
  height: 48px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 16px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.04));
  border: 1px solid rgba(181, 239, 255, 0.28);
  box-shadow:
    0 12px 26px -10px rgba(3, 25, 42, 0.72),
    inset 0 1px 0 rgba(232, 253, 255, 0.28);
}

.brand-orbit {
  position: absolute;
  inset: 5px;
  border-radius: 12px;
  border: 1px solid rgba(132, 225, 255, 0.2);
}

.brand-cross {
  position: relative;
  width: 20px;
  height: 20px;
  filter: drop-shadow(0 0 8px rgba(97, 221, 255, 0.9));
}

.brand-cross i {
  position: absolute;
  border-radius: 3px;
  background: linear-gradient(135deg, #b6f1ff, #47beff);
}

.brand-cross i:first-child {
  width: 20px;
  height: 6px;
  top: 7px;
}

.brand-cross i:last-child {
  width: 6px;
  height: 20px;
  left: 7px;
}

.brand-pulse {
  position: absolute;
  right: 7px;
  top: 7px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #4ff2c1;
  box-shadow: 0 0 8px #4ff2c1;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  opacity: 0;
  transform: translateX(-6px);
  transition: opacity 0.35s ease 0.08s, transform 0.45s var(--spd-ease-spring) 0.08s;
  white-space: nowrap;
}

.dock-rail:hover .brand-copy,
.dock-rail:focus-within .brand-copy {
  opacity: 1;
  transform: none;
}

.brand-copy strong {
  font-size: 15px;
  font-weight: 750;
  letter-spacing: 0.04em;
  color: #f0fcff;
}

.brand-copy em {
  font-style: normal;
  color: #83ddff;
  font-weight: 550;
}

.brand-copy small {
  margin-top: 2px;
  font-size: 7px;
  font-weight: 620;
  letter-spacing: 0.18em;
  color: rgba(166, 218, 240, 0.44);
}

.dock-divider {
  display: flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
}

.dock-divider i {
  width: 100%;
  height: 1px;
  background: linear-gradient(90deg, rgba(175, 233, 255, 0.16), transparent);
}

.dock-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 4px;
}

.dock-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  width: 66px;
  min-height: 54px;
  padding: 5px 4px;
  border-radius: 15px;
  color: rgba(198, 227, 243, 0.6);
  text-decoration: none;
  border: 1px solid transparent;
  transition:
    width 0.5s var(--spd-ease-spring),
    min-height 0.5s var(--spd-ease-spring),
    flex-direction 0.3s,
    color 0.3s ease,
    background 0.35s ease,
    border-color 0.35s ease;
  animation: dock-item-in 0.55s var(--spd-ease-spring) both;
  animation-delay: var(--delay);
}

.dock-rail:hover .dock-item,
.dock-rail:focus-within .dock-item {
  width: 100%;
  min-height: 44px;
  flex-direction: row;
  justify-content: flex-start;
  gap: 11px;
  padding: 6px 10px;
}

.dock-item:hover {
  color: #f3fbff;
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.07);
}

.dock-icon {
  width: 31px;
  height: 31px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 10px;
  font-size: 17px;
  color: rgba(152, 211, 242, 0.72);
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.4s var(--spd-ease-spring);
}

.dock-text {
  font-size: 8.5px;
  line-height: 1.1;
  letter-spacing: 0.02em;
  white-space: nowrap;
  opacity: 0.8;
  transition: opacity 0.3s ease, font-size 0.3s ease;
}

.dock-rail:hover .dock-text,
.dock-rail:focus-within .dock-text {
  font-size: 11.5px;
  font-weight: 560;
  opacity: 1;
}

.dock-spark {
  position: absolute;
  right: 7px;
  top: 50%;
  width: 4px;
  height: 4px;
  margin-top: -2px;
  border-radius: 50%;
  background: transparent;
  transition: all 0.35s ease;
}

.dock-rail:hover .dock-spark {
  right: 9px;
}

.dock-item.router-link-active {
  color: #f5fdff;
  background:
    linear-gradient(100deg, rgba(70, 174, 255, 0.22), rgba(67, 140, 255, 0.08) 60%, rgba(76, 231, 198, 0.07));
  border-color: rgba(149, 223, 255, 0.19);
  box-shadow:
    0 12px 28px -18px rgba(0, 0, 0, 0.7),
    inset 0 1px 0 rgba(228, 252, 255, 0.11);
}

.dock-item.router-link-active::before {
  content: '';
  position: absolute;
  left: -1px;
  top: 12px;
  bottom: 12px;
  width: 2px;
  border-radius: 99px;
  background: linear-gradient(180deg, #84ecff, #35a9ff);
  box-shadow: 0 0 12px rgba(84, 193, 255, 0.9);
}

.dock-item.router-link-active .dock-icon {
  color: #e2f9ff;
  background: linear-gradient(145deg, rgba(78, 181, 255, 0.3), rgba(54, 114, 220, 0.16));
  border-color: rgba(165, 225, 255, 0.3);
  box-shadow: 0 0 16px -2px rgba(89, 188, 255, 0.44);
}

.dock-item.router-link-active .dock-spark {
  background: #62e9ff;
  box-shadow: 0 0 9px rgba(98, 233, 255, 0.9);
}

.dock-bottom {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid rgba(190, 232, 255, 0.09);
}

.dock-readout {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 10px;
  border-radius: 12px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.dock-readout .status-dot {
  width: 6px;
  height: 6px;
  flex: none;
}

.dock-readout div {
  display: flex;
  flex-direction: column;
  opacity: 0;
  white-space: nowrap;
  transition: opacity 0.3s ease 0.08s;
}

.dock-rail:hover .dock-readout div,
.dock-rail:focus-within .dock-readout div {
  opacity: 1;
}

.dock-readout strong {
  font-size: 10px;
  font-weight: 650;
  color: #e1fbff;
}

.dock-readout small {
  margin-top: 2px;
  font-size: 6.5px;
  letter-spacing: 0.15em;
  color: rgba(155, 211, 235, 0.4);
}

.dock-profile {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  padding: 4px 6px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.045);
  color: #e7f9ff;
  cursor: pointer;
  overflow: hidden;
  transition: background 0.3s ease, border-color 0.3s ease;
}

.dock-profile:hover {
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(255, 255, 255, 0.14);
}

.profile-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  opacity: 0;
  white-space: nowrap;
  transition: opacity 0.3s ease 0.06s;
}

.dock-rail:hover .profile-copy,
.dock-rail:focus-within .profile-copy {
  opacity: 1;
}

.profile-copy strong {
  font-size: 10.5px;
  font-weight: 650;
}

.profile-copy small {
  margin-top: 2px;
  font-size: 8px;
  color: rgba(162, 211, 233, 0.56);
}

.profile-caret {
  margin-left: auto;
  font-size: 12px;
  color: rgba(176, 222, 242, 0.45);
  opacity: 0;
}

.dock-rail:hover .profile-caret {
  opacity: 1;
}

.avatar {
  width: 34px;
  height: 34px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 10px;
  color: #effbff;
  font-size: 10px;
  font-weight: 720;
  letter-spacing: 0.02em;
  background: linear-gradient(145deg, #2b83f0, #12b7c6);
  border: 1px solid rgba(255, 255, 255, 0.42);
  box-shadow:
    0 7px 18px -8px rgba(24, 116, 229, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.38);
}

/* --------------------------------------------------------------------------
   Command bar
   -------------------------------------------------------------------------- */

.workspace {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding-left: 20px;
}

.commandbar {
  flex: none;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  min-height: 74px;
  padding: 2px 2px 12px;
  border-bottom: 1px solid rgba(84, 133, 170, 0.12);
}

.command-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.menu-toggle {
  display: none;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.42);
  color: #29506f;
  cursor: pointer;
  place-items: center;
}

.command-index {
  font-size: 29px;
  font-weight: 730;
  line-height: 1;
  letter-spacing: -0.05em;
  color: rgba(28, 85, 129, 0.3);
  border-right: 1px solid rgba(58, 108, 147, 0.15);
  padding-right: 14px;
}

.command-copy {
  min-width: 0;
}

.command-eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 7.5px;
  font-weight: 650;
  letter-spacing: 0.13em;
  color: #829aad;
  white-space: nowrap;
}

.secure-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #2bd3a0;
  box-shadow: 0 0 8px rgba(43, 211, 160, 0.8);
}

.command-eyebrow i {
  width: 1px;
  height: 8px;
  background: rgba(80, 124, 158, 0.24);
}

.command-copy h1 {
  margin: 5px 0 0;
  font-size: 23px;
  font-weight: 780;
  line-height: 1.1;
  letter-spacing: -0.035em;
  color: #12314c;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.55);
}

.command-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.signal-cluster {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 4px;
  font-family: "Cascadia Code", Consolas, monospace;
}

.signal-label {
  font-size: 7px;
  font-weight: 650;
  letter-spacing: 0.14em;
  color: #8ba2b4;
}

.signal-cluster strong {
  font-size: 10px;
  color: #2d5b7b;
  letter-spacing: 0.06em;
}

.signal-bars {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
}

.signal-bars i {
  width: 2px;
  border-radius: 99px;
  background: #2eae8f;
}

.signal-bars i:nth-child(1) { height: 4px; opacity: 0.5; }
.signal-bars i:nth-child(2) { height: 7px; opacity: 0.72; }
.signal-bars i:nth-child(3) { height: 11px; box-shadow: 0 0 6px rgba(46, 174, 143, 0.5); }

.date-cluster {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  border-left: 1px solid rgba(82, 126, 160, 0.14);
  height: 34px;
}

.date-day {
  font-family: "Bahnschrift", "DIN Alternate", "Segoe UI", sans-serif;
  font-size: 24px;
  font-weight: 680;
  line-height: 1;
  letter-spacing: -0.04em;
  color: #214863;
}

.date-meta {
  font-size: 8px;
  line-height: 1.45;
  color: #7d95a8;
}

.live-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 33px;
  padding: 0 11px;
  border-radius: 10px;
  font-size: 9.5px;
  font-weight: 600;
  color: #0d7e60;
  background: rgba(225, 250, 241, 0.42);
  border: 1px solid rgba(255, 255, 255, 0.62);
  white-space: nowrap;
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
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.68);
  background: rgba(255, 255, 255, 0.36);
  cursor: pointer;
  color: var(--spd-text);
  transition:
    background 0.35s ease,
    transform 0.5s var(--spd-ease-spring),
    box-shadow 0.35s ease;
}

.user-pill:hover {
  background: rgba(255, 255, 255, 0.62);
  transform: translateY(-1px);
  box-shadow: 0 9px 20px -14px rgba(24, 74, 111, 0.32);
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
  padding: 24px 2px 40px 0;
  scroll-behavior: smooth;
  overscroll-behavior: contain;
  perspective: 2000px;
}

/* --------------------------------------------------------------------------
   Page transition
   -------------------------------------------------------------------------- */

.spatial-shift-enter-active {
  transition:
    opacity 0.5s ease,
    transform 0.8s var(--spd-ease-spring),
    filter 0.6s ease;
}

.spatial-shift-leave-active {
  transition: opacity 0.18s ease, transform 0.26s ease, filter 0.2s ease;
}

.spatial-shift-enter-from {
  opacity: 0;
  transform: perspective(1600px) translate3d(0, 32px, -70px) rotateX(2deg);
  filter: blur(7px);
}

.spatial-shift-leave-to {
  opacity: 0;
  transform: perspective(1600px) translate3d(0, -10px, 30px);
  filter: blur(3px);
}

@keyframes dock-item-in {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: none; }
}

@keyframes dock-breathe {
  from { transform: translate(0, 0) scale(1); opacity: 0.76; }
  to { transform: translate(-8px, 10px) scale(1.08); opacity: 1; }
}

/* --------------------------------------------------------------------------
   Responsive
   -------------------------------------------------------------------------- */

@media (max-width: 1200px) {
  .shell {
    padding: 12px 14px 12px 12px;
  }
  .workspace {
    padding-left: 16px;
  }
  .command-index {
    font-size: 25px;
  }
  .signal-cluster,
  .date-cluster {
    display: none;
  }
}

@media (max-width: 980px) {
  .shell {
    padding: 10px;
  }
  .dock {
    position: fixed;
    z-index: 90;
    left: 10px;
    top: 10px;
    bottom: 10px;
    width: 224px;
    transform: translateX(calc(-100% - 24px));
    transition: transform 0.55s var(--spd-ease-spring);
  }
  .dock.is-open {
    transform: translateX(0);
  }
  .dock-rail,
  .dock-rail:hover,
  .dock-rail:focus-within {
    width: 224px;
  }
  .dock-rail .brand-copy,
  .dock-rail .dock-readout div,
  .dock-rail .profile-copy,
  .dock-rail .profile-caret {
    opacity: 1;
  }
  .dock-item,
  .dock-rail:hover .dock-item,
  .dock-rail:focus-within .dock-item {
    width: 100%;
    min-height: 44px;
    flex-direction: row;
    justify-content: flex-start;
    gap: 11px;
    padding: 6px 10px;
  }
  .dock-text,
  .dock-rail:hover .dock-text,
  .dock-rail:focus-within .dock-text {
    font-size: 11.5px;
    opacity: 1;
  }
  .dock-spark,
  .dock-rail:hover .dock-spark {
    right: 9px;
  }
  .mobile-veil {
    position: fixed;
    z-index: 80;
    inset: 0;
    border: none;
    padding: 0;
    background: rgba(9, 30, 47, 0.34);
    backdrop-filter: blur(9px);
    cursor: default;
    animation: veil-in 0.35s ease both;
  }
  .menu-toggle {
    display: grid;
  }
  .workspace {
    padding-left: 0;
  }
  .commandbar {
    min-height: 64px;
    padding: 0 2px 10px;
  }
  .command-index {
    display: none;
  }
  .command-eyebrow {
    font-size: 7px;
    letter-spacing: 0.08em;
  }
  .command-copy h1 {
    font-size: 20px;
  }
  .command-right {
    gap: 8px;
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
    padding-top: 16px;
  }
}

@media (max-width: 560px) {
  .command-eyebrow span:nth-last-child(1),
  .command-eyebrow i {
    display: none;
  }
  .commandbar {
    min-height: 58px;
  }
  .command-copy h1 {
    font-size: 18px;
  }
  .user-pill .avatar {
    width: 32px;
    height: 32px;
  }
}

@keyframes veil-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
