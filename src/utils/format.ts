import dayjs from 'dayjs';
import { reimbursementStatuses, riskLabels, taskStatuses } from './constants';

export function money(value?: number | string) {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function date(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD') : '-';
}

export function datetime(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-';
}

export function statusMeta(status: number) {
  return reimbursementStatuses.find((item) => item.value === status) ?? reimbursementStatuses[0];
}

export function taskStatusMeta(status: number) {
  return taskStatuses.find((item) => item.value === status) ?? taskStatuses[0];
}

export function riskMeta(level?: string) {
  if (level === 'medium' || level === 'high' || level === 'low') {
    return riskLabels[level];
  }
  return riskLabels.low;
}

export function fileSize(size?: number) {
  if (!size) return '0 KB';
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}
