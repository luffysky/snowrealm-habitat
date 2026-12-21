export interface Festival { slug: string; name: string; dateLabel: string; blurb: string; effect: string; ribbon: string; cards: { slug: string; name: string; tagline: string }[] }
export const festivals: Festival[] = [
 {slug:"birthday",name:"生日",dateLabel:"屬於他的那一天",blurb:"蛋糕、氣球與貓，把生日過成一個小世界。",effect:"confetti",ribbon:"#b98a3e",cards:[{slug:"birthday-cake",name:"糯米貓的生日蛋糕",tagline:"蠟燭點好了，願望留給你許。"},{slug:"birthday-garden",name:"花園生日野餐",tagline:"陽光、花和禮物，都到齊了。"}]},
 {slug:"valentine",name:"情人節",dateLabel:"2 月 14 日 · 每月 14 日也能送",blurb:"櫻花與熱氣球，把心意送到雲端。",effect:"petals",ribbon:"#8e2438",cards:[{slug:"valentine-blossom",name:"櫻花下的情書",tagline:"花瓣落下的速度，剛好夠說完想你。"},{slug:"valentine-balloon",name:"愛心熱氣球",tagline:"載著祝福，飛過雪夜村莊。"}]},
 {slug:"mothers-day",name:"母親節",dateLabel:"5 月第二個星期日",blurb:"一杯茶、一束花，謝謝媽媽的每一天。",effect:"petals",ribbon:"#a3542f",cards:[{slug:"mothers-tea",name:"窗邊的康乃馨茶",tagline:"媽媽，坐下來喝杯茶吧。"},{slug:"mothers-garden",name:"牡丹花園小徑",tagline:"花開得正好，像妳的笑。"}]},
 {slug:"fathers-day",name:"父親節",dateLabel:"8 月 8 日",blurb:"工具箱與湖畔夕陽，爸爸的沉默都懂。",effect:"gold-dust",ribbon:"#24443a",cards:[{slug:"fathers-workshop",name:"爸爸的工作檯",tagline:"每一件工具，都修好過我們的生活。"},{slug:"fathers-lake",name:"湖畔釣魚的夕陽",tagline:"陪你坐一下午，什麼都不用說。"}]},
 {slug:"wedding-anniversary",name:"結婚紀念日",dateLabel:"牽手的那一天起",blurb:"舞池與相簿，年年都是新婚。",effect:"bokeh",ribbon:"#b98a3e",cards:[{slug:"wedding-dance",name:"燭光舞池",tagline:"再跳一次，第一支舞。"},{slug:"wedding-album",name:"我們的相簿",tagline:"每一頁，都是你。"}]},
 {slug:"graduation",name:"畢業",dateLabel:"鳳凰花開時",blurb:"學士帽飛向天空，下一站是世界。",effect:"confetti",ribbon:"#24443a",cards:[{slug:"graduation-caps",name:"學士帽飛向天空",tagline:"畢業快樂，世界在等你。"},{slug:"graduation-cat",name:"櫻花樹下的畢業貓",tagline:"帶著祝福，走向下一站。"}]},
 {slug:"thanks",name:"感謝",dateLabel:"想說謝謝的任何一天",blurb:"花束與茶會，把謝謝說得好看。",effect:"petals",ribbon:"#b98a3e",cards:[{slug:"thanks-bouquet",name:"門口的花束",tagline:"謝謝你，一直都在。"},{slug:"thanks-tea",name:"感謝茶會",tagline:"這杯茶，敬你的好。"}]},
 {slug:"apology",name:"道歉",dateLabel:"和好之前",blurb:"小貓捧花、雨後橋上，先說對不起。",effect:"rain",ribbon:"#5b7a8c",cards:[{slug:"apology-cat",name:"捧花道歉的小貓",tagline:"對不起，我知道錯了。"},{slug:"apology-bridge",name:"雨後橋上的和好",tagline:"雨停了，我們和好吧。"}]},
 {slug:"confession",name:"告白",dateLabel:"心跳加速的那天",blurb:"陽台星空與摩天輪，勇敢說出口。",effect:"stars",ribbon:"#8e2438",cards:[{slug:"confession-balcony",name:"星空陽台的告白",tagline:"這封信，只寫給你。"},{slug:"confession-ferris",name:"摩天輪上的心意",tagline:"升到最高點時，說給你聽。"}]},
 {slug:"anniversary",name:"週年紀念",dateLabel:"在一起的每一年",blurb:"樹屋燈串與花田列車，紀念我們。",effect:"fairy-lights",ribbon:"#b98a3e",cards:[{slug:"anniversary-treehouse",name:"樹屋的燈串",tagline:"又一年，燈還亮著。"},{slug:"anniversary-train",name:"花田列車之旅",tagline:"下一站，還是你。"}]},
 {slug:"new-year-day",name:"元旦",dateLabel:"1 月 1 日",blurb:"日出與新計畫，新年第一份祝福。",effect:"fireworks",ribbon:"#24443a",cards:[{slug:"newyear-sunrise",name:"屋簷上的元旦日出",tagline:"新年快樂，第一道光給你。"},{slug:"newyear-desk",name:"新年書桌與希望盆栽",tagline:"今年的計畫，從這裡開始。"}]},
 {slug:"mid-autumn",name:"中秋節",dateLabel:"農曆八月十五",blurb:"月兔、桂花與庭院燈籠，月圓人圓。",effect:"stars",ribbon:"#b98a3e",cards:[{slug:"midautumn-rabbit",name:"月兔與桂花樹",tagline:"月亮圓了，想你了。"},{slug:"midautumn-courtyard",name:"庭院賞月",tagline:"柚子剝好了，月亮也升起來了。"}]},
 {slug:"dragon-boat",name:"端午節",dateLabel:"農曆五月初五",blurb:"龍舟競渡、河畔香包，粽香傳情。",effect:"confetti",ribbon:"#2e6b4f",cards:[{slug:"dragonboat-race",name:"龍舟競渡",tagline:"鑼鼓響起，好運衝向你。"},{slug:"dragonboat-riverside",name:"河畔粽香野餐",tagline:"柳樹下，粽子還熱著。"}]},
 {slug:"halloween",name:"萬聖節",dateLabel:"10 月 31 日",blurb:"可愛南瓜屋與化裝舞會，不嚇人只療癒。",effect:"stars",ribbon:"#7a3b1e",cards:[{slug:"halloween-cottage",name:"南瓜小屋的貓",tagline:"不給糖，就搗蛋（輕輕的）。"},{slug:"halloween-ball",name:"南瓜化裝舞會",tagline:"今晚的舞會，你是主角。"}]},
 {slug:"childrens-day",name:"兒童節",dateLabel:"4 月 4 日",blurb:"旋轉木馬與紙飛機，童心不打烊。",effect:"confetti",ribbon:"#a3542f",cards:[{slug:"childrens-carousel",name:"旋轉木馬派對",tagline:"快樂要轉圈圈。"},{slug:"childrens-plane",name:"紙飛機大冒險",tagline:"飛向你想去的地方。"}]},
 {slug:"teachers-day",name:"教師節",dateLabel:"9 月 28 日",blurb:"教室陽光與花園長椅，謝謝老師。",effect:"gold-dust",ribbon:"#24443a",cards:[{slug:"teachers-classroom",name:"教室窗邊的花",tagline:"老師，謝謝您的每一天。"},{slug:"teachers-garden",name:"花園裡的謝師宴",tagline:"您種下的花，開了。"}]},
];
export const getFestival=(slug:string)=>festivals.find(f=>f.slug===slug);
export function nextOccurrence(kind:"monthly"|"yearly",month:number,day:number,from=new Date()):Date{
 const d=new Date(from.getFullYear(),from.getMonth(),from.getDate());
 if(kind==="monthly"){let c=new Date(d.getFullYear(),d.getMonth(),Math.min(day,28));if(c<d)c=new Date(d.getFullYear(),d.getMonth()+1,Math.min(day,28));return c;}
 let c=new Date(d.getFullYear(),month-1,day);if(c<d)c=new Date(d.getFullYear()+1,month-1,day);return c;
}
