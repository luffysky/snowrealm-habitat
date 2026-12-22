// 寄件人署名行：品牌標記去重。
// 寄件人已含 SnowRealm（含預設寄件人 "SnowRealm"、"你的 SnowRealm"）時
// 不再附加品牌後綴，避免出現兩次 SnowRealm。
export function senderLine(sender, brand = "SnowRealm") {
  const name = String(sender ?? "").trim();
  if (!name) return `— ${brand}`;
  if (/snowrealm/i.test(name)) return `— ${name}`;
  return `— ${name} · ${brand}`;
}
