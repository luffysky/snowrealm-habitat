"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Compass, Gift, Mail, TreePine, Package } from "lucide-react";

// 360 全景寄居所：Three.js 球面全景（插畫貼圖）+ 觸控拖曳/陀螺儀 + 熱點。
// WebGL 失敗退 2D；WebXR 按鈕僅支援裝置顯示。效能：像素比上限 2、reduced-motion 停自動旋轉。
const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
const HOTSPOTS = [
  { id: "tree", label: "聖誕樹", icon: TreePine, lon: -40, lat: 5, text: "樹下有今年收到的禮物，點亮它吧。" },
  { id: "gift", label: "禮物盒", icon: Gift, lon: 30, lat: -8, text: "還沒拆的禮物，藏著一句祝福。" },
  { id: "letter", label: "信件", icon: Mail, lon: 95, lat: 2, text: "窗邊的信，寫給重要的人。" },
  { id: "collection", label: "收藏品", icon: Package, lon: 170, lat: 0, text: "收藏架上的每份禮物，都是一個世界。" },
];

export default function Panorama({ scene = "cabin" }: { scene?: "cabin" | "room" }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  const [active, setActive] = useState<typeof HOTSPOTS[0] | null>(null);
  const [xr, setXr] = useState(false);
  const [gyro, setGyro] = useState(false);
  const stateRef = useRef({ lon: 0, lat: 0, dragging: false, px: 0, py: 0 });

  useEffect(() => {
    (navigator as any).xr?.isSessionSupported?.("immersive-vr").then(setXr).catch(() => {});
    let renderer: any, raf = 0, disposed = false;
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
        const camera = new THREE.PerspectiveCamera(72, mount.clientWidth / mount.clientHeight, 0.1, 100);
        const tex = new THREE.TextureLoader().load(
          scene === "room" ? "/assets/habitat-room.webp" : "/assets/cabin-world.webp");
        tex.colorSpace = THREE.SRGBColorSpace;
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(50, 48, 32),
          new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide }),
        );
        sceneObj.add(sphere);
        // 雪景景深粒子
        const snowGeo = new THREE.BufferGeometry();
        const pos = new Float32Array(600 * 3);
        for (let i = 0; i < 600; i++) {
          pos[i * 3] = (Math.random() - 0.5) * 60;
          pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
        }
        snowGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.85 }));
        sceneObj.add(snow);
        const tick = () => {
          if (disposed) return;
          raf = requestAnimationFrame(tick);
          const st = stateRef.current;
          if (!st.dragging && !reduced) st.lon += 0.02;
          const phi = THREE.MathUtils.degToRad(90 - Math.max(-60, Math.min(60, st.lat)));
          const theta = THREE.MathUtils.degToRad(st.lon);
          camera.lookAt(
            50 * Math.sin(phi) * Math.cos(theta),
            50 * Math.cos(phi),
            50 * Math.sin(phi) * Math.sin(theta),
          );
          snow.rotation.y += 0.0006;
          snow.position.y = Math.sin(Date.now() / 2400) * 0.6;
          renderer.render(sceneObj, camera);
          // 熱點投影到 HTML
          HOTSPOTS.forEach((h) => {
            const el = document.getElementById(`hotspot-${h.id}`);
            if (!el) return;
            const p = THREE.MathUtils.degToRad(90 - h.lat);
            const t = THREE.MathUtils.degToRad(h.lon);
            const v = new THREE.Vector3(
              40 * Math.sin(p) * Math.cos(t), 40 * Math.cos(p), 40 * Math.sin(p) * Math.sin(t),
            ).project(camera);
            const visible = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
            el.style.display = visible ? "grid" : "none";
            el.style.left = `${(v.x * 0.5 + 0.5) * 100}%`;
            el.style.top = `${(-v.y * 0.5 + 0.5) * 100}%`;
          });
        };
        tick();
      } catch {
        if (!disposed) setFallback(true);
      }
    })();
    return () => { disposed = true; cancelAnimationFrame(raf); renderer?.dispose?.(); };
  }, [scene]);

  const enableGyro = async () => {
    try {
      const DOE = DeviceOrientationEvent as any;
      if (DOE.requestPermission) await DOE.requestPermission();
      window.addEventListener("deviceorientation", (e) => {
        if (e.alpha !== null) {
          stateRef.current.lon = -e.alpha;
          stateRef.current.lat = Math.max(-50, Math.min(50, (e.beta ?? 90) - 90));
        }
      });
      setGyro(true);
    } catch { /* 不支援陀螺儀，觸控拖曳仍可用 */ }
  };

  if (fallback) {
    return (
      <div className="panorama-fallback">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={scene === "room" ? "/assets/habitat-room.webp" : "/assets/cabin-world.webp"} alt="寄居所全景（2D 退回）" />
        <p className="privacy-note">此裝置 WebGL 不可用，已退回 2D 場景。熱點：聖誕樹、禮物盒、信件、收藏品都在房間裡。</p>
      </div>
    );
  }
  return (
    <div>
      <div
        ref={mountRef}
        className="panorama"
        role="application"
        aria-label="360 全景寄居所，拖曳看四周"
        onPointerDown={(e) => { stateRef.current.dragging = true; stateRef.current.px = e.clientX; stateRef.current.py = e.clientY; }}
        onPointerMove={(e) => {
          const st = stateRef.current;
          if (!st.dragging) return;
          st.lon -= (e.clientX - st.px) * 0.18;
          st.lat += (e.clientY - st.py) * 0.12;
          st.px = e.clientX; st.py = e.clientY;
        }}
        onPointerUp={() => { stateRef.current.dragging = false; }}
        onPointerLeave={() => { stateRef.current.dragging = false; }}
      >
        {HOTSPOTS.map(({ id, label, icon: Icon }) => (
          <button key={id} id={`hotspot-${id}`} type="button" className="hotspot"
            aria-label={label} onClick={() => setActive(HOTSPOTS.find((h) => h.id === id) ?? null)}>
            <Icon size={18} />
          </button>
        ))}
      </div>
      <div className="preset-row">
        <button type="button" className="btn ghost small" onClick={enableGyro} disabled={gyro}>
          <Compass size={15} /> {gyro ? "陀螺儀已啟用" : "啟用陀螺儀"}
        </button>
        {xr && <button type="button" className="btn ghost small">進入 VR（WebXR）</button>}
        <span className="privacy-note">拖曳看四周，點熱點互動。</span>
      </div>
      {active && (
        <p className="notice ok" role="status"><strong>{active.label}</strong>：{active.text}
          {active.id === "collection" && <> <Link href="/collection">去我的收藏</Link></>}
        </p>
      )}
    </div>
  );
}
