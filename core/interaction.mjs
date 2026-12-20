import {playTimeline,compileTimeline} from './timeline.mjs';
export class InteractionController {
 constructor(runtime,tracks={},handlers={},clock=globalThis){this.runtime=runtime;this.tracks=Object.fromEntries(Object.entries(tracks).map(([id,events])=>[id,compileTimeline(events)]));this.handlers=handlers;this.clock=clock;this.pending=new Map()}
 click(id){const state=this.runtime.click(id);this.pending.get(id)?.();this.pending.set(id,playTimeline(this.tracks[id]??[],this.handlers,this.clock));return state}
 cancel(){for(const stop of this.pending.values())stop();this.pending.clear()}
}
