import { cleanEnv, cleanEnvText } from "@/lib/env";
// 微信小程序準備：工具類目、個人主體虛擬支付骨架。env 未設定時停用，不假裝可收款。
export const wechatConfig={appId:cleanEnv("NEXT_PUBLIC_WECHAT_APPID")||"",virtualPaymentEnabled:Boolean(cleanEnv("WECHAT_VIRTUAL_PAYMENT_ENABLED"))};
export function requestVirtualPaymentSkeleton(){return{ok:false,error:"微信虚拟支付尚未开通：需老板个人主体注册、备案、类目审核后接入 wx.requestVirtualPayment。"}}
export const mainlandPricing={dynamic:9.9,interactive:19.9,world:39.9};
