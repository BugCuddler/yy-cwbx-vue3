import http from './http';
import { mockApi } from '@/data/mock';
import type {
  Attachment,
  FinanceAuditDetail,
  KnowledgeDoc,
  PageResult,
  PaymentDetail,
  Reimbursement,
  ReimbursementDetailItem,
  UserInfo,
} from '@/types';

const useMock = import.meta.env.VITE_USE_MOCK !== 'false';

function mockOrReal<T>(mocker: () => Promise<T>, realer: () => Promise<T>) {
  return useMock ? mocker() : realer();
}

export const authApi = {
  login: (payload: { username: string; password: string }) =>
    mockOrReal(() => mockApi.login(payload.username, payload.password), () => http.post('/auth/login', payload)),
  logout: () => mockOrReal(() => mockApi.logout(), () => http.post('/auth/logout')),
  userInfo: () => mockOrReal(() => mockApi.userInfo(), () => http.get('/auth/user-info')) as Promise<UserInfo>,
};

export const reimbursementApi = {
  types: () => mockOrReal(() => mockApi.listExpenseTypes(), () => http.get('/baoxiaoyewu/reimbursement/type/list')),
  page: (params: Record<string, unknown>, user?: UserInfo) =>
    mockOrReal(() => mockApi.listReimbursements(params, user), () => http.get('/baoxiaoyewu/reimbursement/page', { params })) as Promise<PageResult<Reimbursement>>,
  detail: (id: number) => mockOrReal(() => mockApi.reimbursementDetail(id), () => http.get(`/baoxiaoyewu/reimbursement/detail/${id}`)) as Promise<Reimbursement>,
  saveDraft: (payload: Partial<Reimbursement> & { details?: ReimbursementDetailItem[] }, user?: UserInfo) =>
    mockOrReal(() => mockApi.saveDraft(payload, user), () => http.post('/baoxiaoyewu/reimbursement/draft/save', payload)),
  create: (payload: Partial<Reimbursement> & { details?: ReimbursementDetailItem[] }, user?: UserInfo) =>
    mockOrReal(() => mockApi.saveDraft(payload, user), () => http.post('/baoxiaoyewu/reimbursement/create', payload)),
  update: (payload: Partial<Reimbursement> & { id: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.updateReimbursement(payload, user), () => http.put('/baoxiaoyewu/reimbursement/update', payload)),
  submit: (id: number, user?: UserInfo) => mockOrReal(() => mockApi.submitReimbursement(id, user), () => http.post(`/baoxiaoyewu/reimbursement/submit/${id}`)),
  withdraw: (id: number, user?: UserInfo) => mockOrReal(() => mockApi.withdrawReimbursement(id, user), () => http.post(`/baoxiaoyewu/reimbursement/withdraw/${id}`)),
  delete: (id: number, user?: UserInfo) => mockOrReal(() => mockApi.deleteReimbursement(id, user), () => http.delete(`/baoxiaoyewu/reimbursement/delete/${id}`)),
  precheck: (id: number, user?: UserInfo) => mockOrReal(() => mockApi.precheckReimbursement(id, user), () => http.post('/agent/review/precheck', { reimbursementId: id, userId: user?.userId })),
};

export const ossApi = {
  upload: (file: File, businessId?: number, businessType?: string, user?: UserInfo) => {
    if (useMock) return mockApi.uploadFile(file, businessId, businessType, user);
    const form = new FormData();
    form.append('file', file);
    if (businessId) form.append('businessId', String(businessId));
    if (businessType) form.append('businessType', businessType);
    return http.post('/oss/file/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  list: (request: { businessId?: number; businessType?: string }) =>
    mockOrReal(() => mockApi.listFiles(request), () => http.post('/oss/file/list', request)) as Promise<Attachment[]>,
};

export const aiApi = {
  recognize: (payload: { attachmentId: number; reimbursementId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.recognizeFile(payload, user), () => http.post('/agent/recognition/recognize', { ...payload, userId: user?.userId, businessType: 'invoice' })),
  autoFill: (payload: { attachmentIds: number[] }, user?: UserInfo) =>
    mockOrReal(() => mockApi.autoFill(payload, user), () => http.post('/agent/reimbursement/auto-fill', { ...payload, userId: user?.userId, departmentId: user?.departmentId })),
  ask: (question: string, chatType: string, user?: UserInfo) =>
    mockOrReal(() => mockApi.chatAsk(question, chatType, user), () => http.post('/agent/chat/ask', { userId: user?.userId, question, chatType })),
  docs: () => mockOrReal(() => mockApi.listKnowledgeDocs(), () => http.post('/oss/file/page', { businessType: 'policy' })) as Promise<KnowledgeDoc[]>,
  index: (fileId: number, category: string, description: string, user?: UserInfo) =>
    mockOrReal(() => mockApi.indexKnowledge(fileId, category, description, user), () => http.post('/agent/knowledge/index', { fileId, uploadUserId: user?.userId, sourceType: 'policy', category, description })),
};

export const approvalApi = {
  page: (request: Record<string, unknown>, user?: UserInfo) =>
    mockOrReal(() => mockApi.listApprovalTasks(request, user), () => http.post('/approval/task/page', request)),
  detail: (taskId: number) => mockOrReal(() => mockApi.approvalTaskDetail(taskId), () => http.get(`/approval/task/detail/${taskId}`)),
  pass: (request: { taskId: number; approvalOpinion?: string; aiSuggestionId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.passApproval(request, user), () => http.post('/approval/task/pass', request)),
  reject: (request: { taskId: number; approvalOpinion?: string; aiSuggestionId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.rejectApproval(request, user), () => http.post('/approval/task/reject', request)),
  records: (reimbursementId: number) => mockOrReal(() => mockApi.listApprovalRecords(reimbursementId), () => http.get(`/approval/task/record/list/${reimbursementId}`)),
  amountRules: (request: Record<string, unknown>) => mockOrReal(() => mockApi.listAmountRules(request), () => http.post('/approval/amount-rule/page', request)),
};

export const financeApi = {
  auditPage: (request: Record<string, unknown>) => mockOrReal(() => mockApi.listFinanceAudit(request), () => http.post('/finance/audit/page', request)),
  auditDetail: (reimbursementId: number) => mockOrReal(() => mockApi.financeAuditDetail(reimbursementId), () => http.get(`/finance/audit/detail/${reimbursementId}`)) as Promise<FinanceAuditDetail>,
  passAudit: (request: { reimbursementId: number; auditOpinion?: string; aiSuggestionId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.passFinanceAudit(request, user), () => http.post('/finance/audit/pass', request)),
  rejectAudit: (request: { reimbursementId: number; auditOpinion?: string; aiSuggestionId?: number }, user?: UserInfo) =>
    mockOrReal(() => mockApi.rejectFinanceAudit(request, user), () => http.post('/finance/audit/reject', request)),
  paymentTodo: (request: Record<string, unknown>) => mockOrReal(() => mockApi.listPaymentTodo(request), () => http.post('/finance/payment/todo/page', request)),
  paymentDetail: (reimbursementId: number) => mockOrReal(() => mockApi.paymentDetail(reimbursementId), () => http.get(`/finance/payment/detail/${reimbursementId}`)) as Promise<PaymentDetail>,
  registerPayment: (payload: Record<string, unknown>, user?: UserInfo) =>
    mockOrReal(() => mockApi.registerPayment(payload as never, user), () => http.post('/finance/payment/register', payload)),
  paymentRecords: (request: Record<string, unknown>) => mockOrReal(() => mockApi.listPaymentRecords(request), () => http.post('/finance/payment/record/page', request)),
};

export const systemApi = {
  departments: () => mockOrReal(() => mockApi.listDepartments(), () => http.get('/system/department/list')),
  users: (request: Record<string, unknown>) => mockOrReal(() => mockApi.systemUsers(request), () => http.post('/system/user/page', request)),
  saveUser: (payload: Record<string, unknown>) => mockOrReal(() => mockApi.saveUser(payload as never), () => http.post('/system/user/save', payload)),
  roles: () => mockOrReal(() => mockApi.listRoles(), () => Promise.resolve([])),
  permissions: () => mockOrReal(() => mockApi.listPermissions(), () => http.get('/system/permission/list')),
  logs: (request: Record<string, unknown>) => mockOrReal(() => mockApi.listOperationLogs(request), () => http.post('/system/operation-log/page', request)),
  apiKeys: (request: Record<string, unknown>) => mockOrReal(() => mockApi.apiKeys(request), () => http.post('/system/api-key/page', request)),
  amountRules: (request: Record<string, unknown>) => approvalApi.amountRules(request),
  dashboard: (user?: UserInfo) => mockOrReal(() => mockApi.dashboard(user), () => Promise.resolve(null)),
  meta: () => mockApi.meta(),
};
