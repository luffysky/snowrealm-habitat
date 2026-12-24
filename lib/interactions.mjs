// 互動環節設計器：買家編排收件人要完成的真互動（不是動畫播放）。
// 環節設定存入 design.interactions，隨加密 payload / 收藏 / 草稿一起走。

export const MAX_STEPS = 5;

export const interactionCatalog = [
  { id: "light-up", name: "點亮燈飾", desc: "逐顆點亮聖誕樹／燈籠的燈" },
  { id: "gift-box", name: "開禮物盒", desc: "連點禮物盒，拆開揭曉" },
  { id: "scratch", name: "刮刮卡", desc: "用手指刮開塗層看祝福" },
  { id: "find-hidden", name: "找隱藏寶物", desc: "在場景裡點出藏起來的星星／福字" },
  { id: "three-doors", name: "三扇門選一扇", desc: "選一扇門，每扇門後一句話" },
  { id: "decorate", name: "拖放裝飾", desc: "把裝飾拖到聖誕樹／門上" },
  { id: "quiz", name: "問答解鎖", desc: "答對買家自訂的問題才過關" },
  { id: "shake", name: "搖雪球集氣", desc: "搖手機或連點集滿能量" },
  { id: "blow-candle", name: "吹蠟燭", desc: "對麥克風吹氣或按住按鈕吹熄" },
  { id: "puzzle", name: "拼圖還原", desc: "點選交換碎片，拼回完整畫面" },
  { id: "snowman", name: "堆雪人", desc: "滾雪球、疊身體與頭、裝上配件" },
  { id: "catch-gifts", name: "小遊戲：接禮物", desc: "左右移動接掉落禮物，避開雪球" },
  { id: "tap-stars", name: "小遊戲：點星星", desc: "限時點中出現的星星計分" },
  { id: "memory-match", name: "小遊戲：記憶翻牌", desc: "翻牌配對節慶圖案" },
];

const uid = () => Math.random().toString(36).slice(2, 9);

export function defaultStep(type, occasion = "christmas") {
  const ny = occasion === "new-year";
  const base = {
    uid: uid(), type, title: "", hint: "", reveal: "",
    image: null, count: 3, question: "", answer: "",
    doors: ["", "", ""], targetX: 68, targetY: 34, ornaments: null, requireTopStar: false, timeLimit: 30, retryAllowed: true,
  };
  const presets = {
    "light-up": { title: ny ? "點亮燈籠" : "點亮聖誕樹", hint: "把每一顆燈都點亮", reveal: ny ? "燈火亮起來了，新年快樂！" : "整棵樹亮起來了，聖誕快樂！", count: 6 },
    "gift-box": { title: "拆開禮物盒", hint: "連點禮物盒把它拆開", reveal: "這份心意，送給你。" },
    "scratch": { title: "刮開看看", hint: "用手指刮開塗層", reveal: ny ? "福氣滿滿，好運一整年！" : "你是我今年最想感謝的人。" },
    "find-hidden": { title: ny ? "找出藏起來的福字" : "找出藏起來的星星", hint: "點一點畫面，越接近會越熱", reveal: ny ? "找到了！福氣被你找到了。" : "找到了！你就是那顆星。" },
    "three-doors": {
      title: "選一扇門", hint: "直覺選一扇，門後有話對你說", reveal: "",
      doors: ["願你今年的努力都被溫柔接住。", "願想見的人剛好也在想你。", "願明年的你更喜歡自己的生活。"],
    },
    "decorate": { title: ny ? "貼春聯、掛燈籠" : "裝飾聖誕樹", hint: ny ? "把春聯、燈籠、福字拖到門上佈置" : "從裝飾盤把彩球、星星、鈴鐺拖到樹上", reveal: ny ? "佈置好了，年味十足！" : "整棵樹亮起來了，聖誕快樂！", count: 6, ornaments: ny ? ["couplets", "lantern", "fu", "ingot", "oranges"] : ["star", "bell", "candy-cane", "gift", "snowflake"], requireTopStar: !ny },
    "quiz": { title: "回答一個問題", hint: "答對才能繼續", reveal: "答對了！果然最懂我。", question: "我們第一次見面是在哪裡？", answer: "" },
    "shake": { title: ny ? "搖一搖集福氣" : "搖一搖雪球", hint: "搖手機，或快速連點集滿能量", reveal: "能量集滿，祝福送到！", count: 15 },
    "blow-candle": { title: "吹熄蠟燭許願", hint: "對麥克風吹氣，或按住按鈕不放", reveal: "願望會實現的。" },
    "puzzle": { title: "拼回完整畫面", hint: "點兩塊碎片交換位置", reveal: "拼好了！完整的回憶回來了。", count: 3 },
    "snowman": { title: "堆一個雪人", hint: "連點滾大雪球，再依序疊上身體、頭與配件", reveal: "雪人活起來了！它有話想對你說。", count: 8, ornaments: ["eyes", "nose", "scarf", "hat", "arms"] },
    "catch-gifts": { title: ny ? "接住掉落的紅包" : "接住掉落的禮物", hint: "左右滑動移動籃子，接住禮物、避開雪球", reveal: "接住了！好運全接住。", count: 8, timeLimit: 30 },
    "tap-stars": { title: ny ? "點亮福星" : "點星星", hint: "限時點中出現的星星", reveal: "手速驚人，星星都被你點亮了！", count: 10, timeLimit: 20 },
    "memory-match": { title: "記憶翻牌配對", hint: "翻開兩張一樣的圖案配對", reveal: "記性真好，全部配對成功！", count: 4, timeLimit: 0 },
  };
  return { ...base, ...(presets[type] || {}) };
}

export function presetPlan(occasion = "christmas") {
  const types = occasion === "new-year"
    ? ["light-up", "scratch", "quiz"]
    : ["light-up", "find-hidden", "gift-box"];
  return { steps: types.map((t) => defaultStep(t, occasion)), allowSkip: false, sound: true };
}

export function emptyPlan() {
  return { steps: [], allowSkip: false, sound: true };
}

/** 正規化買家編排：只留合法環節、最多 MAX_STEPS、欄位截長。 */
export function normalizePlan(plan) {
  if (!plan || !Array.isArray(plan.steps)) return emptyPlan();
  const valid = new Set(interactionCatalog.map((c) => c.id));
  const steps = plan.steps
    .filter((s) => s && valid.has(s.type))
    .slice(0, MAX_STEPS)
    .map((s) => ({
      uid: String(s.uid || uid()),
      type: s.type,
      title: String(s.title || "").slice(0, 60),
      hint: String(s.hint || "").slice(0, 120),
      reveal: String(s.reveal || "").slice(0, 300),
      image: typeof s.image === "string" && s.image.length < 400000 ? s.image : null,
      count: Math.max(1, Math.min(30, Number(s.count) || 3)),
      question: String(s.question || "").slice(0, 200),
      answer: String(s.answer || "").slice(0, 100),
      doors: [0, 1, 2].map((i) => String(s.doors?.[i] || "").slice(0, 200)),
      ornaments: Array.isArray(s.ornaments) ? s.ornaments.filter((o) => typeof o === "string").slice(0, 8) : null,
      requireTopStar: Boolean(s.requireTopStar),
      timeLimit: Math.max(0, Math.min(120, Number(s.timeLimit) || 0)),
      retryAllowed: s.retryAllowed !== false,
      targetX: Math.max(5, Math.min(95, Number(s.targetX) || 68)),
      targetY: Math.max(5, Math.min(95, Number(s.targetY) || 34)),
    }));
  return { steps, allowSkip: Boolean(plan.allowSkip), sound: plan.sound !== false };
}

/** 問答比對：忽略大小寫、空白與標點。 */
export function answerMatches(input, answer) {
  const norm = (s) => String(s || "").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
  const a = norm(answer);
  return a.length > 0 && norm(input) === a;
}

/** 找隱藏寶物：距離分級回饋（distPct = 距離佔舞台寬度的百分比，實際像素距離換算）。
 * 命中半徑放寬到 17%（手機約 60px，手指點得到）；hot/warm 搭配方向提示，不誤導。 */
export function findFeedback(distPct) {
  if (distPct <= 17) return "found";
  if (distPct <= 23) return "hot";
  if (distPct <= 38) return "warm";
  return "cold";
}

/** 找隱藏寶物：從點擊位置指向藏寶處的方向提示（dx/dy 為目標減點擊，單位 %）。 */
export function findDirection(dx, dy) {
  const horiz = dx > 8 ? "右" : dx < -8 ? "左" : "";
  const vert = dy > 8 ? "下" : dy < -8 ? "上" : "";
  if (horiz && vert) return `往${horiz}${vert}找`;
  if (horiz) return `往${horiz}邊找`;
  if (vert) return `往${vert}面找`;
  return "就在這附近";
}
