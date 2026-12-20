import {SceneRuntime} from '../core/scene.mjs';
import {personalize} from '../core/product.mjs';
const $=id=>document.getElementById(id);
const response=await fetch('../products/christmas/cabin.json');if(!response.ok)throw Error('scene unavailable');const scene=await response.json();let runtime,card;
function render(){const states=Object.fromEntries(runtime.view().map(s=>[s.id,s]));$('letter').hidden=!states.letter.visible;$('tree').textContent=states.tree.on?'關閉燈光':'點亮聖誕樹';$('gift').disabled=states.letter.visible}
function reset(){card=personalize({id:'christmas-cabin',version:1,scene},{name:$('name').value,message:$('text').value});runtime=new SceneRuntime(card.scene);render();$('hint').textContent='點亮聖誕樹，拆開禮物。'}
for(const id of ['tree','gift','letter'])$(id).onclick=()=>{runtime.click(id);render();if(id==='gift')$('hint').textContent='一封專屬信件已解鎖。';if(id==='letter'){$('recipient').textContent='給 '+card.personalization.name;$('message').textContent=card.personalization.message;$('note').showModal()}};
$('close').onclick=()=>$('note').close();$('editor').onsubmit=e=>{e.preventDefault();try{reset()}catch{$('hint').textContent='請填寫有效的姓名與祝福'}};reset();