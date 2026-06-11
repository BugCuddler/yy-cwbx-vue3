<template>
  <div class="panel ai-panel">
    <div class="panel-header">
      <div>
        <h2 class="panel-title"><Sparkles :size="18" /> AI 建议</h2>
        <p class="panel-subtitle">仅作为辅助判断，最终处理必须人工确认</p>
      </div>
      <el-tag :type="risk.type">{{ risk.label }}</el-tag>
    </div>
    <div class="panel-body">
      <p class="suggestion">{{ record?.suggestion || '暂无 AI 建议，可先发起识别、预审或审核建议。' }}</p>
      <div v-if="record?.riskPoints?.length" class="risk-list">
        <div v-for="point in record.riskPoints" :key="point" class="risk-point">
          <TriangleAlert :size="15" />
          <span>{{ point }}</span>
        </div>
      </div>
      <div v-if="record?.matchedPolicies?.length" class="policy-list">
        <h3>制度依据</h3>
        <div v-for="policy in record.matchedPolicies" :key="policy.chunkTitle" class="policy-item">
          <strong>{{ policy.chunkTitle }}</strong>
          <p>{{ policy.chunkContent }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Sparkles, TriangleAlert } from 'lucide-vue-next';
import type { AiReviewRecord } from '@/types';
import { riskMeta } from '@/utils/format';

const props = defineProps<{
  record?: AiReviewRecord;
}>();

const risk = computed(() => riskMeta(props.record?.riskLevel));
</script>

<style scoped>
.suggestion {
  margin: 0;
  color: #283348;
  line-height: 1.7;
}

.risk-list,
.policy-list {
  display: grid;
  gap: 9px;
  margin-top: 14px;
}

.risk-point {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 10px;
  border-radius: 8px;
  background: #fff7ed;
  color: #9a4f12;
  font-size: 13px;
}

.policy-list h3 {
  margin: 0;
  font-size: 13px;
}

.policy-item {
  padding: 10px;
  border: 1px solid #e3edf6;
  border-radius: 8px;
  background: #f8fbff;
}

.policy-item strong {
  font-size: 13px;
}

.policy-item p {
  margin: 6px 0 0;
  color: #566174;
  font-size: 12px;
  line-height: 1.65;
}
</style>
