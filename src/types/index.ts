export type RoleCode =
  | 'employee'
  | 'dept_leader'
  | 'dept_manager'
  | 'general_manager'
  | 'finance_manager'
  | 'finance_staff'
  | 'admin';

export interface Result<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
}

export interface PageResult<T> {
  pageNo: number;
  pageSize: number;
  total: number;
  totalPages: number;
  result: T[];
  start?: number;
  end?: number;
}

export interface UserInfo {
  userId: number;
  username: string;
  realName: string;
  gender?: number;
  phone?: string;
  email?: string;
  employeeNo?: string;
  departmentId?: number;
  avatarUrl?: string;
  status?: number;
  roleIds?: number[];
  tokenName?: string;
  tokenValue?: string;
  roles: RoleCode[];
  permissions: string[];
}

export interface Department {
  id: number;
  parentId: number;
  deptName: string;
  deptCode: string;
  managerId?: number;
  sortOrder: number;
  status: number;
}

export interface Role {
  id: number;
  roleName: string;
  roleCode: RoleCode;
  roleDesc: string;
  status: number;
}

export interface Permission {
  id: number;
  permissionName: string;
  permissionCode: string;
  permissionType: 1 | 2 | 3;
  parentId: number;
  path?: string;
  icon?: string;
  sortOrder: number;
  status: number;
}

export interface ExpenseType {
  id: number;
  typeName: string;
  typeCode: string;
  needInvoice: number;
  singleLimitAmount?: number;
  description?: string;
}

export interface Attachment {
  id: number;
  businessId?: number;
  businessType?: string;
  uploaderId: number;
  originalName: string;
  fileName: string;
  fileUrl?: string;
  fileType: string;
  fileSize: number;
  fileSuffix: string;
  status: number;
  createTime: string;
}

export interface ReimbursementDetailItem {
  id?: number;
  reimbursementId?: number;
  expenseTypeId?: number;
  expenseDate?: string;
  amount: number;
  invoiceNo?: string;
  invoiceCode?: string;
  description?: string;
  attachmentId?: number;
  aiSourceFlag?: number;
}

export interface Reimbursement {
  id: number;
  reimbursementNo: string;
  title: string;
  applicantId: number;
  applicantName?: string;
  departmentId: number;
  departmentName?: string;
  expenseTypeId: number;
  expenseTypeName?: string;
  projectId?: number;
  projectName?: string;
  paymentAccountId?: number;
  payeeAccountSnapshot?: string;
  totalAmount: number;
  expenseDate?: string;
  reason?: string;
  status: number;
  statusName: string;
  currentNodeId?: number;
  currentApproverId?: number;
  processId?: number;
  aiFillFlag: number;
  aiPrecheckFlag: number;
  submitTime?: string;
  finishTime?: string;
  createTime: string;
  details: ReimbursementDetailItem[];
  attachmentList?: Attachment[];
}

export interface ExtractedInvoice {
  invoiceNo?: string;
  invoiceCode?: string;
  invoiceDate?: string;
  totalAmount?: number;
  sellerName?: string;
  buyerName?: string;
  goodsName?: string;
  expenseTypeCode?: string;
  summary?: string;
  rawText?: string;
  confidenceLevel?: 'low' | 'medium' | 'high';
}

export interface OcrRecord {
  id: number;
  ocrRecordId?: number;
  attachmentId: number;
  success: boolean;
  fileName: string;
  fileType: string;
  recognizeType: string;
  invoice?: ExtractedInvoice;
  errorMessage?: string;
  confirmStatus?: number;
  createTime?: string;
}

export interface PolicyChunkMatch {
  vectorId?: string;
  docId?: number;
  chunkId?: number;
  sourceType?: string;
  chunkTitle: string;
  chunkContent: string;
  similarityScore?: number;
}

export interface HardRuleCheckResult {
  passed: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  riskPoints: string[];
  suggestions: string[];
}

export interface AiReviewRecord {
  id: number;
  reimbursementId: number;
  userId: number;
  reviewType: 'precheck' | 'approval_suggest' | 'finance_suggest' | 'data_analyze';
  riskLevel: 'low' | 'medium' | 'high';
  riskPoints: string[];
  suggestion: string;
  passRecommend: boolean;
  matchedPolicies: PolicyChunkMatch[];
  hardRuleCheckResult?: HardRuleCheckResult;
  status: number;
  createTime: string;
}

export interface ApprovalTask {
  id: number;
  reimbursementId: number;
  processId: number;
  nodeId: number;
  nodeName: string;
  approverId: number;
  taskStatus: number;
  approvalOpinion?: string;
  approvalTime?: string;
  createTime: string;
  updateTime?: string;
}

export interface ApprovalRecord {
  id: number;
  reimbursementId: number;
  taskId?: number;
  processId: number;
  nodeId: number;
  nodeName: string;
  approverId: number;
  approvalStatus: number;
  approvalOpinion?: string;
  aiSuggestionId?: number;
  approvalTime: string;
  createTime: string;
}

export interface ApprovalTaskDetail {
  task: ApprovalTask;
  reimbursement: Reimbursement;
  attachmentList: Attachment[];
  ocrRecordList: OcrRecord[];
  precheckRecordList: AiReviewRecord[];
  approvalSuggestRecordList: AiReviewRecord[];
  approvalRecordList: ApprovalRecord[];
}

export interface AmountRule {
  id: number;
  ruleName: string;
  minAmount: number;
  maxAmount?: number;
  processId: number;
  processName: string;
  description: string;
  status: number;
}

export interface FinanceAuditDetail {
  reimbursement: Reimbursement;
  ocrRecordList: OcrRecord[];
  precheckRecordList: AiReviewRecord[];
  financeSuggestRecordList: AiReviewRecord[];
  auditRecord?: {
    id: number;
    reimbursementId: number;
    auditorId: number;
    auditStatus: number;
    auditOpinion?: string;
    aiSuggestionId?: number;
    auditTime: string;
  };
}

export interface PaymentRecord {
  id: number;
  paymentNo: string;
  reimbursementId: number;
  paymentAmount: number;
  paymentMethod: string;
  payerId: number;
  payerAccount: string;
  paymentAccountId: number;
  payeeAccountSnapshot: string;
  paymentVoucherId: number;
  paymentTime: string;
  remark?: string;
  createTime: string;
}

export interface PaymentDetail {
  reimbursement: Reimbursement;
  paymentRecord?: PaymentRecord;
}

export interface KnowledgeDoc {
  id: number;
  docName: string;
  docType: string;
  sourceType: string;
  category?: string;
  fileId?: number;
  uploadUserId: number;
  parseStatus: number;
  vectorStatus: number;
  chunkCount: number;
  description?: string;
  createTime: string;
}

export interface KnowledgeIndexResult {
  docId: number;
  fileId: number;
  success: boolean;
  chunkCount: number;
  vectorIds: string[];
  errorMessage?: string;
}

export interface DictType {
  id: number;
  dictName: string;
  dictCode: string;
  description?: string;
  status: number;
  createTime?: string;
  updateTime?: string;
}

export interface DictData {
  id: number;
  dictTypeId: number;
  dictCode: string;
  dictLabel: string;
  dictValue: string;
  sortOrder: number;
  remark?: string;
  status: number;
  createTime?: string;
  updateTime?: string;
}

export interface ChatAnswer {
  chatRecordId: number;
  searchRecordId: number;
  sessionId: string;
  question: string;
  answer: string;
  matchedChunks: PolicyChunkMatch[];
}

export interface OperationLog {
  id: number;
  moduleName: string;
  operationType: string;
  operationDesc: string;
  operatorId: number;
  operatorName: string;
  requestUri: string;
  status: number;
  createTime: string;
}
