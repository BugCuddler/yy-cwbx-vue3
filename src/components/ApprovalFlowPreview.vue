<template>
  <div class="flow-preview">
    <div class="flow-head">
      <span>{{ matched.name }}</span>
      <strong>{{ money(amount) }}</strong>
    </div>
    <div class="flow-nodes">
      <div v-for="node in matched.nodes" :key="node" class="flow-node">
        <span>{{ node }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { processNodesByAmount } from '@/utils/constants';
import { money } from '@/utils/format';

const props = defineProps<{
  amount: number;
}>();

const matched = computed(() => processNodesByAmount.find((item) => props.amount <= item.max) ?? processNodesByAmount[0]);
</script>

<style scoped>
.flow-preview {
  display: grid;
  gap: 12px;
}

.flow-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: #2d3748;
  font-size: 13px;
}

.flow-nodes {
  display: grid;
  gap: 8px;
}

.flow-node {
  position: relative;
  min-height: 36px;
  padding: 9px 10px 9px 28px;
  border: 1px solid #dde8f2;
  border-radius: 8px;
  background: #fff;
  color: #334155;
  font-size: 13px;
}

.flow-node::before {
  content: "";
  position: absolute;
  left: 10px;
  top: 14px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #126b6f;
}
</style>
