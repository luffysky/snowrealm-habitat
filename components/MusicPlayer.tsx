"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Music, Pause, Play, SkipBack, SkipForward, Trash2, Upload, X } from "lucide-react";
import { musicTracks, musicCategories } from "@/lib/music";
import { addMediaFile, mediaList, mediaDelete, formatBytes, type MediaItem } from "@/lib/media-library";
import {
  getPlayerState, subscribePlayer, playOfficial, playUpload, pausePlayer, togglePlayer, nextTrack, seekPlayer,
} from "@/lib/player-store";

function usePlayer() {
  const [, force] = useState(0);
  useEffect(() => subscribePlayer(() => force((n) => n + 1)), []);
  return getPlayerState();
}

type Item = { id: string; name: string; category: string; source: string; upload?: MediaItem };
export function MusicLibrary() {
  const [cat, setCat] = useState("全部");
  const [q, setQ] = useState("");
  const [uploads, setUploads] = useState<MediaItem[]>([]);
  const [msg, setMsg] = useState("");
  const player = usePlayer();
  const load = () => mediaList().then((l) => setUploads(l.filter((x) => x.kind === "audio"))).catch(() => {});
  useEffect(() => { load(); }, []);
  const items: Item[] = [
    ...musicTracks.map((t) => ({ id: t.id, name: t.name, category: t.category || "抒情", source: t.source })),
    ...uploads.map((u) => ({
      id: `upload:${u.id}`, name: u.name, category: u.category || "我的上傳",
      source: `我的上傳 · ${formatBytes(u.size)} · 存本機`, upload: u,
    })),
  ];
  const shown = items.filter((x) => (cat === "全部" || x.category === cat) && (x.name + x.category).includes(q));
  const play = (x: Item) => {
    if (player.id === x.id && player.playing) return pausePlayer();
    if (x.upload) {
      playUpload(x.id, x.name, x.category, x.upload.blob)
        .catch(() => setMsg("瀏覽器無法播放此音樂格式"));
    } else playOfficial(x.id);
  };
  const upload = async (files: FileList | null) => {
    if (!files) return;
    for (const f of [...files]) {
      try { await addMediaFile(f); } catch (e) { setMsg(e instanceof Error ? e.message : "上傳失敗"); }
    }
    load();
    setMsg("音樂已存入本機媒體庫，不出裝置。贈送時請用加密雲端傳送，收件人才能聽到。");
  };
  return (
    <div className="tool-card"><h2><Music /> 音樂庫</h2>
      <div className="preset-row">{musicCategories.map((c) =>
        <button key={c} className={cat === c ? "chip active" : "chip"} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="tool-form">
        <label>搜尋音樂<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="歌名或分類" /></label>
        <label className="btn gold"><Upload size={16} />
          <span style={{ whiteSpace: "nowrap" }}>上傳我的音樂</span>
          <small style={{ whiteSpace: "nowrap" }}>MP3/WAV/M4A/OGG · 大小不限</small>
          <input type="file" accept="audio/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        </label>
      </div>
      {msg && <p role="status">{msg}</p>}
      {shown.map((x) => {
        const isPlaying = player.id === x.id && player.playing;
        return (
          <div className="tool-row" key={x.id}>
            <div><strong>{x.name}</strong><span>{x.category} · {x.source}</span></div>
            <button className="btn small" onClick={() => play(x)}>
              {isPlaying ? <Pause size={15} /> : <Play size={15} />} {isPlaying ? "暫停" : "播放"}
            </button>
            {x.upload && <button className="btn ghost small" aria-label="刪除"
              onClick={async () => { if (player.id === x.id) pausePlayer(); await mediaDelete(x.upload!.id); load(); }}>
              <Trash2 size={15} /></button>}
          </div>
        );
      })}
      <p className="privacy-note">官方音樂只放原創與公有領域旋律自製編曲，不放未授權流行歌原曲。
        使用者上傳音樂須保證有權使用，存本機 IndexedDB，清除網站資料會一併刪除。</p>
    </div>
  );
}

export default function GlobalPlayer() {
  const player = usePlayer();
  const [closed, setClosed] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    try {
      setClosed(localStorage.getItem("habitat-player-closed") === "1");
      setMinimized(localStorage.getItem("habitat-player-min") === "1");
      const p = JSON.parse(localStorage.getItem("habitat-player-pos") || "null");
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) setPos(p);
    } catch { /* ignore */ }
  }, []);
  useEffect(() => { if (player.playing) setClosed(false); }, [player.id, player.playing]);
  const close = () => {
    pausePlayer(); setClosed(true);
    try { localStorage.setItem("habitat-player-closed", "1"); } catch { /* ignore */ }
  };
  const reopen = () => {
    setClosed(false); setMinimized(false);
    try { localStorage.removeItem("habitat-player-closed"); localStorage.removeItem("habitat-player-min"); } catch { /* ignore */ }
  };
  const setMin = (v: boolean) => {
    setMinimized(v);
    try { localStorage.setItem("habitat-player-min", v ? "1" : "0"); } catch { /* ignore */ }
  };
  // 浮動拖曳：window 層級 pointer 監聽（觸控/滑鼠通用），放開吸附邊緣並記住位置
  const startDrag = (e: React.PointerEvent, onTap?: () => void) => {
    const el = (e.currentTarget as HTMLElement).closest(".global-player,.player-ball") as HTMLElement | null;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top, sx = e.clientX, sy = e.clientY;
    let moved = false, last = { x: r.left, y: r.top };
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) moved = true;
      last = {
        x: Math.min(Math.max(4, ev.clientX - dx), window.innerWidth - el.offsetWidth - 4),
        y: Math.min(Math.max(4, ev.clientY - dy), window.innerHeight - el.offsetHeight - 4),
      };
      setPos(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (!moved) { onTap?.(); return; }
      const snapped = { x: last.x + el.offsetWidth / 2 < window.innerWidth / 2 ? 8 : window.innerWidth - el.offsetWidth - 8, y: last.y };
      setPos(snapped);
      try { localStorage.setItem("habitat-player-pos", JSON.stringify(snapped)); } catch { /* ignore */ }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const style: React.CSSProperties = pos
    ? { left: pos.x, top: pos.y, bottom: "auto", transform: "none" } : {};
  if (closed) return (
    <button className="player-reopen" aria-label="開啟音樂播放器" onClick={reopen}><Music size={18} /></button>
  );
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  if (minimized) return (
    <button className={`player-ball${player.playing ? " playing" : ""}`} style={style}
      aria-label={`音樂播放器：${player.name}，點按展開，可拖曳`}
      onPointerDown={(e) => startDrag(e, () => setMin(false))} onClick={(e) => e.preventDefault()}>
      <Music size={24} className={player.playing ? "ball-spin" : ""} />
    </button>
  );
  return (
    <div className="global-player" style={style} aria-label="音樂播放器">
      <span className="player-progress" style={{ width: `${Math.round(player.progress * 100)}%` }} aria-hidden="true" />
      <span className="player-drag" aria-label="拖曳移動播放器" role="button"
        onPointerDown={(e) => startDrag(e)}>
        <Music size={18} /></span>
      <Link href="/music" className="player-title">{player.name}
        <small>{player.category}{player.duration ? ` · ${fmt(player.currentTime)}/${fmt(player.duration)}` : ""}</small>
      </Link>
      <button aria-label="上一首" onClick={() => nextTrack(-1)}><SkipBack size={18} /></button>
      <button aria-label={player.playing ? "暫停" : "播放"} onClick={() => togglePlayer()}>
        {player.playing ? <Pause size={20} /> : <Play size={20} />}</button>
      <button aria-label="下一首" onClick={() => nextTrack(1)}><SkipForward size={18} /></button>
      <input className="player-seek" type="range" min={0} max={100} value={Math.round(player.progress * 100)}
        aria-label="播放進度" onChange={(e) => seekPlayer(Number(e.target.value) / 100)} />
      <button aria-label="縮小成音樂球" onClick={() => setMin(true)}><Minus size={18} /></button>
      <button aria-label="關閉音樂" onClick={close}><X size={18} /></button>
    </div>
  );
}
