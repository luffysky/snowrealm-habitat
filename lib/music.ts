// 音樂庫：WebAudio 即時編曲，無外部音檔。
// 旋律來源：Jingle Bells（1857）、We Wish You a Merry Christmas（傳統）、
// O Christmas Tree（傳統）、Deck the Halls（傳統）皆為公有領域旋律，本站自製音樂盒編曲；
// 「冬夜音樂盒」為本站原創旋律。授權：可隨賀卡免費贈送與匯出。
export interface MusicTrack {
  id: string; name: string; source: string;
  tempo: number; // 每拍秒數
  notes: [number, number][]; // [MIDI, 拍數]，0=休止
  bass: [number, number][];
}
const n = (s: string): [number, number][] =>
  s.trim().split(/\s+/).map((t) => {
    const [m, b] = t.split(":");
    return [Number(m), Number(b ?? 1)] as [number, number];
  });

export const musicTracks: MusicTrack[] = [
  {
    id: "music-box", name: "冬夜音樂盒", source: "本站原創旋律與編曲",
    tempo: 0.62,
    notes: n("72:1 76:1 79:1 84:1 79:1 76:1 74:1 76:1 72:1 69:1 72:1 76:1 74:2 0:2"),
    bass: n("48:2 55:2 53:2 55:2 48:2 55:2 50:2 55:2"),
  },
  {
    id: "jingle-bells", name: "鈴兒響叮噹", source: "公有領域旋律（1857），本站自製編曲",
    tempo: 0.42,
    notes: n("76:1 76:1 76:2 76:1 76:1 76:2 76:1 79:1 72:1.5 74:0.5 76:4 77:1 77:1 77:1.5 77:0.5 77:1 76:1 76:1 76:0.5 76:0.5 76:1 74:1 74:1 76:1 74:2 79:2"),
    bass: n("48:2 55:2 48:2 55:2 53:2 55:2 48:2 55:2 53:2 48:2 50:2 55:2"),
  },
  {
    id: "we-wish-you", name: "我們祝你聖誕快樂", source: "公有領域傳統旋律，本站自製編曲",
    tempo: 0.46,
    notes: n("67:1 72:1 72:0.5 74:0.5 72:0.5 71:0.5 69:1 69:1 74:1 74:0.5 76:0.5 74:0.5 72:0.5 71:1 67:1 76:1 76:0.5 77:0.5 76:0.5 74:0.5 72:1 69:1 67:0.5 67:0.5 69:1 74:1 71:1 72:2"),
    bass: n("48:3 53:3 55:3 48:3 53:3 55:3 48:3 55:3"),
  },
  {
    id: "o-christmas-tree", name: "聖誕樹", source: "公有領域傳統旋律，本站自製編曲",
    tempo: 0.55,
    notes: n("67:1 72:1.5 72:0.5 72:1 74:1 76:1.5 76:0.5 76:1 77:1 79:2 79:1 76:1 72:1 74:1 71:1 72:2 0:1 67:1 72:1.5 72:0.5 72:1 74:1 76:1.5 76:0.5 76:1 77:1 79:2 79:1 76:1 72:1 74:1 71:1 72:2"),
    bass: n("48:3 55:3 53:3 55:3 48:3 55:3 53:3 48:3"),
  },
  {
    id: "deck-the-halls", name: "裝飾大廳", source: "公有領域傳統旋律，本站自製編曲",
    tempo: 0.44,
    notes: n("79:1 77:0.5 76:0.5 74:1 72:1 74:1 76:1 72:1 74:0.5 71:0.5 72:2 0:1 79:1 77:0.5 76:0.5 74:1 72:1 74:1 76:1 72:1 74:0.5 71:0.5 72:2"),
    bass: n("48:2 55:2 53:2 48:2 55:2 48:2 48:2 55:2 53:2 48:2 55:2 48:2"),
  },
];

musicTracks.push(
  {
    id: "cny-gongxi", name: "恭喜恭喜", source: "公有領域旋律（1945 陳歌辛），本站自製編曲",
    tempo: 0.44,
    notes: n("72:1 72:1 74:1 76:1 79:2 76:1 79:1 81:2 79:1 76:1 74:1 72:1 74:2 0:2 72:1 72:1 74:1 76:1 79:2 76:1 79:1 84:2 81:1 79:1 76:1 74:1 72:2 0:2"),
    bass: n("48:2 55:2 53:2 55:2 48:2 55:2 50:2 55:2 48:2 55:2 53:2 55:2 48:2 55:2 48:2 55:2"),
  },
  {
    id: "cny-spring", name: "春之聲", source: "本站原創五聲音階旋律與編曲",
    tempo: 0.5,
    notes: n("72:1 74:1 76:1 79:1 81:2 79:1 76:1 74:1 76:2 0:1 79:1 81:1 84:2 81:1 79:1 76:1 74:1 72:2 0:2"),
    bass: n("48:2 55:2 53:2 55:2 48:2 55:2 50:2 55:2 48:2 55:2"),
  },
);

export const getTrack = (id?: string) => musicTracks.find((t) => t.id === id) ?? musicTracks[0];

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function scheduleTrack(ctx: BaseAudioContext, dest: AudioNode, track: MusicTrack, startAt: number) {
  const play = (seq: [number, number][], type: OscillatorType, vol: number, decay: number) => {
    let t = startAt;
    for (const [midi, beats] of seq) {
      const dur = beats * track.tempo;
      if (midi > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq(midi);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, decay));
        osc.connect(gain).connect(dest);
        osc.start(t); osc.stop(t + Math.max(dur, decay) + 0.05);
      }
      t += dur;
    }
    return t - startAt;
  };
  const len = Math.max(
    play(track.notes, "sine", 0.14, 1.4),
    play(track.bass, "triangle", 0.07, 1.8),
  );
  return len;
}

/** 循環播放控制器（使用者手勢後呼叫） */
export function createMusicPlayer(trackId?: string) {
  const track = getTrack(trackId);
  let ctx: AudioContext | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  return {
    track,
    start() {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
      const loop = () => { if (ctx) scheduleTrack(ctx, ctx.destination, track, ctx.currentTime + 0.05); };
      const len = scheduleTrack(ctx, ctx.destination, track, ctx.currentTime + 0.05);
      timer = setInterval(loop, len * 1000);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}

/** 匯出影片用：把音樂排進 MediaStreamDestination，回傳音訊軌 */
export function musicStreamTrack(trackId: string | undefined, durationSec: number): { track: MediaStreamTrack; close: () => void } | null {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const dest = ctx.createMediaStreamDestination();
    const track = getTrack(trackId);
    let at = ctx.currentTime + 0.05;
    const end = at + durationSec;
    while (at < end) at += scheduleTrack(ctx, dest, track, at);
    return { track: dest.stream.getAudioTracks()[0], close: () => ctx.close().catch(() => {}) };
  } catch { return null; }
}
