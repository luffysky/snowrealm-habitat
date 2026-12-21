export const CHANNELS: string[];
export const CHANNEL_LABELS: Record<string, string>;
export const CURRENCIES: string[];
export type RevenueEntry = {
  channel: string; currency: string; gross: number; fee: number; net: number;
  occurredAt: string; item: string; note: string; externalId: string; status: string;
  dedupeKey?: string;
};
export function normalizeEntry(input?: Record<string, unknown>): { ok: boolean; errors: string[]; entry: RevenueEntry };
export function round2(n: number): number;
export function dedupeKey(entry: RevenueEntry, source?: string): string;
export function parseCsv(text: string): { headers: string[]; rows: string[][] };
export function guessMapping(headers: string[]): Record<string, number>;
export function csvToEntries(text: string, opts?: { channel?: string; currency?: string; mapping?: Record<string, number> | null }):
  { headers: string[]; mapping: Record<string, number>; entries: RevenueEntry[]; errors: { row: number; errors: string[]; raw: string }[] };
export function normalizeDate(v: unknown): string;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function summarize(entries: any[]): { channel: string; currency: string; count: number; gross: number; fee: number; net: number }[];
export function webhookEntry(channel: string, payload?: Record<string, unknown>): { ok: boolean; errors: string[]; entry: RevenueEntry };
