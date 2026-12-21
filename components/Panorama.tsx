"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Compass, Gift, Mail, TreePine, Package, Maximize, Minimize, X } from "lucide-react";

// 360 全景寄居所：圓柱投影（非球面）。
// 素材是 2:1 無縫全景插畫（panorama-cabin/room.webp，左右邊緣已做接縫校正）。
// 圓柱高 H = πR，使貼圖中心區水平/垂直角密度一致（360°/寬 = 180°/高），
// 垂直線保持垂直、無球面極點 pinch 拉伸；pitch clamp ±18° + 自適應 FOV（直向 74°/橫向 55°）
// 保證視野不超出圓柱上下緣（±57.5°）。初始視角正對壁爐與聖誕樹。
// 全螢幕：Fullscreen API（含 webkit 前綴）；不支援元素全螢幕（如 iPhone Safari）
// 退回沉浸模式（fixed 滿版 + 隱藏 header/播放器 + 關閉鈕）。ESC 可退出。
const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
const R = 50;
const H = Math.PI * R; // 圓柱高
const PITCH_MAX = 18;

// 熱點以貼圖座標定義（u: 0-1 左→右，v: 0-1 上→下），對應新全景圖實際物件位置
const HOTSPOTS: Record<string, { id: string; label: string; icon: any; u: number; v: number; text: string }[]> = {
  cabin: [
    { id: "tree", label: "聖誕樹", icon: TreePine, u: 0.63, v: 0.42, text: "樹下有今年收到的禮物，點亮它吧。" },
    { id: "gift", label: "禮物盒", icon: Gift, u: 0.66, v: 0.8, text: "還沒拆的禮物，藏著一句祝福。" },
    { id: "letter", label: "信件", icon: Mail, u: 0.26, v: 0.65, text: "窗邊書桌上的信，寫給重要的人。" },
    { id: "collection", label: "收藏品", icon: Package, u: 0.93, v: 0.4, text: "收藏架上的每份禮物，都是一個世界。" },
  ],
  room: [
    { id: "tree", label: "聖誕樹", icon: TreePine, u: 0.63, v: 0.42, text: "樹下有今年收到的禮物，點亮它吧。" },
    { id: "gift", label: "禮物盒", icon: Gift, u: 0.58, v: 0.72, text: "還沒拆的禮物，藏著一句祝福。" },
    { id: "letter", label: "信件", icon: Mail, u: 0.24, v: 0.57, text: "書桌上的信，寫給重要的人。" },
    { id: "collection", label: "收藏品", icon: Package, u: 0.9, v: 0.4, text: "收藏架上的每份禮物，都是一個世界。" },
  ],
};

export type PanoramaCustom = { kind: "image" | "video"; src: string; ratio?: number } | null;
export default function Panorama({ scene = "cabin", custom = null, mode = "frame", placement = "wall", size = 1 }: {
  scene?: "cabin" | "room"; custom?: PanoramaCustom; mode?: "frame" | "scene";
  placement?: "wall" | "window" | "table"; size?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [fallback, setFallback] = useState(false);
  const [active, setActive] = useState<(typeof HOTSPOTS.cabin)[0] | null>(null);
  const [xr, setXr] = useState(false);
  const [gyro, setGyro] = useState(false);
  const [isFs, setIsFs] = useState(false); // 真全螢幕或沉浸模式
  const [immersive, setImmersive] = useState(false); // iOS 退回模式
  // lon: 水平角（度），0 = 貼圖中心（壁爐）；初始 12° 讓壁爐與聖誕樹同框
  const stateRef = useRef({ lon: 12, lat: 0, dragging: false, px: 0, py: 0, lastDrag: 0 });
  const spots = HOTSPOTS[scene];
  const official = scene === "room" ? "/assets/panorama-room.webp" : "/assets/panorama-cabin.webp";
  // 只有接近 2:1 的圖才當全景場景；一般照片硬拉會變形，自動改相框
  const sceneOk = mode === "scene" && custom?.kind === "image" && custom.ratio !== undefined && Math.abs(custom.ratio - 2) < 0.25;
  const src = sceneOk && custom ? custom.src : official;
  const frameMedia = custom && !sceneOk ? custom : null;
  const ratioWarn = mode === "scene" && custom && !sceneOk;
  const framePos = placement === "window" ? { u: 0.26, v: 0.4 } : placement === "table" ? { u: 0.7, v: 0.62 } : { u: 0.5, v: 0.4 };
  const frameRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    (navigator as any).xr?.isSessionSupported?.("immersive-vr").then(setXr).catch(() => {});
    let renderer: any, raf = 0, disposed = false, ro: ResizeObserver | undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      try {
        if (!(window as any).THREE) {
          await new Promise<void>((resolve, reject) => {
            const s = document.createElement("script");
            s.src = THREE_CDN; s.onload = () => resolve(); s.onerror = () => reject(new Error("three"));
            document.head.appendChild(s);
          });
        }
        const THREE = (window as any).THREE;
        const mount = mountRef.current!;
        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        renderer.setSize(mount.clientWidth, mount.clientHeight);
        mount.appendChild(renderer.domElement);
        const sceneObj = new THREE.Scene();
        const fovFor = (w: number, h: number) => (w / h < 0.9 ? 74 : w / h < 1.4 ? 62 : 55);
        const camera = new THREE.PerspectiveCamera(fovFor(mount.clientWidth, mount.clientHeight), mount.clientWidth / mount.clientHeight, 0.1, 200);
        ro = new ResizeObserver(() => {
          const w = mount.clientWidth, h = mount.clientHeight;
          if (!w || !h) return;
          camera.aspect = w / h; camera.fov = fovFor(w, h); camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        });
        ro.observe(mount);
        const tex = new THREE.TextureLoader().load(src);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy?.() ?? 1;
        // 自建圓柱幾何，映射明確：u=0.5 在 -Z（lon 0），u 往右 lon 增加
        const SEG = 128;
        const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
        for (let i = 0; i <= SEG; i++) {
          const u = i / SEG;
          const a = (u - 0.5) * Math.PI * 2;
          const x = R * Math.sin(a), z = -R * Math.cos(a);
          positions.push(x, -H / 2, z, x, H / 2, z);
          uvs.push(u, 0, u, 1);
          if (i < SEG) {
            const b = i * 2;
            indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        const cyl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
        sceneObj.add(cyl);
        // 雪景粒子（圓柱內）
        const snowGeo = new THREE.BufferGeometry();
        const pos = new Float32Array(500 * 3);
        for (let i = 0; i < 500; i++) {
          const a = Math.random() * Math.PI * 2, rr = 8 + Math.random() * 34;
          pos[i * 3] = Math.sin(a) * rr;
          pos[i * 3 + 1] = (Math.random() - 0.5) * 44;
          pos[i * 3 + 2] = -Math.cos(a) * rr;
        }
        snowGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.8 }));
        sceneObj.add(snow);
        const tick = () => {
          if (disposed) return;
          raf = requestAnimationFrame(tick);
          const st = stateRef.current;
          if (!st.dragging && !reduced && Date.now() - st.lastDrag > 8000) st.lon += 0.015;
          st.lat = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, st.lat));
          const lon = THREE.MathUtils.degToRad(st.lon);
          const lat = THREE.MathUtils.degToRad(st.lat);
          camera.lookAt(
            Math.sin(lon) * Math.cos(lat),
            Math.sin(lat),
            -Math.cos(lon) * Math.cos(lat),
          );
          snow.rotation.y += 0.0005;
          renderer.render(sceneObj, camera);
          spots.forEach((h) => {
            const el = hotspotRefs.current[h.id];
            if (!el) return;
            const a = (h.u - 0.5) * Math.PI * 2;
            const v = new THREE.Vector3(
              R * 0.92 * Math.sin(a),
              (0.5 - h.v) * H * 0.92,
              -R * 0.92 * Math.cos(a),
            ).project(camera);
            const visible = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02;
            el.style.display = visible ? "grid" : "none";
            el.style.left = `${(v.x * 0.5 + 0.5) * 100}%`;
            el.style.top = `${(-v.y * 0.5 + 0.5) * 100}%`;
          });
          const fel = frameRef.current;
          if (fel) {
            const a = (framePos.u - 0.5) * Math.PI * 2;
            const v = new THREE.Vector3(R * 0.9 * Math.sin(a), (0.5 - framePos.v) * H * 0.9, -R * 0.9 * Math.cos(a)).project(camera);
            const visible = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
            fel.style.display = visible ? "block" : "none";
            fel.style.left = `${(v.x * 0.5 + 0.5) * 100}%`;
            fel.style.top = `${(-v.y * 0.5 + 0.5) * 100}%`;
          }
        };
        const tickFrame = () => {};
        tick();
      } catch {
        if (!disposed) setFallback(true);
      }
    })();
    return () => { disposed = true; cancelAnimationFrame(raf); ro?.disconnect(); renderer?.dispose?.(); };
  }, [scene, src, spots, framePos.u, framePos.v]);

  const exitFs = useCallback(() => {
    const d = document as any;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
    }
    setImmersive(false);
    document.body.classList.remove("panorama-immersive");
    try { (screen.orientation as any)?.unlock?.(); } catch { /* noop */ }
  }, []);

  const enterFs = useCallback(async () => {
    const el = wrapRef.current as any;
    if (!el) return;
    try {
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else throw new Error("unsupported");
      // 橫向鎖定（支援的裝置才生效，失敗不擋）
      try { await (screen.orientation as any)?.lock?.("landscape"); } catch { /* 建議橫向即可 */ }
    } catch {
      // iOS Safari 等不支援元素全螢幕：沉浸模式滿版
      setImmersive(true);
      document.body.classList.add("panorama-immersive");
    }
  }, []);

  useEffect(() => {
    const onChange = () => {
      const d = document as any;
      const fs = !!(d.fullscreenElement || d.webkitFullscreenElement);
      setIsFs(fs || immersive);
      if (!fs && !immersive) {
        try { (screen.orientation as any)?.unlock?.(); } catch { /* noop */ }
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") exitFs(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("panorama-immersive");
    };
  }, [immersive, exitFs]);

  useEffect(() => { setIsFs(immersive || !!(document as any).fullscreenElement); }, [immersive]);

  const enableGyro = async () => {
    try {
      const DOE = DeviceOrientationEvent as any;
      if (DOE.requestPermission) await DOE.requestPermission();
      window.addEventListener("deviceorientation", (e) => {
        if (e.alpha !== null) {
          stateRef.current.lon = -e.alpha;
          stateRef.current.lat = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, (e.beta ?? 90) - 90));
          stateRef.current.lastDrag = Date.now();
        }
      });
      setGyro(true);
    } catch { /* 不支援陀螺儀，觸控拖曳仍可用 */ }
  };

  if (fallback) {
    return (
      <div ref={wrapRef} className={`panorama-wrap panorama-fallback${immersive ? " immersive" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="寄居所全景（2D 退回）" />
        {frameMedia && (
          <button type="button" className={`panorama-frame place-${placement}`} style={{ width: `${Math.round(34 * size)}%`, left: "50%", top: "42%" }}
            aria-label="你的照片，點開放大" onClick={() => setExpanded(true)}>
            {frameMedia.kind === "video" ? <video src={frameMedia.src} autoPlay loop muted playsInline />
              : /* eslint-disable-next-line @next/next/no-img-element */ <img src={frameMedia.src} alt="你的照片" />}
            <span>點開放大</span>
          </button>
        )}
        {expanded && frameMedia && (
          <div className="panorama-expand" role="dialog" aria-label="放大看照片" onClick={() => setExpanded(false)}>
            {frameMedia.kind === "video" ? <video src={frameMedia.src} autoPlay loop muted playsInline controls />
              : /* eslint-disable-next-line @next/next/no-img-element */ <img src={frameMedia.src} alt="你的照片放大" />}
          </div>
        )}
        <button type="button" className="panorama-fs-btn" aria-label={isFs ? "退出全螢幕" : "全螢幕"}
          onClick={() => (isFs ? exitFs() : enterFs())}>
          {isFs ? <Minimize size={18} /> : <Maximize size={18} />}
          <span>{isFs ? "退出全螢幕" : "全螢幕"}</span>
        </button>
        {immersive && (
          <button type="button" className="panorama-close-btn" aria-label="關閉沉浸模式" onClick={exitFs}>
            <X size={20} />
          </button>
        )}
        <p className="privacy-note">此裝置 WebGL 不可用，已退回 2D 全景圖。熱點：聖誕樹、禮物盒、信件、收藏品都在房間裡。</p>
      </div>
    );
  }
  return (
    <div ref={wrapRef} className={`panorama-wrap${immersive ? " immersive" : ""}`}>
      <div
        ref={mountRef}
        className="panorama"
        role="application"
        aria-label="360 全景寄居所，拖曳看四周"
        onPointerDown={(e) => { stateRef.current.dragging = true; stateRef.current.px = e.clientX; stateRef.current.py = e.clientY; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => {
          const st = stateRef.current;
          if (!st.dragging) return;
          st.lon -= (e.clientX - st.px) * 0.16;
          st.lat += (e.clientY - st.py) * 0.1;
          st.lat = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, st.lat));
          st.px = e.clientX; st.py = e.clientY; st.lastDrag = Date.now();
        }}
        onPointerUp={() => { stateRef.current.dragging = false; stateRef.current.lastDrag = Date.now(); }}
        onPointerCancel={() => { stateRef.current.dragging = false; }}
      >
        {spots.map(({ id, label, icon: Icon }) => (
          <button key={id} ref={(el) => { hotspotRefs.current[id] = el; }} type="button" className="hotspot"
            aria-label={label} onClick={() => setActive(spots.find((h) => h.id === id) ?? null)}>
            <Icon size={18} />
          </button>
        ))}
        {frameMedia && (
          <button ref={frameRef} type="button" className={`panorama-frame place-${placement}`}
            style={{ width: `${Math.round(34 * size)}%` }}
            aria-label="你的照片，點開放大" onClick={() => setExpanded(true)}>
            {frameMedia.kind === "video"
              ? <video src={frameMedia.src} autoPlay loop muted playsInline />
              : /* eslint-disable-next-line @next/next/no-img-element */ <img src={frameMedia.src} alt="你的照片" />}
            <span>點開放大</span>
          </button>
        )}
        {ratioWarn && <p className="panorama-warn" role="status">這張不是 2:1 全景圖，硬拉會變形，已自動放進相框。</p>}
        {expanded && frameMedia && (
          <div className="panorama-expand" role="dialog" aria-label="放大看照片" onClick={() => setExpanded(false)}>
            {frameMedia.kind === "video"
              ? <video src={frameMedia.src} autoPlay loop muted playsInline controls />
              : /* eslint-disable-next-line @next/next/no-img-element */ <img src={frameMedia.src} alt="你的照片放大" />}
            <button type="button" className="panorama-close-btn" aria-label="關閉放大" onClick={() => setExpanded(false)}><X size={20} /></button>
          </div>
        )}
        <button type="button" className="panorama-fs-btn"
          aria-label={isFs ? "退出全螢幕" : "全螢幕"}
          onClick={() => (isFs ? exitFs() : enterFs())}>
          {isFs ? <Minimize size={18} /> : <Maximize size={18} />}
          <span>{isFs ? "退出全螢幕" : "全螢幕"}</span>
        </button>
        {immersive && (
          <button type="button" className="panorama-close-btn" aria-label="關閉沉浸模式" onClick={exitFs}>
            <X size={20} />
          </button>
        )}
        {active && (
          <p className="panorama-active" role="status"><strong>{active.label}</strong>：{active.text}
            {active.id === "collection" && <> <Link href="/collection">去我的收藏</Link></>}
          </p>
        )}
      </div>
      <div className="preset-row">
        <button type="button" className="btn ghost small" onClick={enableGyro} disabled={gyro}>
          <Compass size={15} /> {gyro ? "陀螺儀已啟用" : "啟用陀螺儀"}
        </button>
        <button type="button" className="btn ghost small" onClick={() => (isFs ? exitFs() : enterFs())}>
          {isFs ? <Minimize size={15} /> : <Maximize size={15} />} {isFs ? "退出全螢幕" : "全螢幕看"}
        </button>
        {xr && <button type="button" className="btn ghost small">進入 VR（WebXR）</button>}
        <span className="privacy-note">拖曳看四周，點熱點互動。全螢幕建議橫向手機。</span>
      </div>
    </div>
  );
}
