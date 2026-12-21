"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarHeart, Heart, Plus, Trash2, Trophy, Users } from "lucide-react";
import { festivals, nextOccurrence } from "@/lib/festivals";
import { products } from "@/lib/products";
import { loadCollection } from "@/lib/store";

type Custom={id:string;name:string;month:number;day:number;person:string;remind:number};
type Sched={id:string;title:string;kind:"monthly"|"yearly";month:number;day:number;person:string;remind:number;product:string};
const load=<T,>(k:string,d:T):T=>{try{return JSON.parse(localStorage.getItem(k)||"") as T}catch{return d}};
const save=(k:string,v:unknown)=>localStorage.setItem(k,JSON.stringify(v));

export function CustomFestivals(){
 const [list,setList]=useState<Custom[]>([]);const [form,setForm]=useState({name:"",month:1,day:1,person:"",remind:3});
 useEffect(()=>setList(load("habitat-custom-festivals",[])),[]);
 const add=()=>{if(!form.name.trim())return;const n=[...list,{...form,id:Date.now().toString()}];setList(n);save("habitat-custom-festivals",n);setForm({name:"",month:1,day:1,person:"",remind:3})};
 return <section className="tool-card"><h2><CalendarHeart/> 自創節日</h2><p>把只屬於你們的日子也變成節日：第一次見面、領養貓的那天、任何值得紀念的日子。資料保存在這台裝置。</p>
 <div className="tool-form"><label>節日名稱<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="例如：我們相遇日"/></label>
 <label>月<input type="number" min={1} max={12} value={form.month} onChange={e=>setForm({...form,month:+e.target.value})}/></label>
 <label>日<input type="number" min={1} max={31} value={form.day} onChange={e=>setForm({...form,day:+e.target.value})}/></label>
 <label>送給誰<input value={form.person} onChange={e=>setForm({...form,person:e.target.value})} placeholder="收件人"/></label>
 <label>提前提醒（天）<input type="number" min={0} max={30} value={form.remind} onChange={e=>setForm({...form,remind:+e.target.value})}/></label>
 <button className="btn gold" onClick={add}><Plus size={16}/> 新增自創節日</button></div>
 {list.map(c=>{const next=nextOccurrence("yearly",c.month,c.day);return <div className="tool-row" key={c.id}><div><strong>{c.name}</strong><span>{c.month}/{c.day} · 給 {c.person||"重要的人"} · 下次 {next.toLocaleDateString("zh-TW")}（提前 {c.remind} 天提醒）</span></div><Link className="btn small" href="/shop">挑卡</Link><button className="btn ghost small" aria-label="刪除" onClick={()=>{const n=list.filter(x=>x.id!==c.id);setList(n);save("habitat-custom-festivals",n)}}><Trash2 size={15}/></button></div>})}
 </section>;
}

export function RecurringSchedules(){
 const [list,setList]=useState<Sched[]>([]);const [form,setForm]=useState<Sched>({id:"",title:"每月 14 號情人節卡",kind:"monthly",month:2,day:14,person:"",remind:2,product:"valentine-blossom"});
 useEffect(()=>setList(load("habitat-recurring",[])),[]);
 const add=()=>{const n=[...list,{...form,id:Date.now().toString()}];setList(n);save("habitat-recurring",n)};
 return <section className="tool-card"><h2><CalendarHeart/> 週期排程</h2><p>每月 14 號送情人節卡、每年生日提前提醒。排程保存在這台裝置；開啟網站時會顯示下次日期，正式寄送請在工作室建立禮物時設定排程寄送。</p>
 <div className="tool-form"><label>排程名稱<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
 <label>週期<select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value as Sched["kind"]})}><option value="monthly">每月</option><option value="yearly">每年</option></select></label>
 {form.kind==="yearly"&&<label>月<input type="number" min={1} max={12} value={form.month} onChange={e=>setForm({...form,month:+e.target.value})}/></label>}
 <label>日<input type="number" min={1} max={31} value={form.day} onChange={e=>setForm({...form,day:+e.target.value})}/></label>
 <label>送給誰<input value={form.person} onChange={e=>setForm({...form,person:e.target.value})}/></label>
 <label>卡片<select value={form.product} onChange={e=>setForm({...form,product:e.target.value})}>{products.filter(p=>p.series==="SnowRealm Cards").map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>
 <button className="btn gold" onClick={add}><Plus size={16}/> 新增週期排程</button></div>
 {list.map(s=>{const next=nextOccurrence(s.kind,s.month,s.day);const days=Math.ceil((next.getTime()-Date.now())/86400000);return <div className="tool-row" key={s.id}><div><strong>{s.title}</strong><span>{s.kind==="monthly"?`每月 ${s.day} 號`:`每年 ${s.month}/${s.day}`} · 給 {s.person||"重要的人"} · 下次 {next.toLocaleDateString("zh-TW")}（{days} 天後）</span></div><Link className="btn small" href={`/studio/${s.product}`}>現在做卡</Link><button className="btn ghost small" aria-label="刪除" onClick={()=>{const n=list.filter(x=>x.id!==s.id);setList(n);save("habitat-recurring",n)}}><Trash2 size={15}/></button></div>})}
 </section>;
}

export function CollectionBook(){
 const [owned,setOwned]=useState<string[]>([]);
 useEffect(()=>{setOwned([...new Set(loadCollection().map(g=>g.productSlug))])},[]);
 const groups=[{name:"聖誕限定",items:products.filter(p=>p.occasion==="聖誕限定")},{name:"過年限定",items:products.filter(p=>p.occasion==="過年限定")},...festivals.map(f=>({name:f.name,items:products.filter(p=>p.occasion===f.name)}))];
 const total=groups.reduce((a,g)=>a+g.items.length,0);const got=groups.reduce((a,g)=>a+g.items.filter(p=>owned.includes(p.slug)).length,0);
 return <div><p className="lede">收集進寄居所的卡會點亮圖鑑。已收集 {got} / {total} 款{got>=7?" · 已解鎖限定貼紙徽章":" · 收集滿 7 款解鎖限定貼紙徽章"}{got>=14?" · 已解鎖空間裝飾徽章":""}</p>
 {got>=7&&<p className="success"><Trophy size={16}/> 徽章已解鎖：{got>=14?"收集大師＋空間裝飾":"初級收藏家"}</p>}
 {groups.map(g=>{const n=g.items.filter(p=>owned.includes(p.slug)).length;return <section key={g.name} className="tool-card"><h2>{g.name} <small>{n}/{g.items.length}</small></h2><div className="book-grid">{g.items.map(p=>{const has=owned.includes(p.slug);return <Link key={p.slug} href={`/product/${p.slug}`} className={`book-item${has?" owned":""}`}><img src={p.image} alt={p.name}/><span>{has?p.name:"未收集"}</span><small>{p.kind==="world"?"稀有 · 世界":p.kind==="dynamic"?"動態":"靜態"}</small></Link>})}</div></section>})}
 </div>;
}

type Couple={code:string;partner:string;since:string;note:string;decor:string};
export function CoupleSpace(){
 const [c,setC]=useState<Couple|null>(null);const [partner,setPartner]=useState("");const [since,setSince]=useState("");const [join,setJoin]=useState("");
 useEffect(()=>setC(load<Couple|null>("habitat-couple",null)),[]);
 const persist=(n:Couple|null)=>{setC(n);if(n)save("habitat-couple",n);else localStorage.removeItem("habitat-couple")};
 if(!c)return <section className="tool-card"><h2><Users/> 情侶共同空間</h2><p>建立共同寄居所：共同收集冊、紀念日倒數、雙人裝飾。邀請碼請私下傳給對方；目前資料保存在各自裝置，跨裝置即時同步尚未開放，不假裝已同步。</p>
 <div className="tool-form"><label>對方的名字<input value={partner} onChange={e=>setPartner(e.target.value)}/></label><label>在一起的日期<input type="date" value={since} onChange={e=>setSince(e.target.value)}/></label>
 <button className="btn gold" onClick={()=>persist({code:Math.random().toString(36).slice(2,8).toUpperCase(),partner:partner||"重要的人",since:since||new Date().toISOString().slice(0,10),note:"",decor:"櫻花"})}>建立共同空間</button>
 <label>或輸入對方的邀請碼<input value={join} onChange={e=>setJoin(e.target.value.toUpperCase())} placeholder="6 碼邀請碼"/></label>
 <button className="btn" disabled={join.length<6} onClick={()=>persist({code:join,partner:partner||"重要的人",since:since||new Date().toISOString().slice(0,10),note:"",decor:"櫻花"})}>加入共同空間</button></div></section>;
 const days=Math.max(0,Math.floor((Date.now()-new Date(c.since).getTime())/86400000));
 const next=nextOccurrence("yearly",new Date(c.since).getMonth()+1,new Date(c.since).getDate());
 return <section className="tool-card couple-room"><h2><Heart/> 你與 {c.partner} 的共同空間</h2>
 <img src="/assets/card-valentine-blossom.webp" alt="情侶共同空間"/>
 <p>邀請碼 <strong>{c.code}</strong>（私下傳給對方）· 在一起 {days} 天 · 下個紀念日 {next.toLocaleDateString("zh-TW")}</p>
 <div className="tool-form"><label>共同裝飾主題<select value={c.decor} onChange={e=>persist({...c,decor:e.target.value})}><option>櫻花</option><option>聖誕</option><option>星空</option><option>花園</option></select></label>
 <label>共同小紙條<textarea value={c.note} onChange={e=>persist({...c,note:e.target.value})} placeholder="寫給彼此的話"/></label></div>
 <div className="product-actions"><Link className="btn gold" href="/collection-book">共同收集冊</Link><Link className="btn" href="/studio/valentine-blossom">送一張卡</Link>
 <button className="btn ghost" onClick={()=>{if(confirm("解除共同空間？本機共同資料會刪除，對方裝置不受影響。"))persist(null)}}>解除綁定</button></div>
 <p className="privacy-note">雙方同意才建立；解除後本機資料刪除。跨裝置即時同步尚未開放。</p></section>;
}
