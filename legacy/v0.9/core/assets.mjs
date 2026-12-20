import {validateAssetKey} from './storage.mjs';
const idPattern=/^[a-z][a-z0-9_-]{0,63}$/;
const validId=id=>typeof id==='string'&&idPattern.test(id);
export class AssetRegistry {
 #records=new Map();
 register(asset){const a=structuredClone(asset);if(!a||!validId(a.id)||!Number.isInteger(a.version)||a.version<1||!['image','audio','atlas','video'].includes(a.kind)||typeof a.license!=='string'||!a.license.trim())throw Error('invalid asset');validateAssetKey(a.path);const key=a.id+':'+a.version;if(this.#records.has(key))throw Error('immutable version');this.#records.set(key,a);return structuredClone(a)}
 get(id,version){if(!validId(id)||!Number.isInteger(version)||version<1)throw Error('invalid asset reference');const a=this.#records.get(id+':'+version);if(!a)throw Error('unknown asset');return structuredClone(a)}
 list(){return structuredClone([...this.#records.values()])}
}
export function assetUrl(asset,base='/web/'){return base.replace(/\/$/,'')+'/'+validateAssetKey(asset?.path)}
