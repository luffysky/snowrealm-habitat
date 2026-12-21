"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Gift, BookOpen, Heart, CalendarClock, Ticket, UserRound, Send } from "lucide-react";

// 使用者後台導覽：我的世界一站看齊
const ITEMS = [
  { href: "/habitat", label: "我的寄居所", icon: Home },
  { href: "/collection", label: "我的收藏", icon: Gift },
  { href: "/collection-book", label: "收集冊", icon: BookOpen },
  { href: "/couple", label: "情侶空間", icon: Heart },
  { href: "/habitat#sent", label: "送出／收到", icon: Send },
  { href: "/pass", label: "通行證", icon: Ticket },
  { href: "/redeem", label: "兌換碼", icon: CalendarClock },
  { href: "/account", label: "帳號設定", icon: UserRound },
];
export default function UserNav() {
  const path = usePathname();
  return (
    <nav className="user-nav" aria-label="使用者後台">
      {ITEMS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href}
          className={path === href.split("#")[0] ? "user-nav-item active" : "user-nav-item"}>
          <Icon size={16} /> {label}
        </Link>
      ))}
    </nav>
  );
}
