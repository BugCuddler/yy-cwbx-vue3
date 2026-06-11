<template>
  <el-tag :type="meta.type" effect="light">{{ meta.label }}</el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { statusMeta, taskStatusMeta } from '@/utils/format';

const props = defineProps<{
  status: number;
  kind?: 'reimbursement' | 'task';
}>();

const meta = computed(() => (props.kind === 'task' ? taskStatusMeta(props.status) : statusMeta(props.status)));
</script>
