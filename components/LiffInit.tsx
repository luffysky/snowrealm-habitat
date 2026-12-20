"use client";
import { useEffect } from "react";
import { initLiff, liffEnabled } from "@/lib/liff";

// 在 LINE 內開啟任何頁面（工作室/禮物頁）自動初始化 LIFF；未設定 env 時不做事。
export default function LiffInit() {
  useEffect(() => { if (liffEnabled) initLiff(); }, []);
  return null;
}
