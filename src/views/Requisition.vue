<template>
  <div class="page" v-loading="spd.loading">
    <div class="page-head">
      <div>
        <h2 class="page-title">申领与配送（含扫码出入库）</h2>
        <p class="page-desc">
          {{ scopeRequisitions.length }} 张申领单在「发起 → 审核 → 配送 → 扫码签收」链路中流转，
          台账累计 {{ spd.ledger.length }} 条出入库流水。演示环境以手工录入 UDI／耗材编码与批号模拟扫码枪采集。
        </p>
      </div>
      <div class="toolbar">
        <el-button type="primary" @click="openCreate">新建申领</el-button>
        <el-button type="primary" plain @click="refresh">刷新数据</el-button>
      </div>
    </div>

    <el-alert
      v-if="isNurse"
      type="warning"
      show-icon
      :closable="false"
      class="mb"
      title="当前仅可查看本科室数据"
      :description="'当前登录角色为科室护士长（' + auth.roleName + '），仅可查看 ' + auth.deptName + '（' + auth.deptId + '）的申领单并发起本科室申领。'"
    />
    <el-alert
      type="info"
      show-icon
      :closable="false"
      class="mb"
      title="演示用手工录入模拟扫码"
      description="真实系统由扫码枪读取 UDI／一物一码，本原型以手工录入编码、批号与数量复现扫码作业流程，操作会写入出入库台账与操作日志。"
    />

    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background:#2f8df5"><el-icon><Tickets /></el-icon></div>
        <div>
          <div class="stat-value">{{ scopeRequisitions.length }}</div>
          <div class="stat-label">申领单总数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#e49a23"><el-icon><Clock /></el-icon></div>
        <div>
          <div class="stat-value">{{ countByStatus('待审核') }}</div>
          <div class="stat-label">待审核申领单</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#12a77a"><el-icon><Van /></el-icon></div>
        <div>
          <div class="stat-value">{{ countByStatus('配送中') }}</div>
          <div class="stat-label">配送中待扫码入库</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#7a6cf0"><el-icon><List /></el-icon></div>
        <div>
          <div class="stat-value">{{ spd.ledger.length }}</div>
          <div class="stat-label">出入库台账流水</div>
        </div>
      </div>
    </div>

    <el-tabs v-model="tab" class="card tabs">
      <el-tab-pane label="申领单列表" name="list">
        <el-form :inline="true" class="filter-form">
          <el-form-item label="科室">
            <el-select v-model="reqQuery.deptId" placeholder="全部科室" clearable style="width:180px">
              <el-option v-for="d in deptOptions" :key="d.id" :label="d.name" :value="d.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="reqQuery.status" placeholder="全部状态" clearable style="width:140px">
              <el-option v-for="s in statusOptions" :key="s" :label="s" :value="s" />
            </el-select>
          </el-form-item>
          <el-form-item label="单号">
            <el-input v-model="reqQuery.keyword" placeholder="申领单号" clearable style="width:170px" @keyup.enter="handleReqQuery" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleReqQuery">查询</el-button>
            <el-button @click="resetReqQuery">重置</el-button>
          </el-form-item>
        </el-form>

        <el-table :data="reqPageRows" size="small" stripe border>
          <el-table-column label="单号" width="130">
            <template #default="{ row }"><span class="mono">{{ row.id }}</span></template>
          </el-table-column>
          <el-table-column prop="deptName" label="科室" width="150" show-overflow-tooltip />
          <el-table-column label="状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="statusTag(row.status)" size="small" effect="plain">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="applicant" label="申请人" width="130" show-overflow-tooltip />
          <el-table-column label="创建日期" width="110" align="center">
            <template #default="{ row }"><span class="mono">{{ row.createdAt }}</span></template>
          </el-table-column>
          <el-table-column prop="deliveryType" label="配送方式" width="130" />
          <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
          <el-table-column label="配送进度" min-width="190">
            <template #default="{ row }">
              <el-progress :percentage="progressOf(row)" :stroke-width="12" :status="progressStatus(row)" />
              <div class="muted tiny">已收 {{ receivedOf(row) }} / 应收 {{ totalOf(row) }}</div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="90" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="openDetail(row)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pager">
          <el-pagination
            v-model:current-page="reqPage"
            v-model:page-size="reqPageSize"
            :page-sizes="[10, 20, 50]"
            :total="filteredReqs.length"
            layout="total, sizes, prev, pager, next, jumper"
            background
          />
        </div>
      </el-tab-pane>

      <el-tab-pane label="扫码作业台" name="scan">
        <el-row :gutter="14">
          <el-col :span="12">
            <div class="sub-card">
              <div class="card-title">
                <span>出库扫码（科室领用 / 高值耗材出库）</span>
                <span class="muted tiny">演示用手工录入模拟扫码</span>
              </div>
              <el-form :model="outForm" label-width="92px">
                <el-form-item label="科室">
                  <el-select v-model="outForm.deptId" placeholder="请选择科室" style="width:100%" :disabled="isNurse" @change="onOutDeptChange">
                    <el-option v-for="d in deptOptions" :key="d.id" :label="d.name" :value="d.id" />
                  </el-select>
                </el-form-item>
                <el-form-item label="耗材">
                  <el-select v-model="outForm.policyId" placeholder="请选择耗材" style="width:100%" filterable @change="onOutMaterialChange">
                    <el-option
                      v-for="p in outPolicies"
                      :key="p.id"
                      :label="p.materialName + '（' + p.code + '，现存 ' + p.currentQty + ' ' + p.unit + '，定数 ' + p.maxQty + '）'"
                      :value="p.id"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="扫码数量">
                  <el-input-number v-model="outForm.qty" :min="1" :step="1" step-strictly controls-position="right" />
                  <span v-if="outPolicy" class="muted tiny">当前库存 {{ outPolicy.currentQty }} {{ outPolicy.unit }}，定数 {{ outPolicy.maxQty }}</span>
                </el-form-item>
                <el-form-item label="批号">
                  <el-input v-model="outForm.batchNo" placeholder="演示：手工录入批号，可空" style="width:220px" />
                </el-form-item>
                <el-form-item label="扫码人">
                  <span>{{ operatorName }}</span>
                  <span class="muted tiny">（{{ auth.roleName }}）</span>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="submitScanOut">确认出库</el-button>
                  <el-button @click="resetOutForm">清空</el-button>
                </el-form-item>
              </el-form>
            </div>
          </el-col>

          <el-col :span="12">
            <div class="sub-card">
              <div class="card-title">
                <span>入库扫码（中心库 → 科室二级库）</span>
                <span class="muted tiny">仅「配送中」申领单可入库</span>
              </div>
              <el-form :model="inForm" label-width="92px">
                <el-form-item label="申领单">
                  <el-select v-model="inForm.reqId" placeholder="请选择配送中的申领单" style="width:100%" @change="onInReqChange">
                    <el-option
                      v-for="r in deliveringReqs"
                      :key="r.id"
                      :label="r.id + ' · ' + r.deptName"
                      :value="r.id"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="耗材">
                  <el-select v-model="inForm.materialId" placeholder="请选择耗材" style="width:100%" :disabled="!inForm.reqId" @change="onInMaterialChange">
                    <el-option
                      v-for="it in inItems"
                      :key="it.materialId"
                      :label="it.materialName + '（申领 ' + it.qty + '，剩余 ' + remainOf(it) + ' ' + it.unit + '）'"
                      :value="it.materialId"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="入库数量">
                  <el-input-number v-model="inForm.qty" :min="1" :step="1" step-strictly controls-position="right" />
                  <span v-if="inSelectedItem" class="muted tiny">剩余可入库 {{ remainOf(inSelectedItem) }} {{ inSelectedItem.unit }}</span>
                </el-form-item>
                <el-form-item label="批号">
                  <el-input v-model="inForm.batchNo" placeholder="演示：手工录入批号，可空" style="width:220px" />
                </el-form-item>
                <el-form-item label="扫码人">
                  <span>{{ operatorName }}</span>
                  <span class="muted tiny">（{{ auth.roleName }}）</span>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="submitInScan">确认入库</el-button>
                  <el-button @click="resetInForm">清空</el-button>
                </el-form-item>
              </el-form>
            </div>
          </el-col>
        </el-row>
      </el-tab-pane>

      <el-tab-pane label="出入库台账" name="ledger">
        <el-form :inline="true" class="filter-form">
          <el-form-item label="类型">
            <el-select v-model="ledgerQuery.type" placeholder="全部类型" clearable style="width:130px">
              <el-option label="入库" value="in" />
              <el-option label="出库" value="out" />
            </el-select>
          </el-form-item>
          <el-form-item label="科室">
            <el-select v-model="ledgerQuery.deptId" placeholder="全部科室" clearable style="width:180px">
              <el-option v-for="d in deptOptions" :key="d.id" :label="d.name" :value="d.id" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="ledgerPage = 1">查询</el-button>
            <el-button @click="resetLedgerQuery">重置</el-button>
          </el-form-item>
        </el-form>

        <el-table :data="ledgerPageRows" size="small" stripe border>
          <el-table-column label="时间" width="140">
            <template #default="{ row }"><span class="mono">{{ formatTs(row.ts) }}</span></template>
          </el-table-column>
          <el-table-column label="类型" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.type === 'in' ? 'success' : 'warning'" size="small" effect="plain">{{ row.type === 'in' ? '入库' : '出库' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="deptName" label="科室" width="150" show-overflow-tooltip />
          <el-table-column prop="materialName" label="耗材" min-width="180" show-overflow-tooltip />
          <el-table-column label="编码" width="100">
            <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
          </el-table-column>
          <el-table-column label="数量" width="90" align="right">
            <template #default="{ row }"><span class="mono">{{ qtyText(row.qty) }} {{ row.unit }}</span></template>
          </el-table-column>
          <el-table-column prop="way" label="方式" width="80" align="center" />
          <el-table-column prop="operator" label="扫码人" width="120" show-overflow-tooltip />
          <el-table-column label="批号" width="120">
            <template #default="{ row }"><span class="mono">{{ row.batchNo || '—' }}</span></template>
          </el-table-column>
          <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
        </el-table>

        <div class="pager">
          <el-pagination
            v-model:current-page="ledgerPage"
            v-model:page-size="ledgerPageSize"
            :page-sizes="[20, 50, 100]"
            :total="filteredLedger.length"
            layout="total, sizes, prev, pager, next, jumper"
            background
          />
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- 申领单详情 -->
    <el-dialog v-model="detailVisible" :title="'申领单详情 · ' + (current ? current.id : '')" width="800px">
      <template v-if="current">
        <el-descriptions :column="3" border size="small">
          <el-descriptions-item label="单号"><span class="mono">{{ current.id }}</span></el-descriptions-item>
          <el-descriptions-item label="申领科室">{{ current.deptName }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusTag(current.status)" size="small" effect="plain">{{ current.status }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="申请人">{{ current.applicant }}</el-descriptions-item>
          <el-descriptions-item label="创建日期"><span class="mono">{{ current.createdAt }}</span></el-descriptions-item>
          <el-descriptions-item label="配送方式">{{ current.deliveryType }}</el-descriptions-item>
          <el-descriptions-item label="库管员">{{ current.warehouseKeeper || '—' }}</el-descriptions-item>
          <el-descriptions-item label="进度">{{ receivedOf(current) }} / {{ totalOf(current) }}</el-descriptions-item>
          <el-descriptions-item label="备注">{{ current.remark || '—' }}</el-descriptions-item>
        </el-descriptions>

        <div class="card-title" style="margin-top:14px"><span>申领明细</span></div>
        <el-table :data="current.items" size="small" border>
          <el-table-column prop="materialName" label="耗材名称" min-width="200" show-overflow-tooltip />
          <el-table-column label="编码" width="100">
            <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
          </el-table-column>
          <el-table-column label="单价（元）" width="100" align="right">
            <template #default="{ row }">{{ money(row.price) }}</template>
          </el-table-column>
          <el-table-column label="申领数量" width="100" align="right">
            <template #default="{ row }"><span class="mono">{{ qtyText(row.qty) }} {{ row.unit }}</span></template>
          </el-table-column>
          <el-table-column label="已收数量" width="100" align="right">
            <template #default="{ row }"><span class="mono">{{ qtyText(row.receivedQty) }} {{ row.unit }}</span></template>
          </el-table-column>
          <el-table-column label="剩余" width="90" align="right">
            <template #default="{ row }">
              <span class="mono">{{ qtyText(row.qty - row.receivedQty) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </template>

      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <template v-if="current">
          <el-button v-if="current.status === '待审核' && canAudit" type="success" @click="doAudit(true)">审核通过</el-button>
          <el-button v-if="current.status === '待审核' && canAudit" type="danger" plain @click="doAudit(false)">驳回</el-button>
          <el-button v-if="current.status === '已审核' && canAudit" type="primary" @click="doDispatch">出库配送</el-button>
          <el-button v-if="current.status === '配送中' && canAudit" type="primary" @click="openScanIn(current)">扫码入库</el-button>
          <span v-if="!canAudit" class="muted tiny">当前角色（{{ auth.roleName }}）无审核、配送与入库权限</span>
        </template>
      </template>
    </el-dialog>

    <!-- 扫码入库对话框（从申领单详情打开） -->
    <el-dialog v-model="scanInVisible" title="扫码入库（中心库 → 科室二级库）" width="560px">
      <el-form :model="scanInForm" label-width="92px">
        <el-form-item label="申领单">
          <span class="mono">{{ scanInForm.reqId }}</span>
          <span class="muted"> · {{ scanInForm.deptName }}</span>
        </el-form-item>
        <el-form-item label="耗材">
          <el-select v-model="scanInForm.materialId" placeholder="请选择耗材" style="width:100%" @change="onScanInMaterialChange">
            <el-option
              v-for="it in scanInItems"
              :key="it.materialId"
              :label="it.materialName + '（申领 ' + it.qty + '，剩余 ' + remainOf(it) + ' ' + it.unit + '）'"
              :value="it.materialId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="入库数量">
          <el-input-number v-model="scanInForm.qty" :min="1" :step="1" step-strictly controls-position="right" />
          <span v-if="scanInSelectedItem" class="muted tiny">剩余可入库 {{ remainOf(scanInSelectedItem) }} {{ scanInSelectedItem.unit }}</span>
        </el-form-item>
        <el-form-item label="批号">
          <el-input v-model="scanInForm.batchNo" placeholder="演示：手工录入批号，可空" style="width:220px" />
        </el-form-item>
        <el-form-item label="扫码人">
          <span>{{ operatorName }}</span>
          <span class="muted tiny">（{{ auth.roleName }}）</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="scanInVisible = false">取消</el-button>
        <el-button type="primary" @click="submitScanInDialog">确认入库</el-button>
      </template>
    </el-dialog>

    <!-- 新建申领 -->
    <el-dialog v-model="createVisible" title="新建申领单" width="900px">
      <el-form :model="createForm" label-width="88px">
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="申领科室">
              <el-select v-model="createForm.deptId" placeholder="请选择科室" style="width:100%" :disabled="isNurse" @change="onCreateDeptChange">
                <el-option v-for="d in deptOptions" :key="d.id" :label="d.name" :value="d.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="配送方式">
              <el-select v-model="createForm.deliveryType" style="width:100%">
                <el-option label="中心库配送" value="中心库配送" />
                <el-option label="院内物流转运" value="院内物流转运" />
                <el-option label="紧急直送" value="紧急直送" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="备注">
              <el-input v-model="createForm.remark" placeholder="选填，如加急原因" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <div class="card-title">
        <span>申领明细（{{ createForm.items.length }} 项）</span>
        <el-button type="primary" size="small" :disabled="!createForm.deptId" @click="openPicker">选择科室定数耗材</el-button>
      </div>
      <el-table :data="createForm.items" size="small" border>
        <el-table-column prop="materialName" label="耗材名称" min-width="200" show-overflow-tooltip />
        <el-table-column label="编码" width="100">
          <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
        </el-table-column>
        <el-table-column label="单位" width="60" align="center" prop="unit" />
        <el-table-column label="单价（元）" width="100" align="right">
          <template #default="{ row }">{{ money(row.price) }}</template>
        </el-table-column>
        <el-table-column label="当前库存" width="100" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.currentQty) }}</span></template>
        </el-table-column>
        <el-table-column label="科室定数" width="100" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.maxQty) }}</span></template>
        </el-table-column>
        <el-table-column label="申领数量" width="120" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.qty) }}</span></template>
        </el-table-column>
        <el-table-column label="金额（元）" width="110" align="right">
          <template #default="{ row }">{{ money(row.price * row.qty) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center">
          <template #default="{ $index }">
            <el-button type="danger" link size="small" @click="removeItem($index)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <template #footer>
        <span class="muted tiny">合计金额：{{ money(totalAmount) }} 元</span>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">提交申领</el-button>
      </template>
    </el-dialog>

    <!-- 耗材选择（来自科室定数记录） -->
    <el-dialog v-model="pickerVisible" title="选择耗材（本科室定数记录）" width="900px" append-to-body>
      <el-table :data="pickerRows" size="small" border max-height="420">
        <el-table-column prop="materialName" label="耗材名称" min-width="200" show-overflow-tooltip />
        <el-table-column label="编码" width="100">
          <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="110" show-overflow-tooltip />
        <el-table-column label="单价（元）" width="100" align="right">
          <template #default="{ row }">{{ money(row.price) }}</template>
        </el-table-column>
        <el-table-column label="当前库存" width="100" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.currentQty) }} {{ row.unit }}</span></template>
        </el-table-column>
        <el-table-column label="定数" width="90" align="right">
          <template #default="{ row }"><span class="mono">{{ qtyText(row.maxQty) }}</span></template>
        </el-table-column>
        <el-table-column label="申领数量" width="130" align="right">
          <template #default="{ row }">
            <el-input-number v-model="pickerQty[row.materialId]" :min="0" :max="row.maxQty" :step="1" step-strictly controls-position="right" size="small" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90" align="center">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="addItem(row)">添加</el-button>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <span class="muted tiny">申领数量不得超过科室定数，超定数需先调整定数或走紧急直送流程</span>
        <el-button @click="pickerVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Tickets, Clock, Van, List } from '@element-plus/icons-vue'
import { useSpdStore } from '../stores/spd'
import { useAuthStore } from '../stores/auth'
import { money, qtyText } from '../utils/format'

const spd = useSpdStore()
const auth = useAuthStore()

const tab = ref('list')

// 角色与操作员
const isNurse = computed(() => auth.role === 'nurse')
const operatorName = computed(() => (auth.user && auth.user.name) || '系统')
const canAudit = computed(() => auth.role === 'admin' || auth.role === 'keeper')

const statusOptions = ['待审核', '已审核', '配送中', '已签收', '已驳回']
const STATUS_TAG = {
  '待审核': 'warning',
  '已审核': 'info',
  '配送中': 'primary',
  '已签收': 'success',
  '已驳回': 'danger'
}

function statusTag(status) {
  return STATUS_TAG[status] || 'info'
}

// 护士长只能看到本科室数据
const scopeRequisitions = computed(() => {
  if (isNurse.value) return spd.requisitions.filter((r) => r.deptId === auth.deptId)
  return spd.requisitions
})

const deptOptions = computed(() => {
  if (isNurse.value) return spd.departments.filter((d) => d.id === auth.deptId)
  return spd.departments
})

function countByStatus(status) {
  return scopeRequisitions.value.filter((r) => r.status === status).length
}

// ---------- 申领单列表 ----------
const reqQuery = reactive({ deptId: '', status: '', keyword: '' })
const reqPage = ref(1)
const reqPageSize = ref(10)

const filteredReqs = computed(() => {
  return scopeRequisitions.value.filter((r) => {
    if (reqQuery.deptId && r.deptId !== reqQuery.deptId) return false
    if (reqQuery.status && r.status !== reqQuery.status) return false
    if (reqQuery.keyword && !String(r.id).toLowerCase().includes(reqQuery.keyword.trim().toLowerCase())) return false
    return true
  })
})

const reqPageRows = computed(() => {
  const start = (reqPage.value - 1) * reqPageSize.value
  return filteredReqs.value.slice(start, start + reqPageSize.value)
})

watch(reqPageSize, () => { reqPage.value = 1 })

function handleReqQuery() {
  reqPage.value = 1
}

function resetReqQuery() {
  reqQuery.deptId = ''
  reqQuery.status = ''
  reqQuery.keyword = ''
  reqPage.value = 1
}

function totalOf(rq) {
  return (rq.items || []).reduce((sum, it) => sum + Number(it.qty || 0), 0)
}

function receivedOf(rq) {
  return (rq.items || []).reduce((sum, it) => sum + Number(it.receivedQty || 0), 0)
}

function progressOf(rq) {
  const total = totalOf(rq)
  if (!total) return 0
  return Math.min(100, Math.round((receivedOf(rq) / total) * 100))
}

function progressStatus(rq) {
  if (rq.status === '已签收') return 'success'
  if (rq.status === '已驳回') return 'exception'
  return undefined
}

// ---------- 申领单详情与审批 ----------
const detailVisible = ref(false)
const current = ref(null)

function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

async function doAudit(pass) {
  const rq = current.value
  if (!rq) return
  try {
    await ElMessageBox.confirm(
      pass ? '确认审核通过该申领单并允许出库配送？' : '确认驳回该申领单？驳回后科室需重新发起申领。',
      pass ? '审核通过' : '审核驳回',
      { type: pass ? 'success' : 'warning', confirmButtonText: '确定', cancelButtonText: '取消' }
    )
  } catch (e) {
    return
  }
  try {
    spd.auditRequisition(rq.id, pass, operatorName.value)
    ElMessage.success(pass ? '审核通过：' + rq.id : '已驳回：' + rq.id)
  } catch (e) {
    ElMessage.error(e && e.message ? e.message : '审核操作失败')
  }
}

async function doDispatch() {
  const rq = current.value
  if (!rq) return
  try {
    await ElMessageBox.confirm('确认出库配送该申领单？出库后状态变为「配送中」，等待科室扫码入库。', '出库配送', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
  } catch (e) {
    return
  }
  try {
    spd.dispatchRequisition(rq.id, operatorName.value)
    ElMessage.success('已出库配送：' + rq.id)
  } catch (e) {
    ElMessage.error(e && e.message ? e.message : '出库配送失败')
  }
}

// ---------- 扫码入库（详情弹窗） ----------
const scanInVisible = ref(false)
const scanInReq = ref(null)
const scanInForm = reactive({ reqId: '', deptName: '', materialId: '', qty: 1, batchNo: '' })

const scanInItems = computed(() => (scanInReq.value ? scanInReq.value.items || [] : []))
const scanInSelectedItem = computed(() => scanInItems.value.find((it) => it.materialId === scanInForm.materialId) || null)

function remainOf(item) {
  return Number(item.qty || 0) - Number(item.receivedQty || 0)
}

function openScanIn(rq) {
  scanInReq.value = rq
  scanInForm.reqId = rq.id
  scanInForm.deptName = rq.deptName
  scanInForm.materialId = ''
  scanInForm.qty = 1
  scanInForm.batchNo = ''
  const first = (rq.items || []).find((it) => remainOf(it) > 0)
  if (first) {
    scanInForm.materialId = first.materialId
    scanInForm.qty = remainOf(first)
  }
  scanInVisible.value = true
}

function onScanInMaterialChange() {
  if (scanInSelectedItem.value) scanInForm.qty = Math.max(1, remainOf(scanInSelectedItem.value))
}

// 扫码入库核心逻辑：状态校验 → 超量校验 → 调用 store
function doScanIn(req, materialId, qty, batchNo) {
  if (!req) {
    ElMessage.error('请先选择申领单')
    return false
  }
  if (req.status !== '配送中') {
    ElMessage.error('状态不允许：申领单 ' + req.id + ' 当前为「' + req.status + '」，仅「配送中」状态可扫码入库')
    return false
  }
  const item = (req.items || []).find((it) => it.materialId === materialId)
  if (!item) {
    ElMessage.error('申领单中无该耗材，无法入库')
    return false
  }
  const remain = remainOf(item)
  const num = Number(qty)
  if (!num || num < 1) {
    ElMessage.error('入库数量必须大于 0')
    return false
  }
  if (num > remain) {
    ElMessage.error('入库数量超出剩余申领数量：剩余 ' + remain + ' ' + item.unit + '，本次填写 ' + num)
    return false
  }
  try {
    const real = spd.scanIn(req.id, materialId, num, batchNo, operatorName.value)
    ElMessage.success('扫码入库成功：' + item.materialName + ' × ' + real + ' ' + item.unit)
    return true
  } catch (e) {
    ElMessage.error(e && e.message ? e.message : '扫码入库失败')
    return false
  }
}

async function submitScanInDialog() {
  const ok = doScanIn(scanInReq.value, scanInForm.materialId, scanInForm.qty, scanInForm.batchNo)
  if (ok) {
    scanInVisible.value = false
    // 明细已收数量变化，刷新详情展示
    current.value = spd.requisitions.find((r) => r.id === scanInForm.reqId) || current.value
  }
}

// ---------- 扫码作业台：出库 ----------
const outForm = reactive({ deptId: '', policyId: '', qty: 1, batchNo: '' })

const outPolicies = computed(() => {
  if (!outForm.deptId) return []
  return spd.policies.filter((p) => p.deptId === outForm.deptId)
})

const outPolicy = computed(() => spd.policies.find((p) => p.id === outForm.policyId) || null)

function onOutDeptChange() {
  outForm.policyId = ''
  outForm.qty = 1
}

function onOutMaterialChange() {
  if (outPolicy.value) outForm.qty = 1
}

function resetOutForm() {
  outForm.deptId = isNurse.value ? auth.deptId : ''
  outForm.policyId = ''
  outForm.qty = 1
  outForm.batchNo = ''
}

async function submitScanOut() {
  if (!outForm.deptId) {
    ElMessage.error('请先选择出库科室')
    return
  }
  const policy = outPolicy.value
  if (!policy) {
    ElMessage.error('请先选择出库耗材')
    return
  }
  const num = Number(outForm.qty)
  if (!num || num < 1) {
    ElMessage.error('出库数量必须大于 0')
    return
  }
  if (policy.currentQty < num) {
    ElMessage.error('库存不足：' + policy.materialName + ' 当前仅剩 ' + policy.currentQty + ' ' + policy.unit + '，本次出库 ' + num)
    return
  }
  try {
    const real = spd.scanOut(policy.materialId, num, outForm.batchNo, operatorName.value, policy.deptId)
    ElMessage.success('扫码出库成功：' + policy.materialName + ' × ' + real + ' ' + policy.unit)
    outForm.qty = 1
    outForm.batchNo = ''
  } catch (e) {
    ElMessage.error(e && e.message ? e.message : '扫码出库失败')
  }
}

// ---------- 扫码作业台：入库 ----------
const inForm = reactive({ reqId: '', materialId: '', qty: 1, batchNo: '' })

const deliveringReqs = computed(() => {
  return spd.requisitions.filter((r) => r.status === '配送中' && (!isNurse.value || r.deptId === auth.deptId))
})

const inItems = computed(() => {
  const rq = spd.requisitions.find((r) => r.id === inForm.reqId)
  return rq ? rq.items || [] : []
})

const inSelectedItem = computed(() => inItems.value.find((it) => it.materialId === inForm.materialId) || null)

function onInReqChange() {
  inForm.materialId = ''
  inForm.qty = 1
  inForm.batchNo = ''
}

function onInMaterialChange() {
  if (inSelectedItem.value) inForm.qty = Math.max(1, remainOf(inSelectedItem.value))
}

function resetInForm() {
  inForm.reqId = ''
  inForm.materialId = ''
  inForm.qty = 1
  inForm.batchNo = ''
}

function submitInScan() {
  const rq = spd.requisitions.find((r) => r.id === inForm.reqId)
  if (!rq) {
    ElMessage.error('请先选择配送中的申领单')
    return
  }
  if (doScanIn(rq, inForm.materialId, inForm.qty, inForm.batchNo)) {
    inForm.qty = 1
    inForm.batchNo = ''
  }
}

// ---------- 出入库台账 ----------
const ledgerQuery = reactive({ type: '', deptId: '' })
const ledgerPage = ref(1)
const ledgerPageSize = ref(20)

const filteredLedger = computed(() => {
  return spd.ledger.filter((l) => {
    if (ledgerQuery.type && l.type !== ledgerQuery.type) return false
    if (ledgerQuery.deptId && l.deptId !== ledgerQuery.deptId) return false
    if (isNurse.value && l.deptId !== auth.deptId) return false
    return true
  })
})

const ledgerPageRows = computed(() => {
  const start = (ledgerPage.value - 1) * ledgerPageSize.value
  return filteredLedger.value.slice(start, start + ledgerPageSize.value)
})

watch(ledgerPageSize, () => { ledgerPage.value = 1 })

function resetLedgerQuery() {
  ledgerQuery.type = ''
  ledgerQuery.deptId = ''
  ledgerPage.value = 1
}

function formatTs(ts) {
  return String(ts || '').slice(0, 16).replace('T', ' ')
}

// ---------- 新建申领 ----------
const createVisible = ref(false)
const pickerVisible = ref(false)
const createForm = reactive({ deptId: '', deliveryType: '中心库配送', remark: '', items: [] })
const pickerQty = reactive({})

const pickerRows = computed(() => {
  if (!createForm.deptId) return []
  return spd.policies.filter((p) => p.deptId === createForm.deptId)
})

const totalAmount = computed(() => {
  return createForm.items.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.qty || 0), 0)
})

function openCreate() {
  createForm.deptId = isNurse.value ? auth.deptId : ''
  createForm.deliveryType = '中心库配送'
  createForm.remark = ''
  createForm.items = []
  Object.keys(pickerQty).forEach((k) => { delete pickerQty[k] })
  createVisible.value = true
}

function onCreateDeptChange() {
  createForm.items = []
  Object.keys(pickerQty).forEach((k) => { delete pickerQty[k] })
}

function openPicker() {
  if (!createForm.deptId) {
    ElMessage.error('请先选择申领科室')
    return
  }
  Object.keys(pickerQty).forEach((k) => { delete pickerQty[k] })
  // 预置为 0，避免输入框出现空值，同时保证必须显式填写数量
  pickerRows.value.forEach((p) => { pickerQty[p.materialId] = 0 })
  pickerVisible.value = true
}

function addItem(policy) {
  const qty = Number(pickerQty[policy.materialId] || 0)
  if (!qty || qty < 1) {
    ElMessage.error('请先填写申领数量（大于 0）')
    return
  }
  if (qty > policy.maxQty) {
    ElMessage.error('超申领数量：' + policy.materialName + ' 的申领数量 ' + qty + ' 已超过科室定数 ' + policy.maxQty)
    return
  }
  if (createForm.items.some((it) => it.materialId === policy.materialId)) {
    ElMessage.warning('该耗材已在申领明细中，如需调整数量请直接修改明细行')
    return
  }
  createForm.items.push({
    materialId: policy.materialId,
    materialName: policy.materialName,
    code: policy.code,
    unit: policy.unit,
    price: Number(policy.price || 0),
    qty,
    currentQty: Number(policy.currentQty || 0),
    maxQty: Number(policy.maxQty || 0)
  })
  delete pickerQty[policy.materialId]
  ElMessage.success('已添加：' + policy.materialName + ' × ' + qty + ' ' + policy.unit)
}

function removeItem(index) {
  createForm.items.splice(index, 1)
}

function submitCreate() {
  if (!createForm.deptId) {
    ElMessage.error('请选择申领科室')
    return
  }
  if (!createForm.items.length) {
    ElMessage.error('请至少添加一项申领耗材')
    return
  }
  const items = createForm.items.map((it) => ({
    materialId: it.materialId,
    materialName: it.materialName,
    code: it.code,
    unit: it.unit,
    price: it.price,
    qty: it.qty
  }))
  try {
    const rq = spd.createRequisition(createForm.deptId, items, operatorName.value)
    // store 的 createRequisition 未开放配送方式与备注，此处补写并持久化到本地快照
    if (rq) {
      rq.deliveryType = createForm.deliveryType
      rq.remark = createForm.remark || ''
      spd.addLog('申领登记', rq.id + ' ' + rq.deptName + ' ' + rq.deliveryType + ' 明细 ' + items.length + ' 项', operatorName.value)
      spd.persist()
    }
    ElMessage.success('申领已提交：' + (rq ? rq.id : ''))
    createVisible.value = false
  } catch (e) {
    ElMessage.error(e && e.message ? e.message : '申领提交失败')
  }
}

async function refresh() {
  await spd.load()
  ElMessage.success('数据已刷新')
}

onMounted(async () => {
  if (!spd.ready) await spd.load()
  // 护士长默认只操作本科室
  if (isNurse.value) {
    outForm.deptId = auth.deptId
    createForm.deptId = auth.deptId
  }
})
</script>

<style scoped>
.mb { margin-bottom: 14px; }
.tabs { padding-top: 6px; }
.filter-form { margin-bottom: 4px; }
.pager { margin-top: 12px; display: flex; justify-content: flex-end; }
.sub-card {
  background: #fbfcfe;
  border: 1px solid var(--spd-border);
  border-radius: 10px;
  padding: 14px;
  height: 100%;
}
</style>
