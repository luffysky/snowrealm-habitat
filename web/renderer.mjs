export async function mountScene(host){
 const P=globalThis.PIXI;if(!P)throw Error('renderer unavailable');
 const app=new P.Application();await app.init({width:960,height:600,background:0x172334,antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true});
 try {
 host.prepend(app.canvas);app.canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%';
 const bg=new P.Sprite(await P.Assets.load('./assets/cabin.webp'));bg.width=960;bg.height=600;app.stage.addChild(bg);
 const lights=new P.Graphics();for(const [x,y] of [[160,220],[200,280],[130,330],[220,380]])lights.circle(x,y,5).fill(0xffdf91);lights.alpha=0;app.stage.addChild(lights);
 const snow=new P.Graphics();app.stage.addChild(snow);const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const flakes=Array.from({length:70},()=>({x:300+Math.random()*240,y:70+Math.random()*210,r:1+Math.random()*2,v:.4+Math.random()}));
 if(!reduced)app.ticker.add(t=>{snow.clear();for(const f of flakes){f.y=70+(f.y-70+f.v*t.deltaTime)%210;snow.circle(f.x,f.y,f.r).fill({color:0xffffff,alpha:.65})}});
 return {setLit(on){lights.alpha=on?1:0},destroy(){app.destroy(true,{children:true})}};
 }catch(error){app.destroy(true,{children:true});throw error}
}
