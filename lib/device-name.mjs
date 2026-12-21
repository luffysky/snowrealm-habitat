// 把原始 User-Agent 轉成友善裝置名稱（會員中心登入裝置列表）
export function friendlyDevice(ua) {
  if (!ua) return "未知裝置";
  const s = String(ua);
  let os = "裝置";
  if (/Android/i.test(s)) os = "Android";
  else if (/iPhone/i.test(s)) os = "iPhone";
  else if (/iPad/i.test(s)) os = "iPad";
  else if (/Windows/i.test(s)) os = "Windows 電腦";
  else if (/Macintosh|Mac OS/i.test(s)) os = "Mac";
  else if (/Linux/i.test(s)) os = "Linux 電腦";
  let browser = "";
  if (/Edg\//i.test(s)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(s)) browser = "Opera";
  else if (/SamsungBrowser/i.test(s)) browser = "Samsung 瀏覽器";
  else if (/Firefox\//i.test(s)) browser = "Firefox";
  else if (/CriOS/i.test(s)) browser = "Chrome";
  else if (/Chrome\//i.test(s)) browser = "Chrome";
  else if (/Safari\//i.test(s)) browser = "Safari";
  if (/Line\//i.test(s)) browser = "LINE 內建瀏覽器";
  return browser ? `${os} · ${browser}` : os;
}
