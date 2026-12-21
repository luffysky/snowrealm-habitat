import Link from"next/link";import{SectionTitle}from"@/components/ui";
export default function Page(){return <div className="page wide"><SectionTitle eyebrow="Christmas Events" title="聖誕活動" sub="活動期間 2026-12-21 至 2026-12-31，獎品為自家兌換碼與虛擬裝飾，不收費。"/>
<div className="festival-grid">
<article className="tool-card"><h2>裝飾聖誕樹挑戰</h2><p>做一張加了「裝飾聖誕樹」環節的互動卡送朋友，對方裝飾完成回送，截圖發 Threads 標記阿雪加班中，抽沉浸世界兌換碼。得獎名單於活動結束後公布，兌換碼私訊寄送。</p><Link className="btn gold" href="/studio/christmas-cabin-world">開始做卡</Link></article>
<article className="tool-card"><h2>收集冊集卡</h2><p>聖誕 14 款收集滿 7 款解鎖限定貼紙徽章，滿 14 款解鎖空間裝飾徽章，在收集冊圖鑑查看進度。</p><Link className="btn gold" href="/collection-book">看收集冊</Link></article>
<article className="tool-card"><h2>情侶每月 14 號</h2><p>開啟週期排程，每月 14 號提醒送卡；連續三個月送卡，解鎖情侶套組試用徽章。</p><Link className="btn gold" href="/festivals">設定排程</Link></article>
<article className="tool-card"><h2>每日盲盒</h2><p>每天免費一抽，做卡送人再多一抽，十連保底稀有。</p><Link className="btn gold" href="/blind-box">去抽盲盒</Link></article>
</div><p className="privacy-note">宣傳文案已備妥，未經核准不自行發布。活動獎品為虛擬權益，無現金價值。</p></div>}
