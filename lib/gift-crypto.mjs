// 禮物存取控制：payload 以領取碼衍生金鑰做 AES-GCM 加密。
// 加密 payload 放在 URL fragment（#p=...），不會送到伺服器；
// 領取碼由贈送者另行傳給收件人，不進 URL。錯碼 = 解密失敗，無法揭曉。
const enc = new TextEncoder();
const dec = new TextDecoder();

export function generateClaimCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = [...bytes].map((b) => alphabet[b % alphabet.length]);
  return `${chars.slice(0, 4).join("")}-${chars.slice(4).join("")}`;
}

export function generateGiftId() {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const b64url = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const fromB64url = (s) => {
  const b64 = s.replaceAll("-", "+").replaceAll("_", "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function deriveKey(code, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    enc.encode(code.trim().toUpperCase()),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** payload: 任意 JSON 物件 → 加密字串（放 URL fragment） */
export async function encryptGift(payload, code) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(code, salt);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(JSON.stringify(payload)),
  );
  return [b64url(salt), b64url(iv), b64url(cipher)].join(".");
}

/** 錯碼或竄改 payload 會 throw，不回傳部分內容 */
export async function decryptGift(encrypted, code) {
  const parts = String(encrypted).split(".");
  if (parts.length !== 3) throw new Error("invalid_payload");
  const [salt, iv, cipher] = parts.map(fromB64url);
  const key = await deriveKey(code, salt);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
  return JSON.parse(dec.decode(plain));
}

/** 領取碼雜湊（雲端登記用，伺服器不存明碼） */
export async function hashClaimCode(code, giftId) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    enc.encode(`${giftId}:${code.trim().toUpperCase()}`),
  );
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function validateGiftPayload(p) {
  if (!p || typeof p !== "object") return false;
  if (typeof p.productSlug !== "string" || !p.productSlug) return false;
  if (typeof p.recipient !== "string" || p.recipient.length > 40) return false;
  if (typeof p.sender !== "string" || p.sender.length > 40) return false;
  if (typeof p.message !== "string" || p.message.length > 600) return false;
  if (p.photo != null && (typeof p.photo !== "string" || p.photo.length > 900000)) return false;
  return true;
}
