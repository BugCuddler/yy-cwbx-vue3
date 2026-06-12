<template>
  <div class="page-grid">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title"><WalletCards :size="18" /> 付款登记</h2>
          <p class="panel-subtitle">财务审核通过后登记付款金额、账户、时间和凭证</p>
        </div>
        <el-button :icon="RefreshCw" @click="load">刷新</el-button>
      </div>
      <div class="panel-body">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="待付款" name="todo">
            <el-table v-loading="loading" :data="todo.result">
              <el-table-column prop="reimbursementNo" label="单号" min-width="160" />
              <el-table-column prop="title" label="标题" min-width="220" />
              <el-table-column prop="payeeAccountSnapshot" label="收款账户" min-width="240" show-overflow-tooltip />
              <el-table-column label="金额" width="140">
                <template #default="{ row }"><span class="amount">{{ money(row.totalAmount) }}</span></template>
              </el-table-column>
              <el-table-column width="130" fixed="right">
                <template #default="{ row }">
                  <el-button type="primary" link @click="open(row.id)">登记</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="付款记录" name="records">
            <el-table :data="records.result">
              <el-table-column prop="paymentNo" label="付款单号" min-width="170" />
              <el-table-column prop="reimbursementId" label="报销单ID" width="110" />
              <el-table-column label="方式" width="120">
                <template #default="{ row }">{{ paymentMethodLabel(row.paymentMethod) }}</template>
              </el-table-column>
              <el-table-column label="金额" width="140">
                <template #default="{ row }">{{ money(row.paymentAmount) }}</template>
              </el-table-column>
              <el-table-column prop="paymentTime" label="付款时间" width="170" />
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </section>

    <el-drawer v-model="drawer" title="登记付款" size="520px">
      <div v-if="detail" class="payment-form">
        <div class="hint-box">
          {{ detail.reimbursement.title }}，应付金额 {{ money(detail.reimbursement.totalAmount) }}。请核对收款账户后再登记付款。
        </div>
        <el-form label-position="top" :model="form">
          <el-form-item label="付款金额" required>
            <el-input-number v-model="form.paymentAmount" :min="0.01" :precision="2" style="width: 100%" />
          </el-form-item>
          <el-form-item label="付款方式" required>
            <el-select v-model="form.paymentMethod" style="width: 100%">
              <el-option v-for="method in paymentMethodOptions" :key="method.dictValue" :label="method.dictLabel" :value="method.dictValue" />
            </el-select>
          </el-form-item>
          <el-form-item label="付款账户" required>
            <el-input v-model="form.payerAccount" placeholder="企业付款账户" />
          </el-form-item>
          <el-form-item label="员工收款账户" required>
            <el-select v-model="form.paymentAccountId" style="width: 100%" @change="syncPayeeAccount">
              <el-option v-for="account in defaultAccounts" :key="account.id" :label="account.label" :value="account.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="收款账户快照" required>
            <el-input v-model="form.payeeAccountSnapshot" placeholder="收款人 / 银行或方式 / 尾号" />
          </el-form-item>
          <el-form-item label="付款时间">
            <el-date-picker v-model="form.paymentTime" value-format="YYYY-MM-DD HH:mm:ss" type="datetime" style="width: 100%" />
          </el-form-item>
          <el-form-item label="付款凭证" required>
            <FileUploadBox v-model="voucherFiles" :business-id="detail.reimbursement.id" business-type="payment_voucher" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="form.remark" type="textarea" :rows="3" />
          </el-form-item>
        </el-form>
        <el-button type="primary" :icon="WalletCards" style="width: 100%" @click="register">确认登记付款</el-button>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import dayjs from 'dayjs';
import { RefreshCw, WalletCards } from 'lucide-vue-next';
import { financeApi, systemApi } from '@/api/services';
import FileUploadBox from '@/components/FileUploadBox.vue';
import { useAuthStore } from '@/stores/auth';
import type { Attachment, DictData, PageResult, PaymentDetail, PaymentRecord, Reimbursement } from '@/types';
import { defaultAccounts } from '@/utils/constants';
import { money } from '@/utils/format';

const auth = useAuthStore();
const activeTab = ref('todo');
const loading = ref(false);
const drawer = ref(false);
const detail = ref<PaymentDetail>();
const voucherFiles = ref<Attachment[]>([]);
const paymentMethodOptions = ref<DictData[]>([]);
const todo = reactive<PageResult<Reimbursement>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const records = reactive<PageResult<PaymentRecord>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const form = reactive({
  reimbursementId: 0,
  paymentAmount: 0,
  paymentMethod: 'bank_transfer',
  payerAccount: '远程科技有限公司 / 6222 **** 9000',
  paymentAccountId: 0,
  payeeAccountSnapshot: '',
  paymentVoucherId: 0,
  paymentTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
  remark: '',
});

function syncPayeeAccount() {
  form.payeeAccountSnapshot = defaultAccounts.find((item) => item.id === form.paymentAccountId)?.label ?? form.payeeAccountSnapshot;
}

function paymentMethodLabel(value: string) {
  return paymentMethodOptions.value.find((item) => item.dictValue === value)?.dictLabel ?? value;
}

async function loadPaymentMethods() {
  paymentMethodOptions.value = await systemApi.dictData('payment_method', 1);
  if (!paymentMethodOptions.value.find((item) => item.dictValue === form.paymentMethod)) {
    form.paymentMethod = paymentMethodOptions.value[0]?.dictValue ?? 'bank_transfer';
  }
}

async function load() {
  loading.value = true;
  try {
    Object.assign(todo, await financeApi.paymentTodo({ pageNo: todo.pageNo, pageSize: todo.pageSize }));
    Object.assign(records, await financeApi.paymentRecords({ pageNo: records.pageNo, pageSize: records.pageSize }));
  } finally {
    loading.value = false;
  }
}

async function open(id: number) {
  detail.value = await financeApi.paymentDetail(id);
  voucherFiles.value = [];
  Object.assign(form, {
    reimbursementId: detail.value.reimbursement.id,
    paymentAmount: detail.value.reimbursement.totalAmount,
    paymentMethod: paymentMethodOptions.value[0]?.dictValue ?? form.paymentMethod,
    paymentAccountId: detail.value.reimbursement.paymentAccountId ?? defaultAccounts[0].id,
    payeeAccountSnapshot: detail.value.reimbursement.payeeAccountSnapshot ?? defaultAccounts[0].label,
    paymentVoucherId: 0,
    paymentTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    remark: '',
  });
  drawer.value = true;
}

async function register() {
  if (!voucherFiles.value[0]) {
    ElMessage.warning('请上传付款凭证');
    return;
  }
  if (!form.paymentAccountId || !form.payeeAccountSnapshot) {
    ElMessage.warning('请补全员工收款账户');
    return;
  }
  form.paymentVoucherId = voucherFiles.value[0].id;
  await ElMessageBox.confirm('确认付款信息无误并登记？', '付款登记');
  await financeApi.registerPayment({ ...form }, auth.user ?? undefined);
  ElMessage.success('付款登记完成');
  drawer.value = false;
  activeTab.value = 'records';
  await load();
}

watch(activeTab, load);
onMounted(async () => {
  await loadPaymentMethods();
  await load();
});
</script>

<style scoped>
.payment-form {
  display: grid;
  gap: 16px;
}
</style>
