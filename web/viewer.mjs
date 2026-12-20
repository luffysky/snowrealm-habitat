import {mountScene} from './renderer.mjs';
let visual,interaction;
import {InteractionController} from '../core/interaction.mjs';
const tracks={gift:[{at:0,kind:'animation',target:'gift'}],tree:[{at:0,kind:'animation',target:'tree'}]};
import {SceneRuntime} from '../core/scene.mjs';
import {personalize} from '../core/product.mjs';
const $=id=>document.getElementById(id);
const response=await fetch('../products/christmas/cabin.json');if(!response.ok)throw Error('scene unavailable');const scene=await response.json();let runtime,card;
function render(){const states=Object.fromEntries(runtime.view().map(s=>[s.id,s]));visual?.setLit(states.tree.on);$('tree').setAttribute('aria-pressed',String(states.tree.on));$('letter').hidden=!states.letter.visible;$('tree').textContent=states.tree.on?'關閉燈光':'點亮聖誕樹';$('gift').disabled=states.letter.visible}
function reset(){interaction?.cancel();card=personalize({id:'christmas-cabin',version:1,scene},{name:$('name').value,message:$('text').value});runtime=new SceneRuntime(card.scene);interaction=new InteractionController(runtime,tracks,{animation:e=>{const el=$(e.target);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:.65},{opacity:1}],{duration:300})}});render();$('hint').textContent='點亮聖誕樹，拆開禮物。'}
for(const id of ['tree','gift','letter'])$(id).onclick=()=>{interaction.click(id);render();if(id==='gift')$('hint').textContent='一封專屬信件已解鎖。';if(id==='letter'){$('recipient').textContent='給 '+card.personalization.name;$('message').textContent=card.personalization.message;$('note').showModal()}};
$('close').onclick=()=>$('note').close();$('editor').onsubmit=e=>{e.preventDefault();try{reset()}catch{$('hint').textContent='請填寫有效的姓名與祝福'}};reset();
import {encodeDraft,decodeDraft} from '../core/draft.mjs';
const product={id:'christmas-cabin',version:1};
$('export').onclick=()=>{try{const raw=encodeDraft(product,{name:$('name').value,message:$('text').value});const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='habitat-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('hint').textContent='草稿已準備下載，請妥善保管私人內容。'}catch{$('hint').textContent='請填寫有效的姓名與祝福'}};
$('import').onchange=async()=>{const file=$('import').files[0];if(!file)return;try{if(file.size>64000)throw Error('too large');const fields=decodeDraft(product,await file.text());$('name').value=fields.name;$('text').value=fields.message;reset();$('hint').textContent='草稿已匯入。'}catch{$('hint').textContent='無法匯入：草稿格式或版本不相容。'}finally{$('import').value=''}};

mountScene($('stage')).then(r=>{visual=r;$('art-status').hidden=true;render()}).catch(()=>{$('art-status').textContent='正式場景素材尚未就緒，仍可測試互動。'});
