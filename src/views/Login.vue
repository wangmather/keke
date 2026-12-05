<template>
  <div class="login-page">
    <div class="login-shell">
      <section class="login-story">
        <div class="story-brand">
          <div class="story-logo">
            <span class="logo-cross"><i></i><i></i></span>
            <span class="logo-pulse"></span>
          </div>
          <div>
            <div class="story-logo-title">SPD <span>云枢</span></div>
            <div class="story-logo-sub">HOSPITAL SUPPLY CLOUD</div>
          </div>
        </div>

        <div class="story-copy">
          <div class="story-eyebrow">
            <span class="status-dot"></span>
            <span>MEDICAL SUPPLY CHAIN · 院内物流数字中枢</span>
          </div>
          <h1>
            让每一件耗材<br />
            <span class="gradient-text">准时、可溯、可控。</span>
          </h1>
          <p>
            面向三甲医院科室二级库的耗材 SPD 管理平台。以定数补货算法平衡断货与积压，
            以“一物一码”贯穿中心库、配送、科室与患者，构建可解释、可审计的院内供应链。
          </p>
        </div>

        <div class="story-metrics">
          <div class="story-metric">
            <strong class="display">32</strong>
            <span>科室二级库</span>
          </div>
          <div class="story-metric">
            <strong class="display">300</strong>
            <span>耗材品规</span>
          </div>
          <div class="story-metric">
            <strong class="display">90<span>天</span></strong>
            <span>消耗模拟</span>
          </div>
        </div>

        <div class="story-visual" aria-hidden="true">
          <div class="orbit orbit-one"></div>
          <div class="orbit orbit-two"></div>
          <div class="orbit orbit-three"></div>
          <div class="core">
            <div class="core-glow"></div>
            <div class="core-cross"><i></i><i></i></div>
          </div>
          <span class="orbit-dot dot-a"></span>
          <span class="orbit-dot dot-b"></span>
          <span class="orbit-dot dot-c"></span>
        </div>

        <div class="story-note">
          <el-icon><Lock /></el-icon>
          <span>本地演示环境 · 全部数据为构造脱敏数据，不接入真实患者信息</span>
        </div>
      </section>

      <section class="login-panel">
        <div class="panel-shine" aria-hidden="true"></div>

        <header class="panel-head">
          <div class="panel-kicker">WELCOME BACK</div>
          <h2>登录工作台</h2>
          <p>T20 · 医院科室耗材 SPD 二级库管理系统</p>
        </header>

        <el-form :model="form" class="login-form" @submit.prevent="onSubmit">
          <label class="field-label" for="username">账号</label>
          <el-form-item>
            <el-input
              id="username"
              v-model="form.username"
              placeholder="请输入演示账号"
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
              placeholder="请输入访问口令"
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
            <span>进入云端工作台</span>
            <el-icon v-if="!auth.loading"><Right /></el-icon>
          </el-button>
        </el-form>

        <div class="demo-head">
          <span>演示身份快速切换</span>
          <span class="demo-hint">口令统一 spd2026</span>
        </div>

        <div class="account-grid">
          <button
            v-for="a in accounts"
            :key="a.username"
            type="button"
            class="account-pill"
            :class="{ active: form.username === a.username }"
            @click="fillAccount(a.username)"
          >
            <span class="account-avatar">{{ a.name.slice(-2) }}</span>
            <span class="account-copy">
              <strong>{{ a.name }}</strong>
              <em>{{ a.roleName }}</em>
            </span>
            <span class="account-user mono">{{ a.username }}</span>
          </button>
        </div>

        <footer class="panel-foot">
          <span>数据留在本地浏览器</span>
          <span class="dot-sep"></span>
          <span>v0.2 Cloud Glass</span>
        </footer>
      </section>
    </div>

    <footer class="login-copyright">
      <span>软件工程综合实训 I · Web 应用开发方向</span>
      <span class="copyright-sep"></span>
      <span>选题 T20 · 医疗供应链 / 院内物流</span>
    </footer>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Right, WarningFilled } from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const error = ref('')

const accounts = [
  { username: 'admin', name: '王主管', roleName: '中心库管理员' },
  { username: 'keeper', name: '李库管', roleName: '中心库库管' },
  { username: 'nurse', name: '张护士长', roleName: '科室护士长' },
  { username: 'doctor', name: '陈术者', roleName: '手术使用登记' },
  { username: 'auditor', name: '刘审计', roleName: '合规审计' }
]

const form = reactive({ username: 'admin', password: 'spd2026' })

function fillAccount(username) {
  form.username = username
  form.password = 'spd2026'
  error.value = ''
}

async function onSubmit() {
  if (auth.loading) return
  error.value = ''
  if (!form.username.trim() || !form.password) {
    error.value = '请输入账号与访问口令'
    return
  }
  try {
    const user = await auth.login(form.username.trim(), form.password)
    ElMessage.success('欢迎回来，' + user.name)
    router.push(route.query.redirect || '/dashboard')
  } catch (e) {
    error.value = e.message || '登录失败'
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
  gap: 20px;
  padding: 30px clamp(20px, 5vw, 72px) 22px;
}

.login-shell {
  width: min(1220px, 100%);
  min-height: min(690px, calc(100dvh - 116px));
  display: grid;
  grid-template-columns: minmax(0, 1.16fr) minmax(380px, 0.84fr);
  gap: 18px;
  align-items: stretch;
}

/* --------------------------------------------------------------------------
   Story side
   -------------------------------------------------------------------------- */

.login-story {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: clamp(28px, 4vw, 52px);
  border-radius: 38px;
  overflow: hidden;
  background:
    linear-gradient(150deg, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0.16) 48%, rgba(255, 255, 255, 0.34));
  border: 1px solid rgba(255, 255, 255, 0.66);
  box-shadow:
    0 44px 100px -46px rgba(19, 68, 107, 0.38),
    inset 0 1px 0 rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(24px) saturate(150%);
  -webkit-backdrop-filter: blur(24px) saturate(150%);
  animation: story-in 0.95s var(--spd-ease-spring) both;
}

.login-story::before {
  content: '';
  position: absolute;
  width: 420px;
  height: 420px;
  right: -170px;
  bottom: -180px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(73, 191, 255, 0.24), rgba(128, 115, 255, 0.1) 45%, transparent 70%);
  filter: blur(16px);
  pointer-events: none;
}

.login-story::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(62, 119, 161, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(62, 119, 161, 0.05) 1px, transparent 1px);
  background-size: 58px 58px;
  mask-image: radial-gradient(ellipse 88% 80% at 42% 38%, #000 0%, transparent 76%);
  -webkit-mask-image: radial-gradient(ellipse 88% 80% at 42% 38%, #000 0%, transparent 76%);
  pointer-events: none;
}

.story-brand {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 12px;
}

.story-logo {
  position: relative;
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 16px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0.28));
  border: 1px solid rgba(255, 255, 255, 0.8);
  box-shadow:
    0 12px 26px -12px rgba(28, 101, 155, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(14px);
}

.logo-cross {
  position: relative;
  width: 20px;
  height: 20px;
  filter: drop-shadow(0 3px 6px rgba(22, 105, 190, 0.4));
}

.logo-cross i {
  position: absolute;
  border-radius: 3px;
  background: linear-gradient(135deg, #1d83f5, #2cc6d9);
}

.logo-cross i:first-child {
  width: 20px;
  height: 6px;
  left: 0;
  top: 7px;
}

.logo-cross i:last-child {
  width: 6px;
  height: 20px;
  left: 7px;
  top: 0;
}

.logo-pulse {
  position: absolute;
  right: 8px;
  top: 8px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #31d7a4;
  box-shadow: 0 0 10px rgba(49, 215, 164, 0.9);
}

.story-logo-title {
  font-size: 17px;
  font-weight: 770;
  letter-spacing: 0.03em;
  color: #123754;
}

.story-logo-title span {
  color: #1571d8;
  font-weight: 560;
}

.story-logo-sub {
  margin-top: 3px;
  font-size: 8px;
  font-weight: 650;
  letter-spacing: 0.16em;
  color: #7f9bb0;
}

.story-copy {
  position: relative;
  z-index: 2;
  margin-top: clamp(42px, 7vh, 78px);
  max-width: 620px;
}

.story-eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #64849c;
}

.story-copy h1 {
  margin: 20px 0 0;
  font-size: clamp(38px, 4.25vw, 60px);
  line-height: 1.16;
  letter-spacing: -0.045em;
  font-weight: 800;
  color: #102d47;
  text-wrap: balance;
}

.gradient-text {
  background: linear-gradient(103deg, #0d5bc6 0%, #1789e2 44%, #18b5b5 82%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 2px 2px rgba(255, 255, 255, 0.28));
}

.story-copy p {
  max-width: 540px;
  margin: 22px 0 0;
  font-size: 13px;
  line-height: 1.95;
  color: #557691;
}

.story-metrics {
  position: relative;
  z-index: 2;
  display: flex;
  gap: 11px;
  margin-top: 34px;
  flex-wrap: wrap;
}

.story-metric {
  min-width: 108px;
  padding: 13px 16px 12px;
  border-radius: 17px;
  background: rgba(255, 255, 255, 0.34);
  border: 1px solid rgba(255, 255, 255, 0.62);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.76);
  backdrop-filter: blur(14px);
}

.story-metric strong {
  display: block;
  font-size: 24px;
  font-weight: 720;
  line-height: 1.05;
  color: #123d62;
}

.story-metric strong span {
  margin-left: 2px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  color: #6f8ca2;
}

.story-metric > span {
  display: block;
  margin-top: 5px;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: #7894a9;
}

.story-note {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 30px;
  font-size: 10px;
  color: #7c97ab;
}

.story-note .el-icon {
  font-size: 12px;
  color: #5f8cad;
}

/* Orb visual */
.story-visual {
  position: absolute;
  right: -36px;
  bottom: 22px;
  width: 330px;
  height: 330px;
  opacity: 0.94;
  pointer-events: none;
}

.orbit {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1px solid rgba(58, 144, 208, 0.16);
}

.orbit-one {
  transform: rotateX(66deg) rotateZ(8deg) scale(1);
  animation: orbit-spin 24s linear infinite;
}

.orbit-two {
  inset: 36px;
  border-color: rgba(84, 164, 224, 0.2);
  transform: rotateY(63deg) rotateZ(-12deg);
  animation: orbit-spin-reverse 31s linear infinite;
}

.orbit-three {
  inset: 78px;
  border-style: dashed;
  border-color: rgba(55, 157, 209, 0.28);
  animation: orbit-spin 18s linear infinite;
}

.core {
  position: absolute;
  inset: 100px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(circle at 34% 30%, rgba(255, 255, 255, 0.9), rgba(207, 242, 255, 0.48) 36%, rgba(119, 207, 255, 0.2) 64%, rgba(119, 154, 255, 0.08) 100%);
  border: 1px solid rgba(255, 255, 255, 0.78);
  box-shadow:
    0 20px 60px -24px rgba(31, 127, 206, 0.44),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  animation: core-float 7s ease-in-out infinite;
}

.core-glow {
  position: absolute;
  inset: -22px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(89, 196, 255, 0.3), transparent 68%);
  filter: blur(10px);
}

.core-cross {
  position: relative;
  width: 36px;
  height: 36px;
  filter: drop-shadow(0 3px 8px rgba(22, 105, 190, 0.3));
}

.core-cross i {
  position: absolute;
  border-radius: 5px;
  background: linear-gradient(135deg, rgba(31, 138, 235, 0.9), rgba(45, 200, 197, 0.78));
}

.core-cross i:first-child {
  width: 36px;
  height: 10px;
  top: 13px;
}

.core-cross i:last-child {
  width: 10px;
  height: 36px;
  left: 13px;
}

.orbit-dot {
  position: absolute;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #76dbff;
  box-shadow: 0 0 16px rgba(64, 184, 255, 0.9);
}

.dot-a {
  top: 50px;
  left: 67px;
  animation: dot-glow 4.4s ease-in-out infinite;
}

.dot-b {
  right: 44px;
  top: 146px;
  width: 6px;
  height: 6px;
  background: #a897ff;
  box-shadow: 0 0 14px rgba(168, 151, 255, 0.9);
  animation: dot-glow 5.2s ease-in-out infinite 0.6s;
}

.dot-c {
  left: 118px;
  bottom: 37px;
  width: 5px;
  height: 5px;
  background: #5ee9c2;
  box-shadow: 0 0 12px rgba(94, 233, 194, 0.9);
  animation: dot-glow 4.8s ease-in-out infinite 1.1s;
}

/* --------------------------------------------------------------------------
   Login panel
   -------------------------------------------------------------------------- */

.login-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: clamp(26px, 3.2vw, 42px);
  border-radius: 38px;
  overflow: hidden;
  background:
    linear-gradient(152deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.53) 52%, rgba(247, 253, 255, 0.66) 100%);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow:
    0 46px 100px -42px rgba(15, 63, 103, 0.41),
    0 10px 28px -20px rgba(18, 77, 121, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(32px) saturate(160%);
  -webkit-backdrop-filter: blur(32px) saturate(160%);
  animation: panel-in 1s 0.08s var(--spd-ease-spring) both;
}

.panel-shine {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 40%;
  height: 200%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
  transform: rotate(18deg);
  animation: panel-sheen 9s ease-in-out infinite;
  pointer-events: none;
}

.panel-head {
  position: relative;
  z-index: 1;
}

.panel-kicker {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 8px;
  font-weight: 720;
  letter-spacing: 0.2em;
  color: #2f779f;
  background: rgba(185, 231, 255, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.66);
}

.panel-head h2 {
  margin: 16px 0 0;
  font-size: clamp(26px, 2.2vw, 32px);
  font-weight: 780;
  letter-spacing: -0.035em;
  line-height: 1.2;
  color: #102d47;
}

.panel-head p {
  margin: 8px 0 0;
  font-size: 11.5px;
  line-height: 1.7;
  color: #718ca1;
}

.login-form {
  position: relative;
  z-index: 1;
  margin-top: 30px;
}

.field-label {
  display: block;
  margin: 0 0 7px 2px;
  font-size: 10.5px;
  font-weight: 680;
  letter-spacing: 0.04em;
  color: #607d94;
}

.login-form :deep(.el-form-item) {
  margin-bottom: 17px;
}

.login-form :deep(.el-input__wrapper) {
  min-height: 48px;
  padding: 0 15px;
  border-radius: 15px !important;
  background: rgba(255, 255, 255, 0.55) !important;
  box-shadow:
    0 0 0 1px rgba(54, 106, 150, 0.14) inset,
    0 8px 18px -16px rgba(26, 80, 125, 0.25) !important;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  background: rgba(255, 255, 255, 0.85) !important;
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
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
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

.demo-head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 25px 0 10px;
  font-size: 10px;
  font-weight: 650;
  color: #6b879c;
}

.demo-hint {
  font-size: 9px;
  font-weight: 560;
  color: #8ba1b2;
}

.account-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
}

.account-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 47px;
  padding: 7px 9px;
  border-radius: 13px;
  border: 1px solid rgba(255, 255, 255, 0.58);
  background: rgba(255, 255, 255, 0.3);
  color: #34546d;
  cursor: pointer;
  text-align: left;
  transition:
    background 0.3s ease,
    border-color 0.3s ease,
    transform 0.45s var(--spd-ease-spring),
    box-shadow 0.3s ease;
}

.account-pill:last-child:nth-child(odd) {
  grid-column: span 2;
}

.account-pill:hover {
  background: rgba(255, 255, 255, 0.6);
  transform: translateY(-2px);
  box-shadow: 0 12px 20px -16px rgba(24, 77, 117, 0.3);
}

.account-pill.active {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.78), rgba(231, 247, 255, 0.58));
  border-color: rgba(47, 146, 235, 0.34);
  box-shadow:
    0 0 0 2px rgba(57, 151, 241, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.account-avatar {
  width: 29px;
  height: 29px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 9px;
  font-size: 9.5px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(145deg, #2a80ea, #18b7c4);
  border: 1px solid rgba(255, 255, 255, 0.4);
  box-shadow: 0 5px 12px -6px rgba(24, 116, 229, 0.5);
}

.account-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.15;
}

.account-copy strong {
  font-size: 10.5px;
  font-weight: 680;
  white-space: nowrap;
}

.account-copy em {
  margin-top: 3px;
  font-style: normal;
  font-size: 8.5px;
  color: #8299ab;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.account-user {
  margin-left: auto;
  font-size: 8px;
  color: #91a6b6;
  letter-spacing: 0.02em;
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
  font-size: 8.5px;
  letter-spacing: 0.04em;
  color: #91a7b7;
}

.dot-sep {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #b3c6d5;
}

.login-copyright {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 9.5px;
  letter-spacing: 0.05em;
  color: #849eb2;
}

.copyright-sep {
  width: 1px;
  height: 9px;
  background: rgba(96, 137, 168, 0.3);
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

@keyframes story-in {
  from {
    opacity: 0;
    transform: translateY(26px) scale(0.98);
    filter: blur(8px);
  }
  to {
    opacity: 1;
    transform: none;
    filter: blur(0);
  }
}

@keyframes panel-in {
  from {
    opacity: 0;
    transform: translateY(30px) scale(0.975);
    filter: blur(8px);
  }
  to {
    opacity: 1;
    transform: none;
    filter: blur(0);
  }
}

@keyframes panel-sheen {
  0%, 60% { transform: translateX(-80%) rotate(18deg); opacity: 0; }
  68% { opacity: 0.9; }
  84%, 100% { transform: translateX(420%) rotate(18deg); opacity: 0; }
}

@keyframes orbit-spin {
  to { transform: rotateX(66deg) rotateZ(368deg); }
}

@keyframes orbit-spin-reverse {
  to { transform: rotateY(63deg) rotateZ(-372deg); }
}

@keyframes core-float {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-7px) scale(1.02); }
}

@keyframes dot-glow {
  0%, 100% { opacity: 0.5; transform: scale(0.9); }
  50% { opacity: 1; transform: scale(1.2); }
}

/* --------------------------------------------------------------------------
   Responsive
   -------------------------------------------------------------------------- */

@media (max-width: 1020px) {
  .login-shell {
    grid-template-columns: 1fr;
    width: min(520px, 100%);
    min-height: 0;
  }
  .login-story {
    display: none;
  }
  .login-panel {
    min-height: auto;
  }
}

@media (max-width: 560px) {
  .login-page {
    padding: 14px 12px;
    justify-content: flex-start;
    gap: 14px;
  }
  .login-panel {
    padding: 24px 20px;
    border-radius: 28px;
  }
  .account-grid {
    grid-template-columns: 1fr;
  }
  .account-pill:last-child:nth-child(odd) {
    grid-column: auto;
  }
  .login-copyright {
    flex-direction: column;
    gap: 4px;
  }
  .copyright-sep {
    display: none;
  }
}

@media (max-height: 760px) and (min-width: 1021px) {
  .login-shell {
    min-height: calc(100dvh - 92px);
  }
  .login-story {
    padding: 30px 38px;
  }
  .story-copy {
    margin-top: 34px;
  }
  .story-copy h1 {
    font-size: clamp(36px, 3.6vw, 50px);
  }
  .story-copy p {
    margin-top: 16px;
    line-height: 1.8;
  }
  .story-metrics {
    margin-top: 22px;
  }
  .story-visual {
    width: 270px;
    height: 270px;
    bottom: -8px;
  }
  .core {
    inset: 82px;
  }
  .login-form {
    margin-top: 22px;
  }
  .demo-head {
    margin-top: 18px;
  }
  .panel-foot {
    padding-top: 14px;
  }
}
</style>
