# SPD 云枢 · 医院科室耗材二级库管理系统

课程：《软件工程综合实训 I（Web 应用开发方向）》 · 选题 **T20 医院科室耗材 SPD 二级库管理系统**
行业方向：医疗供应链／院内物流 · 难度档：A · 核心难点：定数补货与一物一码

本仓库是 T20 选题的**前端可运行应用**：Vue 3 + Vite + Element Plus + Pinia + ECharts，
数据层为本地 mock 运行数据，接口层已按 REST 语义封装在 `src/api/index.js`，
后续接入真实后端时只需替换该文件，页面与 store 逻辑无需改动。

### 空间化视觉与交互

- **具象 3D 场景**：`SupplyScene.vue` 使用 CSS 3D 视角构建医院供应链空间模型——中心库塔体、科室节点立方体、透视地面网格、流动光点与悬浮 HUD，并支持鼠标视差旋转。
- **非模板化外壳**：左侧改为图标式悬浮 Dock（悬停展开完整导航），顶部为极简命令栏；页面切换、Dock 展开与卡片 hover 均使用带轻微过冲的弹簧缓动。
- **空间化看板**：暗色 3D Hero 承载供应链空间态势，数据指标改为连续 Telemetry 仪表带，图表与效期雷达采用非对称 Bento 网格，替代传统卡片阵列。
- **弹簧滑动组件**：`SpringSlider.vue` 为补货参数页提供可拖拽的自定义滑块，包含数值吸附、释放回弹、拖拽放大、轨道流光与键盘无障碍操作（方向键 / PageUp / PageDown / Home / End）。
- **界面语义去演示化**：登录、导航、页头与业务说明统一为院内生产系统口径，移除快速演示账号面板、演示数据标记与测试按钮。
- **流体云与 3D 地面**：`FluidBackdrop.vue` 在原有流体玻璃环境上叠加透视网格地面与悬浮玻璃碎片，随鼠标产生视差。
- **图表玻璃主题**：`EChart.vue` 注册 `spd-cloud` 主题，图表透明背景、渐变面积、玻璃 tooltip 与统一医疗蓝绿色板。

> 视觉层仅使用 CSS 与原生浏览器 API，不引入额外 UI 依赖；建议使用较新的 Chrome / Edge 以获得完整的 `backdrop-filter` 和 `color-mix` 效果。

### 界面预览

![SPD 云枢空间登录页](docs/preview-login.jpg)

![3D 空间供应链运行看板](docs/preview-dashboard.jpg)

![定数补货与弹簧滑块](docs/preview-replenishment.jpg)


---

## 一、快速开始

```bash
npm install        # 安装依赖
npm run dev        # 本地开发，默认 http://127.0.0.1:5173
npm run build      # 生产构建，输出 dist/
npm run preview    # 预览构建产物
npm run test       # 核心规则单元测试（vitest）
```

环境：Node 18+（已在 Node 24 上验证）。

### 预置账号（口令统一为 `spd2026`）

| 账号 | 姓名 | 角色 | 可访问模块 |
| --- | --- | --- | --- |
| admin | 王主管 | 中心库管理员 | 全部 8 个模块 |
| keeper | 李库管 | 中心库库管 | 看板／档案定数／申领配送／补货／效期／成本 |
| nurse | 张护士长 | 科室护士长（心血管内科） | 看板／档案定数／申领配送／追溯／效期／成本（仅本科室数据） |
| doctor | 陈术者 | 手术使用登记（骨科） | 仅一物一码追溯 |
| auditor | 刘审计 | 合规审计 | 看板／追溯／效期／成本／权限日志（只读） |

---

## 二、T20 核心功能对照

| 题库要求 | 本系统实现位置 |
| --- | --- |
| （1）耗材档案与定数（科室定数、补货点） | `views/MaterialArchive.vue` + `stores/spd.js` 的 `updatePolicy` |
| （2）科室申领与中心库配送（扫码出入） | `views/Requisition.vue`：申领→审核→出库配送→扫码入库/出库，台账 `ledger` |
| （3）定数补货自动建议（低于补货点触发） | `utils/replenishment.js` + `views/Replenishment.vue` |
| （4）高值耗材一物一码与使用登记（患者—术式—批号） | `views/Trace.vue`：码列表、追溯链路、使用登记、批次反查 |
| （5）效期管理与近效期预警（提前 90／30 天） | `views/Expiry.vue` + `stores/spd.js` 的 `expiryRows` |
| （6）消耗结算与科室成本报表 | `views/CostReport.vue`：科室维度、分类维度、高值占比、断货/积压双指标 |

通用要求落实：登录鉴权与角色权限矩阵（`stores/auth.js` + `views/SystemConsole.vue`）、
越权用例 ≥4 条、分层目录（api / stores / utils / views / components）、
核心规则单元测试（`utils/replenishment.test.js`）、脱敏数据与 NOTICE 开源许可声明。

---

## 三、定数补货算法口径（可解释）

```text
日均消耗 v      = 近 windowDays 天科室出库量 ÷ windowDays
补货点 ROP      = v × (配送周期 leadTime + 安全天数 safetyDays)
目标库存 target = max(定数 maxQty, v × (leadTime + safetyDays + 2))
建议补货量      = 若 (现存 + 在途) ≤ ROP 则 target − (现存 + 在途)，否则 0
```

策略评估采用**双指标**：断货次数（模拟期缺货天数）与平均积压金额（超出目标库存部分的均值金额），
通过 `compareStrategies` 对多组参数（配送周期／安全天数／统计窗口）横向对比并给出取舍结论。

补货建议**回测准确率**：以最近 7 天实际日均消耗外推 `leadTime + safetyDays` 的需求，与算法建议逐条比对，
准确率 =（应补且建议补 + 不应补且未建议）÷ 全部定数；默认参数下运行数据约 **98%**，满足 T20 的 ≥90% 判据。
页面会同时展示命中、正确不补、误报与漏报条数，避免只给一个不可解释的百分比。

模拟方法：以历史消耗速率 × 确定性随机数（可复现）向前模拟 `horizonDays` 天，
补货到货按配送周期延迟入队，统计缺货与积压；相同入参结果完全一致，便于答辩复现。

---

## 四、目录结构

```text
src/
├─ api/index.js            # 接口层（当前 mock，可整体替换为真实 HTTP）
├─ mock/
│  ├─ seed.js              # 确定性伪随机与弱哈希
│  └─ db.js                # 运行数据生成：32 科室 / 300 品规 / 90 天消耗历史 / 批次 / 码 / 申领单 / 台账
├─ stores/
│  ├─ auth.js              # 登录、角色、权限矩阵
│  └─ spd.js               # 业务数据、指标计算、业务动作、操作日志
├─ utils/
│  ├─ replenishment.js     # 定数补货核心算法（纯函数，可单测）
│  ├─ replenishment.test.js# 核心规则单元测试
│  └─ format.js
├─ components/
│  ├─ EChart.vue           # ECharts 封装（spd-cloud 玻璃主题）
│  ├─ FluidBackdrop.vue    # 流体云背景（光晕 / 云团 / 视差 / 噪点）
│  └─ SpringSlider.vue     # 弹簧滑动组件（吸附 / 回弹 / 键盘操作）
├─ layout/AppLayout.vue    # 玻璃侧边导航 + 顶栏 + 弹簧页面切换
├─ router/index.js         # 路由与角色守卫
├─ styles/main.css         # Cloud Glass 设计系统与 Element Plus 主题覆盖
└─ views/                  # 8 个业务视图 + 玻璃登录页
```

---

## 五、工程规范与后续对接

- Git 规范：主干 `main` 保持可运行，功能在 `feature/*` 分支开发，提交信息采用
  `feat(scope): 摘要` / `fix(scope): 摘要` 格式；提交前需通过 `npm run test` 与 `npm run build`。
- 单元测试：`npm run test` 覆盖补货点、建议补货量、模拟可复现性等核心规则。
- 运行基线可恢复：登录后右上角「恢复运行基线」。
- 接入真实后端的改造点：`src/api/index.js`（返回 Promise，替换为 axios 调用即可），
  `stores/spd.js` 中的 action 保持签名不变即可继续使用。
- 五件套交付物（需求规格说明书、设计说明书、原型与仓库、测试用例与缺陷记录、研究报告）
  需由小组另行编写，本仓库提供原型与算法实现支撑。
