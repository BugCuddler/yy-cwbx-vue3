<template>
  <div class="page-grid">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title"><Bot :size="18" /> AI 助手中心</h2>
          <p class="panel-subtitle">识别、填表、预审、制度问答和知识库向量化统一入口</p>
        </div>
      </div>
      <div class="panel-body">
        <el-tabs v-model="active">
          <el-tab-pane label="票据识别" name="ocr">
            <div class="ai-tab-grid">
              <div>
                <FileUploadBox v-model="receiptFiles" business-type="invoice" />
                <div class="ai-button-row">
                  <el-button :icon="ScanLine" :disabled="receiptFiles.length === 0" @click="recognize">开始识别</el-button>
                  <el-button type="primary" :icon="Sparkles" :disabled="receiptFiles.length === 0" @click="createDraft">生成报销草稿</el-button>
                </div>
                <el-table v-if="ocrResults.length" :data="ocrResults" border>
                  <el-table-column prop="fileName" label="文件" min-width="180" />
                  <el-table-column prop="invoice.invoiceNo" label="发票号" min-width="150" />
                  <el-table-column label="金额" width="120">
                    <template #default="{ row }">{{ money(row.invoice?.totalAmount) }}</template>
                  </el-table-column>
                  <el-table-column prop="invoice.invoiceDate" label="日期" width="120" />
                  <el-table-column prop="invoice.goodsName" label="服务" min-width="160" />
                </el-table>
              </div>

              <div class="panel muted-panel">
                <div class="panel-body">
                  <h3 class="section-title">识别说明</h3>
                  <p>AI 会提取金额、日期、发票号、发票代码、销售方、购买方和服务名称，并推断费用类型。</p>
                  <p>生成草稿后仍需要申请人确认、修改和提交，不会自动进入审批。</p>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="制度问答" name="chat">
            <div class="chat-layout">
              <div class="chat-stream">
                <div v-for="message in messages" :key="message.id" :class="['chat-bubble', message.role]">
                  <strong>{{ message.role === 'user' ? '我' : 'AI 助手' }}</strong>
                  <p>{{ message.content }}</p>
                  <div v-if="message.sources?.length" class="source-list">
                    <span v-for="source in message.sources" :key="source.chunkTitle">{{ source.chunkTitle }}</span>
                  </div>
                </div>
              </div>
              <div class="chat-input">
                <el-input v-model="question" type="textarea" :rows="3" placeholder="例如：住宿费超过500元还能报销吗？" />
                <el-button type="primary" :icon="Send" @click="ask">发送</el-button>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="知识库" name="knowledge">
            <div class="ai-tab-grid">
              <div>
                <FileUploadBox v-model="policyFiles" business-type="policy" @uploaded="syncPolicyFiles" />
                <el-form label-position="top" class="knowledge-form">
                  <el-form-item label="制度分类">
                    <el-input v-model="knowledgeForm.category" placeholder="如：差旅制度、费用制度、付款制度" />
                  </el-form-item>
                  <el-form-item label="说明">
                    <el-input v-model="knowledgeForm.description" type="textarea" :rows="3" />
                  </el-form-item>
                  <el-button type="primary" :icon="DatabaseZap" :loading="indexing" :disabled="policyFiles.length === 0" @click="indexPolicy">
                    解析并生成向量知识库
                  </el-button>
                </el-form>
              </div>
              <div>
                <el-table :data="docs" border>
                  <el-table-column prop="docName" label="制度文件" min-width="190" />
                  <el-table-column prop="category" label="分类" width="120" />
                  <el-table-column prop="chunkCount" label="分片" width="80" />
                  <el-table-column label="状态" width="130">
                    <template #default="{ row }">
                      <el-tag :type="row.vectorStatus === 2 ? 'success' : row.vectorStatus === 3 ? 'danger' : 'warning'">
                        {{ row.vectorStatus === 2 ? '已向量化' : row.vectorStatus === 3 ? '失败' : '待向量化' }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="description" label="说明" min-width="180" show-overflow-tooltip />
                  <el-table-column width="100" fixed="right">
                    <template #default="{ row }">
                      <el-button link type="primary" :disabled="indexing || row.vectorStatus === 2" @click="indexOne(row.fileId ?? row.id)">向量化</el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Bot, DatabaseZap, ScanLine, Send, Sparkles } from 'lucide-vue-next';
import { aiApi, reimbursementApi } from '@/api/services';
import FileUploadBox from '@/components/FileUploadBox.vue';
import { useAuthStore } from '@/stores/auth';
import type { Attachment, ChatAnswer, KnowledgeDoc, OcrRecord } from '@/types';
import { money } from '@/utils/format';

const router = useRouter();
const auth = useAuthStore();
const active = ref('ocr');
const receiptFiles = ref<Attachment[]>([]);
const policyFiles = ref<Attachment[]>([]);
const ocrResults = ref<OcrRecord[]>([]);
const docs = ref<KnowledgeDoc[]>([]);
const indexing = ref(false);
const question = ref('住宿费超过500元还能报销吗？');
const messages = ref<Array<{ id: number; role: 'user' | 'assistant'; content: string; sources?: ChatAnswer['matchedChunks'] }>>([
  { id: 1, role: 'assistant', content: '我可以基于企业制度回答报销问题，也可以解释 AI 识别和审批建议。' },
]);
const knowledgeForm = reactive({
  category: '差旅制度',
  description: '由管理员上传的企业制度文件，用于制度问答和审核建议检索。',
});

async function recognize() {
  const results: OcrRecord[] = [];
  for (const file of receiptFiles.value) {
    results.push(await aiApi.recognize({ attachmentId: file.id }, auth.user ?? undefined));
  }
  ocrResults.value = results;
  ElMessage.success('识别完成，请人工核对结果');
}

async function createDraft() {
  if (!auth.user?.departmentId) {
    await auth.refreshUser();
  }
  if (!auth.user?.departmentId) {
    ElMessage.warning('当前用户缺少部门ID，请先在系统配置中维护所属部门');
    return;
  }
  const result = await aiApi.autoFill(
    {
      attachmentIds: receiptFiles.value.map((item) => item.id),
      departmentId: auth.user?.departmentId,
    },
    auth.user ?? undefined,
  );
  const reimbursement = result.reimbursement;
  const id = await reimbursementApi.saveDraft(
    {
      title: reimbursement.title,
      departmentId: reimbursement.departmentId,
      expenseTypeId: reimbursement.expenseTypeId,
      paymentAccountId: reimbursement.paymentAccountId,
      expenseDate: reimbursement.expenseDate,
      reason: reimbursement.reason,
      aiFillFlag: 1,
      details: (reimbursement.items ?? []).map((item) => ({ ...item, aiSourceFlag: 1 })),
    },
    auth.user ?? undefined,
  );
  await ElMessageBox.alert('已生成报销草稿，请在报销工作台确认和修改后再提交审批。', 'AI 填表完成');
  await router.push(`/reimbursements/${id}`);
}

async function ask() {
  if (!question.value.trim()) return;
  const content = question.value.trim();
  messages.value.push({ id: Date.now(), role: 'user', content });
  question.value = '';
  const answer = await aiApi.ask(content, 'rag', auth.user ?? undefined);
  messages.value.push({ id: Date.now() + 1, role: 'assistant', content: answer.answer, sources: answer.matchedChunks });
}

async function loadDocs() {
  docs.value = await aiApi.docs();
}

function toKnowledgeDoc(file: Attachment): KnowledgeDoc {
  return {
    id: file.id,
    docName: file.originalName,
    docType: file.fileSuffix,
    sourceType: 'policy',
    category: knowledgeForm.category,
    fileId: file.id,
    uploadUserId: file.uploaderId,
    parseStatus: 1,
    vectorStatus: 1,
    chunkCount: 0,
    description: knowledgeForm.description,
    createTime: file.createTime,
  };
}

function upsertDoc(file: Attachment) {
  const index = docs.value.findIndex((item) => (item.fileId ?? item.id) === file.id);
  if (index >= 0) {
    docs.value[index] = { ...docs.value[index], category: docs.value[index].category || knowledgeForm.category };
    return;
  }
  docs.value = [toKnowledgeDoc(file), ...docs.value];
}

function syncPolicyFiles(files: Attachment[]) {
  files.forEach(upsertDoc);
}

async function indexOne(fileId: number) {
  if (!fileId) return;
  indexing.value = true;
  const rowIndex = docs.value.findIndex((item) => (item.fileId ?? item.id) === fileId);
  if (rowIndex >= 0) {
    docs.value[rowIndex] = { ...docs.value[rowIndex], category: knowledgeForm.category, vectorStatus: 1, description: '正在解析、切片并写入向量库...' };
  }
  try {
    const result = await aiApi.index(fileId, knowledgeForm.category, knowledgeForm.description, auth.user ?? undefined);
    if (rowIndex >= 0) {
      docs.value[rowIndex] = {
        ...docs.value[rowIndex],
        id: result.docId ?? docs.value[rowIndex].id,
        fileId: result.fileId,
        parseStatus: result.success ? 2 : 3,
        vectorStatus: result.success ? 2 : 3,
        chunkCount: result.chunkCount,
        description: result.success ? `已生成 ${result.chunkCount} 个知识分片` : result.errorMessage || '向量化失败',
      };
    }
    if (!result.success) {
      ElMessage.error(result.errorMessage || '制度向量化失败');
      return;
    }
    ElMessage.success(`制度解析完成，生成 ${result.chunkCount} 个知识分片`);
  } finally {
    indexing.value = false;
  }
}

async function indexPolicy() {
  const files = policyFiles.value.length ? policyFiles.value : docs.value.filter((item) => item.vectorStatus !== 2).map((item) => ({
    id: item.fileId ?? item.id,
    originalName: item.docName,
    fileSuffix: item.docType,
    fileType: item.docType,
    fileName: item.docName,
    fileSize: 0,
    uploaderId: item.uploadUserId,
    status: 1,
    createTime: item.createTime,
  })) as Attachment[];
  if (!files.length) return;
  for (const file of files) {
    upsertDoc(file);
    await indexOne(file.id);
  }
}

onMounted(loadDocs);
</script>

<style scoped>
.ai-tab-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 420px;
  gap: 16px;
  align-items: start;
}

.ai-button-row {
  display: flex;
  gap: 10px;
  margin: 12px 0;
}

.muted-panel {
  background: #f8fafc;
}

.muted-panel p {
  color: var(--muted);
  line-height: 1.7;
}

.chat-layout {
  display: grid;
  gap: 14px;
}

.chat-stream {
  display: grid;
  gap: 12px;
  min-height: 360px;
  max-height: 520px;
  overflow: auto;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #f8fafc;
}

.chat-bubble {
  width: min(720px, 92%);
  padding: 12px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid var(--line);
}

.chat-bubble.user {
  justify-self: end;
  background: #edf8f6;
  border-color: #cfe7e3;
}

.chat-bubble p {
  margin: 6px 0 0;
  line-height: 1.7;
}

.source-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.source-list span {
  padding: 4px 7px;
  border-radius: 8px;
  background: #fff7ed;
  color: #8a4b12;
  font-size: 12px;
}

.chat-input {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 120px;
  gap: 10px;
}

.knowledge-form {
  margin-top: 14px;
}

@media (max-width: 1040px) {
  .ai-tab-grid,
  .chat-input {
    grid-template-columns: 1fr;
  }
}
</style>
