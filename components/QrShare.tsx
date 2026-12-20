"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";

/** 分享小卡：商品插畫＋標題/收件人＋品牌＋QR，聖誕/過年兩種主題。
 *  QR 只含禮物連結，不含領取碼——領取碼另行告知，不印在卡上。 */
export default function QrShare({ link, productName, recipient, image, theme = "christmas" }: {
  link: string; productName: string; recipient?: string; image?: string;
  theme?: "christmas" | "new-year";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && "share" in navigator);
    let cancelled = false;
    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const QRCode = (await import("qrcode" as any)).default;
      const qr = document.createElement("canvas");
      await QRCode.toCanvas(qr, link, { width: 840, margin: 2, errorCorrectionLevel: "M", color: { dark: "#24443a", light: "#fffaf0" } });
      if (cancelled || !canvasRef.current) return;
      const c = canvasRef.current;
      c.width = 1080; c.height = 1350;
      const ctx = c.getContext("2d")!;
      const accent = theme === "new-year" ? "#8e2438" : "#24443a";
      ctx.fillStyle = "#faf5ea"; ctx.fillRect(0, 0, 1080, 1350);
      // 商品插畫縮圖（上半部）
      if (image) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        await new Promise<void>((r) => { img.onload = () => r(); img.onerror = () => r(); img.src = image; });
        if (img.naturalWidth) {
          ctx.save();
          ctx.beginPath(); ctx.roundRect(48, 48, 984, 560, 36); ctx.clip();
          const scale = Math.max(984 / img.naturalWidth, 560 / img.naturalHeight);
          const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
          ctx.drawImage(img, 48 + (984 - dw) / 2, 48 + (560 - dh) / 2, dw, dh);
          ctx.restore();
        }
      }
      ctx.strokeStyle = "#c9a35c"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.roundRect(24, 24, 1032, 1302, 40); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = accent;
      ctx.font = "700 52px 'Noto Serif TC', serif";
      ctx.fillText(recipient ? `給 ${recipient} 的專屬禮物` : "你的專屬禮物", 540, 700);
      ctx.font = "34px 'Noto Sans TC', sans-serif"; ctx.fillStyle = "#7a2233";
      ctx.fillText(productName, 540, 752);
      // QR 置中偏左、說明在右
      ctx.drawImage(qr, 64, 772, 500, 500);
      ctx.textAlign = "left"; ctx.fillStyle = "#24443a";
      ctx.font = "600 38px 'Noto Sans TC', sans-serif";
      ctx.fillText("掃碼開啟", 610, 900);
      ctx.fillText("專屬禮物", 610, 955);
      ctx.font = "28px 'Noto Sans TC', sans-serif"; ctx.fillStyle = "#7a6a4a";
      ctx.fillText("領取碼由寄件人", 610, 1030);
      ctx.fillText("另外傳給你", 610, 1075);
      ctx.fillText("（不在這張卡上）", 610, 1120);
      ctx.textAlign = "center";
      ctx.fillStyle = accent; ctx.font = "700 34px 'Noto Serif TC', serif";
      ctx.fillText("SnowRealm Habitat · 萬物寄居所", 540, 1285);
    })().catch(() => {});
    return () => { cancelled = true; };
  }, [link, productName, recipient, image, theme]);

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.download = "snowrealm-share-card.png";
    a.href = c.toDataURL("image/png");
    a.click();
  };

  const share = async () => {
    const c = canvasRef.current;
    if (!c) return;
    try {
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (blob && navigator.canShare?.({ files: [new File([blob], "snowrealm-share-card.png", { type: "image/png" })] })) {
        await navigator.share({
          files: [new File([blob], "snowrealm-share-card.png", { type: "image/png" })],
          title: "SnowRealm Habitat 專屬禮物",
          text: "掃描小卡上的 QR，開啟你的專屬禮物（領取碼另外傳給你）。",
        });
      } else {
        await navigator.share({ title: "SnowRealm Habitat 專屬禮物", url: link });
      }
    } catch { /* 使用者取消分享 */ }
  };

  return (
    <div className="qr-share">
      <canvas ref={canvasRef} style={{ width: "min(320px,84vw)", height: "auto", borderRadius: 14 }} aria-label="分享小卡預覽" />
      <div className="preset-row">
        <button type="button" className="btn ghost small" onClick={download}>
          <Download size={15} /> 下載分享小卡 PNG
        </button>
        {canShare && (
          <button type="button" className="btn ghost small" onClick={share}>
            <Share2 size={15} /> 系統分享
          </button>
        )}
      </div>
      <p className="privacy-note">小卡適合 LINE／IG 分享與列印。QR 只含禮物連結，不含領取碼明文；
        領取碼請分開傳，不要印在同一張卡上。</p>
    </div>
  );
}
