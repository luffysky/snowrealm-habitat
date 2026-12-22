"use client";
import { useEffect, useRef, useState } from "react";
import { Upload, Play, Pause, Trash2, Music } from "lucide-react";
import { mediaList, mediaPut, mediaDelete, formatBytes, type MediaItem } from "@/lib/media-library";
import { playUpload, pausePlayer, getPlayerState, subscribePlayer } from "@/lib/player-store";

/** 我的上傳音樂：存本機 IndexedDB，不上傳伺服器；選用後 design.music = upload:<id> */
export default function MusicUpload({ selected, onSelect }: {
  selected?: string; onSelect: (musicId: string) => void;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [error, setError] = useState("");
  const [, force] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const refresh = () => mediaList().then((all) => setItems(all.filter((i) => i.kind === "audio"))).catch(() => {});
  useEffect(() => { refresh(); return subscribePlayer(() => force((n) => n + 1)); }, []);
  const st = getPlayerState();

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    for (const file of [...files]) {
      if (!file.type.startsWith("audio/")) { setError(`「${file.name}」不是音樂檔，已略過。`); continue; }
      const item: MediaItem = {
        id: `audio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name.replace(/\.[^.]+$/, ""), kind: "audio", category: "我的上傳",
        mime: file.type, size: file.size, createdAt: new Date().toISOString(), blob: file,
      };
      try { await mediaPut(item); onSelect(`upload:${item.id}`); }
      catch { setError("存不進本機媒體庫，可能是瀏覽器配額滿了。"); }
    }
    refresh();
  };

  return (
    <div className="music-upload">
      <div className="preset-row">
        <button type="button" className="btn ghost small" onClick={() => inputRef.current?.click()}>
          <Upload size={14} /> 上傳我的音樂
        </button>
        <input ref={inputRef} type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg" multiple hidden
          aria-label="上傳音樂" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
        <small className="privacy-note">存這台裝置本機，不上傳伺服器；請確認你有權使用上傳的音樂。</small>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {items.length === 0
        ? <p className="privacy-note"><Music size={14} /> 我的上傳是空的，上傳後會列在這裡，可選用與試聽。</p>
        : (
          <ul className="music-upload-list">
            {items.map((item) => {
              const id = `upload:${item.id}`;
              const playing = st.id === id && st.playing;
              return (
                <li key={item.id} className={selected === id ? "active" : ""}>
                  <button type="button" className="music-upload-name" onClick={() => onSelect(id)}>
                    {item.name}<small>{formatBytes(item.size)}{selected === id ? " · 已選用" : ""}</small>
                  </button>
                  <button type="button" className="btn ghost small" aria-label={playing ? "停止試聽" : "試聽"}
                    onClick={() => playing ? pausePlayer() : playUpload(id, item.name, "我的上傳", item.blob).catch(() => setError("這個音樂檔瀏覽器播不了，換 MP3 試試。"))}>
                    {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? "停止" : "試聽"}
                  </button>
                  <button type="button" className="btn ghost small danger" aria-label="刪除"
                    onClick={async () => { if (playing) pausePlayer(); await mediaDelete(item.id); refresh(); }}>
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
    </div>
  );
}
