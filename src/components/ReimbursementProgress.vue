<template>
  <div class="progress-card">
    <el-steps :active="activeStep" finish-status="success" process-status="process" align-center>
      <el-step v-for="step in steps" :key="step.value" :title="step.title" />
    </el-steps>
    <el-alert
      v-if="statusHint"
      class="progress-alert"
      :type="statusHint.type"
      :title="statusHint.title"
      :description="statusHint.description"
      show-icon
      :closable="false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  status?: number;
}>();

const steps = [
  { value: 0, title: '草稿' },
  { value: 1, title: '审批中' },
  { value: 2, title: '财务审核' },
  { value: 3, title: '待付款' },
  { value: 4, title: '已付款' },
];

const activeStep = computed(() => {
  switch (props.status) {
    case 4:
      return 5;
    case 3:
      return 3;
    case 2:
      return 2;
    case 1:
      return 1;
    case 5:
      return 1;
    case 6:
    case 7:
    case 0:
    default:
      return 0;
  }
});

const statusHint = computed(() => {
  if (props.status === 5) {
    return {
      type: 'error' as const,
      title: '已驳回',
      description: '可根据审批意见修改后重新提交，AI 建议仍只作为辅助参考。',
    };
  }
  if (props.status === 6) {
    return {
      type: 'info' as const,
      title: '已撤回',
      description: '当前报销单回到可编辑状态，修改后可以再次提交审批。',
    };
  }
  if (props.status === 7) {
    return {
      type: 'info' as const,
      title: '已作废',
      description: '该报销单已结束，建议仅用于留档查询。',
    };
  }
  return null;
});
</script>

<style scoped>
.progress-card {
  display: grid;
  gap: 12px;
  margin-bottom: 18px;
  padding: 14px;
  border: 1px solid #dfe8f2;
  border-radius: 8px;
  background: #fbfdff;
}

.progress-alert {
  margin-top: 2px;
}
</style>
