"use client";
import { ArrowDown, ArrowUp, Gamepad2, Plus, Trash2 } from "lucide-react";
import {
  interactionCatalog, defaultStep, presetPlan, normalizePlan, MAX_STEPS,
  type InteractionPlan, type InteractionStep,
} from "@/lib/interactions";
import { officialBackgrounds, stickerCatalog } from "@/lib/design";

/** 買家編排互動環節：新增/刪除/排序、每關自訂文案與參數。
 *  右側即時預覽可實際玩（Experience 內建播放器）。 */

const ORNAMENT_CHOICES: Record<string, { id: string; name: string }[]> = {
  christmas: [
    { id: "star", name: "星星" }, { id: "bell", name: "鈴鐺" },
    { id: "candy-cane", name: "拐杖糖" }, { id: "gift", name: "禮物" },
    { id: "snowflake", name: "雪花" }, { id: "heart", name: "愛心" },
    { id: "ribbon", name: "緞帶" }, { id: "wreath", name: "花圈" },
  ],
  "new-year": [
    { id: "couplets", name: "春聯" }, { id: "lantern", name: "燈籠" },
    { id: "fu", name: "福字" }, { id: "ingot", name: "元寶" },
    { id: "oranges", name: "橘子" }, { id: "firecrackers", name: "鞭炮" },
    { id: "auspicious-cloud", name: "祥雲" }, { id: "plum-blossom", name: "梅花" },
  ],
};
const SNOWMAN_CHOICES = [
  { id: "eyes", name: "眼睛" }, { id: "nose", name: "紅蘿蔔鼻子" },
  { id: "scarf", name: "圍巾" }, { id: "hat", name: "帽子" }, { id: "arms", name: "樹枝手臂" },
];

async function compressImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 720 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

export default function InteractionDesigner({ plan, setPlan, occasion }: {
  plan: InteractionPlan;
  setPlan: (p: InteractionPlan) => void;
  occasion: "christmas" | "new-year";
}) {
  const ny = occasion === "new-year";
  const update = (steps: InteractionStep[], patch?: Partial<InteractionPlan>) =>
    setPlan(normalizePlan({ ...plan, ...patch, steps }));
  const patchStep = (uid: string, patch: Partial<InteractionStep>) =>
    update(plan.steps.map((s) => (s.uid === uid ? { ...s, ...patch } : s)));
  const move = (i: number, dir: -1 | 1) => {
    const steps = [...plan.steps];
    const j = i + dir;
    if (j < 0 || j >= steps.length) return;
    [steps[i], steps[j]] = [steps[j], steps[i]];
    update(steps);
  };

  return (
    <fieldset className="mode-box interaction-designer">
      <legend><Gamepad2 size={16} /> 互動環節設計（真互動，不是動畫）</legend>
      <p className="privacy-note">
        編排收件人開啟賀卡前要完成的互動：裝飾{ny ? "春聯燈籠" : "聖誕樹"}、堆雪人、刮刮卡、問答、小遊戲……
        依序完成才揭曉最終祝福。右側預覽可以直接玩。最多 {MAX_STEPS} 關。
      </p>
      <div className="preset-row">
        <button type="button" className="chip" onClick={() => setPlan(presetPlan(occasion))}>
          一鍵{ny ? "過年" : "聖誕"}三關範例
        </button>
        <button type="button" className="chip" onClick={() => setPlan({ steps: [], allowSkip: false, sound: true })}>
          清空（不設互動）
        </button>
      </div>

      {plan.steps.map((step, i) => {
        const meta = interactionCatalog.find((c) => c.id === step.type);
        return (
          <div key={step.uid} className="ip-step-editor">
            <div className="ip-step-head">
              <strong>第 {i + 1} 關 · {meta?.name}</strong>
              <span className="preset-row">
                <button type="button" className="btn ghost small" aria-label="上移" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
                <button type="button" className="btn ghost small" aria-label="下移" disabled={i === plan.steps.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
                <button type="button" className="btn ghost small danger" aria-label="刪除這一關"
                  onClick={() => update(plan.steps.filter((s) => s.uid !== step.uid))}><Trash2 size={14} /></button>
              </span>
            </div>
            <label>關卡標題
              <input value={step.title} maxLength={60} onChange={(e) => patchStep(step.uid, { title: e.target.value })} />
            </label>
            <label>提示文字
              <input value={step.hint} maxLength={120} onChange={(e) => patchStep(step.uid, { hint: e.target.value })} />
            </label>
            <label>完成揭曉文字
              <textarea value={step.reveal} maxLength={300} rows={2}
                onChange={(e) => patchStep(step.uid, { reveal: e.target.value })} />
            </label>

            {(step.type === "light-up" || step.type === "gift-box" || step.type === "shake" || step.type === "snowman") && (
              <label>{step.type === "light-up" ? "要點亮幾顆燈" : step.type === "gift-box" ? "要點幾下拆開" : step.type === "snowman" ? "滾雪球要連點幾下" : "集氣目標次數"}（{step.count}）
                <input type="range" min={step.type === "light-up" ? 4 : 3} max={step.type === "light-up" ? 8 : 20}
                  value={step.count} onChange={(e) => patchStep(step.uid, { count: Number(e.target.value) })} />
              </label>
            )}
            {step.type === "decorate" && (
              <>
                <label>要掛滿幾件才完成（{step.count}）
                  <input type="range" min={2} max={12} value={step.count}
                    onChange={(e) => patchStep(step.uid, { count: Number(e.target.value) })} />
                </label>
                <div className="qr-field"><span>可用裝飾種類</span>
                  <div className="preset-row">
                    {ORNAMENT_CHOICES[occasion].map((o) => {
                      const active = (step.ornaments || []).includes(o.id);
                      return (
                        <button key={o.id} type="button" className={`chip${active ? " active" : ""}`}
                          onClick={() => patchStep(step.uid, {
                            ornaments: active
                              ? (step.ornaments || []).filter((x) => x !== o.id)
                              : [...(step.ornaments || []), o.id],
                          })}>{o.name}</button>
                      );
                    })}
                  </div>
                </div>
                {!ny && (
                  <label className="check-row">
                    <input type="checkbox" checked={step.requireTopStar}
                      onChange={(e) => patchStep(step.uid, { requireTopStar: e.target.checked })} />
                    必須把星星放到樹頂才算完成
                  </label>
                )}
              </>
            )}
            {step.type === "snowman" && (
              <div className="qr-field"><span>雪人配件（收件人依序裝上）</span>
                <div className="preset-row">
                  {SNOWMAN_CHOICES.map((o) => {
                    const active = (step.ornaments || []).includes(o.id);
                    return (
                      <button key={o.id} type="button" className={`chip${active ? " active" : ""}`}
                        onClick={() => patchStep(step.uid, {
                          ornaments: active
                            ? (step.ornaments || []).filter((x) => x !== o.id)
                            : [...(step.ornaments || []), o.id],
                        })}>{o.name}</button>
                    );
                  })}
                </div>
              </div>
            )}
            {step.type === "quiz" && (
              <>
                <label>問題
                  <input value={step.question} maxLength={200}
                    onChange={(e) => patchStep(step.uid, { question: e.target.value })} />
                </label>
                <label>正確答案（收件人輸入比對，忽略標點空白）
                  <input value={step.answer} maxLength={100} placeholder="必填，不然永遠答不對"
                    onChange={(e) => patchStep(step.uid, { answer: e.target.value })} />
                </label>
                {!step.answer.trim() && <p className="error">問答關還沒填答案，收件人會卡關。</p>}
              </>
            )}
            {step.type === "three-doors" && [0, 1, 2].map((d) => (
              <label key={d}>第 {["一", "二", "三"][d]} 扇門後的文字
                <input value={step.doors[d]} maxLength={200}
                  onChange={(e) => patchStep(step.uid, {
                    doors: step.doors.map((v, j) => (j === d ? e.target.value : v)),
                  })} />
              </label>
            ))}
            {step.type === "find-hidden" && (
              <div className="qr-field"><span>點一下場景，設定藏寶位置</span>
                <div className="ip-target-picker" role="button" aria-label="設定藏寶位置"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    patchStep(step.uid, {
                      targetX: Math.round(((e.clientX - r.left) / r.width) * 100),
                      targetY: Math.round(((e.clientY - r.top) / r.height) * 100),
                    });
                  }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={step.image || officialBackgrounds[0].src} alt="" />
                  <span className="ip-target-dot" style={{ left: `${step.targetX}%`, top: `${step.targetY}%` }} />
                </div>
              </div>
            )}
            {step.type === "puzzle" && (
              <label>拼圖難度
                <select value={step.count >= 3 ? 3 : 2}
                  onChange={(e) => patchStep(step.uid, { count: Number(e.target.value) })}>
                  <option value={2}>2 × 2 簡單</option>
                  <option value={3}>3 × 3 進階</option>
                </select>
              </label>
            )}
            {(step.type === "catch-gifts" || step.type === "tap-stars" || step.type === "memory-match") && (
              <>
                <label>{step.type === "memory-match" ? "配對組數" : "過關分數"}（{step.count}）
                  <input type="range" min={3} max={step.type === "memory-match" ? 6 : 20} value={step.count}
                    onChange={(e) => patchStep(step.uid, { count: Number(e.target.value) })} />
                </label>
                {step.type !== "memory-match" && (
                  <label>時間限制（秒，{step.timeLimit}）
                    <input type="range" min={10} max={60} step={5} value={step.timeLimit}
                      onChange={(e) => patchStep(step.uid, { timeLimit: Number(e.target.value) })} />
                  </label>
                )}
                <label className="check-row">
                  <input type="checkbox" checked={step.retryAllowed}
                    onChange={(e) => patchStep(step.uid, { retryAllowed: e.target.checked })} />
                  失敗可以重試（關閉則失敗直接看祝福）
                </label>
              </>
            )}
            <label>這一關的照片／場景圖（選填，揭曉或場景使用）
              <span className="preset-row">
                <select value={step.image && !step.image.startsWith("data:") ? step.image : ""}
                  onChange={(e) => patchStep(step.uid, { image: e.target.value || null })}>
                  <option value="">用商品圖</option>
                  {officialBackgrounds.map((b) => <option key={b.src} value={b.src}>{b.name}</option>)}
                </select>
                <input type="file" accept="image/*" aria-label="上傳這一關的照片"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) patchStep(step.uid, { image: await compressImage(f) });
                  }} />
                {step.image?.startsWith("data:") && <small>已上傳自訂照片</small>}
              </span>
            </label>
          </div>
        );
      })}

      {plan.steps.length < MAX_STEPS && (
        <div className="qr-field"><span><Plus size={14} /> 新增一關（{plan.steps.length} / {MAX_STEPS}）</span>
          <div className="preset-row">
            {interactionCatalog.map((c) => (
              <button key={c.id} type="button" className="chip" title={c.desc}
                onClick={() => update([...plan.steps, defaultStep(c.id, occasion)])}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="check-row">
        <input type="checkbox" checked={plan.allowSkip}
          onChange={(e) => update(plan.steps, { allowSkip: e.target.checked })} />
        允許收件人放棄闖關、直接看祝福（關閉則必須完成每一關）
      </label>
      <label className="check-row">
        <input type="checkbox" checked={plan.sound}
          onChange={(e) => update(plan.steps, { sound: e.target.checked })} />
        過關音效
      </label>
      <p className="privacy-note">
        目前 {plan.steps.length} 關。環節設定會加密存進禮物資料，收件人與收藏看到的都一樣；
        貼紙種類參考：{stickerCatalog.length} 款裝飾可用。
      </p>
    </fieldset>
  );
}
