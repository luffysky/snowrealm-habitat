import { test } from "node:test";
import assert from "node:assert/strict";
import gifenc from "gifenc";
const { GIFEncoder, quantize, applyPalette } = gifenc;

// 模式 C 加密邏輯（與 lib/cloud-client.ts 相同演算法的 Node 驗證）
const enc = new TextEncoder();
async function deriveKey(code, salt) {
  const material = await crypto.subtle.importKey("raw", enc.encode(code.trim().toUpperCase()), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function encryptBytes(plain, code) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(code, salt);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  const out = new Uint8Array(28 + cipher.length);
  out.set(salt, 0); out.set(iv, 16); out.set(cipher, 28);
  return out;
}
async function decryptBytes(encrypted, code) {
  const key = await deriveKey(code, encrypted.slice(0, 16));
  return new Uint8Array(await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: encrypted.slice(16, 28) }, key, encrypted.slice(28)));
}

test("模式 C mock：密文上傳→收件人解密→撤銷後無法開啟，伺服器只見密文", async () => {
  const store = new Map(); // mock R2
  const bundle = enc.encode(JSON.stringify({ message: "聖誕快樂，秘密祝福", media: "fake-video-bytes" }));
  const cipher = await encryptBytes(bundle, "ABCD-2345");
  store.set("gifts/test.bin", cipher);
  // 伺服器端只見密文：不含明文
  assert.ok(!new TextDecoder().decode(cipher).includes("秘密祝福"));
  // 收件人正確碼解密
  const plain = await decryptBytes(store.get("gifts/test.bin"), "ABCD-2345");
  assert.equal(JSON.parse(new TextDecoder().decode(plain)).message, "聖誕快樂，秘密祝福");
  // 錯碼失敗
  await assert.rejects(() => decryptBytes(store.get("gifts/test.bin"), "WXYZ-9876"));
  // 撤銷 = 刪密文，之後無法開啟
  store.delete("gifts/test.bin");
  assert.equal(store.get("gifts/test.bin"), undefined);
});

test("GIF 編碼產出合法 GIF89a 檔頭與合理大小", () => {
  const w = 160, h = 213, frames = 12;
  const gif = GIFEncoder();
  for (let f = 0; f < frames; f++) {
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      rgba[i * 4] = 36 + f * 8; rgba[i * 4 + 1] = 68; rgba[i * 4 + 2] = 58; rgba[i * 4 + 3] = 255;
    }
    const palette = quantize(rgba, 256);
    gif.writeFrame(applyPalette(rgba, palette), w, h, { palette, delay: 83, repeat: 0 });
  }
  gif.finish();
  const bytes = gif.bytes();
  assert.equal(new TextDecoder().decode(bytes.slice(0, 6)), "GIF89a");
  assert.ok(bytes.length > 200 && bytes.length < 500000, `size=${bytes.length}`);
});
