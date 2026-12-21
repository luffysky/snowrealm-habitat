import { test } from "node:test";
import assert from "node:assert/strict";
import { providerEnabled, ecpayParams, ecpayVerify, newebpayParams, newebpayDecrypt, newebpaySha, linepaySignature } from "../lib/payments.mjs";

test("env 未設定誠實停用", () => {
  assert.equal(providerEnabled("ecpay", {}), false);
  assert.equal(providerEnabled("ecpay", { ECPAY_MERCHANT_ID: "1", ECPAY_HASH_KEY: "k", ECPAY_HASH_IV: "i" }), true);
});
test("綠界 CheckMacValue 可驗證、竄改拒絕", () => {
  const p = ecpayParams({ merchantId: "2000132", orderId: "HB1", amount: 99, itemName: "互動卡",
    returnUrl: "https://x/r", clientBackUrl: "https://x/c", hashKey: "5294y06JbISpM5x9", hashIv: "v77hoKGq4kWxNNIS" });
  assert.equal(ecpayVerify(p, "5294y06JbISpM5x9", "v77hoKGq4kWxNNIS"), true);
  assert.equal(ecpayVerify({ ...p, TotalAmount: "1" }, "5294y06JbISpM5x9", "v77hoKGq4kWxNNIS"), false);
});
test("藍新 TradeInfo 加解密與 TradeSha", () => {
  const key = "12345678901234567890123456789012", iv = "1234567890123456";
  const p = newebpayParams({ merchantId: "MS1", orderId: "HB2", amount: 199, itemDesc: "沉浸",
    returnUrl: "https://x/c", notifyUrl: "https://x/n", hashKey: key, hashIv: iv });
  assert.equal(p.TradeSha, newebpaySha(p.TradeInfo, key, iv));
  const d = newebpayDecrypt(p.TradeInfo, key, iv);
  assert.equal(d.MerchantOrderNo, "HB2"); assert.equal(d.Amt, "199");
});
test("LINE Pay 簽章穩定", () => {
  const a = linepaySignature("secret", "/v3/payments/request", "{}", "nonce");
  assert.equal(a, linepaySignature("secret", "/v3/payments/request", "{}", "nonce"));
  assert.notEqual(a, linepaySignature("secret", "/v3/payments/request", "{}", "other"));
});
