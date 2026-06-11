<template>
  <div class="page-grid">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title"><Settings :size="18" /> 系统配置</h2>
          <p class="panel-subtitle">维护用户、部门、角色、权限、规则、AI Key 与日志</p>
        </div>
      </div>
      <div class="panel-body">
        <el-tabs v-model="active" @tab-change="loadActive">
          <el-tab-pane label="用户" name="users">
            <div class="toolbar">
              <div class="toolbar-left">
                <el-input v-model="userQuery.username" placeholder="搜索账号/姓名" style="width: 220px" :prefix-icon="Search" @keyup.enter="loadUsers" />
                <el-button :icon="RefreshCw" @click="loadUsers">刷新</el-button>
              </div>
              <el-button type="primary" :icon="UserPlus" @click="openUser()">新增用户</el-button>
            </div>
            <el-table :data="users.result" border>
              <el-table-column prop="username" label="账号" width="150" />
              <el-table-column prop="realName" label="姓名" width="120" />
              <el-table-column label="角色" min-width="180">
                <template #default="{ row }">
                  <el-tag v-for="role in row.roles" :key="role" effect="plain">{{ roleText(role) }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="部门" width="140">
                <template #default="{ row }">{{ deptName(row.departmentId) }}</template>
              </el-table-column>
              <el-table-column prop="phone" label="手机" width="140" />
              <el-table-column label="状态" width="100">
                <template #default><el-tag type="success">启用</el-tag></template>
              </el-table-column>
              <el-table-column width="100">
                <template #default="{ row }"><el-button link type="primary" @click="openUser(row)">编辑</el-button></template>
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
              <el-table-column width="100" label="状态"><template #default><el-tag type="success">启用</el-tag></template></el-table-column>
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

    <el-dialog v-model="userDialog" title="用户维护" width="520px">
      <el-form label-position="top" :model="userForm">
        <el-form-item label="账号"><el-input v-model="userForm.username" /></el-form-item>
        <el-form-item label="姓名"><el-input v-model="userForm.realName" /></el-form-item>
        <el-form-item label="部门">
          <el-select v-model="userForm.departmentId" style="width: 100%">
            <el-option v-for="dept in departments" :key="dept.id" :label="dept.deptName" :value="dept.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="userForm.roleIds" multiple style="width: 100%">
            <el-option v-for="role in roles" :key="role.id" :label="role.roleName" :value="role.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机"><el-input v-model="userForm.phone" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="userDialog = false">取消</el-button>
        <el-button type="primary" @click="saveUser">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { KeyRound, ReceiptText, RefreshCw, Search, Settings, Shield, UserPlus, Workflow } from 'lucide-vue-next';
import { reimbursementApi, systemApi } from '@/api/services';
import type { AmountRule, Department, ExpenseType, OperationLog, PageResult, Permission, Role, RoleCode, UserInfo } from '@/types';
import { roleLabels } from '@/utils/constants';
import { money } from '@/utils/format';

const active = ref('users');
const departments = ref<Department[]>([]);
const roles = ref<Role[]>([]);
const permissions = ref<Permission[]>([]);
const expenseTypes = ref<ExpenseType[]>([]);
const userDialog = ref(false);
const userQuery = reactive({ pageNo: 1, pageSize: 10, username: '' });
const logQuery = reactive({ pageNo: 1, pageSize: 10, keyword: '' });
const users = reactive<PageResult<UserInfo>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const amountRules = reactive<PageResult<AmountRule>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const logs = reactive<PageResult<OperationLog>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const apiKeys = reactive<PageResult<Record<string, unknown>>>({ pageNo: 1, pageSize: 10, total: 0, totalPages: 0, result: [] });
const userForm = reactive({
  userId: undefined as number | undefined,
  username: '',
  realName: '',
  departmentId: undefined as number | undefined,
  roleIds: [] as number[],
  phone: '',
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

async function loadActive() {
  if (active.value === 'users') await loadUsers();
  if (active.value === 'rules') await loadRules();
  if (active.value === 'logs') await loadLogs();
  if (active.value === 'apikeys') await loadApiKeys();
}

function openUser(row?: UserInfo) {
  Object.assign(userForm, {
    userId: row?.userId,
    username: row?.username ?? '',
    realName: row?.realName ?? '',
    departmentId: row?.departmentId,
    roleIds: row ? roles.value.filter((role) => row.roles.includes(role.roleCode)).map((role) => role.id) : [1],
    phone: row?.phone ?? '',
  });
  userDialog.value = true;
}

async function saveUser() {
  await systemApi.saveUser(userForm);
  ElMessage.success('用户已保存');
  userDialog.value = false;
  await loadUsers();
}

onMounted(async () => {
  await loadBase();
  await Promise.all([loadUsers(), loadRules(), loadLogs(), loadApiKeys()]);
});
</script>

<style scoped>
.role-grid,
.rule-grid {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 16px;
}

.muted-panel {
  background: #f8fafc;
}

@media (max-width: 1040px) {
  .role-grid,
  .rule-grid {
    grid-template-columns: 1fr;
  }
}
</style>
