"use client";
// 本機收藏與意願登記。雲端帳號未開放前，誠實以本機儲存運作；
// 意願登記會同時嘗試送到 /api/intent（Neon 啟用時入庫）。
export interface CollectedGift {
  id: string;
  productSlug: string;
  recipient: string;
  sender: string;
  message: string;
  photo?: string | null;
  design?: import("./design").CardDesign;
  collectedAt: string;
}
const KEY = "habitat-collection-v2";
const INTENT_KEY = "habitat-intents-v2";
const PROFILE_KEY = "habitat-profile-v2";

export function loadCollection(): CollectedGift[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function addToCollection(gift: CollectedGift): CollectedGift[] {
  const list = loadCollection().filter((g) => g.id !== gift.id);
  list.unshift(gift);
  localStorage.setItem(KEY, JSON.stringify(list));
  return list;
}
export function removeFromCollection(id: string): CollectedGift[] {
  const list = loadCollection().filter((g) => g.id !== id);
  localStorage.setItem(KEY, JSON.stringify(list));
  return list;
}
export function isCollected(id: string): boolean {
  return loadCollection().some((g) => g.id === id);
}
export async function registerIntent(productSlug: string, contact: string): Promise<{ cloud: boolean }> {
  const list = JSON.parse(localStorage.getItem(INTENT_KEY) || "[]");
  list.push({ productSlug, contact, at: new Date().toISOString() });
  localStorage.setItem(INTENT_KEY, JSON.stringify(list));
  try {
    const res = await fetch("/api/intent", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ productSlug, contact }),
    });
    const data = await res.json().catch(() => ({}));
    return { cloud: Boolean(data.stored) };
  } catch { return { cloud: false }; }
}
export function loadProfile(): { name: string; email: string } {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{"name":"","email":""}'); }
  catch { return { name: "", email: "" }; }
}
export function saveProfile(p: { name: string; email: string }) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
}

export interface SentGift {
  giftId: string; code: string; ownerToken: string;
  productSlug: string; recipient: string; sender: string; createdAt: string; claimMode?: string;
}
const SENT_KEY = "habitat-sent-v1";
export function loadSent(): SentGift[] {
  try { return JSON.parse(localStorage.getItem(SENT_KEY) || "[]"); } catch { return []; }
}
export function addSent(gift: SentGift): SentGift[] {
  const list = loadSent().filter((g) => g.giftId !== gift.giftId);
  list.unshift(gift);
  localStorage.setItem(SENT_KEY, JSON.stringify(list.slice(0, 50)));
  return list;
}
export function removeSent(giftId: string): SentGift[] {
  const list = loadSent().filter((g) => g.giftId !== giftId);
  localStorage.setItem(SENT_KEY, JSON.stringify(list));
  return list;
}
