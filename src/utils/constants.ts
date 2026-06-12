import type { RoleCode } from '@/types';

export const roleLabels: Record<RoleCode, string> = {
  employee: '普通员工',
  dept_leader: '部门负责人',
  dept_manager: '部门经理',
  general_manager: '总经理',
  finance_manager: '财务主管',
  finance_staff: '财务人员',
  admin: '系统管理员',
};

export const reimbursementStatuses = [
  { value: 0, label: '草稿', type: 'info' },
  { value: 1, label: '审批中', type: 'warning' },
  { value: 2, label: '待财务审核', type: 'warning' },
  { value: 3, label: '待付款', type: 'primary' },
  { value: 4, label: '已付款', type: 'success' },
  { value: 5, label: '已驳回', type: 'danger' },
  { value: 6, label: '已撤回', type: 'info' },
  { value: 7, label: '已作废', type: 'info' },
] as const;

export const taskStatuses = [
  { value: 0, label: '待审批', type: 'warning' },
  { value: 1, label: '已通过', type: 'success' },
  { value: 2, label: '已驳回', type: 'danger' },
  { value: 3, label: '已取消', type: 'info' },
  { value: 4, label: '已跳过', type: 'info' },
] as const;

export const riskLabels = {
  low: { label: '低风险', type: 'success' },
  medium: { label: '中风险', type: 'warning' },
  high: { label: '高风险', type: 'danger' },
} as const;

export const paymentMethods = ['银行转账', '企业网银', '现金', '支付宝', '微信'];

export const defaultAccounts = [
  { id: 1, label: '普通员工 / 中国工商银行 / 6222 **** 0000' },
  { id: 2, label: '部门负责人 / 中国建设银行 / 6222 **** 0001' },
  { id: 3, label: '财务备用金 / 建设银行 / 6217 **** 0033' },
];

export const processNodesByAmount = [
  { max: 500, name: '小额流程', nodes: ['部门负责人审批', '财务审核'] },
  { max: 3000, name: '中额流程', nodes: ['部门负责人审批', '财务主管审批', '财务审核'] },
  { max: 10000, name: '较大金额流程', nodes: ['部门负责人审批', '部门经理审批', '财务主管审批', '财务审核'] },
  { max: Number.POSITIVE_INFINITY, name: '大额流程', nodes: ['部门负责人审批', '部门经理审批', '总经理审批', '财务主管审批', '财务审核'] },
];
