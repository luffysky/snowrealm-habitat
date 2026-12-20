const validId=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(x);
const reject=()=>{throw Error('invalid scene')};
export function compileScene(input){const s=structuredClone(input);if(s?.schema!==1||!Array.isArray(s.objects)||s.objects.length>200)reject();const ids=new Set();for(const o of s.objects){if(!validId(o.id)||ids.has(o.id)||typeof o.label!=='string'||o.label.length>120||!['decoration','letter','light','gift'].includes(o.kind))reject();ids.add(o.id)}for(const o of s.objects){if(!Array.isArray(o.actions)||o.actions.length>10)reject();for(const a of o.actions){if(!['reveal','toggle','unlock'].includes(a.type)||!ids.has(a.target))reject()}}return s}
export class SceneRuntime {
 #scene;#state;#events=[];
 constructor(scene){this.#scene=compileScene(scene);this.#state=new Map(this.#scene.objects.map(o=>[o.id,{visible:o.visible!==false,locked:o.locked===true,on:false}]))}
 click(id){const o=this.#scene.objects.find(o=>o.id===id),st=this.#state.get(id);if(!o||!st.visible||st.locked)throw Error('interaction forbidden');for(const a of o.actions){const t=this.#state.get(a.target);if(a.type==='reveal')t.visible=true;if(a.type==='toggle')t.on=!t.on;if(a.type==='unlock')t.locked=false}this.#events.push({sequence:this.#events.length+1,type:'click',object:id});return this.view()}
 view(){return structuredClone([...this.#state].map(([id,s])=>({id,...s})))}
 events(){return structuredClone(this.#events)}
}