"use client";
import { useEffect, useRef, useState } from "react";
import { Upload, Trash2, Film, ImageIcon, HardDrive } from "lucide-react";
import {
  addMediaFile, mediaList, mediaDelete, mediaClear, storageEstimate,
  formatBytes, IMAGE_MAX_BYTES, VIDEO_MAX_BYTES, type MediaItem,
} from "@/lib/media-library";

/** 本機媒體庫：IndexedDB，只存這台裝置。onPick 選用時回傳媒體。 */
export default function MediaLibrary({ onPick, compact = false }: {
  onPick?: (item: MediaItem) => void;
  compact?: boolean;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [estimate, setEstimate] = useState({ usage: 0, quota: 0 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    const list = await mediaList().catch(() => []);
    setItems(list);
    setUrls((prev) => {
      Object.values(prev).forEach((u) => URL.revokeObjectURL(u));
      const next: Record<string, string> = {};
      for (const item of list) if (item.kind === "image") next[item.id] = URL.createObjectURL(item.blob);
      return next;
    });
    setEstimate(await storageEstimate().catch(() => ({ usage: 0, quota: 0 })));
  };
  useEffect(() => { refresh(); }, []);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setError("");
    for (const file of [...files]) {
      try { await addMediaFile(file); }
      catch (e) { setError(e instanceof Error ? e.message : "上傳失敗"); }
    }
    setBusy(false);
    refresh();
  };

  const totalBytes = items.reduce((sum, i) => sum + i.size, 0);

  return (
    <div className="media-library">
      <div className="media-head">
        <strong><HardDrive size={16} /> 本機媒體庫</strong>
        <span>已用 {formatBytes(totalBytes)}{estimate.quota ? ` · 瀏覽器配額約 ${formatBytes(estimate.quota)}` : ""}</span>
      </div>
      <p className="privacy-note">
        圖片與影片只存在這台裝置的瀏覽器（IndexedDB），不上傳伺服器。
        清除瀏覽器網站資料會一併刪掉，換裝置不會同步；雲端同步是未來 opt-in 功能，目前沒有。
        圖片上限 {formatBytes(IMAGE_MAX_BYTES)}、影片上限 {formatBytes(VIDEO_MAX_BYTES)}（MP4/WebM/MOV 依瀏覽器解碼能力）。
      </p>
      <div
        className="drop-zone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
        onClick={() => fileRef.current?.click()}
        role="button" tabIndex={0}
      >
        <Upload size={20} /> {busy ? "處理中…" : "拖放或點按上傳圖片 / 影片到本機媒體庫"}
        <input ref={fileRef} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple hidden
          onChange={(e) => upload(e.target.files)} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {items.length === 0 ? (
        <p className="privacy-note">媒體庫是空的。上傳後重新整理頁面還會在。</p>
      ) : (
        <>
          <div className={`media-grid ${compact ? "compact" : ""}`}>
            {items.map((item) => (
              <figure key={item.id} className="media-item">
                {item.kind === "video" ? (
                  item.poster
                    ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={item.poster} alt={item.name} />
                    : <span className="media-placeholder"><Film size={26} /></span>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={urls[item.id]} alt={item.name} />
                )}
                <figcaption>
                  <span>{item.kind === "video" ? <Film size={13} /> : <ImageIcon size={13} />} {item.name}</span>
                  <small>{formatBytes(item.size)}{item.duration ? ` · ${item.duration.toFixed(1)} 秒` : ""}</small>
                </figcaption>
                <div className="media-actions">
                  {onPick && <button type="button" className="btn small" onClick={() => onPick(item)}>選用</button>}
                  <button type="button" className="btn ghost small danger" aria-label={`刪除 ${item.name}`}
                    onClick={async () => {
                      if (!confirm(`刪除「${item.name}」？本機檔案會被移除，無法復原。`)) return;
                      await mediaDelete(item.id); refresh();
                    }}>
                    <Trash2 size={14} /> 刪除
                  </button>
                </div>
              </figure>
            ))}
          </div>
          <button type="button" className="btn ghost small danger"
            onClick={async () => {
              if (!confirm("清空本機媒體庫全部檔案？無法復原。")) return;
              await mediaClear(); refresh();
            }}>
            清空全部媒體
          </button>
        </>
      )}
    </div>
  );
}
