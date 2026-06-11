<template>
  <div class="app-shell">
    <aside class="app-sidebar" :class="{ collapsed }">
      <RouterLink class="brand" to="/dashboard">
        <span class="brand-mark">AI</span>
        <span v-if="!collapsed" class="brand-text">智能报销系统</span>
      </RouterLink>

      <el-scrollbar class="menu-scroll">
        <nav class="menu-list">
          <template v-for="item in visibleMenus" :key="item.title">
            <div v-if="item.children?.length" class="menu-group">
              <div class="menu-group-title">
                <component :is="item.icon" :size="18" />
                <span v-if="!collapsed">{{ item.title }}</span>
              </div>
              <RouterLink
                v-for="child in item.children"
                :key="child.path"
                class="menu-link child"
                :class="{ active: route.path === child.path }"
                :to="child.path"
              >
                <component :is="child.icon" :size="17" />
                <span v-if="!collapsed">{{ child.title }}</span>
              </RouterLink>
            </div>
            <RouterLink
              v-else
              class="menu-link"
              :class="{ active: route.path === item.path }"
              :to="item.path"
            >
              <component :is="item.icon" :size="18" />
              <span v-if="!collapsed">{{ item.title }}</span>
            </RouterLink>
          </template>
        </nav>
      </el-scrollbar>
    </aside>

    <section class="app-main">
      <header class="topbar">
        <div class="topbar-left">
          <el-tooltip content="收起/展开侧栏">
            <el-button :icon="PanelLeftClose" circle @click="collapsed = !collapsed" />
          </el-tooltip>
          <div>
            <p class="breadcrumb">远程财务报销 AI Agent</p>
            <h1>{{ route.meta.title || '工作台' }}</h1>
          </div>
        </div>

        <div class="topbar-actions">
          <el-tooltip v-if="auth.hasPermission('expense:add')" content="新建报销">
            <el-button type="primary" :icon="Plus" @click="router.push('/reimbursements/new')" />
          </el-tooltip>
          <el-tag v-for="role in auth.roles" :key="role" effect="plain">{{ roleLabels[role] }}</el-tag>
          <el-dropdown trigger="click" @command="handleCommand">
            <button class="user-button">
              <span class="avatar">{{ auth.displayName.slice(0, 1) }}</span>
              <span>{{ auth.displayName }}</span>
              <ChevronDown :size="16" />
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="refresh">刷新用户信息</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="page-host">
        <RouterView />
      </main>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ChevronDown, PanelLeftClose, Plus } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { roleLabels } from '@/utils/constants';
import { appMenus } from './menu';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const collapsed = ref(false);

const visibleMenus = computed(() =>
  appMenus
    .map((item) => {
      const children = item.children?.filter((child) => auth.hasRole(child.roles) && auth.hasPermission(child.permission));
      return { ...item, children };
    })
    .filter((item) => auth.hasRole(item.roles) && auth.hasPermission(item.permission) && (!item.children || item.children.length > 0)),
);

async function handleCommand(command: string) {
  if (command === 'logout') {
    await auth.logout();
    ElMessage.success('已退出登录');
    await router.push('/login');
  }
  if (command === 'refresh') {
    await auth.refreshUser();
    ElMessage.success('用户信息已刷新');
  }
}
</script>
