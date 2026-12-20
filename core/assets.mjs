const idPattern=/^[a-z][a-z0-9_-]{0,63}$/;
export class AssetRegistry {
 #records=new Map();
 register(asset){const a=structuredClone(asset);if(!idPattern.test(a.id)||!Number.isInteger(a.version)||a.version<1||!['image','audio','atlas','video'].includes(a.kind)||typeof a.path!=='string'||!/^assets\/[a-zA-Z0-9_./-]+$/.test(a.path)||a.path.split('/').includes('..')||typeof a.license!=='string'||!a.license.trim())throw Error('invalid asset');const key=a.id+':'+a.version;if(this.#records.has(key))throw Error('immutable version');this.#records.set(key,a);return structuredClone(a)}
 get(id,version){const a=this.#records.get(id+':'+version);if(!a)throw Error('unknown asset');return structuredClone(a)}
 list(){return structuredClone([...this.#records.values()])}
}
export function assetUrl(asset,base='/web/'){if(!/^assets\/[a-zA-Z0-9_./-]+$/.test(asset.path)||asset.path.split('/').includes('..'))throw Error('invalid path');return base.replace(/\/$/,'')+'/'+asset.path}
