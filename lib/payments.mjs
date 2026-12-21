// 台灣金流：綠界 ECPay / 藍新 NewebPay / LINE Pay 簽章與參數（純邏輯可測試）
// 憑證一律 env，未設定誠實停用，不填假憑證。
import { createHash, createHmac, createCipheriv, createDecipheriv } from "node:crypto";

export const PROVIDERS = {
  ecpay: { label: "綠界 ECPay（信用卡/ATM/超商）", env: ["ECPAY_MERCHANT_ID", "ECPAY_HASH_KEY", "ECPAY_HASH_IV"],
    action: "https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5" },
  newebpay: { label: "藍新 NewebPay（信用卡/ATM/超商）", env: ["NEWEBPAY_MERCHANT_ID", "NEWEBPAY_HASH_KEY", "NEWEBPAY_HASH_IV"],
    action: "https://core.newebpay.com/MPG/mpg_gateway" },
  linepay: { label: "LINE Pay", env: ["LINEPAY_CHANNEL_ID", "LINEPAY_CHANNEL_SECRET"],
    action: "https://api-pay.line.me" },
};
export function providerEnabled(provider, env) {
  const p = PROVIDERS[provider];
  return Boolean(p && p.env.every((k) => String(env[k] ?? "").trim()));
}

// 綠界 CheckMacValue：參數排序 + HashKey/IV 包夾 + .NET UrlEncode + SHA256 大寫
export function ecpayCheckMac(params, hashKey, hashIv) {
  const sorted = Object.keys(params).filter((k) => k !== "CheckMacValue").sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase()));
  let raw = `HashKey=${hashKey}&` + sorted.map((k) => `${k}=${params[k]}`).join("&") + `&HashIV=${hashIv}`;
  raw = encodeURIComponent(raw).toLowerCase()
    .replace(/%20/g, "+").replace(/%2d/g, "-").replace(/%5f/g, "_")
    .replace(/%2e/g, ".").replace(/%21/g, "!").replace(/%2a/g, "*")
    .replace(/%28/g, "(").replace(/%29/g, ")");
  return createHash("sha256").update(raw).digest("hex").toUpperCase();
}
export function ecpayParams({ merchantId, orderId, amount, itemName, returnUrl, clientBackUrl, hashKey, hashIv }) {
  const now = new Date(Date.now() + 8 * 3600e3);
  const date = now.toISOString().slice(0, 19).replace("T", " ").replace(/-/g, "/");
  const params = {
    MerchantID: merchantId, MerchantTradeNo: orderId, MerchantTradeDate: date,
    PaymentType: "aio", TotalAmount: String(amount), TradeDesc: "SnowRealm Habitat",
    ItemName: itemName, ReturnURL: returnUrl, ClientBackURL: clientBackUrl,
    ChoosePayment: "ALL", EncryptType: "1",
  };
  params.CheckMacValue = ecpayCheckMac(params, hashKey, hashIv);
  return params;
}
export function ecpayVerify(params, hashKey, hashIv) {
  return params.CheckMacValue === ecpayCheckMac(params, hashKey, hashIv);
}

// 藍新：TradeInfo = AES-256-CBC(querystring, HashKey, HashIV) hex；TradeSha = SHA256(HashKey=..&TradeInfo&HashIV=..) 大寫
export function newebpayEncrypt(params, hashKey, hashIv) {
  const qs = new URLSearchParams(params).toString();
  const cipher = createCipheriv("aes-256-cbc", Buffer.from(hashKey), Buffer.from(hashIv));
  return Buffer.concat([cipher.update(qs, "utf8"), cipher.final()]).toString("hex");
}
export function newebpayDecrypt(tradeInfo, hashKey, hashIv) {
  const decipher = createDecipheriv("aes-256-cbc", Buffer.from(hashKey), Buffer.from(hashIv));
  const qs = Buffer.concat([decipher.update(Buffer.from(tradeInfo, "hex")), decipher.final()]).toString("utf8");
  return Object.fromEntries(new URLSearchParams(qs));
}
export function newebpaySha(tradeInfo, hashKey, hashIv) {
  return createHash("sha256").update(`HashKey=${hashKey}&${tradeInfo}&HashIV=${hashIv}`).digest("hex").toUpperCase();
}
export function newebpayParams({ merchantId, orderId, amount, itemDesc, returnUrl, notifyUrl, hashKey, hashIv }) {
  const tradeInfo = newebpayEncrypt({
    MerchantID: merchantId, RespondType: "JSON", TimeStamp: String(Math.floor(Date.now() / 1000)),
    Version: "2.0", MerchantOrderNo: orderId, Amt: String(amount), ItemDesc: itemDesc,
    ReturnURL: returnUrl, NotifyURL: notifyUrl, ClientBackURL: returnUrl,
  }, hashKey, hashIv);
  return { MerchantID: merchantId, TradeInfo: tradeInfo, TradeSha: newebpaySha(tradeInfo, hashKey, hashIv), Version: "2.0" };
}

// LINE Pay v3：HMAC-SHA256(channelSecret, secret+uri+body+nonce) base64
export function linepaySignature(secret, uri, body, nonce) {
  return createHmac("sha256", secret).update(secret + uri + body + nonce).digest("base64");
}
export function linepayRequestBody({ orderId, amount, itemName, confirmUrl, cancelUrl }) {
  return {
    amount, currency: "TWD", orderId,
    packages: [{ id: "habitat", amount, name: "SnowRealm Habitat",
      products: [{ name: itemName, quantity: 1, price: amount }] }],
    redirectUrls: { confirmUrl, cancelUrl },
  };
}
