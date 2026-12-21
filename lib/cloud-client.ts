"use client";
// 模式 C 客戶端：媒體與禮物資料在瀏覽器端以領取碼衍生金鑰加密，
// 只上傳密文；收件人下載密文在本機解密，存入本機媒體庫/收藏。
const enc = new TextEncoder();

async function deriveKey(code: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey(
    "raw", enc.encode(code.trim().toUpperCase()), "PBKDF2", false, ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 120000, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
}

/** 加密任意 bytes → [salt16][iv12][cipher] */
export async function encryptBytes(plain: Uint8Array, code: string): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(code, salt);
  const cipher = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource }, key, plain as BufferSource,
  ));
  const out = new Uint8Array(28 + cipher.length);
  out.set(salt, 0); out.set(iv, 16); out.set(cipher, 28);
  return out;
}

export async function decryptBytes(encrypted: Uint8Array, code: string): Promise<Uint8Array> {
  if (encrypted.length < 29) throw new Error("invalid_ciphertext");
  const salt = encrypted.slice(0, 16), iv = encrypted.slice(16, 28), cipher = encrypted.slice(28);
  const key = await deriveKey(code, salt);
  return new Uint8Array(await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource }, key, cipher as BufferSource,
  ));
}

export interface CloudStatus { configured: boolean; maxCipherBytes?: number }
export async function cloudStatus(): Promise<CloudStatus> {
  try {
    const res = await fetch("/api/cloud-gifts", { method: "GET" });
    return await res.json();
  } catch { return { configured: false }; }
}

/** 上傳加密禮物包，回傳 giftId（密文位置由伺服器 metadata 管理） */
export async function uploadCloudGift(params: {
  giftId: string; productSlug: string; code: string; ownerToken: string; claimMode?: string;
  claimCodeHash: string; bundle: Uint8Array;
  onProgress?: (pct: number, etaSeconds: number | null) => void;
}): Promise<{ ok: true }> {
  const cipher = await encryptBytes(params.bundle, params.code);
  const res = await fetch("/api/cloud-gifts", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({
      action: "register", giftId: params.giftId, productSlug: params.productSlug,
      claimCodeHash: params.claimCodeHash, ownerToken: params.ownerToken, claimMode: params.claimMode,
      cipherBytes: cipher.length,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.uploadUrl) throw new Error(data.error ?? "cloud_register_failed");
  const proxyUpload = async () => {
    let binary = "";
    for (let i = 0; i < cipher.length; i += 32768) binary += String.fromCharCode(...cipher.subarray(i, i + 32768));
    const r = await fetch("/api/cloud-gifts", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "upload", giftId: params.giftId, ownerToken: params.ownerToken, cipherBase64: btoa(binary) }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.uploaded) throw new Error(d.error ?? "cipher_upload_failed");
  };
  if (cipher.length <= 3.2 * 1024 * 1024) {
    try { await proxyUpload(); return { ok: true }; } catch { /* 改走直傳 */ }
  }
  // XHR 上傳進度與預估時間（超大檔不設硬上限）
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const started = Date.now();
    xhr.open("PUT", data.uploadUrl);
    xhr.setRequestHeader("content-type", "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable || !params.onProgress) return;
      const pct = Math.round((e.loaded / e.total) * 100);
      const elapsed = (Date.now() - started) / 1000;
      const eta = e.loaded > 0 ? Math.max(0, Math.round(elapsed * (e.total - e.loaded) / e.loaded)) : null;
      params.onProgress(pct, eta);
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("cipher_upload_failed")));
    xhr.onerror = () => reject(new Error("cipher_upload_failed"));
    xhr.send(cipher.buffer as ArrayBuffer);
  });
  return { ok: true };
}

/** 收件人：驗證領取碼 → 取得簽名下載 → 本機解密 */
export async function downloadCloudGift(
  giftId: string, code: string, claimCodeHash: string,
  opts: { bindToken?: string; ownerToken?: string } = {},
): Promise<Uint8Array> {
  const res = await fetch("/api/cloud-gifts", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "claim", giftId, claimCodeHash, ...opts }),
  });
  const data = await res.json().catch(() => ({}));
  if (data.revoked) throw new Error("revoked");
  if (data.alreadyClaimed) throw new Error("already-claimed");
  if (!res.ok || !data.downloadUrl) throw new Error(data.error ?? "cloud_claim_failed");
  try {
    const cipherRes = await fetch(data.downloadUrl);
    if (!cipherRes.ok) throw new Error("cipher_download_failed");
    const cipher = new Uint8Array(await cipherRes.arrayBuffer());
    return decryptBytes(cipher, code);
  } catch {
    const r = await fetch("/api/cloud-gifts", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "download", giftId, claimCodeHash, ...opts }),
    });
    const d = await r.json().catch(() => ({}));
    if (d.revoked) throw new Error("revoked");
    if (d.alreadyClaimed) throw new Error("already-claimed");
    if (!r.ok || !d.cipherBase64) throw new Error(d.error ?? "cipher_download_failed");
    const bin = atob(d.cipherBase64);
    const cipher = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) cipher[i] = bin.charCodeAt(i);
    return decryptBytes(cipher, code);
  }
}

export async function revokeCloudGift(giftId: string, ownerToken: string): Promise<boolean> {
  const res = await fetch("/api/cloud-gifts", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "revoke", giftId, ownerToken }),
  }).catch(() => null);
  if (!res) return false;
  return Boolean((await res.json().catch(() => ({}))).revoked);
}

/** 收件人刪除請求 / 濫用檢舉：不需要領取碼，留下 giftId 與說明由管理員處理 */
export async function reportCloudGift(giftId: string, reason: string): Promise<boolean> {
  const res = await fetch("/api/cloud-gifts", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "report", giftId, reason: reason.slice(0, 500) }),
  }).catch(() => null);
  return Boolean(res?.ok);
}
