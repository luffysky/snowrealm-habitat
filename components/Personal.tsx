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
      <div className="habitat-room">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/habitat-room.webp" alt="私人寄居所房間" />
        <div className="habitat-room-note">
          <Home size={18} /> 你的房間 · 已收藏 {list.length} 份禮物
        </div>
      </div>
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
