"use client";
// 本機媒體庫：圖片/影片 Blob 存瀏覽器 IndexedDB，不出裝置、不上傳伺服器。
// 清除瀏覽器網站資料會一併刪除；換裝置不同步；雲端同步為未來 opt-in 功能。
export interface MediaItem {
  id: string; name: string; kind: "image" | "video";
  mime: string; size: number; createdAt: string;
  poster?: string | null; duration?: number;
  blob: Blob;
}
export const IMAGE_MAX_BYTES = 20 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 80 * 1024 * 1024;

const DB_NAME = "snowrealm-habitat-media";
const STORE = "media";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: "id" }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const mediaPut = (item: MediaItem) => tx("readwrite", (s) => s.put(item));
export const mediaGet = (id: string) => tx<MediaItem | undefined>("readonly", (s) => s.get(id));
export const mediaDelete = (id: string) => tx("readwrite", (s) => s.delete(id));
export const mediaClear = () => tx("readwrite", (s) => s.clear());
export async function mediaList(): Promise<MediaItem[]> {
  const all = await tx<MediaItem[]>("readonly", (s) => s.getAll());
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function storageEstimate(): Promise<{ usage: number; quota: number }> {
  if (navigator.storage?.estimate) {
    const e = await navigator.storage.estimate();
    return { usage: e.usage ?? 0, quota: e.quota ?? 0 };
  }
  return { usage: 0, quota: 0 };
}
export const formatBytes = (n: number) =>
  n < 1024 ? `${n} B` : n < 1024 ** 2 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 ** 2).toFixed(1)} MB`;

/** 偵測瀏覽器能否解碼此影片格式 */
export function canPlayVideo(mime: string): boolean {
  const v = document.createElement("video");
  return v.canPlayType(mime) !== "";
}

/** 擷取影片封面幀（指定秒數）為 dataURL */
export function captureVideoPoster(file: Blob, atSeconds = 0.5): Promise<{ poster: string; duration: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.src = url;
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(atSeconds, Math.max(0, video.duration - 0.1));
    };
    video.onseeked = () => {
      const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const poster = canvas.toDataURL("image/jpeg", 0.8);
      const duration = video.duration;
      URL.revokeObjectURL(url);
      resolve({ poster, duration });
    };
    video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("video_decode_failed")); };
  });
}

/** 圖片壓縮：最長邊 1080px，WebP 優先、JPEG 備援 */
export function compressImage(file: Blob, maxEdge = 1080): Promise<{ dataUrl: string; bytes: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      let dataUrl = canvas.toDataURL("image/webp", 0.82);
      if (!dataUrl.startsWith("data:image/webp")) dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      resolve({ dataUrl, bytes: Math.round((dataUrl.length * 3) / 4) });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image_decode_failed")); };
    img.src = url;
  });
}

export async function addMediaFile(file: File): Promise<MediaItem> {
  const isVideo = file.type.startsWith("video/");
  const isImage = file.type.startsWith("image/");
  if (!isVideo && !isImage) throw new Error("只支援圖片（JPG/PNG/WebP）與影片（MP4/WebM/MOV，依瀏覽器解碼能力）。");
  if (isImage && file.size > IMAGE_MAX_BYTES) throw new Error(`圖片超過上限 ${formatBytes(IMAGE_MAX_BYTES)}。`);
  if (isVideo && file.size > VIDEO_MAX_BYTES) throw new Error(`影片超過上限 ${formatBytes(VIDEO_MAX_BYTES)}，請先剪短或壓縮。`);
  if (isVideo && !canPlayVideo(file.type)) {
    throw new Error(`這個瀏覽器無法解碼 ${file.type || "此影片格式"}。建議改用 MP4（H.264）或 WebM，或換 Chrome/Safari 再試。`);
  }
  const item: MediaItem = {
    id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
    name: file.name, kind: isVideo ? "video" : "image",
    mime: file.type, size: file.size, createdAt: new Date().toISOString(),
    poster: null, blob: file,
  };
  if (isVideo) {
    const { poster, duration } = await captureVideoPoster(file);
    item.poster = poster; item.duration = duration;
  }
  await mediaPut(item);
  return item;
}
