"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, Gift, Home, User, Check } from "lucide-react";
import { loadCollection, removeFromCollection, loadProfile, saveProfile, type CollectedGift } from "@/lib/store";
import { getProduct } from "@/lib/products";
import { useLang } from "@/lib/i18n";
import MediaLibrary from "./MediaLibrary";
import { SentGifts } from "./Reply";

function useCollection() {
  const [list, setList] = useState<CollectedGift[]>([]);
  useEffect(() => { setList(loadCollection()); }, []);
  return { list, setList };
}

export function HabitatClient() {
  const { t } = useLang();
  const { list } = useCollection();
  return (
    <div className="page">
      <span className="eyebrow">SnowRealm Habitat</span>
      <h1>{t("myHabitat")}</h1>
      <p className="lede">這是你的私人數位空間。收到的賀卡與世界會陳列在這裡，節日過後也能隨時回來。</p>
      <ButlerCard count={list.length} />
      <p><Link className="btn gold" href="/panorama">進入 360 全景寄居所</Link></p>
      <DecorRoom count={list.length} />
      {list.length === 0 ? (
        <div className="empty-box">
          <Gift size={28} />
          <p>收藏架還是空的。收到禮物後按下「收藏進寄居所」，它就會住進這裡。</p>
          <Link className="btn gold" href="/collections/christmas">先去挑一份聖誕禮物</Link>
        </div>
      ) : (
        <div className="collection-grid">
          {list.map((g) => <CollectedCard key={g.id} gift={g} />)}
        </div>
      )}
      <p className="privacy-note">目前收藏保存在這台裝置。雲端帳號與跨裝置同步開放後，會提供搬移方式，不會遺失你的收藏。</p>
      <SentGifts />
      <MediaLibrary />
    </div>
  );
}

function CollectedCard({ gift, onRemove }: { gift: CollectedGift; onRemove?: (id: string) => void }) {
  const product = getProduct(gift.productSlug);
  if (!product) return null;
  return (
    <article className="collected-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={product.image} alt={product.name} />
      <div>
        <span className="eyebrow">{product.kindLabel}</span>
        <h3>{product.name}</h3>
        <p>給 {gift.recipient} · 來自 {gift.sender}</p>
        <p className="collected-msg">{gift.message}</p>
        <small>收藏於 {new Date(gift.collectedAt).toLocaleDateString("zh-TW")}</small>
        <div className="product-actions">
          <Link className="btn small" href={`/experience/${product.slug}`}>再次造訪</Link>
          {onRemove && (
            <button className="btn ghost small danger" onClick={() => onRemove(gift.id)}>
              <Trash2 size={15} /> 移除
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function CollectionClient() {
  const { list, setList } = useCollection();
  return (
    <div className="page">
      <span className="eyebrow">My Collection</span>
      <h1>我的收藏</h1>
      <p className="lede">所有收藏進萬物寄居所的禮物都在這裡，可以再次造訪或移除。</p>
      {list.length === 0 ? (
        <div className="empty-box">
          <Gift size={28} />
          <p>還沒有收藏。開啟一份禮物後，把它收藏起來吧。</p>
          <Link className="btn gold" href="/shop">去商城看看</Link>
        </div>
      ) : (
        <div className="collection-grid">
          {list.map((g) => (
            <CollectedCard key={g.id} gift={g} onRemove={(id) => setList(removeFromCollection(id))} />
          ))}
        </div>
      )}
      <SentGifts />
    </div>
  );
}

export function AccountClient() {
  const [profile, setProfile] = useState({ name: "", email: "" });
  const [saved, setSaved] = useState(false);
  const { list } = useCollection();
  useEffect(() => { setProfile(loadProfile()); }, []);
  return (
    <div className="page narrow">
      <span className="eyebrow">Account</span>
      <h1>會員中心</h1>
      <p className="lede">
        雲端帳號系統建置中，現在先用本機檔案管理你的寄居所：名字會用在客製禮物時帶入，
        收藏保存在這台裝置。我們不會假裝這已經是雲端帳號。
      </p>
      <form className="studio-form" onSubmit={(e) => { e.preventDefault(); saveProfile(profile); setSaved(true); }}>
        <label><User size={16} /> 顯示名字
          <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} maxLength={40} placeholder="你的名字" />
        </label>
        <label>Email（精品款開放通知用）
          <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} maxLength={120} placeholder="you@example.com" />
        </label>
        <button className="btn gold" type="submit">儲存本機檔案</button>
        {saved && <p className="success" role="status"><Check size={16} /> 已儲存。</p>}
      </form>
      <div className="account-stats">
        <div><strong>{list.length}</strong><span>已收藏禮物</span></div>
        <div><strong>1</strong><span>私人寄居所</span></div>
        <div><strong>建置中</strong><span>雲端帳號同步</span></div>
      </div>
      <div className="product-actions">
        <Link className="btn" href="/habitat">我的寄居所</Link>
        <Link className="btn ghost" href="/collection">我的收藏</Link>
      </div>
    </div>
  );
}

const DECOR_CATALOG: { type: string; name: string }[] = [
  { type: "tree", name: "聖誕樹" }, { type: "gift", name: "禮物盒" },
  { type: "nuomi-cat", name: "糯米貓寵物" }, { type: "candle", name: "蠟燭" },
  { type: "lantern", name: "燈籠" }, { type: "lamb", name: "羊吉祥物" },
  { type: "fu", name: "福字" }, { type: "ingot", name: "元寶" },
  { type: "snowman", name: "雪人" }, { type: "wreath", name: "花圈" },
];
function DecorRoom({ count }: { count: number }) {
  const [owned, setOwned] = useState<string[]>([]);
  const [placed, setPlaced] = useState<{ type: string; x: number; y: number }[]>([]);
  useEffect(() => {
    try {
      setOwned(JSON.parse(localStorage.getItem("habitat-decor-owned") || "[]"));
      setPlaced(JSON.parse(localStorage.getItem("habitat-decor-placed") || "[]"));
    } catch { /* ignore */ }
  }, []);
  const save = (next: typeof placed) => {
    setPlaced(next);
    localStorage.setItem("habitat-decor-placed", JSON.stringify(next));
  };
  const drag = (idx: number) => (e: React.PointerEvent) => {
    const room = (e.currentTarget as HTMLElement).parentElement!.getBoundingClientRect();
    const move = (ev: PointerEvent) => {
      const x = Math.min(92, Math.max(2, ((ev.clientX - room.left) / room.width) * 100));
      const y = Math.min(88, Math.max(4, ((ev.clientY - room.top) / room.height) * 100));
      setPlaced((prev) => prev.map((p, i) => (i === idx ? { ...p, x, y } : p)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setPlaced((prev) => { localStorage.setItem("habitat-decor-placed", JSON.stringify(prev)); return prev; });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <div>
      <div className="habitat-room">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/habitat-room.webp" alt="私人寄居所房間" />
        {placed.map((p, i) => (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img key={i} src={`/assets/stickers/${p.type}.png`} alt="" className="decor-item"
            style={{ left: `${p.x}%`, top: `${p.y}%` }} onPointerDown={drag(i)}
            onDoubleClick={() => save(placed.filter((_, j) => j !== i))} />
        ))}
        <div className="habitat-room-note">
          <Home size={18} /> 你的房間 · 已收藏 {count} 份禮物
        </div>
      </div>
      <h3>專屬空間裝飾 <span className="paid-badge">付費功能・聖誕首發免費體驗</span></h3>
      {owned.length === 0 ? (
        <p className="privacy-note">收到附裝飾包的沉浸禮物後，家具／寵物／季節裝飾會出現在這裡，點選放進房間、拖曳調整位置、雙擊移除。</p>
      ) : (
        <div className="decor-palette">
          {DECOR_CATALOG.filter((d) => owned.includes(d.type)).map((d) => (
            <button key={d.type} type="button" title={`放上${d.name}`}
              onClick={() => save([...placed, { type: d.type, x: 20 + Math.random() * 55, y: 55 + Math.random() * 25 }])}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/assets/stickers/${d.type}.png`} alt={d.name} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ButlerCard({ count }: { count: number }) {
  const now = new Date();
  const christmas = new Date(now.getFullYear(), 11, 25);
  const days = Math.ceil((christmas.getTime() - now.getTime()) / 86400000);
  const tip = days >= 0 && days <= 30
    ? `距離聖誕節還有 ${days} 天，現在做卡剛剛好，排程寄送可以準時送達。`
    : "過年紅包世界已開放提前體驗，羊年吉祥物在等你。";
  return (
    <div className="butler-card">
      <strong>寄居所管家</strong>
      <p>{tip}</p>
      <p>{count > 0 ? `你的收藏架上有 ${count} 份禮物，每一份都是一個可以回去的世界。` : "收藏架還是空的，第一份禮物會讓這裡開始有故事。"}</p>
      <Link className="btn gold small" href="/shop">去挑一份禮物</Link>
    </div>
  );
}
