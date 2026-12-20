export interface GiftPayload {
  productSlug: string;
  recipient: string;
  sender: string;
  message: string;
  photo?: string | null;
  design?: import("./design").CardDesign;
  cloud?: boolean; // true = 模式 C，內容在加密雲端密文包，payload 只帶標記
  createdAt: string;
}
export function generateClaimCode(): string;
export function generateGiftId(): string;
export function encryptGift(payload: GiftPayload | Record<string, unknown>, code: string): Promise<string>;
export function decryptGift(encrypted: string, code: string): Promise<GiftPayload & Record<string, unknown>>;
export function hashClaimCode(code: string, giftId: string): Promise<string>;
export function validateGiftPayload(p: unknown): boolean;
