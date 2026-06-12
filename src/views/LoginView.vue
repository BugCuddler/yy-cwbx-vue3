<template>
  <main class="login-page">
    <section class="login-panel">
      <div class="login-copy">
        <span class="system-pill">Vue3 + AI Agent</span>
        <h1>远程财务报销 AI Agent 系统</h1>
        <p>把票据识别、自动填表、制度问答、审批建议、财务审核和付款登记串成一条清晰的业务链。</p>
        <div class="login-points">
          <div><ScanLine :size="18" /> 票据 OCR 与结构化提取</div>
          <div><Workflow :size="18" /> 金额规则自动匹配流程</div>
          <div><ShieldCheck :size="18" /> AI 建议不替代人工审核</div>
        </div>
      </div>

      <div class="login-card">
        <h2>登录系统</h2>
        <p>演示账号统一密码：123456</p>
        <el-form :model="form" size="large" @submit.prevent="submit">
          <el-form-item>
            <el-input v-model="form.username" placeholder="账号" :prefix-icon="User" />
          </el-form-item>
          <el-form-item>
            <el-input v-model="form.password" placeholder="密码" type="password" show-password :prefix-icon="LockKeyhole" />
          </el-form-item>
          <el-button type="primary" size="large" :loading="auth.loading" class="login-button" @click="submit">
            登录
          </el-button>
        </el-form>

        <div class="demo-users">
          <button v-for="item in demoUsers" :key="item.username" type="button" @click="quickLogin(item.username)">
            <span>{{ item.realName }}</span>
            <small>{{ roleLabels[item.roles[0]] }}</small>
          </button>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { LockKeyhole, ScanLine, ShieldCheck, User, Workflow } from 'lucide-vue-next';
import { mockApi } from '@/data/mock';
import { useAuthStore } from '@/stores/auth';
import type { RoleCode } from '@/types';
import { roleLabels } from '@/utils/constants';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const isRealBackend = import.meta.env.VITE_USE_MOCK === 'false';

interface DemoUser {
  username: string;
  realName: string;
  roles: RoleCode[];
}

const form = reactive({
  username: isRealBackend ? 'zhangsan' : 'employee',
  password: '123456',
});

const demoUsers: DemoUser[] = isRealBackend
  ? [
      { username: 'zhangsan', realName: '张三', roles: ['employee'] },
      { username: 'admin', realName: '系统管理员', roles: ['admin'] },
    ]
  : mockApi.demoUsers();

async function submit() {
  await auth.login(form.username, form.password);
  ElMessage.success('登录成功');
  await router.push(String(route.query.redirect || '/dashboard'));
}

async function quickLogin(username: string) {
  form.username = username;
  form.password = '123456';
  await submit();
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px;
  background:
    linear-gradient(120deg, rgba(18, 107, 111, 0.12), transparent 45%),
    linear-gradient(315deg, rgba(233, 196, 106, 0.22), transparent 42%),
    #f5f7fb;
}

.login-panel {
  width: min(1080px, 100%);
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) 430px;
  gap: 28px;
  align-items: stretch;
}

.login-copy {
  min-height: 520px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 48px;
  border-radius: 8px;
  background: #172033;
  color: #fff;
  box-shadow: var(--shadow);
}

.system-pill {
  width: fit-content;
  padding: 6px 10px;
  border-radius: 8px;
  background: #e9c46a;
  color: #172033;
  font-size: 12px;
  font-weight: 800;
}

.login-copy h1 {
  margin: 22px 0 16px;
  font-size: 34px;
  letter-spacing: 0;
}

.login-copy p {
  max-width: 560px;
  margin: 0;
  color: #c9d2e2;
  line-height: 1.8;
}

.login-points {
  display: grid;
  gap: 12px;
  margin-top: 34px;
}

.login-points div {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #ecf1f8;
}

.login-card {
  padding: 34px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
  box-shadow: var(--shadow);
}

.login-card h2 {
  margin: 0 0 8px;
}

.login-card p {
  margin: 0 0 22px;
  color: var(--muted);
}

.login-button {
  width: 100%;
}

.demo-users {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 22px;
}

.demo-users button {
  display: grid;
  gap: 3px;
  padding: 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #f8fafc;
  color: var(--text);
  text-align: left;
  cursor: pointer;
}

.demo-users button:hover {
  border-color: var(--accent);
  background: var(--accent-weak);
}

.demo-users small {
  color: var(--muted);
}

@media (max-width: 900px) {
  .login-panel {
    grid-template-columns: 1fr;
  }

  .login-copy {
    min-height: auto;
    padding: 30px;
  }
}
</style>
