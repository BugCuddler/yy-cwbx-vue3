import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiProxyTargets = {
    auth: env.VITE_AUTH_TARGET || 'http://localhost:4001',
    reimbursement: env.VITE_REIMBURSEMENT_TARGET || 'http://localhost:4002',
    finance: env.VITE_PAYMENT_TARGET || 'http://localhost:4003',
    oss: env.VITE_OSS_TARGET || 'http://localhost:4004',
    approval: env.VITE_APPROVAL_TARGET || 'http://localhost:4005',
    system: env.VITE_SYSTEM_TARGET || 'http://localhost:4006',
    agent: env.VITE_AGENT_TARGET || 'http://localhost:40010',
    gateway: env.VITE_GATEWAY_TARGET || 'http://localhost:4000',
  };
  const stripApiPrefix = (path: string) => path.replace(/^\/api/, '');

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api/auth': { target: apiProxyTargets.auth, changeOrigin: true, rewrite: stripApiPrefix },
        '/api/system': { target: apiProxyTargets.system, changeOrigin: true, rewrite: stripApiPrefix },
        '/api/oss': { target: apiProxyTargets.oss, changeOrigin: true, rewrite: stripApiPrefix },
        '/api/baoxiaoyewu': { target: apiProxyTargets.reimbursement, changeOrigin: true, rewrite: stripApiPrefix },
        '/api/approval': { target: apiProxyTargets.approval, changeOrigin: true, rewrite: stripApiPrefix },
        '/api/finance': { target: apiProxyTargets.finance, changeOrigin: true, rewrite: stripApiPrefix },
        '/api/agent': { target: apiProxyTargets.agent, changeOrigin: true, rewrite: stripApiPrefix },
        '/api': { target: apiProxyTargets.gateway, changeOrigin: true, rewrite: stripApiPrefix },
      },
    },
    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks: {
            vue: ['vue', 'vue-router', 'pinia'],
            element: ['element-plus', '@element-plus/icons-vue'],
            utils: ['axios', 'dayjs'],
          },
        },
      },
    },
  };
});
