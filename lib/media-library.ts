"use client";
// 本機媒體庫：圖片/影片 Blob 存瀏覽器 IndexedDB，不出裝置、不上傳伺服器。
// 清除瀏覽器網站資料會一併刪除；換裝置不同步；雲端同步為未來 opt-in 功能。
export interface MediaItem {
  id: string; name: string; kind: "image" | "video" | "audio";
  category?: string;
  mime: string; size: number; createdAt: string;
  poster?: string | null; duration?: number;
  blob: Blob;
}
// 圖片/影片大小不設硬上限，依瀏覽器儲存配額為準（超配額誠實提示）。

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
  const isAudio = file.type.startsWith("audio/");
  if (!isVideo && !isImage && !isAudio) throw new Error("只支援圖片、影片與音樂（MP3/WAV/M4A/OGG）。");
  const est = await storageEstimate().catch(() => ({ usage: 0, quota: 0 }));
  if (est.quota > 0 && est.usage + file.size > est.quota) {
    throw new Error(`瀏覽器儲存空間不足：已用 ${formatBytes(est.usage)} / 配額 ${formatBytes(est.quota)}，此檔案 ${formatBytes(file.size)} 放不下。請刪除本機媒體庫舊檔案或清除網站資料後再試。`);
  }
  if (isVideo && !canPlayVideo(file.type)) {
    throw new Error(`這個瀏覽器無法解碼 ${file.type || "此影片格式"}。建議改用 MP4（H.264）或 WebM，或換 Chrome/Safari 再試。`);
  }
  const item: MediaItem = {
    id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
    name: file.name, kind: isVideo ? "video" : isAudio ? "audio" : "image",
    mime: file.type, size: file.size, createdAt: new Date().toISOString(),
    poster: null, blob: file,
  };
  if (isVideo) {
    const { poster, duration } = await captureVideoPoster(file);
    item.poster = poster; item.duration = duration;
  }
  try {
    await mediaPut(item);
  } catch {
    throw new Error("存入本機媒體庫失敗，可能是瀏覽器儲存配額已滿。請刪除舊檔案後再試。");
  }
  return item;
}
