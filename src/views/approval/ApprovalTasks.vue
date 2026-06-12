<template>
  <div class="page-grid">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title"><ClipboardCheck :size="18" /> 我的审批任务</h2>
          <p class="panel-subtitle">审批人可查看 AI 建议，但通过或驳回必须人工确认</p>
        </div>
        <el-button :icon="RefreshCw" :loading="refreshing" @click="load()">刷新</el-button>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="toolbar-left">
            <el-select v-model="query.taskStatus" clearable placeholder="任务状态" style="width: 150px" @change="load">
              <el-option v-for="item in taskStatuses" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </div>
        </div>
        <el-table v-loading="loading" :data="page.result">
          <el-table-column prop="id" label="任务ID" width="90" />
          <el-table-column prop="reimbursementId" label="报销单ID" width="110" />
          <el-table-column prop="nodeName" label="当前节点" min-width="180" />
          <el-table-column label="状态" width="120">
            <template #default="{ row }">
              <StatusTag :status="row.taskStatus" kind="task" />
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170">
            <template #default="{ row }">{{ datetime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column width="140" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="openDetail(row.id)">处理</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </section>

    <el-drawer v-model="drawer" size="78%" title="审批处理">
      <div v-if="detail" class="approval-grid">
        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">{{ detail.reimbursement.title }}</h2>
              <p class="panel-subtitle">{{ detail.reimbursement.reimbursementNo }} / {{ detail.task.nodeName }}</p>
            </div>
            <StatusTag :status="detail.reimbursement.status" />
          </div>
          <div class="panel-body">
            <el-descriptions :column="3" border>
              <el-descriptions-item label="申请人">{{ detail.reimbursement.applicantName }}</el-descriptions-item>
              <el-descriptions-item label="部门">{{ detail.reimbursement.departmentName }}</el-descriptions-item>
              <el-descriptions-item label="类型">{{ detail.reimbursement.expenseTypeName }}</el-descriptions-item>
              <el-descriptions-item label="金额">{{ money(detail.reimbursement.totalAmount) }}</el-descriptions-item>
              <el-descriptions-item label="费用日期">{{ date(detail.reimbursement.expenseDate) }}</el-descriptions-item>
              <el-descriptions-item label="提交时间">{{ datetime(detail.reimbursement.submitTime) }}</el-descriptions-item>
              <el-descriptions-item label="事由" :span="3">{{ detail.reimbursement.reason }}</el-descriptions-item>
            </el-descriptions>

            <h3 class="section-title detail-title">明细</h3>
            <el-table :data="detail.reimbursement.details" border>
              <el-table-column prop="description" label="说明" min-width="180" />
              <el-table-column label="金额" width="130">
                <template #default="{ row }">{{ money(row.amount) }}</template>
              </el-table-column>
              <el-table-column prop="invoiceNo" label="发票号" width="160" />
              <el-table-column prop="expenseDate" label="日期" width="120" />
            </el-table>
          </div>
        </section>

        <aside class="page-grid">
          <AiSuggestionPanel :record="detail.approvalSuggestRecordList[0]" />

          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title"><History :size="18" /> 审批历史</h2>
            </div>
            <div class="panel-body">
              <div v-if="detail.approvalRecordList.length" class="timeline-list">
                <div v-for="record in detail.approvalRecordList" :key="record.id" class="timeline-item">
                  <strong>{{ record.nodeName }}</strong>
                  <span> {{ record.approvalStatus === 1 ? '通过' : '驳回' }} / {{ datetime(record.approvalTime) }}</span>
                  <p>{{ record.approvalOpinion || '无审批意见' }}</p>
                </div>
              </div>
              <div v-else class="empty-state">暂无审批历史</div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-header">
              <h2 class="panel-title"><MessageSquareText :size="18" /> 人工意见</h2>
            </div>
            <div class="panel-body">
              <el-input v-model="opinion" type="textarea" :rows="4" placeholder="请输入审批意见" />
              <div class="approval-actions">
                <el-button type="danger" :icon="XCircle" :disabled="detail.task.taskStatus !== 0" @click="reject">驳回</el-button>
                <el-button type="primary" :icon="CheckCircle2" :disabled="detail.task.taskStatus !== 0" @click="pass">通过</el-button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CheckCircle2, ClipboardCheck, History, MessageSquareText, RefreshCw, XCircle } from 'lucide-vue-next';
import { approvalApi } from '@/api/services';
import AiSuggestionPanel from '@/components/AiSuggestionPanel.vue';
import StatusTag from '@/components/StatusTag.vue';
import { useAuthStore } from '@/stores/auth';
import type { ApprovalTask, ApprovalTaskDetail, PageResult } from '@/types';
import { taskStatuses } from '@/utils/constants';
import { date, datetime, money } from '@/utils/format';

const auth = useAuthStore();
const loading = ref(false);
const refreshing = ref(false);
const drawer = ref(false);
const detail = ref<ApprovalTaskDetail>();
const opinion = ref('');
const query = reactive({ pageNo: 1, pageSize: 10, taskStatus: 0 as number | undefined });
const page = reactive<PageResult<ApprovalTask>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
let refreshTimer: number | undefined;

async function load(showLoading = true) {
  if (showLoading) loading.value = true;
  else refreshing.value = true;
  try {
    const result = await approvalApi.page(query, auth.user ?? undefined);
    Object.assign(page, result);
  } finally {
    if (showLoading) loading.value = false;
    else refreshing.value = false;
  }
}

async function openDetail(taskId: number) {
  detail.value = await approvalApi.detail(taskId);
  opinion.value = detail.value.approvalSuggestRecordList[0]?.passRecommend ? '已查看 AI 建议和票据资料，人工确认通过。' : '已查看 AI 风险提示，请申请人补充说明或附件。';
  drawer.value = true;
}

async function pass() {
  if (!detail.value) return;
  await ElMessageBox.confirm('确认人工审批通过？AI 建议不会自动替你审批。', '审批通过');
  await approvalApi.pass({ taskId: detail.value.task.id, approvalOpinion: opinion.value, aiSuggestionId: detail.value.approvalSuggestRecordList[0]?.id }, auth.user ?? undefined);
  ElMessage.success('审批已通过');
  drawer.value = false;
  await load(false);
}

async function reject() {
  if (!detail.value) return;
  await ElMessageBox.confirm('确认驳回该报销单？', '审批驳回', { type: 'warning' });
  await approvalApi.reject({ taskId: detail.value.task.id, approvalOpinion: opinion.value, aiSuggestionId: detail.value.approvalSuggestRecordList[0]?.id }, auth.user ?? undefined);
  ElMessage.success('已驳回');
  drawer.value = false;
  await load(false);
}

onMounted(() => {
  void load();
  refreshTimer = window.setInterval(() => {
    void load(false);
  }, 10000);
});

onUnmounted(() => {
  if (refreshTimer) window.clearInterval(refreshTimer);
});
</script>

<style scoped>
.approval-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 370px;
  gap: 16px;
}

.detail-title {
  margin-top: 18px;
}

.timeline-item p {
  margin: 5px 0 0;
}

.approval-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 14px;
}

@media (max-width: 1100px) {
  .approval-grid {
    grid-template-columns: 1fr;
  }
}
</style>
