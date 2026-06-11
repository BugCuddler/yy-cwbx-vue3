import type { Component } from 'vue';
import type { RoleCode } from '@/types';
import {
  Bot,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Settings,
  WalletCards,
} from 'lucide-vue-next';

export interface MenuItem {
  path: string;
  title: string;
  permission?: string;
  roles?: RoleCode[];
  icon: Component;
  children?: MenuItem[];
}

export const appMenus: MenuItem[] = [
  { path: '/dashboard', title: '工作台', icon: LayoutDashboard },
  { path: '/reimbursements', title: '我的报销', permission: 'expense:query', icon: FileText },
  {
    path: '/approval/tasks',
    title: '审批任务',
    permission: 'approval:manage',
    roles: ['dept_leader', 'dept_manager', 'general_manager', 'finance_manager', 'admin'],
    icon: ClipboardCheck,
  },
  {
    path: '/finance/audit',
    title: '财务中心',
    permission: 'finance:manage',
    roles: ['finance_manager', 'finance_staff', 'admin'],
    icon: WalletCards,
    children: [
      { path: '/finance/audit', title: '财务审核', permission: 'finance:audit', roles: ['finance_manager', 'finance_staff', 'admin'], icon: ClipboardCheck },
      { path: '/finance/payment', title: '付款登记', permission: 'finance:payment', roles: ['finance_staff', 'admin'], icon: WalletCards },
    ],
  },
  { path: '/ai/desk', title: 'AI 助手', permission: 'ai:manage', icon: Bot },
  { path: '/system', title: '系统配置', permission: 'system:manage', roles: ['admin'], icon: Settings },
];
