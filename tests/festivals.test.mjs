import test from "node:test";import assert from "node:assert";
import {readFileSync,existsSync} from "node:fs";
test("16 festivals x2 cards art exists",()=>{const s=readFileSync("lib/festivals.ts","utf8");assert.equal((s.match(/slug:"/g)||[]).length>=48,true);
for(const n of ["birthday-cake","valentine-blossom","midautumn-rabbit","teachers-garden"])assert.ok(existsSync(`assets-b64/card-${n}.webp.b64`),n);});
