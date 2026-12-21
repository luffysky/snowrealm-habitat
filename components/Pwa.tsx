"use client";
import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "habitat-pwa-dismissed-at";
const DISMISS_DAYS = 14;

/** Registers the service worker and offers a quiet, dismissible install hint. */
export default function Pwa() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      let reloading = false;
      // 新 SW 接管後自動重整一次，PWA 與 web 同步新版
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloading) return; reloading = true;
        setUpdated(true);
        setTimeout(() => window.location.reload(), 1200);
      });
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
        .then((reg) => {
          reg.update().catch(() => {});
          const check = () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); };
          document.addEventListener("visibilitychange", check);
          const timer = setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
          return () => { document.removeEventListener("visibilitychange", check); clearInterval(timer); };
        })
        .catch(() => {});
    }
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (Date.now() - dismissedAt < DISMISS_DAYS * 864e5) return;
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      // Wait a bit so the hint never interrupts the first impression.
      setTimeout(() => setShow(true), 20000);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (updated) return (
    <div className="pwa-hint" role="status"><div>
      <strong>新版已更新</strong><span>正在重新整理到最新版…</span></div>
      <button className="btn small" onClick={() => window.location.reload()}>立即更新</button>
    </div>);
  if (!show || !deferred) return null;
  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setShow(false);
  };
  return (
    <div className="pwa-hint" role="dialog" aria-label="安裝 SnowRealm Habitat">
      <img src="/icons/icon-192.png" alt="" width={40} height={40} />
      <div>
        <strong>把 Habitat 放到主畫面</strong>
        <span>下次打開你的寄居所更快。</span>
      </div>
      <button
        className="btn small"
        onClick={async () => {
          await deferred.prompt();
          const { outcome } = await deferred.userChoice;
          if (outcome === "dismissed") dismiss();
          setShow(false);
        }}
      >
        安裝
      </button>
      <button className="pwa-hint-close" aria-label="關閉" onClick={dismiss}>
        ✕
      </button>
    </div>
  );
}
