export type AdminRole = "admin" | "support" | "readonly";
export function parseEmails(v: unknown): string[];
export function roleFor(email: string | null | undefined, env: Record<string, string | undefined>): AdminRole | null;
export function adminConfigured(env: Record<string, string | undefined>): boolean;
export function canDo(role: AdminRole | null, action: string): boolean;
export const INQUIRY_STAGES: string[];
export const STAGE_LABELS: Record<string, string>;
