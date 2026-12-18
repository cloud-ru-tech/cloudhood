import type { DnrHealth } from './load';

export function parseDnrHealth(value: unknown): DnrHealth | null {
  if (!value || typeof value !== 'object') return null;

  const raw = value as Record<string, unknown>;
  return {
    ok: Boolean(raw.ok),
    headerFailure: raw.headerFailure === true,
    cookieFailure: raw.cookieFailure === true,
    stuckRuleIds: Array.isArray(raw.stuckRuleIds) ? (raw.stuckRuleIds as number[]) : [],
    rejectedHeaders: Array.isArray(raw.rejectedHeaders)
      ? raw.rejectedHeaders.filter((name): name is string => typeof name === 'string')
      : undefined,
    hasUnrecognizedHeaders: raw.hasUnrecognizedHeaders === true,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  };
}
