import type { RoleCode } from '@/types';

export function hasAnyRole(roles: RoleCode[], expected?: RoleCode[]) {
  if (!expected || expected.length === 0) return true;
  return expected.some((role) => roles.includes(role));
}

export function hasPermission(permissions: string[], code?: string) {
  if (!code) return true;
  return permissions.includes(code);
}

export function canEditReimbursement(status: number) {
  return [0, 5, 6].includes(status);
}

export function canSubmitReimbursement(status: number) {
  return [0, 5, 6].includes(status);
}

export function canWithdrawReimbursement(status: number) {
  return status === 1;
}

export function canDeleteReimbursement(status: number) {
  return [0, 5, 6, 7].includes(status);
}
