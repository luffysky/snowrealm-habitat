import { NextResponse, type NextRequest } from "next/server";

// 管理後台隱藏路徑：實際路徑只存在 Vercel 環境變數 ADMIN_HIDDEN_PATH，
// 不寫進程式碼（repo 公開）。舊 /admin 一律 404；未設定 env 時後台 fail-closed。
// 真正的權限仍由 /api/admin 的 ADMIN_EMAILS 白名單把關，隱藏路徑只是不曝光入口。
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return new NextResponse("Not Found", { status: 404 });
  }
  const hidden = (process.env.ADMIN_HIDDEN_PATH || "").trim().replace(/^\/+|\/+$/g, "");
  if (hidden && pathname === `/${hidden}`) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin";
    const res = NextResponse.rewrite(url);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|assets/|icons/|sw.js|manifest.webmanifest).*)"],
};
