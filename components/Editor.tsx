"use client";
import { useState } from "react";
import { Shuffle, RotateCcw, Trash2, FlipHorizontal2, ArrowUp, ArrowDown, ImageIcon, Sparkles, Sticker, Type, Play } from "lucide-react";
import {
  effectCatalog, stickerCatalog, stickerSrc, defaultDesign, randomDesign,
  textStyleCatalog, textAnimCatalog, officialBackgrounds,
  type CardDesign, type EffectId,
} from "@/lib/design";
import { compressImage, formatBytes, type MediaItem } from "@/lib/media-library";
import MediaLibrary from "./MediaLibrary";
import { fontCatalog, ensureFontLoaded } from "@/lib/fonts";
import { fontStack } from "@/lib/design";

type Tab = "background" | "effects" | "stickers" | "text";

export default function Editor({ design, setDesign, selectedSticker, setSelectedSticker }: {
  design: CardDesign;
  setDesign: (d: CardDesign) => void;
  selectedSticker: string | null;
  setSelectedSticker: (uid: string | null) => void;
}) {
  const [tab, setTab] = useState<Tab>("background");
  const [bgNote, setBgNote] = useState("");
  const bg = design.background;
  const setBg = (patch: Partial<CardDesign["background"]>) =>
    setDesign({ ...design, background: { ...bg, ...patch } });
  const setText = (patch: Partial<CardDesign["text"]>) =>
    setDesign({ ...design, text: { ...design.text, ...patch } });

  const pickMedia = async (item: MediaItem) => {
    if (item.kind === "video") {
      setBg({
        type: "video", mediaId: item.id, image: item.poster ?? null,
        videoStart: 0, videoDuration: Math.min(10, item.duration ?? 5), muted: true,
      });
      setBgNote(`已選用本機影片「${item.name}」當背景。影片只存在這台裝置，贈送模式在下方選擇。`);
    } else {
      const { dataUrl, bytes } = await compressImage(item.blob);
      setBg({ type: "custom", image: dataUrl, mediaId: item.id });
      setBgNote(`已選用圖片並壓縮為 ${formatBytes(bytes)}（最長邊 1080px）。預覽與匯出不上傳。`);
    }
  };

  const toggleEffect = (id: EffectId) => {
    const exists = design.effects.find((e) => e.id === id);
    setDesign({
      ...design,
      effects: exists
        ? design.effects.filter((e) => e.id !== id)
        : [...design.effects, { id, density: 50, speed: 50, size: 50 }],
    });
  };
  const setEffect = (id: EffectId, key: "density" | "speed" | "size", value: number) =>
    setDesign({ ...design, effects: design.effects.map((e) => (e.id === id ? { ...e, [key]: value } : e)) });

  const addSticker = (type: string) => {
    const uid = Math.random().toString(36).slice(2, 9);
    setDesign({
      ...design,
      stickers: [...design.stickers, {
        uid, type, x: 22 + Math.random() * 50, y: 18 + Math.random() * 30,
        scale: 1, rotation: 0, flip: false,
      }],
    });
    setSelectedSticker(uid);
  };
  const patchSticker = (uid: string, patch: Partial<CardDesign["stickers"][number]>) =>
    setDesign({ ...design, stickers: design.stickers.map((s) => (s.uid === uid ? { ...s, ...patch } : s)) });
  const moveLayer = (uid: string, dir: 1 | -1) => {
    const list = [...design.stickers];
    const i = list.findIndex((s) => s.uid === uid);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    setDesign({ ...design, stickers: list });
  };
  const selected = design.stickers.find((s) => s.uid === selectedSticker);

  const slider = (label: string, value: number, min: number, max: number, step: number,
    onChange: (v: number) => void) => (
    <label className="slider-row">{label}
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
      <span>{Math.round(value * (step < 1 ? 100 : 1))}{step < 1 ? "%" : ""}</span>
    </label>
  );

  return (
    <div className="editor">
      <div className="editor-tools">
        <button type="button" className="btn ghost small" onClick={() => setDesign({ ...randomDesign(), background: design.background })}>
          <Shuffle size={15} /> 隨機搭配
        </button>
        <button type="button" className="btn ghost small" onClick={() => { setDesign(defaultDesign()); setSelectedSticker(null); }}>
          <RotateCcw size={15} /> 還原預設
        </button>
      </div>
      <div className="editor-tabs" role="tablist">
        {([
          ["background", ImageIcon, "背景"], ["effects", Sparkles, "特效"],
          ["stickers", Sticker, "貼紙"], ["text", Type, "文字"],
        ] as const).map(([id, Icon, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            className={tab === id ? "editor-tab active" : "editor-tab"} onClick={() => setTab(id)}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {tab === "background" && (
        <div className="editor-panel">
          <div className="preset-row">
            <button type="button" className={bg.type === "illustration" ? "chip active" : "chip"}
              onClick={() => setBg({ type: "illustration", image: null, mediaId: null })}>我們的插畫背景</button>
            <span className="chip-note">或選官方背景素材，或從本機媒體庫選自己的圖片 / 影片</span>
          </div>
          <div className="bg-grid">
            {officialBackgrounds.map((b) => (
              <button key={b.src} type="button" title={b.name}
                className={bg.type === "illustration" && bg.image === b.src ? "bg-pick active" : "bg-pick"}
                onClick={() => setBg({ type: "illustration", image: b.src, mediaId: null })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.src} alt={b.name} loading="lazy" /><span>{b.name}</span>
              </button>
            ))}
          </div>
          <MediaLibrary compact onPick={pickMedia} />
          {bgNote && <p className="success" role="status">{bgNote}</p>}
          <div className="preset-row">
            <button type="button" className={bg.fit === "cover" ? "chip active" : "chip"} onClick={() => setBg({ fit: "cover" })}>填滿</button>
            <button type="button" className={bg.fit === "contain" ? "chip active" : "chip"} onClick={() => setBg({ fit: "contain" })}>完整顯示</button>
          </div>
          {slider("縮放", bg.scale, 0.6, 2.4, 0.01, (v) => setBg({ scale: v }))}
          {slider("水平位置", bg.x, -50, 50, 1, (v) => setBg({ x: v }))}
          {slider("垂直位置", bg.y, -50, 50, 1, (v) => setBg({ y: v }))}
          {slider("模糊", bg.blur, 0, 12, 0.5, (v) => setBg({ blur: v }))}
          {slider("亮度", bg.brightness, 0.4, 1.4, 0.01, (v) => setBg({ brightness: v }))}
          {slider("圓角", bg.radius, 0, 40, 1, (v) => setBg({ radius: v }))}
          {bg.type === "video" && (
            <>
              {slider("影片起始秒數", bg.videoStart ?? 0, 0, 60, 0.5, (v) => setBg({ videoStart: v }))}
              {slider("片段長度（秒）", bg.videoDuration ?? 5, 3, 10, 0.5, (v) => setBg({ videoDuration: v }))}
              <label className="check-row">
                <input type="checkbox" checked={bg.muted ?? true} onChange={(e) => setBg({ muted: e.target.checked })} />
                影片靜音（預設開，收件人可自行開啟聲音）
              </label>
            </>
          )}
        </div>
      )}

      {tab === "effects" && (
        <div className="editor-panel">
          <p className="privacy-note">可疊加多種特效（建議 2–3 種，手機效能有上限）。參數會保存進禮物，收件人與匯出一致。</p>
          <div className="effect-grid">
            {effectCatalog.map((e) => {
              const active = design.effects.find((x) => x.id === e.id);
              return (
                <button key={e.id} type="button" className={active ? "chip active" : "chip"}
                  onClick={() => toggleEffect(e.id)}>{e.name}</button>
              );
            })}
          </div>
          {design.effects.map((e) => (
            <fieldset key={e.id} className="effect-params">
              <legend>{effectCatalog.find((c) => c.id === e.id)?.name}</legend>
              {slider("密度", e.density, 5, 100, 1, (v) => setEffect(e.id, "density", v))}
              {slider("速度", e.speed, 5, 120, 1, (v) => setEffect(e.id, "speed", v))}
              {slider("大小", e.size, 20, 160, 1, (v) => setEffect(e.id, "size", v))}
            </fieldset>
          ))}
        </div>
      )}

      {tab === "stickers" && (
        <div className="editor-panel">
          <p className="privacy-note">點貼紙加入預覽，在預覽上拖曳移動。選取後可縮放、旋轉、翻轉、調整圖層。</p>
          <div className="sticker-grid">
            {stickerCatalog.map((s) => (
              <button key={s.type} type="button" className="sticker-pick" onClick={() => addSticker(s.type)} title={`加入${s.name}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={stickerSrc(s.type)} alt={s.name} loading="lazy" />
                <span>{s.name}</span>
              </button>
            ))}
          </div>
          {selected ? (
            <fieldset className="effect-params">
              <legend>已選取貼紙</legend>
              {slider("縮放", selected.scale, 0.3, 2.6, 0.01, (v) => patchSticker(selected.uid, { scale: v }))}
              {slider("旋轉", selected.rotation, -180, 180, 1, (v) => patchSticker(selected.uid, { rotation: v }))}
              <div className="preset-row">
                <button type="button" className="btn ghost small" onClick={() => patchSticker(selected.uid, { flip: !selected.flip })}>
                  <FlipHorizontal2 size={14} /> 翻轉
                </button>
                <button type="button" className="btn ghost small" onClick={() => moveLayer(selected.uid, 1)}>
                  <ArrowUp size={14} /> 上移一層
                </button>
                <button type="button" className="btn ghost small" onClick={() => moveLayer(selected.uid, -1)}>
                  <ArrowDown size={14} /> 下移一層
                </button>
                <button type="button" className="btn ghost small danger"
                  onClick={() => { setDesign({ ...design, stickers: design.stickers.filter((s) => s.uid !== selected.uid) }); setSelectedSticker(null); }}>
                  <Trash2 size={14} /> 刪除
                </button>
              </div>
            </fieldset>
          ) : <p className="privacy-note">尚未選取貼紙（已加入 {design.stickers.length} 張）。</p>}
        </div>
      )}

      {tab === "text" && (
        <div className="editor-panel">
          <p className="privacy-note">特效文字樣式（套用在你自訂的收件人、祝福與寄件人文字）</p>
          <div className="tx-style-grid">
            {textStyleCatalog.map((st) => (
              <button key={st.id} type="button"
                className={(design.text.style ?? "classic") === st.id ? "tx-style-pick active" : "tx-style-pick"}
                onClick={() => setText({ style: st.id })}>
                <span className={`tx-style-${st.id}`} style={{ color: "#fdf8ec" }}>聖誕快樂</span>
                <span style={{ display: "block", fontSize: 11, color: "#e8cf9e", fontWeight: 400 }}>{st.name}</span>
              </button>
            ))}
          </div>
          <p className="privacy-note">文字動畫（收件人開啟與 GIF／影片匯出都會呈現）</p>
          <div className="preset-row">
            {textAnimCatalog.map((a) => (
              <button key={a.id} type="button" className={(design.text.anim ?? "none") === a.id ? "chip active" : "chip"}
                onClick={() => setText({ anim: a.id, replayAt: Date.now() })}>{a.name}</button>
            ))}
            <button type="button" className="btn ghost small" onClick={() => setText({ replayAt: Date.now() })}>
              <Play size={14} /> 重播預覽
            </button>
          </div>
          {(design.text.anim ?? "none") !== "none" &&
            slider("動畫速度", design.text.animSpeed ?? 50, 10, 100, 1, (v) => setText({ animSpeed: v }))}
          {(["手寫", "楷書", "黑體", "襯線"] as const).map((group) => (
            <div key={group}>
              <p className="editor-label">{group}字體</p>
              <div className="preset-row">
                {fontCatalog.filter((f) => f.group === group).map((f) => (
                  <button key={f.id} type="button" title={f.source}
                    className={design.text.font === f.id ? "chip active font-chip" : "chip font-chip"}
                    style={{ fontFamily: fontStack(f.id) }}
                    onMouseEnter={() => ensureFontLoaded(f.id)}
                    onClick={() => { ensureFontLoaded(f.id); setText({ font: f.id }); }}>
                    {f.name}・聖誕快樂
                  </button>
                ))}
              </div>
            </div>
          ))}
          <label className="slider-row">文字顏色
            <input type="color" value={design.text.color} onChange={(e) => setText({ color: e.target.value })} />
          </label>
          <div className="preset-row">
            {["#fdf8ec", "#e8cf9e", "#ffffff", "#ffd9dc", "#24443a"].map((c) => (
              <button key={c} type="button" className="color-dot" style={{ background: c }} aria-label={`顏色 ${c}`}
                onClick={() => setText({ color: c })} />
            ))}
          </div>
          {slider("文字大小", design.text.size, 60, 160, 1, (v) => setText({ size: v }))}
          {slider("文字水平位置", design.text.x, 10, 90, 1, (v) => setText({ x: v }))}
          {slider("文字垂直位置", design.text.y, 15, 95, 1, (v) => setText({ y: v }))}
          <div className="preset-row">
            {([["left", "靠左"], ["center", "置中"], ["right", "靠右"]] as const).map(([a, label]) => (
              <button key={a} type="button" className={design.text.align === a ? "chip active" : "chip"}
                onClick={() => setText({ align: a })}>{label}</button>
            ))}
          </div>
          <label className="check-row">
            <input type="checkbox" checked={design.text.stroke} onChange={(e) => setText({ stroke: e.target.checked })} /> 文字描邊
          </label>
          <label className="check-row">
            <input type="checkbox" checked={design.text.shadow} onChange={(e) => setText({ shadow: e.target.checked })} /> 文字陰影
          </label>
        </div>
      )}
    </div>
  );
}
