"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, Download, Gift, Sparkles } from "lucide-react";

// AR 紅包原型（無真錢、不保管資金）：MindAR 圖像追蹤對準紅包圖案，
// Three.js 紅包立體打開、羊吉祥物/元寶/祝福浮現。相機拒絕或追蹤不到時退回 2D。
const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
const MINDAR_CDN = "https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-three.prod.js";

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.onload = () => resolve(); s.onerror = () => reject(new Error(src));
    document.head.appendChild(s);
  });
}

export default function ArRedPacket() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"intro" | "starting" | "ar" | "fallback">("intro");
  const [found, setFound] = useState(false);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState("");
  const [markerUrl, setMarkerUrl] = useState("");

  // 可列印 marker：紅包圖案 + QR（指向本頁）
  useEffect(() => {
    (async () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1080; canvas.height = 1500;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#faf5ea"; ctx.fillRect(0, 0, 1080, 1500);
        const img = new Image();
        img.src = "/assets/card-red-envelope-world.webp";
        await img.decode();
        ctx.drawImage(img, 90, 60, 900, 900 * 1536 / 1152 > 1100 ? 1100 : 900 * 1536 / 1152);
        const QRCode = (await import("qrcode" as any)).default;
        const qr = await QRCode.toDataURL(`${window.location.origin}/ar/red-packet`, { width: 260, margin: 1 });
        const qrImg = new Image(); qrImg.src = qr; await qrImg.decode();
        ctx.drawImage(qrImg, 410, 1180, 260, 260);
        ctx.fillStyle = "#24443a"; ctx.font = "700 40px 'Noto Serif TC',serif"; ctx.textAlign = "center";
        ctx.fillText("掃 QR 開 AR 紅包，對準上方紅包圖案", 540, 1150);
        setMarkerUrl(canvas.toDataURL("image/png"));
      } catch { /* marker 產生失敗時仍可 2D 體驗 */ }
    })();
  }, []);

  const startAr = async () => {
    setMode("starting"); setError("");
    try {
      await loadScript(THREE_CDN);
      await loadScript(MINDAR_CDN);
      const THREE = (window as any).THREE;
      const MindARThree = (window as any).MINDAR.IMAGE.MindARThree;
      const mindarThree = new MindARThree({
        container: containerRef.current,
        imageTargetSrc: "/assets/red-packet.mind",
        uiScanning: "yes", uiLoading: "yes",
      });
      const { renderer, scene, camera } = mindarThree;
      const anchor = mindarThree.addAnchor(0);
      // 紅包：酒紅盒身 + 金色封口，開啟時封口旋開、元寶與祝福浮現
      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.9, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x8e2438, roughness: 0.55 }),
      );
      const flap = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.3, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xc9a35c, roughness: 0.35, metalness: 0.5 }),
      );
      flap.position.y = 0.45;
      const ingot = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 24, 18),
        new THREE.MeshStandardMaterial({ color: 0xe8cf9e, roughness: 0.25, metalness: 0.75 }),
      );
      ingot.scale.set(1.25, 0.72, 0.8);
      ingot.position.y = 0.1;
      const lambTex = new THREE.TextureLoader().load("/assets/stickers/lamb.png");
      const lamb = new THREE.Mesh(
        new THREE.PlaneGeometry(0.55, 0.55),
        new THREE.MeshBasicMaterial({ map: lambTex, transparent: true }),
      );
      lamb.position.set(0, 0.15, 0.12);
      const fuTex = new THREE.TextureLoader().load("/assets/stickers/fu.png");
      const fu = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.34),
        new THREE.MeshBasicMaterial({ map: fuTex, transparent: true }),
      );
      fu.position.set(0, -0.05, 0.06);
      group.add(body, flap, ingot, lamb, fu);
      ingot.visible = false; lamb.visible = false;
      anchor.group.add(group);
      scene.add(new THREE.AmbientLight(0xffffff, 1.1));
      const dir = new THREE.DirectionalLight(0xfff2d8, 1.6);
      dir.position.set(1, 2, 3); scene.add(dir);
      let openT = 0;
      anchor.onTargetFound = () => { setFound(true); };
      anchor.onTargetLost = () => setFound(false);
      (window as any).__arOpen = () => { ingot.visible = true; lamb.visible = true; };
      await mindarThree.start();
      setMode("ar");
      renderer.setAnimationLoop(() => {
        if ((window as any).__arOpened && openT < 1) {
          openT = Math.min(1, openT + 0.02);
          flap.rotation.x = -openT * 1.9;
          ingot.position.y = 0.1 + openT * 0.55;
          lamb.position.y = 0.15 + openT * 0.75;
          lamb.rotation.z = Math.sin(openT * Math.PI * 2) * 0.12;
        }
        renderer.render(scene, camera);
      });
    } catch (e) {
      setError("相機無法啟動或追蹤元件載入失敗，已退回 2D 開紅包體驗。");
      setMode("fallback");
    }
  };

  const openAr = () => {
    setOpened(true);
    (window as any).__arOpened = true;
    (window as any).__arOpen?.();
  };

  return (
    <div className="page narrow">
      <span className="eyebrow">SnowRealm AR 原型</span>
      <h1>AR 紅包</h1>
      <p className="lede">對準紅包圖案，紅包立體打開，羊吉祥物與元寶浮現。</p>
      <p className="notice">原型說明：這是無真錢的互動原型，不保管資金、不進行任何金錢贈送。真正的金錢紅包需先確認法規與支付合作方。</p>

      {mode === "intro" && (
        <div className="ar-intro">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/card-red-envelope-world.webp" alt="紅包圖案 marker" className="ar-marker-preview" />
          <p>先下載可列印 marker（紅包圖案＋QR），印出來或用另一台裝置顯示，再用手機相機對準它。</p>
          <div className="preset-row">
            <button type="button" className="btn gold big" onClick={startAr}><Camera size={18} /> 開啟 AR 相機</button>
            <button type="button" className="btn ghost big" onClick={() => setMode("fallback")}>沒有相機，玩 2D 版</button>
            {markerUrl && (
              <a className="btn ghost big" href={markerUrl} download="snowrealm-ar-red-packet-marker.png">
                <Download size={17} /> 下載可列印 marker
              </a>
            )}
          </div>
        </div>
      )}

      {(mode === "starting" || mode === "ar") && (
        <div>
          <div ref={containerRef} className="ar-container" />
          <p className="privacy-note" role="status">
            {mode === "starting" ? "啟動相機中，請允許相機權限…"
              : found ? "已對準紅包圖案！" : "把相機對準紅包圖案（列印的 marker 或另一台螢幕上的圖）。"}
          </p>
          {mode === "ar" && !opened && (
            <button type="button" className="btn gold big" onClick={openAr} disabled={!found}>
              <Gift size={18} /> {found ? "打開紅包" : "對準圖案後才能開"}
            </button>
          )}
          {opened && <ArBlessing />}
          <button type="button" className="btn ghost small" onClick={() => setMode("fallback")}>追蹤不到？改玩 2D 版</button>
        </div>
      )}

      {mode === "fallback" && (
        <div className="ar-fallback">
          {error && <p className="notice">{error}</p>}
          <button type="button" className={`ar-envelope-2d${opened ? " open" : ""}`} onClick={() => setOpened(true)} aria-label="打開紅包">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/stickers/red-envelope.png" alt="" />
            <span>{opened ? "恭喜發財，羊年吉祥！" : "點我開紅包"}</span>
          </button>
          {opened && <ArBlessing />}
        </div>
      )}
    </div>
  );
}

function ArBlessing() {
  return (
    <div className="ar-blessing">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/stickers/lamb.png" alt="羊吉祥物" />
      <p><Sparkles size={16} /> 羊年吉祥，福氣滿滿。這份祝福可以收藏進你的寄居所。</p>
      <div className="preset-row">
        <Link className="btn gold" href="/studio/red-envelope-world">做一份紅包世界送人</Link>
        <Link className="btn ghost" href="/collection">我的收藏</Link>
      </div>
    </div>
  );
}
