import { cleanEnv, cleanEnvText } from "@/lib/env";
import { NextResponse } from "next/server";
import { getDb, ensureSchema, sha256Hex } from "@/lib/db";
import { makeCode, validCodeFormat, tierOfCode } from "@/lib/redeem.mjs";
import { GUMROAD_TIERS, parseGumroadVerify } from "@/lib/gumroad.mjs";
import { ensureAdminSchema } from "@/lib/admin-db";
async function table(sql:any){await sql`CREATE TABLE IF NOT EXISTS habitat_redeem_codes(code_hash TEXT PRIMARY KEY,tier TEXT NOT NULL,batch TEXT NOT NULL DEFAULT '',redeemed_at TIMESTAMPTZ,redeemed_by TEXT,created_at TIMESTAMPTZ NOT NULL DEFAULT now())`}
export async function POST(req:Request){
 const body=await req.json().catch(()=>({}));
 const sql=getDb(); if(!sql||!(await ensureSchema()))return NextResponse.json({ok:false,error:"兌換系統尚未啟用（資料庫未配置）"},{status:503});
 await table(sql);
 if(body.action==="generate"){
   if(!cleanEnv("ADMIN_TOKEN")||body.adminToken!==cleanEnv("ADMIN_TOKEN"))return NextResponse.json({ok:false,error:"需要管理員權限"},{status:401});
   const count=Math.min(500,Math.max(1,Number(body.count)||1));const tier=String(body.tier||"interactive");const codes:string[]=[];
   for(let i=0;i<count;i++){const code=makeCode(tier);codes.push(code);await sql`INSERT INTO habitat_redeem_codes(code_hash,tier,batch) VALUES(${await sha256Hex(code)},${tier},${String(body.batch||"")}) ON CONFLICT DO NOTHING`}
   return NextResponse.json({ok:true,codes});
 }
 if(body.action==="gumroad"){
   const key=String(body.licenseKey||body.code||"").trim();
   if(!key)return NextResponse.json({ok:false,error:"請輸入 Gumroad license key"},{status:400});
   const configured=GUMROAD_TIERS.map(([env,tier,def])=>[env,tier,cleanEnv(env)||def]).filter(([, ,id])=>id);
   if(!configured.length)return NextResponse.json({ok:false,error:"Gumroad 兌換尚未啟用（商品 ID 未設定）"},{status:503});
   const hash=await sha256Hex("gumroad:"+key);
   const used=await sql`SELECT tier FROM habitat_redeem_codes WHERE code_hash=${hash} AND redeemed_at IS NOT NULL`;
   if(used.length)return NextResponse.json({ok:false,error:"此 license key 已兌換過，一碼只能用一次"},{status:409});
   let matched=null;
   for(const [env,tier,productId] of configured){
     const form=new URLSearchParams({product_id:productId,license_key:key,increment_uses_count:"false"});
     const res=await fetch("https://api.gumroad.com/v2/licenses/verify",{method:"POST",body:form}).catch(()=>null);
     if(!res)continue;
     const parsed=parseGumroadVerify(await res.json().catch(()=>null));
     if(parsed.ok){matched={tier,env,productId,...parsed};break;}
     if((parsed.error||"").includes("退款")||(parsed.error||"").includes("爭議")||(parsed.error||"").includes("退刷"))
       return NextResponse.json({ok:false,error:parsed.error},{status:403});
   }
   if(!matched)return NextResponse.json({ok:false,error:"license key 無效，請確認是 Habitat 商品的 key"},{status:404});
   await sql`INSERT INTO habitat_redeem_codes(code_hash,tier,batch,redeemed_at,redeemed_by)
     VALUES(${hash},${matched.tier},'gumroad',now(),${matched.email||"gumroad"}) ON CONFLICT DO NOTHING`;
   // 寫入外部收入（去重：gumroad:sale_id）
   await ensureAdminSchema(sql).catch(()=>{});
   const gross=Math.round(matched.priceCents||0)/100;
   if(gross>0)await sql`INSERT INTO habitat_revenue_entries(channel,external_id,dedupe_key,gross,fee,net,currency,occurred_at,item,note,source,status,created_by)
     VALUES('gumroad',${matched.saleId},${"gumroad:"+(matched.saleId||hash)},${gross},0,${gross},${matched.currency},
       CURRENT_DATE,${matched.productName||matched.tier},'Gumroad license 兌換自動入帳','api','paid','gumroad-verify')
     ON CONFLICT (dedupe_key) DO NOTHING`.catch(()=>{});
   // 通知 Gumroad 計次（best effort，失敗不影響已兌換權益）
   fetch("https://api.gumroad.com/v2/licenses/verify",{method:"POST",
     body:new URLSearchParams({product_id:matched.productId,license_key:key,increment_uses_count:"true"})}).catch(()=>{});
   return NextResponse.json({ok:true,tier:matched.tier,redeemedAt:new Date().toISOString()});
 }
 if(body.action==="etsy-order"){
   const orderId=String(body.orderId||"").trim();const email=String(body.email||"").trim();
   if(!orderId||!/^[^@\s]+@[^@\s]+$/.test(email))
     return NextResponse.json({ok:false,error:"請填 Etsy 訂單號與購買 email"},{status:400});
   await sql`CREATE TABLE IF NOT EXISTS habitat_etsy_claims(id BIGSERIAL PRIMARY KEY,order_id TEXT NOT NULL,email TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending',created_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(order_id,email))`;
   await sql`INSERT INTO habitat_etsy_claims(order_id,email) VALUES(${orderId},${email}) ON CONFLICT DO NOTHING`;
   return NextResponse.json({ok:true,pending:true,error:undefined,
     message:cleanEnv("ETSY_API_KEY")
       ?"已收到申請，Etsy API 授權完成後自動核對；目前先人工核對，核准後寄兌換碼到你的 email。"
       :"已收到申請。Etsy 自動核對尚未啟用（ETSY_API_KEY 未設定），先人工核對訂單，核准後寄兌換碼到你的 email。"});
 }
 const code=String(body.code||"").trim().toUpperCase();
 if(!validCodeFormat(code))return NextResponse.json({ok:false,error:"兌換碼格式不正確"},{status:400});
 const hash=await sha256Hex(code);
 const rows=await sql`UPDATE habitat_redeem_codes SET redeemed_at=now(),redeemed_by=${String(body.by||"web")} WHERE code_hash=${hash} AND redeemed_at IS NULL RETURNING tier`;
 if(!rows.length)return NextResponse.json({ok:false,error:"兌換碼不存在或已被兌換"},{status:404});
 return NextResponse.json({ok:true,tier:rows[0].tier||tierOfCode(code),redeemedAt:new Date().toISOString()});
}
export async function GET(req:Request){
 const sql=getDb(); if(!sql)return NextResponse.json({ok:false,configured:false});
 const url=new URL(req.url);
 if(!cleanEnv("ADMIN_TOKEN")||url.searchParams.get("adminToken")!==cleanEnv("ADMIN_TOKEN"))return NextResponse.json({ok:false,error:"需要管理員權限"},{status:401});
 await ensureSchema();await table(sql);
 const rows=await sql`SELECT tier,batch,count(*)::int total,count(redeemed_at)::int redeemed FROM habitat_redeem_codes GROUP BY tier,batch ORDER BY tier,batch`;
 return NextResponse.json({ok:true,summary:rows});
}
