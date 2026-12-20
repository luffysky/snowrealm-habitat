export interface QrColorOption { id: string; name: string; value: string }
export interface CardTheme {
  name: string; bg: string; ink: string; accent: string;
  gold: string; muted: string; qrFg: string; qrBg: string;
}
export interface QrDesign {
  theme: string; sizePct: number; fg: string; bg: string;
  moduleStyle: string; finderStyle: string; logo: string; frame: string;
}
export const QR_FG_COLORS: QrColorOption[];
export const QR_BG_COLORS: QrColorOption[];
export const CARD_THEMES: Record<string, CardTheme>;
export const QR_MODULE_STYLES: { id: string; name: string }[];
export const QR_FINDER_STYLES: { id: string; name: string }[];
export const QR_LOGO_OPTIONS: { id: string; name: string; src?: string }[];
export const QR_FRAME_STYLES: { id: string; name: string }[];
export function defaultQrDesign(theme?: string): QrDesign;
export function luminance(hex: string): number;
export function contrastRatio(a: string, b: string): number;
export const QR_MIN_CONTRAST: number;
export function ensureQrContrast(fg: string, bg: string): { fg: string; adjusted: boolean; ratio: number };
