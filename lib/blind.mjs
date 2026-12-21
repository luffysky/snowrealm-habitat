export const blindPool=[
 {id:"sticker-pack",name:"限定貼紙包",rarity:"common",weight:55},
 {id:"card-dynamic",name:"動態卡兌換權益",rarity:"common",weight:25},
 {id:"decor",name:"空間家具裝飾",rarity:"rare",weight:12},
 {id:"pet-skin",name:"寵物外觀",rarity:"rare",weight:5},
 {id:"hidden-scene",name:"隱藏款場景",rarity:"hidden",weight:3}];
export function drawBlind(rand=Math.random,pity=0){
 if(pity>=9)return blindPool.find(x=>x.rarity!=="common");
 let r=rand()*100;for(const x of blindPool){if((r-=x.weight)<0)return x}return blindPool[0];
}
