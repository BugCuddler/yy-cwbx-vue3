import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { authApi } from '@/api/services';
import type { RoleCode, UserInfo } from '@/types';

const userStorageKey = 'yy-cwbx-user';
const tokenNameKey = 'yy-cwbx-token-name';
const tokenValueKey = 'yy-cwbx-token-value';

function readStoredUser(): UserInfo | null {
  const raw = localStorage.getItem(userStorageKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserInfo;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserInfo | null>(readStoredUser());
  const loading = ref(false);

  const isLoggedIn = computed(() => Boolean(user.value));
  const roles = computed<RoleCode[]>(() => user.value?.roles ?? []);
  const permissions = computed<string[]>(() => user.value?.permissions ?? []);
  const displayName = computed(() => user.value?.realName || user.value?.username || '未登录');

  function persist(nextUser: UserInfo) {
    user.value = nextUser;
    localStorage.setItem(userStorageKey, JSON.stringify(nextUser));
    if (nextUser.tokenName && nextUser.tokenValue) {
      localStorage.setItem(tokenNameKey, nextUser.tokenName);
      localStorage.setItem(tokenValueKey, nextUser.tokenValue);
    }
  }

  async function login(username: string, password: string) {
    loading.value = true;
    try {
      const result = await authApi.login({ username, password });
      persist(result);
      try {
        return await refreshUser();
      } catch {
        return result;
      }
    } finally {
      loading.value = false;
    }
  }

  async function refreshUser() {
    const result = await authApi.userInfo();
    persist({ ...result, tokenName: user.value?.tokenName, tokenValue: user.value?.tokenValue });
    return result;
  }

  async function logout() {
    await authApi.logout();
    user.value = null;
    localStorage.removeItem(userStorageKey);
    localStorage.removeItem(tokenNameKey);
    localStorage.removeItem(tokenValueKey);
  }

  function hasRole(expected?: RoleCode[]) {
    if (!expected || expected.length === 0) return true;
    return expected.some((role) => roles.value.includes(role));
  }

  function hasPermission(code?: string) {
    if (!code) return true;
    return permissions.value.includes(code);
  }

  return {
    user,
    loading,
    isLoggedIn,
    roles,
    permissions,
    displayName,
    login,
    refreshUser,
    logout,
    hasRole,
    hasPermission,
  };
});
