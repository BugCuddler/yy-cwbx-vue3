<template>
  <div class="page-grid">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title"><BadgeCheck :size="18" /> 财务审核</h2>
          <p class="panel-subtitle">核对票据、AI 财务建议、审批历史和报销规则</p>
        </div>
        <el-button :icon="RefreshCw" @click="load">刷新</el-button>
      </div>
      <div class="panel-body">
        <el-table v-loading="loading" :data="page.result">
          <el-table-column prop="reimbursementNo" label="单号" min-width="160" />
          <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
          <el-table-column prop="applicantName" label="申请人" width="120" />
          <el-table-column prop="departmentName" label="部门" width="120" />
          <el-table-column label="金额" width="140">
            <template #default="{ row }"><span class="amount">{{ money(row.totalAmount) }}</span></template>
          </el-table-column>
          <el-table-column label="状态" width="130">
            <template #default="{ row }"><StatusTag :status="row.status" /></template>
          </el-table-column>
          <el-table-column width="130" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="open(row.id)">审核</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </section>

    <el-drawer v-model="drawer" title="财务审核详情" size="78%">
      <div v-if="detail" class="finance-grid">
        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">{{ detail.reimbursement.title }}</h2>
              <p class="panel-subtitle">{{ detail.reimbursement.reimbursementNo }} / {{ detail.reimbursement.applicantName }}</p>
            </div>
            <strong class="amount">{{ money(detail.reimbursement.totalAmount) }}</strong>
          </div>
          <div class="panel-body">
            <el-descriptions :column="3" border>
              <el-descriptions-item label="费用类型">{{ detail.reimbursement.expenseTypeName }}</el-descriptions-item>
              <el-descriptions-item label="所属部门">{{ detail.reimbursement.departmentName }}</el-descriptions-item>
              <el-descriptions-item label="收款账户">{{ detail.reimbursement.payeeAccountSnapshot }}</el-descriptions-item>
              <el-descriptions-item label="事由" :span="3">{{ detail.reimbursement.reason }}</el-descriptions-item>
            </el-descriptions>

            <h3 class="section-title detail-title">票据识别</h3>
            <el-table :data="detail.ocrRecordList" border>
              <el-table-column prop="fileName" label="文件" min-width="180" />
              <el-table-column label="金额" width="120">
                <template #default="{ row }">{{ money(row.invoice?.totalAmount) }}</template>
              </el-table-column>
              <el-table-column prop="invoice.invoiceNo" label="发票号" width="160" />
              <el-table-column prop="invoice.sellerName" label="销售方" min-width="180" />
            </el-table>
          </div>
        </section>

        <aside class="page-grid">
          <AiSuggestionPanel :record="detail.financeSuggestRecordList[0]" />
          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title"><FileCheck2 :size="18" /> 财务意见</h2>
            </div>
            <div class="panel-body">
              <el-input v-model="opinion" type="textarea" :rows="4" placeholder="请输入财务审核意见" />
              <div class="audit-actions">
                <el-button type="danger" :icon="XCircle" @click="reject">驳回</el-button>
                <el-button type="primary" :icon="CheckCircle2" @click="pass">审核通过</el-button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { BadgeCheck, CheckCircle2, FileCheck2, RefreshCw, XCircle } from 'lucide-vue-next';
import { financeApi } from '@/api/services';
import AiSuggestionPanel from '@/components/AiSuggestionPanel.vue';
import StatusTag from '@/components/StatusTag.vue';
import { useAuthStore } from '@/stores/auth';
import type { FinanceAuditDetail, PageResult, Reimbursement } from '@/types';
import { money } from '@/utils/format';

const auth = useAuthStore();
const loading = ref(false);
const drawer = ref(false);
const detail = ref<FinanceAuditDetail>();
const opinion = ref('已核对票据、金额、收款账户与审批记录，人工确认通过。');
const page = reactive<PageResult<Reimbursement>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });

async function load() {
  loading.value = true;
  try {
    Object.assign(page, await financeApi.auditPage({ pageNo: page.pageNo, pageSize: page.pageSize }));
  } finally {
    loading.value = false;
  }
}

async function open(id: number) {
  detail.value = await financeApi.auditDetail(id);
  drawer.value = true;
}

async function pass() {
  if (!detail.value) return;
  await ElMessageBox.confirm('确认财务审核通过并进入待付款？', '财务审核');
  await financeApi.passAudit({ reimbursementId: detail.value.reimbursement.id, auditOpinion: opinion.value, aiSuggestionId: detail.value.financeSuggestRecordList[0]?.id }, auth.user ?? undefined);
  ElMessage.success('财务审核已通过');
  drawer.value = false;
  await load();
}

async function reject() {
  if (!detail.value) return;
  await ElMessageBox.confirm('确认财务驳回该报销单？', '财务驳回', { type: 'warning' });
  await financeApi.rejectAudit({ reimbursementId: detail.value.reimbursement.id, auditOpinion: opinion.value, aiSuggestionId: detail.value.financeSuggestRecordList[0]?.id }, auth.user ?? undefined);
  ElMessage.success('已驳回');
  drawer.value = false;
  await load();
}

onMounted(load);
</script>

<style scoped>
.finance-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 370px;
  gap: 16px;
}

.detail-title {
  margin-top: 18px;
}

.audit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 14px;
}

@media (max-width: 1100px) {
  .finance-grid {
    grid-template-columns: 1fr;
  }
}
</style>
