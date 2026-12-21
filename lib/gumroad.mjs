// Gumroad license verify 回應判讀（純邏輯可測試）
// API: POST https://api.gumroad.com/v2/licenses/verify {product_id, license_key, increment_uses_count}
// product_id 非密鑰（公開商品頁可見），寫預設值；env 可覆寫
export const GUMROAD_TIERS = [
  ["GUMROAD_PRODUCT_ANIMATED", "dynamic", "69IavBbqi5g_QDZf7jk8YA=="],
  ["GUMROAD_PRODUCT_INTERACTIVE", "interactive", "6cGYacmnYKym-I1TnQtWJw=="],
  ["GUMROAD_PRODUCT_IMMERSIVE", "world", "f9L7W2hVNh-JJtaL6egQpQ=="],
];
export const GUMROAD_LINKS = {
  dynamic: "https://snowrealm.gumroad.com/l/pifqmg",
  interactive: "https://snowrealm.gumroad.com/l/niaozb",
  world: "https://snowrealm.gumroad.com/l/hcdaye",
};
export function parseGumroadVerify(json) {
  if (!json || json.success !== true || !json.purchase) {
    return { ok: false, error: "license 無效或不屬於此商品" };
  }
  const p = json.purchase;
  if (p.refunded) return { ok: false, error: "此訂單已退款，無法兌換" };
  if (p.disputed) return { ok: false, error: "此訂單有爭議處理中，無法兌換" };
  if (p.chargebacked) return { ok: false, error: "此訂單已退刷，無法兌換" };
  return {
    ok: true,
    saleId: String(p.sale_id ?? p.id ?? ""),
    email: String(p.email ?? ""),
    priceCents: Number(p.price ?? 0),
    currency: String(p.currency ?? "usd").toUpperCase(),
    uses: Number(json.uses ?? 0),
    productName: String(p.product_name ?? ""),
    createdAt: String(p.created_at ?? p.sale_timestamp ?? ""),
  };
}
