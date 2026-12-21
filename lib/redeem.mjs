const CH="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeCode(tier="interactive",rand=Math.random){const p={dynamic:"DYN",interactive:"INT",world:"WLD",pass:"PAS",blind:"BLD"}[tier]||"INT";let s="";for(let i=0;i<12;i++)s+=CH[Math.floor(rand()*CH.length)];const body=p+"-"+s.slice(0,4)+"-"+s.slice(4,8)+"-"+s.slice(8,12);return body+"-"+checksum(body)}
export function checksum(body){let h=0;for(const c of body)h=(h*31+c.charCodeAt(0))%997;return String(h).padStart(3,"0")}
export function validCodeFormat(code){const m=/^(DYN|INT|WLD|PAS|BLD)-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-(\d{3})$/.exec((code||"").trim().toUpperCase());return !!m&&checksum(code.trim().toUpperCase().slice(0,-4))===m[2]}
export const tierOfCode=(code)=>({DYN:"dynamic",INT:"interactive",WLD:"world",PAS:"pass",BLD:"blind"})[(code||"").slice(0,3)]||null;
