<template>
  <div class="page-grid">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title"><ReceiptText :size="18" /> 报销单列表</h2>
          <p class="panel-subtitle">支持新增、修改、提交、撤回、查询和状态追踪</p>
        </div>
        <el-button type="primary" :icon="Plus" @click="router.push('/reimbursements/new')">新建报销</el-button>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="toolbar-left">
            <el-input v-model="query.keyword" clearable placeholder="搜索标题、单号、说明" style="width: 240px" :prefix-icon="Search" @keyup.enter="load" />
            <el-select v-model="query.status" clearable placeholder="全部状态" style="width: 160px" @change="load">
              <el-option v-for="item in reimbursementStatuses" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
            <el-button :icon="RefreshCw" @click="load">刷新</el-button>
          </div>
        </div>

        <el-table v-loading="loading" :data="page.result" stripe>
          <el-table-column prop="reimbursementNo" label="报销单号" min-width="160" />
          <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
          <el-table-column prop="expenseTypeName" label="类型" width="110" />
          <el-table-column label="金额" width="130">
            <template #default="{ row }">
              <span class="amount">{{ money(row.totalAmount) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="费用日期" width="120">
            <template #default="{ row }">{{ date(row.expenseDate) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="130">
            <template #default="{ row }"><StatusTag :status="row.status" /></template>
          </el-table-column>
          <el-table-column label="AI" width="120">
            <template #default="{ row }">
              <el-tag v-if="row.aiFillFlag" type="success" effect="plain">已填表</el-tag>
              <el-tag v-else effect="plain">人工</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="260" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="router.push(`/reimbursements/${row.id}`)">查看</el-button>
              <el-button v-if="canEditReimbursement(row.status)" link type="primary" @click="router.push(`/reimbursements/${row.id}`)">编辑</el-button>
              <el-button v-if="canSubmitReimbursement(row.status)" link type="success" @click="submit(row.id)">提交</el-button>
              <el-button v-if="canWithdrawReimbursement(row.status)" link type="warning" @click="withdraw(row.id)">撤回</el-button>
              <el-button v-if="canDeleteReimbursement(row.status)" link type="danger" @click="remove(row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="toolbar pagination-bar">
          <span class="muted">共 {{ page.total }} 条</span>
          <el-pagination
            v-model:current-page="query.pageNo"
            v-model:page-size="query.pageSize"
            background
            layout="prev, pager, next, sizes"
            :total="page.total"
            @change="load"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, ReceiptText, RefreshCw, Search } from 'lucide-vue-next';
import { reimbursementApi } from '@/api/services';
import StatusTag from '@/components/StatusTag.vue';
import { useAuthStore } from '@/stores/auth';
import type { PageResult, Reimbursement } from '@/types';
import { reimbursementStatuses } from '@/utils/constants';
import { date, money } from '@/utils/format';
import { canDeleteReimbursement, canEditReimbursement, canSubmitReimbursement, canWithdrawReimbursement } from '@/utils/permission';

const router = useRouter();
const auth = useAuthStore();
const loading = ref(false);
const query = reactive({
  pageNo: 1,
  pageSize: 10,
  keyword: '',
  status: undefined as number | undefined,
});

const page = reactive<PageResult<Reimbursement>>({
  pageNo: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  result: [],
});

async function load() {
  loading.value = true;
  try {
    const result = await reimbursementApi.page(query, auth.user ?? undefined);
    Object.assign(page, result);
  } finally {
    loading.value = false;
  }
}

async function submit(id: number) {
  await ElMessageBox.confirm('提交后将根据金额自动匹配审批流程，确认提交？', '提交报销');
  await reimbursementApi.submit(id, auth.user ?? undefined);
  ElMessage.success('已提交，系统已生成审批任务');
  await load();
}

async function withdraw(id: number) {
  await ElMessageBox.confirm('确认撤回该报销单？', '撤回报销');
  await reimbursementApi.withdraw(id, auth.user ?? undefined);
  ElMessage.success('已撤回');
  await load();
}

async function remove(id: number) {
  await ElMessageBox.confirm('删除后不可在列表中查看，确认删除？', '删除报销', { type: 'warning' });
  await reimbursementApi.delete(id, auth.user ?? undefined);
  ElMessage.success('已删除');
  await load();
}

onMounted(load);
</script>

<style scoped>
.pagination-bar {
  margin: 14px 0 0;
}
</style>
