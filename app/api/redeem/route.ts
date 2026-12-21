import { cleanEnv, cleanEnvText } from "@/lib/env";
import { NextResponse } from "next/server";
import { getDb, ensureSchema, sha256Hex } from "@/lib/db";
import { makeCode, validCodeFormat, tierOfCode } from "@/lib/redeem.mjs";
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
