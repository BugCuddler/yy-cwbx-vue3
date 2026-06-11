import dayjs from 'dayjs';
import type {
  AiReviewRecord,
  AmountRule,
  ApprovalRecord,
  ApprovalTask,
  ApprovalTaskDetail,
  Attachment,
  ChatAnswer,
  Department,
  ExpenseType,
  FinanceAuditDetail,
  KnowledgeDoc,
  OcrRecord,
  OperationLog,
  PageResult,
  PaymentDetail,
  PaymentRecord,
  Permission,
  Reimbursement,
  ReimbursementDetailItem,
  Role,
  RoleCode,
  UserInfo,
} from '@/types';
import { defaultAccounts, reimbursementStatuses, roleLabels } from '@/utils/constants';

const now = () => dayjs().format('YYYY-MM-DD HH:mm:ss');
const today = () => dayjs().format('YYYY-MM-DD');

function pageOf<T>(items: T[], pageNo = 1, pageSize = 10): PageResult<T> {
  const start = (pageNo - 1) * pageSize;
  const result = items.slice(start, start + pageSize);
  return {
    pageNo,
    pageSize,
    total: items.length,
    totalPages: Math.ceil(items.length / pageSize),
    result,
    start: start + 1,
    end: start + result.length,
  };
}

function statusName(status: number) {
  return reimbursementStatuses.find((item) => item.value === status)?.label ?? '未知';
}

function delay<T>(value: T, ms = 180): Promise<T> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(value), ms);
  });
}

const rolePermissionMap: Record<RoleCode, string[]> = {
  employee: ['expense:manage', 'expense:add', 'expense:update', 'expense:submit', 'expense:withdraw', 'expense:query', 'ai:manage', 'ai:ocr:recognize', 'ai:chat:ask'],
  dept_leader: ['expense:manage', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'ai:manage', 'ai:chat:ask'],
  dept_manager: ['expense:manage', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'ai:manage', 'ai:chat:ask'],
  general_manager: ['expense:manage', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'ai:manage', 'ai:chat:ask'],
  finance_manager: ['expense:manage', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'finance:manage', 'finance:audit', 'ai:manage', 'ai:chat:ask'],
  finance_staff: ['expense:manage', 'expense:query', 'finance:manage', 'finance:audit', 'finance:payment', 'ai:manage', 'ai:chat:ask'],
  admin: ['system:manage', 'system:user:list', 'system:role:list', 'system:permission:list', 'system:api-key:list', 'expense:manage', 'expense:add', 'expense:update', 'expense:submit', 'expense:withdraw', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'approval:amount-rule:list', 'finance:manage', 'finance:audit', 'finance:payment', 'ai:manage', 'ai:ocr:recognize', 'ai:chat:ask', 'ai:knowledge:list', 'ai:knowledge:upload'],
};

const departments: Department[] = [
  { id: 1, parentId: 0, deptName: '总经办', deptCode: 'CEO', managerId: 6, sortOrder: 1, status: 1 },
  { id: 2, parentId: 0, deptName: '财务部', deptCode: 'FIN', managerId: 2, sortOrder: 2, status: 1 },
  { id: 3, parentId: 0, deptName: '研发部', deptCode: 'RND', managerId: 5, sortOrder: 3, status: 1 },
  { id: 4, parentId: 3, deptName: 'Agent 产品组', deptCode: 'AGENT', managerId: 4, sortOrder: 4, status: 1 },
];

const roles: Role[] = [
  { id: 1, roleName: '普通员工', roleCode: 'employee', roleDesc: '普通报销申请人员', status: 1 },
  { id: 2, roleName: '部门负责人', roleCode: 'dept_leader', roleDesc: '负责部门内报销审批', status: 1 },
  { id: 3, roleName: '部门经理', roleCode: 'dept_manager', roleDesc: '负责较大金额审批', status: 1 },
  { id: 4, roleName: '总经理', roleCode: 'general_manager', roleDesc: '负责大额报销审批', status: 1 },
  { id: 5, roleName: '财务主管', roleCode: 'finance_manager', roleDesc: '负责财务主管审批和财务风控', status: 1 },
  { id: 6, roleName: '财务人员', roleCode: 'finance_staff', roleDesc: '负责财务审核和付款登记', status: 1 },
  { id: 7, roleName: '系统管理员', roleCode: 'admin', roleDesc: '系统配置和权限维护', status: 1 },
];

const users: UserInfo[] = [
  { userId: 1, username: 'admin', realName: '系统管理员', phone: '13800000000', email: 'admin@example.com', employeeNo: 'EMP0001', departmentId: 1, roles: ['admin'], permissions: rolePermissionMap.admin },
  { userId: 2, username: 'finance_manager', realName: '财务主管', phone: '13800000001', email: 'finance_manager@example.com', employeeNo: 'EMP0002', departmentId: 2, roles: ['finance_manager'], permissions: rolePermissionMap.finance_manager },
  { userId: 3, username: 'finance_staff', realName: '财务人员', phone: '13800000002', email: 'finance_staff@example.com', employeeNo: 'EMP0003', departmentId: 2, roles: ['finance_staff'], permissions: rolePermissionMap.finance_staff },
  { userId: 4, username: 'dept_leader', realName: '部门负责人', phone: '13800000003', email: 'dept_leader@example.com', employeeNo: 'EMP0004', departmentId: 3, roles: ['dept_leader'], permissions: rolePermissionMap.dept_leader },
  { userId: 5, username: 'dept_manager', realName: '部门经理', phone: '13800000004', email: 'dept_manager@example.com', employeeNo: 'EMP0005', departmentId: 3, roles: ['dept_manager'], permissions: rolePermissionMap.dept_manager },
  { userId: 6, username: 'general_manager', realName: '总经理', phone: '13800000005', email: 'general_manager@example.com', employeeNo: 'EMP0006', departmentId: 1, roles: ['general_manager'], permissions: rolePermissionMap.general_manager },
  { userId: 7, username: 'employee', realName: '普通员工', phone: '13800000006', email: 'employee@example.com', employeeNo: 'EMP0007', departmentId: 3, roles: ['employee'], permissions: rolePermissionMap.employee },
  { userId: 8, username: 'zhangsan', realName: '张三', phone: '13800000008', email: 'zhangsan@example.com', employeeNo: 'EMP0008', departmentId: 4, roles: ['employee'], permissions: rolePermissionMap.employee },
];

const permissions: Permission[] = [
  { id: 1, permissionName: '系统管理', permissionCode: 'system:manage', permissionType: 1, parentId: 0, path: '/system', icon: 'Settings', sortOrder: 1, status: 1 },
  { id: 2, permissionName: '用户管理', permissionCode: 'system:user:list', permissionType: 1, parentId: 1, path: '/system/user', icon: 'Users', sortOrder: 2, status: 1 },
  { id: 3, permissionName: '角色管理', permissionCode: 'system:role:list', permissionType: 1, parentId: 1, path: '/system/role', icon: 'Shield', sortOrder: 3, status: 1 },
  { id: 4, permissionName: '权限管理', permissionCode: 'system:permission:list', permissionType: 1, parentId: 1, path: '/system/permission', icon: 'KeyRound', sortOrder: 4, status: 1 },
  { id: 10, permissionName: '报销管理', permissionCode: 'expense:manage', permissionType: 1, parentId: 0, path: '/reimbursements', icon: 'ReceiptText', sortOrder: 10, status: 1 },
  { id: 20, permissionName: '审批管理', permissionCode: 'approval:manage', permissionType: 1, parentId: 0, path: '/approval/tasks', icon: 'ClipboardCheck', sortOrder: 20, status: 1 },
  { id: 30, permissionName: '财务管理', permissionCode: 'finance:manage', permissionType: 1, parentId: 0, path: '/finance/audit', icon: 'WalletCards', sortOrder: 30, status: 1 },
  { id: 40, permissionName: 'AI智能模块', permissionCode: 'ai:manage', permissionType: 1, parentId: 0, path: '/ai/desk', icon: 'Sparkles', sortOrder: 40, status: 1 },
];

const expenseTypes: ExpenseType[] = [
  { id: 1, typeName: '差旅费', typeCode: 'travel', needInvoice: 1, singleLimitAmount: 5000, description: '住宿、出差补贴等差旅支出' },
  { id: 2, typeName: '交通费', typeCode: 'traffic', needInvoice: 1, singleLimitAmount: 3000, description: '机票、火车票、打车、油费等' },
  { id: 3, typeName: '办公费', typeCode: 'office', needInvoice: 1, singleLimitAmount: 2000, description: '办公用品、耗材、设备配件' },
  { id: 4, typeName: '招待费', typeCode: 'entertain', needInvoice: 1, singleLimitAmount: 5000, description: '客户招待、业务餐费' },
  { id: 5, typeName: '通讯费', typeCode: 'communication', needInvoice: 1, singleLimitAmount: 800, description: '话费、网络费' },
  { id: 6, typeName: '培训费', typeCode: 'training', needInvoice: 1, singleLimitAmount: 8000, description: '课程、会议、认证考试' },
  { id: 7, typeName: '项目费', typeCode: 'project', needInvoice: 1, singleLimitAmount: 10000, description: '项目采购和项目执行费用' },
  { id: 8, typeName: '其他', typeCode: 'other', needInvoice: 0, singleLimitAmount: 1000, description: '其他合规小额支出' },
];

const amountRules: AmountRule[] = [
  { id: 1, ruleName: '小额报销审批规则', minAmount: 0, maxAmount: 500, processId: 1, processName: '小额报销审批流程', description: '金额小于等于500元，部门负责人审批后进入财务审核', status: 1 },
  { id: 2, ruleName: '中额报销审批规则', minAmount: 500.01, maxAmount: 3000, processId: 2, processName: '中额报销审批流程', description: '增加财务主管审批', status: 1 },
  { id: 3, ruleName: '较大金额审批规则', minAmount: 3000.01, maxAmount: 10000, processId: 3, processName: '较大金额审批流程', description: '增加部门经理审批和财务主管审批', status: 1 },
  { id: 4, ruleName: '大额报销审批规则', minAmount: 10000.01, processId: 4, processName: '大额报销审批流程', description: '增加总经理审批', status: 1 },
];

const attachments: Attachment[] = [
  { id: 1, businessId: 3, businessType: 'reimbursement', uploaderId: 7, originalName: '差旅住宿发票.pdf', fileName: 'travel-hotel.pdf', fileType: 'application/pdf', fileSize: 672_000, fileSuffix: 'pdf', status: 1, createTime: now() },
  { id: 2, businessId: 4, businessType: 'reimbursement', uploaderId: 8, originalName: '培训报名回执.xlsx', fileName: 'training.xlsx', fileType: 'application/vnd.ms-excel', fileSize: 245_000, fileSuffix: 'xlsx', status: 1, createTime: now() },
  { id: 3, businessId: 0, businessType: 'policy', uploaderId: 1, originalName: '员工差旅报销制度.docx', fileName: 'policy-travel.docx', fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', fileSize: 512_000, fileSuffix: 'docx', status: 1, createTime: now() },
];

const reimbursements: Reimbursement[] = [
  {
    id: 1,
    reimbursementNo: 'BX202606110001',
    title: '上海客户拜访交通费',
    applicantId: 7,
    applicantName: '普通员工',
    departmentId: 3,
    departmentName: '研发部',
    expenseTypeId: 2,
    expenseTypeName: '交通费',
    paymentAccountId: 2,
    payeeAccountSnapshot: defaultAccounts[1].label,
    totalAmount: 286,
    expenseDate: today(),
    reason: '客户现场需求沟通往返打车',
    status: 0,
    statusName: '草稿',
    aiFillFlag: 0,
    aiPrecheckFlag: 0,
    createTime: now(),
    details: [{ id: 1, reimbursementId: 1, expenseTypeId: 2, expenseDate: today(), amount: 286, invoiceNo: '044002400111', invoiceCode: '31002699', description: '往返客户现场打车', aiSourceFlag: 0 }],
  },
  {
    id: 2,
    reimbursementNo: 'BX202606110002',
    title: 'Agent 项目办公用品',
    applicantId: 7,
    applicantName: '普通员工',
    departmentId: 3,
    departmentName: '研发部',
    expenseTypeId: 3,
    expenseTypeName: '办公费',
    paymentAccountId: 2,
    payeeAccountSnapshot: defaultAccounts[1].label,
    totalAmount: 1280,
    expenseDate: dayjs().subtract(2, 'day').format('YYYY-MM-DD'),
    reason: '项目会议白板、转接线和耗材',
    status: 1,
    statusName: '审批中',
    currentNodeId: 3,
    currentApproverId: 4,
    processId: 2,
    aiFillFlag: 1,
    aiPrecheckFlag: 1,
    submitTime: now(),
    createTime: now(),
    details: [{ id: 2, reimbursementId: 2, expenseTypeId: 3, expenseDate: today(), amount: 1280, invoiceNo: '044002400222', invoiceCode: '31002700', description: '项目办公用品', attachmentId: 1, aiSourceFlag: 1 }],
  },
  {
    id: 3,
    reimbursementNo: 'BX202606110003',
    title: '北京差旅住宿费',
    applicantId: 7,
    applicantName: '普通员工',
    departmentId: 3,
    departmentName: '研发部',
    expenseTypeId: 1,
    expenseTypeName: '差旅费',
    paymentAccountId: 2,
    payeeAccountSnapshot: defaultAccounts[1].label,
    totalAmount: 4680,
    expenseDate: dayjs().subtract(5, 'day').format('YYYY-MM-DD'),
    reason: '北京客户驻场三天住宿',
    status: 2,
    statusName: '待财务审核',
    processId: 3,
    aiFillFlag: 1,
    aiPrecheckFlag: 1,
    submitTime: dayjs().subtract(4, 'day').format('YYYY-MM-DD HH:mm:ss'),
    createTime: dayjs().subtract(5, 'day').format('YYYY-MM-DD HH:mm:ss'),
    details: [{ id: 3, reimbursementId: 3, expenseTypeId: 1, expenseDate: dayjs().subtract(5, 'day').format('YYYY-MM-DD'), amount: 4680, invoiceNo: '110025588880', invoiceCode: '11002700', description: '住宿费，三晚', attachmentId: 1, aiSourceFlag: 1 }],
  },
  {
    id: 4,
    reimbursementNo: 'BX202606110004',
    title: 'LangChain 培训课程',
    applicantId: 8,
    applicantName: '张三',
    departmentId: 4,
    departmentName: 'Agent 产品组',
    expenseTypeId: 6,
    expenseTypeName: '培训费',
    paymentAccountId: 1,
    payeeAccountSnapshot: defaultAccounts[0].label,
    totalAmount: 8600,
    expenseDate: dayjs().subtract(8, 'day').format('YYYY-MM-DD'),
    reason: '团队 RAG 能力提升课程',
    status: 3,
    statusName: '待付款',
    processId: 3,
    aiFillFlag: 0,
    aiPrecheckFlag: 1,
    submitTime: dayjs().subtract(7, 'day').format('YYYY-MM-DD HH:mm:ss'),
    createTime: dayjs().subtract(8, 'day').format('YYYY-MM-DD HH:mm:ss'),
    details: [{ id: 4, reimbursementId: 4, expenseTypeId: 6, expenseDate: dayjs().subtract(8, 'day').format('YYYY-MM-DD'), amount: 8600, invoiceNo: '330042900771', invoiceCode: '33002666', description: 'AI 应用开发培训', attachmentId: 2, aiSourceFlag: 0 }],
  },
  {
    id: 5,
    reimbursementNo: 'BX202606110005',
    title: '项目云资源采购',
    applicantId: 8,
    applicantName: '张三',
    departmentId: 4,
    departmentName: 'Agent 产品组',
    expenseTypeId: 7,
    expenseTypeName: '项目费',
    paymentAccountId: 1,
    payeeAccountSnapshot: defaultAccounts[0].label,
    totalAmount: 12990,
    expenseDate: dayjs().subtract(10, 'day').format('YYYY-MM-DD'),
    reason: '向量数据库和对象存储资源预充值',
    status: 4,
    statusName: '已付款',
    processId: 4,
    aiFillFlag: 1,
    aiPrecheckFlag: 1,
    submitTime: dayjs().subtract(9, 'day').format('YYYY-MM-DD HH:mm:ss'),
    finishTime: dayjs().subtract(7, 'day').format('YYYY-MM-DD HH:mm:ss'),
    createTime: dayjs().subtract(10, 'day').format('YYYY-MM-DD HH:mm:ss'),
    details: [{ id: 5, reimbursementId: 5, expenseTypeId: 7, expenseDate: dayjs().subtract(10, 'day').format('YYYY-MM-DD'), amount: 12990, invoiceNo: '440099900123', invoiceCode: '44002666', description: '云资源预付费', aiSourceFlag: 1 }],
  },
];

const approvalTasks: ApprovalTask[] = [
  { id: 1, reimbursementId: 2, processId: 2, nodeId: 3, nodeName: '部门负责人审批', approverId: 4, taskStatus: 0, createTime: now() },
];

const approvalRecords: ApprovalRecord[] = [
  { id: 1, reimbursementId: 3, taskId: 10, processId: 3, nodeId: 6, nodeName: '部门负责人审批', approverId: 4, approvalStatus: 1, approvalOpinion: '差旅事项属实，同意。', approvalTime: dayjs().subtract(3, 'day').format('YYYY-MM-DD HH:mm:ss'), createTime: now() },
  { id: 2, reimbursementId: 3, taskId: 11, processId: 3, nodeId: 7, nodeName: '部门经理审批', approverId: 5, approvalStatus: 1, approvalOpinion: '金额较高但符合出差安排。', approvalTime: dayjs().subtract(2, 'day').format('YYYY-MM-DD HH:mm:ss'), createTime: now() },
  { id: 3, reimbursementId: 4, taskId: 12, processId: 3, nodeId: 8, nodeName: '财务主管审批', approverId: 2, approvalStatus: 1, approvalOpinion: '培训预算内，同意进入付款。', approvalTime: dayjs().subtract(1, 'day').format('YYYY-MM-DD HH:mm:ss'), createTime: now() },
];

const ocrRecords: OcrRecord[] = [
  { id: 1, ocrRecordId: 1, attachmentId: 1, success: true, fileName: '差旅住宿发票.pdf', fileType: 'pdf', recognizeType: 'PDF', confirmStatus: 1, createTime: now(), invoice: { invoiceNo: '110025588880', invoiceCode: '11002700', invoiceDate: dayjs().subtract(5, 'day').format('YYYY-MM-DD'), totalAmount: 4680, sellerName: '北京某某酒店有限公司', buyerName: '远程科技有限公司', goodsName: '住宿服务', expenseTypeCode: 'travel', summary: '北京客户驻场住宿费', confidenceLevel: 'high', rawText: '住宿服务 发票号码110025588880 金额4680.00' } },
];

const aiReviews: AiReviewRecord[] = [
  {
    id: 1,
    reimbursementId: 3,
    userId: 7,
    reviewType: 'precheck',
    riskLevel: 'medium',
    riskPoints: ['住宿单日金额可能超过普通员工标准，需要说明原因'],
    suggestion: '建议补充出差审批或客户驻场证明，由部门经理确认后可继续流转。',
    passRecommend: true,
    matchedPolicies: [{ docId: 1, chunkId: 1, chunkTitle: '差旅住宿标准', chunkContent: '普通员工住宿费原则上每日不超过500元，超出标准的部分需要说明原因并经过更高级别审批。', similarityScore: 0.86 }],
    hardRuleCheckResult: { passed: true, riskLevel: 'medium', riskPoints: ['住宿费用偏高'], suggestions: ['上传出差审批单'] },
    status: 1,
    createTime: now(),
  },
  {
    id: 2,
    reimbursementId: 4,
    userId: 2,
    reviewType: 'finance_suggest',
    riskLevel: 'low',
    riskPoints: [],
    suggestion: '票据金额与申请金额一致，付款账户快照完整，可登记付款。',
    passRecommend: true,
    matchedPolicies: [{ docId: 1, chunkId: 2, chunkTitle: '培训费用要求', chunkContent: '培训费用应附课程通知、报名记录或付款凭证，预算内可按流程报销。', similarityScore: 0.79 }],
    status: 1,
    createTime: now(),
  },
];

const paymentRecords: PaymentRecord[] = [
  { id: 1, paymentNo: 'PAY202606110001', reimbursementId: 5, paymentAmount: 12990, paymentMethod: '企业网银', payerId: 3, payerAccount: '远程科技有限公司 / 6222 **** 9000', paymentAccountId: 1, payeeAccountSnapshot: defaultAccounts[0].label, paymentVoucherId: 2, paymentTime: dayjs().subtract(7, 'day').format('YYYY-MM-DD HH:mm:ss'), remark: '已完成网银付款', createTime: now() },
];

const knowledgeDocs: KnowledgeDoc[] = [
  { id: 1, docName: '员工差旅报销制度示例', docType: 'txt', sourceType: 'policy', category: '差旅制度', uploadUserId: 1, parseStatus: 2, vectorStatus: 2, chunkCount: 2, description: '初始化示例制度，包含住宿和交通报销规则', createTime: now() },
];

const logs: OperationLog[] = [
  { id: 1, moduleName: '认证', operationType: '登录', operationDesc: '用户登录系统', operatorId: 7, operatorName: '普通员工', requestUri: '/auth/login', status: 1, createTime: now() },
  { id: 2, moduleName: '报销管理', operationType: '提交', operationDesc: '提交报销单并自动匹配审批流程', operatorId: 7, operatorName: '普通员工', requestUri: '/baoxiaoyewu/reimbursement/submit/3', status: 1, createTime: now() },
  { id: 3, moduleName: 'AI智能模块', operationType: '识别', operationDesc: 'AI 票据识别成功', operatorId: 7, operatorName: '普通员工', requestUri: '/agent/recognition/recognize', status: 1, createTime: now() },
];

function nextId(items: Array<{ id: number }>) {
  return Math.max(0, ...items.map((item) => item.id)) + 1;
}

function getDepartmentName(id?: number) {
  return departments.find((item) => item.id === id)?.deptName;
}

function getExpenseType(id?: number) {
  return expenseTypes.find((item) => item.id === id);
}

function enrichReimbursement(item: Reimbursement): Reimbursement {
  const applicant = users.find((user) => user.userId === item.applicantId);
  const expenseType = getExpenseType(item.expenseTypeId);
  return {
    ...item,
    applicantName: applicant?.realName,
    departmentName: getDepartmentName(item.departmentId),
    expenseTypeName: expenseType?.typeName,
    statusName: statusName(item.status),
    totalAmount: Number(item.details.reduce((sum, detail) => sum + Number(detail.amount || 0), 0).toFixed(2)),
    attachmentList: attachments.filter((attachment) => attachment.businessType === 'reimbursement' && attachment.businessId === item.id),
  };
}

const processNodes: Record<number, Array<{ nodeId: number; name: string; approverId: number; finance: boolean }>> = {
  1: [
    { nodeId: 1, name: '部门负责人审批', approverId: 4, finance: false },
    { nodeId: 2, name: '财务审核', approverId: 3, finance: true },
  ],
  2: [
    { nodeId: 3, name: '部门负责人审批', approverId: 4, finance: false },
    { nodeId: 4, name: '财务主管审批', approverId: 2, finance: false },
    { nodeId: 5, name: '财务审核', approverId: 3, finance: true },
  ],
  3: [
    { nodeId: 6, name: '部门负责人审批', approverId: 4, finance: false },
    { nodeId: 7, name: '部门经理审批', approverId: 5, finance: false },
    { nodeId: 8, name: '财务主管审批', approverId: 2, finance: false },
    { nodeId: 9, name: '财务审核', approverId: 3, finance: true },
  ],
  4: [
    { nodeId: 10, name: '部门负责人审批', approverId: 4, finance: false },
    { nodeId: 11, name: '部门经理审批', approverId: 5, finance: false },
    { nodeId: 12, name: '总经理审批', approverId: 6, finance: false },
    { nodeId: 13, name: '财务主管审批', approverId: 2, finance: false },
    { nodeId: 14, name: '财务审核', approverId: 3, finance: true },
  ],
};

function matchProcess(totalAmount: number) {
  return amountRules.find((rule) => totalAmount >= rule.minAmount && (rule.maxAmount == null || totalAmount <= rule.maxAmount)) ?? amountRules[0];
}

function addLog(moduleName: string, operationType: string, operationDesc: string, user?: UserInfo) {
  logs.unshift({
    id: nextId(logs),
    moduleName,
    operationType,
    operationDesc,
    operatorId: user?.userId ?? 0,
    operatorName: user?.realName ?? '系统',
    requestUri: `mock://${moduleName}/${operationType}`,
    status: 1,
    createTime: now(),
  });
}

function buildReview(reimbursement: Reimbursement, reviewType: AiReviewRecord['reviewType'], userId: number): AiReviewRecord {
  const highAmount = reimbursement.totalAmount > 10000;
  const overLimit = reimbursement.details.some((detail) => {
    const type = getExpenseType(detail.expenseTypeId ?? reimbursement.expenseTypeId);
    return type?.singleLimitAmount && detail.amount > type.singleLimitAmount;
  });
  const missingInvoice = reimbursement.details.some((detail) => !detail.invoiceNo && getExpenseType(detail.expenseTypeId ?? reimbursement.expenseTypeId)?.needInvoice);
  const riskPoints = [
    highAmount ? '金额超过一万元，需要确认预算、合同或项目依据。' : '',
    overLimit ? '存在单笔费用超过对应报销类型限额。' : '',
    missingInvoice ? '存在需要发票但未填写发票号码的明细。' : '',
  ].filter(Boolean);
  const riskLevel: AiReviewRecord['riskLevel'] = highAmount || overLimit ? 'medium' : missingInvoice ? 'high' : 'low';
  return {
    id: nextId(aiReviews),
    reimbursementId: reimbursement.id,
    userId,
    reviewType,
    riskLevel,
    riskPoints,
    suggestion: riskPoints.length > 0 ? '建议补充证明材料并由人工确认后再继续处理。' : '票据信息、金额与制度规则未发现明显冲突，可作为人工审核参考。',
    passRecommend: riskLevel !== 'high',
    matchedPolicies: [
      {
        docId: 1,
        chunkId: 1,
        chunkTitle: '报销合规检查',
        chunkContent: '报销单应提供真实票据，金额超过标准时应补充说明，并按金额规则进入多级审批。',
        similarityScore: 0.83,
      },
    ],
    hardRuleCheckResult: { passed: riskLevel !== 'high', riskLevel, riskPoints, suggestions: riskPoints.length ? ['补充附件或说明', '人工确认 AI 建议'] : ['保留人工审批确认'] },
    status: 1,
    createTime: now(),
  };
}

function createInvoiceFromAttachment(attachment: Attachment): OcrRecord {
  const lowerName = attachment.originalName.toLowerCase();
  const isTravel = lowerName.includes('住宿') || lowerName.includes('差旅') || lowerName.includes('hotel');
  const isOffice = lowerName.includes('办公') || lowerName.includes('office');
  const isTraining = lowerName.includes('培训') || lowerName.includes('training');
  const typeCode = isTraining ? 'training' : isOffice ? 'office' : isTravel ? 'travel' : 'traffic';
  const amount = isTraining ? 3200 : isOffice ? 680 : isTravel ? 1260 : 286;
  const record: OcrRecord = {
    id: nextId(ocrRecords),
    ocrRecordId: nextId(ocrRecords),
    attachmentId: attachment.id,
    success: true,
    fileName: attachment.originalName,
    fileType: attachment.fileSuffix,
    recognizeType: attachment.fileSuffix === 'pdf' ? 'PDF' : attachment.fileSuffix === 'xlsx' ? 'EXCEL' : attachment.fileSuffix === 'docx' ? 'WORD' : 'OCR',
    confirmStatus: 0,
    createTime: now(),
    invoice: {
      invoiceNo: `${dayjs().format('MMDD')}${String(attachment.id).padStart(4, '0')}8899`,
      invoiceCode: `INV${dayjs().format('YYYY')}${attachment.id}`,
      invoiceDate: today(),
      totalAmount: amount,
      sellerName: isTraining ? '智能软件培训中心' : isOffice ? '上海办公用品有限公司' : isTravel ? '城市商务酒店有限公司' : '网约车平台服务有限公司',
      buyerName: '远程科技有限公司',
      goodsName: isTraining ? '培训服务' : isOffice ? '办公用品' : isTravel ? '住宿服务' : '客运服务',
      expenseTypeCode: typeCode,
      summary: `${attachment.originalName.replace(/\.[^.]+$/, '')}自动识别生成`,
      rawText: `AI 识别文本：发票号码、日期、金额、销售方和购买方已抽取。文件：${attachment.originalName}`,
      confidenceLevel: 'high',
    },
  };
  ocrRecords.unshift(record);
  return record;
}

function getSessionUser() {
  const id = Number(localStorage.getItem('yy-cwbx-user-id') || 7);
  return users.find((user) => user.userId === id) ?? users[6];
}

function effectiveUser(user?: UserInfo) {
  if (!user) return getSessionUser();
  const numericId = Number(user.userId);
  if (numericId) {
    const seeded = users.find((item) => item.userId === numericId);
    return seeded ? { ...seeded, ...user, userId: numericId } : { ...user, userId: numericId };
  }
  return users.find((item) => item.username === user.username) ?? getSessionUser();
}

export const mockApi = {
  async login(username: string, password: string) {
    const user = users.find((item) => item.username === username);
    if (!user || (password && password !== '123456')) {
      throw new Error('账号或密码错误，演示账号统一密码为 123456');
    }
    const loginUser = { ...user, tokenName: 'satoken', tokenValue: `mock-token-${user.userId}` };
    localStorage.setItem('yy-cwbx-user-id', String(user.userId));
    addLog('认证', '登录', `${user.realName} 登录系统`, loginUser);
    return delay(loginUser);
  },

  async logout() {
    localStorage.removeItem('yy-cwbx-user-id');
    return delay(true);
  },

  async userInfo() {
    return delay(getSessionUser());
  },

  demoUsers() {
    return users;
  },

  async listExpenseTypes() {
    return delay(expenseTypes);
  },

  async listDepartments() {
    return delay(departments);
  },

  async listReimbursements(query: { pageNo?: number; pageSize?: number; status?: number; keyword?: string }, user = getSessionUser()) {
    const currentUser = effectiveUser(user);
    const isAdmin = currentUser.roles.includes('admin');
    const filtered = reimbursements
      .map(enrichReimbursement)
      .filter((item) => (isAdmin ? true : item.applicantId === currentUser.userId))
      .filter((item) => (query.status == null ? true : item.status === query.status))
      .filter((item) => {
        const keyword = query.keyword?.trim();
        if (!keyword) return true;
        return [item.title, item.reimbursementNo, item.reason, item.statusName].some((value) => value?.includes(keyword));
      })
      .sort((a, b) => b.id - a.id);
    return delay(pageOf(filtered, query.pageNo, query.pageSize));
  },

  async reimbursementDetail(id: number) {
    const item = reimbursements.find((reimbursement) => reimbursement.id === id);
    if (!item) throw new Error('报销单不存在');
    return delay(enrichReimbursement(item));
  },

  async saveDraft(payload: Partial<Reimbursement> & { details?: ReimbursementDetailItem[] }, user = getSessionUser()) {
    const totalAmount = Number((payload.details ?? []).reduce((sum, detail) => sum + Number(detail.amount || 0), 0).toFixed(2));
    if (payload.id) {
      const current = reimbursements.find((item) => item.id === payload.id);
      if (!current) throw new Error('草稿不存在');
      Object.assign(current, payload, {
        totalAmount,
        status: 0,
        statusName: '草稿',
        details: (payload.details ?? current.details).map((detail, index) => ({ ...detail, id: detail.id ?? Date.now() + index, reimbursementId: current.id })),
      });
      addLog('报销管理', '保存草稿', `保存草稿 ${current.reimbursementNo}`, user);
      return delay(current.id);
    }
    const id = nextId(reimbursements);
    const type = getExpenseType(payload.expenseTypeId);
    reimbursements.unshift({
      id,
      reimbursementNo: `BX${dayjs().format('YYYYMMDD')}${String(id).padStart(4, '0')}`,
      title: payload.title || '未命名报销草稿',
      applicantId: user.userId,
      applicantName: user.realName,
      departmentId: payload.departmentId ?? user.departmentId ?? 1,
      departmentName: getDepartmentName(payload.departmentId ?? user.departmentId),
      expenseTypeId: payload.expenseTypeId ?? 8,
      expenseTypeName: type?.typeName,
      projectId: payload.projectId,
      paymentAccountId: payload.paymentAccountId,
      payeeAccountSnapshot: payload.payeeAccountSnapshot || defaultAccounts.find((item) => item.id === payload.paymentAccountId)?.label,
      totalAmount,
      expenseDate: payload.expenseDate || today(),
      reason: payload.reason,
      status: 0,
      statusName: '草稿',
      aiFillFlag: payload.aiFillFlag ?? 0,
      aiPrecheckFlag: 0,
      createTime: now(),
      details: (payload.details ?? []).map((detail, index) => ({ ...detail, id: Date.now() + index, reimbursementId: id })),
    });
    addLog('报销管理', '保存草稿', `新建草稿 ${payload.title}`, user);
    return delay(id);
  },

  async updateReimbursement(payload: Partial<Reimbursement> & { id: number }, user = getSessionUser()) {
    const current = reimbursements.find((item) => item.id === payload.id);
    if (!current) throw new Error('报销单不存在');
    Object.assign(current, payload, {
      expenseTypeName: getExpenseType(payload.expenseTypeId ?? current.expenseTypeId)?.typeName,
      departmentName: getDepartmentName(payload.departmentId ?? current.departmentId),
    });
    addLog('报销管理', '修改', `修改报销单 ${current.reimbursementNo}`, user);
    return delay(true);
  },

  async submitReimbursement(id: number, user = getSessionUser()) {
    const current = reimbursements.find((item) => item.id === id);
    if (!current) throw new Error('报销单不存在');
    current.totalAmount = current.details.reduce((sum, detail) => sum + Number(detail.amount || 0), 0);
    const rule = matchProcess(current.totalAmount);
    const firstNode = processNodes[rule.processId][0];
    current.status = 1;
    current.statusName = statusName(1);
    current.submitTime = now();
    current.processId = rule.processId;
    current.currentNodeId = firstNode.nodeId;
    current.currentApproverId = firstNode.approverId;
    approvalTasks.unshift({ id: nextId(approvalTasks), reimbursementId: id, processId: rule.processId, nodeId: firstNode.nodeId, nodeName: firstNode.name, approverId: firstNode.approverId, taskStatus: 0, createTime: now() });
    const review = buildReview(enrichReimbursement(current), 'precheck', user.userId);
    aiReviews.unshift(review);
    current.aiPrecheckFlag = 1;
    addLog('报销管理', '提交', `提交报销单 ${current.reimbursementNo}，匹配 ${rule.processName}`, user);
    return delay(true);
  },

  async withdrawReimbursement(id: number, user = getSessionUser()) {
    const current = reimbursements.find((item) => item.id === id);
    if (!current) throw new Error('报销单不存在');
    current.status = 6;
    current.statusName = statusName(6);
    current.currentApproverId = undefined;
    current.currentNodeId = undefined;
    approvalTasks.filter((task) => task.reimbursementId === id && task.taskStatus === 0).forEach((task) => {
      task.taskStatus = 3;
    });
    addLog('报销管理', '撤回', `撤回报销单 ${current.reimbursementNo}`, user);
    return delay(true);
  },

  async deleteReimbursement(id: number, user = getSessionUser()) {
    const index = reimbursements.findIndex((item) => item.id === id);
    if (index >= 0) {
      const [deleted] = reimbursements.splice(index, 1);
      addLog('报销管理', '删除', `删除报销单 ${deleted.reimbursementNo}`, user);
    }
    return delay(true);
  },

  async uploadFile(file: File, businessId?: number, businessType?: string, user = getSessionUser()) {
    const suffix = file.name.split('.').pop()?.toLowerCase() || 'file';
    const attachment: Attachment = {
      id: nextId(attachments),
      businessId,
      businessType,
      uploaderId: user.userId,
      originalName: file.name,
      fileName: `${Date.now()}-${file.name}`,
      fileUrl: URL.createObjectURL(file),
      fileType: file.type || suffix,
      fileSize: file.size,
      fileSuffix: suffix,
      status: 1,
      createTime: now(),
    };
    attachments.unshift(attachment);
    addLog('附件管理', '上传', `上传附件 ${file.name}`, user);
    return delay({ fileId: attachment.id, ...attachment });
  },

  async listFiles(request: { businessId?: number; businessType?: string }) {
    return delay(attachments.filter((item) => (request.businessId == null || item.businessId === request.businessId) && (!request.businessType || item.businessType === request.businessType)));
  },

  async recognizeFile(request: { attachmentId: number; reimbursementId?: number }, user = getSessionUser()) {
    const attachment = attachments.find((item) => item.id === request.attachmentId);
    if (!attachment) throw new Error('附件不存在');
    if (request.reimbursementId) {
      attachment.businessId = request.reimbursementId;
      attachment.businessType = 'reimbursement';
    }
    const record = createInvoiceFromAttachment(attachment);
    addLog('AI智能模块', '票据识别', `识别附件 ${attachment.originalName}`, user);
    return delay(record);
  },

  async autoFill(request: { attachmentIds: number[] }, user = getSessionUser()) {
    const records = request.attachmentIds.map((id) => {
      const existing = ocrRecords.find((record) => record.attachmentId === id);
      return existing ?? createInvoiceFromAttachment(attachments.find((attachment) => attachment.id === id)!);
    });
    const items = records.map((record) => {
      const type = expenseTypes.find((expenseType) => expenseType.typeCode === record.invoice?.expenseTypeCode) ?? expenseTypes[7];
      return {
        attachmentId: record.attachmentId,
        ocrRecordId: record.id,
        expenseTypeCode: type.typeCode,
        expenseTypeId: type.id,
        expenseDate: record.invoice?.invoiceDate ?? today(),
        amount: record.invoice?.totalAmount ?? 0,
        invoiceNo: record.invoice?.invoiceNo,
        invoiceCode: record.invoice?.invoiceCode,
        goodsName: record.invoice?.goodsName,
        description: record.invoice?.summary ?? record.invoice?.goodsName,
      };
    });
    const firstType = expenseTypes.find((type) => type.id === items[0]?.expenseTypeId) ?? expenseTypes[7];
    const totalAmount = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    addLog('AI智能模块', '自动填表', `根据 ${request.attachmentIds.length} 个附件生成报销草稿`, user);
    return delay({
      reimbursementId: undefined,
      reimbursementNo: undefined,
      success: true,
      ocrRecordIds: records.map((record) => record.id),
      reimbursement: {
        title: `${firstType.typeName} AI 自动生成报销`,
        applicantId: user.userId,
        departmentId: user.departmentId,
        expenseTypeCode: firstType.typeCode,
        expenseTypeId: firstType.id,
        paymentAccountId: defaultAccounts[0].id,
        totalAmount,
        expenseDate: items[0]?.expenseDate ?? today(),
        reason: records.map((record) => record.invoice?.summary).filter(Boolean).join('；'),
        items,
      },
    });
  },

  async precheckReimbursement(reimbursementId: number, user = getSessionUser()) {
    const current = enrichReimbursement(reimbursements.find((item) => item.id === reimbursementId)!);
    const review = buildReview(current, 'precheck', user.userId);
    aiReviews.unshift(review);
    const target = reimbursements.find((item) => item.id === reimbursementId);
    if (target) target.aiPrecheckFlag = 1;
    addLog('AI智能模块', 'AI预审', `AI 预审报销单 ${current.reimbursementNo}`, user);
    return delay({ reviewRecordId: review.id, reimbursementId, success: true, reviewResult: review });
  },

  async listApprovalTasks(request: { pageNo?: number; pageSize?: number; taskStatus?: number }, user = getSessionUser()) {
    const items = approvalTasks
      .filter((task) => (user.roles.includes('admin') ? true : task.approverId === user.userId))
      .filter((task) => (request.taskStatus == null ? true : task.taskStatus === request.taskStatus))
      .sort((a, b) => b.id - a.id);
    return delay(pageOf(items, request.pageNo, request.pageSize));
  },

  async approvalTaskDetail(taskId: number) {
    const task = approvalTasks.find((item) => item.id === taskId);
    if (!task) throw new Error('审批任务不存在');
    const reimbursement = enrichReimbursement(reimbursements.find((item) => item.id === task.reimbursementId)!);
    const detail: ApprovalTaskDetail = {
      task,
      reimbursement,
      attachmentList: reimbursement.attachmentList ?? [],
      ocrRecordList: ocrRecords.filter((record) => reimbursement.details.some((item) => item.attachmentId === record.attachmentId)),
      precheckRecordList: aiReviews.filter((record) => record.reimbursementId === reimbursement.id && record.reviewType === 'precheck'),
      approvalSuggestRecordList: aiReviews.filter((record) => record.reimbursementId === reimbursement.id && record.reviewType === 'approval_suggest'),
      approvalRecordList: approvalRecords.filter((record) => record.reimbursementId === reimbursement.id),
    };
    if (detail.approvalSuggestRecordList.length === 0) {
      const review = buildReview(reimbursement, 'approval_suggest', task.approverId);
      aiReviews.unshift(review);
      detail.approvalSuggestRecordList = [review];
    }
    return delay(detail);
  },

  async passApproval(request: { taskId: number; approvalOpinion?: string; aiSuggestionId?: number }, user = getSessionUser()) {
    const task = approvalTasks.find((item) => item.id === request.taskId);
    if (!task) throw new Error('审批任务不存在');
    task.taskStatus = 1;
    task.approvalOpinion = request.approvalOpinion;
    task.approvalTime = now();
    approvalRecords.unshift({
      id: nextId(approvalRecords),
      reimbursementId: task.reimbursementId,
      taskId: task.id,
      processId: task.processId,
      nodeId: task.nodeId,
      nodeName: task.nodeName,
      approverId: user.userId,
      approvalStatus: 1,
      approvalOpinion: request.approvalOpinion,
      aiSuggestionId: request.aiSuggestionId,
      approvalTime: now(),
      createTime: now(),
    });
    const reimbursement = reimbursements.find((item) => item.id === task.reimbursementId)!;
    const nodes = processNodes[task.processId];
    const index = nodes.findIndex((node) => node.nodeId === task.nodeId);
    const next = nodes[index + 1];
    if (!next || next.finance) {
      reimbursement.status = 2;
      reimbursement.statusName = statusName(2);
      reimbursement.currentApproverId = 3;
      reimbursement.currentNodeId = next?.nodeId;
    } else {
      reimbursement.currentApproverId = next.approverId;
      reimbursement.currentNodeId = next.nodeId;
      approvalTasks.unshift({ id: nextId(approvalTasks), reimbursementId: task.reimbursementId, processId: task.processId, nodeId: next.nodeId, nodeName: next.name, approverId: next.approverId, taskStatus: 0, createTime: now() });
    }
    addLog('审批管理', '审批通过', `${task.nodeName} 通过`, user);
    return delay(true);
  },

  async rejectApproval(request: { taskId: number; approvalOpinion?: string; aiSuggestionId?: number }, user = getSessionUser()) {
    const task = approvalTasks.find((item) => item.id === request.taskId);
    if (!task) throw new Error('审批任务不存在');
    task.taskStatus = 2;
    task.approvalOpinion = request.approvalOpinion;
    task.approvalTime = now();
    const reimbursement = reimbursements.find((item) => item.id === task.reimbursementId)!;
    reimbursement.status = 5;
    reimbursement.statusName = statusName(5);
    reimbursement.finishTime = now();
    approvalRecords.unshift({
      id: nextId(approvalRecords),
      reimbursementId: task.reimbursementId,
      taskId: task.id,
      processId: task.processId,
      nodeId: task.nodeId,
      nodeName: task.nodeName,
      approverId: user.userId,
      approvalStatus: 2,
      approvalOpinion: request.approvalOpinion,
      aiSuggestionId: request.aiSuggestionId,
      approvalTime: now(),
      createTime: now(),
    });
    addLog('审批管理', '审批驳回', `${task.nodeName} 驳回`, user);
    return delay(true);
  },

  async listApprovalRecords(reimbursementId: number) {
    return delay(approvalRecords.filter((record) => record.reimbursementId === reimbursementId));
  },

  async listFinanceAudit(request: { pageNo?: number; pageSize?: number }) {
    return delay(pageOf(reimbursements.filter((item) => item.status === 2).map(enrichReimbursement), request.pageNo, request.pageSize));
  },

  async financeAuditDetail(reimbursementId: number): Promise<FinanceAuditDetail> {
    const reimbursement = enrichReimbursement(reimbursements.find((item) => item.id === reimbursementId)!);
    let financeSuggestions = aiReviews.filter((record) => record.reimbursementId === reimbursementId && record.reviewType === 'finance_suggest');
    if (financeSuggestions.length === 0) {
      const review = buildReview(reimbursement, 'finance_suggest', 3);
      aiReviews.unshift(review);
      financeSuggestions = [review];
    }
    return delay({
      reimbursement,
      ocrRecordList: ocrRecords.filter((record) => reimbursement.details.some((detail) => detail.attachmentId === record.attachmentId)),
      precheckRecordList: aiReviews.filter((record) => record.reimbursementId === reimbursementId && record.reviewType === 'precheck'),
      financeSuggestRecordList: financeSuggestions,
    });
  },

  async passFinanceAudit(request: { reimbursementId: number; auditOpinion?: string; aiSuggestionId?: number }, user = getSessionUser()) {
    const reimbursement = reimbursements.find((item) => item.id === request.reimbursementId)!;
    reimbursement.status = 3;
    reimbursement.statusName = statusName(3);
    addLog('财务管理', '财务审核通过', `财务审核通过 ${reimbursement.reimbursementNo}`, user);
    return delay(true);
  },

  async rejectFinanceAudit(request: { reimbursementId: number; auditOpinion?: string; aiSuggestionId?: number }, user = getSessionUser()) {
    const reimbursement = reimbursements.find((item) => item.id === request.reimbursementId)!;
    reimbursement.status = 5;
    reimbursement.statusName = statusName(5);
    reimbursement.finishTime = now();
    addLog('财务管理', '财务审核驳回', `财务驳回 ${reimbursement.reimbursementNo}`, user);
    return delay(true);
  },

  async listPaymentTodo(request: { pageNo?: number; pageSize?: number }) {
    return delay(pageOf(reimbursements.filter((item) => item.status === 3).map(enrichReimbursement), request.pageNo, request.pageSize));
  },

  async paymentDetail(reimbursementId: number): Promise<PaymentDetail> {
    return delay({
      reimbursement: enrichReimbursement(reimbursements.find((item) => item.id === reimbursementId)!),
      paymentRecord: paymentRecords.find((record) => record.reimbursementId === reimbursementId),
    });
  },

  async registerPayment(payload: Omit<PaymentRecord, 'id' | 'paymentNo' | 'createTime'>, user = getSessionUser()) {
    const id = nextId(paymentRecords);
    const record: PaymentRecord = {
      id,
      paymentNo: `PAY${dayjs().format('YYYYMMDD')}${String(id).padStart(4, '0')}`,
      createTime: now(),
      ...payload,
      payerId: user.userId,
      paymentTime: payload.paymentTime || now(),
    };
    paymentRecords.unshift(record);
    const reimbursement = reimbursements.find((item) => item.id === payload.reimbursementId);
    if (reimbursement) {
      reimbursement.status = 4;
      reimbursement.statusName = statusName(4);
      reimbursement.finishTime = now();
    }
    addLog('财务管理', '付款登记', `登记付款 ${record.paymentNo}`, user);
    return delay(id);
  },

  async listPaymentRecords(request: { pageNo?: number; pageSize?: number }) {
    return delay(pageOf(paymentRecords, request.pageNo, request.pageSize));
  },

  async chatAsk(question: string, chatType = 'rag', user = getSessionUser()): Promise<ChatAnswer> {
    const chunks = [
      { docId: 1, chunkId: 1, chunkTitle: '差旅住宿标准', chunkContent: '普通员工住宿费原则上每日不超过500元，超出标准的部分需要说明原因并经过更高级别审批。', similarityScore: 0.88 },
      { docId: 1, chunkId: 2, chunkTitle: '交通费用报销要求', chunkContent: '交通费用应提供车票、行程单、发票或支付凭证，超过500元会进入金额分级审批流程。', similarityScore: 0.81 },
    ];
    const answer = question.includes('住宿')
      ? '根据差旅制度，普通员工住宿费原则上每日不超过 500 元；超出部分需要写明原因并经过更高级别审批。AI 可以提示风险，但最终仍由审批人和财务人工确认。'
      : '报销需要确保票据、金额、日期、事由和附件一致。系统会根据总金额自动匹配审批流程，并保留人工审批与财务审核。';
    addLog('AI智能模块', '制度问答', question, user);
    return delay({
      chatRecordId: Date.now(),
      searchRecordId: Date.now() + 1,
      sessionId: `S${user.userId}`,
      question,
      answer,
      matchedChunks: chatType === 'rag' ? chunks : [],
    });
  },

  async listKnowledgeDocs() {
    return delay(knowledgeDocs);
  },

  async indexKnowledge(fileId: number, category: string, description: string, user = getSessionUser()) {
    const file = attachments.find((item) => item.id === fileId);
    const doc: KnowledgeDoc = {
      id: nextId(knowledgeDocs),
      docName: file?.originalName ?? '企业制度文件',
      docType: file?.fileSuffix ?? 'docx',
      sourceType: 'policy',
      category,
      fileId,
      uploadUserId: user.userId,
      parseStatus: 2,
      vectorStatus: 2,
      chunkCount: 6,
      description,
      createTime: now(),
    };
    knowledgeDocs.unshift(doc);
    addLog('AI智能模块', '知识库向量化', `解析并向量化 ${doc.docName}`, user);
    return delay({ docId: doc.id, fileId, success: true, chunkCount: doc.chunkCount, vectorIds: [`vec-${doc.id}-1`, `vec-${doc.id}-2`] });
  },

  async dashboard(user = getSessionUser()) {
    const currentUser = effectiveUser(user);
    const mine = reimbursements.filter((item) => item.applicantId === currentUser.userId || currentUser.roles.includes('admin'));
    return delay({
      totalAmount: mine.reduce((sum, item) => sum + item.totalAmount, 0),
      draftCount: mine.filter((item) => item.status === 0).length,
      approvingCount: mine.filter((item) => item.status === 1).length,
      financeTodo: reimbursements.filter((item) => item.status === 2).length,
      paymentTodo: reimbursements.filter((item) => item.status === 3).length,
      paidAmount: reimbursements.filter((item) => item.status === 4).reduce((sum, item) => sum + item.totalAmount, 0),
      riskCount: aiReviews.filter((item) => item.riskLevel !== 'low').length,
      recent: mine.map(enrichReimbursement).slice(0, 6),
      amountRules,
    });
  },

  async systemUsers(request: { pageNo?: number; pageSize?: number; username?: string; status?: number }) {
    const filtered = users.filter((item) => (!request.username || item.username.includes(request.username) || item.realName.includes(request.username)) && (request.status == null || request.status === 1));
    return delay(pageOf(filtered, request.pageNo, request.pageSize));
  },

  async saveUser(payload: Partial<UserInfo> & { roleIds?: number[] }) {
    if (payload.userId) {
      const current = users.find((item) => item.userId === payload.userId);
      if (current) Object.assign(current, payload);
      return delay(payload.userId);
    }
    const role = roles.find((item) => item.id === payload.roleIds?.[0]) ?? roles[0];
    const user: UserInfo = {
      userId: nextId(users.map((item) => ({ id: item.userId }))),
      username: payload.username || 'new_user',
      realName: payload.realName || '新用户',
      phone: payload.phone,
      email: payload.email,
      employeeNo: payload.employeeNo,
      departmentId: payload.departmentId,
      roles: [role.roleCode],
      permissions: rolePermissionMap[role.roleCode],
    };
    users.push(user);
    return delay(user.userId);
  },

  async listRoles() {
    return delay(roles);
  },

  async listPermissions() {
    return delay(permissions);
  },

  async listAmountRules(request: { pageNo?: number; pageSize?: number; status?: number }) {
    return delay(pageOf(amountRules.filter((item) => request.status == null || item.status === request.status), request.pageNo, request.pageSize));
  },

  async listOperationLogs(request: { pageNo?: number; pageSize?: number; keyword?: string }) {
    const filtered = logs.filter((item) => !request.keyword || item.moduleName.includes(request.keyword) || item.operationDesc.includes(request.keyword) || item.operatorName.includes(request.keyword));
    return delay(pageOf(filtered, request.pageNo, request.pageSize));
  },

  async apiKeys(request: { pageNo?: number; pageSize?: number }) {
    return delay(pageOf([
      { id: 1, serviceName: 'OCR 识别服务', serviceCode: 'ocr', provider: 'OpenAI', keyMask: 'sk-****-ocr', modelName: 'gpt-4.1', embeddingModel: 'text-embedding-v4', status: 1, remark: '票据识别' },
      { id: 2, serviceName: '制度问答模型', serviceCode: 'policy_qa', provider: 'OpenAI', keyMask: 'sk-****-rag', modelName: 'gpt-4.1', embeddingModel: 'text-embedding-v4', status: 1, remark: 'RAG 问答' },
    ], request.pageNo, request.pageSize));
  },

  meta() {
    return {
      users,
      roles,
      departments,
      expenseTypes,
      permissions,
      amountRules,
      rolePermissionMap,
      roleLabels,
    };
  },
};
