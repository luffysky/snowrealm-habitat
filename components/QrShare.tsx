"use client";
import { useEffect, useRef } from "react";
import { Download } from "lucide-react";

/** QR 分享圖：品牌框＋禮物連結 QR，可下載 PNG 印實體卡。
 *  QR 只含連結，不含領取碼——領取碼請分開傳。 */
export default function QrShare({ link, productName }: { link: string; productName: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const QRCode = (await import("qrcode" as any)).default;
      const qr = document.createElement("canvas");
      await QRCode.toCanvas(qr, link, { width: 560, margin: 1, color: { dark: "#24443a", light: "#fffaf0" } });
      if (cancelled || !canvasRef.current) return;
      const c = canvasRef.current;
      c.width = 720; c.height = 900;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#faf5ea"; ctx.fillRect(0, 0, 720, 900);
      ctx.strokeStyle = "#c9a35c"; ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, 672, 852);
      ctx.fillStyle = "#24443a"; ctx.textAlign = "center";
      ctx.font = "700 40px 'Noto Serif TC', serif";
      ctx.fillText("SnowRealm 造界所", 360, 105);
      ctx.font = "26px 'Noto Sans TC', sans-serif"; ctx.fillStyle = "#7a2233";
      ctx.fillText(productName, 360, 150);
      ctx.drawImage(qr, 80, 185, 560, 560);
      ctx.fillStyle = "#24443a"; ctx.font = "600 30px 'Noto Sans TC', sans-serif";
      ctx.fillText("掃描 QR，開啟你的專屬禮物", 360, 800);
      ctx.font = "23px 'Noto Sans TC', sans-serif"; ctx.fillStyle = "#7a6a4a";
      ctx.fillText("領取碼由寄件人另外傳給你（不在 QR 裡）", 360, 842);
    })().catch(() => {});
    return () => { cancelled = true; };
  }, [link, productName]);

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.download = "snowrealm-gift-qr.png";
    a.href = c.toDataURL("image/png");
    a.click();
  };

  return (
    <div className="qr-share">
      <canvas ref={canvasRef} style={{ width: "min(280px,80vw)", height: "auto", borderRadius: 12 }} aria-label="禮物連結 QR 圖" />
      <button type="button" className="btn ghost small" onClick={download}>
        <Download size={15} /> 下載 QR 圖（印實體卡）
      </button>
      <p className="privacy-note">QR 只含禮物連結，不含領取碼明文；領取碼請分開傳，不要印在同一張卡上。</p>
    </div>
  );
}
