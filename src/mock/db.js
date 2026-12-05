import { mulberry32, pick, shuffle, intBetween } from './seed.js'

export const HISTORY_DAYS = 90

export const DEPARTMENTS = [
  ['KC01', '心血管内科', '内科楼 3F', '三级'],
  ['KC02', '神经内科', '内科楼 4F', '三级'],
  ['KC03', '呼吸与危重症医学科', '内科楼 5F', '三级'],
  ['KC04', '消化内科', '内科楼 5F', '三级'],
  ['KC05', '内分泌科', '内科楼 2F', '二级'],
  ['KC06', '肾内科', '内科楼 2F', '二级'],
  ['KC07', '血液内科', '内科楼 6F', '三级'],
  ['KC08', '风湿免疫科', '内科楼 6F', '二级'],
  ['KC09', '骨科', '外科楼 3F', '三级'],
  ['KC10', '普通外科', '外科楼 2F', '三级'],
  ['KC11', '神经外科', '外科楼 4F', '三级'],
  ['KC12', '泌尿外科', '外科楼 4F', '二级'],
  ['KC13', '胸外科', '外科楼 5F', '三级'],
  ['KC14', '心脏大血管外科', '外科楼 6F', '三级'],
  ['KC15', '妇产科', '妇儿楼 3F', '三级'],
  ['KC16', '儿科', '妇儿楼 2F', '二级'],
  ['KC17', '眼科', '门诊楼 4F', '二级'],
  ['KC18', '耳鼻咽喉科', '门诊楼 3F', '二级'],
  ['KC19', '口腔科', '门诊楼 2F', '二级'],
  ['KC20', '皮肤科', '门诊楼 2F', '一级'],
  ['KC21', '肿瘤内科', '内科楼 7F', '三级'],
  ['KC22', '肿瘤放疗科', '内科楼 7F', '二级'],
  ['KC23', '急诊科', '急诊楼 1F', '三级'],
  ['KC24', '重症医学科 ICU', '外科楼 1F', '三级'],
  ['KC25', '手术室', '手术楼 2F', '三级'],
  ['KC26', '麻醉科', '手术楼 2F', '三级'],
  ['KC27', '介入放射科', '门诊楼 5F', '二级'],
  ['KC28', '医学检验科', '医技楼 3F', '二级'],
  ['KC29', '输血科', '医技楼 2F', '二级'],
  ['KC30', '血液透析室', '内科楼 8F', '二级'],
  ['KC31', '康复医学科', '医联楼 2F', '一级'],
  ['KC32', '消毒供应中心', '后勤楼 1F', '二级']
].map((d) => ({ id: d[0], name: d[1], ward: d[2], level: d[3] }))

const FAMILIES = [
  { category: '心血管耗材', high: true, items: ['冠脉药物洗脱支架', '球囊扩张导管', '导引导管', '药物球囊', '瓣膜置换系统', '封堵器', '起搏电极导线', '血管内支架'] },
  { category: '骨科耗材', high: true, items: ['锁定接骨板', '空心可吸收螺钉', '人工髋关节系统', '人工膝关节系统', '椎间融合器', '骨水泥', '外固定支架', '人工椎间盘'] },
  { category: '神经外科耗材', high: true, items: ['硬脑膜补片', '颅骨修补材料', '动脉瘤夹', '神经介入微导管', '栓塞弹簧圈', '颅内支架'] },
  { category: '普外耗材', high: false, items: ['中心静脉导管', '一次性负压引流球', '缝合线', '一次性使用无菌手套', '腹带', '造口袋'] },
  { category: '一次性无菌', high: false, items: ['一次性使用注射器', '输液器', '留置针', '一次性吸痰管', '导尿管', '呼吸机管路', '采血针', '真空采血管', '微量泵延长管'] },
  { category: '护理耗材', high: false, items: ['医用纱布块', '医用棉签', '酒精棉片', '医用胶带', '一次性使用护理垫', '医用防护口罩', '一次性鞋套'] },
  { category: '敷料类', high: false, items: ['银离子敷料', '聚氨酯泡沫敷料', '凡士林纱布', '藻酸盐敷料', '水胶体敷贴'] },
  { category: '检验试剂', high: false, items: ['血细胞分析试剂', '生化分析试剂', '凝血分析试剂', '尿液分析试纸', '心肌酶检测试剂', '降钙素原检测试剂'] },
  { category: '口腔器械', high: false, items: ['牙科手机', '根管锉', '光固化复合树脂', '口腔黏膜修复膜', '一次性口腔器械盒'] },
  { category: '眼科耗材', high: false, items: ['人工晶体', '眼科手术刀片', '眼用黏弹剂', '玻璃体切割耗材'] },
  { category: '消毒类', high: false, items: ['75%乙醇消毒液', '含氯消毒剂', '过氧化氢消毒液', '医用洗手液'] },
  { category: '妇儿耗材', high: false, items: ['宫内节育器', '阴道填塞材料', '新生儿一次性床垫', '小儿雾化面罩'] }
]

const BRANDS = ['威高', '迈瑞', '强生', '美敦力', '康德莱', 'BD', '贝朗', '泰尔茂', '维力', '山东威高血净']
const SPECS = ['规格 10ml', '规格 20ml', '规格 30ml', '规格 50ml', '型号 A', '型号 B', '型号 C', '规格 8Fr', '规格 12Fr', '规格 16Fr']
const UNITS = ['盒', '包', '支', '套', '瓶', '袋', '件', '台']
const SUPPLIERS = ['国药控股股份有限公司', '华润医药商业集团', '上药控股有限公司', '九州通医药集团', '省立医药物流']

export function buildDb(seed = 20261111) {
  const rnd = mulberry32(seed)

  // 1. 耗材档案：300 个品规
  const materials = []
  let mid = 0
  for (const fam of FAMILIES) {
    for (const base of fam.items) {
      const variantCount = Math.max(1, Math.round(300 / (FAMILIES.length * 6)))
      for (let v = 0; v < variantCount; v++) {
        mid += 1
        if (materials.length >= 300) break
        const price = fam.high
          ? intBetween(rnd, 2800, 68000)
          : fam.category === '检验试剂'
            ? intBetween(rnd, 120, 2600)
            : intBetween(rnd, 3, 260)
        materials.push({
          id: 'M' + String(mid).padStart(4, '0'),
          code: 'HLC' + String(mid).padStart(4, '0'),
          name: base + ' ' + (fam.high ? SPECS[intBetween(rnd, 0, 5)] : SPECS[intBetween(rnd, 0, 9)]),
          spec: SPECS[intBetween(rnd, 0, 9)],
          unit: UNITS[intBetween(rnd, 0, 7)],
          category: fam.category,
          highValue: price >= 2000,
          price,
          supplier: pick(rnd, SUPPLIERS),
          manufacturer: pick(rnd, BRANDS),
          shelfLifeMonths: pick(rnd, [12, 18, 24, 36, 60]),
          regNo: '国械注准' + String(intBetween(rnd, 20160000, 20269999)) + ' ' + pick(rnd, ['Ⅰ', 'Ⅱ', 'Ⅲ'])
        })
      }
    }
  }
  while (materials.length < 300) {
    mid += 1
    materials.push({
      id: 'M' + String(mid).padStart(4, '0'),
      code: 'HLC' + String(mid).padStart(4, '0'),
      name: '一次性使用' + FAMILIES[4].items[intBetween(rnd, 0, 8)] + ' ' + SPECS[intBetween(rnd, 0, 9)],
      spec: SPECS[intBetween(rnd, 0, 9)],
      unit: UNITS[intBetween(rnd, 0, 7)],
      category: '一次性无菌',
      highValue: false,
      price: intBetween(rnd, 5, 180),
      supplier: pick(rnd, SUPPLIERS),
      manufacturer: pick(rnd, BRANDS),
      shelfLifeMonths: pick(rnd, [12, 24, 36]),
      regNo: '国械注准' + String(intBetween(rnd, 20160000, 20269999)) + ' Ⅰ'
    })
  }

  // 2. 科室定数与 90 天消耗历史（含补货在途、断货事件）
  const policies = []
  const consumption = []
  const dayMs = 86400000
  const today = new Date('2026-12-05T00:00:00')
  const order = shuffle(rnd, materials)
  let cursor = 0
  for (let di = 0; di < DEPARTMENTS.length; di++) {
    const dept = DEPARTMENTS[di]
    const count = 26 + (di % 8)
    for (let k = 0; k < count; k++) {
      const material = order[cursor % order.length]
      cursor += 1
      const pid = 'P-' + dept.id + '-' + material.id
      const maxQty = material.highValue ? intBetween(rnd, 3, 8) : material.price >= 200 ? intBetween(rnd, 8, 30) : intBetween(rnd, 30, 120)
      const reorderPoint = Math.max(1, Math.round(maxQty * (0.28 + rnd() * 0.18)))
      const leadTime = intBetween(rnd, 1, 3)
      const v = maxQty / (8 + rnd() * 16)
      let stock = maxQty
      const pipeline = []
      const series = []
      let stockoutTimes = 0
      let totalOut = 0
      for (let day = 0; day < HISTORY_DAYS; day++) {
        const arrivals = pipeline.filter((p) => p.day === day).reduce((s, p) => s + p.qty, 0)
        for (let i = pipeline.length - 1; i >= 0; i--) {
          if (pipeline[i].day <= day) pipeline.splice(i, 1)
        }
        const available = stock + arrivals
        const weekday = new Date(today.getTime() - (HISTORY_DAYS - 1 - day) * dayMs).getDay()
        const factor = weekday === 0 || weekday === 6 ? 0.72 : weekday >= 1 && weekday <= 5 ? 1.08 : 1
        let demand = Math.round(v * factor * (0.7 + rnd() * 0.7))
        if (demand < 0) demand = 0
        const served = Math.min(demand, available)
        if (served < demand) stockoutTimes += 1
        stock = available - served
        totalOut += served
        // 触发补货后按定数整批补足，同一时刻只允许存在一单在途
        if (stock <= reorderPoint && pipeline.length === 0) {
          pipeline.push({ day: day + leadTime, qty: maxQty })
        }
        series.push(served)
      }
      // 场景化：约 18% 处于低库存待补货状态、约 12% 处于积压状态，便于演示断货与积压双指标
      const sceneRoll = rnd()
      const scene = sceneRoll < 0.18 ? '低库存待补货' : sceneRoll < 0.3 ? '库存积压' : '正常'
      if (scene === '低库存待补货') {
        stock = Math.max(0, Math.round(reorderPoint * (0.15 + rnd() * 0.55)))
        stockoutTimes += intBetween(rnd, 1, 4)
        pipeline.length = 0
      } else if (scene === '库存积压') {
        stock = Math.round(maxQty * (1.6 + rnd() * 0.8))
        pipeline.length = 0
      }
      policies.push({
        id: pid,
        deptId: dept.id,
        deptName: dept.name,
        materialId: material.id,
        materialName: material.name,
        code: material.code,
        unit: material.unit,
        price: material.price,
        highValue: material.highValue,
        category: material.category,
        maxQty,
        reorderPoint,
        leadTime,
        currentQty: Math.max(0, stock),
        onWayQty: pipeline.reduce((s, p) => s + p.qty, 0),
        scene: scene,
        lastUpdated: new Date(today.getTime() - intBetween(rnd, 0, 12) * dayMs).toISOString().slice(0, 10),
        historyStockoutTimes: stockoutTimes
      })
      consumption.push({ policyId: pid, deptId: dept.id, materialId: material.id, series })
    }
  }

  // 3. 批次与效期（含 90/30 天预警样本与已过期样本）
  const lots = []
  const lotSeq = { v: 0 }
  for (const p of policies) {
    const mat = materials.find((m) => m.id === p.materialId)
    lotSeq.v += 1
    const normalDays = mat.shelfLifeMonths * 30
    const nearDays = intBetween(rnd, 5, 88)
    const expiredDays = -intBetween(rnd, 1, 40)
    const parts = [
      { ratio: 0.6, days: normalDays, overdue: false },
      { ratio: 0.3, days: nearDays, overdue: false },
      { ratio: 0.1, days: expiredDays, overdue: true }
    ]
    for (const part of parts) {
      const qty = Math.max(1, Math.round(p.currentQty * part.ratio))
      lots.push({
        id: 'L' + String(lotSeq.v).padStart(5, '0'),
        materialId: p.materialId,
        materialName: p.materialName,
        deptId: p.deptId,
        deptName: p.deptName,
        batchNo: 'B' + String(intBetween(rnd, 202601, 202612)) + String(intBetween(rnd, 1000, 9999)),
        qty,
        unit: p.unit,
        price: p.price,
        expiry: new Date(today.getTime() + part.days * dayMs).toISOString().slice(0, 10),
        location: '科室二级库',
        producedAt: new Date(today.getTime() - (normalDays - part.days) * dayMs).toISOString().slice(0, 10),
        overdue: part.overdue
      })
    }
  }

  // 4. 高值耗材一物一码
  const codes = []
  const codeSeq = { v: 0 }
  for (const p of policies.filter((x) => x.highValue).slice(0, 140)) {
    const count = intBetween(rnd, 1, 3)
    for (let i = 0; i < count; i++) {
      codeSeq.v += 1
      const used = rnd() < 0.55
      codes.push({
        code: 'SPD' + String(20260000 + codeSeq.v) + String(intBetween(rnd, 100000, 999999)),
        materialId: p.materialId,
        materialName: p.materialName,
        deptId: p.deptId,
        deptName: p.deptName,
        batchNo: 'B' + String(intBetween(rnd, 202601, 202612)) + String(intBetween(rnd, 1000, 9999)),
        expiry: new Date(today.getTime() + intBetween(rnd, -20, 400) * dayMs).toISOString().slice(0, 10),
        price: p.price,
        status: used ? '已使用' : rnd() < 0.3 ? '已出库' : '在库',
        usedAt: used ? new Date(today.getTime() - intBetween(rnd, 1, 60) * dayMs).toISOString().slice(0, 10) : null
      })
    }
  }

  // 5. 使用登记（患者脱敏）
  const usages = []
  const usageSeq = { v: 0 }
  const surgeries = ['冠状动脉旁路移植术', '全髋关节置换术', '腹腔镜胆囊切除术', '剖宫产术', '经皮肾镜取石术', '甲状腺全切术', '开颅血肿清除术', '白内障超声乳化术', '胸腔镜肺叶切除术', '膝关节镜下半月板成形术']
  const surnames = ['张', '王', '李', '陈', '刘', '赵', '黄', '周']
  for (const c of codes.filter((x) => x.status === '已使用').slice(0, 80)) {
    usageSeq.v += 1
    const name = surnames[intBetween(rnd, 0, 7)] + '**'
    usages.push({
      id: 'U' + String(usageSeq.v).padStart(5, '0'),
      code: c.code,
      materialId: c.materialId,
      materialName: c.materialName,
      batchNo: c.batchNo,
      deptId: c.deptId,
      deptName: c.deptName,
      patientName: name,
      patientNo: 'P' + String(intBetween(rnd, 100000, 999999)),
      surgery: surgeries[intBetween(rnd, 0, surgeries.length - 1)],
      usedAt: c.usedAt,
      operator: '术者登记 ' + pick(rnd, ['王', '李', '张', '陈']) + '医师'
    })
  }

  // 6. 申领单与配送单
  const requisitions = []
  const statuses = ['待审核', '已审核', '配送中', '已签收', '已驳回']
  for (let i = 1; i <= 46; i++) {
    const dept = DEPARTMENTS[intBetween(rnd, 0, 31)]
    const deptPolicies = policies.filter((p) => p.deptId === dept.id)
    const itemCount = intBetween(rnd, 1, 4)
    const items = []
    for (let k = 0; k < itemCount; k++) {
      const p = deptPolicies[intBetween(rnd, 0, deptPolicies.length - 1)]
      if (!p || items.some((it) => it.materialId === p.materialId)) continue
      items.push({
        materialId: p.materialId,
        materialName: p.materialName,
        code: p.code,
        unit: p.unit,
        price: p.price,
        qty: intBetween(rnd, 1, 12),
        receivedQty: 0
      })
    }
    const status = statuses[intBetween(rnd, 0, 4)]
    if (status === '已签收') items.forEach((it) => (it.receivedQty = it.qty))
    if (status === '配送中') items.forEach((it) => (it.receivedQty = Math.round(it.qty * 0.5)))
    requisitions.push({
      id: 'RQ' + String(20260000 + i),
      deptId: dept.id,
      deptName: dept.name,
      status,
      createdAt: new Date(today.getTime() - intBetween(rnd, 0, 30) * dayMs).toISOString().slice(0, 10),
      applicant: pick(rnd, ['护士长 张', '护士长 李', '护士长 王', '器械管理员 陈']),
      deliveryType: pick(rnd, ['中心库配送', '院内物流转运', '紧急直送']),
      warehouseKeeper: pick(rnd, ['李库管', '赵库管', '周库管']),
      remark: status === '已驳回' ? '定数不足，超出科室定数' : '',
      items
    })
  }

  // 7. 扫码出入库台账（近 20 天）
  const ledger = []
  const ledgerSeq = { v: 0 }
  for (let day = 19; day >= 0; day--) {
    const picks = policies.slice(0, policies.length)
    const n = 26
    for (let k = 0; k < n; k++) {
      const p = picks[intBetween(rnd, 0, picks.length - 1)]
      const type = rnd() < 0.42 ? 'in' : 'out'
      ledgerSeq.v += 1
      ledger.push({
        id: 'LG' + String(ledgerSeq.v).padStart(6, '0'),
        ts: new Date(today.getTime() - day * dayMs + intBetween(rnd, 8, 19) * 3600000).toISOString(),
        type,
        deptId: p.deptId,
        deptName: p.deptName,
        materialId: p.materialId,
        materialName: p.materialName,
        code: p.code,
        unit: p.unit,
        price: p.price,
        qty: type === 'in' ? p.maxQty : intBetween(rnd, 1, 4),
        way: '扫码',
        operator: type === 'in' ? pick(rnd, ['李库管', '赵库管']) : pick(rnd, ['张护士长', '王护士长', '陈护士长']),
        batchNo: 'B' + String(intBetween(rnd, 202601, 202612)) + String(intBetween(rnd, 1000, 9999)),
        remark: type === 'in' ? '中心库配送入库' : '科室扫码领用'
      })
    }
  }
  ledger.sort((a, b) => (a.ts < b.ts ? 1 : -1))

  // 8. 用户与角色
  const users = [
    { id: 'U01', username: 'admin', name: '王主管', role: 'admin', roleName: '中心库管理员', deptId: null, deptName: '中心库', password: 'demo$' + 'spd2026' },
    { id: 'U02', username: 'keeper', name: '李库管', role: 'keeper', roleName: '中心库库管', deptId: null, deptName: '中心库', password: 'demo$' + 'spd2026' },
    { id: 'U03', username: 'nurse', name: '张护士长', role: 'nurse', roleName: '科室护士长', deptId: 'KC01', deptName: '心血管内科', password: 'demo$' + 'spd2026' },
    { id: 'U04', username: 'doctor', name: '陈术者', role: 'doctor', roleName: '手术使用登记', deptId: 'KC09', deptName: '骨科', password: 'demo$' + 'spd2026' },
    { id: 'U05', username: 'auditor', name: '刘审计', role: 'auditor', roleName: '合规审计', deptId: null, deptName: '院感/质控', password: 'demo$' + 'spd2026' }
  ]

  return {
    generatedAt: today.toISOString(),
    departments: DEPARTMENTS,
    materials,
    policies,
    consumption,
    lots,
    codes,
    usages,
    requisitions,
    ledger,
    users
  }
}
