"use client";import{useState}from"react";
export default function Redeem(){const[code,setCode]=useState("");const[msg,setMsg]=useState("");
const submit=async()=>{setMsg("兌換中…");const r=await fetch("/api/redeem",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code})});const d=await r.json().catch(()=>({}));
if(d.ok){const list=JSON.parse(localStorage.getItem("habitat-entitlements")||"[]");list.push({tier:d.tier,at:d.redeemedAt});localStorage.setItem("habitat-entitlements",JSON.stringify(list));
if(d.tier==="pass")localStorage.setItem("habitat-pass-until",new Date(Date.now()+30*86400000).toISOString());
setMsg(`兌換成功：已解鎖 ${d.tier} 權益。`)}else setMsg(d.error||"兌換失敗")};
return <div className="studio-form"><label>兌換碼<input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="INT-XXXX-XXXX-XXXX-000"/></label>
<button className="btn gold" onClick={submit}>兌換</button>{msg&&<p role="status">{msg}</p>}
<p className="privacy-note">在 Etsy／Gumroad／Payhip 購買後會收到兌換碼，一組只能兌換一次。金流與通路上架尚未開通時，不會販售兌換碼。</p></div>}
