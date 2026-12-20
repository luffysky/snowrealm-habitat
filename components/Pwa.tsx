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

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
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
