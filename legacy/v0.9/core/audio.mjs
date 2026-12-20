export class AudioMixer {
 constructor(factory=()=>new AudioContext()){this.factory=factory;this.levels={music:.35,ambient:.45,effect:.7};this.active=new Map()}
 async unlock(){if(!this.ctx){this.ctx=this.factory();this.master=this.ctx.createGain();this.master.connect(this.ctx.destination);this.channels={};for(const [id,value] of Object.entries(this.levels)){const g=this.ctx.createGain();g.gain.value=value;g.connect(this.master);this.channels[id]=g}}await this.ctx.resume()}
 volume(channel,value){if(!Object.hasOwn(this.levels,channel)||!Number.isFinite(value)||value<0||value>1)throw Error('invalid volume');this.levels[channel]=value;if(this.channels)this.channels[channel].gain.value=value}
 mute(on){if(this.master)this.master.gain.value=on?0:1}
 play(id,buffer,channel='effect',loop=false){if(!this.ctx||!Object.hasOwn(this.levels,channel))throw Error('audio unavailable');this.stop(id);const source=this.ctx.createBufferSource();source.buffer=buffer;source.loop=loop;source.connect(this.channels[channel]);this.active.set(id,source);source.onended=()=>{if(this.active.get(id)===source)this.active.delete(id);source.disconnect()};source.start();return source}
 stop(id){const s=this.active.get(id);if(s){this.active.delete(id);s.stop()}}
 stopAll(){for(const id of this.active.keys())this.stop(id)}
 async load(url){if(!this.ctx)throw Error('audio locked');const r=await fetch(url);if(!r.ok)throw Error('audio fetch failed');return this.ctx.decodeAudioData(await r.arrayBuffer())}
}
