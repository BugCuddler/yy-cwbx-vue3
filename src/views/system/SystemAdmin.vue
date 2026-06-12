<template>
  <div class="page-grid">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title"><Settings :size="18" /> 系统配置</h2>
          <p class="panel-subtitle">维护用户、部门、角色、权限、规则、字典、AI Key 与日志</p>
        </div>
      </div>
      <div class="panel-body">
        <el-tabs v-model="active" @tab-change="loadActive">
          <el-tab-pane label="用户" name="users">
            <div class="toolbar">
              <div class="toolbar-left">
                <el-input v-model="userQuery.username" placeholder="搜索账号/姓名" style="width: 220px" :prefix-icon="Search" @keyup.enter="loadUsers" />
                <el-select v-model="userQuery.departmentId" clearable placeholder="部门" style="width: 160px" @change="loadUsers">
                  <el-option v-for="dept in departments" :key="dept.id" :label="dept.deptName" :value="dept.id" />
                </el-select>
                <el-button :icon="RefreshCw" @click="loadUsers">刷新</el-button>
              </div>
              <el-button type="primary" :icon="UserPlus" @click="openUser()">新增用户</el-button>
            </div>
            <el-table :data="users.result" border>
              <el-table-column prop="username" label="账号" width="150" />
              <el-table-column prop="realName" label="姓名" width="120" />
              <el-table-column label="角色" min-width="190">
                <template #default="{ row }">
                  <el-tag v-for="role in row.roles" :key="role" effect="plain" class="tag-gap">{{ roleText(role) }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="部门" width="140">
                <template #default="{ row }">{{ deptName(row.departmentId) }}</template>
              </el-table-column>
              <el-table-column prop="phone" label="手机" width="140" />
              <el-table-column prop="employeeNo" label="工号" width="130" />
              <el-table-column label="状态" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.status === 0 ? 'info' : 'success'">{{ row.status === 0 ? '停用' : '启用' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column width="120" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" :icon="Edit3" @click="openUser(row)">编辑</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="部门" name="departments">
            <el-table :data="departments" border>
              <el-table-column prop="deptName" label="部门名称" />
              <el-table-column prop="deptCode" label="编码" width="140" />
              <el-table-column label="负责人" width="140">
                <template #default="{ row }">{{ userName(row.managerId) }}</template>
              </el-table-column>
              <el-table-column prop="sortOrder" label="排序" width="100" />
              <el-table-column width="100" label="状态">
                <template #default="{ row }"><el-tag :type="row.status === 0 ? 'info' : 'success'">{{ row.status === 0 ? '停用' : '启用' }}</el-tag></template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="角色权限" name="roles">
            <div class="role-grid">
              <div class="panel muted-panel">
                <div class="panel-header"><h3 class="panel-title"><Shield :size="17" /> 角色</h3></div>
                <div class="panel-body">
                  <div v-for="role in roles" :key="role.id" class="detail-row">
                    <span>{{ role.roleName }}</span>
                    <el-tag>{{ role.roleCode }}</el-tag>
                  </div>
                </div>
              </div>
              <div class="panel muted-panel">
                <div class="panel-header"><h3 class="panel-title"><KeyRound :size="17" /> 权限菜单</h3></div>
                <div class="panel-body">
                  <el-table :data="permissions" height="360">
                    <el-table-column prop="permissionName" label="名称" />
                    <el-table-column prop="permissionCode" label="编码" min-width="200" />
                    <el-table-column prop="path" label="路径" min-width="160" />
                  </el-table>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="规则配置" name="rules">
            <div class="rule-grid">
              <div class="panel muted-panel">
                <div class="panel-header"><h3 class="panel-title"><ReceiptText :size="17" /> 报销类型</h3></div>
                <div class="panel-body">
                  <el-table :data="expenseTypes" height="340">
                    <el-table-column prop="typeName" label="类型" />
                    <el-table-column label="需发票" width="90">
                      <template #default="{ row }">{{ row.needInvoice ? '是' : '否' }}</template>
                    </el-table-column>
                    <el-table-column label="单笔限额" width="130">
                      <template #default="{ row }">{{ money(row.singleLimitAmount) }}</template>
                    </el-table-column>
                  </el-table>
                </div>
              </div>
              <div class="panel muted-panel">
                <div class="panel-header"><h3 class="panel-title"><Workflow :size="17" /> 金额审批规则</h3></div>
                <div class="panel-body">
                  <el-table :data="amountRules.result" height="340">
                    <el-table-column prop="ruleName" label="规则" min-width="170" />
                    <el-table-column label="金额范围" min-width="190">
                      <template #default="{ row }">{{ money(row.minAmount) }} - {{ row.maxAmount ? money(row.maxAmount) : '不封顶' }}</template>
                    </el-table-column>
                    <el-table-column prop="processName" label="流程" min-width="170" />
                  </el-table>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="字典" name="dicts">
            <div class="dict-grid">
              <div class="panel muted-panel">
                <div class="panel-header">
                  <h3 class="panel-title"><BookOpenText :size="17" /> 字典类型</h3>
                  <el-button size="small" type="primary" :icon="Plus" @click="openDictType()">新增</el-button>
                </div>
                <div class="panel-body">
                  <el-table :data="dictTypes" height="360" highlight-current-row @current-change="selectDictType">
                    <el-table-column prop="dictName" label="名称" min-width="120" />
                    <el-table-column prop="dictCode" label="编码" min-width="150" />
                    <el-table-column width="120" fixed="right">
                      <template #default="{ row }">
                        <el-button link type="primary" :icon="Edit3" @click.stop="openDictType(row)" />
                        <el-button link type="danger" :icon="Trash2" @click.stop="removeDictType(row)" />
                      </template>
                    </el-table-column>
                  </el-table>
                </div>
              </div>
              <div class="panel muted-panel">
                <div class="panel-header">
                  <h3 class="panel-title"><ListPlus :size="17" /> 字典数据</h3>
                  <el-button size="small" type="primary" :icon="Plus" :disabled="!activeDictType" @click="openDictData()">新增</el-button>
                </div>
                <div class="panel-body">
                  <el-table :data="dictData" height="360">
                    <el-table-column prop="dictLabel" label="显示名" min-width="140" />
                    <el-table-column prop="dictValue" label="提交值" min-width="150" />
                    <el-table-column prop="sortOrder" label="排序" width="90" />
                    <el-table-column prop="remark" label="备注" min-width="180" />
                    <el-table-column label="状态" width="90">
                      <template #default="{ row }"><el-tag :type="row.status === 0 ? 'info' : 'success'">{{ row.status === 0 ? '停用' : '启用' }}</el-tag></template>
                    </el-table-column>
                    <el-table-column width="120" fixed="right">
                      <template #default="{ row }">
                        <el-button link type="primary" :icon="Edit3" @click="openDictData(row)" />
                        <el-button link type="danger" :icon="Trash2" @click="removeDictData(row)" />
                      </template>
                    </el-table-column>
                  </el-table>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="AI Key" name="apikeys">
            <el-table :data="apiKeys.result" border>
              <el-table-column prop="serviceName" label="服务" min-width="160" />
              <el-table-column prop="provider" label="提供商" width="120" />
              <el-table-column prop="modelName" label="模型" width="150" />
              <el-table-column prop="embeddingModel" label="Embedding" width="180" />
              <el-table-column prop="keyMask" label="Key" min-width="160" />
              <el-table-column label="状态" width="100"><template #default><el-tag type="success">启用</el-tag></template></el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="操作日志" name="logs">
            <div class="toolbar">
              <div class="toolbar-left">
                <el-input v-model="logQuery.keyword" placeholder="搜索模块/操作人/描述" style="width: 260px" :prefix-icon="Search" @keyup.enter="loadLogs" />
                <el-button :icon="RefreshCw" @click="loadLogs">刷新</el-button>
              </div>
            </div>
            <el-table :data="logs.result" border>
              <el-table-column prop="moduleName" label="模块" width="130" />
              <el-table-column prop="operationType" label="操作" width="120" />
              <el-table-column prop="operationDesc" label="描述" min-width="260" />
              <el-table-column prop="operatorName" label="操作人" width="120" />
              <el-table-column prop="requestUri" label="接口" min-width="200" />
              <el-table-column prop="createTime" label="时间" width="170" />
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </section>

    <el-dialog v-model="userDialog" :title="userForm.userId ? '编辑用户' : '新增用户'" width="620px">
      <el-form label-position="top" :model="userForm">
        <el-row :gutter="12">
          <el-col :xs="24" :md="12"><el-form-item label="账号" required><el-input v-model="userForm.username" /></el-form-item></el-col>
          <el-col v-if="!userForm.userId" :xs="24" :md="12">
            <el-form-item label="初始密码" required>
              <el-input v-model="userForm.password" type="password" show-password placeholder="默认 123456" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12"><el-form-item label="姓名" required><el-input v-model="userForm.realName" /></el-form-item></el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="状态">
              <el-segmented v-model="userForm.status" :options="userStatusOptions" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="部门" required>
              <el-select v-model="userForm.departmentId" style="width: 100%">
                <el-option v-for="dept in departments" :key="dept.id" :label="dept.deptName" :value="dept.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="角色" required>
              <el-select v-model="userForm.roleIds" multiple style="width: 100%">
                <el-option v-for="role in roles" :key="role.id" :label="role.roleName" :value="role.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12"><el-form-item label="手机"><el-input v-model="userForm.phone" /></el-form-item></el-col>
          <el-col :xs="24" :md="12"><el-form-item label="邮箱"><el-input v-model="userForm.email" /></el-form-item></el-col>
          <el-col :xs="24" :md="12"><el-form-item label="工号"><el-input v-model="userForm.employeeNo" /></el-form-item></el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="性别">
              <el-select v-model="userForm.gender" clearable style="width: 100%">
                <el-option label="男" :value="1" />
                <el-option label="女" :value="2" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="userDialog = false">取消</el-button>
        <el-button type="primary" @click="saveUser">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="dictTypeDialog" :title="dictTypeForm.id ? '编辑字典类型' : '新增字典类型'" width="520px">
      <el-form label-position="top" :model="dictTypeForm">
        <el-form-item label="字典名称" required><el-input v-model="dictTypeForm.dictName" /></el-form-item>
        <el-form-item label="字典编码" required><el-input v-model="dictTypeForm.dictCode" /></el-form-item>
        <el-form-item label="说明"><el-input v-model="dictTypeForm.description" type="textarea" :rows="3" /></el-form-item>
        <el-form-item label="状态"><el-segmented v-model="dictTypeForm.status" :options="userStatusOptions" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dictTypeDialog = false">取消</el-button>
        <el-button type="primary" @click="saveDictType">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="dictDataDialog" :title="dictDataForm.id ? '编辑字典数据' : '新增字典数据'" width="520px">
      <el-form label-position="top" :model="dictDataForm">
        <el-form-item label="显示名" required><el-input v-model="dictDataForm.dictLabel" /></el-form-item>
        <el-form-item label="提交值" required><el-input v-model="dictDataForm.dictValue" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="dictDataForm.sortOrder" :min="0" style="width: 100%" /></el-form-item>
        <el-form-item label="备注"><el-input v-model="dictDataForm.remark" type="textarea" :rows="3" /></el-form-item>
        <el-form-item label="状态"><el-segmented v-model="dictDataForm.status" :options="userStatusOptions" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dictDataDialog = false">取消</el-button>
        <el-button type="primary" @click="saveDictData">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { BookOpenText, Edit3, KeyRound, ListPlus, Plus, ReceiptText, RefreshCw, Search, Settings, Shield, Trash2, UserPlus, Workflow } from 'lucide-vue-next';
import { reimbursementApi, systemApi } from '@/api/services';
import { useAuthStore } from '@/stores/auth';
import type { AmountRule, Department, DictData, DictType, ExpenseType, OperationLog, PageResult, Permission, Role, RoleCode, UserInfo } from '@/types';
import { roleLabels } from '@/utils/constants';
import { money } from '@/utils/format';

const auth = useAuthStore();
const active = ref('users');
const departments = ref<Department[]>([]);
const roles = ref<Role[]>([]);
const permissions = ref<Permission[]>([]);
const expenseTypes = ref<ExpenseType[]>([]);
const dictTypes = ref<DictType[]>([]);
const dictData = ref<DictData[]>([]);
const activeDictType = ref<DictType>();
const userDialog = ref(false);
const dictTypeDialog = ref(false);
const dictDataDialog = ref(false);
const userQuery = reactive({ pageNo: 1, pageSize: 10, username: '', departmentId: undefined as number | undefined });
const logQuery = reactive({ pageNo: 1, pageSize: 10, keyword: '' });
const users = reactive<PageResult<UserInfo>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const amountRules = reactive<PageResult<AmountRule>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const logs = reactive<PageResult<OperationLog>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const apiKeys = reactive<PageResult<Record<string, unknown>>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const userStatusOptions = [
  { label: '启用', value: 1 },
  { label: '停用', value: 0 },
];
const userForm = reactive({
  userId: undefined as number | undefined,
  username: '',
  password: '',
  realName: '',
  gender: undefined as number | undefined,
  departmentId: undefined as number | undefined,
  roleIds: [] as number[],
  phone: '',
  email: '',
  employeeNo: '',
  status: 1,
});
const dictTypeForm = reactive({
  id: undefined as number | undefined,
  dictName: '',
  dictCode: '',
  description: '',
  status: 1,
});
const dictDataForm = reactive({
  id: undefined as number | undefined,
  dictTypeId: undefined as number | undefined,
  dictCode: '',
  dictLabel: '',
  dictValue: '',
  sortOrder: 0,
  remark: '',
  status: 1,
});

function deptName(id?: number) {
  return departments.value.find((item) => item.id === id)?.deptName ?? '-';
}

function userName(id?: number) {
  return users.result.find((item) => item.userId === id)?.realName ?? '-';
}

function roleText(role: RoleCode) {
  return roleLabels[role] ?? role;
}

async function loadBase() {
  const [deptList, roleList, permissionList, typeList] = await Promise.all([
    systemApi.departments(),
    systemApi.roles(),
    systemApi.permissions(),
    reimbursementApi.types(),
  ]);
  departments.value = deptList;
  roles.value = roleList;
  permissions.value = permissionList;
  expenseTypes.value = typeList;
}

async function loadUsers() {
  Object.assign(users, await systemApi.users(userQuery));
}

async function loadRules() {
  Object.assign(amountRules, await systemApi.amountRules({ pageNo: 1, pageSize: 10 }));
}

async function loadLogs() {
  Object.assign(logs, await systemApi.logs(logQuery));
}

async function loadApiKeys() {
  Object.assign(apiKeys, await systemApi.apiKeys({ pageNo: 1, pageSize: 10 }));
}

async function loadDictionaries() {
  dictTypes.value = await systemApi.dictTypes({});
  const selected = activeDictType.value ? dictTypes.value.find((item) => item.id === activeDictType.value?.id) : dictTypes.value[0];
  activeDictType.value = selected;
  if (selected) await loadDictData(selected);
}

async function loadDictData(type = activeDictType.value) {
  dictData.value = type ? await systemApi.dictData(type.dictCode) : [];
}

async function loadActive() {
  if (active.value === 'users') await loadUsers();
  if (active.value === 'rules') await loadRules();
  if (active.value === 'logs') await loadLogs();
  if (active.value === 'apikeys') await loadApiKeys();
  if (active.value === 'dicts') await loadDictionaries();
}

function openUser(row?: UserInfo) {
  Object.assign(userForm, {
    userId: row?.userId,
    username: row?.username ?? '',
    password: row ? '' : '123456',
    realName: row?.realName ?? '',
    gender: row?.gender,
    departmentId: row?.departmentId ?? departments.value[0]?.id,
    roleIds: row?.roleIds?.length ? row.roleIds : row ? roles.value.filter((role) => row.roles.includes(role.roleCode)).map((role) => role.id) : [1],
    phone: row?.phone ?? '',
    email: row?.email ?? '',
    employeeNo: row?.employeeNo ?? '',
    status: row?.status ?? 1,
  });
  userDialog.value = true;
}

async function saveUser() {
  if (!userForm.username.trim() || !userForm.realName.trim()) {
    ElMessage.warning('请填写账号和姓名');
    return;
  }
  if (!userForm.userId && !userForm.password.trim()) {
    ElMessage.warning('新增用户需要初始密码');
    return;
  }
  if (!userForm.departmentId) {
    ElMessage.warning('请选择所属部门');
    return;
  }
  if (!userForm.roleIds.length) {
    ElMessage.warning('请至少选择一个角色');
    return;
  }
  const userId = await systemApi.saveUser(userForm);
  ElMessage.success('用户已保存');
  userDialog.value = false;
  await loadUsers();
  if (auth.user?.userId === Number(userId)) {
    await auth.refreshUser();
  }
}

function selectDictType(row?: DictType) {
  if (!row) return;
  activeDictType.value = row;
  void loadDictData(row);
}

function openDictType(row?: DictType) {
  Object.assign(dictTypeForm, {
    id: row?.id,
    dictName: row?.dictName ?? '',
    dictCode: row?.dictCode ?? '',
    description: row?.description ?? '',
    status: row?.status ?? 1,
  });
  dictTypeDialog.value = true;
}

async function saveDictType() {
  if (!dictTypeForm.dictName.trim() || !dictTypeForm.dictCode.trim()) {
    ElMessage.warning('请填写字典名称和编码');
    return;
  }
  await systemApi.saveDictType(dictTypeForm);
  ElMessage.success('字典类型已保存');
  dictTypeDialog.value = false;
  await loadDictionaries();
}

async function removeDictType(row: DictType) {
  await ElMessageBox.confirm(`确认删除字典类型「${row.dictName}」？`, '删除字典类型', { type: 'warning' });
  await systemApi.deleteDictType(row.id);
  ElMessage.success('字典类型已删除');
  if (activeDictType.value?.id === row.id) activeDictType.value = undefined;
  await loadDictionaries();
}

function openDictData(row?: DictData) {
  if (!activeDictType.value) return;
  Object.assign(dictDataForm, {
    id: row?.id,
    dictTypeId: row?.dictTypeId ?? activeDictType.value.id,
    dictCode: row?.dictCode ?? activeDictType.value.dictCode,
    dictLabel: row?.dictLabel ?? '',
    dictValue: row?.dictValue ?? '',
    sortOrder: row?.sortOrder ?? dictData.value.length + 1,
    remark: row?.remark ?? '',
    status: row?.status ?? 1,
  });
  dictDataDialog.value = true;
}

async function saveDictData() {
  if (!dictDataForm.dictLabel.trim() || !dictDataForm.dictValue.trim()) {
    ElMessage.warning('请填写显示名和提交值');
    return;
  }
  await systemApi.saveDictData(dictDataForm);
  ElMessage.success('字典数据已保存');
  dictDataDialog.value = false;
  await loadDictData();
}

async function removeDictData(row: DictData) {
  await ElMessageBox.confirm(`确认删除字典数据「${row.dictLabel}」？`, '删除字典数据', { type: 'warning' });
  await systemApi.deleteDictData(row.id);
  ElMessage.success('字典数据已删除');
  await loadDictData();
}

onMounted(async () => {
  await loadBase();
  await Promise.all([loadUsers(), loadRules(), loadLogs(), loadApiKeys(), loadDictionaries()]);
});
</script>

<style scoped>
.role-grid,
.rule-grid,
.dict-grid {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 16px;
}

.muted-panel {
  background: #f8fafc;
}

.tag-gap {
  margin-right: 6px;
}

@media (max-width: 1040px) {
  .role-grid,
  .rule-grid,
  .dict-grid {
    grid-template-columns: 1fr;
  }
}
</style>
