export const POLICY_VERSION: string;
export const MAGIC_LINK_TTL_SECONDS: number;
export function checkMagicToken(record: any, now?: number): { ok: boolean; reason?: string };
export function newMagicTokenRecord(now?: number): any;
export function createRateLimiter(opts?: any): any;
export function makeConsentRecord(userId: string, opts?: any, now?: Date): any;
export function accountDeletionPlan(userId: string): any;
export function buildDataExport(input: any, now?: Date): any;
export function auditEntry(action: string, userId: string, now?: Date): any;
