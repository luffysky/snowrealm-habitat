// Env 值貼入時可能斷行/夾空白（曾造成 Google client_id 含 %0A → 401 invalid_client）。
// 憑證/URL/ID 類值移除所有空白字元；顯示字串只 trim 並把換行壓成空白。
export function cleanEnv(name:string):string|undefined{
 const v=process.env[name]; if(v===undefined)return undefined;
 const cleaned=v.replace(/\s+/g,""); return cleaned||undefined;
}
export function cleanEnvText(name:string):string|undefined{
 const v=process.env[name]; if(v===undefined)return undefined;
 const cleaned=v.replace(/\s+/g," ").trim(); return cleaned||undefined;
}
