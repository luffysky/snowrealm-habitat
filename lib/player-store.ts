"use client";
import { createMusicPlayer, getTrack, musicTracks } from "@/lib/music";

// 全站播放器單一來源：官方編曲、上傳音樂、工作室試聽、卡內音樂都走這裡，
// 底部播放器與各處按鈕雙向同步，永遠只播一首（不疊音）。
export interface PlayerState {
  id: string; name: string; category: string;
  playing: boolean; progress: number; // 0-1
  currentTime: number; duration: number;
  source: "official" | "upload";
}
const first = musicTracks[0];
let state: PlayerState = {
  id: first.id, name: first.name, category: first.category ?? "",
  playing: false, progress: 0, currentTime: 0, duration: 0, source: "official",
};
const listeners = new Set<() => void>();
let official: ReturnType<typeof createMusicPlayer> | null = null;
let audio: HTMLAudioElement | null = null;
let audioUrl: string | null = null;
let ticker: ReturnType<typeof setInterval> | null = null;
let startedAt = 0;
let lastUpload: { id: string; name: string; category: string; blob: Blob } | null = null;
let loopLen = 0;

function emit() { listeners.forEach((f) => f()); }
function set(patch: Partial<PlayerState>) { state = { ...state, ...patch }; emit(); }
export function getPlayerState() { return state; }
export function subscribePlayer(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}
function stopEngines() {
  official?.stop(); official = null;
  if (audio) { audio.pause(); audio.src = ""; audio = null; }
  if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
  if (ticker) { clearInterval(ticker); ticker = null; }
}
function trackDuration(id: string) {
  const t = getTrack(id);
  const beats = Math.max(
    t.notes.reduce((n, [, b]) => n + b, 0),
    t.bass.reduce((n, [, b]) => n + b, 0),
  );
  return beats * t.tempo;
}
export function playOfficial(id: string) {
  stopEngines();
  const t = getTrack(id);
  official = createMusicPlayer(t.id);
  official.start();
  loopLen = trackDuration(t.id);
  startedAt = Date.now();
  ticker = setInterval(() => {
    const el = ((Date.now() - startedAt) / 1000) % loopLen;
    set({ currentTime: el, duration: loopLen, progress: loopLen ? el / loopLen : 0 });
  }, 500);
  set({
    id: t.id, name: t.name, category: t.category ?? "", playing: true,
    source: "official", progress: 0, currentTime: 0, duration: loopLen,
  });
}
export function playUpload(id: string, name: string, category: string, blob: Blob): Promise<void> {
  lastUpload = { id, name, category, blob };
  stopEngines();
  audioUrl = URL.createObjectURL(blob);
  audio = new Audio(audioUrl);
  audio.loop = true;
  const el = audio;
  el.addEventListener("timeupdate", () => {
    if (audio !== el) return;
    set({
      currentTime: el.currentTime, duration: el.duration || 0,
      progress: el.duration ? el.currentTime / el.duration : 0,
    });
  });
  set({ id, name, category, playing: true, source: "upload", progress: 0, currentTime: 0, duration: 0 });
  return el.play();
}
export function pausePlayer() {
  stopEngines();
  set({ playing: false });
}
export function togglePlayer() {
  if (state.playing) return pausePlayer();
  if (state.source === "official") return playOfficial(state.id);
  if (lastUpload) return playUpload(lastUpload.id, lastUpload.name, lastUpload.category, lastUpload.blob);
  set({ playing: false });
}
export function toggleTrack(id: string) {
  if (state.id === id && state.playing) return pausePlayer();
  if (id.startsWith("upload:")) {
    if (lastUpload?.id === id) return playUpload(lastUpload.id, lastUpload.name, lastUpload.category, lastUpload.blob);
    import("@/lib/media-library").then(({ mediaGet }) =>
      mediaGet(id.slice(7)).then((item) => {
        if (item) playUpload(id, item.name, "我的上傳", item.blob).catch(() => {});
      }).catch(() => {}));
    return;
  }
  playOfficial(id);
}
export function nextTrack(dir = 1) {
  const idx = musicTracks.findIndex((t) => t.id === state.id);
  const next = musicTracks[(idx + dir + musicTracks.length) % musicTracks.length];
  playOfficial(next.id);
}
export function seekPlayer(ratio: number) {
  if (audio && audio.duration) {
    audio.currentTime = ratio * audio.duration;
    set({ progress: ratio, currentTime: audio.currentTime });
  }
}
