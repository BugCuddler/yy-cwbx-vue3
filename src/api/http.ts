import axios from 'axios';
import { ElMessage } from 'element-plus';
import type { Result } from '@/types';

const tokenPrefix = import.meta.env.VITE_TOKEN_PREFIX || 'yy';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 20000,
});

http.interceptors.request.use((config) => {
  const tokenName = localStorage.getItem('yy-cwbx-token-name');
  const tokenValue = localStorage.getItem('yy-cwbx-token-value');
  const userRaw = localStorage.getItem('yy-cwbx-user');
  if (tokenName && tokenValue) {
    config.headers[tokenName] = tokenPrefix && !tokenValue.startsWith(`${tokenPrefix} `) ? `${tokenPrefix} ${tokenValue}` : tokenValue;
  }
  if (userRaw) {
    const user = JSON.parse(userRaw);
    config.headers['login-user-id'] = user.userId;
    config.headers['login-username'] = user.username;
    config.headers['login-role-code'] = user.roles?.[0];
    config.headers['login-department-id'] = user.departmentId;
  }
  return config;
});

http.interceptors.response.use(
  (response) => {
    const body = response.data as Result<unknown>;
    if (body && body.success === false) {
      ElMessage.error(body.message || '请求失败');
      return Promise.reject(new Error(body.message || '请求失败'));
    }
    return body?.data ?? response.data;
  },
  (error) => {
    ElMessage.error(error?.response?.data?.message || error.message || '网络异常');
    return Promise.reject(error);
  },
);

export default http;
