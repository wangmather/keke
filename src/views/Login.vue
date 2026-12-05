<template>
  <div class="login-page">
    <div class="login-shell">
      <section class="login-stage">
        <div class="stage-brand">
          <span class="stage-logo">
            <span class="logo-orbit"></span>
            <span class="logo-cross"><i></i><i></i></span>
            <span class="logo-pulse"></span>
          </span>
          <div>
            <strong>SPD <em>云枢</em></strong>
            <small>CLINICAL SUPPLY OPERATING SYSTEM</small>
          </div>
        </div>

        <div class="stage-kicker">
          <span class="kicker-dot"></span>
          <span>SPATIAL CLINICAL LOGISTICS / 空间化临床供应链</span>
        </div>

        <div class="stage-copy">
          <h1>
            每一件耗材，<br />
            <em>都在正确的位置。</em>
          </h1>
          <p>
            将科室定数、中心库配送、术间使用与患者链路收束进一个可感知的空间网络。
            库存、在途与效期不再分散，而是同一套实时决策的一部分。
          </p>
        </div>

        <div class="stage-metrics">
          <div class="stage-metric">
            <strong class="display">32</strong>
            <span>科室节点</span>
          </div>
          <div class="stage-metric">
            <strong class="display">300</strong>
            <span>耗材品规</span>
          </div>
          <div class="stage-metric">
            <strong class="display">98<span>%</span></strong>
            <span>补货回测</span>
          </div>
        </div>

        <div class="stage-scene" aria-hidden="true">
          <SupplyScene :departments="32" :materials="300" :accuracy="98.2" />
        </div>

        <div class="stage-caption">
          <span>NETWORK STATUS</span>
          <span class="caption-line"></span>
          <span>ALL NODES SYNCHRONIZED</span>
        </div>

        <span class="stage-corner tl"></span>
        <span class="stage-corner tr"></span>
        <span class="stage-corner bl"></span>
        <span class="stage-corner br"></span>
      </section>

      <section class="access-panel">
        <div class="panel-topline">
          <span><i></i>SECURE ACCESS</span>
          <span>SESSION / 01</span>
        </div>

        <div class="mobile-brand">
          <span class="mobile-brand-mark"><span class="logo-cross"><i></i><i></i></span></span>
          <div>
            <strong>SPD <em>云枢</em></strong>
            <small>CLINICAL SUPPLY OPERATING SYSTEM</small>
          </div>
        </div>

        <div class="access-mark">
          <span class="access-ring"></span>
          <el-icon><Lock /></el-icon>
        </div>

        <header class="panel-head">
          <h2>建立安全会话</h2>
          <p>使用已授权的院内账号进入临床供应链控制台。</p>
        </header>

        <el-form :model="form" class="login-form" @submit.prevent="onSubmit">
          <label class="field-label" for="username">授权账号</label>
          <el-form-item>
            <el-input
              id="username"
              v-model="form.username"
              placeholder="工号 / 账号"
              size="large"
              :prefix-icon="User"
              clearable
              autocomplete="username"
            />
          </el-form-item>

          <label class="field-label" for="password">访问口令</label>
          <el-form-item>
            <el-input
              id="password"
              v-model="form.password"
              placeholder="输入访问口令"
              size="large"
              type="password"
              show-password
              :prefix-icon="Lock"
              autocomplete="current-password"
              @keyup.enter="onSubmit"
            />
          </el-form-item>

          <transition name="error-pop">
            <div v-if="error" class="login-error">
              <el-icon><WarningFilled /></el-icon>
              <span>{{ error }}</span>
            </div>
          </transition>

          <el-button
            class="submit-btn"
            type="primary"
            size="large"
            :loading="auth.loading"
            @click="onSubmit"
          >
            <span>进入控制台</span>
            <el-icon v-if="!auth.loading"><Right /></el-icon>
          </el-button>
        </el-form>

        <div class="security-notes">
          <div class="note-row">
            <span class="note-icon"><el-icon><Lock /></el-icon></span>
            <div>
              <strong>端到端会话保护</strong>
              <span>凭据仅用于本次安全会话，不落地存储。</span>
            </div>
          </div>
          <div class="note-row">
            <span class="note-icon"><el-icon><Connection /></el-icon></span>
            <div>
              <strong>审计链路在线</strong>
              <span>访问、查询与关键操作均记录于审计日志。</span>
            </div>
          </div>
        </div>

        <footer class="panel-foot">
          <span><i></i>ENCRYPTED SESSION</span>
          <span class="foot-sep"></span>
          <span>AUDIT ENABLED</span>
        </footer>
      </section>
    </div>

    <footer class="login-copyright">
      <span>© 2026 SPD Cloud</span>
      <span class="copyright-sep"></span>
      <span>CLINICAL SUPPLY OPERATING SYSTEM</span>
      <span class="copyright-sep"></span>
      <span>AUTHORIZED ACCESS ONLY</span>
    </footer>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Right, WarningFilled, Connection } from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth'
import SupplyScene from '../components/SupplyScene.vue'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const error = ref('')

const form = reactive({ username: '', password: '' })

async function onSubmit() {
  if (auth.loading) return
  error.value = ''
  if (!form.username.trim() || !form.password) {
    error.value = '请输入授权账号与访问口令'
    return
  }
  try {
    const user = await auth.login(form.username.trim(), form.password)
    ElMessage.success('安全会话已建立，' + user.name)
    router.push(route.query.redirect || '/dashboard')
  } catch (e) {
    error.value = e.message || '访问被拒绝'
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 24px clamp(18px, 3.5vw, 56px) 16px;
}

.login-shell {
  width: min(1320px, 100%);
  min-height: min(760px, calc(100dvh - 62px));
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(400px, 0.8fr);
  gap: 16px;
}

/* --------------------------------------------------------------------------
   Stage
   -------------------------------------------------------------------------- */

.login-stage {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 36px;
  padding: 34px 38px;
  color: #eaf9ff;
  background:
    radial-gradient(90% 100% at 80% 22%, rgba(54, 193, 245, 0.2), transparent 52%),
    radial-gradient(80% 90% at 15% 90%, rgba(119, 98, 255, 0.13), transparent 58%),
    linear-gradient(138deg, #041521 0%, #082a3b 44%, #092236 100%);
  border: 1px solid rgba(139, 223, 255, 0.2);
  box-shadow:
    0 44px 100px -46px rgba(2, 25, 43, 0.8),
    inset 0 1px 0 rgba(214, 250, 255, 0.16);
  animation: stage-in 0.95s var(--spd-ease-spring) both;
}

.login-stage::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0;
  background-image:
    linear-gradient(rgba(117, 214, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(117, 214, 255, 0.045) 1px, transparent 1px);
  background-size: 56px 56px;
  mask-image: radial-gradient(ellipse 90% 90% at 60% 50%, #000 0%, transparent 78%);
  -webkit-mask-image: radial-gradient(ellipse 90% 90% at 60% 50%, #000 0%, transparent 78%);
}

.login-stage::after {
  content: 'SPD';
  position: absolute;
  z-index: -1;
  right: 10px;
  bottom: -70px;
  font-family: "Bahnschrift", "DIN Alternate", sans-serif;
  font-size: 250px;
  font-weight: 800;
  letter-spacing: -0.08em;
  color: rgba(143, 226, 255, 0.028);
  pointer-events: none;
}

.stage-brand {
  position: relative;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 12px;
}

.stage-logo {
  position: relative;
  width: 47px;
  height: 47px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.04));
  border: 1px solid rgba(181, 239, 255, 0.28);
  box-shadow:
    0 12px 26px -10px rgba(3, 25, 42, 0.72),
    inset 0 1px 0 rgba(232, 253, 255, 0.28);
}

.logo-orbit {
  position: absolute;
  inset: 5px;
  border-radius: 11px;
  border: 1px solid rgba(132, 225, 255, 0.2);
}

.logo-cross {
  position: relative;
  width: 19px;
  height: 19px;
  filter: drop-shadow(0 0 8px rgba(97, 221, 255, 0.9));
}

.logo-cross i {
  position: absolute;
  border-radius: 3px;
  background: linear-gradient(135deg, #b6f1ff, #47beff);
}

.logo-cross i:first-child {
  width: 19px;
  height: 6px;
  top: 6px;
}

.logo-cross i:last-child {
  width: 6px;
  height: 19px;
  left: 6px;
}

.logo-pulse {
  position: absolute;
  right: 7px;
  top: 7px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #4ff2c1;
  box-shadow: 0 0 8px #4ff2c1;
}

.stage-brand strong {
  display: block;
  font-size: 17px;
  font-weight: 750;
  letter-spacing: 0.04em;
  color: #f0fcff;
}

.stage-brand em {
  font-style: normal;
  color: #83ddff;
  font-weight: 550;
}

.stage-brand small {
  display: block;
  margin-top: 3px;
  font-size: 6.5px;
  font-weight: 620;
  letter-spacing: 0.18em;
  color: rgba(166, 218, 240, 0.42);
}

.stage-kicker {
  position: relative;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 54px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 7.5px;
  font-weight: 650;
  letter-spacing: 0.14em;
  color: rgba(137, 202, 228, 0.5);
}

.kicker-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #55e9bf;
  box-shadow: 0 0 9px rgba(85, 233, 191, 0.9);
}

.stage-copy {
  position: relative;
  z-index: 5;
  max-width: 660px;
  margin-top: 16px;
}

.stage-copy h1 {
  margin: 0;
  font-size: clamp(37px, 4vw, 56px);
  font-weight: 780;
  line-height: 1.13;
  letter-spacing: -0.05em;
  color: #f2fcff;
}

.stage-copy h1 em {
  font-style: normal;
  background: linear-gradient(100deg, #8defff 0%, #53bcff 42%, #7e9aff 78%, #9a8bff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.stage-copy p {
  max-width: 500px;
  margin: 20px 0 0;
  font-size: 12px;
  line-height: 1.95;
  color: rgba(167, 212, 234, 0.63);
}

.stage-metrics {
  position: relative;
  z-index: 5;
  display: flex;
  gap: 8px;
  margin-top: 30px;
  flex-wrap: wrap;
}

.stage-metric {
  min-width: 94px;
  padding: 11px 14px 10px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(152, 224, 255, 0.11);
  box-shadow: inset 0 1px 0 rgba(220, 252, 255, 0.08);
  backdrop-filter: blur(12px);
}

.stage-metric strong {
  display: block;
  font-size: 24px;
  font-weight: 680;
  line-height: 1;
  color: #e9fcff;
}

.stage-metric strong span {
  margin-left: 1px;
  font-size: 12px;
  color: rgba(157, 224, 246, 0.58);
}

.stage-metric > span {
  display: block;
  margin-top: 6px;
  font-size: 8px;
  letter-spacing: 0.05em;
  color: rgba(150, 205, 227, 0.48);
}

.stage-scene {
  position: absolute;
  z-index: 2;
  width: 660px;
  height: 500px;
  right: -58px;
  bottom: -40px;
  opacity: 0.92;
  pointer-events: none;
}

.stage-scene :deep(.hud) {
  transform: scale(0.9);
}

.stage-scene :deep(.hud-hub) {
  left: 12%;
  top: 29%;
}

.stage-scene :deep(.hud-nodes) {
  right: 16%;
  top: 12%;
}

.stage-scene :deep(.hud-ai) {
  right: 14%;
  bottom: 18%;
}

.stage-caption {
  position: absolute;
  z-index: 5;
  left: 38px;
  right: 38px;
  bottom: 22px;
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 6.5px;
  letter-spacing: 0.16em;
  color: rgba(129, 195, 220, 0.3);
}

.caption-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, rgba(112, 206, 240, 0.16), transparent);
}

.stage-corner {
  position: absolute;
  width: 18px;
  height: 18px;
  border-color: rgba(117, 213, 250, 0.24);
  border-style: solid;
  pointer-events: none;
}

.stage-corner.tl { left: 16px; top: 16px; border-width: 1px 0 0 1px; }
.stage-corner.tr { right: 16px; top: 16px; border-width: 1px 1px 0 0; }
.stage-corner.bl { left: 16px; bottom: 16px; border-width: 0 0 1px 1px; }
.stage-corner.br { right: 16px; bottom: 16px; border-width: 0 1px 1px 0; }

/* --------------------------------------------------------------------------
   Access panel
   -------------------------------------------------------------------------- */

.access-panel {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  padding: 34px 36px 26px;
  border-radius: 36px;
  overflow: hidden;
  background:
    linear-gradient(152deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.46) 52%, rgba(245, 252, 255, 0.64) 100%);
  border: 1px solid rgba(255, 255, 255, 0.82);
  box-shadow:
    0 46px 100px -42px rgba(15, 63, 103, 0.4),
    0 10px 28px -20px rgba(18, 77, 121, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(32px) saturate(160%);
  -webkit-backdrop-filter: blur(32px) saturate(160%);
  animation: panel-in 1s 0.08s var(--spd-ease-spring) both;
}

.access-panel::before {
  content: '';
  position: absolute;
  z-index: -1;
  width: 320px;
  height: 220px;
  right: -100px;
  top: -120px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(79, 188, 255, 0.16), transparent 70%);
}

.panel-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 7px;
  font-weight: 650;
  letter-spacing: 0.14em;
  color: #8aa0b1;
}

.panel-topline span:first-child {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.panel-topline i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #27c99a;
  box-shadow: 0 0 8px rgba(39, 201, 154, 0.8);
}

.mobile-brand {
  display: none;
  align-items: center;
  gap: 9px;
  margin-top: 22px;
}

.mobile-brand-mark {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.8), rgba(216, 243, 255, 0.45));
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 8px 18px -10px rgba(25, 96, 151, 0.34);
}

.mobile-brand .logo-cross {
  width: 16px;
  height: 16px;
  filter: none;
}

.mobile-brand .logo-cross i:first-child {
  width: 16px;
  height: 5px;
  top: 5px;
}

.mobile-brand .logo-cross i:last-child {
  width: 5px;
  height: 16px;
  left: 5px;
}

.mobile-brand strong {
  display: block;
  font-size: 14px;
  font-weight: 750;
  letter-spacing: 0.04em;
  color: #143c5b;
}

.mobile-brand em {
  font-style: normal;
  color: #247cbf;
  font-weight: 550;
}

.mobile-brand small {
  display: block;
  margin-top: 2px;
  font-size: 6px;
  font-weight: 650;
  letter-spacing: 0.16em;
  color: #93a8b8;
}

.access-mark {
  position: relative;
  width: 52px;
  height: 52px;
  margin-top: 40px;
  display: grid;
  place-items: center;
  border-radius: 16px;
  color: #0e6fa8;
  font-size: 20px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.8), rgba(222, 244, 255, 0.46));
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow:
    0 12px 26px -14px rgba(25, 96, 151, 0.36),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
}

.access-ring {
  position: absolute;
  inset: -6px;
  border-radius: 20px;
  border: 1px dashed rgba(47, 138, 207, 0.18);
}

.panel-head {
  position: relative;
  z-index: 1;
  margin-top: 18px;
}

.panel-head h2 {
  margin: 0;
  font-size: 28px;
  font-weight: 780;
  letter-spacing: -0.04em;
  line-height: 1.2;
  color: #102d47;
}

.panel-head p {
  margin: 8px 0 0;
  font-size: 11px;
  line-height: 1.7;
  color: #7890a3;
}

.login-form {
  position: relative;
  z-index: 1;
  margin-top: 28px;
}

.field-label {
  display: block;
  margin: 0 0 7px 2px;
  font-size: 10px;
  font-weight: 680;
  letter-spacing: 0.05em;
  color: #607d94;
}

.login-form :deep(.el-form-item) {
  margin-bottom: 17px;
}

.login-form :deep(.el-input__wrapper) {
  min-height: 48px;
  padding: 0 15px;
  border-radius: 15px !important;
  background: rgba(255, 255, 255, 0.54) !important;
  box-shadow:
    0 0 0 1px rgba(54, 106, 150, 0.14) inset,
    0 8px 18px -16px rgba(26, 80, 125, 0.25) !important;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  background: rgba(255, 255, 255, 0.84) !important;
  box-shadow:
    0 0 0 1px rgba(31, 128, 230, 0.5) inset,
    0 0 0 4px rgba(57, 151, 241, 0.11) !important;
}

.login-form :deep(.el-input__inner) {
  font-size: 13px;
  font-weight: 520;
}

.login-form :deep(.el-input__prefix-inner) {
  color: #6b8aa1;
}

.login-error {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: -3px 0 14px;
  padding: 9px 12px;
  border-radius: 11px;
  font-size: 11.5px;
  color: #a52e2e;
  background: rgba(255, 220, 220, 0.42);
  border: 1px solid rgba(226, 96, 96, 0.18);
}

.submit-btn {
  width: 100%;
  height: 51px !important;
  margin-top: 2px;
  border-radius: 15px !important;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;
  overflow: hidden;
}

.submit-btn :deep(span) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
}

.submit-btn .el-icon {
  transition: transform 0.45s var(--spd-ease-spring);
}

.submit-btn:hover .el-icon {
  transform: translateX(4px);
}

.security-notes {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px solid rgba(74, 118, 152, 0.1);
}

.note-row {
  display: flex;
  align-items: flex-start;
  gap: 9px;
}

.note-icon {
  width: 25px;
  height: 25px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 8px;
  color: #5082a4;
  font-size: 11px;
  background: rgba(255, 255, 255, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.66);
}

.note-row strong {
  display: block;
  font-size: 9.5px;
  font-weight: 650;
  color: #476982;
}

.note-row span {
  display: block;
  margin-top: 2px;
  font-size: 8.5px;
  line-height: 1.5;
  color: #8a9eaf;
}

.panel-foot {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 22px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 7px;
  letter-spacing: 0.13em;
  color: #93a7b7;
}

.panel-foot span:first-child {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.panel-foot i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #27c99a;
  box-shadow: 0 0 7px rgba(39, 201, 154, 0.7);
}

.foot-sep {
  width: 1px;
  height: 8px;
  background: rgba(95, 134, 165, 0.24);
}

.login-copyright {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-family: "Cascadia Code", Consolas, monospace;
  font-size: 7px;
  letter-spacing: 0.12em;
  color: #8ba0b1;
}

.copyright-sep {
  width: 1px;
  height: 8px;
  background: rgba(97, 137, 168, 0.28);
}

.error-pop-enter-active,
.error-pop-leave-active {
  transition: opacity 0.25s ease, transform 0.35s var(--spd-ease-spring);
}

.error-pop-enter-from,
.error-pop-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}

@keyframes stage-in {
  from { opacity: 0; transform: translateY(26px) scale(0.98); filter: blur(8px); }
  to { opacity: 1; transform: none; filter: blur(0); }
}

@keyframes panel-in {
  from { opacity: 0; transform: translateY(30px) scale(0.975); filter: blur(8px); }
  to { opacity: 1; transform: none; filter: blur(0); }
}

@media (max-width: 1120px) {
  .login-shell {
    grid-template-columns: 1fr;
    width: min(560px, 100%);
    min-height: 0;
  }
  .login-stage {
    display: none;
  }
  .mobile-brand {
    display: flex;
  }
  .access-mark {
    margin-top: 22px;
  }
}

@media (max-width: 560px) {
  .login-page {
    padding: 12px;
    justify-content: flex-start;
    gap: 12px;
  }
  .access-panel {
    padding: 24px 20px;
    border-radius: 28px;
  }
  .access-mark {
    margin-top: 28px;
  }
  .panel-head h2 {
    font-size: 25px;
  }
  .login-copyright {
    flex-direction: column;
    gap: 4px;
  }
  .copyright-sep {
    display: none;
  }
}

@media (max-height: 800px) and (min-width: 1121px) {
  .login-shell {
    min-height: calc(100dvh - 54px);
  }
  .stage-kicker {
    margin-top: 34px;
  }
  .stage-copy h1 {
    font-size: clamp(34px, 3.6vw, 47px);
  }
  .stage-copy p {
    font-size: 11px;
    line-height: 1.8;
  }
  .stage-metrics {
    margin-top: 20px;
  }
  .stage-scene {
    width: 560px;
    height: 430px;
    right: -34px;
    bottom: -50px;
  }
  .access-mark {
    margin-top: 26px;
  }
  .panel-head h2 {
    font-size: 25px;
  }
  .login-form {
    margin-top: 22px;
  }
  .security-notes {
    margin-top: 16px;
    padding-top: 14px;
  }
}
</style>
