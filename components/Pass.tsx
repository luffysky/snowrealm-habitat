"use client";import{useEffect,useState}from"react";import Link from"next/link";
export default function Pass(){const[until,setUntil]=useState("");useEffect(()=>setUntil(localStorage.getItem("habitat-pass-until")||""),[]);
const active=until&&new Date(until)>new Date();
return <div className="tool-card"><h2>月卡通行證 NT$299 / 30 天</h2>
<ul><li>動態卡與互動卡不限張數送出</li><li>盲盒每天多兩抽</li><li>一次性購買，不自動續扣，到期自動結束</li></ul>
{active?<p className="success">通行證有效至 {new Date(until).toLocaleDateString("zh-TW")}</p>:<p>目前未啟用。金流尚未開通，現在不能付款購買；已有兌換碼可先兌換啟用。</p>}
<div className="product-actions"><Link className="btn gold" href="/redeem">用兌換碼啟用</Link><button className="btn" disabled>購買（金流開通後）</button></div>
<p className="privacy-note">US$9.99 / ¥59.9 同步定價。聖誕首發期間多數功能免費體驗。</p></div>}
