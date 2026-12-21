"use client";import{useEffect,useState}from"react";import{blindPool,drawBlind}from"@/lib/blind.mjs";
type State={date:string;free:number;extra:number;pity:number;coins:number;owned:Record<string,number>;log:string[]};
const today=()=>new Date().toISOString().slice(0,10);
export default function BlindBox(){
 const[s,setS]=useState<State>({date:today(),free:1,extra:0,pity:0,coins:0,owned:{},log:[]});const[result,setResult]=useState("");
 useEffect(()=>{try{const v=JSON.parse(localStorage.getItem("habitat-blind")||"null");if(v)setS(v.date===today()?v:{...v,date:today(),free:1})}catch{}},[]);
 const persist=(n:State)=>{setS(n);localStorage.setItem("habitat-blind",JSON.stringify(n))};
 const draw=(ten=false)=>{
   const times=ten?10:1;let cur={...s,owned:{...s.owned},log:[...s.log]};const got:string[]=[];
   for(let i=0;i<times;i++){const item=drawBlind(Math.random,cur.pity)!;got.push(item.name);
     if(cur.owned[item.id])cur.coins+=item.rarity==="common"?10:50;
     cur.owned[item.id]=(cur.owned[item.id]||0)+1;cur.pity=item.rarity==="common"?cur.pity+1:0;cur.log.unshift(`${today()} ${item.name}`)}
   if(!ten){if(cur.free>0)cur.free--;else if(cur.extra>0)cur.extra--;else{setResult("今日免費次數用完了。做卡送人可多一抽，或用兌換碼解鎖。");return}}
   persist(cur);setResult(`開盒結果：${got.join("、")}`)};
 return <div className="tool-card"><h2>雪境盲盒</h2>
 <p>機率公開：{blindPool.map(x=>`${x.name} ${x.weight}%`).join(" · ")}。十連保底稀有以上；連續 9 抽普通，第 10 抽保底稀有以上。</p>
 <p>今日免費 {s.free} 抽 · 額外 {s.extra} 抽 · 保底進度 {s.pity}/9 · 雪幣 {s.coins}（重複自動換雪幣）</p>
 <div className="product-actions"><button className="btn gold" onClick={()=>draw(false)}>免費開一盒</button>
 <button className="btn" onClick={()=>draw(true)}>十連開盒（首發免費體驗，正式 NT$399）</button>
 <button className="btn ghost" onClick={()=>persist({...s,extra:s.extra+1})}>我已做卡送人，領額外一抽</button></div>
 {result&&<p className="success" role="status">{result}</p>}
 <h3>我的盲盒收藏</h3>{Object.keys(s.owned).length===0?<p>還沒抽到任何東西。</p>:<ul>{Object.entries(s.owned).map(([id,n])=><li key={id}>{blindPool.find(x=>x.id===id)?.name} × {n}</li>)}</ul>}
 <p className="privacy-note">送禮盲盒：做卡時在工作室加「開盲盒」互動環節，對方開盒才知道結果。未滿 18 歲請在家長同意下使用付費抽獎；金流未開通前不收費、不假扣款。機率與保底如上明示。</p></div>}
