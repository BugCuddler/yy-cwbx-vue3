<template>
  <div class="upload-box">
    <el-upload
      drag
      multiple
      :auto-upload="false"
      :show-file-list="false"
      accept=".png,.jpg,.jpeg,.pdf,.doc,.docx,.xls,.xlsx"
      @change="handleChange"
    >
      <div class="upload-inner">
        <UploadCloud :size="30" />
        <strong>拖入或选择票据/制度文件</strong>
        <span>支持图片、PDF、Word、Excel</span>
      </div>
    </el-upload>
    <div v-if="files.length" class="uploaded-list">
      <div v-for="file in files" :key="file.id" class="uploaded-item">
        <FileText :size="16" />
        <span>{{ file.originalName }}</span>
        <em>{{ fileSize(file.fileSize) }}</em>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { UploadFile } from 'element-plus';
import { ElMessage } from 'element-plus';
import { FileText, UploadCloud } from 'lucide-vue-next';
import { ossApi } from '@/api/services';
import { useAuthStore } from '@/stores/auth';
import type { Attachment } from '@/types';
import { fileSize } from '@/utils/format';

const props = defineProps<{
  businessId?: number;
  businessType?: string;
}>();

const files = defineModel<Attachment[]>({ default: [] });
const emit = defineEmits<{
  uploaded: [Attachment[]];
}>();

const auth = useAuthStore();

async function handleChange(uploadFile: UploadFile) {
  if (!uploadFile.raw) return;
  const result = (await ossApi.upload(uploadFile.raw, props.businessId, props.businessType, auth.user ?? undefined)) as {
    fileId?: number;
    id?: number;
    originalName: string;
    fileName: string;
    fileUrl?: string;
    fileType: string;
    fileSize: number;
    fileSuffix: string;
  };
  const attachment = {
    id: result.fileId ?? result.id,
    businessId: props.businessId,
    businessType: props.businessType,
    uploaderId: auth.user?.userId ?? 0,
    originalName: result.originalName,
    fileName: result.fileName,
    fileUrl: result.fileUrl,
    fileType: result.fileType,
    fileSize: result.fileSize,
    fileSuffix: result.fileSuffix,
    status: 1,
    createTime: new Date().toISOString(),
  } as Attachment;
  files.value = [attachment, ...files.value];
  emit('uploaded', files.value);
  ElMessage.success('附件上传成功');
}
</script>

<style scoped>
.upload-box {
  display: grid;
  gap: 12px;
}

.upload-inner {
  display: grid;
  place-items: center;
  gap: 6px;
  color: #334155;
}

.upload-inner span {
  color: #657085;
  font-size: 12px;
}

.uploaded-list {
  display: grid;
  gap: 8px;
}

.uploaded-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border: 1px solid #e5eaf1;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
}

.uploaded-item span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.uploaded-item em {
  color: #657085;
  font-style: normal;
  font-size: 12px;
}
</style>
