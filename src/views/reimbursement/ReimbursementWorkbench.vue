<template>
  <div class="split-grid">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title"><FilePenLine :size="18" /> {{ form.id ? '报销详情' : '新建报销' }}</h2>
          <p class="panel-subtitle">先由 AI 提供识别与预审建议，再由人工确认提交</p>
        </div>
        <div class="toolbar-right">
          <StatusTag v-if="form.id" :status="form.status ?? 0" />
          <el-button :icon="ArrowLeft" @click="router.push('/reimbursements')">返回</el-button>
        </div>
      </div>

      <div class="panel-body">
        <ReimbursementProgress v-if="form.id" :status="form.status ?? 0" />
        <el-alert
          v-if="!isEditable"
          class="readonly-alert"
          type="info"
          title="当前状态仅支持查看"
          description="审批、财审、付款中的单据不能直接改写，AI 结果也不会替代人工处理。"
          show-icon
          :closable="false"
        />

        <el-form label-position="top" :model="form" :disabled="!isEditable">
          <el-row :gutter="14">
            <el-col :xs="24" :md="12">
              <el-form-item label="报销标题" required>
                <el-input v-model="form.title" placeholder="例如：北京差旅住宿费" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :md="6">
              <el-form-item label="所属部门" required>
                <el-select v-model="form.departmentId" style="width: 100%">
                  <el-option v-for="dept in departments" :key="dept.id" :label="dept.deptName" :value="dept.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :md="6">
              <el-form-item label="报销类型" required>
                <el-select v-model="form.expenseTypeId" style="width: 100%">
                  <el-option v-for="type in expenseTypes" :key="type.id" :label="type.typeName" :value="type.id" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="14">
            <el-col :xs="24" :md="8">
              <el-form-item label="费用日期">
                <el-date-picker v-model="form.expenseDate" value-format="YYYY-MM-DD" type="date" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :md="8">
              <el-form-item label="收款账户">
                <el-select v-model="form.paymentAccountId" style="width: 100%" @change="syncAccount">
                  <el-option v-for="account in defaultAccounts" :key="account.id" :label="account.label" :value="account.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :md="8">
              <el-form-item label="合计金额">
                <el-input :model-value="money(totalAmount)" readonly />
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="报销事由">
            <el-input v-model="form.reason" type="textarea" :rows="3" placeholder="说明业务背景、费用发生原因、超标原因等" />
          </el-form-item>
        </el-form>

        <div class="toolbar">
          <h3 class="section-title">报销明细</h3>
          <el-button v-if="isEditable" type="primary" plain :icon="Plus" @click="addDetail">新增明细</el-button>
        </div>

        <el-table :data="form.details" border>
          <el-table-column label="费用类型" min-width="150">
            <template #default="{ row }">
              <el-select v-model="row.expenseTypeId" placeholder="类型" :disabled="!isEditable">
                <el-option v-for="type in expenseTypes" :key="type.id" :label="type.typeName" :value="type.id" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="日期" width="160">
            <template #default="{ row }">
              <el-date-picker v-model="row.expenseDate" value-format="YYYY-MM-DD" type="date" :disabled="!isEditable" />
            </template>
          </el-table-column>
          <el-table-column label="金额" width="150">
            <template #default="{ row }">
              <el-input-number v-model="row.amount" :min="0" :precision="2" controls-position="right" :disabled="!isEditable" />
            </template>
          </el-table-column>
          <el-table-column label="发票号码" min-width="150">
            <template #default="{ row }">
              <el-input v-model="row.invoiceNo" :disabled="!isEditable" />
            </template>
          </el-table-column>
          <el-table-column label="说明" min-width="180">
            <template #default="{ row }">
              <el-input v-model="row.description" :disabled="!isEditable" />
            </template>
          </el-table-column>
          <el-table-column label="AI" width="80">
            <template #default="{ row }">
              <el-tag v-if="row.aiSourceFlag" type="success">AI</el-tag>
              <span v-else class="muted">人工</span>
            </template>
          </el-table-column>
          <el-table-column v-if="isEditable" width="80" fixed="right">
            <template #default="{ $index }">
              <el-button link type="danger" @click="form.details.splice($index, 1)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="actions-bar">
          <el-button v-if="isEditable" :icon="Save" :loading="saving" @click="saveDraft">保存草稿</el-button>
          <el-button v-if="isEditable" type="primary" :icon="Send" :loading="saving" :disabled="blockingWarnings.length > 0" @click="submit">提交审批</el-button>
          <el-button v-if="form.id && form.status === 1" type="warning" :icon="Undo2" @click="withdraw">撤回</el-button>
        </div>
      </div>
    </section>

    <aside class="page-grid">
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title"><UploadCloud :size="18" /> 附件与 AI 识别</h2>
            <p class="panel-subtitle">识别后可确认、修改并写入明细</p>
          </div>
        </div>
        <div class="panel-body">
          <FileUploadBox v-model="attachments" :business-id="form.id" business-type="reimbursement" />
          <div class="ai-actions">
            <el-button :icon="ScanLine" :disabled="attachments.length === 0" @click="recognizeAll">识别票据</el-button>
            <el-button type="primary" :icon="Sparkles" :disabled="attachments.length === 0 || !isEditable" @click="autoFill">AI 填表</el-button>
          </div>
          <div v-if="ocrResults.length" class="ocr-list">
            <div v-for="record in ocrResults" :key="record.id" class="ocr-item">
              <div class="ocr-item-head">
                <strong>{{ record.fileName }}</strong>
                <el-tag :type="record.confirmStatus ? 'success' : 'warning'">{{ record.confirmStatus ? '已确认' : '待确认' }}</el-tag>
              </div>
              <p>{{ record.invoice?.goodsName }} / {{ money(record.invoice?.totalAmount) }} / {{ record.invoice?.invoiceDate }}</p>
              <div class="ocr-item-actions">
                <el-tag :type="record.invoice?.confidenceLevel === 'high' ? 'success' : 'warning'">{{ record.invoice?.confidenceLevel === 'high' ? '高置信度' : '需确认' }}</el-tag>
                <el-button v-if="!record.confirmStatus" link type="primary" @click="confirmOcr(record)">确认结果</el-button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title"><ShieldCheck :size="18" /> 提交前检查</h2>
            <p class="panel-subtitle">规则提示不替代人工判断</p>
          </div>
          <el-tag :type="blockingWarnings.length ? 'danger' : ruleWarnings.length ? 'warning' : 'success'">
            {{ blockingWarnings.length ? '需处理' : ruleWarnings.length ? '有提醒' : '可提交' }}
          </el-tag>
        </div>
        <div class="panel-body">
          <div class="completion-line">
            <span>完整度</span>
            <el-progress :percentage="formCompleteness" :stroke-width="8" />
          </div>
          <div class="check-list">
            <div v-for="item in submitChecks" :key="item.key" class="check-item" :class="item.level">
              <component :is="item.passed ? CheckCircle2 : TriangleAlert" :size="16" />
              <div>
                <strong>{{ item.title }}</strong>
                <p>{{ item.description }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title"><Workflow :size="18" /> 审批流预览</h2>
            <p class="panel-subtitle">按总金额自动匹配</p>
          </div>
        </div>
        <div class="panel-body">
          <ApprovalFlowPreview :amount="totalAmount" />
        </div>
      </div>

      <AiSuggestionPanel :record="aiReview" />

      <div class="panel">
        <div class="panel-body">
          <el-button :icon="ShieldCheck" style="width: 100%" :disabled="!canRunPrecheck" @click="precheck">发起 AI 合规预审</el-button>
          <p class="muted ai-note">AI 只生成风险提示和制度依据，提交、审批、财审和付款都必须人工点击确认。</p>
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  ArrowLeft,
  CheckCircle2,
  FilePenLine,
  Plus,
  Save,
  ScanLine,
  Send,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Undo2,
  UploadCloud,
  Workflow,
} from 'lucide-vue-next';
import { aiApi, reimbursementApi, systemApi } from '@/api/services';
import AiSuggestionPanel from '@/components/AiSuggestionPanel.vue';
import ApprovalFlowPreview from '@/components/ApprovalFlowPreview.vue';
import FileUploadBox from '@/components/FileUploadBox.vue';
import ReimbursementProgress from '@/components/ReimbursementProgress.vue';
import StatusTag from '@/components/StatusTag.vue';
import { useAuthStore } from '@/stores/auth';
import type { AiReviewRecord, Attachment, Department, ExpenseType, OcrRecord, Reimbursement, ReimbursementDetailItem } from '@/types';
import { defaultAccounts } from '@/utils/constants';
import { money } from '@/utils/format';

type CheckLevel = 'success' | 'warning' | 'danger';

interface SubmitCheck {
  key: string;
  title: string;
  description: string;
  passed: boolean;
  blocking: boolean;
  level: CheckLevel;
}

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const saving = ref(false);
const departments = ref<Department[]>([]);
const expenseTypes = ref<ExpenseType[]>([]);
const attachments = ref<Attachment[]>([]);
const ocrResults = ref<OcrRecord[]>([]);
const aiReview = ref<AiReviewRecord>();

function defaultPaymentAccountId() {
  if (auth.user?.userId === 7) return 1;
  if (auth.user?.userId === 4) return 2;
  return undefined;
}

function accountSnapshot(accountId?: number) {
  return defaultAccounts.find((item) => item.id === accountId)?.label;
}

const initialPaymentAccountId = defaultPaymentAccountId();
const form = reactive<Partial<Reimbursement> & { details: ReimbursementDetailItem[] }>({
  title: '',
  departmentId: auth.user?.departmentId,
  expenseTypeId: 1,
  paymentAccountId: initialPaymentAccountId,
  payeeAccountSnapshot: accountSnapshot(initialPaymentAccountId),
  expenseDate: new Date().toISOString().slice(0, 10),
  reason: '',
  status: 0,
  details: [{ expenseTypeId: 1, expenseDate: new Date().toISOString().slice(0, 10), amount: 0, description: '' }],
});

const totalAmount = computed(() => Number(form.details.reduce((sum, item) => sum + Number(item.amount || 0), 0).toFixed(2)));
const isEditable = computed(() => !form.id || [0, 5, 6].includes(Number(form.status ?? 0)));
const canRunPrecheck = computed(() => totalAmount.value > 0 && (isEditable.value || Boolean(form.id)));
const validDetails = computed(() => form.details.filter((item) => Number(item.amount || 0) > 0));
const missingInvoiceDetails = computed(() =>
  validDetails.value.filter((item) => {
    const type = expenseTypes.value.find((candidate) => candidate.id === item.expenseTypeId);
    return type?.needInvoice === 1 && !item.invoiceNo?.trim();
  }),
);
const overLimitDetails = computed(() =>
  validDetails.value.filter((item) => {
    const type = expenseTypes.value.find((candidate) => candidate.id === item.expenseTypeId);
    return Boolean(type?.singleLimitAmount && Number(item.amount || 0) > Number(type.singleLimitAmount));
  }),
);
const duplicateInvoiceNos = computed(() => {
  const invoiceNos = validDetails.value.map((item) => item.invoiceNo?.trim()).filter(Boolean) as string[];
  return [...new Set(invoiceNos.filter((invoiceNo, index) => invoiceNos.indexOf(invoiceNo) !== index))];
});

const submitChecks = computed<SubmitCheck[]>(() => {
  const checks: SubmitCheck[] = [
    {
      key: 'basic',
      title: '基础信息',
      description: form.title && form.departmentId && form.expenseTypeId ? '标题、部门和报销类型已填写' : '请补全标题、部门和报销类型',
      passed: Boolean(form.title && form.departmentId && form.expenseTypeId),
      blocking: true,
      level: 'danger',
    },
    {
      key: 'detail',
      title: '明细金额',
      description: validDetails.value.length ? `${validDetails.value.length} 条有效明细，合计 ${money(totalAmount.value)}` : '请至少填写一条大于 0 的明细',
      passed: totalAmount.value > 0,
      blocking: true,
      level: 'danger',
    },
    {
      key: 'account',
      title: '收款账户',
      description: form.payeeAccountSnapshot || '未选择收款账户，后续付款登记时财务需人工补录',
      passed: Boolean(form.paymentAccountId && form.payeeAccountSnapshot),
      blocking: false,
      level: 'warning',
    },
    {
      key: 'invoice',
      title: '发票号码',
      description: missingInvoiceDetails.value.length ? `${missingInvoiceDetails.value.length} 条明细需要补充发票号码` : '需要发票的明细已填写号码',
      passed: missingInvoiceDetails.value.length === 0,
      blocking: true,
      level: 'danger',
    },
    {
      key: 'attachment',
      title: '附件材料',
      description: attachments.value.length ? `已上传 ${attachments.value.length} 个附件` : '建议上传票据、PDF、Word 或 Excel 附件',
      passed: attachments.value.length > 0,
      blocking: false,
      level: 'warning',
    },
    {
      key: 'limit',
      title: '单笔限额',
      description: overLimitDetails.value.length ? `${overLimitDetails.value.length} 条明细超过类型限额，请补充说明` : '未发现超出单笔限额的明细',
      passed: overLimitDetails.value.length === 0,
      blocking: false,
      level: 'warning',
    },
    {
      key: 'duplicate',
      title: '重复发票',
      description: duplicateInvoiceNos.value.length ? `疑似重复：${duplicateInvoiceNos.value.join('、')}` : '未发现重复发票号码',
      passed: duplicateInvoiceNos.value.length === 0,
      blocking: false,
      level: 'warning',
    },
  ];
  return checks.map((item) => ({ ...item, level: item.passed ? 'success' : item.level }));
});
const blockingWarnings = computed(() => submitChecks.value.filter((item) => !item.passed && item.blocking));
const ruleWarnings = computed(() => submitChecks.value.filter((item) => !item.passed));
const formCompleteness = computed(() => {
  const passed = submitChecks.value.filter((item) => item.passed).length;
  return Math.round((passed / submitChecks.value.length) * 100);
});

function syncAccount() {
  form.payeeAccountSnapshot = accountSnapshot(form.paymentAccountId);
}

function addDetail() {
  form.details.push({ expenseTypeId: form.expenseTypeId, expenseDate: form.expenseDate, amount: 0, description: '' });
}

async function loadMeta() {
  const [types, depts] = await Promise.all([reimbursementApi.types(), systemApi.departments()]);
  expenseTypes.value = types;
  departments.value = depts;
  if (!form.departmentId) {
    form.departmentId = auth.user?.departmentId ?? depts[0]?.id;
  }
}

async function ensureDepartmentId() {
  if (form.departmentId) return true;
  try {
    await auth.refreshUser();
  } catch {
    // 页面保存前会给出明确提示。
  }
  form.departmentId = auth.user?.departmentId ?? departments.value[0]?.id;
  if (!form.departmentId) {
    ElMessage.warning('当前用户缺少部门ID，请先维护所属部门');
    return false;
  }
  return true;
}

async function loadDetail() {
  const id = Number(route.params.id);
  if (!id) return;
  const detail = await reimbursementApi.detail(id);
  Object.assign(form, detail, { details: detail.details ?? [] });
  attachments.value = detail.attachmentList ?? [];
}

async function saveDraft() {
  if (!isEditable.value) {
    ElMessage.warning('当前状态不能修改草稿');
    return;
  }
  if (!(await ensureDepartmentId())) return;
  saving.value = true;
  try {
    const id = await reimbursementApi.saveDraft({ ...form, totalAmount: totalAmount.value, details: form.details }, auth.user ?? undefined);
    form.id = Number(id);
    const attachmentIds = attachments.value.map((item) => item.id).filter(Boolean);
    if (attachmentIds.length) {
      await reimbursementApi.relateAttachments({ reimbursementId: Number(id), attachmentIds });
      attachments.value = attachments.value.map((item) => ({ ...item, businessId: Number(id), businessType: 'reimbursement' }));
    }
    ElMessage.success('草稿已保存');
    await router.replace(`/reimbursements/${id}`);
  } finally {
    saving.value = false;
  }
}

async function submit() {
  if (!isEditable.value) {
    ElMessage.warning('当前状态不能提交');
    return;
  }
  if (blockingWarnings.value.length) {
    ElMessage.warning(`请先处理：${blockingWarnings.value[0].title}`);
    return;
  }
  if (!form.id) {
    await saveDraft();
  }
  if (!form.id) return;
  if (ruleWarnings.value.length) {
    await ElMessageBox.confirm(`还有 ${ruleWarnings.value.length} 条提交提醒，确认已人工核对并继续提交？`, '提交提醒');
  }
  await ElMessageBox.confirm('系统将根据总金额匹配审批流程，并保留人工审批节点，确认提交？', '提交审批');
  await reimbursementApi.submit(Number(form.id), auth.user ?? undefined);
  ElMessage.success('提交成功，已生成审批任务');
  await loadDetail();
}

async function withdraw() {
  await reimbursementApi.withdraw(Number(form.id), auth.user ?? undefined);
  ElMessage.success('已撤回');
  await loadDetail();
}

async function recognizeAll() {
  const results: OcrRecord[] = [];
  for (const file of attachments.value) {
    const result = await aiApi.recognize({ attachmentId: file.id, reimbursementId: form.id }, auth.user ?? undefined);
    results.push(result);
  }
  ocrResults.value = results;
  ElMessage.success('AI 识别完成，请核对结果');
}

function confirmOcr(record: OcrRecord) {
  record.confirmStatus = 1;
  ElMessage.success('已确认该识别结果');
}

async function autoFill() {
  if (!isEditable.value) {
    ElMessage.warning('当前状态不能使用 AI 填表改写内容');
    return;
  }
  if (!(await ensureDepartmentId())) return;
  const result = await aiApi.autoFill(
    {
      attachmentIds: attachments.value.map((item) => item.id),
      departmentId: form.departmentId,
      paymentAccountId: form.paymentAccountId,
      projectId: form.projectId,
    },
    auth.user ?? undefined,
  );
  const reimbursement = result.reimbursement;
  form.title = reimbursement.title;
  form.departmentId = reimbursement.departmentId;
  form.expenseTypeId = reimbursement.expenseTypeId;
  form.paymentAccountId = reimbursement.paymentAccountId ?? form.paymentAccountId;
  form.expenseDate = reimbursement.expenseDate;
  form.reason = reimbursement.reason;
  form.aiFillFlag = 1;
  syncAccount();
  form.details = (reimbursement.items ?? []).map((item: ReimbursementDetailItem) => ({ ...item, aiSourceFlag: 1 }));
  ElMessage.success('已根据 AI 结果填充表单，请人工确认后保存或提交');
}

async function precheck() {
  if (totalAmount.value <= 0) {
    ElMessage.warning('请先填写明细金额');
    return;
  }
  if (!form.id) {
    await saveDraft();
  }
  const result = await reimbursementApi.precheck(Number(form.id), auth.user ?? undefined);
  aiReview.value = result.reviewResult as AiReviewRecord;
  ElMessage.success('AI 预审完成');
}

onMounted(async () => {
  await loadMeta();
  await loadDetail();
});
</script>

<style scoped>
.actions-bar {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 18px;
}

.readonly-alert {
  margin-bottom: 16px;
}

.ai-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 12px;
}

.ocr-list {
  display: grid;
  gap: 10px;
  margin-top: 14px;
}

.ocr-item {
  padding: 11px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
}

.ocr-item-head,
.ocr-item-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ocr-item strong {
  display: block;
  font-size: 13px;
}

.ocr-item p {
  margin: 6px 0 8px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.completion-line {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  color: var(--muted);
  font-size: 13px;
}

.check-list {
  display: grid;
  gap: 9px;
  margin-top: 14px;
}

.check-item {
  display: flex;
  gap: 9px;
  align-items: flex-start;
  padding: 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
}

.check-item.success {
  border-color: #d7eadf;
  background: #f5fbf7;
  color: #17633a;
}

.check-item.warning {
  border-color: #f1d9a8;
  background: #fff9ec;
  color: #8a5a12;
}

.check-item.danger {
  border-color: #f1c8cc;
  background: #fff5f6;
  color: #a2313b;
}

.check-item strong {
  display: block;
  font-size: 13px;
}

.check-item p {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.55;
}

.ai-note {
  margin: 10px 0 0;
  font-size: 12px;
  line-height: 1.6;
}
</style>
