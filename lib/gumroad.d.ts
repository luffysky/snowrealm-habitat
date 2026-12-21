export const GUMROAD_TIERS: [string, string, string][];
export const GUMROAD_LINKS: Record<string, string>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseGumroadVerify(json: any): { ok: boolean; error?: string; saleId?: string; email?: string; priceCents?: number; currency?: string; uses?: number; productName?: string; createdAt?: string };
