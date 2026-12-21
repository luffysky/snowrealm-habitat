"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronUp, Minus, Music, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Trash2, Upload, Volume2, X } from "lucide-react";
import { musicTracks, musicCategories, createMusicPlayer } from "@/lib/music";
import { addMediaFile, mediaList, mediaDelete, formatBytes, type MediaItem } from "@/lib/media-library";

type Item={id:string;name:string;category:string;source:string;upload?:MediaItem};
export function MusicLibrary(){
 const [cat,setCat]=useState("全部");const[q,setQ]=useState("");const[uploads,setUploads]=useState<MediaItem[]>([]);
 const [msg,setMsg]=useState("");const[playing,setPlaying]=useState("");const audioRef=useRef<HTMLAudioElement|null>(null);
 const official=useRef<ReturnType<typeof createMusicPlayer>|null>(null);
 const load=()=>mediaList().then(l=>setUploads(l.filter(x=>x.kind==="audio"))).catch(()=>{});
 useEffect(()=>{load()},[]);
 const items:Item[]=[...musicTracks.map(t=>({id:t.id,name:t.name,category:t.category||"抒情",source:t.source})),
  ...uploads.map(u=>({id:`upload:${u.id}`,name:u.name,category:u.category||"我的上傳",source:`我的上傳 · ${formatBytes(u.size)} · 存本機`,upload:u}))];
 const shown=items.filter(x=>(cat==="全部"||x.category===cat)&&(x.name+x.category).includes(q));
 const stop=()=>{official.current?.stop();official.current=null;audioRef.current?.pause();setPlaying("")};
 const play=(x:Item)=>{if(playing===x.id)return stop();stop();
   if(x.upload){const url=URL.createObjectURL(x.upload.blob);audioRef.current=new Audio(url);audioRef.current.loop=true;audioRef.current.play().catch(()=>setMsg("瀏覽器無法播放此音樂格式"));setPlaying(x.id)}
   else{official.current=createMusicPlayer(x.id);official.current.start();setPlaying(x.id)}};
 const upload=async(files:FileList|null)=>{if(!files)return;for(const f of [...files]){try{await addMediaFile(f)}catch(e){setMsg(e instanceof Error?e.message:"上傳失敗")}}load();setMsg("音樂已存入本機媒體庫，不出裝置。贈送時請用加密雲端傳送，收件人才能聽到。")};
 return <div className="tool-card"><h2><Music/> 音樂庫</h2>
 <div className="preset-row">{musicCategories.map(c=><button key={c} className={cat===c?"chip active":"chip"} onClick={()=>setCat(c)}>{c}</button>)}</div>
 <div className="tool-form"><label>搜尋音樂<input value={q} onChange={e=>setQ(e.target.value)} placeholder="歌名或分類"/></label>
 <label className="btn gold"><Upload size={16}/> <span style={{whiteSpace:"nowrap"}}>上傳我的音樂</span> <small style={{whiteSpace:"nowrap"}}>MP3/WAV/M4A/OGG · 大小不限</small>
 <input type="file" accept="audio/*" multiple hidden onChange={e=>upload(e.target.files)}/></label></div>
 {msg&&<p role="status">{msg}</p>}
 {shown.map(x=><div className="tool-row" key={x.id}><div><strong>{x.name}</strong><span>{x.category} · {x.source}</span></div>
 <button className="btn small" onClick={()=>play(x)}>{playing===x.id?<Pause size={15}/>:<Play size={15}/>} {playing===x.id?"暫停":"播放"}</button>
 {x.upload&&<button className="btn ghost small" aria-label="刪除" onClick={async()=>{await mediaDelete(x.upload!.id);load()}}><Trash2 size={15}/></button>}</div>)}
 <p className="privacy-note">官方音樂只放原創與公有領域旋律自製編曲，不放未授權流行歌原曲。使用者上傳音樂須保證有權使用，存本機 IndexedDB，清除網站資料會一併刪除。</p></div>;
}

export default function GlobalPlayer(){
 const [idx,setIdx]=useState(0);const[playing,setPlaying]=useState(false);const[loop,setLoop]=useState(true);const[shuffle,setShuffle]=useState(false);const[vol,setVol]=useState(80);
 const [closed,setClosed]=useState(false);const[minimized,setMinimized]=useState(false);
 useEffect(()=>{try{setClosed(localStorage.getItem("habitat-player-closed")==="1")}catch{}},[]);
 const player=useRef<ReturnType<typeof createMusicPlayer>|null>(null);
 const track=musicTracks[idx];
 const stop=()=>{player.current?.stop();player.current=null;setPlaying(false)};
 const start=(i:number)=>{stop();player.current=createMusicPlayer(musicTracks[i].id);player.current.start();setIdx(i);setPlaying(true)};
 const next=(dir=1)=>{const n=shuffle?Math.floor(Math.random()*musicTracks.length):(idx+dir+musicTracks.length)%musicTracks.length;start(n)};
 useEffect(()=>()=>player.current?.stop(),[]);
 const close=()=>{stop();setClosed(true);try{localStorage.setItem("habitat-player-closed","1")}catch{}};
 const reopen=()=>{setClosed(false);setMinimized(false);try{localStorage.removeItem("habitat-player-closed")}catch{}};
 if(closed)return <button className="player-reopen" aria-label="開啟音樂播放器" onClick={reopen}><Music size={18}/></button>;
 if(minimized)return <div className="global-player minimized" aria-label="音樂播放器（已最小化）">
  <Music size={16}/><span className="player-title">{track.name}</span>
  <button aria-label={playing?"暫停":"播放"} onClick={()=>playing?stop():start(idx)}>{playing?<Pause size={18}/>:<Play size={18}/>}</button>
  <button aria-label="展開播放器" onClick={()=>setMinimized(false)}><ChevronUp size={18}/></button>
  <button aria-label="關閉音樂" onClick={close}><X size={18}/></button>
 </div>;
 return <div className="global-player" aria-label="音樂播放器">
  <Music size={18}/><Link href="/music" className="player-title">{track.name}<small>{track.category}</small></Link>
  <button aria-label="上一首" onClick={()=>next(-1)}><SkipBack size={18}/></button>
  <button aria-label={playing?"暫停":"播放"} onClick={()=>playing?stop():start(idx)}>{playing?<Pause size={20}/>:<Play size={20}/>}</button>
  <button aria-label="下一首" onClick={()=>next(1)}><SkipForward size={18}/></button>
  <button aria-label="循環" className={loop?"on player-extra":"player-extra"} onClick={()=>setLoop(!loop)}><Repeat size={16}/></button>
  <button aria-label="隨機" className={shuffle?"on player-extra":"player-extra"} onClick={()=>setShuffle(!shuffle)}><Shuffle size={16}/></button>
  <label className="player-vol"><Volume2 size={15}/><input type="range" min={0} max={100} value={vol} onChange={e=>setVol(+e.target.value)} aria-label="音量"/></label>
  <button aria-label="最小化播放器" onClick={()=>setMinimized(true)}><Minus size={18}/></button>
  <button aria-label="關閉音樂" onClick={close}><X size={18}/></button>
 </div>;
}
