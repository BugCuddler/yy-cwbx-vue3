import http from './http';
import { mockApi } from '@/data/mock';
import type {
  AiReviewRecord,
  ApprovalRecord,
  ApprovalTask,
  ApprovalTaskDetail,
  Attachment,
  ChatAnswer,
  DictData,
  DictType,
  FinanceAuditDetail,
  KnowledgeDoc,
  KnowledgeIndexResult,
  PageResult,
  PaymentDetail,
  PaymentRecord,
  Reimbursement,
  ReimbursementDetailItem,
  Role,
  RoleCode,
  UserInfo,
} from '@/types';
import { roleLabels } from '@/utils/constants';

type ApiRecord = Record<string, unknown>;

const useMock = import.meta.env.VITE_USE_MOCK !== 'false';

const roleCatalog: Role[] = [
  { id: 1, roleName: '普通员工', roleCode: 'employee', roleDesc: '普通报销申请人员', status: 1 },
  { id: 2, roleName: '部门负责人', roleCode: 'dept_leader', roleDesc: '负责部门内报销审批', status: 1 },
  { id: 3, roleName: '部门经理', roleCode: 'dept_manager', roleDesc: '负责较大金额审批', status: 1 },
  { id: 4, roleName: '总经理', roleCode: 'general_manager', roleDesc: '负责大额报销审批', status: 1 },
  { id: 5, roleName: '财务主管', roleCode: 'finance_manager', roleDesc: '负责财务主管审批和财务风控', status: 1 },
  { id: 6, roleName: '财务人员', roleCode: 'finance_staff', roleDesc: '负责财务审核和付款登记', status: 1 },
  { id: 7, roleName: '系统管理员', roleCode: 'admin', roleDesc: '系统配置和权限维护', status: 1 },
];

const permissionCatalog: Record<RoleCode, string[]> = {
  employee: ['expense:manage', 'expense:add', 'expense:update', 'expense:submit', 'expense:withdraw', 'expense:query', 'ai:manage', 'ai:ocr:recognize', 'ai:chat:ask'],
  dept_leader: ['expense:manage', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'ai:manage', 'ai:chat:ask'],
  dept_manager: ['expense:manage', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'ai:manage', 'ai:chat:ask'],
  general_manager: ['expense:manage', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'ai:manage', 'ai:chat:ask'],
  finance_manager: ['expense:manage', 'expense:query', 'approval:manage', 'approval:pass', 'approval:reject', 'finance:manage', 'finance:audit', 'ai:manage', 'ai:chat:ask'],
  finance_staff: ['expense:manage', 'expense:query', 'finance:manage', 'finance:audit', 'finance:payment', 'ai:manage', 'ai:chat:ask'],
  admin: [
    'system:manage',
    'system:user:list',
    'system:role:list',
    'system:permission:list',
    'system:api-key:list',
    'expense:manage',
    'expense:add',
    'expense:update',
    'expense:submit',
    'expense:withdraw',
    'expense:query',
    'approval:manage',
    'approval:pass',
    'approval:reject',
    'approval:amount-rule:list',
    'finance:manage',
    'finance:audit',
    'finance:payment',
    'ai:manage',
    'ai:ocr:recognize',
    'ai:chat:ask',
    'ai:knowledge:list',
    'ai:knowledge:upload',
  ],
};

function mockOrReal<T>(mocker: () => Promise<T>, realer: () => Promise<T>) {
  return useMock ? mocker() : realer();
}

function isRecord(value: unknown): value is ApiRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function arrayOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function numberOf(value: unknown, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback;
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
}

function stringOf(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function knownRole(value: unknown): value is RoleCode {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(roleLabels, value);
}

function splitText(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item)).filter(Boolean);
  if (typeof value !== 'string' || !value.trim()) return [];
  return value
    .split(/[;；,，\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function compact(payload: ApiRecord) {
  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined && value !== null && value !== ''));
}

function pageOf<T>(raw: unknown, mapper: (item: unknown) => T): PageResult<T> {
  const source = isRecord(raw) ? raw : {};
  const rawItems = arrayOf(source.result).length ? arrayOf(source.result) : arrayOf(source.records).length ? arrayOf(source.records) : arrayOf(source.list);
  const pageNo = numberOf(source.pageNo, 1);
  const pageSize = numberOf(source.pageSize, 10);
  const result = rawItems.map(mapper);
  const total = numberOf(source.total, result.length);
  const totalPages = numberOf(source.totalPages, pageSize > 0 ? Math.ceil(total / pageSize) : 0);
  return {
    pageNo,
    pageSize,
    total,
    totalPages,
    result,
    start: numberOf(source.start, result.length ? (pageNo - 1) * pageSize + 1 : 0),
    end: numberOf(source.end, result.length ? (pageNo - 1) * pageSize + result.length : 0),
  };
}

function normalizeAttachment(raw: unknown): Attachment {
  const item = isRecord(raw) ? raw : {};
  return {
    id: numberOf(item.id ?? item.fileId),
    businessId: item.businessId == null ? undefined : numberOf(item.businessId),
    businessType: stringOf(item.businessType) || undefined,
    uploaderId: numberOf(item.uploaderId),
    originalName: stringOf(item.originalName),
    fileName: stringOf(item.fileName),
    fileUrl: stringOf(item.fileUrl) || undefined,
    fileType: stringOf(item.fileType),
    fileSize: numberOf(item.fileSize),
    fileSuffix: stringOf(item.fileSuffix),
    status: numberOf(item.status, 1),
    createTime: stringOf(item.createTime, new Date().toISOString()),
  };
}

function normalizeDetail(raw: unknown): ReimbursementDetailItem {
  const item = isRecord(raw) ? raw : {};
  return {
    id: item.id == null ? undefined : numberOf(item.id),
    reimbursementId: item.reimbursementId == null ? undefined : numberOf(item.reimbursementId),
    expenseTypeId: item.expenseTypeId == null ? undefined : numberOf(item.expenseTypeId),
    expenseDate: stringOf(item.expenseDate) || undefined,
    amount: numberOf(item.amount),
    invoiceNo: stringOf(item.invoiceNo) || undefined,
    invoiceCode: stringOf(item.invoiceCode) || undefined,
    description: stringOf(item.description) || stringOf(item.goodsName) || undefined,
    attachmentId: item.attachmentId == null ? undefined : numberOf(item.attachmentId),
    aiSourceFlag: item.aiSourceFlag == null ? undefined : numberOf(item.aiSourceFlag),
  };
}

function normalizeReimbursement(raw: unknown): Reimbursement {
  const item = isRecord(raw) ? raw : {};
  const details = arrayOf(item.details).length ? arrayOf(item.details) : arrayOf(item.detailList);
  const attachmentList = arrayOf(item.attachmentList).map(normalizeAttachment);
  return {
    id: numberOf(item.id ?? item.reimbursementId),
    reimbursementNo: stringOf(item.reimbursementNo),
    title: stringOf(item.title, '未命名报销单'),
    applicantId: numberOf(item.applicantId),
    applicantName: stringOf(item.applicantName) || undefined,
    departmentId: numberOf(item.departmentId),
    departmentName: stringOf(item.departmentName) || undefined,
    expenseTypeId: numberOf(item.expenseTypeId),
    expenseTypeName: stringOf(item.expenseTypeName) || undefined,
    projectId: item.projectId == null ? undefined : numberOf(item.projectId),
    projectName: stringOf(item.projectName) || undefined,
    paymentAccountId: item.paymentAccountId == null ? undefined : numberOf(item.paymentAccountId),
    payeeAccountSnapshot: stringOf(item.payeeAccountSnapshot) || undefined,
    totalAmount: numberOf(item.totalAmount),
    expenseDate: stringOf(item.expenseDate) || undefined,
    reason: stringOf(item.reason) || undefined,
    status: numberOf(item.status),
    statusName: stringOf(item.statusName),
    currentNodeId: item.currentNodeId == null ? undefined : numberOf(item.currentNodeId),
    currentApproverId: item.currentApproverId == null ? undefined : numberOf(item.currentApproverId),
    processId: item.processId == null ? undefined : numberOf(item.processId),
    aiFillFlag: numberOf(item.aiFillFlag),
    aiPrecheckFlag: numberOf(item.aiPrecheckFlag),
    submitTime: stringOf(item.submitTime) || undefined,
    finishTime: stringOf(item.finishTime) || undefined,
    createTime: stringOf(item.createTime, new Date().toISOString()),
    details: details.map(normalizeDetail),
    attachmentList,
  };
}

function normalizeOcr(raw: unknown) {
  const item = isRecord(raw) ? raw : {};
  const invoice = isRecord(item.invoice)
    ? item.invoice
    : compact({
        invoiceNo: item.invoiceNo,
        invoiceCode: item.invoiceCode,
        invoiceDate: item.invoiceDate,
        totalAmount: item.totalAmount,
        sellerName: item.sellerName,
        buyerName: item.buyerName,
        goodsName: item.goodsName,
        expenseTypeCode: item.expenseType ?? item.expenseTypeCode,
        summary: item.aiSummary,
        rawText: item.rawText,
        confidenceLevel: item.confidenceLevel,
      });
  return {
    id: numberOf(item.id ?? item.ocrRecordId ?? item.attachmentId),
    ocrRecordId: item.ocrRecordId == null ? undefined : numberOf(item.ocrRecordId),
    attachmentId: numberOf(item.attachmentId),
    success: item.success !== false && numberOf(item.recognizeStatus, 1) !== 2,
    fileName: stringOf(item.fileName),
    fileType: stringOf(item.fileType),
    recognizeType: stringOf(item.recognizeType),
    invoice,
    errorMessage: stringOf(item.errorMessage) || undefined,
    confirmStatus: item.confirmStatus == null ? 0 : numberOf(item.confirmStatus),
    createTime: stringOf(item.createTime) || undefined,
  };
}

function normalizeReview(raw: unknown, fallback: Partial<AiReviewRecord> = {}): AiReviewRecord {
  const item = isRecord(raw) ? raw : {};
  const hardRuleCheckResult = isRecord(item.hardRuleCheckResult)
    ? {
        passed: item.hardRuleCheckResult.passed !== false,
        riskLevel: knownRisk(item.hardRuleCheckResult.riskLevel) ? item.hardRuleCheckResult.riskLevel : 'low',
        riskPoints: splitText(item.hardRuleCheckResult.riskPoints),
        suggestions: splitText(item.hardRuleCheckResult.suggestions),
      }
    : undefined;
  return {
    id: numberOf(item.id ?? item.reviewRecordId ?? fallback.id),
    reimbursementId: numberOf(item.reimbursementId ?? fallback.reimbursementId),
    userId: numberOf(item.userId ?? fallback.userId),
    reviewType: stringOf(item.reviewType, fallback.reviewType ?? 'precheck') as AiReviewRecord['reviewType'],
    riskLevel: knownRisk(item.riskLevel) ? item.riskLevel : 'low',
    riskPoints: splitText(item.riskPoints),
    suggestion: stringOf(item.suggestion) || stringOf(item.errorMessage) || '暂无 AI 建议',
    passRecommend: item.passRecommend !== false,
    matchedPolicies: arrayOf(item.matchedPolicies).map((policy) => {
      const source = isRecord(policy) ? policy : {};
      return {
        vectorId: stringOf(source.vectorId) || undefined,
        docId: source.docId == null ? undefined : numberOf(source.docId),
        chunkId: source.chunkId == null ? undefined : numberOf(source.chunkId),
        sourceType: stringOf(source.sourceType) || undefined,
        chunkTitle: stringOf(source.chunkTitle, '制度片段'),
        chunkContent: stringOf(source.chunkContent),
        similarityScore: source.similarityScore == null ? undefined : numberOf(source.similarityScore),
      };
    }),
    hardRuleCheckResult,
    status: numberOf(item.status, 1),
    createTime: stringOf(item.createTime, new Date().toISOString()),
  };
}

function knownRisk(value: unknown): value is 'low' | 'medium' | 'high' {
  return value === 'low' || value === 'medium' || value === 'high';
}

function normalizeApprovalTask(raw: unknown): ApprovalTask {
  const item = isRecord(raw) ? raw : {};
  return {
    id: numberOf(item.id),
    reimbursementId: numberOf(item.reimbursementId),
    processId: numberOf(item.processId),
    nodeId: numberOf(item.nodeId),
    nodeName: stringOf(item.nodeName),
    approverId: numberOf(item.approverId),
    taskStatus: numberOf(item.taskStatus),
    approvalOpinion: stringOf(item.approvalOpinion) || undefined,
    approvalTime: stringOf(item.approvalTime) || undefined,
    createTime: stringOf(item.createTime, new Date().toISOString()),
    updateTime: stringOf(item.updateTime) || undefined,
  };
}

function normalizeApprovalRecord(raw: unknown): ApprovalRecord {
  const item = isRecord(raw) ? raw : {};
  return {
    id: numberOf(item.id),
    reimbursementId: numberOf(item.reimbursementId),
    taskId: item.taskId == null ? undefined : numberOf(item.taskId),
    processId: numberOf(item.processId),
    nodeId: numberOf(item.nodeId),
    nodeName: stringOf(item.nodeName),
    approverId: numberOf(item.approverId),
    approvalStatus: numberOf(item.approvalStatus),
    approvalOpinion: stringOf(item.approvalOpinion) || undefined,
    aiSuggestionId: item.aiSuggestionId == null ? undefined : numberOf(item.aiSuggestionId),
    approvalTime: stringOf(item.approvalTime),
    createTime: stringOf(item.createTime, new Date().toISOString()),
  };
}

function normalizeApprovalDetail(raw: unknown): ApprovalTaskDetail {
  const item = isRecord(raw) ? raw : {};
  return {
    task: normalizeApprovalTask(item.task),
    reimbursement: normalizeReimbursement(item.reimbursement),
    attachmentList: arrayOf(item.attachmentList).map(normalizeAttachment),
    ocrRecordList: arrayOf(item.ocrRecordList).map(normalizeOcr),
    precheckRecordList: arrayOf(item.precheckRecordList).map((record) => normalizeReview(record, { reviewType: 'precheck' })),
    approvalSuggestRecordList: arrayOf(item.approvalSuggestRecordList).map((record) => normalizeReview(record, { reviewType: 'approval_suggest' })),
    approvalRecordList: arrayOf(item.approvalRecordList).map(normalizeApprovalRecord),
  };
}

function normalizeFinanceDetail(raw: unknown): FinanceAuditDetail {
  const item = isRecord(raw) ? raw : {};
  return {
    reimbursement: normalizeReimbursement(item.reimbursement),
    ocrRecordList: arrayOf(item.ocrRecordList).map(normalizeOcr),
    precheckRecordList: arrayOf(item.precheckRecordList).map((record) => normalizeReview(record, { reviewType: 'precheck' })),
    financeSuggestRecordList: arrayOf(item.financeSuggestRecordList).map((record) => normalizeReview(record, { reviewType: 'finance_suggest' })),
    auditRecord: isRecord(item.auditRecord) ? (item.auditRecord as FinanceAuditDetail['auditRecord']) : undefined,
  };
}

function normalizePaymentDetail(raw: unknown): PaymentDetail {
  const item = isRecord(raw) ? raw : {};
  return {
    reimbursement: normalizeReimbursement(item.reimbursement),
    paymentRecord: isRecord(item.paymentRecord) ? normalizePaymentRecord(item.paymentRecord) : undefined,
  };
}

function normalizePaymentRecord(raw: unknown): PaymentRecord {
  const item = isRecord(raw) ? raw : {};
  return {
    id: numberOf(item.id),
    paymentNo: stringOf(item.paymentNo),
    reimbursementId: numberOf(item.reimbursementId),
    paymentAmount: numberOf(item.paymentAmount),
    paymentMethod: stringOf(item.paymentMethod),
    payerId: numberOf(item.payerId),
    payerAccount: stringOf(item.payerAccount),
    paymentAccountId: numberOf(item.paymentAccountId),
    payeeAccountSnapshot: stringOf(item.payeeAccountSnapshot),
    paymentVoucherId: numberOf(item.paymentVoucherId),
    paymentTime: stringOf(item.paymentTime),
    remark: stringOf(item.remark) || undefined,
    createTime: stringOf(item.createTime, new Date().toISOString()),
  };
}

function roleCodesFromIds(roleIds: unknown): RoleCode[] {
  return arrayOf(roleIds)
    .map((id) => roleCatalog.find((role) => role.id === numberOf(id))?.roleCode)
    .filter((role): role is RoleCode => Boolean(role));
}

function normalizeUser(raw: unknown): UserInfo {
  const item = isRecord(raw) ? raw : {};
  const roles = arrayOf(item.roles).filter(knownRole);
  const roleIds = arrayOf(item.roleIds);
  const normalizedRoles = roles.length ? roles : roleCodesFromIds(roleIds);
  const permissions = arrayOf(item.permissions).map(String).filter(Boolean);
  return {
    userId: numberOf(item.userId ?? item.id),
    username: stringOf(item.username),
    realName: stringOf(item.realName) || stringOf(item.username),
    gender: item.gender == null ? undefined : numberOf(item.gender),
    phone: stringOf(item.phone) || undefined,
    email: stringOf(item.email) || undefined,
    employeeNo: stringOf(item.employeeNo) || undefined,
    departmentId: item.departmentId == null ? undefined : numberOf(item.departmentId),
    avatarUrl: stringOf(item.avatarUrl) || undefined,
    status: item.status == null ? undefined : numberOf(item.status),
    roleIds: roleIds.map((id) => numberOf(id)).filter(Boolean),
    tokenName: stringOf(item.tokenName) || undefined,
    tokenValue: stringOf(item.tokenValue) || undefined,
    roles: normalizedRoles,
    permissions: permissions.length ? permissions : [...new Set(normalizedRoles.flatMap((role) => permissionCatalog[role]))],
  };
}

function normalizeDictType(raw: unknown): DictType {
  const item = isRecord(raw) ? raw : {};
  return {
    id: numberOf(item.id),
    dictName: stringOf(item.dictName),
    dictCode: stringOf(item.dictCode),
    description: stringOf(item.description) || undefined,
    status: numberOf(item.status, 1),
    createTime: stringOf(item.createTime) || undefined,
    updateTime: stringOf(item.updateTime) || undefined,
  };
}

function normalizeDictData(raw: unknown): DictData {
  const item = isRecord(raw) ? raw : {};
  return {
    id: numberOf(item.id),
    dictTypeId: numberOf(item.dictTypeId),
    dictCode: stringOf(item.dictCode),
    dictLabel: stringOf(item.dictLabel),
    dictValue: stringOf(item.dictValue),
    sortOrder: numberOf(item.sortOrder),
    remark: stringOf(item.remark) || undefined,
    status: numberOf(item.status, 1),
    createTime: stringOf(item.createTime) || undefined,
    updateTime: stringOf(item.updateTime) || undefined,
  };
}

function normalizeKnowledgeIndex(raw: unknown): KnowledgeIndexResult {
  const item = isRecord(raw) ? raw : {};
  return {
    docId: numberOf(item.docId),
    fileId: numberOf(item.fileId),
    success: item.success !== false,
    chunkCount: numberOf(item.chunkCount),
    vectorIds: arrayOf(item.vectorIds).map(String).filter(Boolean),
    errorMessage: stringOf(item.errorMessage) || undefined,
  };
}

function reimbursementPayload(payload: Partial<Reimbursement> & { details?: ReimbursementDetailItem[] }) {
  const details = (payload.details ?? [])
    .filter((item) => numberOf(item.amount) > 0)
    .map((item) =>
      compact({
        id: item.id,
        reimbursementId: item.reimbursementId,
        expenseTypeId: item.expenseTypeId ?? payload.expenseTypeId,
        expenseDate: item.expenseDate ?? payload.expenseDate,
        amount: numberOf(item.amount),
        invoiceNo: item.invoiceNo?.trim(),
        invoiceCode: item.invoiceCode?.trim(),
        description: item.description?.trim(),
        attachmentId: item.attachmentId,
      }),
    );

  return compact({
    id: payload.id,
    title: payload.title?.trim(),
    departmentId: payload.departmentId,
    expenseTypeId: payload.expenseTypeId,
    projectId: payload.projectId,
    paymentAccountId: payload.paymentAccountId,
    expenseDate: payload.expenseDate,
    reason: payload.reason?.trim(),
    details: details.length ? details : undefined,
  });
}

function requireUser(user?: UserInfo) {
  if (!user?.userId) {
    throw new Error('用户信息缺失，请重新登录后再操作');
  }
  return user;
}

async function silent<T>(task: () => Promise<T>, fallback: T) {
  try {
    return await task();
  } catch {
    return fallback;
  }
}

export const authApi = {
  login: (payload: { username: string; password: string }) =>
    mockOrReal(() => mockApi.login(payload.username, payload.password), async () => normalizeUser(await http.post('/auth/login', payload))),
  logout: () => mockOrReal(() => mockApi.logout(), () => http.post('/auth/logout')),
  userInfo: () => mockOrReal(() => mockApi.userInfo(), async () => normalizeUser(await http.get('/auth/user-info'))) as Promise<UserInfo>,
};

export const reimbursementApi = {
  types: () => mockOrReal(() => mockApi.listExpenseTypes(), () => http.get('/baoxiaoyewu/reimbursement/type/list')),
  page: (params: Record<string, unknown>, user?: UserInfo) =>
    mockOrReal(
      () => mockApi.listReimbursements(params, user),
      async () => pageOf<Reimbursement>(await http.get('/baoxiaoyewu/reimbursement/page', { params: compact(params) }), normalizeReimbursement),
    ) as Promise<PageResult<Reimbursement>>,
  detail: (id: number) =>
    mockOrReal(
      () => mockApi.reimbursementDetail(id),
      async () => {
        const detail = normalizeReimbursement(await http.get(`/baoxiaoyewu/reimbursement/detail/${id}`));
        detail.attachmentList = await silent(() => ossApi.list({ businessId: id, businessType: 'reimbursement' }), detail.attachmentList ?? []);
        return detail;
      },
    ) as Promise<Reimbursement>,
  saveDraft: (payload: Partial<Reimbursement> & { details?: ReimbursementDetailItem[] }, user?: UserInfo) =>
    mockOrReal(() => mockApi.saveDraft(payload, user), () => http.post('/baoxiaoyewu/reimbursement/draft/save', reimbursementPayload(payload))),
  create: (payload: Partial<Reimbursement> & { details?: ReimbursementDetailItem[] }, user?: UserInfo) =>
    mockOrReal(() => mockApi.saveDraft(payload, user), () => http.post('/baoxiaoyewu/reimbursement/create', reimbursementPayload(payload))),
  update: (payload: Partial<Reimbursement> & { id: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.updateReimbursement(payload, user), () => http.put('/baoxiaoyewu/reimbursement/update', reimbursementPayload(payload) as ApiRecord & { id: number })),
  submit: (id: number, user?: UserInfo) => mockOrReal(() => mockApi.submitReimbursement(id, user), () => http.post(`/baoxiaoyewu/reimbursement/submit/${id}`)),
  withdraw: (id: number, user?: UserInfo) => mockOrReal(() => mockApi.withdrawReimbursement(id, user), () => http.post(`/baoxiaoyewu/reimbursement/withdraw/${id}`)),
  delete: (id: number, user?: UserInfo) => mockOrReal(() => mockApi.deleteReimbursement(id, user), () => http.delete(`/baoxiaoyewu/reimbursement/delete/${id}`)),
  addDetail: (payload: ReimbursementDetailItem & { reimbursementId: number }) => http.post('/baoxiaoyewu/reimbursement/detail/add', compact(payload as unknown as ApiRecord)),
  updateDetail: (payload: ReimbursementDetailItem & { id: number }) => http.put('/baoxiaoyewu/reimbursement/detail/update', compact(payload as unknown as ApiRecord)),
  deleteDetail: (detailId: number) => http.delete(`/baoxiaoyewu/reimbursement/detail/delete/${detailId}`),
  relateAttachments: (payload: { reimbursementId?: number; detailId?: number; attachmentIds: number[] }) =>
    mockOrReal(() => Promise.resolve(true), () => http.post('/baoxiaoyewu/reimbursement/attachment/relate', payload)),
  backendAutoFill: (id: number, attachmentIds: number[]) => http.post(`/baoxiaoyewu/reimbursement/ai/auto-fill/${id}`, { attachmentIds }),
  precheck: (id: number, user?: UserInfo) =>
    mockOrReal(
      () => mockApi.precheckReimbursement(id, user),
      async () => {
        const currentUser = requireUser(user);
        const result = (await http.post('/agent/review/precheck', { reimbursementId: id, userId: currentUser.userId })) as ApiRecord;
        return {
          ...result,
          reviewResult: normalizeReview(result.reviewResult, {
            id: numberOf(result.reviewRecordId),
            reimbursementId: id,
            userId: currentUser.userId,
            reviewType: 'precheck',
          }),
        };
      },
    ),
};

export const ossApi = {
  upload: (file: File, businessId?: number, businessType?: string, user?: UserInfo) => {
    if (useMock) return mockApi.uploadFile(file, businessId, businessType, user).then(normalizeAttachment);
    const form = new FormData();
    form.append('file', file);
    if (businessId) form.append('businessId', String(businessId));
    if (businessType) form.append('businessType', businessType);
    return http.post('/oss/file/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then(normalizeAttachment);
  },
  bind: (request: { fileId: number; businessId: number; businessType: string }) =>
    mockOrReal(() => Promise.resolve(true), () => http.post('/oss/file/bind', request)),
  page: (request: Record<string, unknown>) =>
    mockOrReal(
      () => mockApi.listFiles(request).then((files) => pageOf(files, normalizeAttachment)),
      async () => pageOf<Attachment>(await http.post('/oss/file/page', compact(request)), normalizeAttachment),
    ),
  list: (request: { businessId?: number; businessType?: string }) =>
    mockOrReal(
      () => mockApi.listFiles(request),
      async () => {
        if (!request.businessId || !request.businessType) return [];
        return arrayOf(await http.post('/oss/file/list', request)).map(normalizeAttachment);
      },
    ) as Promise<Attachment[]>,
  detail: (fileId: number) => mockOrReal(() => mockApi.listFiles({}).then((files) => files.find((file) => file.id === fileId) as Attachment), async () => normalizeAttachment(await http.get(`/oss/file/detail/${fileId}`))),
  url: (fileId: number) => http.get(`/oss/file/url/${fileId}`) as Promise<string>,
  delete: (fileId: number) =>
    mockOrReal(() => Promise.resolve(true), () => http.delete('/oss/file/delete', { data: { fileId } })),
};

export const aiApi = {
  recognize: (payload: { attachmentId: number; reimbursementId?: number; businessType?: string }, user?: UserInfo) =>
    mockOrReal(
      () => mockApi.recognizeFile(payload, user),
      async () =>
        normalizeOcr(
          await http.post('/agent/recognition/recognize', {
            attachmentId: payload.attachmentId,
            reimbursementId: payload.reimbursementId,
            userId: requireUser(user).userId,
            businessType: payload.businessType ?? 'invoice',
          }),
        ),
    ),
  autoFill: (payload: { attachmentIds: number[]; departmentId?: number; paymentAccountId?: number; projectId?: number }, user?: UserInfo) =>
    mockOrReal(
      () => mockApi.autoFill(payload, user),
      async () => {
        const currentUser = requireUser(user);
        const departmentId = payload.departmentId ?? currentUser.departmentId;
        if (!departmentId) throw new Error('请先选择所属部门，再使用 AI 自动填表');
        return http.post('/agent/reimbursement/auto-fill', {
          attachmentIds: payload.attachmentIds,
          userId: currentUser.userId,
          departmentId,
          projectId: payload.projectId,
          paymentAccountId: payload.paymentAccountId,
        });
      },
    ),
  ask: (question: string, chatType: string, user?: UserInfo) =>
    mockOrReal(() => mockApi.chatAsk(question, chatType, user), () => http.post('/agent/chat/ask', { userId: requireUser(user).userId, question, chatType })) as Promise<ChatAnswer>,
  docs: () =>
    mockOrReal(
      () => mockApi.listKnowledgeDocs(),
      async () => {
        const files = pageOf<Attachment>(await http.post('/oss/file/page', { businessType: 'policy', pageNo: 1, pageSize: 100 }), normalizeAttachment).result;
        return files.map<KnowledgeDoc>((file) => ({
          id: file.id,
          docName: file.originalName,
          docType: file.fileSuffix,
          sourceType: 'policy',
          category: file.businessType,
          fileId: file.id,
          uploadUserId: file.uploaderId,
          parseStatus: 1,
          vectorStatus: 1,
          chunkCount: 0,
          description: '已上传制度文件，可发起解析并生成向量知识库',
          createTime: file.createTime,
        }));
      },
    ) as Promise<KnowledgeDoc[]>,
  index: (fileId: number, category: string, description: string, user?: UserInfo) =>
    mockOrReal(
      () => mockApi.indexKnowledge(fileId, category, description, user),
      async () =>
        normalizeKnowledgeIndex(
          await http.post('/agent/knowledge/index', {
            fileId,
            uploadUserId: requireUser(user).userId,
            sourceType: 'policy',
            category,
            businessId: fileId,
            businessType: 'policy',
            description,
          }),
        ),
    ) as Promise<KnowledgeIndexResult>,
};

export const approvalApi = {
  page: (request: Record<string, unknown>, user?: UserInfo) =>
    mockOrReal(
      () => mockApi.listApprovalTasks(request, user),
      async () => pageOf<ApprovalTask>(await http.post('/approval/task/page', compact({ ...request, approverId: request.approverId ?? user?.userId })), normalizeApprovalTask),
    ),
  detail: (taskId: number) => mockOrReal(() => mockApi.approvalTaskDetail(taskId), async () => normalizeApprovalDetail(await http.get(`/approval/task/detail/${taskId}`))),
  pass: (request: { taskId: number; approvalOpinion?: string; aiSuggestionId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.passApproval(request, user), () => http.post('/approval/task/pass', { ...request, approverId: user?.userId })),
  reject: (request: { taskId: number; approvalOpinion?: string; aiSuggestionId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.rejectApproval(request, user), () => http.post('/approval/task/reject', { ...request, approverId: user?.userId })),
  records: (reimbursementId: number) => mockOrReal(() => mockApi.listApprovalRecords(reimbursementId), () => http.get(`/approval/task/record/list/${reimbursementId}`)),
  amountRules: (request: Record<string, unknown>) => mockOrReal(() => mockApi.listAmountRules(request), async () => pageOf(await http.post('/approval/amount-rule/page', compact(request)), (item) => item as never)),
};

export const financeApi = {
  auditPage: (request: Record<string, unknown>) =>
    mockOrReal(() => mockApi.listFinanceAudit(request), async () => pageOf<Reimbursement>(await http.post('/finance/audit/page', compact(request)), normalizeReimbursement)),
  auditDetail: (reimbursementId: number) =>
    mockOrReal(() => mockApi.financeAuditDetail(reimbursementId), async () => normalizeFinanceDetail(await http.get(`/finance/audit/detail/${reimbursementId}`))) as Promise<FinanceAuditDetail>,
  passAudit: (request: { reimbursementId: number; auditOpinion?: string; aiSuggestionId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.passFinanceAudit(request, user), () => http.post('/finance/audit/pass', { ...request, auditorId: user?.userId })),
  rejectAudit: (request: { reimbursementId: number; auditOpinion?: string; aiSuggestionId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.rejectFinanceAudit(request, user), () => http.post('/finance/audit/reject', { ...request, auditorId: user?.userId })),
  auditRecords: (reimbursementId: number) => http.get(`/finance/audit/record/list/${reimbursementId}`),
  paymentTodo: (request: Record<string, unknown>) =>
    mockOrReal(() => mockApi.listPaymentTodo(request), async () => pageOf<Reimbursement>(await http.post('/finance/payment/todo/page', compact(request)), normalizeReimbursement)),
  paymentDetail: (reimbursementId: number) =>
    mockOrReal(() => mockApi.paymentDetail(reimbursementId), async () => normalizePaymentDetail(await http.get(`/finance/payment/detail/${reimbursementId}`))) as Promise<PaymentDetail>,
  registerPayment: (payload: Record<string, unknown>, user?: UserInfo) =>
    mockOrReal(() => mockApi.registerPayment(payload as never, user), () => http.post('/finance/payment/register', compact({ ...payload, payerId: user?.userId }))),
  paymentRecords: (request: Record<string, unknown>) =>
    mockOrReal(() => mockApi.listPaymentRecords(request), async () => pageOf<PaymentRecord>(await http.post('/finance/payment/record/page', compact(request)), normalizePaymentRecord)),
};

async function realDashboard(user?: UserInfo) {
  const emptyPage = pageOf<Reimbursement>({ result: [], pageNo: 1, pageSize: 10, total: 0 }, normalizeReimbursement);
  const [recentPage, broadPage, rulePage] = await Promise.all([
    silent(() => reimbursementApi.page({ pageNo: 1, pageSize: 6 }, user), emptyPage),
    silent(() => reimbursementApi.page({ pageNo: 1, pageSize: 100 }, user), emptyPage),
    silent(() => approvalApi.amountRules({ pageNo: 1, pageSize: 10, status: 1 }), pageOf({ result: [], pageNo: 1, pageSize: 10, total: 0 }, (item) => item as never)),
  ]);
  const items = broadPage.result;
  return {
    totalAmount: items.reduce((sum, item) => sum + numberOf(item.totalAmount), 0),
    draftCount: items.filter((item) => item.status === 0).length,
    approvingCount: items.filter((item) => item.status === 1).length,
    financeTodo: items.filter((item) => item.status === 2).length,
    paymentTodo: items.filter((item) => item.status === 3).length,
    paidAmount: items.filter((item) => item.status === 4).reduce((sum, item) => sum + numberOf(item.totalAmount), 0),
    riskCount: 0,
    recent: recentPage.result,
    amountRules: rulePage.result,
  };
}

export const systemApi = {
  departments: () => mockOrReal(() => mockApi.listDepartments(), () => http.get('/system/department/list')),
  saveDepartment: (payload: Record<string, unknown>) => http.post('/system/department/save', compact(payload)),
  deleteDepartment: (id: number) => http.delete(`/system/department/delete/${id}`),
  users: (request: Record<string, unknown>) =>
    mockOrReal(
      () => mockApi.systemUsers(request),
      async () => pageOf<UserInfo>(await http.post('/system/user/page', compact({ ...request, realName: request.realName ?? request.username })), normalizeUser),
    ),
  userDetail: (id: number) => http.get(`/system/user/detail/${id}`).then(normalizeUser),
  saveUser: async (payload: Record<string, unknown>) =>
    mockOrReal(
      () => mockApi.saveUser(payload as never),
      async () => {
        const existingUserId = payload.id ?? payload.userId;
        const userBody = compact({
          id: existingUserId,
          username: payload.username,
          realName: payload.realName,
          gender: payload.gender,
          phone: payload.phone,
          email: payload.email,
          employeeNo: payload.employeeNo,
          departmentId: payload.departmentId,
          avatarUrl: payload.avatarUrl,
          status: payload.status ?? 1,
        });
        const userId = existingUserId
          ? numberOf(await http.post('/system/user/save', userBody))
          : numberOf(
              await http.post(
                '/auth/register',
                compact({
                  username: payload.username,
                  password: payload.password,
                  realName: payload.realName,
                  gender: payload.gender,
                  phone: payload.phone,
                  email: payload.email,
                  employeeNo: payload.employeeNo,
                  departmentId: payload.departmentId,
                  avatarUrl: payload.avatarUrl,
                }),
              ),
            );
        if (!existingUserId && payload.status === 0) {
          await http.post('/system/user/save', { ...userBody, id: userId, status: 0 });
        }
        const roleIds = arrayOf(payload.roleIds).map((id) => numberOf(id)).filter(Boolean);
        await http.post('/system/relation/user-role/bind', { userId, roleIds });
        return userId;
      },
    ),
  deleteUser: (id: number) => http.delete(`/system/user/delete/${id}`),
  roles: () => mockOrReal(() => mockApi.listRoles(), async () => roleCatalog),
  permissions: () => mockOrReal(() => mockApi.listPermissions(), () => http.get('/system/permission/list')),
  savePermission: (payload: Record<string, unknown>) => http.post('/system/permission/save', compact(payload)),
  deletePermission: (id: number) => http.delete(`/system/permission/delete/${id}`),
  bindUserRoles: (userId: number, roleIds: number[]) => http.post('/system/relation/user-role/bind', { userId, roleIds }),
  listUserRoleIds: (userId: number) => http.get(`/system/relation/user-role/list/${userId}`),
  bindRolePermissions: (roleId: number, permissionIds: number[]) => http.post('/system/relation/role-permission/bind', { roleId, permissionIds }),
  listRolePermissionIds: (roleId: number) => http.get(`/system/relation/role-permission/list/${roleId}`),
  logs: (request: Record<string, unknown>) =>
    mockOrReal(
      () => mockApi.listOperationLogs(request),
      async () => pageOf(await http.post('/system/operation-log/page', compact({ ...request, moduleName: request.moduleName ?? request.keyword })), (item) => item as never),
    ),
  apiKeys: (request: Record<string, unknown>) => mockOrReal(() => mockApi.apiKeys(request), async () => pageOf(await http.post('/system/api-key/page', compact(request)), (item) => item as never)),
  saveApiKey: (payload: Record<string, unknown>) => http.post('/system/api-key/save', compact(payload)),
  deleteApiKey: (id: number) => http.delete(`/system/api-key/delete/${id}`),
  configs: (request: Record<string, unknown>) => http.post('/system/config/page', compact(request)),
  saveConfig: (payload: Record<string, unknown>) => http.post('/system/config/save', compact(payload)),
  deleteConfig: (id: number) => http.delete(`/system/config/delete/${id}`),
  dictTypes: (params: Record<string, unknown>) =>
    mockOrReal(
      () =>
        Promise.resolve([
          { id: 1, dictName: '付款方式', dictCode: 'payment_method', description: '财务付款方式', status: 1 },
          { id: 2, dictName: '账户类型', dictCode: 'account_type', description: '员工收款账户类型', status: 1 },
          { id: 3, dictName: '文件业务类型', dictCode: 'file_business_type', description: '附件绑定业务类型', status: 1 },
        ]).then((items) => items.map(normalizeDictType)),
      async () => arrayOf(await http.get('/system/dict/type/list', { params: compact(params) })).map(normalizeDictType),
    ) as Promise<DictType[]>,
  saveDictType: (payload: Record<string, unknown>) => http.post('/system/dict/type/save', compact(payload)),
  deleteDictType: (id: number) => http.delete(`/system/dict/type/delete/${id}`),
  dictData: (dictCode: string, status?: number) =>
    mockOrReal(
      () => {
        const mockData: Record<string, DictData[]> = {
          payment_method: [
            { id: 1, dictTypeId: 1, dictCode: 'payment_method', dictLabel: '银行转账', dictValue: 'bank_transfer', sortOrder: 1, status: 1 },
            { id: 2, dictTypeId: 1, dictCode: 'payment_method', dictLabel: '支付宝', dictValue: 'alipay', sortOrder: 2, status: 1 },
            { id: 3, dictTypeId: 1, dictCode: 'payment_method', dictLabel: '微信', dictValue: 'wechat', sortOrder: 3, status: 1 },
          ],
        };
        return Promise.resolve((mockData[dictCode] ?? []).filter((item) => status == null || item.status === status));
      },
      async () => arrayOf(await http.get(`/system/dict/data/list/${dictCode}`, { params: compact({ status }) })).map(normalizeDictData).sort((a, b) => a.sortOrder - b.sortOrder),
    ) as Promise<DictData[]>,
  saveDictData: (payload: Record<string, unknown>) => http.post('/system/dict/data/save', compact(payload)),
  deleteDictData: (id: number) => http.delete(`/system/dict/data/delete/${id}`),
  amountRules: (request: Record<string, unknown>) => approvalApi.amountRules(request),
  dashboard: (user?: UserInfo) => mockOrReal(() => mockApi.dashboard(user), () => realDashboard(user)),
  meta: () => mockApi.meta(),
};
