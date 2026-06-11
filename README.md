# yy-cwbx-vue3

远程财务报销 AI Agent 系统前端，基于 Vue 3 + Vite + TypeScript + Pinia + Vue Router + Element Plus。

## 运行

```bash
npm install
npm run dev
```

默认启用本地模拟数据，可完整演示登录、角色菜单、报销、AI 识别、审批、财务、付款、知识库和日志。

如需接入真实后端：

```bash
cp .env.example .env.local
```

将 `.env.local` 设置为：

```env
VITE_API_BASE=/api
VITE_USE_MOCK=false
```

Vite 已将 `/api` 代理到 `http://localhost:9000`，可按网关实际端口调整 `vite.config.ts`。

## 演示账号

所有演示账号密码均为 `123456`。

- `employee`：普通员工
- `dept_leader`：部门负责人
- `dept_manager`：部门经理
- `general_manager`：总经理
- `finance_manager`：财务主管
- `finance_staff`：财务人员
- `admin`：系统管理员

## 已覆盖模块

- 登录、退出、Sa-Token 兼容请求头封装
- 按角色和权限动态展示菜单
- 报销单新增、修改、保存草稿、提交、撤回、删除、查询
- 多条报销明细、附件上传、图片/PDF/Word/Excel 类型入口
- AI 票据识别，金额、日期、发票号、销售方等结构化结果展示
- AI 自动填表，识别结果写入报销申请和明细
- AI 合规预审、审批建议、财务审核建议
- 按金额自动展示审批流程，小额/中额/较大/大额多级流转
- 审批任务处理、审批历史
- 财务审核、付款登记、付款凭证上传
- 用户、部门、角色、权限、API Key、报销规则、金额规则、操作日志
- 企业制度文件上传、解析、向量知识库状态展示
- 基于制度的智能问答
- 明确提示 AI 不替代人工审批和财务审核

## 后端接口映射

核心接口与后端模块保持一致：

- `/auth/login`、`/auth/user-info`、`/auth/logout`
- `/baoxiaoyewu/reimbursement/*`
- `/oss/file/*`
- `/agent/recognition/recognize`
- `/agent/reimbursement/auto-fill`
- `/agent/review/precheck`
- `/agent/knowledge/index`
- `/agent/chat/ask`
- `/approval/task/*`
- `/approval/amount-rule/page`
- `/finance/audit/*`
- `/finance/payment/*`
- `/system/user/*`、`/system/department/*`、`/system/permission/*`、`/system/operation-log/*`、`/system/api-key/*`
