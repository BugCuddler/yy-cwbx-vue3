<template>
  <div class="page-grid">
    <section class="metric-grid">
      <div class="metric-card">
        <p>我的报销总额</p>
        <strong>{{ money(data?.totalAmount) }}</strong>
      </div>
      <div class="metric-card">
        <p>草稿待提交</p>
        <strong>{{ data?.draftCount ?? 0 }}</strong>
      </div>
      <div class="metric-card">
        <p>审批中</p>
        <strong>{{ data?.approvingCount ?? 0 }}</strong>
      </div>
      <div class="metric-card">
        <p>AI 风险提示</p>
        <strong>{{ data?.riskCount ?? 0 }}</strong>
      </div>
    </section>

    <section class="split-grid">
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title"><ReceiptText :size="18" /> 最近报销</h2>
            <p class="panel-subtitle">从申请到付款的状态一眼可见</p>
          </div>
          <el-button v-if="auth.hasPermission('expense:add')" type="primary" :icon="Plus" @click="router.push('/reimbursements/new')">新建报销</el-button>
        </div>
        <div class="panel-body">
          <el-table :data="data?.recent || []" height="320">
            <el-table-column prop="reimbursementNo" label="单号" min-width="150" />
            <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip />
            <el-table-column label="金额" width="130">
              <template #default="{ row }">
                <span class="amount">{{ money(row.totalAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="120">
              <template #default="{ row }">
                <StatusTag :status="row.status" />
              </template>
            </el-table-column>
            <el-table-column width="90">
              <template #default="{ row }">
                <el-button link type="primary" @click="router.push(`/reimbursements/${row.id}`)">查看</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>

      <div class="page-grid">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title"><ClipboardCheck :size="18" /> 我的待办</h2>
              <p class="panel-subtitle">按当前角色自动聚合</p>
            </div>
          </div>
          <div class="panel-body">
            <div v-if="todoEntries.length" class="todo-list">
              <button v-for="item in todoEntries" :key="item.title" class="todo-item" type="button" @click="router.push(item.path)">
                <component :is="item.icon" :size="18" />
                <span>
                  <strong>{{ item.count }}</strong>
                  <em>{{ item.title }}</em>
                </span>
                <ChevronRight :size="17" />
              </button>
            </div>
            <div v-else class="empty-state small">暂无待办</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title"><Workflow :size="18" /> 金额流程</h2>
              <p class="panel-subtitle">提交时自动匹配，人工仍需处理</p>
            </div>
          </div>
          <div class="panel-body">
            <div class="detail-list">
              <div v-for="rule in data?.amountRules || []" :key="rule.id" class="detail-row">
                <span>{{ rule.ruleName }}</span>
                <strong>{{ money(rule.minAmount) }} - {{ rule.maxAmount ? money(rule.maxAmount) : '不封顶' }}</strong>
              </div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title"><Bot :size="18" /> 便民入口</h2>
              <p class="panel-subtitle">高频动作集中放在这里</p>
            </div>
          </div>
          <div class="panel-body quick-actions">
            <button v-for="action in quickActions" :key="action.title" class="quick-action" type="button" @click="router.push(action.path)">
              <component :is="action.icon" :size="18" />
              <span>{{ action.title }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, type Component } from 'vue';
import { useRouter } from 'vue-router';
import {
  Bot,
  ChevronRight,
  ClipboardCheck,
  FilePenLine,
  FilePlus2,
  MessagesSquare,
  Plus,
  ReceiptText,
  ScanLine,
  Settings,
  WalletCards,
  Workflow,
} from 'lucide-vue-next';
import { approvalApi, financeApi, systemApi } from '@/api/services';
import StatusTag from '@/components/StatusTag.vue';
import { useAuthStore } from '@/stores/auth';
import type { AmountRule, Reimbursement, RoleCode } from '@/types';
import { money } from '@/utils/format';

interface DashboardPayload {
  totalAmount: number;
  draftCount: number;
  approvingCount: number;
  financeTodo: number;
  paymentTodo: number;
  paidAmount: number;
  riskCount: number;
  recent: Reimbursement[];
  amountRules: AmountRule[];
}

interface WorkEntry {
  title: string;
  count: number;
  path: string;
  icon: Component;
  permission?: string;
  roles?: RoleCode[];
}

const router = useRouter();
const auth = useAuthStore();
const data = ref<DashboardPayload | null>(null);
const approvalTodo = ref(0);
const financeTodo = ref(0);
const paymentTodo = ref(0);
const approvalRoles: RoleCode[] = ['dept_leader', 'dept_manager', 'general_manager', 'finance_manager', 'admin'];
const financeRoles: RoleCode[] = ['finance_manager', 'finance_staff', 'admin'];
const paymentRoles: RoleCode[] = ['finance_staff', 'admin'];
const adminRoles: RoleCode[] = ['admin'];

const quickActionSeeds: Array<Omit<WorkEntry, 'count'>> = [
  { title: '新建报销', path: '/reimbursements/new', icon: FilePlus2, permission: 'expense:add' },
  { title: '票据识别', path: '/ai/desk', icon: ScanLine, permission: 'ai:manage' },
  { title: '制度问答', path: '/ai/desk', icon: MessagesSquare, permission: 'ai:manage' },
  {
    title: '审批任务',
    path: '/approval/tasks',
    icon: ClipboardCheck,
    permission: 'approval:manage',
    roles: approvalRoles,
  },
  { title: '财务审核', path: '/finance/audit', icon: WalletCards, permission: 'finance:audit', roles: financeRoles },
  { title: '付款登记', path: '/finance/payment', icon: WalletCards, permission: 'finance:payment', roles: paymentRoles },
  { title: '系统配置', path: '/system', icon: Settings, permission: 'system:manage', roles: adminRoles },
];

const quickActions = computed(() => quickActionSeeds.filter((item) => auth.hasRole(item.roles) && auth.hasPermission(item.permission)));

const todoEntries = computed<WorkEntry[]>(() =>
  [
    { title: '草稿待提交', count: data.value?.draftCount ?? 0, path: '/reimbursements', icon: FilePenLine, permission: 'expense:query' },
    { title: '审批中跟进', count: data.value?.approvingCount ?? 0, path: '/reimbursements', icon: Workflow, permission: 'expense:query' },
    {
      title: '待我审批',
      count: approvalTodo.value,
      path: '/approval/tasks',
      icon: ClipboardCheck,
      permission: 'approval:manage',
      roles: approvalRoles,
    },
    { title: '待财务审核', count: financeTodo.value, path: '/finance/audit', icon: WalletCards, permission: 'finance:audit', roles: financeRoles },
    { title: '待付款登记', count: paymentTodo.value, path: '/finance/payment', icon: WalletCards, permission: 'finance:payment', roles: paymentRoles },
  ].filter((item) => auth.hasRole(item.roles) && auth.hasPermission(item.permission)),
);

async function loadDashboard() {
  data.value = (await systemApi.dashboard(auth.user ?? undefined)) as DashboardPayload;
  const tasks: Promise<void>[] = [];
  if (auth.hasPermission('approval:manage')) {
    tasks.push(
      approvalApi.page({ pageNo: 1, pageSize: 1 }, auth.user ?? undefined).then((page) => {
        approvalTodo.value = Number(page.total ?? 0);
      }).catch(() => {
        approvalTodo.value = 0;
      }),
    );
  }
  if (auth.hasPermission('finance:audit')) {
    tasks.push(
      financeApi.auditPage({ pageNo: 1, pageSize: 1 }).then((page) => {
        financeTodo.value = Number(page.total ?? 0);
      }).catch(() => {
        financeTodo.value = 0;
      }),
    );
  }
  if (auth.hasPermission('finance:payment')) {
    tasks.push(
      financeApi.paymentTodo({ pageNo: 1, pageSize: 1 }).then((page) => {
        paymentTodo.value = Number(page.total ?? 0);
      }).catch(() => {
        paymentTodo.value = 0;
      }),
    );
  }
  await Promise.all(tasks);
}

onMounted(loadDashboard);
</script>

<style scoped>
.todo-list,
.quick-actions {
  display: grid;
  gap: 10px;
}

.todo-item,
.quick-action {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 46px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
  color: var(--text);
  cursor: pointer;
}

.todo-item {
  justify-content: space-between;
  padding: 10px 12px;
  text-align: left;
}

.todo-item:hover,
.quick-action:hover {
  border-color: #b8d6d2;
  background: var(--accent-weak);
}

.todo-item span {
  flex: 1;
  display: grid;
  gap: 3px;
}

.todo-item strong {
  font-size: 20px;
  line-height: 1;
}

.todo-item em {
  color: var(--muted);
  font-style: normal;
  font-size: 12px;
}

.quick-actions {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.quick-action {
  justify-content: center;
  padding: 0 10px;
  font-weight: 700;
}

.empty-state.small {
  min-height: 92px;
}
</style>
