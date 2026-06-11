import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import type { RoleCode } from '@/types';
import { useAuthStore } from '@/stores/auth';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    roles?: RoleCode[];
    permission?: string;
    hidden?: boolean;
  }
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登录', hidden: true },
  },
  {
    path: '/',
    component: () => import('@/layout/AppLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/DashboardView.vue'),
        meta: { title: '工作台' },
      },
      {
        path: 'reimbursements',
        name: 'reimbursements',
        component: () => import('@/views/reimbursement/ReimbursementList.vue'),
        meta: { title: '我的报销', permission: 'expense:query' },
      },
      {
        path: 'reimbursements/new',
        name: 'reimbursement-new',
        component: () => import('@/views/reimbursement/ReimbursementWorkbench.vue'),
        meta: { title: '新建报销', permission: 'expense:add' },
      },
      {
        path: 'reimbursements/:id',
        name: 'reimbursement-detail',
        component: () => import('@/views/reimbursement/ReimbursementWorkbench.vue'),
        meta: { title: '报销详情', permission: 'expense:query' },
      },
      {
        path: 'approval/tasks',
        name: 'approval-tasks',
        component: () => import('@/views/approval/ApprovalTasks.vue'),
        meta: { title: '审批任务', permission: 'approval:manage', roles: ['dept_leader', 'dept_manager', 'general_manager', 'finance_manager', 'admin'] },
      },
      {
        path: 'finance/audit',
        name: 'finance-audit',
        component: () => import('@/views/finance/FinanceAudit.vue'),
        meta: { title: '财务审核', permission: 'finance:audit', roles: ['finance_manager', 'finance_staff', 'admin'] },
      },
      {
        path: 'finance/payment',
        name: 'finance-payment',
        component: () => import('@/views/finance/PaymentRegister.vue'),
        meta: { title: '付款登记', permission: 'finance:payment', roles: ['finance_staff', 'admin'] },
      },
      {
        path: 'ai/desk',
        name: 'ai-desk',
        component: () => import('@/views/ai/AiDesk.vue'),
        meta: { title: 'AI 助手', permission: 'ai:manage' },
      },
      {
        path: 'system',
        name: 'system-admin',
        component: () => import('@/views/system/SystemAdmin.vue'),
        meta: { title: '系统配置', permission: 'system:manage', roles: ['admin'] },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.name !== 'login' && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.name === 'login' && auth.isLoggedIn) {
    return { name: 'dashboard' };
  }
  if (!auth.hasRole(to.meta.roles) || !auth.hasPermission(to.meta.permission)) {
    return { name: 'dashboard' };
  }
  document.title = `${to.meta.title ?? '工作台'} - 远程财务报销 AI Agent 系统`;
  return true;
});

export default router;
